import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt } from "../site/src/sim/world.js";
import { comersOf, FORMS, outAt, putOut, worldOn } from "../site/src/sim/lived.js";
import { createRefuse, LORRY, roundOf, takenAt } from "../site/src/sim/refuse.js";
import { clearance, solidsOf } from "../site/src/sim/solid.js";
import { linesOf } from "../site/src/sim/strollers.js";
import { atPub, atWork, crewOf, errandTo, homeOf, houseOf, loadsOf, outsideOf, tripsFor } from "../site/src/sim/trade.js";
import { createTraffic } from "../site/src/sim/traffic.js";
import { placeStops } from "../site/src/sim/stops.js";
import { createTimetable } from "../site/src/sim/buses.js";

const world = loadPlace("catford"), DATE = { y: 2026, m: 12, d: 30 }, day = worldOn(world, DATE), solids = solidsOf(day), numbered = ({ y, m, d }) => Math.round(Date.UTC(y, m - 1, d) / 864e5), CALM = { gust: 5, rain: 0, wet: 0, temp: 9, rained: false, blew: 5 };

test("whoever puts something out goes as often as it takes, and ends with what should be there", () => {
  const crates = { k: "crates", x: 1, y: 1 }, last = (trips) => trips.at(-1).then;
  assert.deepEqual(tripsFor(crates, [], ["crates"]).map(({ load, out }) => [load, out]), [["crates", true], ["fruit", true]]);
  assert.deepEqual(tripsFor(crates, ["crates"], []).map(({ load, out }) => [load, out]), [["fruit", false], ["crates", false]]);
  for (const one of world.lived.comes) {
    const forms = FORMS[one.k](one), sets = one.k === "crates" ? [[], ["props"], ["crates"], ["stack"]] : one.k === "menu" ? [[], ...forms.map((f) => [f])] : [];
    for (const now of sets) for (const want of sets) { if (want[0] === "props" || now === want || (!now.length && !want.length)) continue; const trips = tripsFor(one, now, want); assert.deepEqual(last(trips), want, `${one.k}: ${now} to ${want}`); for (const { then } of trips) for (const f of then) assert.ok(forms.includes(f), f); }
  }
  assert.deepEqual(last(tripsFor({ k: "bags" }, [], ["bags0", "card0"])), ["bags0", "card0"]);
  assert.equal(tripsFor({ k: "bags" }, ["bags0"], []), null, "the shop does not take its sacks in again");
  assert.deepEqual(loadsOf(["bags1", "soft1", "torn"]), ["sacks", "card"]);
});

test("there is a way from the door of a shop to what it puts out, over the pavement and round what stands there", () => {
  const own = day.lived.comes.filter(({ k }) => ["menu", "crates", "trays", "bags"].includes(k)), with_ = own.filter((one) => homeOf(day, one)), ways = with_.map((one) => errandTo(day, one)).filter(Boolean);
  assert.ok(with_.length > 110, `${with_.length} have a door`);
  assert.ok(ways.length >= with_.length - 2, `${with_.length - ways.length} cannot be got to`);
  for (const { from, way, at } of ways) {
    assert.deepEqual(way.at(-1), at);
    [from, ...way].reduce(([ax, ay], [bx, by]) => {
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.2);
      for (let k = 1; k < n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; assert.ok(clearance(solids, x, y) > 0, `into something at ${x},${y}`); assert.ok(day.kerbs.close(x, y) > 0.1, `in the road at ${x},${y}`); }
      return [bx, by];
    });
  }
});

test("the lorry has been before six, on every morning after a night with sacks out, and they have gone when it has", () => {
  const now = numbered(DATE), week = Array.from({ length: 7 }, (_, i) => now - i), bags = day.lived.comes.filter(({ k }) => k === "bags");
  assert.equal(week.filter((n) => !roundOf(day, n).length).length, 1, "one night without any");
  for (const evening of week) {
    const runs = roundOf(day, evening), calls = runs.flatMap((run) => run.calls);
    for (const run of runs) { assert.ok(run.from > 1440 + 285 && run.to < 1440 + 358); run.calls.reduce((a, b) => { assert.ok(b.s > a.s && b.at > a.leaves); return b; }); }
    if (runs.length === 2) assert.ok(runs[1].from > runs[0].to, "it is in one place at a time");
    for (const { heaps, s } of calls) for (const h of heaps) assert.ok(putOut(h.one, evening) && Math.abs(h.s - s) < 26, "a heap is within reach of where it stops");
    for (const one of bags) { const gone = takenAt(day, one, evening); assert.ok(gone > 1440 + 300 && gone < 1440 + 358, `${gone}`); }
  }
  const out = (t) => comersOf(day, (one, evening) => takenAt(day, one, evening)).filter((one) => one.k === "bags" && outAt(one, DATE, t, CALM).length).length;
  assert.ok(out(290) > 25 && out(320) < out(290) && out(320) > 0 && out(358) === 0, `${[290, 320, 358].map(out)}`);
});

