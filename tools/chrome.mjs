// Drives a private copy of Chrome over its debugging protocol, with no dependencies. It is always muted; the page cannot tell.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BINARY = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export async function openChrome({ width = 1500, height = 1000, dpr = 1, visible = false } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "bench-chrome-"));
  const args = [`--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--use-angle=metal", "--mute-audio",
    `--window-size=${width},${height}`, ...(visible ? [] : ["--headless=new", "--hide-scrollbars"]), "about:blank"];
  const child = spawn(BINARY, args, { stdio: ["ignore", "ignore", "pipe"] });
  const url = await new Promise((resolve, reject) => {
    let log = "";
    child.stderr.on("data", (d) => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) resolve(m[0]); });
    child.on("exit", () => reject(new Error(`Chrome stopped: ${log.slice(-400)}`)));
  });
  const port = new URL(url).port;
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => socket.addEventListener("open", r));
  let id = 0;
  const waiting = new Map(), messages = [];
  socket.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") messages.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) messages.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send("Runtime.enable");
  await send("Page.enable");
  // Weather comes from ?sky= here, so that pictures repeat and nothing asks the service unless told to.
  await send("Network.enable");
  if (!process.env.WEATHER) await send("Network.setBlockedURLs", { urls: ["*open-meteo.com*"] });
  const size = (w, h, scale = dpr, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: scale, mobile });
  if (!visible) await size(width, height);
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  // The mouse itself, so that whatever lies over the page gets in its way as it would for a person.
  let held = 0, how = {};
  const pointer = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !held ? "none" : (how.button ?? "left"), buttons: held, modifiers: how.modifiers ?? 0, clickCount: type === "mouseMoved" ? 0 : 1 });
  const mouse = {
    move: (x, y) => pointer("mouseMoved", x, y),
    /** `button` may be "right"; `modifiers` are 1 for Alt, 2 for Ctrl, 4 for Meta and 8 for Shift. */
    down: (x, y, more = {}) => { how = more; held = how.button === "right" ? 2 : 1; return pointer("mousePressed", x, y); },
    up: (x, y) => { held = 0; return pointer("mouseReleased", x, y); },
  };
  return {
    send, size, evaluate, messages, mouse,
    async go(address, ready = "window.ready") {
      await send("Page.navigate", { url: address });
      const until = Date.now() + 15000;
      while (Date.now() < until) {
        await new Promise((r) => setTimeout(r, 100));
        if (await evaluate(ready).catch(() => false)) return;
      }
      // How far the page came: a page too busy to answer is told from one that waits for something.
      const far = evaluate(`JSON.stringify({ ready: window.ready ?? null, since: Math.round(performance.now()), marks: Object.fromEntries(performance.getEntriesByType("mark").map((m) => [m.name, Math.round(m.startTime)])) })`).catch((e) => e.message);
      const told = await Promise.race([far, new Promise((r) => setTimeout(() => r("the page does not answer"), 3000))]);
      throw new Error(`Not ready: ${address}\n${told}\n${messages.join("\n")}`);
    },
    async shot(file, format = "png") {
      const { data } = await send("Page.captureScreenshot", { format });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      return file;
    },
    async close() {
      socket.close();
      // Chrome's crash reporter can outlive it and hold this pipe open, which would keep Node from ending.
      child.stderr.destroy();
      if (child.exitCode === null) { const gone = new Promise((r) => child.on("exit", r)); child.kill(); await Promise.race([gone, new Promise((r) => setTimeout(r, 4000).unref())]); }
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
