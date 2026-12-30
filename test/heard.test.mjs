import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { bedsOf, between, birdsAt, carry, coverOf, lampBy, motorBy, often, railwayBy, rainOn, rollingBy, walled, whereFrom } from "../site/src/sim/heard.js";
import { closed } from "../site/src/sim/hours.js";
import { sunDay } from "../site/src/sim/sun.js";

const park = loadPlace("park"), town = loadPlace("catford"), winter = { m: 12, ...(({ sunset, dawn }) => ({ sunset, dawn }))(sunDay(town, { y: 2026, m: 12, d: 30 })) }, spring = { m: 5, ...(({ sunset, dawn }) => ({ sunset, dawn }))(sunDay(park, { y: 2026, m: 5, d: 10 })) };
const THREE = 1440 + 180;

test("the roads roar by day and are nearly gone at three in the morning, and the park is behind them at any hour", () => {
  const at = (t, there, sky) => bedsOf({ town: there, t, sky });
  assert.ok(at(780, true).roar > 4 * at(THREE, true).roar);
  assert.ok(at(780, true).roar > 3 * at(780, false).roar && at(THREE, false).hum < at(THREE, true).hum);
  assert.ok(at(780, true, { lying: 6 }).roar < at(780, true).roar, "snow takes the edge off");
  assert.equal(at(780, true).hiss, 0);
  assert.ok(at(780, true, { wet: 1 }).hiss > 0);
  assert.deepEqual(bedsOf({ town: true, t: THREE, sky: {} }), bedsOf({ town: true, t: 180, sky: {} }), "the same hour of either night");
});
test("the wind is in the twigs in winter and in the leaves in summer", () => {
  const blows = (leaf) => bedsOf({ town: false, t: 780, sky: { wind: 6 }, leaf });
  assert.ok(blows(0).twigs > 0.2 && blows(0).leaves === 0);
  assert.ok(blows(1).leaves > 3 * blows(1).twigs);
});
test("rain is heard on what is over somebody, or else on their hood and the bench", () => {
  const sky = { rain: 3 }, open = rainOn(sky, { grass: 1, seated: true, leaf: 0 }), under = rainOn(sky, { cover: "shelter" }), tree = rainOn(sky, { cover: "leaves", leaf: 1 });
  assert.ok(open.hood > 0 && open.bench > 0 && open.grass > 0 && open.slabs === 0 && open.leaves === 0);
  assert.ok(under.shelter > 0 && under.hood === 0 && under.bench === 0 && under.slabs > 0 && under.slabs < rainOn(sky, {}).slabs);
  assert.ok(tree.leaves > rainOn(sky, { trees: 1 }).leaves && tree.hood === 0);
  assert.ok(Object.values(rainOn({}, {})).every((v) => v === 0) && rainOn({ drips: 0.5 }, {}).drips === 0.5);
  for (const s of town.north.shelters) assert.equal(coverOf(town, s.x, s.y), "shelter");
  const { awning, wall: [ax, ay, bx, by] } = town.shops.find(({ awning }) => awning), l = Math.hypot(bx - ax, by - ay), out = (d) => [(ax + bx) / 2 + ((by - ay) / l) * d, (ay + by) / 2 - ((bx - ax) / l) * d];
  assert.equal(coverOf(town, ...out(0.6)), "awning");
  assert.notEqual(coverOf(town, ...out((awning.reach ?? 1.15) + 1)), "awning");
});
test("houses on both sides throw a sound back, and grass does not", () => {
  const all = (world) => world.seats.map((s) => walled(world, s.x, s.y)).sort((a, b) => a - b), middle = (list) => list[list.length >> 1];
  assert.ok(middle(all(park)) < 0.05 && all(town).at(-1) > 0.9);
  assert.ok(all(town).concat(all(park)).every((v) => v >= 0 && v <= 1));
});
test("what is round a corner is behind something, and what is beside somebody is on that side", () => {
  const door = town.doors.at(-1), f = (door.f * Math.PI) / 180, before = { x: door.x + Math.sin(f) * 3, y: door.y + Math.cos(f) * 3 }, behind = { x: door.x - Math.sin(f) * 12, y: door.y - Math.cos(f) * 12 };
  assert.equal(between(town, before.x, before.y, door.x + Math.sin(f), door.y + Math.cos(f)), 0);
  assert.ok(between(town, before.x, before.y, behind.x, behind.y) > 0.7);
  const { x, y } = before, side = (yaw) => whereFrom(town, { x, y, yaw }, x + 10, y).side;
  assert.ok(side(0) > 0.8 && side(180) < -0.8 && Math.abs(side(90)) < 0.01);
  assert.ok(carry(0) === 1 && carry(5) > carry(20) && carry(20) > carry(60));
});
test("trains rest at night, foxes scream in winter, and owls keep to the park", () => {
  const night = often(THREE, { town: false, ...winter }), day = often(780, { town: false, ...winter });
  assert.ok(night.train === 0 && night.plane === 0 && night.owl > 0 && night.vixen > 0 && night.car > 0);
  assert.ok(day.train > 0 && day.plane > 0 && day.owl === 0 && day.vixen === 0 && day.car === 0);
  assert.equal(often(THREE, { town: true, ...winter }).owl, 0);
  assert.ok(night.vixen < often(THREE, { town: false, ...spring }).vixen);
  assert.deepEqual(often(180, { town: false, ...winter }), night, "before the first morning as before the next");
  for (const world of [park, town]) assert.ok(world.seats.every((s) => railwayBy(world, s.x, s.y).far < 900));
});
test("the birds are at their loudest before sunrise in spring, fuss at dusk, and leave the night to the lamps", () => {
  const at = (t, day, more) => birdsAt(t, { ...day, ...more }), most = (day) => Math.max(...Array.from({ length: 1440 }, (_, t) => at(t, day).chorus));
  assert.ok(most(spring) > 0.9 && most(winter) < 0.3 && at(spring.dawn - 10, spring).chorus > 0.9 && at(780, spring).chorus === 0);
  assert.ok(at(winter.sunset + 3, winter).dusk > 0.9 && at(winter.sunset + 40, winter).dusk === 0);
  assert.deepEqual(at(THREE, winter), { chorus: 0, dusk: 0, robin: 0, pigeon: 0 });
  assert.ok(at(THREE, winter, { lamp: true }).robin > 0 && at(THREE, winter, { lamp: true }).robin < 0.2 && at(780, winter).robin === 1 && at(780, winter, { sky: { rain: 4 } }).robin === 0);
});
test("a lamp, a fryer and a shutter are heard when they are going and close", () => {
  const door = town.doors.find((d) => d.does === "chicken"), late = town.shops.find((s) => s.hours?.always), all = town.doors.find((d) => Math.hypot(d.x - late.door.x, d.y - late.door.y) < 1), lamps = town.seats.map((s) => lampBy(town, s.x, s.y, true));
  assert.ok(lamps.some(Boolean) && lamps.every((l) => !l || l.far < 9) && town.seats.every((s) => !lampBy(town, s.x, s.y, false)));
  assert.ok(motorBy(town, door.x, door.y, 1080).far < 1 && !motorBy(town, door.x, door.y, 1080).cool && !motorBy(town, door.x, door.y, 1440 + 330) && !motorBy(town, door.x + 40, door.y, 1080) && !motorBy(park, 800, 800, 1080));
  // In the middle of the night the shop that never shuts is heard from the benches on the green, and by day only from before it.
  const near = town.seats.filter((s) => Math.hypot(s.x - all.x, s.y - all.y) < 34);
  assert.ok(near.length > 1 && near.every((s) => motorBy(town, s.x, s.y, THREE)?.cool && !motorBy(town, s.x, s.y, 780)) && motorBy(town, all.x, all.y, 780).cool);
  const shop = town.shops.find(({ hours }) => hours?.roller && hours.shuts < 1430), [ax, ay, bx, by] = shop.wall, x = (ax + bx) / 2, y = (ay + by) / 2, down = (t) => rollingBy(town, x, y, t, 1);
  assert.ok(down(shop.hours.shuts - 1).length === 1 && down(shop.hours.shuts + 1).length === 0 && down(shop.hours.shuts - 60).length === 0);
  assert.equal(down(shop.hours.shuts - 1)[0].down, closed(shop, shop.hours.shuts - 1));
});
