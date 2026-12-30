import * as THREE from "three";
import { loadWorld, heightAt } from "./sim/world.js";
import { createAfternoon, sitterAt, SUN, DAPPLE } from "./sim/afternoon.js";
import { createRound, KINDS, THINGS } from "./sim/round.js";
import { bestRoute } from "./sim/route.js";
import { lightAt } from "./sim/shade.js";
import { createStage } from "./draw/stage.js";
import { ICONS } from "./icons.js";
import { NAMES, OUT, DONE, LOST, USED, dateWords, clockWords, seatWords } from "./words.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search), number = (k, d) => (query.has(k) && query.get(k) !== "" ? +query.get(k) : d);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || query.has("calm"), phone = matchMedia("(pointer: coarse)").matches;
const rad = Math.PI / 180, clamp = THREE.MathUtils.clamp, ease = (k) => k * k * (3 - 2 * k);

const PACE = { idle: 0.25, orange: 1, tea: 1, crossword: 1.5, chapter: 2, doze: 4 }; // London minutes a second; time goes quicker in a good book
const LOOK_BACK = 10; // minutes
const OPENING_SEAT = 8; // its two ends and the bench facing it lose the sun at three very different times

// --- which moment, from the address: ?d=2026-10-01&t=16:30&seat=26&end=1&yaw=0&pitch=-12&fov=64&view=seat|up|end&thing=tea&done=0.4&back&still&bare
const [y, m, d] = (query.get("d") ?? "2026-10-01").split("-").map(Number), date = { y, m, d };
const clockIn = query.get("t")?.split(":").map(Number), startAt = clockIn && clockIn[0] * 60 + (clockIn[1] || 0);
const still = query.has("still");
document.body.classList.toggle("bare", query.has("bare"));

const world = await loadWorld("data/park", (part) => { $("loading").textContent = `Fetching the park, ${Math.round(part * 100)}%`; });
await new Promise((r) => setTimeout(r));
const afternoon = createAfternoon(world, date);
const print = $("print"), stage = createStage(print, afternoon, { phone });
const firstSeat = clamp(number("seat", OPENING_SEAT), 0, world.seats.length - 1);

let round, mode = "opening", look, back = 0, backHeld = false, slow = false, slide = 0, lids = 0, flight = null, chalk = 0, over = null, replay = null, chosen = null;

function begin() {
  round = createRound(afternoon, { seat: firstSeat, end: number("end", 1) > 0 ? 1 : 0 });
  if (startAt) round.state.t = clamp(startAt, afternoon.start, afternoon.sunset - 1);
  look = { yaw: number("yaw", 0), pitch: number("pitch", -14) };
  slide = round.state.end * 2 - 1;
  lids = 0;
  replay = over = null;
  $("ending").hidden = true;
  $("margin").hidden = false;
  stage.settle(seat());
  stage.seats.enlarge(1);
  mode = "seat";
  const thing = query.get("thing") ?? (firstSeat === OPENING_SEAT && !startAt ? "tea" : null);
  if (thing && round.takeOut(thing)) round.state.out.done = number("done", 0) * THINGS[thing].minutes;
  say(thing === "tea" && !startAt ? "Tea poured. Twenty minutes, if the sun stays where it is. It won't." : "");
  drawBag();
}
const seat = () => world.seats[round.state.seat];
const say = (words) => { $("says").textContent = words; };

