import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openChrome, BINARY } from "../tools/chrome.mjs";
import { serve } from "../tools/serve.mjs";
import { hands, wait } from "./hands.mjs";
import { loadPlace } from "./load.mjs";
import { chances, thrower } from "./lobs.mjs";
import { spokenTime } from "../site/src/words.js";
import { SHELTER } from "../site/src/sim/lob.js";
import { solidsOf, roomFor } from "../site/src/sim/solid.js";
import { overBy } from "../site/src/sim/over.js";

const PORT = 9100 + (process.pid % 900), skip = !fs.existsSync(BINARY) && "no Chrome here";
let server, chrome, h;
before(async () => { if (skip) return; server = await serve(PORT); chrome = await openChrome({ width: 1300, height: 820 }); h = hands(chrome); await hour(14); });
/** What time of day it is for the pages opened from now on, since the list offers another thing at night. */
let shifted = null;
const hour = async (at) => {
  if (shifted) await chrome.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: shifted });
  ({ identifier: shifted } = await chrome.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
    const Clock = Date, london = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hourCycle: "h23", hour: "numeric", minute: "numeric" }).formatToParts(Clock.now()), part = (k) => +london.find((p) => p.type === k).value, on = (${at} * 60 - part("hour") * 60 - part("minute")) * 60000;
    window.Date = class extends Clock { constructor(...a) { if (a.length) super(...a); else super(Clock.now() + on); } static now() { return Clock.now() + on; } };
  })()` }));
};
after(async () => { await chrome?.close(); server?.close(); });

// three.js draws no more copies than the first buffers held, unless it is told that they have gone.
const cut = `(() => { const out = []; game.stage.scene.traverse(({ geometry: g }) => { if (g?.isInstancedBufferGeometry && g._maxInstanceCount < g.instanceCount) out.push([g._maxInstanceCount, g.instanceCount]); }); return out; })()`;

const words = (id, text) => h.until(`document.getElementById("${id}").textContent.startsWith("${text}")`, 3000);

test("the title, the park and the high street all open without a complaint", { skip, timeout: 60000 }, async () => {
  for (const query of ["title", "d=2026-10-01&seat=8&t=15:40", "place=catford&d=2026-10-01&seat=91&t=15:40"]) await chrome.go(`http://127.0.0.1:${PORT}/?${query}`, "window.game?.frames > 5");
  assert.deepEqual(chrome.messages, []);
});

test("the page says what it is doing until there is a picture, and says so if something does not come", { skip, timeout: 90000 }, async () => {
  const block = (...urls) => chrome.send("Network.setBlockedURLs", { urls: ["*open-meteo.com*", ...urls] }), line = () => h.read(`document.getElementById("doing").textContent`), page = `http://127.0.0.1:${PORT}/?`;
  // Every line there is, and when, from before the first script.
  const { identifier } = await chrome.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.said = []; document.addEventListener("DOMContentLoaded", () => { const l = document.getElementById("doing"), note = () => said.push([Math.round(performance.now()), +(l.getAttribute("aria-valuenow") ?? 0), l.textContent, document.getElementById("making").hidden]); note(); new MutationObserver(note).observe(l, { childList: true }); });` });
  try {
    await chrome.go(`${page}place=catford&d=2026-10-01&seat=74&t=15:40`, "window.game?.frames > 5");
    await h.until(`document.getElementById("making").hidden`, 1500);
    const said = await h.read("said"), come = await h.read(`Math.min(...performance.getEntriesByType("resource").filter((r) => r.name.includes("/data/")).map((r) => r.responseEnd))`), b = await h.box();
    assert.ok(said[0][0] < come && said[0][2], "there is a line before there is any of the map");
    assert.ok(said.every(([, along], i) => !i || along >= said[i - 1][1]), `it only goes forward: ${said.map(([, along]) => along).join()}`);
    for (const part of [/^The map of Catford/, /^The trees, all \d/, /^The road/, /^The railings/, /^The birds/, /^Mixing the colours/, /^Your bench/]) assert.ok(said.some(([, , words]) => part.test(words)), `${part} is among ${said.map(([, , words]) => words).join(" ")}`);
    assert.equal(await h.read(`document.elementFromPoint(${b.x + b.w / 2}, ${b.y + b.h / 3}).closest("#making")`), null, "and nothing of it is left over the picture");

    // The way from one place to another says so too, and can be left for the title half way.
    await h.read(`(game.begin({ place: "park", date: { y: 2026, m: 10, d: 1 }, options: { sky: "clear" } }), 1)`);
    assert.equal(await h.read(`document.getElementById("making").hidden`), false);
    await h.until(`/^The (trees|benches)/.test(document.getElementById("doing").textContent)`, 9000);
    await h.press("#leave");
    await h.until(`game.screen === "cover" && document.getElementById("making").hidden && !!game.stage && !game.round`, 9000);
    assert.deepEqual(chrome.messages, []);

    await block("*above.gz*");
    await chrome.send("Page.navigate", { url: `${page}place=catford&d=2026-10-01&seat=74&t=15:40` });
    await h.until(`document.getElementById("retry")?.hidden === false`);
    assert.match(await line(), /^The way to Catford is shut/);
    assert.match(await h.read(`document.getElementById("told").textContent`), /shut/, "and it is read out");
    await block();
    await h.press("#retry");
    await h.until(`window.game?.mode === "seat" && document.getElementById("making").hidden`, 12000);

    // The picture itself can fail to be made, and is made again from its beginning.
    const spoilt = await chrome.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (!sessionStorage.spoilt) { const mark = performance.mark.bind(performance); performance.mark = (name) => { if (name === "making bench" && !sessionStorage.spoilt) { sessionStorage.spoilt = 1; throw new Error("spoilt"); } return mark(name); }; }` });
    await chrome.send("Page.navigate", { url: `${page}place=catford&d=2026-10-01&seat=74&t=15:40` });
    await h.until(`document.getElementById("retry")?.hidden === false`, 20000);
    assert.deepEqual(await h.read(`(document.getElementById("retry").click(), [document.getElementById("retry").hidden, document.querySelectorAll("#making .laid").length, document.getElementById("making").hidden])`), [true, 0, false], "the button goes as soon as it is pressed");
    await h.until(`window.game?.mode === "seat" && document.getElementById("making").hidden`, 20000);
    await chrome.send("Page.removeScriptToEvaluateOnNewDocument", spoilt);

    // The files of a version that is no longer kept.
    const old = await chrome.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (!sessionStorage.old) { const get = window.fetch; window.fetch = (url, ...how) => get(String(url).includes("data/catford") ? "data/gone.gz" : url, ...how); sessionStorage.old = 1; }` });
    await chrome.send("Page.navigate", { url: `${page}place=catford&d=2026-10-01&seat=74&t=15:40` });
    await h.until(`document.getElementById("retry")?.hidden === false`);
    assert.match(await line(), /^This page is so old/);
    assert.equal(await h.read(`document.getElementById("retry").textContent`), "Load the page afresh");
    await h.press("#retry");
    await h.until(`window.game?.mode === "seat" && document.getElementById("making").hidden`, 12000);
    await chrome.send("Page.removeScriptToEvaluateOnNewDocument", old);
    await h.read("(sessionStorage.clear(), 1)");

    await block("*play.js*");
    await chrome.send("Page.navigate", { url: page });
    await h.until(`document.getElementById("retry")?.hidden === false`);
    assert.match(await line(), /never came/);
  } finally {
    await block();
    await chrome.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    chrome.messages.length = 0;
  }
});

test("the mouse reaches the picture from the bench and from above, every time round", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40`, "window.game?.frames > 5 && game.mode === 'seat'");
  assert.ok(await h.drag() > 5, "dragging looks around");

  await h.goUp();
  assert.ok(await h.drag() > 1, "dragging moves over the park");
  assert.ok(await h.drag((await h.signs()).find((s) => s.clear)) > 1, "a drag may begin on a sign");
  assert.equal(await h.read("game.mode"), "up", "and does not sit down there");
  const signs = await h.signs(), sat = await h.seat();
  assert.deepEqual(signs.filter((s) => !s.clear).map((s) => s.seat), [], "nothing covers a sign");
  const sign = signs.find((s) => s.seat !== sat);
  await h.click(sign.x, sign.y);
  await h.seated();
  assert.equal(await h.seat(), sign.seat, "clicking a sign sits there");
  assert.ok(await h.drag() > 5, "dragging still looks around after sitting down again");
  assert.deepEqual(await h.read(cut), [], "a bench with more leaves about it than the last has them all drawn");

  await h.goUp();
  const bench = (await h.benches()).find((b) => b.seat !== sign.seat);
  await chrome.mouse.move(bench.x, bench.y);
  await h.until(`getComputedStyle(document.getElementById("print")).cursor === "pointer" && document.querySelector("#benches .chosen")?.dataset.seat === "${bench.seat}"`, 1000);
  await h.click(bench.x, bench.y);
  await h.seated();
  assert.equal(await h.seat(), bench.seat, "clicking the bench itself sits there");
  assert.ok(await h.drag() > 5);

  // The button is let go where the page cannot see it.
  const b = await h.box(), x = b.x + b.w / 2, y = b.y + b.h / 3;
  await chrome.mouse.down(x, y);
  await chrome.mouse.move(x - 40, y);
  await chrome.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x - 200, y, button: "none", buttons: 0 });
  await chrome.mouse.up(x - 200, y);
  assert.ok(await h.drag() > 5, "a lost release leaves nothing stuck");

  // A can is opened and drunk from with one button, whatever else is out, and with a click on the can itself.
  assert.ok(await h.read("document.getElementById('swig').hidden"));
  await h.take("lager");
  await h.until("game.round.state.can?.left === 500 && !document.getElementById('swig').hidden && document.getElementById('bag').hidden");
  await h.press("#swig");
  await h.until("game.round.state.units === 0.25 && document.getElementById('units').textContent === '0.25 units'");
  await h.until("!game.stage.seats.hands.drinking");
  const can = await h.read(`(() => { const { seats: s, camera } = game.stage, v = s.sitter.localToWorld(s.things.anchor("lager")); v.y += 0.08; v.project(camera); const r = document.getElementById("print").getBoundingClientRect(); return [r.x + ((v.x + 1) / 2) * r.width, r.y + ((1 - v.y) / 2) * r.height]; })()`);
  await h.click(...can);
  await h.until("game.round.state.units === 0.5");
  await h.take("rollup");
  await h.until("game.round.state.rollups === 1 && game.stage.seats.hands.smoking.lit && document.getElementById('toke').textContent.startsWith('Toke')");

  // Food goes where the pointer is, and a present is picked up by its label.
  await h.until("!game.stage.seats.hands.drinking");
  await h.take("feed");
  await h.click(b.x + b.w / 2, b.y + b.h * 0.7);
  await h.until("game.flock.food.length === 1");
  await h.press("#done");
  assert.ok(await h.read("document.getElementById('foods').hidden && !document.getElementById('open').hidden"));
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40&flock=friends`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate(`(() => { const s = game.world.seats[8], f = s.f * Math.PI / 180; game.flock.gifts.push({ kind: "button", by: "keith", x: s.x + Math.sin(f) * 1.6, y: s.y + Math.cos(f) * 1.6, z: 0, t: 1e6, on: "ground" }); return 1; })()`);
  await h.until("document.getElementById('tag-gift').getBoundingClientRect().width > 0 && !document.getElementById('tag-gift').hidden");
  await h.press("#tag-gift");
  await h.until("game.flock.tin.some((g) => g.k === 'button') && !game.flock.gifts.length");
  assert.deepEqual(chrome.messages, []);
});

test("a bench that somebody has named is in the picture on getting up, near or far", { skip, timeout: 60000 }, async () => {
  for (const [query, told, w, tall] of [["d=2026-10-01&seat=8&t=16:10", 2, 1300, 820], ["place=catford&d=2026-03-21&seat=85&t=16:10", 12, 390, 844]]) {
    await chrome.size(w, tall);
    await chrome.go(`http://127.0.0.1:${PORT}/?${query}&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    await chrome.evaluate(`game.round.state.tips.push({ seat: ${told}, until: game.round.state.t + 60 })`);
    const sat = await h.seat();
    await h.goUp();
    const find = async (seat) => (await h.signs()).find((s) => s.seat === seat), [there, here] = [await find(told), await find(sat)];
    assert.ok(there && here, `${query}: both are in it`);
    assert.ok(there.y < here.y - 50 && Math.abs(there.x - here.x) < 80, `${query}: the one that was named is straight ahead`);
    const sign = await h.read(`(({ width, left, right, top }) => ({ width, left, right, top }))(document.querySelector('#benches [data-seat="${told}"] b').getBoundingClientRect())`), box = await h.box();
    assert.ok(sign.width > 60 && sign.left >= box.x - 1 && sign.right <= box.x + box.w + 1 && sign.top >= box.y - 1, `${query}: with its sign up`);
    assert.match(await h.read(`document.querySelector('#benches [data-seat="${told}"] b').textContent`), /, \d+ min/);
    assert.match(await says(), /^The one they meant is straight ahead, \d+ min/);
    await h.press("#clockwise");
    await wait(100);
    assert.ok(!(await find(told)) || (await find(told)).x > there.x + 40, `${query}: and goes round with the rest`);
  }
  await chrome.size(1300, 820);
});

/** Holds a key down for a while, or strikes it. */
const hold = async (key, ms = 40) => { const code = { Enter: 13, Escape: 27 }[key] ?? key.toUpperCase().charCodeAt(0); for (const type of ["keyDown", "keyUp"]) { await chrome.send("Input.dispatchKeyEvent", { type, key, windowsVirtualKeyCode: code }); if (type === "keyDown") await wait(ms); } };
const afoot = "[game.foot.x, game.foot.y]", apart = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
/** A bench more than twenty metres from another with nothing in the way for the last few steps up to it, and where they begin. */
function openTo(place, from, steps = 2.6) {
  const world = loadPlace(place), solids = solidsOf(world), own = world.seats[from], ahead = (s, d) => [s.x + Math.sin((s.f * Math.PI) / 180) * d, s.y + Math.cos((s.f * Math.PI) / 180) * d];
  const seat = world.seats.findIndex((s) => Math.hypot(s.x - own.x, s.y - own.y) > 20 && [0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2].every((d) => roomFor(solids, ...ahead(s, d), 0.5))), [x, y] = ahead(world.seats[seat], steps);
  return { seat, look: `(game.foot.place(${x}, ${y}), Object.assign(game.foot, { yaw: ${world.seats[seat].f + 180}, pitch: -20 }), 1)` };
}

test("getting up is standing by the bench, and any bench that is walked up to can be sat on", { skip, timeout: 90000 }, async () => {
  for (const place of ["catford", "park"]) for (const calm of ["", "&calm"]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?place=${place}&d=2026-10-01&t=15:00&sky=clear${calm}`, "window.game?.frames > 5 && game.mode === 'seat'");
    const left = await h.seat();
    await h.press("#up");
    await h.until("game.mode === 'foot'");
    const own = await h.read(`[game.world.seats[${left}].x, game.world.seats[${left}].y]`);
    assert.ok(apart(await h.read(afoot), own) < 2, "beside the bench");
    const { seat, look } = openTo(place, left);
    await h.read(look);
    const from = await h.read(afoot), t = await h.read("game.round.state.t");
    await hold("s", 700);
    assert.ok(apart(await h.read(afoot), from) > 0.4, "S goes back");
    await hold("w", 1700);
    await h.until("game.foot.speed === 0 && !document.getElementById('tag-foot').matches('.quiet, [hidden]')", 2000);
    assert.ok(await h.read("game.round.state.t") - t < 3, "at the ordinary pace of the clock");
    if (calm) await hold("Enter"); else await h.press("#tag-foot");
    await h.seated();
    assert.deepEqual(await h.read("[game.round.state.seat, game.foot, game.round.state.afoot]"), [seat, null, null]);
  }
  assert.deepEqual(chrome.messages, []);
});

test("what is drawn closely goes along with somebody on foot, and is the same as if they had been put there", { skip, timeout: 60000 }, async () => {
  for (const place of ["catford", "park"]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?place=${place}&d=2026-10-01&t=15:00&sky=rain&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    const [walked, put, worst] = await h.read(`(() => {
      const { stage, world } = game, s = world.seats[game.round.state.seat], a = s.f * Math.PI / 180, [x, y] = [s.x + Math.sin(a) * 24, s.y + Math.cos(a) * 24], took = [];
      stage.renderer.setAnimationLoop(null);
      const go = (x, y) => { const t = performance.now(); stage.follow(x, y); stage.follow(x, y); stage.draw(9, 1 / 60); took.push(performance.now() - t); };
      const seen = () => [stage.leaves.counts()[0], stage.trunks.tips.length, ...(stage.railings?.group.children ?? []).map((o) => o.count), ...[[0, 0], [9, 3], [-7, 12]].map(([u, v]) => stage.ground.kind(x + u, y + v))];
      for (let k = 0; k <= 600; k++) go(s.x + (x - s.x) * Math.min(1, k / 480), s.y + (y - s.y) * Math.min(1, k / 480));
      const walked = seen();
      took.length = 0;
      go(x + (x > 500 ? -200 : 200), y);
      go(x, y);
      return [walked, seen(), Math.max(...took)];
    })()`);
    assert.deepEqual(walked, put, `${place}, put there in ${Math.round(worst)} ms`);
  }
  assert.deepEqual(chrome.messages, []);
});

test("the view from above can be called up on foot, says where you are, and goes back there or to a bench", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&calm&view=foot`, "window.game?.frames > 5 && game.mode === 'foot'");
  await h.read(openTo("catford", await h.seat()).look);
  const at = await h.read(afoot);
  await h.goUp();
  await h.until("!document.getElementById('tag-you').hidden");
  await hold("Escape");
  await h.until("game.mode === 'foot'");
  assert.ok(apart(await h.read(afoot), at) < 0.1);
  await h.goUp();
  const sign = (await h.signs()).find((s) => s.clear);
  await h.click(sign.x, sign.y);
  await h.seated();
  assert.deepEqual(await h.read("[game.round.state.seat, game.foot]"), [sign.seat, null]);
  assert.deepEqual(chrome.messages, []);
});

test("on a phone the left thumb walks while the right one looks, and the label sits down", { skip, timeout: 60000 }, async () => {
  const touch = (type, ...points) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    for (const [w, tall] of [[390, 844], [844, 390]]) {
      await chrome.size(w, tall, 2, true);
      await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&view=foot`, "window.game?.frames > 5 && game.mode === 'foot'");
      const { seat, look } = openTo("catford", await h.seat(), 1.6);
      await h.read(look);
      const b = await h.box(), from = await h.read(`[...${afoot}, game.foot.yaw]`), x = b.x + b.w * 0.25, y = b.y + b.h * 0.6, u = b.x + b.w * 0.75;
      await touch("touchStart", [x, y]);
      await touch("touchMove", [x, y + 45]);
      await wait(500);
      await touch("touchStart", [x, y + 45], [u, y]);
      await touch("touchMove", [x, y + 45], [u - 40, y]);
      await wait(300);
      const moved = await h.read(`[...${afoot}, game.foot.yaw]`);
      assert.ok(!(await h.read(`document.getElementById("high").getBoundingClientRect().right > innerWidth`)));
      assert.ok(apart(moved, from) > 0.3 && Math.abs(moved[2] - from[2]) > 5, `${w} by ${tall}: both at once`);
      await touch("touchEnd");
      await wait(400);
      const still = await h.read(afoot);
      await wait(200);
      assert.ok(apart(still, await h.read(afoot)) < 0.01, "and it stops when it is let go");
      await h.read(look);
      await h.until("!document.getElementById('tag-foot').matches('.quiet, [hidden]')", 2000);
      const at = await h.read(`(() => { const r = document.getElementById("tag-foot").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.height]; })()`);
      assert.ok(at[2] > 43.5, "as big as a finger");
      await touch("touchStart", at.slice(0, 2));
      await wait(40);
      await touch("touchEnd");
      await h.seated();
      assert.equal(await h.seat(), seat);
    }
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); }
});

test("the roads have their names on the picture from above, and not from the bench", { skip, timeout: 60000 }, async () => {
  const lettered = "((c) => !c.hidden && c.width >= c.clientWidth && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v))(document.getElementById('names'))";
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  assert.equal(await h.read(lettered), false);
  await h.goUp();
  await h.until(lettered, 3000);
  await h.press("#high");
  await h.seated();
  assert.equal(await h.read(lettered), false, "the names stay on the ground from the bench");
});

test("the bicycle is there to be pointed at, and comes along to the next bench", { skip, timeout: 60000 }, async () => {
  const at = "(({ x, y, on }) => [x, y, on])(game.stage.bike.parked)", seat = "(({ x, y }) => [x, y])(game.world.seats[game.round.state.seat])", far = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  const [x, y, on] = await h.read(at), from = await h.read(seat);
  assert.ok(far([x, y], from) < 15);
  // Turned to it, as far round as a sitter can look.
  const yaw = await h.read(`(() => { const b = game.stage.bike.parked, s = game.world.seats[game.round.state.seat], a = (Math.atan2(b.x - s.x, b.y - s.y) * 180) / Math.PI - s.f; return ((((a + 180) % 360) + 360) % 360) - 180; })()`);
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&calm&yaw=${yaw}&pitch=-20`, "window.game?.frames > 5 && game.mode === 'seat'");
  const b = await h.box(), [u, v] = await h.read("(() => { const p = game.stage.bike.places()[1].project(game.stage.camera); return [p.x, p.y]; })()");
  await h.click(b.x + ((u + 1) / 2) * b.w, b.y + ((1 - v) / 2) * b.h);
  await h.until("document.getElementById('says').textContent.startsWith('Your bicycle')", 3000);
  await h.goUp();
  const places = await h.read("game.world.seats.map((s) => [s.x, s.y])"), next = (await h.signs()).find((one) => one.clear && far(places[one.seat], from) > 25);
  await h.click(next.x, next.y);
  await h.until(`game.mode === 'seat' && game.round.state.seat === ${next.seat} && !game.stage.settling`, 20000);
  const there = await h.read(at);
  assert.ok(on && far(there, await h.read(seat)) < 15 && far(there, [x, y]) > 10);
});

