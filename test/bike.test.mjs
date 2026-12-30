import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { parkBike, LONG } from "../site/src/sim/bike.js";
import { sideOf, twoWay } from "../site/src/sim/sides.js";
import { heightAt, fenced, SOLID } from "../site/src/sim/world.js";
import { BIKE } from "../site/src/words.js";

const rad = Math.PI / 180, turned = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / rad;
const PLACES = [["catford", () => "paving"], ["park", () => "grass"]].map(([place, kind]) => { const world = loadPlace(place); return { world, kind, trunks: world.trees.map(([x, y, h]) => [x + 0.5, y + 0.5, Math.max(0.13, Math.min(0.55, h / 40))]) }; });
const parked = PLACES.flatMap(({ world, kind, trunks }) => world.seats.map((seat, i) => { const near = trunks.filter(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < 24 && Math.hypot(x - seat.x, y - seat.y) > 3.6); return [parkBike(world, seat, { kind, trunks: near }), { world, seat, kind, trunks: near, name: `${world.place} ${i}` }]; }));
const each = (check) => parked.forEach((one) => check(...one));

test("the bicycle is a few steps from every bench, against something, and there is a line about each", () => {
  const seen = new Set();
  each((bike, { seat, name }) => {
    seen.add(bike.on);
    assert.ok(BIKE[bike.on], `${name}: ${bike.on}`);
    const d = Math.hypot(bike.x - seat.x, bike.y - seat.y);
    assert.ok(d > 0.9 && d < (bike.on === "stand" ? 25.5 : 9), `${name} is ${d.toFixed(1)} m off`);
    assert.ok([bike.x, bike.y, bike.f, bike.lean].every(Number.isFinite) && bike.lean !== 0, name);
  });
  assert.ok(seen.has("rail") && seen.size > 2, [...seen].join());
});

test("it is not between a sitter and the shade, nor in a gate, a wall or anybody's way through a railing", () => {
  each((bike, { world, seat, name }) => {
    if (!twoWay(seat) && Math.hypot(bike.x - seat.x, bike.y - seat.y) > 1.5) assert.ok(turned(seat.f * rad, Math.atan2(bike.x - seat.x, bike.y - seat.y)) > 30, `${name} has it in front`);
    for (const g of world.gates ?? []) for (const [x, y] of g.p) assert.ok(Math.hypot(x - bike.x, y - bike.y) > LONG, `${name} has it in a gate`);
    if (bike.on !== "rail") return;
    for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const x = bike.x + Math.sin(bike.f * rad) * u, y = bike.y + Math.cos(bike.f * rad) * u;
      assert.ok(heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.6 && !fenced(world, x, y, 0.05), `${name} has it in something`);
    }
    assert.ok(fenced(world, bike.x, bike.y, 0.4), `${name} has it locked to nothing`);
  });
});

test("turning round on a bench leaves the bicycle where it is", () => {
  each((bike, { world, seat, kind, trunks, name }) => { if (twoWay(seat)) assert.deepEqual(parkBike(world, sideOf(seat, 1), { kind, trunks }), bike, name); });
});

test("a bicycle stand near a bench is used before anything else", () => {
  const { world, kind } = PLACES[1], seat = world.seats[0], a = (seat.f + 100) * rad;
  const spots = [4, 6, 8, 10].map((d) => ({ k: "stand", x: seat.x + Math.sin(a) * d, y: seat.y + Math.cos(a) * d, f: 20 })), bikes = spots.map((stand) => [stand, parkBike({ ...world, street: [stand] }, seat, { kind })]), used = bikes.filter(([, b]) => b.on === "stand");
  assert.ok(used.length > 1, bikes.map(([, b]) => b.on).join());
  for (const [stand, b] of used) { assert.ok(Math.abs(Math.hypot(b.x - stand.x, b.y - stand.y) - 0.2) < 1e-6); assert.ok(Math.abs(Math.sin((b.f - stand.f) * rad)) < 1e-6); }
  const [[stand]] = used, taken = (...sides) => parkBike({ ...world, street: [{ ...stand, bikes: sides.map((side) => ({ side })) }] }, seat, { kind }), right = (b) => Math.sign((b.x - stand.x) * Math.cos(stand.f * rad) - (b.y - stand.y) * Math.sin(stand.f * rad));
  for (const side of [-1, 1]) assert.ok(taken(side).on !== "stand" || right(taken(side)) === -side, "somebody else's bicycle is on that side");
  assert.notEqual(taken(-1, 1).on, "stand");
});

test("a stand further off is used if it is walked past on the way, and not one over the road", () => {
  const { world, kind } = PLACES[1], uses = (seat, d, on) => [100, 140, 180, 220, 260].some((turn) => { const a = (seat.f + turn) * rad, stand = { k: "stand", x: seat.x + Math.sin(a) * d, y: seat.y + Math.cos(a) * d, f: 20 }; return parkBike({ ...world, street: [stand] }, seat, { kind: on(seat, a) }).on === "stand"; });
  const open = () => kind, road = (seat, a) => (x, y) => { const s = (x - seat.x) * Math.sin(a) + (y - seat.y) * Math.cos(a); return s > 8 && s < 14 ? "road" : kind(x, y); };
  assert.ok(world.seats.some((seat) => uses(seat, 20, open)));
  assert.ok(!world.seats.some((seat) => uses(seat, 20, road) || uses(seat, 28, open)));
});
