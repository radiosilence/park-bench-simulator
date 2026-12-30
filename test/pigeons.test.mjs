import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { hipped } from "../site/src/sim/roofs.js";
import { createPigeons, findHaunt, underRoost, CROWD } from "../site/src/sim/pigeons.js";

const world = loadPlace("catford"), haunt = findHaunt(world), middleOf = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];
const run = (crowd, seconds, each = () => {}, street, dt = 1 / 30) => { for (let t = 0; t < seconds; t += dt) { crowd.step(dt, street); if (each(t) === false) return t; } return null; };

test("the pigeons have one green and one roof, which they line from the ridge to the gutters, and walk only where there is ground for it", () => {
  assert.equal(findHaunt(loadPlace("park")), null, "the park has none");
  assert.ok(haunt.perches.length > CROWD * 1.3, "room for all of them");
  const best = haunt.perches.slice(0, CROWD), tall = best.map((p) => p.z).toSorted((a, b) => a - b);
  assert.ok(best.some((p) => p.low) && best.some((p) => !p.low && p.z > tall.at(-1) - 0.05), "on the gutters and on the ridge");
  assert.ok(tall.at(-1) - tall[0] > 2.5);
  const crowd = createPigeons(haunt, { seed: 3 });
  crowd.place("green");
  assert.ok(crowd.birds.some((b) => b.rail), "the backs of the benches are taken");
  run(crowd, 20, () => (crowd.state === "down" ? undefined : false));
  for (const b of crowd.birds) if (!b.rail && b.does !== "flits") for (const s of world.seats) assert.ok(Math.hypot(b.x - s.x, b.y - s.y) > 0.8, "nobody is stood on");
});

test("the faces of a hipped roof look up, and its ridge is as high as it is said to be", () => {
  const { hip } = world.buildings.find((b) => b.hip), { faces, lines } = hipped(hip, 0);
  for (const [a, b, c] of faces) { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]); assert.ok(u[0] * v[1] - u[1] * v[0] > 0); }
  assert.ok(Math.abs(Math.max(...lines.flatMap((l) => [l.a[2], l.b[2]])) - hip.ridge) < 1e-9);
});

test("nobody stands about by the house with their roof", () => {
  assert.ok(underRoost(world, 922, 1028) && underRoost(world, 913, 1016));
  assert.ok(world.seats.every((s) => !underRoost(world, s.x, s.y)), "and no bench is near it");
  assert.ok(!underRoost(loadPlace("park"), 100, 100));
});

test("the whole crowd goes up in a wave, wheels as one body, and comes down in a straggle on its own bits of the edge", () => {
  const crowd = createPigeons(haunt, { seed: 5 }), up = new Map(), down = new Map(), from = [927, 950];
  crowd.place("green");
  const start = crowd.birds.map((b) => Math.hypot(b.x - from[0], b.y - from[1]));
  crowd.lift(...from, { home: false });
  let aloft = 0, tight = 0, turns = 0, leans = 0, crossed = false;
  run(crowd, 120, (t) => {
    for (const b of crowd.birds) { if (b.at === "air" && !up.has(b)) up.set(b, t); if (b.at === "roof" && !down.has(b)) down.set(b, t); assert.ok(Number.isFinite(b.x + b.y + b.z + b.yaw + b.roll + b.beat)); }
    const air = crowd.birds.filter((b) => b.at === "air");
    aloft = Math.max(aloft, air.length);
    crossed ||= air.length > CROWD * 0.8 && middleOf(air.map((b) => b.x)) > haunt.road.x;
    if (crowd.guide && !crowd.guide.homing && crowd.guide.age > 6) {
      const x = middleOf(air.map((b) => b.x)), y = middleOf(air.map((b) => b.y)), far = air.map((b) => Math.hypot(b.x - x, b.y - y)).toSorted((a, b) => a - b);
      tight = Math.max(tight, far[Math.floor(far.length * 0.9)]);
      if (Math.abs(crowd.guide.spin) > 0.6) { turns++; if (Math.sign(middleOf(air.map((b) => b.roll))) === Math.sign(crowd.guide.spin)) leans++; }
    }
    return crowd.state === "up";
  });
  assert.equal(aloft, CROWD, "all of them at once");
  assert.ok(tight < 22, `they keep together: nine in ten within ${tight.toFixed(1)} m`);
  assert.ok(crossed, "over the road");
  assert.ok(turns > 30 && leans / turns > 0.8, `they lean into a turn: ${leans} of ${turns}`);
  const near = crowd.birds.filter((_, i) => start[i] < 8).map((b) => up.get(b)), far = crowd.birds.filter((_, i) => start[i] > 20).map((b) => up.get(b));
  assert.ok(middleOf(far) - middleOf(near) > 0.4, "whoever is further off goes later");
  assert.equal(crowd.where, "roof");
  const landed = [...down.values()].toSorted((a, b) => a - b);
  assert.ok(landed.at(-1) - middleOf(landed) > 4, "with latecomers");
  run(crowd, 2);
  assert.ok(crowd.birds.every((b) => Math.hypot(b.x - b.perch.x, b.y - b.perch.y) < 0.05 && Math.abs(b.z - b.perch.z) < 0.02));
  assert.equal(new Set(crowd.birds.map((b) => b.perch)).size, CROWD, "one to a place");
});