// --- the camera
const pose = (position, yaw, pitch, fov) => ({ position, yaw, pitch, fov });
/** The print is wider or taller than the view was composed for, so the shorter side keeps its angle. */
const spread = (fov) => (stage.camera.aspect >= 1.2 ? fov : 2 * Math.atan(Math.tan((fov * rad) / 2) * Math.min(1.35, 1.2 / stage.camera.aspect)) / rad);
const seated = () => pose(stage.seats.eye(seat(), slide), seat().f + look.yaw, look.pitch, number("fov", 64));
function above() {
  const { x, y, yaw, high, tilt = 46 } = over, away = high / Math.tan(tilt * rad);
  return pose(new THREE.Vector3(x - Math.sin(yaw * rad) * away, heightAt(world, clamp(x, 1, world.w - 2), clamp(y, 1, world.h - 2)) + high, -(y - Math.cos(yaw * rad) * away)), yaw, -tilt, 50);
}
function aim(p) {
  const { camera } = stage;
  camera.position.copy(p.position);
  camera.rotation.set(p.pitch * rad, -p.yaw * rad, 0, "YXZ");
  const fov = spread(p.fov);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function between(a, b, k) {
  const turn = ((((b.yaw - a.yaw) % 360) + 540) % 360) - 180, p = a.position.clone().lerp(b.position, k);
  return pose(p, a.yaw + turn * k, a.pitch + (b.pitch - a.pitch) * k, a.fov + (b.fov - a.fov) * k);
}
/** Moves the camera, and the hands of the clock with it, then calls `then`. Cuts instead when motion is unwelcome. */
function fly(from, to, seconds, then, clock = [round.state.t, round.state.t]) {
  flight = { from, to, k: 0, seconds: calm ? 0.01 : seconds, then, clock };
}

// --- decisions
function takeOut(kind) {
  if (mode !== "seat") return;
  if (!round.state.out && round.state.used.has(round.state.seat)) return say(USED);
  if (round.takeOut(kind)) say(OUT[kind]);
  drawBag();
}
function shuffle() {
  if (mode === "seat" && round.shuffle()) say(round.light() === SUN ? "You shuffle along. Better." : "You shuffle along. No warmer.");
}
function getUp() {
  if (mode !== "seat") return;
  over = { x: seat().x, y: seat().y, yaw: seat().f + look.yaw, high: 95 };
  chosen = null;
  mode = "moving";
  look.pitch = clamp(look.pitch, -40, 10);
  stage.seats.enlarge(3);
  fly(seated(), above(), 1.5, () => { mode = "up"; drawBag(); drawBenches(); say("Every shadow as it is now. Pick a bench; the walk costs daylight."); choose(nearestTo(null)); });
  drawBag();
}
function sitDown(next) {
  if (mode !== "up") return;
  const from = above(), t = round.state.t, lost = round.state.out?.kind;
  $("benches").hidden = true;
  mode = "moving";
  if (next !== round.state.seat) { round.walkTo(next); round.state.end = 1; slide = 1; look = { yaw: 0, pitch: -14 }; }
  stage.settle(seat());
  stage.seats.enlarge(1);
  fly(from, seated(), 2, () => {
    if (round.state.phase === "over") return finish();
    mode = "seat";
    say(lost && next !== undefined && !round.state.out ? LOST.left[lost] : `${seatWords(world, seat())}.`);
    drawBag();
  }, [t, round.state.t]);
}
function finish() {
  if (mode === "end") return;
  mode = "end";
  const best = bestRoute(afternoon, firstSeat), places = [firstSeat, ...round.state.log.filter((e) => e.type === "sit").map((e) => e.seat), ...best.steps.map((s) => s.seat)].map((s) => world.seats[s]);
  const mid = (key) => (Math.min(...places.map((p) => p[key])) + Math.max(...places.map((p) => p[key]))) / 2;
  over = { x: mid("x"), y: mid("y"), yaw: 0, high: 130, tilt: 62 };
  // Rise until both routes fit on the print, whatever its shape.
  const fits = () => { aim(above()); stage.camera.updateMatrixWorld(); return places.every((p) => { const q = project(p.x, p.y, 3); return q.x > 24 && q.y > 24 && q.x < print.clientWidth - 24 && q.y < print.clientHeight - 24 && q.shown; }); };
  while (!fits() && over.high < 1500) over.high *= 1.08;
  over.high *= 1.06;
  replay = { t: afternoon.start, best, done: false };
  lids = 0;
  $("margin").hidden = true;
  stage.settle(null);
  stage.seats.sit(null);
  stage.seats.enlarge(5);
  showEnding(best);
  fly(seated(), above(), 2.2, () => {}, [round.state.t, afternoon.start]);
}

// --- the margin
$("bag").innerHTML = KINDS.map((k, i) => `<button type="button" data-kind="${k}">${ICONS[k]}${NAMES[k]}<span></span></button>`).join("");
const bagButtons = Object.fromEntries([...$("bag").children].map((b) => [b.dataset.kind, b]));
function drawBag() {
  const { state } = round;
  for (const [kind, b] of Object.entries(bagButtons)) {
    const isOut = state.out?.kind === kind, done = state.finished.some((f) => f.kind === kind), lost = state.spoiled.some((f) => f.kind === kind);
    b.className = isOut ? "out" : done ? "done" : lost ? "lost" : "";
    b.disabled = isOut || done || lost || !!state.out || mode !== "seat";
    b.querySelector("span").textContent = done ? "done" : lost ? "spoiled" : `${THINGS[kind].minutes} min`;
  }
  $("shuffle").disabled = mode !== "seat" || state.out?.kind === "doze";
  $("back").disabled = mode !== "seat" || state.out?.kind === "doze";
  $("up").disabled = mode !== "seat" && mode !== "up";
  $("up").firstChild.textContent = mode === "up" ? "Sit" : state.out?.kind === "doze" ? "Wake up" : "Get up";
  stage.seats.things.show(state.out?.kind ?? null, state.out ? state.out.done / state.out.minutes : 0);
}
$("bag").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) takeOut(b.dataset.kind); });
$("shuffle").addEventListener("click", shuffle);
$("up").addEventListener("click", () => (mode === "up" ? sitDown(chosen ?? round.state.seat) : getUp()));