test("the traffic goes round the lorry, with room beside it and nobody coming the other way", () => {
  // The road as busy as it is at noon, so that there is somebody to go round it.
  const own = createRefuse(day, DATE), LATER = 720, refuse = { due: (t) => { const run = own.due(t - LATER); return run && { ...run, add: run.add + LATER }; }, aside: own.aside };
  const roads = createTraffic([...day.routes, ...day.buses.lines], (x, y) => heightAt(day, x, y), day.crossings, { roads: day.routes.length, signals: day.signals, refuse });
  roads.serve(createTimetable(day.buses, DATE), placeStops(day, roads));
  let passed = 0, least = 9, before = new Set(), stops = new Set();
  const size = (v) => (v.lorry ? [LORRY.nose, LORRY.half] : v.bus ? [5.2, 1.27] : [2.1, 0.93]), apart = (a, b) => { const e = Math.sin(a.p.yaw), n = Math.cos(a.p.yaw), dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, [l, w] = size(a.v), [m, h] = size(b.v); return Math.max(Math.abs(dx * e + dy * n) - l - m, Math.abs(dx * n - dy * e) - w - h); };
  for (let t = 300 + LATER; t < 316 + LATER; t += 1 / 720) {
    roads.clock(t); roads.advance(1 / 12);
    const { lorry } = roads;
    if (!lorry) continue;
    if (lorry.at !== null) stops.add(lorry.at);
    const all = roads.lanes.flatMap((lane) => lane.traffic.map((v) => ({ v, p: roads.place(lane, v) }))), own = { v: lorry, p: roads.place(roads.lanes[lorry.way], lorry) }, now = new Set();
    for (const one of all) { if (!one.v.passes) continue; now.add(one.v); if (!before.has(one.v)) passed++; least = Math.min(least, apart(own, one), ...all.filter((o) => o !== one).map((o) => apart(one, o))); }
    before = now;
  }
  assert.ok(stops.size > 6, `${stops.size} stops`); assert.ok(passed > 8, `${passed} went by`); assert.ok(least > 0.05, `${least.toFixed(2)} m between them`);
});

test("the pub fills up by the evening, and more on a Friday and in fair weather", () => {
  const house = houseOf(day), at = (d, t, air = CALM) => atPub(house.shop, { y: 2027, m: 1, d }, t, air), MONDAY = 11, FRIDAY = 15, EVENING = 1230;
  assert.ok(at(FRIDAY, EVENING).inside > 2 * at(MONDAY, EVENING).inside && at(FRIDAY, EVENING).outside > at(MONDAY, EVENING).outside);
  assert.ok(at(FRIDAY, EVENING).full > at(FRIDAY, 900).full);
  assert.ok(at(FRIDAY, EVENING, { ...CALM, temp: 20 }).outside > at(FRIDAY, EVENING, { ...CALM, temp: 1 }).outside);
  assert.equal(at(FRIDAY, EVENING, { ...CALM, rain: 3 }).outside, 0); assert.equal(at(FRIDAY, EVENING, { ...CALM, gust: 20 }).outside, 0);
  for (const t of [600, 1405, 1500]) assert.deepEqual([at(FRIDAY, t).inside, at(FRIDAY, t).outside, at(FRIDAY, t).hour], [0, 0, 0], `${t}`);
  const spots = outsideOf(day, house), lines = linesOf(day);
  assert.ok(spots.length >= 6);
  for (const { x, y } of spots) { assert.ok(clearance(solids, x, y) > 0.3); for (const { p } of lines) for (const [u, v] of p) assert.ok(Math.hypot(u - x, v - y) > 0.8, "in the way of whoever walks by"); }
});

test("two are at the works in working hours, on firm ground and in nobody's way", () => {
  const on = (d, t, air = {}) => atWork({ y: 2027, m: 1, d }, t, air);
  assert.deepEqual([on(6, 470), on(6, 500), on(6, 605), on(6, 900), on(6, 1000), on(10, 700), on(9, 700), on(9, 900), on(1, 700), on(6, 700, { rain: 5 })], [null, "works", "tea", "works", null, null, "works", null, null, null]);
  const kinds = new Set();
  for (let n = 4; n < 330; n += 11) {
    const d = new Date(Date.UTC(2027, 0, 1 + n)), there = worldOn(world, { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }), { works } = there.today;
    if (!works) continue;
    const crew = crewOf(there);
    kinds.add(works.kind);
    assert.equal(crew.length, 2, `${works.kind} at ${works.x},${works.y}`);
    for (const one of crew) if (!one.down && !one.up) { assert.ok(clearance(solidsOf(there), one.x, one.y) > 0.25, `${one.does} stands in something`); assert.ok(there.kerbs.close(one.x, one.y) > 0.2, `${one.does} stands in the road`); }
  }
  assert.ok(kinds.size >= 3);
});