test("nothing tells when they will go, and what is in the street seldom does it", () => {
  const spells = [], [x, y] = createPigeons(haunt, { count: 1 }).middle, buses = [{ id: 1, x, y }];
  for (const seed of [1, 2, 3, 4]) {
    const crowd = createPigeons(haunt, { seed, count: 24 });
    let last = 0;
    run(crowd, 1500, (t) => { for (const e of crowd.events.splice(0)) if (e.type === "lift") { spells.push(t - last); last = t; } }, {}, 0.1);
  }
  const mean = spells.reduce((a, b) => a + b) / spells.length, spread = Math.sqrt(spells.reduce((a, b) => a + (b - mean) ** 2, 0) / spells.length);
  assert.ok(mean > 60 && mean < 220, `every ${mean.toFixed(0)} s or so`);
  assert.ok(spread / mean > 0.4, `now soon and now late: ${(spread / mean).toFixed(2)}`);
  let scared = 0;
  for (let seed = 0; seed < 150; seed++) { const crowd = createPigeons(haunt, { seed, count: 4 }); crowd.place("green"); crowd.step(0.05, { buses }); if (crowd.state === "up") scared++; }
  assert.ok(scared < 15, `${scared} of 150 buses`);
});

test("they get out from under people's feet, look over what is thrown, roost on the roof, and stay on foot where motion is to be reduced", () => {
  const crowd = createPigeons(haunt, { seed: 9 });
  crowd.place("green");
  const b = crowd.birds[0], folk = [{ x: b.x + 0.3, y: b.y }], food = [{ x: b.x - 2, y: b.y }];
  run(crowd, 1.5, undefined, { folk });
  assert.ok(crowd.birds.filter((o) => Math.hypot(o.x - folk[0].x, o.y - folk[0].y) < 0.5).length <= 1);
  crowd.place("green");
  const near = () => crowd.birds.filter((o) => Math.hypot(o.x - food[0].x, o.y - food[0].y) < 0.8).length, before = near();
  if (run(crowd, 12, () => crowd.state === "down", { food }) === null) assert.ok(near() > before, `${before} and then ${near()}`);
  crowd.place("green");
  run(crowd, 400, undefined, { late: true }, 0.1);
  assert.equal(crowd.where, "roof");
  const calm = createPigeons(haunt, { seed: 2, calm: true });
  calm.place("green");
  run(calm, 500, undefined, {}, 0.1);
  assert.equal(calm.where + calm.state, "greendown");
  calm.place("roof");
  assert.ok(calm.birds.every((o) => o.z === o.perch.z));
});

test("rain keeps them down, a wind turns them into it, and somebody sitting down has the back of the bench to themselves", () => {
  const lifts = (air) => { let n = 0; for (const seed of [1, 2, 3]) { const crowd = createPigeons(haunt, { seed, count: 12 }); run(crowd, 1500, () => { n += crowd.events.splice(0).filter((e) => e.type === "lift").length; }, { air }, 0.1); } return n; };
  const dry = lifts(undefined), wet = lifts({ wind: 1, gust: 0, to: 0, rain: 3, cold: 0 });
  assert.ok(wet < dry * 0.8, `${wet} times in the rain and ${dry} without`);
  const crowd = createPigeons(haunt, { seed: 4, calm: true });
  crowd.place("green");
  const sat = crowd.birds.find((b) => b.rail), { x, y } = sat;
  run(crowd, 40, undefined, { folk: [{ x, y }], air: { wind: 7, gust: 0.5, to: 0, rain: 0, cold: 0 } });
  assert.ok(crowd.birds.every((b) => !b.rail || Math.hypot(b.x - x, b.y - y) > 1.5));
  crowd.place("green", { x, y });
  assert.ok(crowd.birds.every((b) => !b.rail || Math.hypot(b.x - x, b.y - y) > 1.5), "nor is anybody there to begin with");
  run(crowd, 40, undefined, { sitter: { x, y }, air: { wind: 7, gust: 0.5, to: 0, rain: 0, cold: 0 } });
  assert.ok(crowd.birds.every((b) => !b.rail || Math.hypot(b.x - x, b.y - y) > 1.5));
  const idle = crowd.birds.filter((b) => b.does === "stands" && !b.rail);
  assert.ok(idle.filter((b) => Math.cos(b.yaw) < 0).length > idle.length * 0.6);
});
