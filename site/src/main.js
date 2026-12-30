import { loadWorld } from "./sim/world.js";
import { today } from "./sim/sun.js";
import { createRenderer } from "./draw/stage.js";
import { createPlay } from "./play.js";
import { createHeading } from "./draw/heading.js";
import { showEnding } from "./ending.js";

const $ = (id) => document.getElementById(id);
// One exact moment can be fixed from the address: ?place=park&d=2026-10-01&t=16:30&seat=26&end=1&yaw=0&pitch=-12&fov=64
// &view=up|end&thing=tea&done=0.4&back&still&bare
const params = new URLSearchParams(location.search);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || params.has("calm"), phone = matchMedia("(pointer: coarse)").matches;
document.body.classList.toggle("bare", params.has("bare"));

const print = $("print"), renderer = createRenderer(print);
let scene = null, frames = 0, before = 0;
const worlds = new Map();

async function openPlace(place) {
  if (!worlds.has(place)) {
    $("panel").innerHTML = `<p id="loading">Walking there</p>`;
    worlds.clear(); // one place at a time is plenty for a phone to hold
    worlds.set(place, await loadWorld(`data/${place}`, (part) => { const l = $("loading"); if (l) l.textContent = `Walking there, ${Math.round(part * 100)}%`; }));
    await new Promise((r) => setTimeout(r));
  }
  return worlds.get(place);
}

async function playAt(place, date, options = {}) {
  const world = await openPlace(place);
  scene?.dispose();
  scene = createPlay({ renderer, world, date, options, params, calm, phone, onOver: (result) => showEnding(result, { again: () => playAt(place, date, options) }) });
  resize();
  $("panel").innerHTML = "";
  scene.start();
}

function resize() {
  const sheet = $("sheet"), box = print.getBoundingClientRect(), wide = document.body.classList.contains("bare") ? box.width : Math.min(sheet.clientWidth - (phone ? 20 : 52), box.height * 1.62);
  sheet.style.setProperty("--wide", `${Math.round(wide)}px`);
  const w = Math.max(200, Math.round(wide)), h = Math.max(200, Math.round(print.clientHeight)), limit = phone ? 1.0e6 : 4.2e6;
  scene?.resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h))));
}
for (const el of [document.body, $("margin"), $("ending")]) new ResizeObserver(resize).observe(el);

renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - before) / 1000 || 0);
  before = now;
  if (!scene) return;
  scene.frame(now, dt);
  game.frames = ++frames;
});

const game = (window.game = { renderer, frames: 0, playAt, get scene() { return scene; }, get stage() { return scene?.stage; }, get afternoon() { return scene?.afternoon; }, get world() { return scene?.world; }, get round() { return scene?.round; }, get mode() { return scene?.mode; } });
const [y, m, d] = params.get("d") ? params.get("d").split("-").map(Number) : [2026, 10, 1];
const plain = !params.has("seat") && !params.has("d") && !params.has("t");
if (params.has("title")) {
  scene = createHeading(renderer, { date: { y, m, d }, phone, calm, at: params.get("title") ? +params.get("title") : null });
  $("panel").innerHTML = "";
  resize();
} else await playAt(params.get("place") ?? "park", { y, m, d }, plain ? { seat: 8, end: 1, bag: ["tea", "lager", "crossword", "chapter", "doze"], out: "tea", says: "Tea poured. Twenty minutes, if the sun stays where it is. It won't." } : {});
window.ready = true;