test("somebody you have sat with is named on their bench from above, and is beside you when you sit there", { skip, timeout: 60000 }, async () => {
  const url = `http://127.0.0.1:${PORT}/?place=catford&d=2026-04-02&t=16:40&sky=clear&calm`, ready = "window.game?.frames > 5 && game.mode === 'seat'", key = "park-bench-simulator", kept = `JSON.parse(localStorage.getItem("${key}")).regulars`;
  await chrome.go(url, ready);
  assert.deepEqual(await h.read("game.round.sitters()"), []);
  await chrome.evaluate(`localStorage.setItem("${key}", JSON.stringify({ ...JSON.parse(localStorage.getItem("${key}") ?? "{}"), regulars: Object.fromEntries(["tony", "dennis", "colette", "doreen", "perry"].map((id) => [id, { s: 1, n: 1, no: 0 }])) }))`);
  await chrome.go(url, ready);
  await h.goUp();
  const signs = await h.signs(), one = (await h.read("game.round.sitters()")).find((s) => signs.some((b) => b.clear && b.seat === s.seat)), sign = signs.find((b) => b.seat === one.seat);
  assert.match(await h.read(`document.querySelectorAll("#benches button b")[${one.seat}].textContent`), /, with (Tony|Dennis|Colette|Doreen|Perry) on it/);
  await h.click(sign.x, sign.y);
  await h.until(`game.mode === "seat" && game.round.state.seat === ${one.seat}`, 20000);
  assert.equal(await h.read("game.round.state.company.who"), one.who);
  assert.match(await h.read("document.getElementById('says').textContent"), /was here first/);
  assert.equal(await h.read(`Object.values(${kept}).filter((k) => k.n === 2).length`), 1, "and remembers it");
  await chrome.evaluate(`localStorage.removeItem("${key}")`);
});

test("an empty can goes in the bin for whoever looks at it, holds, and lets go in time, by mouse, finger or key", { skip, timeout: 90000 }, async () => {
  const world = loadPlace("catford"), at = chances(world).filter((c) => c.far < 2.8 && c.side === 0), ends = at.filter((c) => at.some((o) => o.i === c.i && o.end !== c.end)).slice(0, 2);
  const state = "game.round.state", empties = () => h.read(`${state}.litter.length`), spare = () => chrome.evaluate(`(() => { const s = ${state}; s.can = { left: 0, heat: 0, at: s.t }; return 1; })()`);
  assert.equal(new Set(ends.map((c) => c.end)).size, 2, "from both ends");
  for (const [n, c] of ends.entries()) {
    const url = `http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=14:30&sky=clear&calm&seat=${c.i}&side=0&end=${c.end > 0 ? 1 : 0}&yaw=${thrower(world, c).yaw.toFixed(2)}&pitch=-16`;
    await chrome.go(url, "window.game?.frames > 5 && game.mode === 'seat'");
    const { side, wind } = await h.read("(() => { const { wind, east, north } = game.stage.skylight.now; return { side: game.stage.seats.hands.side, wind: [east, north].map((k) => k * wind * 0.42) }; })()"), [least, most] = thrower(world, c, { side, wind: wind.map((w) => w * SHELTER) }).holds(0.01), b = await h.box(), x = b.x + b.w * 0.45, y = b.y + b.h * 0.4;
    if (!n) {
      // Hardly held, it is dropped, and lies there from then on. Its label is out until something has been thrown.
      await chrome.evaluate("localStorage.clear()");
      await spare();
      const before = await empties();
      await h.until("document.querySelector('#tag-empty:not([hidden], .quiet)')");
      await h.press("#tag-empty");
      await wait(300);
      await h.click(x, y);
      await h.until(`${state}.litter.length === ${before + 1}`);
      assert.equal(await h.read(`${state}.litter.at(-1).on`), null);
    }
    const finger = (type) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }), key = (type) => chrome.send("Input.dispatchKeyEvent", { type, key: "e", windowsVirtualKeyCode: 69 });
    const ways = n ? [[() => key("keyDown"), () => key("keyUp")]] : [[() => chrome.mouse.down(x, y), () => chrome.mouse.up(x, y)], [() => finger("touchStart"), () => finger("touchEnd")]];
    for (const [down, up] of ways) {
      // A busy machine may be late to let go, so there are a few goes at it.
      for (let go = 0, into = false; !into; go++) {
        assert.ok(go < 6, "never in the bin");
        await spare();
        const before = await empties();
        await h.until("document.querySelector('#tag-empty:not([hidden])')");
        await key("keyDown"); await key("keyUp");
        assert.match(await h.read("document.getElementById('says').textContent"), /bin/);
        await wait(300);
        const since = performance.now();
        await down();
        await wait(((least + most) / 2) * 1000 - (performance.now() - since) - 6);
        await up();
        await h.until(`!${state}.can && /in the bin|on the ground/.test(document.getElementById("near").textContent)`);
        into = (await empties()) === before;
        await chrome.evaluate("(document.getElementById('near').textContent = '', 1)");
      }
    }
  }
  // Where there is no bin there is nothing to be done about an empty.
  const none = world.seats.findIndex((_, i) => !chances(world).some((c) => c.i === i));
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=14:30&sky=clear&calm&seat=${none}`, "window.game?.frames > 5 && game.mode === 'seat'");
  await spare();
  await wait(300);
  assert.ok(await h.read("document.getElementById('tag-empty').hidden"));
});

test("on foot an empty is picked up, carried, dropped, thrown and sat down with, by key, mouse and thumb", { skip, timeout: 60000 }, async () => {
  const world = loadPlace("catford"), solids = solidsOf(world), bin = world.bins.find((b) => !b.guess && roomFor(solids, b.x, b.y - 2.6, 0.4)), litter = "game.round.state.litter", label = "document.getElementById('tag-empty')";
  const down = () => h.until(`${litter}.length === 1 && !${label}.hidden`), up = () => h.until(`${label}.hidden && game.stage.seats.hands.held.visible`);
  const stand = `(${litter}.length = 0, ${litter}.push({ k: "can", x: ${bin.x}, y: ${bin.y - 1.7}, up: 0, turn: 0, on: null }), game.foot.place(${bin.x}, ${bin.y - 2.6}), Object.assign(game.foot, { yaw: 0, pitch: -30 }), 1)`;
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&calm&view=foot`, "window.game?.frames > 5 && game.mode === 'foot'");
  await h.read(stand);
  await h.until(`${label}.textContent === "Pick up the can" && !${label}.matches(".quiet, [hidden]")`);
  await hold("e");
  await up();
  assert.match(await h.read("document.getElementById('says').textContent"), /bin/);
  await h.read("(Object.assign(game.foot, { pitch: -50 }), 1)");
  await hold("e");
  await h.until(`!game.stage.seats.hands.held.visible`);
  await down();
  assert.ok(Math.hypot(...(await h.read(`[${litter}[0].x - game.foot.x, ${litter}[0].y - game.foot.y]`))) < 1.6, "a tap drops it");
  await h.press("#tag-empty");
  await up();
  const b = await h.box(), x = b.x + b.w * 0.6, y = b.y + b.h * 0.5;
  await h.read("(Object.assign(game.foot, { yaw: 180, pitch: -10 }), document.getElementById('near').textContent = '', 1)");
  await chrome.mouse.down(x, y); await wait(1000); await chrome.mouse.up(x, y);
  await h.until(`/on the ground/.test(document.getElementById("near").textContent)`);
  assert.ok(await h.read(`Math.hypot(${litter}[0].x - game.foot.x, ${litter}[0].y - game.foot.y)`) > 1.5, "held, it goes further");
  // At the bin, a busy machine may be late to let go, so there are a few goes at it.
  for (let go = 0, into = false; !into; go++) {
    assert.ok(go < 6, "never in the bin");
    await h.until("!game.stage.seats.hands.held.visible");
    await h.read(stand);
    await h.until(`!${label}.hidden`);
    await h.read("(document.getElementById('near').textContent = '', 1)");
    await hold("e");
    await up();
    await hold("e", 810);
    await h.until(`/in the bin|on the ground/.test(document.getElementById("near").textContent)`);
    into = !(await h.read(`${litter}.length`));
  }
  // It goes along to the view from above, and to a bench.
  await h.read(stand);
  await h.until(`!${label}.hidden`);
  await hold("e");
  await up();
  await h.goUp();
  await hold("Escape");
  await h.until("game.mode === 'foot'");
  await up();
  await h.read(openTo("catford", await h.seat(), 1).look);
  await h.until("!document.getElementById('tag-foot').matches('.quiet, [hidden]')");
  await hold("u");
  await h.seated();
  assert.deepEqual(await h.read(`[${litter}.length, ${litter}[0].on === game.round.state.seat]`), [1, true]);
  const touch = (type, ...points) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  await hold("u");
  await h.until("game.mode === 'foot'");
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    await h.read(stand);
    await h.until(`!${label}.hidden`);
    await h.read(`(${label}.click(), 1)`);
    await up();
    await touch("touchStart", [b.x + b.w * 0.8, y]);
    await touch("touchMove", [b.x + b.w * 0.7, y]);
    await wait(500);
    await touch("touchEnd");
    await wait(100);
    assert.equal(await h.read(`${litter}[0].y`), bin.y - 1.7, "a thumb that looks round lets go of nothing");
    await touch("touchStart", [b.x + b.w * 0.8, y]);
    await wait(900);
    await touch("touchEnd");
    await h.until(`!${litter}.some((l) => l.y === ${bin.y - 1.7}) && !game.stage.seats.hands.held.visible`);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); }
  assert.deepEqual(chrome.messages, []);
});

test("the hole in a can is the lowest part of its lid for as long as it is tipped, and stays at the mouth", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40&thing=lager&still`, "window.game?.frames > 5 && game.mode === 'seat'");
  const lifts = JSON.parse(await chrome.evaluate(`import("./src/draw/lager.js").then(({ LID }) => {
    const { seats } = game.stage, { hands } = seats, out = [], v = game.stage.camera.position.clone(), at = (x, y, z) => { hands.held.updateMatrix(); return v.set(x, y, z).applyMatrix4(hands.held.matrix).toArray(); }, r = LID.lip[2];
    for (const side of [1, -1]) for (const [left, last] of [[1], [0.5], [0.1, true]]) {
      const tips = [];
      let lowest = 0, tipped = 0;
      hands.side = side;
      hands.swig("lager", { left, last });
      while (hands.drinking) {
        hands.update(1 / 60);
        if (!hands.drinking || hands.held.rotation.x < 0.16) continue;
        tipped++;
        let low = null;
        for (let a = -180; a < 180; a += 3) { const y = at(Math.sin(a * Math.PI / 180) * r, LID.lip[1], Math.cos(a * Math.PI / 180) * r)[1]; if (!low || y < low[1]) low = [a, y]; }
        lowest = Math.max(lowest, Math.abs(low[0]));
        tips.push([hands.held.rotation.x, at(...LID.lip)]);
      }
      // At the mouth from when it is first tipped that far until it is tipped furthest.
      const most = Math.max(...tips.map(([tip]) => tip)), done = tips.findIndex(([tip]) => tip === most), lips = tips.slice(0, done + 1).filter(([tip]) => tip > most - 0.12).map(([, lip]) => lip);
      out.push({ side, left, tipped, lowest, wanders: Math.max(...[1, 2].map((k) => Math.max(...lips.map((p) => p[k])) - Math.min(...lips.map((p) => p[k])))) });
    }
    return JSON.stringify(out);
  })`));
  assert.equal(lifts.length, 6);
  for (const lift of lifts) {
    assert.ok(lift.tipped > 40, JSON.stringify(lift));
    assert.ok(lift.lowest <= 3, `the hole is under the rest of the lid: ${JSON.stringify(lift)}`);
    assert.ok(lift.wanders < 0.006, `the lip stays put: ${JSON.stringify(lift)}`);
  }
});

test("the speaker plays, skips, turns up and stops, and the sound button silences it", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate(`(() => { const { connect } = AudioNode.prototype; AudioNode.prototype.connect = function (to, ...rest) { if (to instanceof AudioDestinationNode) connect.call(this, window.tap = new AnalyserNode(to.context, { fftSize: 16384 })); return connect.call(this, to, ...rest); }; return 1; })()`);
  const loud = `(() => { const a = new Float32Array(16384); window.tap?.getFloatTimeDomainData(a); return Math.max(...a.map(Math.abs)); })()`, last = loud.replace("...a.map", "...a.slice(-1024).map"), tune = () => h.read(`document.getElementById("tune").textContent`);
  assert.ok(await h.read(`document.getElementById("deck").hidden`));
  await h.take("speaker");
  await words("play", "Stop");
  await h.until(`${loud} > 0.03`);

  const first = await tune();
  await h.press("#skip");
  assert.notEqual(await tune(), first);
  const level = () => h.read(`document.querySelectorAll("#level .on").length`), was = await level();
  await h.press("#louder");
  assert.equal(await level(), (was % 4) + 1);
  assert.ok(await h.read(`document.getElementById("level").getAttribute("aria-label").length > 0`));

  // Off means off, whoever is playing, and Play asks for it back.
  await h.press("#sound");
  await wait(900);
  assert.ok(await h.read(last) < 0.004, "silence");
  await words("play", "Play");
  await h.press("#play");
  await words("sound", "Turn sound off");
  await h.until(`${loud} > 0.03`);

  await h.press("#play");
  await words("play", "Play");
  await h.press("#away");
  await h.until(`document.getElementById("deck").hidden && document.querySelector("[data-errand=speaker]").className === ""`);
  assert.deepEqual(chrome.messages, []);
});

test("a low fence is got over by key and by finger, with what is in hand, and a tall one is not", { skip, timeout: 90000 }, async () => {
  // Facing the middle of the longest straight piece of each kind.
  const world = loadPlace("catford"), solids = solidsOf(world), facing = (kind) => world.fences.filter(kind).flatMap(({ p }) => p.slice(1).map((b, i) => {
    const [ax, ay] = p[i], l = Math.hypot(b[0] - ax, b[1] - ay), n = [(b[1] - ay) / l, (ax - b[0]) / l], x = (ax + b[0]) / 2 - n[0] * 0.7, y = (ay + b[1]) / 2 - n[1] * 0.7;
    return { l, n, x, y, yaw: (Math.atan2(...n) * 180) / Math.PI };
  })).filter((at) => roomFor(solids, at.x, at.y, 0.3)).sort((a, b) => b.l - a.l);
  const offered = (at) => overBy(world, solids, at, at.yaw), rail = facing(({ k }) => k === "rail").find(offered), bed = facing(({ k, h }) => !k && h < 0.5).find(offered), [tall] = facing(({ h }) => h > 1.5);
  const query = "place=catford&d=2026-10-01&t=15:00&sky=clear&view=foot", label = "document.getElementById('tag-foot')", stand = ({ x, y, yaw }) => h.read(`(game.foot.place(${x}, ${y}), Object.assign(game.foot, { yaw: ${yaw}, pitch: -15 }), 1)`);
  const past = ({ n, x, y }) => h.read(`(game.foot.x - ${x}) * ${n[0]} + (game.foot.y - ${y}) * ${n[1]}`), over = "!!game.foot.over", done = "!game.foot.over && !game.foot.lands";
  await chrome.go(`http://127.0.0.1:${PORT}/?${query}`, "window.game?.frames > 5 && game.mode === 'foot'");
  await stand(rail);
  await h.until(`${label}.textContent.startsWith("Climb over") && !${label}.matches(".quiet, [hidden]")`);
  const top = await h.read("game.stage.camera.position.y"), t = await h.read("game.round.state.t");
  await hold(" ");
  await h.until(over);
  await h.until(`game.stage.camera.position.y > ${top + 0.1}`, 3000);
  await h.until(done, 4000);
  assert.ok(await past(rail) > 1, "on the other side");
  assert.ok(Math.abs(await h.read("game.stage.camera.position.y") - top) < 0.3 && await h.read("game.round.state.t") - t < 3, "on the ground, and no later than it was");
  // With an empty in hand, which is still there afterwards.
  await h.read(`(game.round.state.litter.push({ k: "can", x: ${rail.x}, y: ${rail.y}, up: 0, turn: 0, on: null }), 1)`);
  await stand({ ...rail, x: rail.x - rail.n[0] * 0.5, y: rail.y - rail.n[1] * 0.5 });
  await h.read("(game.foot.pitch = -50, 1)");
  await h.until("!document.getElementById('tag-empty').hidden");
  await hold("e");
  await h.until("game.stage.seats.hands.held.visible");
  await stand(rail);
  await h.until(`${label}.textContent.startsWith("Climb over")`);
  await hold(" ");
  await h.until(over);
  await h.until(done, 4000);
  assert.ok(await past(rail) > 1 && await h.read("game.stage.seats.hands.held.visible"), "over, can and all");
  await stand(tall);
  await wait(400);
  await hold(" ");
  await wait(200);
  assert.ok(await h.read(`${label}.hidden && !game.foot.over`) && await past(tall) < 0.2, "a tall one is left alone");
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    await chrome.size(390, 844, 2, true);
    await chrome.go(`http://127.0.0.1:${PORT}/?${query}&calm`, "window.game?.frames > 5 && game.mode === 'foot'");
    await stand(bed);
    await h.until(`${label}.textContent.startsWith("Hop over") && !${label}.hidden`);
    const [x, y, high] = await h.read(`(() => { const r = ${label}.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.height]; })()`);
    assert.ok(high > 43.5);
    await chrome.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await wait(40); await chrome.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await h.until(done, 4000);
    assert.ok(await past(bed) > 0.9);
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); await forget(); }
});