function holdBack(on) {
  if (on && (mode !== "seat" || $("back").disabled)) return;
  if (on && !backHeld) say("Ten minutes ago the shade was here. The chalk is where it is now.");
  if (!on && backHeld) say("That's ten minutes of shade.");
  backHeld = on;
  $("back").classList.toggle("held", on);
}
$("back").addEventListener("pointerdown", (ev) => { ev.target.setPointerCapture(ev.pointerId); holdBack(true); });
for (const type of ["pointerup", "pointercancel"]) $("back").addEventListener(type, () => holdBack(false));
$("back").addEventListener("contextmenu", (ev) => ev.preventDefault());
// Assistive technology clicks without a pointer, and a click cannot be held, so there it switches.
$("back").addEventListener("click", (ev) => { if (ev.detail === 0) holdBack(!backHeld); });

// --- benches seen from above
$("benches").innerHTML = world.seats.map((s, i) => `<button type="button" data-seat="${i}"><b></b>${ICONS.bench}</button>`).join("");
$("benches").hidden = true;
const benchButtons = [...$("benches").children], projected = world.seats.map(() => ({ x: 0, y: 0, shown: false }));
function drawBenches() {
  $("benches").hidden = false;
  benchButtons.forEach((b, i) => {
    const walk = afternoon.walk(round.state.seat, i), here = i === round.state.seat;
    b.classList.toggle("used", round.state.used.has(i));
    b.querySelector("b").textContent = here ? "Sit back down" : `${seatWords(world, world.seats[i])}, ${walk} min${round.state.used.has(i) ? ", been there" : ""}`;
  });
}
function choose(i) {
  chosen = i;
  benchButtons.forEach((b, k) => b.classList.toggle("chosen", k === i));
  if (document.activeElement?.closest("#benches") && i !== null) benchButtons[i].focus({ preventScroll: true });
}
const gap = (i) => Math.hypot(world.seats[i].x - seat().x, world.seats[i].y - seat().y);
/** The next bench on screen in a direction, or the nearest one that still has something to offer. */
function nearestTo(direction) {
  if (!direction) return world.seats.map((_, i) => i).filter((i) => !round.state.used.has(i) && i !== round.state.seat).reduce((a, b) => (gap(b) < gap(a) ? b : a));
  const from = projected[chosen ?? round.state.seat];
  let best = chosen, near = Infinity;
  projected.forEach((p, i) => {
    if (!p.shown || i === chosen) return;
    const dx = p.x - from.x, dy = p.y - from.y, along = dx * direction[0] + dy * direction[1], aside = Math.abs(dx * direction[1] - dy * direction[0]);
    if (along > 4 && along + aside * 2.2 < near) { near = along + aside * 2.2; best = i; }
  });
  return best;
}
$("benches").addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  // A finger cannot hover, so its first tap names the bench and its second sits on it.
  if (ev.detail && phone && chosen !== +b.dataset.seat) return choose(+b.dataset.seat);
  sitDown(+b.dataset.seat);
});
$("benches").addEventListener("pointerover", (ev) => { const b = ev.target.closest("button"); if (b && ev.pointerType === "mouse") choose(+b.dataset.seat); });
$("benches").addEventListener("focusin", (ev) => { const b = ev.target.closest("button"); if (b) choose(+b.dataset.seat); });
const spot = new THREE.Vector3();
function project(x, y, up = 0) {
  spot.set(x, heightAt(world, x, y) + up, -y).project(stage.camera);
  return { x: ((spot.x + 1) / 2) * print.clientWidth, y: ((1 - spot.y) / 2) * print.clientHeight, shown: spot.z < 1 && Math.abs(spot.x) < 0.98 && Math.abs(spot.y) < 0.96 };
}
function placeBenches() {
  world.seats.forEach((s, i) => {
    const p = (projected[i] = project(s.x, s.y, 2));
    benchButtons[i].style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    benchButtons[i].style.visibility = p.shown ? "" : "hidden";
  });
}

