// Times real frames in a visible window: node tools/frames.mjs [seconds per scene] [place]
// SKY=storm draws every scene under one of the skies of sim/weather.js; it is clear with none given.
// HEADLESS=1 times a page nobody sees, for a locked screen. Its draw cost is real; its rhythm is not a display's.
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";

const seconds = +(process.argv[2] ?? 4), town = process.argv[3] === "catford", port = 8800 + (process.pid % 900), server = await serve(port);
const chrome = await openChrome({ width: 1512, height: 945, dpr: 2, visible: !process.env.HEADLESS });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, type) => chrome.evaluate(`dispatchEvent(new KeyboardEvent("${type}", { key: "${k}", bubbles: true })), 0`);
const at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))];

/** Waits for something that needs frames, which stop coming when a window is covered or its screen is locked. */
async function shown(expression, patience) {
  const answer = await Promise.race([chrome.evaluate(expression), wait(patience)]);
  if (!answer) throw new Error("The window is not being shown: the screen is locked or asleep.");
  return answer;
}

async function time(name) {
  const gaps = await shown(`new Promise((done) => {
    const gaps = [], end = performance.now() + ${seconds * 1000}; let last = 0;
    requestAnimationFrame(function tick(now) { if (last) gaps.push(now - last); last = now; now < end ? requestAnimationFrame(tick) : done(gaps); });
  })`, seconds * 1000 + 4000);
  gaps.sort((a, b) => a - b);
  // Then the cost without the display's rhythm: draw, and make the GPU finish before the clock is read.
  const cost = await chrome.evaluate(`(() => {
    const { stage } = game, gl = stage.renderer.getContext(), px = new Uint8Array(4), out = [];
    for (let i = 0; i < 30; i++) { const a = performance.now(); stage.draw(i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push(performance.now() - a); }
    return out.sort((a, b) => a - b)[15];
  })()`);
  const late = gaps.filter((g) => g > at(gaps, 0.5) * 1.5).length;
  console.log(`${name.padEnd(34)} ${at(gaps, 0.5).toFixed(1).padStart(6)} ${at(gaps, 0.95).toFixed(1).padStart(6)} ${at(gaps, 0.99).toFixed(1).padStart(6)} ${gaps.at(-1).toFixed(1).padStart(7)} ${String(late).padStart(5)} of ${String(gaps.length).padEnd(5)} ${cost.toFixed(1).padStart(6)}`);
}

try {
  await chrome.send("Page.bringToFront");
  const open = (query) => chrome.go(`http://127.0.0.1:${port}/?${query}&sky=${process.env.SKY ?? "clear"}`, "window.ready");
  await open(town ? "place=catford&t=16:20&seat=69&thing=tea" : "t=15:42&seat=26&end=0&thing=tea");
  await shown("new Promise((r) => requestAnimationFrame(() => r(true)))", 4000);
  await wait(600);
  const info = await chrome.evaluate(`(() => { const c = game.stage.renderer.domElement, gl = game.stage.renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); return [document.visibilityState, c.width + "x" + c.height, "dpr " + devicePixelRatio, gl.getParameter(e.UNMASKED_RENDERER_WEBGL)].join(", "); })()`);
  console.log(info);
  console.log(`${"milliseconds a frame".padEnd(34)} median    95%    99%   worst  late frames    draw`);
  await time(town ? "on the high street, tea out" : "sitting by the lake, tea out");
  const march = await chrome.evaluate(`(() => {
    const { stage, afternoon } = game, gl = stage.renderer.getContext(), px = new Uint16Array(4), out = [];
    const near = () => stage.shade.read(stage.camera.position.x, -stage.camera.position.z);
    for (let i = 0; i < 24; i++) { const t = afternoon.start + 20 + i; stage.light(t, t + 1, 0); near(); const a = performance.now(); stage.light(t + 1, t + 2, 0); near(); out.push(performance.now() - a); }
    return out.sort((a, b) => a - b)[12];
  })()`);
  console.log(`marching the shade for one new minute, both windows: ${march.toFixed(1)}`);
  await key("ArrowRight", "keydown");
  await time("looking round");
  await key("ArrowRight", "keyup");
  await open(town ? "place=catford&t=16:20&seat=60" : "t=15:42&seat=26&end=0");
  await key("b", "keydown");
  await time("looking back");
  await key("b", "keyup");
  await wait(700);
  await key("h", "keydown");
  await wait(2600);
  await time("above the trees, picking a bench");
  await open(`${town ? "place=catford&" : ""}t=15:40&seat=13&thing=doze`);
  await time("dozing, four minutes a second");
  await open(`${town ? "place=catford&" : ""}t=17:00&seat=31&view=end`);
  await wait(2600);
  await time("the replay, fifteen minutes a second");
} finally {
  await chrome.close();
  server.close();
  server.closeAllConnections();
}
