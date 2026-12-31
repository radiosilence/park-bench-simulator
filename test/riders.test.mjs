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
  const stops = createStops({ halts: halts.map((halt) => ({ ...halt, drawn: halt === stop })), traffic, timetable, material: new THREE.MeshBasicMaterial(), casts: { add: (mesh) => mesh }, group: new THREE.Group(), ground: flat, looks: Array.from({ length: MOST }, (_, n) => riderOf(n)), calm: true, sight });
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
