import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createFlock, scout, scouts, FRIEND, ARMY } from "../site/src/sim/flock.js";
import { KNOWS } from "../site/src/sim/plan.js";
import { CAST, GIFT_KINDS, byId } from "../site/src/sim/cast.js";

const R = 1 / 12, bench = { x: 0, y: 0, z: 0, yaw: 0, end: 1, back: true };
const land = { height: () => 0, free: (x, y) => Math.hypot(x, y) > 0.6, perches: Array.from({ length: 14 }, (_, i) => ({ x: i * 2 - 14, y: 14 + (i * 7) % 9, z: 5 + (i % 4) })) };
const crows = (n, t = 0.7) => Object.fromEntries(CAST.filter((c) => c.kind === "crow" && c.place === "park").slice(0, n).map((c) => [c.id, { t, n: 9, g: 0 }]));
/** Sits for some seconds, throwing `kind` to land `far` metres off every `every` seconds. */
function feed(f, seconds, { kind = "peanut", far = 5, every = 7, each = () => {} } = {}) {
  for (let k = 0; k < seconds / R; k++) {
    f.step(R, { minute: 900 + k * R * 0.45 });
    if (kind && k % Math.round(every / R) === 0 && f.food.length < 5) f.toss(kind, Math.sin(k) * 0.5, far, { x: 0.4, y: 0, z: 1 });
    each(f);
  }
}
const sitting = (saved, seed = 1) => { const f = createFlock({ place: "park", saved, seed }); f.settle(bench, land); return f; };
const met = (saved, kind) => Object.keys(saved.known).filter((id) => byId[id].kind === kind && saved.known[id].n);

test("the robin comes first and alone, for crumbs, and ends up on the bench or a boot", () => {
  const saved = {}, f = sitting(saved), spots = new Set();
  let first = null, most = 0;
  feed(f, 150, { kind: "crumb", far: 1.6, each: () => { first ??= f.birds[0]?.kind; most = Math.max(most, f.birds.filter((b) => b.kind === "robin").length); for (const b of f.birds) if (b.kind === "robin" && b.spot) spots.add(b.spot); } });
  assert.equal(first, "robin");
  assert.equal(most, 1);
  assert.equal(met(saved, "robin").length, 1);
  assert.ok([...spots].some((s) => ["arm", "far", "boot"].includes(s)), [...spots].join());
});

test("a crow that does not know you eats at its own distance, and not from under your feet", () => {
  const meals = (far) => [1, 2, 3, 4].map((seed) => { const saved = {}; const f = sitting(saved, seed); feed(f, 60, { far }); return f.events.filter((e) => e.type === "meal" && byId[e.who].kind === "crow").length; }).reduce((a, b) => a + b);
  const out = meals(5.4), under = meals(1.4);
  assert.ok(out > under * 2, `${out} and ${under}`);
});

test("friendship is kept from one afternoon to the next, and other crows have heard about it", () => {
  const saved = {};
  for (let day = 0; day < 4; day++) for (let sat = 0, f = sitting(saved, day); sat < 3; sat++) { f.settle(bench, land); feed(f, 60, { far: 4.4 }); }
  const kept = JSON.parse(JSON.stringify(saved)), again = createFlock({ place: "park", saved: kept, seed: 9 });
  assert.ok(again.friends().length, "somebody is a friend by the fourth afternoon");
  for (const id of again.friends()) assert.ok(again.trust(id) >= FRIEND);
  const stranger = CAST.find((c) => c.kind === "crow" && !kept.known[c.id]);
  assert.ok(!stranger || again.trust(stranger.id) > 0);
  assert.equal(createFlock({ place: "park" }).trust("keith"), 0, "an old save knows nobody, and opens");
});

test("one afternoon does not make a crow a friend, however much it eats", () => {
  const saved = {}, f = sitting(saved);
  feed(f, 400, { far: 5, every: 4 });
  assert.equal(f.friends().length, 0);
});

test("crows bring small things, which go in the tin with who brought them", () => {
  const saved = { known: crows(3) }, seen = new Set();
  // Left lying about for a while, so that magpies have some of them and some are fetched back.
  for (let seed = 0; seed < 12; seed++) feed(sitting(saved, seed), 240, { far: 2.5, each: (f) => { for (const e of f.events.splice(0)) seen.add(e.type); for (const g of f.gifts) assert.ok(GIFT_KINDS.includes(g.kind), g.kind); if (f.gifts.length && Math.random() < 0.003) f.take(); } });
  assert.ok(["gift", "stolen", "seenoff", "returned"].every((type) => seen.has(type)), [...seen].join());
  assert.ok(saved.tin.length);
  for (const g of saved.tin) { assert.ok(GIFT_KINDS.includes(g.k)); assert.equal(byId[g.by].kind, "crow"); }
});

