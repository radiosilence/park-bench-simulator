import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { streetOf } from "./street.mjs";
import { AMBER, createSignals } from "../site/src/sim/signals.js";

const world = loadPlace("catford"), TICK = 1 / 12, goes = (light) => light === "green" || light === "amber";
/** Where two stretches meet, as how far along the second that is, or nothing. */
function meet([a, b], [p, q]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = q[0] - p[0], vy = q[1] - p[1], d = ux * vy - uy * vx;
  if (Math.abs(d) < 1e-9) return null;
  const s = ((p[0] - a[0]) * vy - (p[1] - a[1]) * vx) / d, t = ((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / d;
  return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? t : null;
}
/** Every line of every lane with where the lane goes from there, up to `far` metres on. */
const ways = (roads, far) => roads.lanes.flatMap((lane) => lane.stops.map((stop, i) => ({ ...stop, lane, path: Array.from({ length: far / 2 + 1 }, (_, k) => k * 2).filter((d) => stop.s + d < lane.length && !(lane.stops[i + 1]?.s < stop.s + d)).map((d) => roads.on(lane, stop.s + d)) })));

test("the lamps change in the British order, and two stages never have the road at once", () => {
  const signals = createSignals(world.signals), told = new Map(), NEXT = { green: "amber", amber: "red", red: "ready", ready: "green" }, turns = new Set();
  let ambers = 0;
  for (let i = 0; i < 900 / TICK; i++) {
    if (i % 400 === 0) for (const site of signals.sites) signals.ask(site);
    signals.tick(TICK);
    for (const site of signals.sites) {
      const lights = Array.from({ length: site.many }, (_, k) => signals.light(site, k));
      assert.ok(lights.filter((l) => l !== "red").length < 2, `${site.name}: ${lights}`);
      for (const w of site.walks) if (signals.walk(site, w).man !== "red") lights.forEach((l, k) => assert.ok(k === w.stage || l === "red", `${site.name}: somebody walks while ${k} is ${l}`));
      lights.forEach((l, k) => {
        const key = `${site.id} ${k}`, was = told.get(key);
        if (was && was !== l) { assert.equal(l, NEXT[was], `${site.name} ${k}`); turns.add(l); }
        if (l === "amber") ambers += TICK / signals.sites.length;
        told.set(key, l);
      });
    }
  }
  assert.equal(turns.size, 4);
  assert.ok(ambers > AMBER);
});

test("whoever has the green meets nobody else who has it", () => {
  const { roads } = streetOf(world), all = ways(roads, 40);
  assert.ok(all.length > 30, `${all.length} lines`);
  for (const one of all) for (const other of all) if (one.site === other.site && one.stage === other.stage && one.lane !== other.lane) {
    for (let i = 1; i < one.path.length; i++) for (let k = 1; k < other.path.length; k++) {
      const by = Math.cos(Math.atan2(one.path[i][0] - one.path[i - 1][0], one.path[i][1] - one.path[i - 1][1]) - Math.atan2(other.path[k][0] - other.path[k - 1][0], other.path[k][1] - other.path[k - 1][1]));
      assert.ok(by > 0.9 || meet([one.path[i - 1], one.path[i]], [other.path[k - 1], other.path[k]]) === null, `${one.site.name}: lanes ${one.lane.way} and ${other.lane.way} cross in stage ${one.stage}`);
    }
  }
  for (const site of roads.signals.sites) for (const w of site.walks) {
    let guarded = 0;
    for (const one of all) for (let i = 1; i < one.path.length; i++) if (meet([one.path[i - 1], one.path[i]], [w.a, w.b]) !== null) { assert.ok(one.site === site && one.stage !== w.stage, `${site.name}: lane ${one.lane.way} goes over a crossing of its own stage`); guarded++; }
    assert.ok(guarded || site.stages, `${site.name}: no line before the crossing`);
  }
});

test("nobody drives over a line at red, and nobody is kept there for long", () => {
  const { roads } = streetOf(world), waits = new Map();
  let over = 0, longest = 0, stood = 0;
  roads.clock(16 * 60);
  for (let i = 0; i < 600 / TICK; i++) {
    if (i % 500 === 0) for (const site of roads.signals.sites) roads.signals.ask(site);
    roads.clock(16 * 60 + (i * TICK) / 60);
    const before = roads.lanes.map((lane) => lane.stops.map(({ site, stage }) => goes(roads.signals.light(site, stage))));
    roads.advance(TICK);
    roads.lanes.forEach((lane, n) => lane.traffic.forEach((v) => {
      const nose = v.bus ? 5.3 : 2.1;
      lane.stops.forEach((stop, k) => { if (i * TICK > 5 && v.was + nose < stop.s + 0.4 && v.s + nose >= stop.s + 0.4) { over++; assert.ok(before[n][k] || goes(roads.signals.light(stop.site, stop.stage)), `${v.bus ? "bus" : "car"} over ${stop.site.name}`); } });
      const waiting = v.speed < 0.1 && lane.stops.some((stop) => stop.s - v.s - nose < 1.5 && stop.s > v.s && roads.signals.light(stop.site, stop.stage) !== "green");
      waits.set(v.id, waiting ? (waits.get(v.id) ?? 0) + TICK : 0);
      if (waiting) { stood++; longest = Math.max(longest, waits.get(v.id)); }
    }));
  }
  assert.ok(over > 60, `${over} went over a line`);
  assert.ok(stood > 0 && longest < 75, `${longest.toFixed(0)} s at a line`);
});

test("somebody who waits at the lights is let over, all the way, before the traffic goes again", () => {
  const { roads } = streetOf(world), { signals } = roads;
  for (const site of signals.sites.filter((s) => s.asks)) {
    const [w] = site.walks, who = { x: w.a[0], y: w.a[1] };
    let green = 0, waited = 0;
    roads.see(who);
    for (; waited < 60 && !green; waited += TICK) { roads.advance(TICK); green = signals.walk(site, w).man === "green" ? 1 : 0; }
    assert.ok(green, `${site.name} never let anybody over`);
    for (let u = 0; u < w.long; u += 1.2 * TICK) { roads.see({ x: w.a[0] + ((w.b[0] - w.a[0]) * u) / w.long, y: w.a[1] + ((w.b[1] - w.a[1]) * u) / w.long }); roads.advance(TICK); assert.equal(signals.light(site, 0), "red"); }
    roads.see(null);
  }
});

test("whoever walks over on green asks for no second one, and somebody who comes meanwhile still gets theirs", () => {
  const { roads } = streetOf(world), { signals } = roads, site = signals.sites.find((s) => s.name === "toucan"), [w] = site.walks;
  const along = (u) => ({ x: w.a[0] + ((w.b[0] - w.a[0]) * u) / w.long, y: w.a[1] + ((w.b[1] - w.a[1]) * u) / w.long }), man = () => signals.walk(site, w).man;
  /** Lets somebody over and counts the greens in the two minutes after, with `tell(u)` for where they are and nothing for when they are gone, and `also(t)` for what else goes on. */
  function after(tell, also = () => {}) {
    let waited = 0, greens = 0, was = "green";
    for (tell(-0.75); man() !== "green"; waited += TICK) { roads.advance(TICK); assert.ok(waited < 60, "never let over"); }
    for (let t = 0; t < 120; t += TICK) { const u = -0.75 + t * 1.3; tell(u < w.long + 0.75 ? u : t < 11 ? w.long + 0.75 : null); also(t); roads.advance(TICK); if (man() === "green" && was !== "green") greens++; was = man(); }
    return greens;
  }
  const player = (u) => roads.see(u === null ? null : along(u)), other = (u) => roads.meet(u === null ? [] : [{ ...along(u), waits: u === -0.75 }]);
  assert.equal(after(player), 0, "for whoever plays");
  assert.equal(after(other), 0, "for somebody who is about");
  let here = true;
  assert.equal(after(player, (t) => { if (t > 20 && man() === "green") here = false; roads.meet(t > 9 && here ? [{ ...along(-0.75), waits: true }] : []); }), 1, "for the next one");
});