// --- the end of the afternoon
function showEnding(best) {
  const { state } = round, list = (things) => things.map((f) => NAMES[f.kind].toLowerCase()).join(", ");
  const fates = [state.finished.length && `Finished: ${list(state.finished)}.`, state.spoiled.length && `Spoiled: ${list(state.spoiled)}.`].filter(Boolean).join(" ") || "You sat and did nothing at all. Some would call that winning.";
  $("ending").innerHTML = `<div><strong>${state.warm}</strong><p>warm minutes</p></div>
    <div><p>${fates}${state.stayed ? " You were on the last bench in the sun when it went." : ""}</p>
      <p class="soft"><span class="key"></span>You. <span class="key dots"></span>The best afternoon found from there, ${best.warm} minutes: ${best.steps.map((s) => `${NAMES[s.kind].toLowerCase()} ${clockWords(s.start)}`).join(", ")}.</p>
      <canvas id="strip" height="1" width="${Math.max(1, afternoon.minutes)}" role="img" aria-label="The light you sat in, minute by minute"></canvas></div>
    <div><button class="plain" id="again" type="button">Same afternoon again</button></div>`;
  $("ending").hidden = false;
  const ctx = $("strip").getContext("2d");
  state.strip.forEach((s, i) => { ctx.fillStyle = s === "walk" ? "#d9d3c2" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#93a06a" : "#24384c"; ctx.fillRect(i, 0, 1, 1); });
  $("again").addEventListener("click", begin);
  $("again").focus({ preventScroll: true });
}
function drawRoutes() {
  const path = (stops) => stops.map((s, i) => { const p = project(world.seats[s].x, world.seats[s].y, 3); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("");
  const mine = round.state.log.filter((e) => e.type === "sit" && e.t <= replay.t + 1).map((e) => e.seat);
  $("yours").setAttribute("d", path(mine.length > 1 ? mine : [firstSeat, firstSeat]));
  $("best").setAttribute("d", path([firstSeat, ...replay.best.steps.filter((s) => s.start <= replay.t + 1).map((s) => s.seat)]));
}

// --- hands
let drag = null;
print.addEventListener("pointerdown", (ev) => {
  if (ev.target.closest("button, #opening")) return;
  drag = { x: ev.clientX, y: ev.clientY };
  print.setPointerCapture(ev.pointerId);
});
print.addEventListener("pointermove", (ev) => {
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  drag = { x: ev.clientX, y: ev.clientY };
  if (mode === "seat") turn(-dx * 0.13, dy * 0.13);
  if (mode === "up") pan(-dx, dy);
});
for (const type of ["pointerup", "pointercancel"]) print.addEventListener(type, () => { drag = null; });
print.addEventListener("wheel", (ev) => { if (mode === "up") { ev.preventDefault(); over.high = clamp(over.high * Math.exp(ev.deltaY * 0.0012), 45, 420); } }, { passive: false });
const turn = (yaw, pitch) => { look.yaw = clamp(look.yaw + yaw, -125, 125); look.pitch = clamp(look.pitch + pitch, -62, 38); };
function pan(right, ahead) {
  const k = over.high * 0.0022, a = over.yaw * rad;
  over.x = clamp(over.x + (Math.cos(a) * right + Math.sin(a) * ahead) * k, 0, world.w);
  over.y = clamp(over.y + (-Math.sin(a) * right + Math.cos(a) * ahead) * k, 0, world.h);
}
const held = new Set(), ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener("keydown", (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey || mode === "opening" || mode === "end") return;
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (ARROWS[key]) { ev.preventDefault(); if (mode === "up") choose(nearestTo(ARROWS[key])); else held.add(key); return; }
  if (ev.repeat) return void (key === " " && ev.preventDefault());
  if (key >= "1" && key <= "5") takeOut(KINDS[key - 1]);
  else if (key === "s") shuffle();
  else if (key === "b") holdBack(true);
  else if (key === "u") { if (mode === "up") sitDown(chosen ?? round.state.seat); else getUp(); }
  else if (key === "Escape" && mode === "up") sitDown(round.state.seat);
  else if (key === "Enter" && mode === "up" && !ev.target.closest("button")) sitDown(chosen);
  else if (key === " " && !ev.target.closest("button")) { ev.preventDefault(); slow = true; }
});
addEventListener("keyup", (ev) => { held.delete(ev.key); if (ev.key === " ") slow = false; if (ev.key.toLowerCase() === "b") holdBack(false); });
addEventListener("blur", () => { held.clear(); slow = false; holdBack(false); });

/** Where the nearest shade lies, in words, for anyone who would rather not or cannot look for it. */
let told = "";
function tellShade() {
  if (mode !== "seat") return;
  const p = sitterAt(seat(), slide), sun = afternoon.day.at(round.state.t), here = lightAt(world, p.x, p.y, sun, 0.05) === SUN;
  let words = here ? "No shade within ten metres" : "No sun within ten metres";
  search: for (let r = 0.5; r <= 10; r += 0.5) for (let a = 0; a < 360; a += 30) {
    const g = (seat().f + a) * rad;
    if ((lightAt(world, p.x + Math.sin(g) * r, p.y + Math.cos(g) * r, sun, 0.05) === SUN) === here) continue;
    const side = a < 30 || a > 330 ? "ahead of you" : a < 150 ? "to your right" : a <= 210 ? "behind you" : "to your left";
    words = `${here ? "Shade" : "Sun"} ${Math.round(r)} metre${Math.round(r) === 1 ? "" : "s"} ${side}`;
    break search;
  }
  const light = round.light(), full = `${light === SUN ? "You are in the sun." : light === DAPPLE ? "You are in dappled shade." : "You are in the shade."} ${words}.`;
  if (full !== told) $("near").textContent = told = full;
}

// --- the loop
function resize() {
  const sheet = $("sheet"), box = print.getBoundingClientRect(), wide = document.body.classList.contains("bare") ? box.width : Math.min(sheet.clientWidth - (phone ? 20 : 52), box.height * 1.62);
  sheet.style.setProperty("--wide", `${Math.round(wide)}px`);
  const w = Math.max(200, Math.round(wide)), h = Math.max(200, Math.round(print.clientHeight)), limit = phone ? 1.0e6 : 4.2e6;
  stage.resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h))));
}
new ResizeObserver(resize).observe(document.body);
new ResizeObserver(resize).observe($("margin"));

