import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { streetOf } from "./street.mjs";
import { THREE } from "./solids.mjs";
import { heightAt } from "../site/src/sim/world.js";

const { createStops, MOST, riderOf } = await import("../site/src/draw/stops.js");
const world = loadPlace("catford"), { roads, halts, timetable } = streetOf(world), DT = 1 / 20;
/** The people at a stop, and a bus of a kind that is in there. */
function atStop(k) {
  const stop = halts.filter(({ drawn }) => drawn)[k], flat = (x, y) => heightAt(world, x, y), sight = { cut: true, eye: { x: stop.flag.x, y: stop.flag.y, z: 1.6 }, looks: () => true, hides: () => false };
  const bus = { bus: true, at: halts.indexOf(stop), opens: true, hold: false, shown: roads.place(stop.lane, { bus: true, s: stop.s, was: stop.s }) }, traffic = { ...roads, pool: [bus] };
  const stops = createStops({ halts: halts.map((halt) => ({ ...halt, drawn: halt === stop })), traffic, timetable, material: new THREE.MeshBasicMaterial(), casts: { add: (mesh) => mesh }, group: new THREE.Group(), ground: flat, looks: Array.from({ length: MOST }, (_, n) => riderOf(n)), calm: true, sight, world });
  const step = (seconds) => { for (let t = 0; t < seconds; t += DT) { stops.move(DT, stop.flag); sight.cut = false; } };
  return { stop, bus, stops, step };
}

test("whoever is getting on or off a bus when it goes is left at the stop or has gone with it, and stands on nothing that is not there", () => {
  const seen = new Set();
  for (let k = 0; k < 4; k++) for (let round = 0; round < 6; round++) for (const [name, goes] of [
    ["is taken off the road", (bus) => Object.assign(bus, { opens: false, at: null, shown: null })],
    ["shuts its doors first", (bus, step) => { bus.opens = false; step(1); Object.assign(bus, { at: null, shown: null }); }],
    ["is another bus from now on", (bus) => Object.assign(bus, { opens: false, at: null, shown: { ...bus.shown, x: bus.shown.x + 300 } })],
  ]) for (const after of [0.2, 1.2, 2.4, 4, 6]) {
    const { stop, bus, stops, step } = atStop(k);
    bus.opens = false; step(1); bus.opens = true; step(after);
    for (const { door } of stops.about) seen.add(door);
    goes(bus, step);
    step(6);
    for (const { x, y, door, id } of stops.about) {
      assert.ok(!door, `${id} is at the door of a bus that ${name}`);
      assert.ok(Math.hypot(x - stop.flag.x, y - stop.flag.y) < 40, `${id} is ${Math.hypot(x - stop.flag.x, y - stop.flag.y).toFixed(0)} m from the stop after a bus that ${name}, ${after} s in, stop ${k}`);
    }
  }
  assert.deepEqual([...seen].sort(), [false, true], "some are at the door when it goes and some are not");
});

test("now and then somebody comes out of a shop or round a corner and runs for a bus, on the pavement, and gets on it or is left behind and waits for the next", () => {
  const told = { made: 0, missed: 0, strolled: 0 }, held = new Set(), RUN = 3.4;
  for (const letter of ["A", "C", "A", "C", "A", "C"]) {
    if (told.made > 2 && told.missed > 2 && held.size) break;
    const { roads, halts, timetable } = streetOf(world), stop = halts.find((h) => h.drawn && h.letter === letter), HIDES = letter === "A" ? 90 : 26, eye = { x: stop.flag.x, y: stop.flag.y, z: 1.6 };
    const sight = { cut: true, eye, looks: () => true, hides: (x, y) => Math.hypot(x - eye.x, y - eye.y) > HIDES };
    const stops = createStops({ halts: halts.map((halt) => ({ ...halt, drawn: halt === stop })), traffic: roads, timetable, material: new THREE.MeshBasicMaterial(), casts: { add: (mesh) => mesh }, group: new THREE.Group(), ground: (x, y) => heightAt(world, x, y), looks: Array.from({ length: MOST }, (_, n) => riderOf(n)), calm: true, sight, world, hold: (door) => held.add(door), often: 1 });
    const were = new Map();
    let minute = 500;
    for (let t = 0; t < 2400; t += DT) {
      roads.clock((minute += DT / 60)); roads.advance(DT);
      for (const v of roads.pool) v.shown = null; for (const lane of roads.lanes) for (const v of lane.traffic) v.shown = roads.place(lane, v);
      stops.move(DT, stop.flag, 1, { hour: minute });
      sight.cut = false;
      const now = new Map(stops.about.map((one) => [one.id, one]));
      for (const [id, one] of now) {
        let was = were.get(id);
        if (was && Math.hypot(one.x - was.x, one.y - was.y) > 3) { assert.ok(was.door || Math.hypot(was.x - eye.x, was.y - eye.y) > HIDES - 1, `${id} is gone at ${t.toFixed(1)} s`); was = null; } // one of the few there are, back as somebody else
        if (!was) { if (t > 1) assert.ok(one.door || Math.hypot(one.x - eye.x, one.y - eye.y) > HIDES - 1, `${id} comes from nowhere at ${t.toFixed(1)} s`); continue; }
        assert.ok(Math.hypot(one.x - was.x, one.y - was.y) < RUN * DT, `${id} goes ${(Math.hypot(one.x - was.x, one.y - was.y) / DT).toFixed(1)} m/s at ${t.toFixed(1)} s`);
        if (one.runs) one.top = Math.max(was.top ?? 0, Math.hypot(one.x - was.x, one.y - was.y) / DT);
        if (was.top && !one.runs && was.top < 2.3) told.strolled++;
        if (one.runs) assert.ok(world.kerbs.close(one.x, one.y) > 0, `${id} runs in the road at ${one.x.toFixed(1)}, ${one.y.toFixed(1)}`);
        if (was.runs && !one.runs) told[one.door ? "made" : "missed"]++;
        if (was.runs && !one.runs && !one.door) assert.ok(Math.hypot(one.x - eye.x, one.y - eye.y) < 75);
      }
      for (const [id, was] of were) assert.ok(now.has(id) || was.door || Math.hypot(was.x - eye.x, was.y - eye.y) > HIDES - 1, `${id} is gone at ${t.toFixed(1)} s`);
      were.clear(); for (const [id, one] of now) were.set(id, one);
    }
  }
  assert.ok(told.made > 2 && told.missed > 2, `${told.made} got on and ${told.missed} did not`); assert.ok(held.size, "nobody came out of a shop"); assert.equal(told.strolled, 0, `${told.strolled} walked all the way`);
});
