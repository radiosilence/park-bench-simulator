import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt } from "../site/src/sim/world.js";
import { createTraffic } from "../site/src/sim/traffic.js";

const world = loadPlace("catford"), create = () => createTraffic(world.routes, (x, y) => heightAt(world, x, y));
/** Every vehicle's place in each of `frames` frames, `gap(i)` seconds apart. */
function film(street, frames, gap, each) {
  const was = new Map();
  for (let i = 0; i < frames; i++) {
    const dt = gap(i);
    street.advance(dt);
    for (const lane of street.lanes) for (const v of lane.traffic) { const p = street.place(lane, v), q = was.get(v); if (q && v.was > 24 && v.was < lane.length - 24) // the ends are far outside the map
      each(p, q.p, dt, v, lane); was.set(v, { p, s: v.was }); }
  }
}

test("vehicles move in every frame, no further than their speed allows, and turn and brake gently", () => {
  const street = create(), moved = { frames: 0, stood: 0 }, before = new Map();
  for (const lane of street.lanes) lane.stop = lane.length / 2;
  let hardest = 0, sharpest = 0;
  film(street, 60 * 90, () => 1 / 60, (p, q, dt, v) => {
    const speed = Math.hypot(p.x - q.x, p.y - q.y) / dt, turn = Math.abs(Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw))) / dt;
    assert.ok(speed < 9.6, `${speed.toFixed(1)} m/s`);
    if (v.speed > 1) { moved.frames++; if (speed < 0.3) moved.stood++; }
    sharpest = Math.max(sharpest, turn);
    // Over a quarter of a second, since a frame holds too little to measure by.
    const list = before.get(v) ?? []; before.set(v, list); if (v.was < 26) list.length = 0; list.push(speed); if (list.length > 15) hardest = Math.max(hardest, Math.abs(speed - list.shift()) / 0.25);
  });
  assert.equal(moved.stood, 0, "none stands still between two steps of the rules");
  assert.ok(hardest < 5, `${hardest.toFixed(1)} m/s²`);
  assert.ok(sharpest < 0.5, `${sharpest.toFixed(2)} rad/s`);
});

test("a bus draws up at the stop, waits and goes on, and nobody drives into anybody", () => {
  const street = create(), lane = street.lanes[0], waited = new Set();
  lane.stop = lane.length / 2;
  film(street, 60 * 120, () => 1 / 60, (p, q, dt, v, on) => {
    if (on === lane && v.bus && v.wait > 1) { waited.add(v); assert.ok(Math.abs(v.s - lane.stop) < 0.6); }
    const next = on.traffic[(on.traffic.indexOf(v) + 1) % on.traffic.length], gap = (next.s - v.s + on.length) % on.length;
    if (next !== v) assert.ok(gap > (next.bus ? 5.2 : 2.1) + (v.bus ? 5.2 : 2.1) + 0.8, `${gap.toFixed(1)} m between middles`);
  });
  assert.ok(waited.size && [...waited].some((v) => v.done || v.s < lane.stop - 5 || v.s > lane.stop + 5), "somebody has waited and gone");
});

test("slow, uneven and missing frames do not throw anything across the street", () => {
  const street = create(), gaps = [1 / 60, 1 / 30, 0.1, 1 / 120, 30, 1 / 60, 0.3];
  film(street, 3000, (i) => gaps[(i * 5) % gaps.length], (p, q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 5.5));
});