test("a shop is gone into at its door, and what is asked for there by key, mouse or finger is had on a bench", { skip, timeout: 90000 }, async () => {
  const [one, ...others] = loadPlace("catford").doors.filter((d) => d.does === "chicken").map(({ x, y, f }) => `http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=15:00&sky=clear&calm&view=foot&x=${x + Math.sin((f * Math.PI) / 180) * 1.5}&y=${y + Math.cos((f * Math.PI) / 180) * 1.5}&yaw=${(f + 180) % 360}`);
  const at = (id) => h.read(`(() => { const r = document.querySelector(${JSON.stringify(id)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.height]; })()`), inside = "game.mode === 'foot' && !!game.foot.in";
  const got = (kind) => h.until(`game.round.state.got.includes("${kind}")`, 2000);
  await chrome.go(one, "window.game?.frames > 5 && game.mode === 'foot'");
  await h.until("document.getElementById('tag-foot').textContent.startsWith('Go in')", 2000);
  const t = await h.read("game.round.state.t");
  await hold("Enter");
  await h.until(inside);
  await hold("1");
  await got("wings");
  await h.press("#goods button:nth-child(2)");
  await got("burger");
  await h.until(`document.getElementById("says").textContent.startsWith("“Wings and chips.")`, 9000);
  await hold("Escape");
  await h.until("game.mode === 'foot' && !game.foot.in");
  assert.ok(await h.read("game.round.state.t") - t < 3, "at the ordinary pace of the clock");
  await h.goUp();
  const sign = (await h.signs()).find((s) => s.clear);
  await h.click(sign.x, sign.y);
  await h.seated();
  await h.take("wings");
  await h.until("game.round.state.out?.kind === 'wings'");
  assert.deepEqual(await h.read(`["wings", "burger", "pop"].map((k) => document.querySelector("#bag [data-kind=" + k + "]").hidden)`), [false, false, true], "the bag has what was asked for");
  assert.equal(await h.read(`getComputedStyle(document.querySelector("#bag [data-kind=pop]")).display`), "none");
  assert.equal(await h.read("game.round.state.units"), 0);
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    for (const [i, [w, tall]] of [[390, 844], [844, 390]].entries()) {
      await chrome.size(w, tall, 2, true);
      await chrome.go(others[i % others.length], "window.game?.frames > 5 && game.mode === 'foot'");
      await h.until("!document.getElementById('tag-foot').hidden", 2000);
      const tap = async (id) => { const [x, y, high] = await at(id); assert.ok(high > 43.5, `${id} is as big as a finger`); await chrome.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await wait(40); await chrome.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
      await tap("#tag-foot");
      await h.until(inside);
      await wait(100);
      for (const [n, kind] of ["wings", "burger", "pop"].entries()) { await tap(`#goods button:nth-child(${n + 1})`); await got(kind); }
      await tap("#outside");
      await h.until("game.mode === 'foot' && !game.foot.in");
    }
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); await forget(); }
});

test("the pub is gone into at its door, and a pint is had at the bar, at a table and on a bench", { skip, timeout: 90000 }, async () => {
  const world = loadPlace("catford"), { x, y, f } = world.doors.find((d) => d.does === "pub"), a = (f * Math.PI) / 180, says = (words) => h.until(`document.getElementById("says").textContent.includes(${JSON.stringify(words)})`, 9000), inside = "game.mode === 'foot' && !!game.foot.in", left = () => h.read("game.foot.in.mine[0]?.left ?? 0");
  const at = (t) => `http://127.0.0.1:${PORT}/?place=catford&d=2026-12-30&t=${t}&sky=clear&calm&view=foot&x=${x + Math.sin(a) * 1.5}&y=${y + Math.cos(a) * 1.5}&yaw=${(f + 180) % 360}`;
  await chrome.go(at("18:00"), "window.game?.frames > 5 && game.mode === 'foot'");
  await h.until("document.getElementById('tag-foot').textContent.startsWith('Go in the pub')", 2000);
  await hold("Enter");
  await h.until(inside);
  await hold("1");
  await h.until("!game.foot.in.busy && game.foot.in.mine.length && !document.getElementById('swig').hidden", 12000);
  await h.press("#swig");
  await h.until("game.foot.in.mine[0].left < 0.9 && !game.foot.in.supping", 6000);
  const units = await h.read("game.round.state.units");
  assert.ok(units > 0.2 && units < 0.4, `${units}`);
  await hold("7");
  await h.until(`${inside} && game.foot.in.sat === 0`);
  assert.ok(await left() < 0.9, "the same one, at the table");
  await hold("w");
  await h.until("game.foot.in.mine[0].left < 0.8 && !game.foot.in.supping", 6000);
  await hold("s");
  await h.until(`${inside} && game.foot.in.sat === null`);
  await hold("Escape");
  await h.until("game.mode === 'foot' && !game.foot.in");
  await h.goUp();
  const sign = (await h.signs()).find((s) => s.clear);
  await h.click(sign.x, sign.y);
  await h.seated();
  await h.take("pint");
  await h.until("game.round.state.out?.kind === 'pint'");
  assert.ok(await h.read("game.round.state.out.done / game.round.state.out.minutes") > 0.2, "with as much gone from it");
  // Last orders at a quarter to eleven, time at eleven, and the doors twenty minutes after.
  await chrome.go(at("22:44"), "window.game?.frames > 5 && game.mode === 'foot'");
  await hold("Enter");
  await h.until(inside);
  await chrome.evaluate("game.round.state.t += 1.5, 1");
  await says("Last orders");
  await chrome.evaluate("game.round.state.t += 15, 1");
  await says("Time, ladies and gentlemen");
  await hold("2");
  await says("towels");
  assert.equal(await h.read("game.round.state.got.length"), 0);
  await chrome.evaluate("game.round.state.t += 20, 1");
  await h.until("game.mode === 'foot' && !game.foot.in", 20000);
  await chrome.evaluate("game.foot.yaw += 180, 1");
  await h.until("document.getElementById('tag-foot').textContent.startsWith('Shut')", 3000);
  assert.deepEqual(chrome.messages, []);
});

test("in the shop that never shuts, things are taken off the shelves on the way to the counter, and the thumb that walks goes up it", { skip, timeout: 90000 }, async () => {
  const world = loadPlace("catford"), shop = world.shops.find((s) => s.hours?.always), url = `http://127.0.0.1:${PORT}/?place=catford&d=2026-12-30&t=27:00&sky=clear&view=counter&shop=${world.shops.indexOf(shop)}`, ready = "window.game?.frames > 5 && !!game.foot?.in", got = (kind) => h.until(`game.round.state.got.includes("${kind}")`, 2000);
  await chrome.go(url, ready);
  const start = await h.read("game.foot.in.far");
  await h.press("#goods [data-kind=lager]");
  await hold("3");
  await got("crisps");
  await h.until("!game.foot.in.busy", 15000);
  assert.ok(await h.read("game.foot.in.far") - start > 2, "walked there and to the counter");
  await h.press("#goods [data-kind=cuppa]");
  await got("cuppa");
  assert.equal(await h.read(`!!document.querySelector("#goods [data-kind=lolly]:not([hidden])")`), false, "no ices in the winter");
  await h.until("!game.foot.in.busy", 12000);
  assert.equal(await h.read("game.round.state.units"), 0);
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    await chrome.size(390, 844, 2, true);
    await chrome.go(url, ready);
    await wait(300);
    const was = await h.read("game.foot.in.far"), touch = (type, ...points) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
    await touch("touchStart", [80, 420]);
    for (const y of [400, 380, 360, 350]) { await touch("touchMove", [80, y]); await wait(40); }
    await wait(900);
    await touch("touchEnd");
    assert.ok(await h.read("game.foot.in.far") - was > 0.5, "up the aisle by thumb");
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); await forget(); }
});

test("what the shop that never shuts has is by the month that it is there, and not by the day that the night began on", { skip, timeout: 60000 }, async () => {
  const world = loadPlace("catford"), shop = world.shops.findIndex((s) => s.hours?.always), shown = () => h.read(`["cuppa", "lolly"].filter((k) => document.querySelector("#goods [data-kind=" + k + "]"))`);
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-04-30&t=23:59&sky=clear&calm&view=counter&shop=${shop}`, "window.game?.frames > 5 && !!game.foot?.in");
  await h.until("!!document.querySelector('#goods [data-kind=lager]')");
  assert.deepEqual(await shown(), ["cuppa"]);
  await chrome.evaluate("game.round.pass(3), 1");
  await wait(300);
  assert.deepEqual(await shown(), ["lolly"], "it is May by now");
  assert.deepEqual(chrome.messages, []);
});

/** The friends outside the cafe on a Friday night, from the bench that is nearest to them, or from above it. */
const friday = `place=catford&d=2026-12-18&seat=17&t=23:20&sky=clear`;

test("music that reaches the bench keeps the cold off while the map is looked at", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?${friday}&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate("game.round.plan.callers.length = 0, 1");
  await h.until("game.round.warmth() === 'music'", 3000);
  await h.goUp();
  assert.equal(await h.read("game.round.warmth()"), "music", "it is the bench that is in the cold, and not whoever looks down on it");
  await chrome.evaluate("game.round.pass(20, { away: true }), 1");
  assert.equal(await h.read("game.round.state.cold"), false);
  assert.deepEqual(chrome.messages, []);
});

test("nothing that could be heard close by goes on under the cover, whether or not the sound was on when it was left", { skip, timeout: 60000 }, async () => {
  const shop = loadPlace("catford").shops.findIndex((s) => s.hours?.always), going = "[...window.waves].filter((w) => !w.told).length";
  for (const quiet of [false, true]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-12-30&t=22:00&sky=clear&calm&view=counter&shop=${shop}`, "window.game?.frames > 5 && !!game.foot?.in");
    await h.read(`((() => { window.waves = new Set(); const { start, stop } = AudioScheduledSourceNode.prototype; AudioScheduledSourceNode.prototype.start = function (...a) { if (this instanceof OscillatorNode) waves.add(this); return start.apply(this, a); }; AudioScheduledSourceNode.prototype.stop = function (...a) { this.told = true; return stop.apply(this, a); }; })(), 1)`);
    await h.press("#sound");
    await h.until(`game.sound.on && ${going} > 0`, 4000);
    if (quiet) { await h.press("#sound"); await h.until("!game.sound.on"); }
    await h.press("#leave");
    await h.until("game.screen === 'cover' && document.getElementById('making').hidden", 9000);
    if (quiet) { await h.press("#sound"); await h.until("game.sound.on"); }
    await wait(600);
    assert.equal(await h.read(going), 0, quiet ? "nor once it is turned on again" : "the fridges have stopped");
  }
  assert.deepEqual(chrome.messages, []);
  await forget();
});