let before = 0, saidAt = 0, frames = 0;
function react() {
  const { state } = round, last = state.log.at(-1);
  if (last.type === "finished") say(DONE[last.kind]);
  if (last.type === "spoiled") say(LOST[last.why][last.kind]);
  drawBag();
  if (state.phase === "over") finish();
}
function frame(now) {
  const dt = Math.min(0.1, (now - before) / 1000 || 0);
  before = now;
  const { state } = round;
  let t = state.t;

  if (flight) {
    flight.k = Math.min(1, flight.k + dt / flight.seconds);
    const k = ease(flight.k);
    aim(between(flight.from, flight.to, k));
    t = flight.clock[0] + (flight.clock[1] - flight.clock[0]) * k;
    if (flight.k === 1) { const { then } = flight; flight = null; then(); }
  } else if (mode === "seat") {
    for (const k of held) turn(ARROWS[k][0] * 55 * dt, -ARROWS[k][1] * 40 * dt);
    slide += clamp(state.end * 2 - 1 - slide, -dt * 4, dt * 4);
    const wasOut = state.out;
    if (!still && !backHeld && back < 0.02) {
      round.pass(dt * PACE[state.out?.kind ?? "idle"] * (slow || drag ? 0.2 : 1));
      if (state.out !== wasOut || state.phase === "over") react();
      else if (state.out) stage.seats.things.show(state.out.kind, state.out.done / state.out.minutes);
    }
    t = state.t;
    aim(seated());
  } else if (mode === "up") aim(above());
  else if (mode === "opening") aim(seated());
  else if (mode === "end" && !replay.done) {
    replay.t = Math.min(afternoon.sunset - 1, replay.t + dt * (afternoon.minutes / 12));
    if (still) replay.t = startAt ?? replay.t;
    replay.done = replay.t >= afternoon.sunset - 1;
    aim(above());
  }
  if (mode === "end" && !flight) t = replay.t;

  // Shade is marched at whole steps and blended between them.
  back = clamp(back + (backHeld ? dt : -dt) * (calm ? 100 : 2.2), 0, 1);
  chalk = backHeld ? 1 : Math.max(0, chalk - dt * 0.5);
  stage.plate.uChalk.value = chalk;
  const step = mode === "end" ? 4 : 1, floor = Math.floor(t / step) * step;
  if (back > 0) stage.light(t - LOOK_BACK, t, 1 - ease(back));
  else stage.light(floor, floor + step, calm ? 0 : (t - floor) / step);

  // Seen from above the air is clear; it thickens again on the way down.
  const lift = stage.camera.position.y - heightAt(world, clamp(stage.camera.position.x, 1, world.w - 2), clamp(-stage.camera.position.z, 1, world.h - 2));
  stage.plate.uAir.value = 1 - 0.72 * THREE.MathUtils.smoothstep(lift, 8, 90);

  lids = clamp(lids + (state.out?.kind === "doze" && mode === "seat" ? dt : -dt * 2) * 0.9, 0, 1);
  const lid = stage.press.uniforms;
  lid.uLids.value = ease(lids);
  lid.uTime.value = now / 1000;
  const light = round.light(Math.min(t, afternoon.sunset - 1));
  lid.uLidLight.value += ((light === SUN ? 1 : light === DAPPLE ? 0.55 : 0) - lid.uLidLight.value) * Math.min(1, dt * 2.5);

  if (mode !== "end") stage.seats.sit(seat(), slide);
  stage.draw(Math.floor((now / 1000) * 12) / 12); // water moves on twos, like the people will
  if (mode === "up") placeBenches();
  if (mode === "end" && !flight) drawRoutes();
  if (now - saidAt > 4000) { saidAt = now; tellShade(); }
  $("clock").textContent = clockWords(t);
  $("place").textContent = dateWords(date);
  game.frames = ++frames;
}

const game = (window.game = { stage, afternoon, world, get round() { return round; }, get mode() { return mode; }, frames: 0 });
begin();
mode = "opening";
$("margin").hidden = false;
resize();
if (still || startAt || query.has("play")) {
  $("opening").remove();
  mode = "seat";
  drawBag();
  if (query.has("back")) { holdBack(true); back = 1; }
  if (query.get("view") === "up") getUp();
  if (query.get("view") === "end") finish();
} else {
  $("opening").innerHTML = `<div><h1>Park Bench Simulator</h1><p>Three hours till sunset, a bag of things to do, and the shade is coming. Stay in the sun.</p><button class="plain" type="button">Sit down</button></div>`;
  $("opening").querySelector("button").addEventListener("click", () => { $("opening").remove(); mode = "seat"; drawBag(); print.focus({ preventScroll: true }); });
}
stage.renderer.setAnimationLoop(frame);
window.ready = true;
