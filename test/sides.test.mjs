import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt } from "../site/src/sim/world.js";
import { createAfternoon, sitterAt } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { twoWay, sideOf, outlook, openSide, footing } from "../site/src/sim/sides.js";
import { lightAt } from "../site/src/sim/shade.js";
import { compass } from "../site/src/words.js";

const places = { park: loadPlace("park"), catford: loadPlace("catford") }, { park } = places, october = createAfternoon(park, { y: 2026, m: 10, d: 1 });
const of = (world, test) => world.seats.flatMap((s, i) => (test(s) ? [i] : []));
const BENCH = 44, TABLE = 37; // both mapped with their backs to the view
const sit = (seat, more = {}) => createRound(october, { ...planDay(october, { name: "test", seat, end: 1, ...more }), naps: [], callers: [] });

test("the seats that can be sat on from either side are the tables and the benches without a back", () => {
  assert.deepEqual(of(park, twoWay), [10, 12, 14, 18, 19, 22, 26, 27, 28, 29, 35, 36, 37, 38, 39, 43, 44, 46, 50, 54]);
  for (const world of Object.values(places)) for (const s of world.seats) assert.equal(twoWay(s), s.kind === "table" || !s.back);
});

test("no bench is begun on facing a wall when it could be sat on the other way", () => {
  for (const [place, world] of Object.entries(places)) for (const [i, s] of world.seats.entries()) {
    const side = openSide(world, s), seen = outlook(world, sideOf(s, side));
    if (!twoWay(s)) { assert.equal(side, 0); continue; }
    assert.ok(seen * 1.25 >= outlook(world, sideOf(s, 1 - side)), `${place} ${i} sees ${seen}`);
  }
  assert.deepEqual([BENCH, TABLE].map((i) => october.sides[i]), [1, 1]);
  for (const [world, id] of [[park, 6610701247], [park, 6610714795], [places.catford, 9576137971]]) {
    const s = world.seats.find((b) => b.id === id);
    assert.ok(outlook(world, s) > outlook(world, sideOf(s, 1)), `${id} has its back to what is behind it`);
  }
});

test("turning round leaves the ends of a bench where they were, and crosses a table", () => {
  for (const [i, over] of [[BENCH, 0], [TABLE, 1.44]]) {
    const s = park.seats[i], round = sideOf(s, 1);
    assert.equal(sideOf(s, 0), s);
    assert.equal((round.f - s.f + 360) % 360, 180);
    assert.ok(Math.abs(Math.hypot(round.x - s.x, round.y - s.y) - over) < 1e-9);
    for (const end of [-1, 1]) { const a = sitterAt(s, end), b = sitterAt(round, -end); assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - over) < 1e-9); }
  }
});

test("both sides of a table stand at one height, on a slope as well", () => {
  for (const world of Object.values(places)) for (const s of world.seats.filter(twoWay)) for (const side of [0, 1]) assert.equal(footing(world, sideOf(s, side)), heightAt(world, s.x, s.y));
  const { x, y } = sideOf(park.seats[TABLE], 1);
  assert.ok(heightAt(park, x, y) - footing(park, park.seats[TABLE]) > 0.3, "the ground under one side of this one is well above the other");
});

test("the light is that of the side sat on", () => {
  let apart = 0;
  for (const i of of(park, twoWay)) for (const side of [0, 1]) for (const e of [0, 1]) for (let t = october.start; t < october.sunset; t += 7) {
    const s = sideOf(park.seats[i], side), p = sitterAt(s, (e * 2 - 1) * (side ? -1 : 1));
    assert.equal(october.at(i, e, t, side), lightAt(park, p.x, p.y, october.day.at(t)), `${i} ${e} ${t} ${side}`);
    if (october.at(i, e, t, 0) !== october.at(i, e, t, 1)) { apart++; assert.equal(park.seats[i].kind, "table"); }
  }
  assert.ok(apart > 10, "the sides of a table differ now and then");
  const s = of(park, (b) => b.kind === "table").flatMap((i) => [...Array(170)].map((_, m) => ({ i, t: october.start + m }))).find(({ i, t }) => october.at(i, 1, t, 0) !== october.at(i, 1, t, 1));
  const round = sit(s.i, { side: 0 });
  round.setClock(s.t);
  const before = round.light();
  assert.ok(round.turn());
  assert.notEqual(round.light(), before, "and going round it changes what the sitter is in");
});

test("a sitter begins on the open side, may turn round, and keeps the bench, the end and the minutes", () => {
  const round = sit(BENCH);
  assert.equal(round.state.side, 1);
  for (let i = 0; i < 8; i++) round.pass(1);
  const { well, settled, end } = round.state;
  assert.ok(round.turn());
  assert.deepEqual([round.state.side, round.state.seat, round.state.end, round.state.well, round.state.settled], [0, BENCH, end, well, settled]);
  assert.equal(sit(8).turn(), false, "a back is in the way");
  round.walkTo(TABLE);
  assert.equal(round.state.side, 1);
  round.walkTo(BENCH, { side: 0 });
  assert.equal(round.state.side, 0, "the side asked for");
  round.walkTo(8, { side: 1 });
  assert.equal(round.state.side, 0, "a bench with a back has one");
});

test("the side is kept, and an afternoon kept before there were sides goes on facing the view", () => {
  const round = sit(BENCH, { side: 0 }), kept = JSON.parse(JSON.stringify(round.keep()));
  const plan = planDay(october, { name: "test", seat: BENCH, end: 1 }), resume = (k) => createRound(october, plan, checkedRound(k)).state;
  assert.equal(resume(kept).side, 0);
  const { side, ...old } = kept;
  assert.equal(resume(old).side, 1);
  for (const odd of [2, "1", null, -1]) assert.equal(resume({ ...kept, side: odd }).side, 1);
});

test("a way to face is told in words", () => {
  assert.deepEqual([0, 359, 45, 180, 292.6, -90].map(compass), ["north", "north", "north-east", "south", "north-west", "west"]);
});
