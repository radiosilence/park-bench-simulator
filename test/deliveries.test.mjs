import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { streetOf } from "./street.mjs";
import { THREE } from "./solids.mjs";
import { about, BEHIND, createRounds, dropsOf, pavement, standsAt, VAN, vansOf } from "../site/src/sim/deliveries.js";
import { wayRound } from "../site/src/sim/footing.js";
import { isOpen } from "../site/src/sim/hours.js";
import { worldOn } from "../site/src/sim/lived.js";
import { createRefuse, waysOf } from "../site/src/sim/refuse.js";
import { clearance, solidsOf } from "../site/src/sim/solid.js";
import { heightAt } from "../site/src/sim/world.js";

const { createDeliveries } = await import("../site/src/draw/deliveries.js");
const DATE = { y: 2026, m: 12, d: 30 }, DAY = Math.round(Date.UTC(2026, 11, 30) / 864e5), world = worldOn(loadPlace("catford"), DATE), drops = dropsOf(world), roads = waysOf(world);

test("a van stands at the kerb and out of the way, and there is a way on foot from it to the shop", () => {
  assert.ok(drops.length > 15 && new Set(drops.map(({ way }) => way)).size === 2 && new Set(drops.map(({ goods }) => goods)).size === 3, `${drops.length} shops`);
  for (const { shop, door, way, s } of drops) {
    const road = roads[way], p = standsAt(road, s), name = `${shop.name ?? shop.trade} at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`;
    for (const on of [-VAN.rear, 0, VAN.nose]) { const kerb = world.kerbs.close(...about(p, on, VAN.half)); assert.ok(kerb < 0.05 && kerb > -1.1, `${name} is ${(-kerb).toFixed(2)} m from the kerb`); }
    for (const w of road.walks) assert.ok(Math.abs(w.s - s) > w.half + 6, `${name} is at a crossing`);
    for (const at of road.stops) assert.ok(s - at < -30 || s - at > 8, `${name} is at a bus stop`);
    const foot = pavement(world, p, -BEHIND), route = foot && wayRound(world, foot, [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7]);
    assert.ok(route && pavement(world, p, 2), `${name} has no way to the door`);
    let [x, y] = foot;
    for (const [a, b] of route) { for (let k = 0; k <= 1; k += 0.05) { const u = x + (a - x) * k, v = y + (b - y) * k; assert.ok(world.kerbs.close(u, v) > 0 && (clearance(solidsOf(world), u, v) > 0.2 || Math.hypot(u - a, v - b) < 0.6), `${name}: through something at ${u.toFixed(1)}, ${v.toFixed(1)}`); } [x, y] = [a, b]; }
  }
});

test("a van comes most mornings and to most kinds of shop, one at a time, after the lorry has gone and while the shop is open", () => {
  const seen = new Set();
  let runs = 0;
  for (let d = DAY; d < DAY + 28; d++) {
    const refuse = createRefuse(world, DATE);
    let last = 0;
    for (const run of vansOf(world, d)) {
      runs++;
      assert.ok(run.from > last, `${run.id} meets the one before it`); last = run.to;
      for (let t = run.from; t < run.to; t += 1) assert.equal(refuse.due((d - DAY) * 1440 + t), null, `${run.id} meets the lorry`);
      for (const { shop, at, leaves, s } of run.calls) { seen.add(shop); assert.ok(at > run.from && leaves - at >= 4 && s > 0); assert.ok(isOpen(shop, at) && isOpen(shop, leaves), `${shop.trade} is shut at ${at.toFixed(0)}`); }
      assert.equal(new Set(run.calls.map(({ goods }) => goods)).size, 1);
    }
    assert.equal(new Set(vansOf(world, d).flatMap(({ calls }) => calls.map(({ shop }) => shop))).size, vansOf(world, d).flatMap(({ calls }) => calls).length, "no shop has the same twice");
  }
  assert.ok(runs > 28 * 4 && runs < 28 * 9, `${runs} in four weeks`); assert.ok(seen.size > drops.length * 0.8);
});

test("the driver lets the ramp down, takes everything to the door and drives on, and the traffic goes round the van", () => {
  const flat = (x, y) => heightAt(world, x, y), { roads: street } = streetOf(world, DATE, createRounds(world, DATE)), run = vansOf(world, DAY).find(({ from }) => from > 500), held = new Set(), notes = new Set();
  const made = createDeliveries({ world, traffic: street, comers: { turns: 0 }, doors: { hold: (door) => held.add(door) }, material: new THREE.MeshBasicMaterial(), casts: { add: (mesh) => mesh }, group: new THREE.Group(), ground: flat, calm: true });
  let was = null, before = null, calls = 0, passed = new Set(), t = run.from - 0.2, least = 9;
  for (; t < run.to + 12; t += 1 / 1200) {
    street.clock(t); street.advance(1 / 20);
    const { van } = street, place = van && street.place(street.lanes[van.way], van);
    made.move(1 / 20, { at: place ?? { x: 0, y: 0 }, seen: () => true, about: () => made.shapes, within: null });
    const [who] = made.about;
    if (!van) { assert.ok(!who, "somebody is left behind"); if (calls) break; continue; }
    if (van.at !== null && before === null) calls++;
    before = van.at;
    if (who) {
      const load = made.crew.all.find((o) => o.on).p.things.load, e = Math.sin(place.yaw), n = Math.cos(place.yaw), on = (who.x - place.x) * e + (who.y - place.y) * n;
      notes.add(load ?? "nothing");
      assert.ok(van.at !== null, "it drives off without its driver");
      assert.ok(who.door || on < -VAN.rear || world.kerbs.close(who.x, who.y) > 0, `walks in the road at ${who.x.toFixed(1)}, ${who.y.toFixed(1)}`);
      if (was) assert.ok(Math.hypot(who.x - was.x, who.y - was.y) < 0.12, `goes ${(Math.hypot(who.x - was.x, who.y - was.y) * 20).toFixed(1)} m/s`); else if (was === null) assert.ok(who.door, "comes from nowhere");
    } else if (was) assert.ok(was.door, "is gone");
    was = who ?? null;
    for (const lane of street.lanes) for (const v of lane.traffic) if (v.passes) { passed.add(v); const p = street.place(lane, v), e = Math.sin(place.yaw), n = Math.cos(place.yaw), dx = p.x - place.x, dy = p.y - place.y; least = Math.min(least, Math.max(Math.abs(dx * e + dy * n) - VAN.rear - (v.bus ? 5.2 : 2.1), Math.abs(dx * n - dy * e) - VAN.half - (v.bus ? 1.27 : 0.93))); }
  }
  assert.equal(calls, run.calls.length);
  for (const { door } of run.calls) assert.ok(held.has(door), "nobody got to the door");
  assert.deepEqual([...notes].sort(), [run.calls[0].goods, "nothing", "truck"].sort());
  assert.ok(passed.size > 1, `${passed.size} went by`); assert.ok(least > 0.05, `${least.toFixed(2)} m between them`);

});