test("a phone lets go of a place that it has left, though somebody was playing music there", { skip, timeout: 90000 }, async () => {
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  try {
    await chrome.go(`http://127.0.0.1:${PORT}/?${friday}&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    await chrome.evaluate("(window.was = new WeakRef(game.world), 1)");
    await h.press("#sound");
    await h.until("game.sound.on && game.sound.party.title && game.sound.party.beats() !== null", 9000);
    await wait(500);
    await chrome.evaluate("game.playAt('park', { y: 2026, m: 10, d: 1 }, {}), 1");
    await h.until("game.world?.place === 'park' && game.mode === 'seat'", 20000);
    await wait(1500);
    for (let i = 0; i < 3; i++) { await chrome.send("HeapProfiler.collectGarbage"); await wait(200); }
    assert.equal(await h.read("window.was.deref()?.place ?? null"), null);
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await forget(); }
});

test("a shop that shuts serves whoever is in it, and its door then says when it opens and does nothing", { skip, timeout: 60000 }, async () => {
  const world = loadPlace("catford"), door = world.doors.findLast((d) => d.does === "chicken"), { hours } = world.shops.findLast((s) => s.room === "chicken"), a = (door.f * Math.PI) / 180, t = hours.shuts - 4, inside = "game.mode === 'foot' && !!game.foot.in";
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&t=${Math.floor(t / 60)}:${t % 60}&sky=clear&calm&view=foot&x=${door.x + Math.sin(a) * 1.5}&y=${door.y + Math.cos(a) * 1.5}&yaw=${(door.f + 180) % 360}`, "window.game?.frames > 5 && game.mode === 'foot'");
  await h.until("document.getElementById('tag-foot').textContent.startsWith('Go in')", 2000);
  await hold("Enter");
  await h.until(inside);
  await chrome.evaluate("game.round.pass(20), 1");
  assert.ok(await h.read("game.round.state.t") > hours.shuts);
  await hold("3");
  await h.until("document.getElementById('says').textContent.startsWith('“There you go')", 9000);
  assert.deepEqual(await h.read(`[game.round.state.got, ${inside}]`), [["pop"], true], "whoever has asked is served first");
  await hold("Escape");
  await h.until("game.mode === 'foot' && !game.foot.in");
  await chrome.evaluate("game.foot.yaw += 180, 1");
  await h.until("!document.getElementById('tag-foot').matches('.quiet, [hidden]')", 2000);
  assert.deepEqual(await h.read("(({ textContent, disabled }) => [textContent, disabled])(document.getElementById('tag-foot'))"), [`Shut. Opens again at ${spokenTime(hours.opens)}`, true]);
  await hold("Enter");
  await h.click(...(await h.read(`(() => { const r = document.getElementById("tag-foot").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)));
  await wait(300);
  assert.deepEqual(await h.read("[game.mode, game.foot.in]"), ["foot", null]);
  assert.deepEqual(chrome.messages, []);
});

test("the street, a shelter in the rain, a shop and the park at night are each heard as what they are", { skip, timeout: 90000 }, async () => {
  const { x, y, f } = loadPlace("catford").north.shelters[0], told = "window.told", listen = async (query) => {
    await chrome.go(`http://127.0.0.1:${PORT}/?${query}&calm`, "window.game?.frames > 5");
    assert.equal(await h.read("game.sound.on"), false, "silent until it is asked for");
    await h.read(`((() => { const { sound } = game, told = (window.told = { calls: 0 }); for (const k of ["scene", "near"]) { const was = sound[k]; sound[k] = (m) => { told[k] = m; told.calls++; was.call(sound, m); }; } })(), 1)`);
    await h.press("#sound");
    await h.until(`game.sound.on && ${told}.scene?.near && ${told}.near`, 4000);
    await wait(600);
  };
  await listen(`place=catford&d=2026-12-30&t=14:00&sky=rain&view=foot&x=${x}&y=${y}&yaw=${f}`);
  assert.ok(await h.read(`${told}.scene.near.rain.shelter > 0 && ${told}.scene.near.rain.hood === 0 && ${told}.scene.often.train > 0`));
  await h.until(`${told}.near.cars.length > 0`, 20000);
  await h.press("#sound");
  await wait(300);
  const calls = await h.read(`${told}.calls`), near = await h.read(`(${told}.near = null, 1)`);
  await wait(500);
  assert.ok(near && await h.read(`${told}.near === null`) && calls > 0, "nothing is looked for while it is off");
  await listen("place=catford&d=2026-12-30&t=18:00&sky=clear&view=counter");
  assert.ok(await h.read(`${told}.near.inside && ${told}.scene.near.inside && !${told}.near.motor`));
  await listen("d=2026-12-30&t=26:30&sky=clear&seat=26&hear=vixen,owl,nonsense");
  assert.deepEqual(await h.read(`[${told}.scene.often.train, ${told}.scene.birds.robin, ${told}.scene.soon, ${told}.near.cars.length]`), [0, 0, ["vixen", "owl"], 0]);
  await wait(1500);
  assert.deepEqual(chrome.messages, []);
  await forget();
});

test("on a phone, either way up, every button is on the page, uncovered and as big as a finger", { skip, timeout: 60000 }, async () => {
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const wrong = `(() => { const out = []; for (const b of document.querySelectorAll("button, #sweep, #day, #cloudless")) { if (!b.getClientRects().length || b.closest("#benches, #list, .quiet")) continue; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (r.x < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || !b.contains(document.elementFromPoint(x, y)) || r.height < 43.5 || r.width < 43.5) out.push([b.id || b.textContent, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(" ")); } return out; })()`;
  try {
    await chrome.go(`http://127.0.0.1:${PORT}/?calm`, "window.game?.frames > 3 && game.screen === 'cover'");
    await h.press("#sit");
    await h.seated();
    for (const [w, tall] of [[390, 844], [390, 664], [360, 640], [844, 390]]) {
      await chrome.size(w, tall, 2, true);
      await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=37&t=15:40&thing=crossword`, "window.game?.frames > 5 && game.mode === 'seat'");
      assert.ok(await h.read(`matchMedia("(pointer: coarse)").matches`));
      await chrome.evaluate(`document.querySelector("[data-errand=speaker]").click(), game.round.state.units = 12.25, 1`);
      await words("play", "Stop");
      await h.until("!document.getElementById('steady').hidden");
      assert.deepEqual(await h.read(wrong), [], `${w} by ${tall}`);
      await chrome.evaluate(`game.round.open(), game.stage.seats.hands.smoking = { burnt: 0.1, lit: true, t: 0, act: null }, document.getElementById("open").click()`);
      await wait(200);
      assert.ok(await h.read(`["swig", "toke", "open", "up", "high"].every((id) => !document.getElementById(id).hidden && (document.getElementById(id).ariaLabel || document.getElementById(id).innerText))`), "with a drink and a rollup out");
      assert.deepEqual(await h.read(wrong), [], `${w} by ${tall}, with the bag open`);
      await chrome.evaluate(`document.querySelector("[data-errand=feed]").click()`);
      await wait(200);
      assert.deepEqual(await h.read(wrong), [], `${w} by ${tall}, with the food out`);
      await chrome.evaluate(`document.getElementById("when").click()`);
      await wait(200);
      assert.deepEqual(await h.read(wrong), [], `${w} by ${tall}, with the clock open`);
      await chrome.go(`http://127.0.0.1:${PORT}/?place=catford`, "window.game?.frames > 3 && game.mode === 'opening' && !document.getElementById('dial').hidden");
      await chrome.evaluate(`document.getElementById("sweep").value = 640, document.getElementById("sweep").dispatchEvent(new Event("input")), 1`);
      assert.match(await h.read("document.getElementById('about').textContent"), /best.+ends the one you left/, "in its longest words");
      await wait(100);
      assert.deepEqual(await h.read(wrong), [], `${w} by ${tall}, choosing an afternoon`);
      assert.ok(await h.read("document.getElementById('print').clientHeight - document.getElementById('dial').offsetHeight > 60"), `${w} by ${tall}, with something of the picture to be seen`);
    }
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); await forget(); }
});

test("a finger drags the view, and its first tap on a bench names it and its second sits there", { skip, timeout: 60000 }, async () => {
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await chrome.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  const touch = (type, ...at) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: at.length ? [{ x: at[0], y: at[1] }] : [] });
  const tap = async ([x, y]) => { await touch("touchStart", x, y); await wait(40); await touch("touchEnd"); await wait(500); };
  try {
    await chrome.size(390, 844, 2, true);
    await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&seat=91&t=15:40`, "window.game?.frames > 5 && game.mode === 'seat'");
    const yaw = await h.read("game.stage.camera.rotation.y");
    await touch("touchStart", 100, 150);
    for (let x = 110; x <= 220; x += 10) { await touch("touchMove", x, 150); await wait(16); }
    await touch("touchEnd");
    await wait(300);
    assert.notEqual(await h.read("game.stage.camera.rotation.y"), yaw, "the view turned");
    await chrome.evaluate(`document.getElementById("high").click()`);
    await h.until("game.mode === 'up'", 5000);
    await wait(300);
    const signs = `[...document.querySelectorAll("#benches button:not(.chosen)")].filter((b) => b.style.visibility !== "hidden").map((b) => [b, b.getBoundingClientRect()]).map(([b, r]) => [r.x + r.width / 2, r.y + r.height / 2, +b.dataset.seat, b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))]).filter((s) => s[3] && s[2] !== game.round.state.seat)`;
    const [x, y, seat] = (await h.read(signs))[0];
    await chrome.evaluate(`window.clicks = 0, document.getElementById("benches").addEventListener("click", () => clicks++)`);
    await tap([x, y]);
    assert.deepEqual(await h.read(`[game.mode, +document.querySelector("#benches .chosen").dataset.seat, window.clicks]`), ["up", seat, 1], "the first tap only names it");
    await tap(await h.read(`(() => { const r = document.querySelector("#benches .chosen").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`));
    await h.until("game.mode === 'seat'", 8000);
    assert.equal(await h.read("game.round.state.seat"), seat);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); }
});

const bearing = () => h.read("-game.stage.camera.rotation.y * 180 / Math.PI"), between = (a, b) => (((b - a) % 360) + 540) % 360 - 180;
/** The ground at the middle of the picture, in metres, near enough. */
const middle = () => h.read("(() => { const c = game.stage.camera, d = c.getWorldDirection(c.position.clone()), k = 95 / -d.y; return [c.position.x + d.x * k, -(c.position.z + d.z * k)]; })()");

test("the picture from above turns under the mouse, by its buttons and by the keys, and everything in it still answers", { skip, timeout: 90000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=14:30&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  assert.ok(await h.read("document.getElementById('compass').hidden"), "there is nothing to turn on the bench");
  await h.goUp();
  await chrome.evaluate("window.menus = [], addEventListener('contextmenu', (ev) => menus.push(ev.defaultPrevented)), 1");
  const b = await h.box(), x = b.x + b.w * 0.6, y = b.y + b.h * 0.7;
  for (const [name, how] of Object.entries({ right: { button: "right" }, shift: { modifiers: 8 }, ctrl: { modifiers: 2 } })) {
    const from = await bearing(), at = await middle();
    await chrome.mouse.move(x, y);
    await chrome.mouse.down(x, y, how);
    for (let i = 1; i <= 8; i++) { await chrome.mouse.move(x - i * 20, y); await wait(12); }
    await chrome.mouse.up(x - 160, y);
    await wait(150);
    assert.ok(Math.abs(between(from, await bearing()) - 48) < 1, `${name}: ${between(from, await bearing())} degrees`);
    const now = await middle();
    assert.ok(Math.hypot(now[0] - at[0], now[1] - at[1]) < 0.5, `${name} turns it about its middle`);
  }
  assert.ok((await h.read("menus")).every(Boolean), "no menu comes up over it");

  const step = await bearing();
  await h.press("#clockwise");
  assert.ok(Math.abs(between(step, await bearing()) + 45) < 0.1);
  await h.press("#anticlockwise");
  await h.press("#anticlockwise");
  assert.ok(Math.abs(between(step, await bearing()) - 45) < 0.1);
  const hold = async (key, code, more = {}) => { const from = await bearing(); await chrome.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, ...more }); await wait(400); await chrome.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, ...more }); await wait(120); const to = await bearing(); await wait(120); assert.equal(await bearing(), to, "it stops when the key is let go"); return between(from, to); };
  assert.ok(await hold("q", "KeyQ") > 8);
  assert.ok(await hold("e", "KeyE") < -8);
  assert.ok(await hold("ArrowLeft", "ArrowLeft", { modifiers: 8, windowsVirtualKeyCode: 37 }) > 8);
  await h.press("#north");
  assert.ok(Math.abs(between(0, await bearing())) < 0.1, "north is one press away");
  // W A S D goes the way the picture faces, as far over a corner as along a side.
  const goes = async (...keys) => {
    const from = await middle();
    for (const [type, on] of [["keyDown", true], ["keyUp", false]]) { for (const k of keys) await chrome.send("Input.dispatchKeyEvent", { type, key: k, code: `Key${k.toUpperCase()}` }); if (on) await wait(500); }
    await wait(80);
    const to = await middle();
    return [to[0] - from[0], to[1] - from[1]];
  };
  for (const [keys, way] of [[["w"], 0], [["d"], 90], [["s"], 180], [["a"], 270], [["w", "d"], 45], [["s", "a"], 225]]) {
    const [e, n] = await goes(...keys), far = Math.hypot(e, n);
    assert.ok(far > 20 && far < 400 && Math.abs(between((Math.atan2(e, n) * 180) / Math.PI, way)) < 3, `${keys}: ${e}, ${n}`);
  }
  await h.press("#clockwise");
  const [e, n] = await goes("w");
  assert.ok(Math.abs(between((Math.atan2(e, n) * 180) / Math.PI, await bearing())) < 3, `up the picture once it is turned: ${e}, ${n}`);
  await goes("s");
  await h.press("#anticlockwise");

  let tried = 0;
  for (const turns of [1, 2, 3]) {
    // Three eighths of a turn at a time.
    for (let i = 0; i < 3; i++) await h.press("#clockwise");
    await wait(150);
    const signs = await h.signs(), benches = await h.benches(), about = `${turns * 3} eighths round`;
    assert.deepEqual(signs.filter((s) => !s.clear).map((s) => s.seat), [], `${about}: nothing covers a sign`);
    // Benches that stand apart, so that there is no doubt which is meant.
    const bench = benches.find((p) => benches.every((q) => q === p || Math.hypot(p.x - q.x, p.y - q.y) > 40) && p.x < b.x + b.w * 0.8 && p.x > b.x + b.w * 0.2);
    if (bench) {
      tried++;
      await chrome.mouse.move(bench.x, bench.y);
      await h.until(`document.querySelector("#benches .chosen")?.dataset.seat === "${bench.seat}"`, 1500);
      await chrome.mouse.move(bench.x + 25, bench.y + 60);
      await chrome.mouse.down(bench.x + 25, bench.y + 60);
      for (let i = 1; i <= 6; i++) { await chrome.mouse.move(bench.x + 25 + i * 8, bench.y + 60 - i * 3); await wait(12); }
      await chrome.mouse.up(bench.x + 73, bench.y + 42);
      await wait(150);
      const moved = (await h.benches()).find((p) => p.seat === bench.seat);
      assert.ok(moved && moved.x - bench.x > 15 && moved.y < bench.y - 3, `${about}: the ground goes the way the hand does`);
    }
    // A press of the right button on a sign is not a choice of bench.
    const sign = (await h.signs()).find((s) => s.clear);
    await chrome.mouse.move(sign.x, sign.y);
    await chrome.mouse.down(sign.x, sign.y, { button: "right" });
    await chrome.mouse.up(sign.x, sign.y);
    await wait(100);
    assert.equal(await h.read("game.mode"), "up");
  }
  assert.ok(tried, "a bench was in sight at one of them");
  const sign = (await h.signs()).find((s) => s.clear && s.seat !== 8);
  await h.click(sign.x, sign.y);
  await h.seated();
  await wait(100);
  assert.equal(await h.seat(), sign.seat);
  const { f, side } = await h.read(`({ f: game.world.seats[${sign.seat}].f, side: game.round.state.side })`);
  assert.ok(Math.abs(between(f + side * 180, await bearing())) < 0.1, "and the walk back down ends facing the way the bench does");
  assert.ok(await h.read("document.getElementById('compass').hidden"));
  assert.deepEqual(chrome.messages, []);
});

test("two fingers turn the picture from above and draw it closer, and what is between them stays there", { skip, timeout: 60000 }, async () => {
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await chrome.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  const touch = (type, ...points) => chrome.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  try {
    await chrome.size(390, 844, 2, true);
    await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=14:30&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    await chrome.evaluate(`document.getElementById("high").click()`);
    await h.until("game.mode === 'up'");
    await wait(300);
    // The first finger is on a bench's sign, and the second across the picture from it.
    const sign = (await h.signs()).find((s) => s.clear), b = await h.box(), other = [2 * (b.x + b.w / 2) - sign.x, sign.y + 120], mid = [(sign.x + other[0]) / 2, (sign.y + other[1]) / 2];
    const place = (turn, far) => [[sign.x, sign.y], other].map(([x, y]) => { const c = Math.cos(turn) * far, s = Math.sin(turn) * far, dx = x - mid[0], dy = y - mid[1]; return [mid[0] + dx * c - dy * s, mid[1] + dx * s + dy * c]; });
    const floor = await h.read("game.stage.camera.position.y - 95"), under = () => h.read(`(() => { const c = game.stage.camera, r = document.getElementById("print").getBoundingClientRect(), d = c.position.clone().set((${mid[0]} - r.x) / r.width * 2 - 1, 1 - (${mid[1]} - r.y) / r.height * 2, 0.5).unproject(c).sub(c.position), k = (${floor} - c.position.y) / d.y; return [c.position.x + d.x * k, -(c.position.z + d.z * k), c.position.y]; })()`);
    const from = await bearing(), was = await under();
    await touch("touchStart", place(0, 1)[0]);
    await touch("touchStart", ...place(0, 1));
    for (let i = 1; i <= 12; i++) { await touch("touchMove", ...place((i / 12) * (Math.PI / 3), 1)); await wait(16); }
    await wait(150);
    assert.ok(Math.abs(between(from, await bearing()) + 60) < 1.5, `turned ${between(from, await bearing())}`);
    const now = await under();
    assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) < 1, `the ground slipped by ${Math.hypot(now[0] - was[0], now[1] - was[1])} m`);
    for (let i = 1; i <= 12; i++) { await touch("touchMove", ...place(Math.PI / 3, 1 + i / 24)); await wait(16); }
    await wait(150);
    assert.ok((await under())[2] < now[2] - 20, "drawing them apart comes closer");
    await touch("touchEnd", place(Math.PI / 3, 1.5)[0]);
    await touch("touchEnd");
    await wait(300);
    assert.equal(await h.read("game.mode"), "up", "letting go is not a tap on a bench");
    const at = await bearing(), [x, y] = [b.x + b.w * 0.3, b.y + b.h * 0.4];
    await touch("touchStart", [x, y]);
    for (let i = 1; i <= 8; i++) { await touch("touchMove", [x + i * 8, y]); await wait(16); }
    await touch("touchEnd");
    await wait(200);
    assert.equal(await bearing(), at, "one finger afterwards only moves it");
    const north = await h.read(`(() => { const r = document.getElementById("north").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; })()`);
    assert.ok(north[2] >= 44 && north[3] >= 44);
    await touch("touchStart", north.slice(0, 2));
    await touch("touchEnd");
    await wait(300);
    assert.ok(Math.abs(between(0, await bearing())) < 0.1);
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); }
});

test("a bench without a back is sat on facing the view, and either way that is asked for", { skip, timeout: 60000 }, async () => {
  const at = (q) => chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&t=14:30&calm&${q}`, "window.game?.frames > 5 && game.mode === 'seat'");
  const facing = () => h.read("(Math.round(-game.stage.camera.rotation.y * 180 / Math.PI) + 720) % 360"), side = () => h.read("game.round.state.side"), ways = "[...document.querySelectorAll('#ways button')]";
  const swings = async (go) => { const from = await facing(), was = await side(); await go(); await h.until(`game.round.state.side !== ${was} && game.mode === "seat"`); await wait(150); assert.equal(Math.abs(((await facing()) - from + 540) % 360 - 180), 180); };
  await at("seat=8");
  assert.ok(await h.read("document.getElementById('round').hidden"), "a back leaves one way to sit");
  await at("seat=44&side=0");
  assert.equal(await side(), 0, "an address may say which side");
  await at("seat=44");
  assert.equal(await side(), 1, "and one that does not opens on the view");
  await swings(() => h.press("#round"));
  await swings(() => key("x"));
  assert.ok(await h.drag() > 5, "dragging still looks around");

  await h.goUp();
  assert.deepEqual(await h.read(`${ways}.map((b) => [b.textContent, b.getAttribute("aria-pressed")])`), [["Face south", "false"], ["Face north", "true"]]);
  await key("x");
  await h.until(`${ways}[0].getAttribute("aria-pressed") === "true"`);
  await h.press("#ways button:first-child");
  await h.seated();
  assert.deepEqual([await h.seat(), await side()], [44, 0], "sitting back down the other way round");
  await h.goUp();
  const table = (await h.signs()).find((s) => s.clear && [36, 37, 38, 39, 43].includes(s.seat));
  await chrome.mouse.move(table.x, table.y);
  await h.until(`document.querySelector("#benches .chosen").dataset.seat === "${table.seat}" && !document.getElementById("ways").hidden`);
  await h.press("#ways button:first-child");
  await h.seated();
  assert.deepEqual([await h.seat(), await side()], [table.seat, 0], "and on another bench, by the way to face");
  assert.deepEqual(chrome.messages, []);
});

test("a finger turns a sitter round, and picks the side of a bench from above", { skip, timeout: 60000 }, async () => {
  await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await chrome.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  const tap = async (selector) => { const [x, y] = await h.read(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await chrome.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await wait(40); await chrome.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await wait(400); };
  try {
    for (const [w, tall] of [[390, 844], [844, 390]]) {
      await chrome.size(w, tall, 2, true);
      await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=37&t=14:30&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
      assert.equal(await h.read("game.round.state.side"), 1);
      await tap("#round");
      await h.until("game.round.state.side === 0 && game.mode === 'seat'");
      await tap("#high");
      await h.until("game.mode === 'up'");
      await wait(300);
      assert.deepEqual(await h.read(`[...document.querySelectorAll("#ways button")].filter((b) => { const r = b.getBoundingClientRect(), p = document.getElementById("print").getBoundingClientRect(); return r.height < 43.5 || r.x < p.x || r.right > p.right || r.y < p.y || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).length`), 0, `${w} by ${tall}`);
      const other = await h.read(`+[...document.querySelectorAll("#benches button:not(.chosen)")].find((b) => { const r = b.getBoundingClientRect(); return [36, 38, 39].includes(+b.dataset.seat) && b.style.visibility !== "hidden" && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).dataset.seat`);
      await tap(`#benches [data-seat="${other}"]`);
      assert.deepEqual(await h.read(`[game.mode, document.querySelector("#ways [aria-pressed=true]") === document.querySelector("#ways button:last-child")]`), ["up", true], "the first tap names it, facing the view");
      await tap("#ways button:first-child");
      await h.seated();
      assert.deepEqual(await h.read("[game.round.state.seat, game.round.state.side]"), [other, 0]);
    }
    assert.deepEqual(chrome.messages, []);
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); }
});

test("an afternoon chosen after another has everything the first had, and leaves nothing behind", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title&calm`, "window.game?.frames > 3");
  await chrome.evaluate("localStorage.clear()");
  const from = async (id) => { await h.press(`#list [data-id="${id}"]`); await h.until(`game.mode === "opening" && document.querySelector('#list [data-id="${id}"]').ariaPressed === "true"`); await wait(200); await h.press("#begin"); await h.until("game.mode === 'seat'", 8000); };
  const asked = async () => {
    await chrome.evaluate(`(() => { const { state, plan } = game.round; state.settled = 5; plan.callers.forEach((c, i) => { c.t = i ? 1e9 : 0; }); for (let i = 0; i < 4 && !state.caller; i++) game.round.pass(0.5); })()`);
    await h.until("game.round.state.caller && document.getElementById('tag-end').textContent === 'Budge up' && !document.getElementById('tag-end').matches('.quiet, [hidden]')", 8000);
    assert.ok(await h.read("!document.getElementById('open').hidden && !document.getElementById('up').disabled"), "nothing else has to wait for it");
  };
  await h.press("#other-one");
  const left = [];
  for (const id of ["first", "gaps", "short"]) {
    await from(id);
    if (id === "gaps") { await asked(); await h.press("#tag-end"); await h.until("!!game.round.state.company", 2000); }
    if (id === "short") {
      await asked();
      const t = await h.read("game.round.state.t");
      await chrome.evaluate("game.round.pass(1), 1");
      await wait(300);
      assert.ok(await h.read(`!!game.round.state.caller && game.round.state.t > ${t}`), "the clock goes on");
      await chrome.evaluate("(() => { while (game.round.state.caller) game.round.pass(1); })()");
      await h.until("document.getElementById('says').textContent.startsWith('They give it a while')", 3000);
      assert.deepEqual(await h.read("[game.round.state.company, document.getElementById('tag-end').textContent]"), [null, "Shuffle along"]);
    }
    if (id === "first") await h.until(`document.getElementById("near").textContent.startsWith("You are in")`, 6000);
    left.push(await h.read("game.renderer.info.memory.textures"));
    await h.press("#leave");
    await h.until("game.screen === 'cover'");
    assert.equal(await h.read(`document.getElementById("near").textContent`), "", "nobody at home is told about the shade");
    await h.press("#other-one");
  }
  assert.equal(left[2], left[1], "no pictures are left on the graphics card");
});

const says = () => h.read("document.getElementById('says').textContent"), forget = () => chrome.evaluate("localStorage.clear(), 1");

test("a coffee is sipped out on the bench or from the bag, and says where it came from by the cafe's corner", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?calm&place=catford`, "window.game?.frames > 3");
  const seat = await h.read("game.world.seats.findIndex((s) => /by Hawstead Road$/.test(s.near ?? ''))");
  assert.ok(seat >= 0);
  await chrome.go(`http://127.0.0.1:${PORT}/?calm&place=catford&d=2026-12-20&t=11:30&seat=${seat}&sky=frozen`, "window.game?.frames > 3 && game.mode === 'seat'");
  await key("3");
  await h.until("game.round.state.out?.kind === 'coffee'");
  assert.match(await says(), /pavement/);
  await key("3");
  await h.until("game.round.state.log.some((e) => e.type === 'sip')");
  assert.ok(await h.read("game.round.state.out.done >= 2"));
  await h.until("!game.stage.seats.hands.drinking");
  await key("6");
  await h.until("game.round.state.out?.kind === 'crossword'");
  const had = await h.read("game.round.state.bag.coffee.done");
  await key("3");
  await h.until(`game.round.state.bag.coffee.done === ${had} + 2`);
  assert.equal(await h.read("game.round.state.out.kind"), "crossword", "the crossword stays out");
});

