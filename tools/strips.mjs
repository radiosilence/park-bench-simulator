// Successive frames of whatever moves, side by side on one sheet: node tools/strips.mjs <folder> [name ...]
// Names joined with + go under one another on the same sheet. The page's own clock is stopped and every frame is asked for,
// so a sheet is the same however slow the machine is.
import { mkdirSync, writeFileSync } from "node:fs";
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";
import { STRIPS } from "./strips.page.mjs";

const [folder = "shots/strips", ...asked] = process.argv.slice(2), wanted = asked.length ? asked : Object.keys(STRIPS);
mkdirSync(folder, { recursive: true });
const port = 8800 + (process.pid % 900), server = await serve(port), chrome = await openChrome({ width: 1400, height: 900 });

async function strip(name) {
  const { at, cell = [300, 300], cols = 8, frames = 24, gap = 1 / 12, run, args = [] } = STRIPS[name];
  await chrome.go(`http://127.0.0.1:${port}/?${at}&bare`, "window.game?.frames > 4");
  return chrome.evaluate(`(async () => {
    const { renderer, scene, stage } = game, [w, h] = ${JSON.stringify(cell)}, cols = ${cols}, frames = ${frames}, gap = ${gap};
    renderer.setAnimationLoop(null);
    scene.resize(w, h, 1);
    const sheet = Object.assign(document.createElement("canvas"), { width: cols * w, height: Math.ceil(frames / cols) * h }), ctx = sheet.getContext("2d");
    let clock = performance.now() / 1000;
    const pass = () => { clock += 1 / 60; scene.frame(clock * 1000, 1 / 60); }, wait = (s) => { for (let t = 0; t < s; t += 1 / 60) pass(); };
    /** Looks at a place from so far off, from a bearing round it. */
    const look = (at, { far = 3, from = 0, up = 0.6, fov = 40 } = {}) => { const { camera } = stage; camera.position.set(at[0] + Math.sin(from) * far, at[1] + up, at[2] - Math.cos(from) * far); camera.up.set(0, 1, 0); camera.lookAt(...at); camera.fov = fov; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
    const each = await (${run.toString()})({ game, stage, scene, wait, look }, ...${JSON.stringify(args)});
    for (let i = 0; i < frames; i++) {
      for (let k = 0, n = Math.max(1, Math.round(gap * 60)); k < n; k++) { pass(); each(1 / 60, i); }
      stage.draw(clock, 0);
      ctx.drawImage(renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h);
      ctx.fillStyle = "#fff"; ctx.font = "14px sans-serif"; ctx.fillText(String(i), (i % cols) * w + 6, Math.floor(i / cols) * h + 16);
    }
    return sheet.toDataURL("image/png");
  })()`);
}

try {
  for (const names of wanted) {
    const rows = [];
    for (const name of names.split("+")) rows.push(await strip(name));
    const file = `${folder}/${names.replaceAll("+", "-").slice(0, 80)}.png`;
    const sheet = rows.length === 1 ? rows[0] : await chrome.evaluate(`(async () => {
      const rows = await Promise.all(${JSON.stringify(rows)}.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
      const all = Object.assign(document.createElement("canvas"), { width: Math.max(...rows.map((r) => r.width)), height: rows.reduce((n, r) => n + r.height, 0) }), ctx = all.getContext("2d");
      rows.reduce((y, r) => (ctx.drawImage(r, 0, y), y + r.height), 0);
      return all.toDataURL("image/png");
    })()`);
    writeFileSync(file, Buffer.from(sheet.split(",")[1], "base64"));
    console.log(file);
  }
  if (chrome.messages.length) console.error([...new Set(chrome.messages)].join("\n"));
} finally {
  await chrome.close();
  server.close();
  server.closeAllConnections();
}