test("a fright moves strangers off, and harms nobody", () => {
  const f = sitting({});
  feed(f, 60);
  const n = f.birds.length;
  assert.ok(n);
  f.startle(1);
  feed(f, 6, { kind: null });
  assert.ok(f.birds.filter((b) => b.at === "ground").length < n);
  feed(f, 90);
  assert.ok(f.birds.length, "they come back");
});

test("a crow on a bench is telling the truth", () => {
  for (const place of ["park", "catford"]) for (const [y, m, d] of [[2026, 10, 1], [2027, 6, 14], [2026, 12, 28]]) {
    const a = createAfternoon(loadPlace(place), { y, m, d });
    for (let seat = 0; seat < a.seats; seat += 5) for (let t = Math.ceil(a.start); t < a.sunset - 5; t += 40) {
      const found = scout(a, { seat, t, used: new Set([seat]), n: scouts(ARMY) });
      assert.ok(found.length <= 3 && !found.includes(seat));
      for (const s of found) {
        const at = t + a.walk(seat, s);
        assert.ok(s === a.last.seat || Math.min(a.lasts(s, 0, at), a.lasts(s, 1, at)) >= KNOWS, `${place} ${m} seat ${s} at ${t}`);
      }
    }
  }
});

test("birds face a wind, fly slower into it, and keep in out of the wet", () => {
  const air = { wind: 7, gust: 0.8, to: 0, rain: 0, cold: 0 };
  /** How long a crow takes from one place to another, and where its nose is on the way. */
  const trip = (from, to, about) => { const f = sitting({}, 3), b = f.bid("keith", "fly", { ...to, z: 0 }); Object.assign(b, { ...from, z: 0, at: "ground" }); let s = 0, nose = 0, off = 0; do { f.step(R, { minute: 900, air: about }); s += R; if (gapTo(b, from) > 8 && gapTo(b, to) > 8) nose = b.yaw; off = Math.max(off, b.y); } while (gapTo(b, to) > 0.05 && s < 30); return { s, nose, off }; };
  const gapTo = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), south = { x: 0, y: 4 }, north = { x: 0, y: 30 };
  const behind = trip(south, north, air), into = trip(north, south, air), still = trip(south, north);
  assert.ok(behind.s < still.s && into.s > still.s * 1.3, `${behind.s}, ${still.s} and ${into.s} seconds`);
  const over = trip({ x: -14, y: 6 }, { x: 14, y: 6 }, air);
  assert.ok(over.off > 7, "a wind from the side takes it wide");
  assert.ok(Math.cos(over.nose - Math.PI / 2) < 0.9 && Math.cos(over.nose) < 0, "with its nose turned into the wind");
  const f = sitting({ known: crows(3) }, 5), wet = sitting({ known: crows(3) }, 5);
  let faced = 0, stood = 0, shaken = 0;
  for (let i = 0; i < 90 / R; i++) {
    f.step(R, { minute: 900, air });
    wet.step(R, { minute: 900, air: { ...air, wind: 1, rain: 3 } });
    for (const b of f.birds) { assert.ok(Object.values(b.pose).every(Number.isFinite)); if (b.at === "ground") { stood++; if (Math.cos(b.yaw) < 0) faced++; } }
    if (wet.birds.some((b) => b.pose.shake)) shaken++;
    for (const b of wet.birds) if (b.at === "ground") assert.ok(b.pose.fluff > 0.5);
  }
  assert.ok(faced > stood * 0.6, `${faced} of ${stood}`);
  assert.ok(shaken > 5);
});

test("a friend may sit on the bicycle, one at a time, and only if there is one", () => {
  const bike = { x: 3, y: -1, z: 0.98, yaw: 0.4 }, watch = (with1) => { let on = 0, most = 0; for (let seed = 1; seed < 5; seed++) { const f = createFlock({ place: "park", saved: { known: crows(4) }, seed }); f.settle(with1 ? { ...bench, bike: () => bike } : bench, land); feed(f, 120, { each: () => { const there = f.birds.filter((b) => b.spot === "bike"); most = Math.max(most, there.length); if (there.some((b) => b.at === "perch" && Math.hypot(b.x - bike.x, b.y - bike.y) < 0.05 && Math.abs(b.z - bike.z) < 0.05)) on++; } }); } return [on, most]; };
  const [on, most] = watch(true);
  assert.ok(on > 0, "nobody sat on it");
  assert.equal(most, 1);
  assert.deepEqual(watch(false), [0, 0]);
});