test("an afternoon is gone on with after the page is opened again, and one can does for the bag and the hand", { skip, timeout: 90000 }, async () => {
  const at = `http://127.0.0.1:${PORT}/?calm`, open = () => chrome.go(at, "window.game?.frames > 3 && game.screen === 'cover'"), hidden = (id) => h.read(`document.getElementById("${id}").hidden`);
  await open();
  await forget();
  await open();
  assert.ok(await hidden("go-on"), "there is nothing to go back to at first");
  await h.press("#sit");
  await h.until("game.mode === 'seat' && game.round.state.out?.kind === 'tea'");
  await h.until("!document.getElementById('open').disabled");
  await h.take("lager");
  await h.until("!document.getElementById('swig').hidden");
  await h.press("#swig");
  await h.until("game.round.state.units === 0.25 && document.querySelector('[data-kind=lager] b').textContent === 'Swig'");
  assert.equal(await h.read("game.round.state.out.kind"), "tea", "the tea stays out");
  await chrome.evaluate("game.round.state.dog = true, game.round.state.company = { who: 2, until: 1200 }, game.round.pass(3), game.round.state.well = 40, 1");
  const left = await h.read("(({ t, seat, end, out }) => ({ t, seat, end, done: out.done }))(game.round.state)");
  await open();
  assert.ok(!await hidden("go-on"));
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /^It's 1\d:\d\d on 1 October, in .+ tea\. Sitting down afresh ends it\.$/);
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  const found = await h.read("(({ t, seat, end, out, units, dog, company }) => ({ t, seat, end, done: out.done, units, dog, who: company.who }))(game.round.state)");
  assert.deepEqual([found.seat, found.end, found.units, found.dog, found.who], [left.seat, left.end, 0.25, true, 2]);
  assert.ok(found.t >= left.t && found.t < left.t + 2 && found.done >= left.done, "no time has gone by");
  // The clue in hand with its letters, a lit rollup, and the piece that was on, which is silent until it is asked for.
  await h.take("crossword");
  await h.until("!document.getElementById('scrap').hidden");
  await chrome.evaluate("(() => { const l = document.getElementById('letters'); l.value = 'zz'; l.dispatchEvent(new Event('input')); document.getElementById('toke').click(); game.sound.speaker.cue('Thirteen Crows'); return 1; })()");
  await h.until("game.stage.seats.hands.smoking?.lit && !game.stage.seats.hands.smoking.act");
  const clue = await h.read("document.getElementById('clue').textContent");
  await open();
  await h.press("#go-on");
  await h.until("game.mode === 'seat' && !document.getElementById('scrap').hidden");
  assert.deepEqual(await h.read("[document.getElementById('clue').textContent, document.getElementById('letters').value, game.stage.seats.hands.smoking?.lit, game.sound.speaker.title, game.sound.speaker.playing]"), [clue, "ZZ", true, "Thirteen Crows", false]);
  // Another tab goes on with it, and then sees it out.
  const other = (change) => chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]); (${change})(s); localStorage[k] = JSON.stringify(s); dispatchEvent(new StorageEvent("storage", { key: k })); return 1; })()`);
  await other("(s) => { s.sitting.n += 3; s.sitting.round.t = 1000; }");
  await h.until("game.screen === 'cover' && document.getElementById('making').hidden");
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /^You took that afternoon up in another tab, and it went on there\. It's 16:40/);
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  assert.ok(await h.read("game.round.state.t >= 1000"), "and it is gone on with from there");
  const before = await h.read(`JSON.stringify(JSON.parse(localStorage["park-bench-simulator"]).sitting)`);
  await other("(s) => { s.over = [s.sitting.id]; delete s.sitting; }");
  await h.until("game.screen === 'cover' && document.getElementById('making').hidden");
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /^That afternoon was ended in another tab\./);
  assert.ok(await hidden("go-on"));
  await other(`(s) => { s.over = []; s.sitting = ${before}; }`);
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  const held = [];
  for (let i = 0; i < 3; i++) {
    await h.press("#leave");
    await h.until("game.screen === 'cover' && !document.getElementById('go-on').hidden");
    if (i === 2) break;
    await h.press("#go-on");
    await h.until("game.mode === 'seat'");
    await wait(300);
    await chrome.send("HeapProfiler.collectGarbage");
    held.push((await chrome.send("Runtime.getHeapUsage")).backingStorageSize / 1e6);
  }
  assert.ok(held[1] - held[0] < 5, `coming and going leaves ${held} MB behind`);
  await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]); s.sitting.round.seats = 900; localStorage[k] = JSON.stringify(s); return 1; })()`);
  await open();
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  assert.match(await says(), /^They've moved the benches/, "a place that has lost benches is begun afresh");
  await h.press("#leave");
  await h.until("game.screen === 'cover'");
  // One begun when finishing things was what counted, as that version wrote it down, beside its best score.
  await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]), { t, seat, end, seats } = s.sitting.round; localStorage[k] = JSON.stringify({ ...s, best: { "park 2026-10-1 8": 70 }, sitting: { ...s.sitting, options: { ...s.sitting.options, bag: ["tea", "lager", "crossword", "chapter", "doze"] }, round: { t, seat, end, seats, out: { kind: "chapter", minutes: 50, done: 12, chill: 1, solved: 0, earns: true }, bag: { tea: 0, chapter: 0, doze: 1 }, used: [8], finished: [], packed: [], spoiled: [], sits: [], strip: [2], tips: [], waiting: 4 } } }); return 1; })()`);
  await open();
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /^You were half way through 1 October, in .+ from the top\.$/);
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  assert.match(await says(), /^Same afternoon, same bench, from the top/);
  assert.deepEqual(await h.read("[game.round.state.seat, game.round.state.warm, game.round.state.t < 1000]"), [8, 0, true]);
  await chrome.evaluate("game.round.state.well = 33, game.round.goHome(), 1");
  await h.until("game.mode === 'end'");
  assert.deepEqual(await h.read("(({ best, well }) => [best, Object.values(well)])(JSON.parse(localStorage['park-bench-simulator']))"), [{ "park 2026-10-1 8": 70 }, [33]], "the old best stays where it was and is not beaten");
  assert.doesNotMatch(await h.read("document.getElementById('ending').textContent"), /70/);
  // How it might have gone better is only told to somebody who asks.
  assert.equal(await h.read("document.getElementById('best').getAttribute('d')"), "");
  assert.ok(await hidden("bettered"));
  await h.press("#better");
  assert.match(await h.read("document.getElementById('bettered').textContent"), /The best found from there: 1\d\d minutes/);
  await h.until("document.getElementById('best').getAttribute('d') !== ''", 20000);
  await open();
  assert.ok(await hidden("go-on"), "one that is over is over");
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("a result stays to be read, and birds say who they are", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=14:40&flock=friends&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await wait(5600);
  await chrome.evaluate(`game.round.state.log.push({ type: "reckoned", after: 5, right: false }), 1`);
  await h.until(`document.getElementById("says").textContent.startsWith("The shade's there already")`);
  const result = await says();
  for (let i = 0; i < 10; i++) { await chrome.evaluate(`game.flock.events.push({ type: "friend", who: "keith" }, { type: "squabble", who: "keith", over: "maureen" }), game.round.state.log.push({ type: "putoff", who: 1 }), 1`); await wait(400); assert.equal(await says(), result); }
  // Somebody asking does not wait, and the result comes back when they have been answered.
  await chrome.evaluate(`game.round.state.log.push({ type: "reckoned", after: 5, right: false }), 1`);
  await wait(300);
  await chrome.evaluate(`(() => { const { round } = game, { pass, state } = round; round.pass = () => { round.pass = pass; state.caller = { type: "dog", who: 0 }; state.log.push({ type: "caller", who: "dog" }); return 0; }; return 1; })()`);
  await words("says", "A brown dog");
  await h.press("#tag-dog");
  await words("says", "Gone in one");
  await h.until(`document.getElementById("says").textContent.startsWith("The shade's there already")`);
  const place = `(() => { const { stage, flock } = game, r = document.getElementById("print").getBoundingClientRect(), v = stage.camera.position.clone(); for (const b of flock.birds) { const p = !b.hidden && !b.fly && stage.flock.find(b.id, v); if (p && p.z < 1 && Math.abs(p.x) < 0.8 && Math.abs(p.y) < 0.7) return { id: b.id, x: r.x + ((p.x + 1) / 2) * r.width, y: r.y + ((1 - p.y) / 2) * r.height }; } return null; })()`;
  await h.until(`${place} !== null`, 15000);
  const bird = await h.read(place);
  await wait(200); // and it may have moved on by the time the finger comes down
  await h.click(bird.x, bird.y);
  await h.until(`/ Likes .+\\./.test(document.getElementById("says").textContent)`, 3000);
  // What the afternoon has to say of its own accord waits until that has been read, and is said then.
  const about = await says();
  await chrome.evaluate(`game.round.state.log.push({ type: "reckoned", after: 5, right: false }), 1`);
  for (let i = 0; i < 6; i++) { await wait(400); assert.equal(await says(), about); }
  await h.until(`document.getElementById("says").textContent.startsWith("The shade's there already")`, 16000);

  // A page held up between the press and the release has still been tapped.
  await wait(300);
  await chrome.evaluate(`document.getElementById("says").textContent = "", 1`);
  await h.until(`${place} !== null`, 15000);
  const again = await h.read(place);
  await chrome.mouse.down(again.x, again.y);
  const busy = chrome.evaluate(`(() => { for (const end = performance.now() + 450; performance.now() < end;); return 1; })()`);
  await wait(50);
  await chrome.mouse.up(again.x, again.y);
  await busy;
  await h.until(`/ Likes .+\\./.test(document.getElementById("says").textContent)`, 3000);
});

test("a thing put away is there again as it was, and somebody dozing hears that time can be hurried", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title`, "window.game?.frames > 3");
  await forget();
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=14:40&thing=doze&calm`, "window.game?.frames > 3 && game.mode === 'seat'");
  await h.until("!document.getElementById('note').hidden && document.getElementById('note').textContent.includes('quicker')", 30000);
  const space = (type) => chrome.evaluate(`dispatchEvent(new KeyboardEvent("${type}", { key: " " })), 1`);
  await space("keydown");
  await h.until("document.getElementById('note').hidden", 3000);
  await space("keyup");
  await h.press("#wake");
  await h.until("!game.round.state.out");
  assert.match(await says(), /^You sit up/);
  const left = await h.read("document.querySelector('[data-kind=doze]').ariaLabel");
  assert.match(left, /^Doze, \d\d minutes left$/);
  await h.goUp();
  await chrome.evaluate(`document.querySelector("#benches [data-seat='13']").click(), 1`);
  await h.seated();
  assert.equal(await h.read("document.querySelector('[data-kind=doze]').ariaLabel"), left, "on the next bench as well");
  assert.deepEqual(await h.read(`[...document.querySelectorAll("#bag button")].filter((b) => b.disabled && b.dataset.kind).length`), 0);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

const key = (k) => chrome.evaluate(`dispatchEvent(new KeyboardEvent("keydown", { key: "${k}" })), dispatchEvent(new KeyboardEvent("keyup", { key: "${k}" })), 1`);
/** Holds the space bar down until something is so. */
const quickly = async (test, ms = 8000) => { const space = (type) => chrome.evaluate(`dispatchEvent(new KeyboardEvent("${type}", { key: " " })), 1`); await space("keydown"); try { await h.until(test, ms); } finally { await space("keyup"); } };
const slide = async (part) => { const b = await h.read(`(({ x, y, width: w, height: t }) => ({ x, y, w, t }))(document.getElementById("sweep").getBoundingClientRect())`), y = b.y + b.t / 2, from = await h.read(`(({ value, min, max }) => (value - min) / (max - min))(document.getElementById("sweep"))`), at = (k) => b.x + 14 + (b.w - 28) * k; await chrome.mouse.move(at(from), y); await chrome.mouse.down(at(from), y); for (let i = 1; i <= 6; i++) await chrome.mouse.move(at(from + ((part - from) * i) / 6), y); return () => chrome.mouse.up(at(part), y); };

test("the clock is a button, and its hands move the sun while they are held", { skip, timeout: 90000 }, async () => {
  const at = `http://127.0.0.1:${PORT}/?calm`, cover = () => chrome.go(at, "window.game?.frames > 3 && game.screen === 'cover'");
  await cover();
  await forget();
  await cover();
  await h.press("#sit");
  await h.until("game.mode === 'seat' && game.round.state.out?.kind === 'tea'");
  await chrome.evaluate("game.round.pass(5), game.round.state.dog = true, 1");
  const was = await h.read("(({ t, out, seat, gone }) => ({ t, done: out.done, seat, gone }))(game.round.state)"), sun = () => h.read("game.stage.plate.uSunDir.value.toArray()");
  await h.press("#when");
  assert.equal(await h.read("document.getElementById('dial').hidden"), false);
  const before = await sun(), height = await h.read("document.getElementById('print').clientHeight");
  let drop = await slide(0.1);
  await h.until("parseInt(document.getElementById('clock').textContent) < 11");
  await wait(100);
  assert.notDeepEqual(await sun(), before, "the sun is moved before the mouse is let go");
  assert.equal(Math.floor(await h.read("game.round.state.t")), Math.floor(was.t), "and nothing is settled yet");
  assert.match(await says(), /won't go down as a best/);
  await drop();
  assert.deepEqual(await h.read(cut), [], "leaves trimmed for the morning are all drawn");
  await key("Escape");
  await h.until("document.getElementById('dial').hidden");
  assert.ok(Math.abs(await h.read("game.round.state.t") - was.t) < 1, "Escape puts the hands back");

  // The arrows move it a minute, and whatever is pressed next lets go of it.
  await key("c");
  drop = await slide(0.15); await drop();
  const set = await h.read("+document.getElementById('sweep').value");
  await chrome.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  await chrome.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  assert.equal(await h.read("+document.getElementById('sweep').value"), set + 1);
  await key("1");
  await h.until("document.getElementById('dial').hidden && game.stage.seats.hands.drinking");
  const now = await h.read("(({ t, out, seat, gone, dog }) => ({ t, done: out.done, seat, gone, dog }))(game.round.state)");
  assert.ok(now.t >= set + 1 && now.t < set + 2 && now.done >= was.done && now.done < was.done + 3 && now.gone < was.gone + 3 && now.dog && now.seat === was.seat, JSON.stringify([was, now]));
  assert.equal(await h.read("document.getElementById('print').clientHeight"), height, "the picture has not moved");

  // Another day, with the same things on the same bench.
  await h.press("#when");
  await chrome.evaluate(`(() => { const d = document.getElementById("day"); d.value = "1987-03-01"; d.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await h.until("game.afternoon?.date.y === 1987 && game.mode === 'seat'");
  assert.match(await says(), /1 March 1987/);
  const then = await h.read("(({ t, out, seat, dog, byHand }) => ({ t: Math.floor(t), kind: out.kind, seat, dog, byHand }))(game.round.state)");
  assert.deepEqual(then, { t: Math.floor(await h.read("game.round.state.t")), kind: "tea", seat: was.seat, dog: true, byHand: true });
  await h.press("#let-go");
  await chrome.evaluate("game.round.pass(2), 1");
  const left = await h.read("Math.floor(game.round.state.t)");
  await cover();
  await h.press("#go-on");
  await h.until("game.mode === 'seat'");
  assert.deepEqual(await h.read("[game.afternoon.date.y, Math.abs(Math.floor(game.round.state.t) - " + left + ") < 2, game.round.state.byHand, game.round.state.out?.kind]"), [1987, true, true, "tea"]);
  await chrome.evaluate("game.round.goHome(), 1");
  await h.until("game.mode === 'end' && game.screen === 'ending'");
  assert.deepEqual(await h.read("[JSON.parse(localStorage['park-bench-simulator']).well ?? {}, JSON.parse(localStorage['park-bench-simulator']).played]"), [{}, 1], "it is no best score");
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("the sun goes down, and nobody has to: the evening goes on into the next morning on the same bench", { skip, timeout: 90000 }, async () => {
  const cover = () => chrome.go(`http://127.0.0.1:${PORT}/?calm`, "window.game?.frames > 3 && game.screen === 'cover'"), saved = () => h.read("JSON.parse(localStorage['park-bench-simulator'])"), clock = () => h.read("document.getElementById('clock').textContent");
  await cover();
  await forget();
  await cover();
  await h.press("#sit");
  await h.seated();
  await chrome.evaluate("game.round.plan.callers.length = 0, game.round.plan.sitters.length = 0, game.round.pass(9), game.round.state.well = 12, game.round.state.t = game.afternoon.sunset - 0.4, 1");
  await quickly("game.round.state.t > game.afternoon.sunset + 0.5");
  assert.match(await says(), /sun/);
  assert.deepEqual(await h.read("[game.mode, game.screen, game.round.state.phase]"), ["seat", "margin", "sitting"]);
  assert.deepEqual(Object.values((await saved()).well), [12], "the afternoon is counted up at once");
  assert.ok(!(await saved()).played, "and is not over");

  // The hands go round to one in the morning, by when it is the day after.
  await h.press("#when");
  assert.equal(await h.read("document.getElementById('dusk').textContent"), "18:34");
  await chrome.evaluate(`document.getElementById("sweep").value = 1505, document.getElementById("sweep").dispatchEvent(new Event("input")), 1`);
  await h.until("document.getElementById('clock').textContent === '01:05'");
  assert.match(await h.read("document.getElementById('place').textContent"), /2 October/);
  await h.press("#let-go");
  await quickly("game.round.state.t > 1505.3");
  await cover();
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /01:05/);
  await h.press("#go-on");
  await h.until("game.mode === 'seat' && game.round.state.t > 1505");

  await chrome.evaluate("game.round.state.litter.push({ k: 'can', x: 1, y: 1, up: 0, turn: 0, on: null }), game.round.state.t = game.afternoon.dawn - 0.4, 1");
  await quickly("game.afternoon?.date.d === 2", 20000);
  await h.until("game.mode === 'seat'", 20000);
  assert.match(await says(), /got light/);
  assert.match(await clock(), /^07:0/);
  assert.ok(await h.read("game.round.state.litter.some((l) => l.k === 'can') && game.screen === 'margin' && !game.round.state.strip.some((s) => s > 5)"));
  const after = await saved();
  assert.deepEqual([after.played, after.sitting?.date.d], [1, 2]);
  assert.equal(await chrome.evaluate(`import("./src/cards.js").then((m) => m.shoebox()).then((all) => all.some((c) => c.date.d === 1 && /got light again/.test(c.back.lines.join())))`), true, "the card is posted");
  await forget();
  assert.deepEqual(chrome.messages, []);
});

/** The start of the words on the cover once the page has been opened again, and what is on the device. */
const kept = () => h.read("JSON.parse(localStorage['park-bench-simulator'] ?? '{}')"), coverOf = (query = "") => chrome.go(`http://127.0.0.1:${PORT}/?calm${query}`, "window.game?.frames > 3 && game.screen === 'cover'"), making = "!document.getElementById('making').hidden";

test("the morning after can be gone on with from the moment it is light, and leaves another tab's afternoon alone", { skip, timeout: 90000 }, async () => {
  await coverOf();
  await forget();
  await coverOf();
  await h.press("#sit");
  await h.seated();
  const night = "game.round.plan.callers.length = 0, game.round.pass(12), game.round.state.can = { left: 300, heat: 0 }, game.round.state.t = game.afternoon.dawn - 0.4, 1";
  await chrome.evaluate(night);
  await quickly(making, 20000);
  const first = (await kept()).sitting;
  assert.deepEqual([first?.date.d, first?.round.can?.left], [2, 300], "the next day is on the device while it is being made");
  await coverOf();
  assert.equal(await h.read("document.getElementById('go-on').hidden"), false, "and can be gone on with if the page goes meanwhile");
  await h.press("#go-on");
  await h.until("game.mode === 'seat'", 20000);
  assert.deepEqual(await h.read("[game.afternoon.date.d, game.round.state.can?.left]"), [2, 300]);

  // Another tab sits down while this one is on its way to the next morning.
  await chrome.evaluate(night);
  await quickly(making, 20000);
  await chrome.evaluate(`Promise.all([import("./src/sittings.js?another"), import("./src/store.js?another")]).then(([{ createSittings }, store]) => createSittings(store).take().keep(${JSON.stringify({ ...first, id: undefined, n: undefined, place: "catford", back: { lines: ["From another tab."], to: ["Nobody"] }, round: { ...first.round, gone: 40, well: 30 } })})).then(() => 1)`);
  const { id } = (await kept()).sitting;
  await h.until("document.getElementById('making').hidden", 20000);
  await wait(3000);
  const after = await kept();
  assert.deepEqual([after.sitting?.id, after.sitting?.place, (after.over ?? []).includes(id)], [id, "catford", false], "it is still there, and not over");
  await h.until("game.screen === 'cover'", 9000);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("an afternoon is a best under the sky it was sat through, whatever the sky is when the page is opened again", { skip, timeout: 90000 }, async () => {
  const best = async () => Object.entries((await kept()).well ?? {}).map(([k, v]) => [k.replace(/^\S+ \S+ ?/, ""), v]);
  await coverOf();
  await forget();
  await chrome.go(`http://127.0.0.1:${PORT}/?calm&choose&place=park&sky=grey`, "window.game?.frames > 3 && !document.getElementById('dial').hidden");
  await h.press("#begin");
  await h.until("game.mode === 'seat'", 20000);
  await chrome.evaluate("game.round.plan.callers.length = 0, game.round.pass(9), game.round.state.well = 12, game.round.state.t = game.afternoon.sunset - 0.4, 1");
  await quickly("game.round.state.t > game.afternoon.sunset + 0.5");
  assert.deepEqual(await best(), [["grey now", 12]]);
  assert.equal((await kept()).sitting.settled?.kind, "grey", "it is written down with the sitting at once");
  const sitting = JSON.stringify((await kept()).sitting);
  // The second time it is as a version that did not write that down had it.
  for (const old of [false, true]) {
    await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]); s.sitting = ${sitting}; s.over = []; ${old ? "delete s.sitting.settled;" : ""} localStorage[k] = JSON.stringify(s); return 1; })()`);
    await coverOf("&sky=rain");
    await h.press("#go-on");
    await h.until("game.mode === 'seat'", 20000);
    assert.equal(await h.read("game.afternoon.kind"), "wet");
    await chrome.evaluate("game.round.goHome(), 1");
    await h.until("game.screen === 'ending'", 9000);
    assert.deepEqual(await best(), [["grey now", 12]], old ? "nor from an older save" : "it is no best in the rain");
  }
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("a best that the sun goes down on during a walk is kept if the page goes before the walk does", { skip, timeout: 90000 }, async () => {
  const best = async () => Object.values((await kept()).well ?? {}), open = () => chrome.go(`http://127.0.0.1:${PORT}/`, "window.game?.frames > 3 && game.screen === 'cover'");
  await open();
  await forget();
  await open();
  await h.press("#sit");
  await h.seated();
  await chrome.evaluate("game.round.plan.callers.length = 0, game.round.pass(9), game.round.state.well = 12, game.round.state.t = game.afternoon.sunset - 0.5, 1");
  await setOff();
  await chrome.evaluate("dispatchEvent(new Event('pagehide')), 1");
  assert.equal(await h.read("game.mode"), "moving");
  const { sitting } = await kept();
  assert.ok(sitting.round.t > 1080);
  assert.deepEqual(await best(), [12]);
  // As a version had it that kept the walk and settled nothing.
  await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]); s.sitting = ${JSON.stringify({ ...sitting, settled: undefined, id: "older" })}; delete s.well; localStorage[k] = JSON.stringify(s); return 1; })()`);
  await open();
  await h.press("#go-on");
  await h.until("game.mode === 'seat'", 20000);
  assert.deepEqual(await best(), [12], "it is settled as it is gone on with");
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("the clock's hands count as moved if the page goes straight after they were put back", { skip, timeout: 60000 }, async () => {
  await coverOf();
  await forget();
  await coverOf();
  await h.press("#sit");
  await h.seated();
  await h.goUp();
  const turned = await h.read(`(() => {
    const press = (key) => dispatchEvent(new KeyboardEvent("keydown", { key })), sweep = document.getElementById("sweep"), kept = () => JSON.parse(localStorage["park-bench-simulator"]).sitting.round.byHand;
    dispatchEvent(new Event("pagehide"));
    const was = kept();
    press("c");
    sweep.value = +sweep.value + 30;
    sweep.dispatchEvent(new Event("input"));
    press("Escape");
    dispatchEvent(new Event("pagehide"));
    return [was, game.round.state.byHand, kept()];
  })()`);
  assert.deepEqual(turned, [false, true, true]);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("the cover and the list say what the clocks do on the nights that they change", { skip, timeout: 60000 }, async () => {
  await coverOf();
  await forget();
  await coverOf();
  await h.press("#sit");
  await h.seated();
  await coverOf();
  const { sitting } = await kept(), cover = "document.querySelector('#cover p').textContent";
  for (const [date, t, says] of [[{ y: 2026, m: 3, d: 28 }, 1515, /^It's 02:15 on 29 March/], [{ y: 2026, m: 10, d: 24 }, 1575, /^It's 01:15 on 25 October/]]) {
    await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k]); s.sitting = ${JSON.stringify({ ...sitting, date, round: { ...sitting.round, t } })}; localStorage[k] = JSON.stringify(s); dispatchEvent(new StorageEvent("storage", { key: k })); return 1; })()`);
    assert.match(await h.read(cover), says);
  }
  await h.press("#other-one");
  await h.until("!document.getElementById('dial').hidden", 20000);
  assert.match(await h.read("document.getElementById('about').textContent"), /01:15/);
  await chrome.evaluate(`(() => { const d = document.getElementById("day"); d.value = "2026-03-28"; d.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await h.until("game.afternoon?.date.m === 3 && !document.getElementById('dial').hidden", 20000);
  await chrome.evaluate(`(() => { const s = document.getElementById("sweep"); s.value = 1515; s.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  assert.deepEqual(await h.read("[document.getElementById('hour').textContent, document.getElementById('begin').textContent]"), ["02:15", "Sit down at 02:15"]);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("today can be begun at an earlier hour than it is, and then begins there", { skip, timeout: 60000 }, async () => {
  await hour(15);
  try {
    await chrome.go(`http://127.0.0.1:${PORT}/?choose&place=park&calm`, "window.game?.frames > 3 && !document.getElementById('dial').hidden");
    await chrome.evaluate(`(() => { const s = document.getElementById("sweep"); s.value = 780; s.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
    assert.equal(await h.read("document.getElementById('begin').textContent"), "Sit down at 13:00");
    await h.press("#begin");
    await h.until("game.mode === 'seat'", 20000);
    assert.deepEqual(await h.read("[Math.floor(game.round.state.t), game.round.state.byHand, document.getElementById('now').hidden]"), [780, true, false], "and the present can be gone to from there");
  } finally { await hour(14); }
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("opened after dark, it is tonight, at the time that it is", { skip, timeout: 60000 }, async () => {
  await hour(22.5);
  try {
    await chrome.go(`http://127.0.0.1:${PORT}/`, "window.game?.frames > 3 && game.screen === 'cover'");
    await forget();
    await chrome.go(`http://127.0.0.1:${PORT}/`, "window.game?.frames > 3 && game.screen === 'cover'");
    assert.match(await h.read("document.querySelector('#cover p').textContent"), /^Your first bench is in the sun, on 1 October/, "nobody's first bench is a dark one unless they ask for it");
    assert.equal(await h.read("document.getElementById('sunny').textContent"), "Sit down tonight", "and tonight is there to be asked for");
    await chrome.go(`http://127.0.0.1:${PORT}/?choose&place=catford`, "window.game?.frames > 3 && !document.getElementById('dial').hidden");
    assert.match(await h.read("[...document.querySelectorAll('#list b')].map((b) => b.textContent).join()"), /Tonight/);
    await h.press("#begin");
    await h.until("game.mode === 'seat'", 10000);
    assert.ok(await h.read("Math.abs(game.round.state.t - 1350) < 5 && !game.round.state.byHand && game.afternoon.lamplit(game.round.state.seat, game.round.state.end, 1350)"));
    assert.match(await says(), /count for as long as you're not cold/, "and it says once what there is to it");
    await chrome.evaluate("game.stage.company.called({ type: 'stranger', who: 0 }), 1");
    await wait(2500);
    assert.deepEqual(chrome.messages, [], "somebody comes up by lamplight");
  } finally { await hour(14); }
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("somebody who has got ahead of the present goes back to it with one button, and nothing counts twice", { skip, timeout: 60000 }, async () => {
  await hour(14);
  await chrome.go(`http://127.0.0.1:${PORT}/?choose&place=catford`, "window.game?.frames > 3 && !document.getElementById('dial').hidden");
  await h.press("#begin");
  await h.until("game.mode === 'seat'", 10000);
  const hidden = () => h.read("document.getElementById('now').hidden"), off = "Math.abs(game.round.state.t - (new Date().getHours() * 60 + new Date().getMinutes()))";
  const ahead = "(({ round: r }) => { const to = r.state.t + 20; for (let i = 0; i < 99 && r.state.t < to; i++) r.pass(to - r.state.t); })(game), 1";
  assert.ok(await hidden(), "there is nothing to go back to");
  await chrome.evaluate("game.round.plan.callers.length = 0, 1");
  await chrome.evaluate(ahead);
  await h.until("!document.getElementById('now').hidden");
  const there = await h.read("(({ t, seat, end, well, gone }) => ({ t, seat, end, well, gone }))(game.round.state)");
  await h.press("#now");
  await h.until("document.getElementById('now').hidden");
  const back = await h.read(`(({ t, seat, end, well, gone, byHand }) => ({ t, seat, end, well, gone, byHand, off: ${off} }))(game.round.state)`);
  assert.ok(back.off < 1.5 && back.gone - there.gone < 0.5 && back.well - there.well < 0.5, JSON.stringify([there, back]));
  assert.deepEqual([back.seat, back.end, back.byHand], [there.seat, there.end, false]);
  assert.match(await says(), /^You've sat through this bit already\. It counts again from 14:\d\d\.$/);
  // The world goes on while it is seen from above.
  await h.goUp();
  const t = await h.read("game.round.state.t");
  await wait(1500);
  const on = (await h.read("game.round.state.t")) - t;
  assert.ok(on > 0.01 && on < 0.2, `${on}`);
  await chrome.evaluate(ahead);
  await h.until("!document.getElementById('now').hidden", 40000);
  await h.press("#now");
  await h.until(`game.mode === 'up' && document.getElementById('now').hidden && ${off} < 1.5`);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("an afternoon can be begun at any time of any day", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01`, "window.game?.frames > 3 && game.mode === 'opening' && !document.getElementById('dial').hidden");
  const go = await h.read("document.getElementById('sweep').value");
  await h.until(`document.getElementById('sweep').value !== "${go}"`, 3000);
  await chrome.evaluate(`(() => { const d = document.getElementById("day"); d.value = "2027-07-15"; d.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await h.until("game.mode === 'opening' && game.afternoon?.date.y === 2027 && !document.getElementById('dial').hidden", 8000);
  assert.equal(await h.read("document.getElementById('begin').textContent"), "Sit down at 18:06", "with the time that it would begin");
  await (await slide(0.13))();
  await h.until("document.getElementById('begin').textContent.startsWith('Sit down at 0')");
  const at = await h.read("+document.getElementById('sweep').value");
  await wait(600);
  assert.equal(await h.read("+document.getElementById('sweep').value"), at, "it stays where it is put");
  await h.press("#begin");
  await h.until("game.mode === 'seat'", 10000);
  assert.ok(await h.read(`Math.abs(game.round.state.t - ${at}) < 2 && game.round.state.byHand && document.getElementById("dial").hidden`));
  assert.equal(await h.read("game.round.light()"), 2, "and it begins in the sun");
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("the football is turned off by its button or by the radio itself, and turned on again where it was", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&thing=radio&done=0.3&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate("game.round.plan.callers.length = 0, 1");
  const label = (q) => h.read(`document.querySelector("#bag [data-kind=radio] ${q}").textContent`), done = () => h.read("(({ out, bag }) => (out ?? bag.radio).done)(game.round.state)");
  assert.equal(await label("b"), "Turn off");
  const before = await done();
  await h.take("radio");
  await h.until("!game.round.state.out");
  assert.match(await says(), /^You switch off/);
  assert.match(await h.read("document.querySelector('[data-kind=radio]').ariaLabel"), /^Football, 3\d minutes left$/);
  await h.take("radio");
  await h.until("game.round.state.out?.kind === 'radio'");
  assert.match(await says(), /^Still nil-nil/);
  assert.ok(await done() >= before);
  const radio = await h.read(`(() => { const { seats: s, camera } = game.stage, v = s.sitter.localToWorld(s.things.anchor("radio")).project(camera), r = document.getElementById("print").getBoundingClientRect(); return [r.x + ((v.x + 1) / 2) * r.width, Math.min(r.bottom - 6, r.y + ((1 - v.y) / 2) * r.height)]; })()`);
  await chrome.mouse.move(...radio);
  await h.until("!document.getElementById('tag-thing').hidden && document.getElementById('tag-thing').textContent === 'Turn off'", 2000);
  await h.click(...radio);
  await h.until("!game.round.state.out");
  // Food goes with whatever is out, and anything else takes its place.
  await h.take("chapter");
  await h.take("orange");
  await h.until("game.stage.seats.hands.drinking && game.round.state.out.kind === 'chapter'");
  await h.until("!game.stage.seats.hands.drinking");
  await h.take("knitting");
  await h.until("game.round.state.out.kind === 'knitting' && game.round.state.bag.chapter");
  assert.deepEqual(chrome.messages, []);
});

test("the margin says how it is to sit there, and when the minutes count", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title`, "window.game?.frames > 3");
  await forget();
  const open = async (query) => { await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&${query}&calm`, "window.game?.frames > 5 && game.mode === 'seat'"); await chrome.evaluate("game.round.plan.callers.length = 0, 1"); }, mood = () => h.read("document.getElementById('mood').textContent");
  await open("seat=8&t=15:38");
  assert.equal(await h.read(`[...document.querySelectorAll("#bag button span")].map((s) => s.textContent).join("")`), "shade-proof", "nothing else in the bag has anything to do with the sun");
  assert.equal(await mood(), "settled in 5 min");
  assert.ok(await h.read("document.querySelector('#tally b').hidden"), "there are no minutes to show yet");
  await chrome.evaluate("game.round.pass(5), 1");
  await h.until("document.getElementById('says').textContent.startsWith(\"That's you settled\")", 20000);
  await quickly("document.getElementById('mood').textContent === 'comfortable' && /^[1-9]\\d* min$/.test(document.querySelector('#tally b').textContent)", 9000);
  await open("seat=8&t=15:46");
  await chrome.evaluate("game.round.state.settled = 5, game.round.pass(1), 1");
  await quickly("/^cold in \\d min$/.test(document.getElementById('mood').textContent)", 15000);
  await quickly("game.round.state.cold && document.getElementById('mood').textContent === 'too cold' && document.getElementById('tally').classList.contains('stopped')", 20000);
  assert.match(await says(), /Nothing counts till you've warmed up/);
  await h.take("lager");
  await h.until("document.getElementById('mood').textContent === \"can's good for 25 min\"");
  await h.until("!game.round.state.cold", 4000);
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("getting up and sitting down again costs nothing, whatever the mouse went over on the way", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&thing=tea&done=0.3&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate("game.round.plan.callers.length = 0, 1");
  await h.goUp();
  assert.equal(await h.read(`+document.querySelector("#benches .chosen").dataset.seat`), 13);
  const other = (await h.benches()).find((b) => b.seat !== 13);
  await chrome.mouse.move(other.x, other.y);
  await h.until(`+document.querySelector("#benches .chosen").dataset.seat === ${other.seat}`, 1000);
  await h.press("#high");
  await h.seated();
  assert.deepEqual(await h.read("[game.round.state.seat, game.round.state.out?.kind, Math.floor(game.round.state.t), game.round.state.log.some((e) => e.type === 'packed')]"), [13, "tea", 940, false]);
});

test("the space bar hurries after a button has been clicked, and does not press it again", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  const space = (type) => chrome.send("Input.dispatchKeyEvent", { type, key: " ", code: "Space", text: type === "keyDown" ? " " : undefined, windowsVirtualKeyCode: 32 });
  const open = () => h.read("!document.getElementById('bag').hidden");
  await h.press("#open");
  assert.ok(await open());
  await h.press("#open");
  assert.ok(!await open());
  const t = await h.read("game.round.state.t");
  await space("keyDown");
  await h.until(`game.round.state.t > ${t} + 4`, 3000);
  await space("keyUp");
  assert.ok(!await open(), "the bag stays shut");
});

test("what is said goes away once it has been read, and a question or an instruction stays", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title`, "window.game?.frames > 1");
  await chrome.evaluate(`(() => { const k = "park-bench-simulator"; localStorage[k] = JSON.stringify({ ...JSON.parse(localStorage[k] ?? "{}"), cold: 1, settled: 1 }); return 1; })()`);
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&thing=tea&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  // Nobody comes to sit down, and no bird turns up to be remarked on, which would be something new to read.
  await chrome.evaluate("game.round.plan.callers.length = 0, game.flock.step = () => {}, game.round.state.settled = 5, 1");
  await wait(5600);
  await chrome.evaluate("game.round.state.log.push({ type: 'cold', kind: 'tea', seat: 13, t: game.round.state.t }), 1");
  await h.until("/tea is cold/.test(document.getElementById('says').textContent)");
  await chrome.evaluate("game.round.state.t += 60, 1");
  await wait(1500);
  assert.equal(await h.read("document.getElementById('says').className"), "", "there is time to read it");
  await h.until("getComputedStyle(document.getElementById('says')).opacity === '0'", 9000);
  await chrome.evaluate(`document.querySelector("[data-errand=feed]").click()`);
  await chrome.evaluate("game.round.state.t += 60, 1");
  await wait(6500);
  assert.equal(await h.read("document.getElementById('says').className"), "", "what the feeder is told stays while there is food in hand");
});

test("the first word about the cold is said once, though the tea is finished meanwhile", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title`, "window.game?.frames > 1");
  await chrome.evaluate(`(() => { const k = "park-bench-simulator", s = JSON.parse(localStorage[k] ?? "{}"); delete s.cold; localStorage[k] = JSON.stringify(s); return 1; })()`);
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate("game.round.plan.callers.length = 0, game.flock.step = () => {}, game.round.pass = () => 0, game.round.state.cold = true, 1");
  await chrome.evaluate(`window.told = [], new MutationObserver(() => told.push(document.getElementById("says").textContent)).observe(document.getElementById("says"), { childList: true, characterData: true, subtree: true }), 1`);
  await chrome.evaluate("game.round.state.log.push({ type: 'cold', kind: 'tea', seat: 13, t: game.round.state.t }), 1");
  await wait(1000);
  await chrome.evaluate("game.round.state.log.push({ type: 'finished', kind: 'tea', seat: 13, t: game.round.state.t }), 1");
  await wait(13500);
  const told = await h.read("told");
  assert.equal(told.filter((words) => words.includes("The tea is cold.")).length, 1, JSON.stringify(told));
  assert.ok(told.some((words) => words.startsWith("You finish the tea cold")), JSON.stringify(told));
  await h.until("game.stage.seats.hands.chafing", 20000); // whoever is cold rubs their hands now and then
});

test("the light is told as the rules have it, and an edge to reckon is only offered where there is one", { skip, timeout: 60000 }, async () => {
  const near = [], offered = new Set();
  for (const query of ["seat=8&t=15:40", "seat=26&t=16:30", "seat=20&t=16:34", "place=catford&seat=91&t=15:40"]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&${query}&calm`, "window.game?.frames > 5 && game.mode === 'seat' && document.getElementById('near').textContent");
    near.push(await h.read("document.getElementById('near').textContent"));
    offered.add(await h.read("document.getElementById('tag-twig').hidden"));
  }
  for (const words of near) assert.ok(!/^You are in the sun\. (Sun|No sun)|^You are in (the|dappled) shade\. (Shade|No shade)/.test(words), words);
  assert.deepEqual([...offered].sort(), [false, true], JSON.stringify(near));
});

test("the twig is picked up where it lies, planted with a second press, and one that is right shows the half hour to come", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await h.until("!document.getElementById('tag-twig').hidden");
  const planted = () => h.read("!!game.round.state.twig"), asked = () => h.read("document.getElementById('says').textContent.startsWith('Point at the ground')");
  await h.press("#tag-twig");
  assert.deepEqual([await asked(), await planted()], [true, false], "in the hand");
  // Somewhere in the picture where the light changes in ten minutes.
  const spot = await chrome.evaluate(`Promise.all(["shade", "world"].map((m) => import("./src/sim/" + m + ".js"))).then(([{ lightAt, SUN }, { heightAt }]) => {
    const { world, stage, afternoon, round } = game, s = world.seats[8], b = document.getElementById("print").getBoundingClientRect(), found = [];
    for (let r = 2; r < 9; r += 0.1) for (let a = -30; a <= 30; a += 2) {
      const g = ((s.f + a) * Math.PI) / 180, x = s.x + Math.sin(g) * r, y = s.y + Math.cos(g) * r, lit = (m) => lightAt(world, x, y, afternoon.day.at(round.state.t + m), 0.05) === SUN;
      const v = stage.camera.position.clone().set(x, heightAt(world, x, y), -y).project(stage.camera);
      if (Math.abs(v.x) < 0.9 && v.y > -0.6 && lit(0) === lit(9) && lit(0) !== lit(10.5) && lit(0) !== lit(11)) found.push([b.x + ((v.x + 1) / 2) * b.width, b.y + ((1 - v.y) / 2) * b.height]);
    }
    return JSON.stringify(found[Math.floor(found.length / 2)] ?? null);
  })`);
  assert.ok(JSON.parse(spot), "an edge comes by");
  await h.click(...JSON.parse(spot));
  assert.ok(await planted(), "in the ground");
  assert.ok(await h.read("document.getElementById('tag-twig').hidden"), "there is only the one");
  for (let i = 0; i < 26 && await planted(); i++) { await chrome.evaluate("game.round.pass(0.5), 1"); await wait(30); }
  assert.deepEqual(await h.read("game.round.state.reckoned.map((e) => e.right)"), [true]);
  await h.until("game.stage.plate.uChalk.value === 1", 4000);
  await h.until("game.stage.plate.uChalk.value < 1", 8000);
});

test("a tap of B shows the shade as it was for a while, and holding it for as long as it is held, as does the button of a dozer's eye", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  const b = (type) => chrome.evaluate(`dispatchEvent(new KeyboardEvent("${type}", { key: "b" })), 1`), looking = () => h.read("game.stage.plate.uChalk.value === 1");
  await b("keydown"); await b("keyup");
  await wait(1500);
  assert.ok(await looking(), "still there after the tap");
  await h.until("game.stage.plate.uChalk.value < 1", 6000);
  await b("keydown");
  await wait(5500);
  assert.ok(await looking(), "for as long as it is held");
  await b("keyup");
  await wait(100);
  assert.ok(!await looking(), "and no longer");

  await h.take("doze");
  await h.until("!document.getElementById('back').hidden");
  await h.press("#back");
  await wait(300);
  assert.ok(await h.read("document.getElementById('back').classList.contains('held')"));
  await h.press("#back");
  assert.ok(!await h.read("document.getElementById('back').classList.contains('held')"), "a second click shuts it");
});

test("the bag opens and shuts by mouse and by key, and the other end of the bench can be touched", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
  await chrome.evaluate("game.round.plan.callers.length = game.round.plan.naps.length = 0, 1");
  const shut = () => h.read("document.getElementById('bag').hidden"), b = await h.box(), end = () => h.read("game.round.state.end"), was = await end();
  await h.press("#open");
  assert.ok(!await shut());
  await h.click(b.x + b.w / 2, b.y + b.h / 3);
  assert.ok(await shut(), "touching the picture shuts it");
  const press = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await chrome.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, text: type === "keyDown" && k === "Enter" ? "\r" : undefined }); };
  await press("o", 79);
  assert.equal(await h.read("document.activeElement.dataset.kind"), "orange");
  await press("Escape", 27);
  assert.deepEqual([await shut(), await h.read("document.activeElement.id")], [true, "open"]);
  await press("Enter", 13);
  await press("Tab", 9);
  await press("Enter", 13);
  await h.until("game.round.state.out?.kind === 'tea'");
  assert.deepEqual([await shut(), await h.read("document.activeElement.id")], [true, "print"]);

  // Its label is only out where the light at the other end is better, and is there for the keyboard whenever it is free.
  const quiet = () => h.read("document.getElementById('tag-end').classList.contains('quiet')");
  await h.until("!document.getElementById('tag-end').hidden");
  assert.ok(await quiet());
  await chrome.evaluate("document.getElementById('tag-end').focus(), 1");
  await press("Enter", 13);
  assert.equal(await end(), 1 - was);
  await chrome.evaluate("(() => { const { afternoon: a, round: { state: s } } = game; for (let t = s.t; ; t++) if (a.harm(s.seat, s.end, t) !== a.harm(s.seat, 1 - s.end, t)) { s.t = t + 0.4; s.end = a.harm(s.seat, 0, t) ? 0 : 1; game.round.pass(0.2); return; } })()");
  const dark = await end();
  await h.until("!document.getElementById('tag-end').classList.contains('quiet')", 4000);
  await h.press("#tag-end");
  assert.equal(await end(), 1 - dark);
  await h.until("document.getElementById('tag-end').classList.contains('quiet')", 4000);
  assert.deepEqual(chrome.messages, []);
});

test("an afternoon can be ended early, on the bench or from above, and has its postcard", { skip, timeout: 60000 }, async () => {
  for (const above of [false, true]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&thing=radio&done=0.5&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    await chrome.evaluate("game.round.plan.callers.length = 0, game.round.state.well = 11, 1");
    await wait(300);
    if (above) await h.goUp();
    const p = await h.read(`(() => { const r = document.getElementById("home").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    for (let i = 0; i < 3; i++) { await chrome.mouse.down(...p); await chrome.mouse.up(...p); }
    await words("says", "Home, with 11 minutes well spent?");
    await wait(500);
    await h.press("#home");
    await h.until("game.mode === 'end' && game.screen === 'ending' && !!document.getElementById('card')", 3000);
    assert.equal(await h.read("document.querySelector('#ending strong').textContent"), "11");
    assert.ok(await h.read("document.getElementById('home').hidden"));
  }
  assert.deepEqual(chrome.messages, []);
});

/** From above, sets off for the bench furthest away. */
const setOff = async () => { await h.goUp(); await chrome.evaluate(`(() => { const { afternoon: a, round: r, world: w } = game, far = w.seats.map((_, i) => i).reduce((p, q) => (a.walk(r.state.seat, q) > a.walk(r.state.seat, p) ? q : p)); document.querySelector('#benches [data-seat="' + far + '"]').click(); return 1; })()`); assert.equal(await h.read("game.mode"), "moving"); };

test("a night that ends on the walk is over at once, and counts, and the morning can be gone on with even if the page goes before the walk does", { skip, timeout: 90000 }, async () => {
  const cover = () => chrome.go(`http://127.0.0.1:${PORT}/`, "window.game?.frames > 3 && game.screen === 'cover'"), saved = () => h.read("JSON.parse(localStorage['park-bench-simulator'])");
  await cover();
  await forget();
  await cover();
  await h.press("#sit");
  await h.seated();
  const last = "game.round.plan.callers.length = 0, game.round.state.t = game.afternoon.dawn - 0.5, 1", since = "game.round.state.t - game.afternoon.sunrise";
  await chrome.evaluate(last);
  await setOff();
  const { sitting, played } = await saved(), walked = sitting?.round.gone;
  assert.deepEqual([played, sitting?.date.d, Math.round((walked % 1) * 10)], [1, 2, 5]);
  await cover();
  await h.press("#go-on");
  await h.until("game.mode === 'seat'", 20000);
  assert.deepEqual(await h.read("[game.afternoon.date.d, game.round.state.seat]"), [2, sitting.round.seat]);
  assert.ok(Math.abs(await h.read(since) - walked) < 0.3, "at the minute that the walk ended");
  assert.equal((await saved()).played, 1);
  // The same without the page going.
  await chrome.evaluate(last);
  await setOff();
  const { gone } = (await saved()).sitting.round;
  await h.until("game.afternoon?.date.d === 3 && game.mode === 'seat'", 20000);
  assert.ok(Math.abs(await h.read(since) - gone) < 0.3, "and it is the same minute for whoever stays");
  assert.deepEqual(await h.read("[JSON.parse(localStorage['park-bench-simulator']).played, game.round.state.gone < 20]"), [2, true]);
  await forget();

  // An address that fixes a moment is a photograph, and no score. A swig that lands after the end is nobody's.
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=9&t=18:31&calm`, "window.game?.frames > 3 && game.mode === 'seat'");
  await h.take("lager");
  await h.until("!document.getElementById('swig').hidden");
  await chrome.evaluate("game.round.plan.callers.length = 0, 1");
  await h.press("#swig");
  await chrome.evaluate("game.round.goHome(), 1");
  await h.until("game.screen === 'ending'");
  await wait(2500);
  const { well, played: after } = await saved() ?? {};
  assert.deepEqual([well ?? {}, after ?? 0], [{}, 0]);
  assert.deepEqual(chrome.messages, []);
});

test("every afternoon that ends leaves a postcard, however it ends", { skip, timeout: 90000 }, async () => {
  const cards = async () => JSON.parse(await chrome.evaluate(`import("./src/cards.js").then((m) => m.shoebox()).then((all) => JSON.stringify(all.map(({ warm, front, back, date }) => ({ warm, size: front.size, first: back.lines[0], y: date.y }))))`));
  const cover = () => chrome.go(`http://127.0.0.1:${PORT}/?calm`, "window.game?.frames > 3 && game.screen === 'cover'"), sit = async () => { await h.press("#sit"); await h.until("game.mode === 'seat'", 9000); await chrome.evaluate("game.round.plan.callers.length = 0, 1"); await wait(300); };
  const pass = () => chrome.evaluate("(() => { for (let i = 0; i < 9; i++) game.round.pass(1); })()"), until = async (n) => { for (let i = 0; i < 40 && (await cards()).length < n; i++) await wait(100); const all = await cards(); assert.equal(all.length, n); assert.ok(all.every((c) => c.size > 20000 && c.first)); return all; };
  await cover();
  await chrome.evaluate(`localStorage.clear(), new Promise((r) => { indexedDB.deleteDatabase("park-bench-shoebox").onsuccess = () => r(1); })`);
  await cover();
  await sit();
  await pass();
  await chrome.evaluate("game.round.goHome(), 1");
  await h.until("game.screen === 'ending' && !document.getElementById('card').disabled");
  const [home] = await until(1);
  assert.ok(home.warm >= 3 && /^\d+ minutes on the bench/.test(home.first), JSON.stringify(home));
  await h.press("#card");
  await h.until("document.querySelectorAll('#shoebox .sides > *').length === 2");
  await h.press("#shoebox [data-do=close]");

  // It gets light on the walk to another bench, and the page before anybody gets there.
  await cover();
  await sit();
  await chrome.evaluate("game.round.state.t = game.afternoon.dawn - 1.5, 1");
  await h.goUp();
  await chrome.evaluate("document.querySelector(`#benches [data-seat='${game.round.state.seat ? 0 : 1}']`).click(), 1");
  await cover();
  await until(2);

  // Another is begun over one that was left, but not over one in which nobody had settled.
  await sit();
  await pass();
  await wait(2300);
  await cover();
  await sit();
  await until(3);
  await cover();
  await sit();
  await wait(500);
  await until(3);
  await cover();
  await chrome.evaluate(`localStorage.clear(), new Promise((r) => { indexedDB.deleteDatabase("park-bench-shoebox").onsuccess = () => r(1); })`);
  assert.deepEqual(chrome.messages, []);
});

test("an afternoon that is over before its first frame ends like any other", { skip, timeout: 60000 }, async () => {
  for (const sky of ["storm", "clear"]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?t=17:00&seat=31&view=end&sky=${sky}`, "window.game?.frames > 3 && game.screen === 'ending'");
    await h.until("!document.getElementById('card')?.disabled && !!document.querySelector('#card img')?.naturalWidth");
    // The picture on the card is of the bench, and is not a blank.
    const shades = await chrome.evaluate(`(() => { const c = Object.assign(document.createElement("canvas"), { width: 40, height: 30 }), g = c.getContext("2d"); g.drawImage(document.querySelector("#card img"), 0, 0, 40, 30); const d = g.getImageData(8, 6, 24, 14).data; return new Set(Array.from({ length: d.length / 4 }, (_, i) => (d[i * 4] >> 4) * 256 + (d[i * 4 + 1] >> 4) * 16 + (d[i * 4 + 2] >> 4))).size; })()`);
    assert.ok(shades > 20, `${sky}: ${shades} colours on the card`);
  }
  await forget();
  assert.deepEqual(chrome.messages, []);
});

test("beginning another afternoon says that it ends the one that was left", { skip, timeout: 60000 }, async () => {
  const cover = () => chrome.go(`http://127.0.0.1:${PORT}/?calm`, "window.game?.frames > 3 && game.screen === 'cover'");
  await cover();
  await h.press("#sit");
  await h.seated();
  await h.press("#leave");
  await h.until("game.screen === 'cover'");
  assert.match(await h.read("document.querySelector('#cover p').textContent"), /Sitting down afresh ends it\.$/);
  await h.press("#other-one");
  await h.until("game.mode === 'opening' && /ends the one you left at 15:3\\d\\.$/.test(document.getElementById('about').textContent)");
  await forget();
});

test("the crossword is clear of the speaker and of a note, at every size", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?title`, "window.game?.frames > 3");
  await forget();
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=13&t=15:40&thing=crossword&speaker=1&still`, "window.game?.frames > 5 && game.mode === 'seat' && !document.getElementById('deck').hidden");
  await chrome.evaluate(`import("./src/words.js").then((w) => { const n = document.getElementById("note"); n.textContent = w.HURRY.mouse; n.hidden = false; return 1; })`);
  const over = `(() => { const all = ["note", "deck", "scrap"].map((id) => [id, document.getElementById(id).getBoundingClientRect()]), p = document.getElementById("print").getBoundingClientRect(), out = []; for (const [i, a] of all) { if (a.width ? a.bottom > p.bottom || a.right > p.right : i !== "note") out.push(i); for (const [j, b] of all) if (i < j && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom) out.push(i + " " + j); } return out; })()`;
  try {
    for (const [w, tall] of [[1440, 900], [1230, 800], [1024, 768], [861, 700], [768, 1024], [430, 932], [390, 844], [390, 664], [375, 667], [844, 390], [667, 375]]) {
      const finger = w < 860 && w !== 768;
      await chrome.send("Emulation.setTouchEmulationEnabled", finger ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
      await chrome.size(w, tall, 1, finger);
      await wait(80);
      assert.deepEqual(await h.read(over), [], `${w} by ${tall}`);
    }
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); await forget(); }
});

test("minutes left on a long thing are counted down", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=14:40&thing=doze`, "window.game?.frames > 3 && game.mode === 'seat'");
  await h.until(`(() => { const { out } = game.round.state, n = parseInt(document.querySelector("#bag .out").ariaLabel.split(", ")[1]); return n < 73 && n === Math.ceil(out.minutes - out.done); })()`, 6000);
});

test("the picture keeps its size whatever buttons turn up", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-09-30&seat=8&t=15:40&still`, "window.game?.frames > 3 && game.mode === 'seat'");
  const key = (k) => `dispatchEvent(new KeyboardEvent("keydown", { key: "${k}" }))`, sizes = [[1920, 1080], [1280, 720], [1231, 800], [1230, 800], [1024, 768], [862, 700], [768, 1024], [430, 932], [390, 844], [375, 667], [360, 640]];
  const measured = async () => { const all = []; for (const [w, tall] of sizes) { const finger = w < 600; await chrome.send("Emulation.setTouchEmulationEnabled", finger ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }); await chrome.size(w, tall, 1, finger); await wait(60); all.push(await h.read(`(({ clientWidth: w, clientHeight: h }) => w + "x" + h)(document.getElementById("print"))`)); } return all; };
  try {
    const bare = await measured();
    await chrome.evaluate(`${key("r")}, 0`);
    assert.deepEqual(await measured(), bare, "with a twig in hand");
    // Everything at once, in its longest words.
    await chrome.evaluate(`(() => { ${key("Escape")}; const { round } = game; round.takeOut("tea"); round.open(); round.state.units = 12.25; round.state.well = 125; game.stage.seats.hands.smoking = { burnt: 0.1, lit: false, act: null }; ${key("l")}; ${key("f")}; document.getElementById("says").textContent = "Keith. Takes one, goes away to eat it, and comes back for one more. Never two. Likes peanuts and walnuts, and dub. Can't stand the one with the ducks."; })()`);
    assert.deepEqual(await measured(), bare, "with the food out, and a lot said");
    await chrome.evaluate(`(() => { const { round } = game; ${key("Escape")}; round.takeOut("crossword"); round.state.chill = 1; ${key("o")}; })()`);
    assert.deepEqual(await h.read("['swig', 'toke', 'open', 'up', 'bag'].filter((id) => document.getElementById(id).hidden)"), []);
    assert.deepEqual(await measured(), bare, "with the bag open and everything out");
    await chrome.evaluate(`(() => { ${key("Escape")}; const { state } = game.round; state.caller = { type: "stranger", who: 1, stays: 9 }; ${key("o")}; })()`);
    assert.deepEqual(await measured(), bare, "with somebody asking");
    await chrome.evaluate(`game.round.state.caller = null, 1`);
    await chrome.evaluate(`document.getElementById("when").click()`);
    assert.deepEqual(await measured(), bare, "with the clock open");
  } finally { await chrome.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await chrome.size(1300, 820); }
});

// Two surfaces that trade places from frame to frame are ones the depth buffer can hardly tell apart, so a much finer one changes the picture.
test("no part of a bus trades places with another, near or far or from above", { skip, timeout: 60000 }, async () => {
  const changed = (from, near) => chrome.evaluate(`(async () => {
    const { renderer, scene, stage, world, round } = game, { camera } = stage, gl = renderer.getContext(), W = 900, H = 600, s = world.seats[round.state.seat], eye = camera.position.clone(), { traffic } = stage.town, bus = traffic.pool.find((v) => v.journey), lanes = [traffic.lanes[bus.way]], tell = traffic.clock;
    // Nobody puts the bus back where the timetable has it.
    traffic.clock = (t) => tell.call(traffic, t, () => false);
    renderer.setAnimationLoop(null);
    scene.resize(W, H, 1);
    const [lane, i] = lanes.flatMap((l) => l.level.slice(2, -6).map(([x, y], k) => [l, k + 2, Math.abs(Math.hypot(x - s.x, y - s.y) - ${from})])).sort((a, b) => a[2] - b[2])[0];
    for (const l of traffic.lanes) l.traffic.forEach((v, k) => { v.s = v.was = (i * 4 + l.length / 2 + k * 22) % l.length; v.speed = 0; });
    Object.assign(bus, { s: i * 4, was: i * 4, speed: 8, at: null, next: bus.calls.length });
    const print = () => { stage.draw(clock, 0); const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; }, wide = Math.round(Math.min(W, 5000 / ${from})), high = Math.round(Math.min(H, 3000 / ${from}));
    let clock = performance.now() / 1000, n = 0;
    for (let k = 0; k < 20; k++) {
      clock += 1 / 60;
      scene.frame(clock * 1000, 1 / 60);
      if (k < 14) continue;
      const { x, y, z } = bus.shown;
      if (!${from > 80}) camera.position.copy(eye); else camera.position.set(x + 8, z + ${from}, -y);
      camera.lookAt(x, z + 2, -y); camera.updateProjectionMatrix();
      const a = print(), was = camera.near;
      Object.defineProperty(camera, "near", { get: () => ${near}, set() {}, configurable: true }); camera.updateProjectionMatrix();
      const b = print();
      Object.defineProperty(camera, "near", { value: was, writable: true, enumerable: true, configurable: true }); camera.updateProjectionMatrix();
      for (let v = (H - high) >> 1; v < (H + high) >> 1; v++) for (let u = (W - wide) >> 1; u < (W + wide) >> 1; u++) { const o = (v * W + u) * 4; if (Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]) > 60) n++; }
    }
    return (n / 6 / wide / high) * 1000;
  })()`);
  for (const [from, near] of [[14, 0.8], [60, 0.8], [90, 12]]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&seat=65&t=14:30&calm`, "window.game?.frames > 5 && game.mode === 'seat'");
    const n = await changed(from, near);
    assert.ok(n < 3, `${n.toFixed(1)} pixels in a thousand change places ${from} m off`);
  }
  await chrome.go("about:blank", "true");
});

test("whoever comes up is in the picture with what they bring, and goes on asking until they are answered", { skip, timeout: 90000 }, async () => {
  for (const place of ["catford", "park"]) {
    // Sat facing somebody coming, wherever that is, on a wet winter's afternoon.
    await chrome.go(`http://127.0.0.1:${PORT}/?place=${place}&d=2026-12-30&sky=after&t=14:00`, "window.game?.frames > 5 && game.mode === 'seat'");
    await chrome.evaluate("localStorage.clear(), game.round.plan.callers.forEach((c) => { c.t = 1e9; }), game.stage.company.regulars && (game.stage.company.regulars.move = () => {}), 1");
    const comes = (caller) => chrome.evaluate(`(() => { const { round, stage } = game, { state } = round; state.dog = false; state.company = null; state.caller = { stays: 60, t: state.t, until: state.t + 1e4, ...${JSON.stringify(caller)} }; state.log.push({ type: "caller", who: "${caller.type}", seat: state.seat, t: state.t }); return 1; })()`);
    const near = "(() => { const { round, stage, afternoon } = game, a = stage.company.asking, s = afternoon.world.seats[round.state.seat]; return !!a && Math.hypot(a[0] - s.x, a[2] + s.y) < 3; })()";
    for (let who = 0; who < 3; who++) {
      await comes({ type: "dog", who });
      await h.until(`game.stage.company.dog === ${who} && ${near}`, 15000);
      assert.deepEqual(await h.read("game.stage.company.dogs.filter((d) => d.id === 'caller').map((d) => d.drawn)"), [true], `${place}: dog ${who} is drawn`);
    }
    await chrome.evaluate("game.round.answer(false), 1");
    if (place !== "catford") continue;
    // Tony's lead has nobody on it, so what he says is the only way to know that it is meant.
    await wait(1200);
    await comes({ type: "stranger", who: 6 });
    await words("says", "Tony wants to know if there's room for two. You can see one.");
    await h.until(near, 15000);
    await chrome.evaluate("game.round.state.log.push({ type: 'cold', kind: 'tea', seat: 0, t: game.round.state.t }), 1");
    await h.until("!/Tony/.test(document.getElementById('says').textContent)");
    await h.until("/^Tony wants to know/.test(document.getElementById('says').textContent)", 20000);
    await h.press("#tag-end");
    await words("says", "Tony sits down");
  }
  await chrome.evaluate("localStorage.clear(), 1");
  assert.deepEqual(chrome.messages, []);
});

test("a regular of Catford asks, sits down, drinks your health, and knows you another time", { skip, timeout: 60000 }, async () => {
  const open = async () => { await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-10-01&seat=25&t=14:30`, "window.game?.frames > 5 && game.mode === 'seat'"); await chrome.evaluate(`game.round.plan.callers.forEach((c) => { c.t = 1e9; }), game.stage.company.regulars.move = () => {}, 1`); };
  const perry = () => chrome.evaluate(`(() => { const { round } = game, { state, plan } = round; state.out = null; state.called = null; state.settled = 99; round.takeOut("tea"); Object.assign(plan.callers[0], { type: "stranger", who: 10, t: 0, stays: 1e4 }); for (let i = 0; i < 4 && !state.caller; i++) round.pass(0.5); return 1; })()`);
  const guest = "!!game.stage.company.group.getObjectByProperty('isSkinnedMesh', true)";
  await open();
  await chrome.evaluate("localStorage.clear(), 1");
  await perry();
  await words("says", "Perry asks if the bench");
  await chrome.evaluate("game.round.state.caller.until = 0, 1");
  await words("says", "Perry thanks you");
  await perry();
  await words("says", "Perry's brought your last answer");
  await h.press("#tag-end");
  await words("says", "Perry takes his seat");
  await h.until(guest, 1000);
  await wait(5000);
  await h.take("lager");
  await h.until(`document.getElementById("says").textContent.startsWith("“Your health,” says Perry")`, 20000);
  await chrome.evaluate("game.round.state.company.until = 0, 1");
  await h.until(`document.getElementById("says").textContent.startsWith("Perry says it's been an honour")`, 12000);
  await wait(300);
  assert.deepEqual(await h.read(`JSON.parse(localStorage.getItem("park-bench-simulator")).regulars`), { perry: { s: 0, n: 1, no: 0 } });
  await open();
  await perry();
  await words("says", "Perry's back for the second reading");
  await chrome.evaluate("localStorage.clear(), 1");
  assert.deepEqual(chrome.messages, []);
});

test("damaged saves and nonsense in the address still open the game", { skip, timeout: 90000 }, async () => {
  const { seats } = JSON.parse(fs.readFileSync(new URL("../site/data/park/scene.json", import.meta.url))), markup = "<img src=x onerror=window.hacked=1>", at = `http://127.0.0.1:${PORT}/`;
  const card = { id: 5, place: "park", date: { y: 2026, m: 10, d: 1 }, warm: 40, strip: [], back: { lines: ["x"], to: ["y"] } };
  const cards = [card, { ...card, id: 6, warm: markup, tally: { units: markup, cans: 2 }, back: null }, { ...card, id: 7, place: markup }, { id: 8 }, { ...card, id: 9, date: "yesterday" }];
  await chrome.go(`${at}?title`, "window.game?.frames > 3");
  // Tests before this one have ended afternoons, and each of those leaves a card.
  await chrome.evaluate(`localStorage.clear(), new Promise((r) => { indexedDB.deleteDatabase("park-bench-shoebox").onsuccess = () => r(1); })`);
  await chrome.go(`${at}?title`, "window.game?.frames > 3");
  await chrome.evaluate(`new Promise((done, fail) => { const r = indexedDB.open("park-bench-shoebox", 1); r.onupgradeneeded = () => r.result.createObjectStore("cards", { keyPath: "id" }); r.onerror = fail; r.onsuccess = async () => { const c = document.createElement("canvas"); c.width = c.height = 4; const front = await new Promise((b) => c.toBlob(b)), t = r.result.transaction("cards", "readwrite"); for (const card of ${JSON.stringify(cards)}) t.objectStore("cards").put({ ...card, ...(card.id === 8 ? {} : { front }) }); t.oncomplete = () => { r.result.close(); done(1); }; }; })`);
  const saves = [() => "123", () => `{"place":"nowhere","played":1}`, (ids) => JSON.stringify({ played: 1, place: "park", birds: { known: { keith: { t: 0.6, n: 3 } }, tin: [{ k: "button", by: "nobody" }] }, book: -2, clues: "many", best: { "park 2026-10-1 8": markup }, well: { "park 2026-10-1 8": markup }, notes: { park: Object.fromEntries(ids.map((id) => [id, markup])) } })];
  for (const save of saves) {
    await chrome.evaluate(`localStorage.setItem("park-bench-simulator", ${JSON.stringify(save(seats.map((s) => s.id)))})`);
    await chrome.go(`${at}?calm`, "window.game?.frames > 3 && game.screen === 'cover'");
    // To somebody who has never played, the shoebox is offered once it turns out to have cards in it.
    await h.until("!document.getElementById('box').hidden");
    await h.press("#box");
    await h.until(`document.querySelectorAll("#shoebox [data-card]").length === 2`);
    await h.press("#shoebox [data-card='0']");
    await h.until(`document.querySelectorAll("#shoebox .sides > *").length === 2`);
    await h.press("#shoebox [data-do=close]");
    await h.press("#other-one");
    await h.until("game.mode === 'opening'", 8000);
    await h.press("#begin");
    await h.until("game.mode === 'seat'", 8000);
  }
  await h.goUp();
  await h.until(`document.querySelector("#benches").textContent.includes("onerror")`, 2000);
  assert.ok(!await h.read("!!window.hacked"), "words that were saved stay words");
  await chrome.evaluate(`localStorage.clear(), new Promise((r) => { indexedDB.deleteDatabase("park-bench-shoebox").onsuccess = () => r(1); })`);
  for (const query of ["d=not-a-date", "seat=abc&yaw=abc&fov=abc&t=x", "thing=bogus", "title=abc", "seat=8&flock=army&flockfor=999999", "seat=8&thing=tea&swig=999999", "place=constructor&seat=1"]) {
    await chrome.go(`${at}?${query}`, "window.game?.frames > 3");
    assert.ok(await h.read("(({ position: p, rotation: r, fov }) => [p.x, p.y, p.z, r.x, r.y, fov].every(Number.isFinite))(game.stage.camera)"), query);
  }
  assert.deepEqual(chrome.messages, []);
});

test("a day with no sun says so, offers one that had, and every word on the bench is true in the rain", { skip, timeout: 90000 }, async () => {
  const at = `http://127.0.0.1:${PORT}/`, text = (id) => h.read(`document.getElementById("${id}").textContent`), chosen = () => h.until(`!document.getElementById("dial").hidden && document.getElementById("about").textContent.length > 5`), KEY = "park-bench-simulator";
  const kept = () => h.read(`JSON.parse(localStorage["${KEY}"])`), tick = () => h.read(`(({ checked, disabled }) => [checked, disabled])(document.getElementById("fair"))`);
  await chrome.go(`${at}?title`);
  // The record of a wet day, as it would have been kept when it was asked for.
  await chrome.evaluate(`(async () => {
    const { today } = await import("./src/sim/sun.js"), { MADE, HOUR } = await import("./src/sim/weather.js"), { y, m, d } = today(), day = [y, m, d].map((n) => String(n).padStart(2, "0")).join("-");
    const hours = Object.fromEntries(Object.keys(HOUR).map((k) => [k, MADE.rain.hours[k] ?? Array(24).fill(null)]));
    localStorage.clear();
    localStorage["${KEY} weather"] = JSON.stringify({ [day]: { v: 2, asked: day, sure: false, hours, before: { lying: 0, wet: 1, pools: 0.7 }, sunny: "2026-05-02" } });
    localStorage["${KEY}"] = JSON.stringify({ played: 1, well: { ["park " + [y, m, d].join("-")]: 120, ["park " + [y, m, d].join("-") + " wet"]: 90 } });
    return 1;
  })()`);
  await chrome.go(`${at}?title`);
  await h.until(`!document.getElementById("sunny").hidden`, 5000);
  assert.match(await h.read(`document.querySelector("#cover p").textContent`), /no sun today.*wet.*2 May/);
  assert.equal(await text("sunny"), "Sit down on 2 May");

  await h.press("#other-one");
  await chosen();
  assert.match(await text("about"), /^Today's rain/);
  assert.match(await h.read(`document.querySelector("#list button").innerText`), /rain[^]*90/, "the best is the best in the rain");
  assert.deepEqual(await tick(), [false, false]);
  await h.press("#fair");
  await h.until("game.afternoon?.kind === 'clear' && document.getElementById('fair').checked");
  await h.press("#fair");
  await h.until("game.afternoon?.kind === 'wet' && !document.getElementById('dial').hidden && !document.getElementById('fair').checked");

  await h.press("#begin");
  await h.seated();
  assert.ok(await h.read(`document.getElementById("tag-twig").hidden`), "there is no edge to reckon");
  await h.press("#open");
  await h.press("[data-kind=lager]");
  await h.until(`/rain/.test(document.getElementById("says").textContent)`, 5000);
  await h.press("#open");
  assert.equal(await h.read(`document.querySelector("[data-kind=lager] span").textContent`), "rain-proof");
  await h.press("#open");
  await h.goUp();
  assert.match(await text("says"), /^Pick a dry bench/);
  assert.doesNotMatch(await h.read(`document.getElementById("benches").textContent`), /sun till/);
  await h.press("#high");
  await h.seated();
  await h.press("#when");
  await h.press("#fair");
  await h.until("game.afternoon?.kind === 'clear' && game.mode === 'seat'");
  assert.match(await text("says"), /taken the clouds away/);
  assert.equal((await kept()).sitting.options.sky, "clear");
  await h.until("!document.getElementById('dial').hidden");
  await h.press("#fair");
  await h.until("game.afternoon?.kind === 'wet' && game.mode === 'seat'");
  await chrome.evaluate("localStorage.clear(), 1");
  assert.deepEqual(chrome.messages, []);
});

/** Takes the graphics away from the page and gives them back, as a computer that sleeps does, and waits for the picture to be made again. */
async function without(ms = 400) {
  await chrome.evaluate(`(() => { window.lent = game.renderer.getContext().getExtension("WEBGL_lose_context"); window.was = game.scene; lent.loseContext(); return 1; })()`);
  await wait(ms);
  assert.ok(await h.read("game.renderer.getContext().isContextLost() && game.scene === was"));
  await chrome.evaluate("(lent.restoreContext(), 1)");
  await h.until(`!!game.scene && game.scene !== was && document.getElementById("making").hidden`, 20000);
  await wait(500);
}
/** The picture as 12 by 8 patches of its light, from 0 to 255. */
const patches = () => h.read(`(() => { const { stage, renderer } = game, gl = renderer.getContext(), { drawingBufferWidth: w, drawingBufferHeight: h } = gl; stage.draw(performance.now() / 1000, 0); const px = new Uint8Array(w * h * 4), sum = Array(96).fill(0), n = Array(96).fill(0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const k = Math.floor((y * 8) / h) * 12 + Math.floor((x * 12) / w), i = (y * w + x) * 4; sum[k] += (px[i] + px[i + 1] + px[i + 2]) / 3; n[k]++; } return sum.map((v, k) => v / n[k]); })()`);
const differ = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

test("when the browser has taken the graphics away and given them back, everything is there again and the sitting is as it was", { skip, timeout: 120000 }, async () => {
  const page = `http://127.0.0.1:${PORT}/?`;
  try {
    // On a bench by the road, where the plan of the street and the shade are only on the card.
    await chrome.go(`${page}title&calm`, "window.game?.frames > 5");
    await chrome.evaluate(`game.begin({ place: "catford", date: { y: 2026, m: 12, d: 29 }, options: { sky: "clear", seat: 88, start: 790 } })`);
    await h.seated();
    await h.until(`document.getElementById("making").hidden`);
    await h.take("tea");
    await h.until("game.round.state.out?.kind === 'tea'");
    await wait(1500);
    const state = `(({ t, seat, end, side, gone, well, out, got, cans }) => ({ t, gone, well, seat: [seat, end, side], out: out?.kind, done: out?.done, got, cans }))(game.round.state)`, view = await patches(), was = await h.read(state), { id } = (await kept()).sitting;
    await without();
    const is = await h.read(state);
    for (const k of ["seat", "out", "got", "cans"]) assert.deepEqual(is[k], was[k], k);
    for (const k of ["t", "gone", "well", "done"]) assert.ok(is[k] >= was[k] - 0.01 && is[k] < was[k] + 1, `${k} went from ${was[k]} to ${is[k]}`);
    const off = differ(view, await patches());
    assert.ok(off < 8, `the picture is ${off.toFixed(1)} off`);
    assert.equal((await kept()).sitting.id, id, "it is the same afternoon");

    // Up and about, looking somewhere, and again from above.
    await chrome.go(`${page}place=catford&d=2026-12-30&t=13:00&sky=clear&calm&view=foot&x=926&y=824&yaw=290&pitch=2`, "window.game?.frames > 5 && game.mode === 'foot'");
    const stands = () => h.read("[game.foot.x, game.foot.y, game.foot.yaw, game.foot.pitch]"), before = await stands();
    await without();
    await h.until("game.mode === 'foot'");
    (await stands()).forEach((v, i) => assert.ok(Math.abs(v - before[i]) < 0.05, `${before} and then ${v}`));
    await h.press("#high");
    await h.until("game.mode === 'up'");
    await without();
    await h.until("game.mode === 'up' && !!game.foot");

    // At a table in the pub, with a pint.
    const shop = loadPlace("catford").shops.findIndex((s) => s.room === "pub"), inside = "game.mode === 'foot' && !!game.foot.in";
    await chrome.go(`${page}place=catford&d=2026-12-30&t=18:00&sky=clear&calm&view=counter&shop=${shop}`, `window.game?.frames > 5 && ${inside}`);
    await hold("1");
    await h.until("!game.foot.in.busy && game.foot.in.mine.length", 12000);
    await hold("7");
    await h.until(`${inside} && game.foot.in.sat === 0`);
    const mine = await h.read("game.foot.in.mine"), room = await patches();
    await without();
    await h.until(`${inside} && game.foot.in.sat === 0`);
    assert.deepEqual(await h.read("game.foot.in.mine"), mine);
    assert.ok(differ(room, await patches()) < 8, "the same room");

    // The look back at one that is over, and the cover.
    await chrome.go(`${page}place=catford&d=2026-12-30&seat=88&t=13:00&sky=clear&calm&view=end`, "window.game?.frames > 5 && game.mode === 'end'");
    const ending = await h.read(`document.getElementById("ending").textContent.length`);
    await without();
    assert.deepEqual(await h.read(`[game.mode, game.screen, document.getElementById("ending").hidden, document.getElementById("ending").textContent.length, !!document.getElementById("yours").getAttribute("d")]`), ["end", "ending", false, ending, true]);
    await chrome.go(`${page}title&calm`, "window.game?.frames > 5");
    await without();
    assert.equal(await h.read(`game.screen === "cover" && !document.getElementById("cover").hidden`), true);

    // Taken away while a place is being made.
    await chrome.evaluate(`(window.lent = game.renderer.getContext().getExtension("WEBGL_lose_context"), game.playAt("park", { y: 2026, m: 10, d: 1 }), 1)`);
    await h.until(`/^The (trees|benches|birds)/.test(document.getElementById("doing").textContent)`, 9000);
    await chrome.evaluate("(lent.loseContext(), 1)");
    await wait(300);
    await chrome.evaluate("(lent.restoreContext(), 1)");
    await h.until(`game.mode === "seat" && document.getElementById("making").hidden`, 20000);
    assert.ok(Math.max(...await patches()) - Math.min(...await patches()) > 30, "there is a picture");
    assert.deepEqual(chrome.messages, []);
  } finally { await forget(); }
});

test("what is there for the day is there again as well: the works, the sacks of the night and the signals in the east", { skip, timeout: 90000 }, async () => {
  const views = { works: [937, 808.5, 135], sacks: [946.5, 871.5, 20], signals: [926.6, 382.6, 45] };
  /** Goes to each of them, and gives the light of the picture there. */
  const look = async () => { const seen = {}; for (const [name, [x, y, yaw]] of Object.entries(views)) { await chrome.evaluate(`(game.foot.place(${x}, ${y}), Object.assign(game.foot, { yaw: ${yaw}, pitch: -4 }), 1)`); await wait(900); seen[name] = await patches(); } return seen; };
  const day = () => h.read(`(() => { const { works, lamps, stays } = game.world.today; let out = 0; game.stage.scene.traverse((o) => { const n = o.userData.moves && o.geometry?.drawRange.count; if (Number.isFinite(n)) out += n; }); return { works, lamps, stays: stays.length, out }; })()`);
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-12-29&t=25:00&sky=clear&calm&view=foot&x=937&y=808.5&yaw=135`, "window.game?.frames > 5 && game.mode === 'foot'");
  const was = await day(), before = await look();
  assert.equal(was.works.kind, "skip");
  assert.ok(was.out > 1000 && was.lamps.length === 2, `${was.out} corners of what was put out`);
  await without();
  await h.until("game.mode === 'foot'");
  assert.deepEqual(await day(), was);
  const after = await look();
  for (const name of Object.keys(views)) { const off = differ(before[name], after[name]); assert.ok(off < 6, `${name}: the picture is ${off.toFixed(1)} off`); }
  assert.deepEqual(chrome.messages, []);
});

test("nothing of a place is left on the graphics card when another takes its turn", { skip, timeout: 90000 }, async () => {
  const shop = loadPlace("catford").shops.findIndex((s) => s.room === "pub"), held = () => h.read("(({ geometries, textures }) => { let folk = 0; game.stage.scene.traverse((o) => { if (o.isSkinnedMesh && game.renderer.properties.get(o.skeleton.boneTexture ?? {}).__webglInit) folk++; }); return [geometries - folk, textures - folk]; })(game.renderer.info.memory)"); // whoever has been in view has a shape and a texture of their own, and how many have is chance
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-12-30&t=18:00&sky=clear&calm&view=counter&ask=pint&asked=14&shop=${shop}`, "window.game?.frames > 5 && !!game.foot?.in");
  const seen = [];
  for (let k = 0; k < 3; k++) {
    for (const place of ["park", "catford"]) await chrome.evaluate(`game.playAt("${place}", { y: 2026, m: 12, d: 30 }).then(() => { const from = game.frames; return new Promise((done) => { const look = () => (game.frames > from + 12 ? done(1) : setTimeout(look, 50)); look(); }); })`);
    seen.push(await held());
  }
  assert.deepEqual(seen[1], seen[0]);
  assert.deepEqual(seen[2], seen[0]);
});

test("the shade falls where it does on a device that cannot draw to half floats", { skip, timeout: 60000 }, async () => {
  for (const [place, date, query] of [["park", { y: 2026, m: 10, d: 1 }, "d=2026-10-01&seat=8&t=15:40"], ["catford", { y: 2026, m: 10, d: 1 }, "place=catford&d=2026-10-01&seat=88&t=13:30"]]) {
    await chrome.go(`http://127.0.0.1:${PORT}/?${query}&sky=clear&still`, "window.game?.frames > 5");
    const view = await patches(), read = `Promise.all([-9, -6, -3, 0, 3, 6, 9].flatMap((x) => [-6, 0, 6].map((y) => { const { x: u, z: v } = game.stage.camera.position; return game.stage.shade.read(u + x, y - v); }))).then((all) => JSON.stringify(all.map(([[solid, foot]]) => [solid, foot])))`, heights = JSON.parse(await chrome.evaluate(read));
    await chrome.evaluate(`(() => { const gl = game.renderer.getContext(), { checkFramebufferStatus } = gl; gl.checkFramebufferStatus = () => { gl.checkFramebufferStatus = checkFramebufferStatus; return gl.FRAMEBUFFER_UNSUPPORTED; }; return game.playAt("${place}", ${JSON.stringify(date)}).then(() => { const from = game.frames; return new Promise((done) => { const look = () => (game.frames > from + 5 ? done(1) : setTimeout(look, 50)); look(); }); }); })()`);
    assert.equal(await h.read("game.stage.shade.uniforms.uMetres.value.x"), 42, "it goes without them");
    const off = differ(view, await patches());
    assert.ok(off < 3, `${place}: the picture is ${off.toFixed(1)} off`);
    JSON.parse(await chrome.evaluate(read)).forEach(([solid, foot], i) => { const [a, b] = heights[i]; for (const [is, was, least, most, step] of [[solid, a, -4, 38, 42 / 255], [foot, b, -12, 4, 16 / 255]]) assert.ok(Math.abs(is - Math.min(most, Math.max(least, was))) < step + 0.02, `${place} ${i}: ${is} for ${was}`); });
  }
  assert.deepEqual(chrome.messages, []);
});
