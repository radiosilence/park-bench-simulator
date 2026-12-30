import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadPark, DATA } from "./load.mjs";
import { createAfternoon, SUN, SHADE } from "../site/src/sim/afternoon.js";
import { createRound, KINDS, THINGS, CHILL } from "../site/src/sim/round.js";
import { bestRoute } from "../site/src/sim/route.js";
import { sunDay } from "../site/src/sim/sun.js";
import { lightAt } from "../site/src/sim/shade.js";

const world = loadPark(), october = createAfternoon(world, { y: 2026, m: 10, d: 1 });

test("the data carries no inscriptions and no names of people", () => {
  const scene = JSON.parse(fs.readFileSync(path.join(DATA, "scene.json"), "utf8"));
  const allowed = new Set(["id", "kind", "x", "y", "f", "material", "back"]);
  for (const seat of scene.seats) for (const key of Object.keys(seat)) assert.ok(allowed.has(key), `seat field ${key}`);
  assert.doesNotMatch(JSON.stringify(scene), /inscription|memory of|memorial/i);
});

test("the sun sets a few minutes before the almanac says, which waits for its rim and allows for the air bending it", () => {
  const near = (date, h, m) => assert.ok(h * 60 + m - sunDay(world, date).sunset >= 2 && h * 60 + m - sunDay(world, date).sunset <= 8, `${JSON.stringify(date)} ${sunDay(world, date).sunset}`);
  near({ y: 2026, m: 6, d: 21 }, 21, 21);
  near({ y: 2026, m: 12, d: 21 }, 15, 53);
  near({ y: 2026, m: 10, d: 1 }, 18, 38);
});

test("shade that covers a point covers everything beneath it", () => {
  for (const seat of world.seats) for (const t of [950, 1000, 1050]) {
    const sun = october.day.at(t), heights = [0.1, 0.6, 1.2, 2].map((z) => lightAt(world, seat.x, seat.y, sun, z) === SHADE);
    // Overhanging solids do not exist in the scan, so a lit point can never lie under a shaded one.
    for (let i = 1; i < heights.length; i++) if (heights[i]) assert.ok(heights[i - 1], `seat ${seat.id} at ${t}`);
  }
});

test("the opening teaches: one end loses the sun before the tea is drunk, the facing bench keeps it", () => {
  const lasts = (seat, end) => { let t = october.start; while (october.at(seat, end, t) === SUN) t++; return t - october.start; };
  assert.ok(lasts(8, 1) < THINGS.tea.minutes);
  assert.ok(lasts(8, 0) > THINGS.tea.minutes);
  assert.ok(lasts(13, 1) - lasts(8, 1) >= 25);
  assert.equal(october.walk(8, 13), 1);
});

test("staying put spoils the tea, and shuffling along saves it", () => {
  const still = createRound(october, { seat: 8, end: 1 });
  still.takeOut("tea");
  still.pass(60);
  assert.equal(still.state.spoiled[0].why, "shade");
  const wise = createRound(october, { seat: 8, end: 1 });
  wise.takeOut("tea");
  wise.pass(14);
  wise.shuffle();
  wise.pass(60);
  assert.deepEqual(wise.state.finished.map((f) => f.kind), ["tea"]);
  assert.equal(wise.state.warm, 20);
});

test("a bench is good for one thing, sleepers do not shuffle, and leaving spoils what is out", () => {
  const round = createRound(october, { seat: 13 });
  assert.ok(round.takeOut("doze"));
  assert.equal(round.takeOut("tea"), false);
  assert.equal(round.shuffle(), false);
  assert.ok(round.walkTo(31));
  assert.deepEqual(round.state.spoiled.map((s) => s.why), ["left"]);
  assert.ok(round.takeOut("orange"));
  assert.equal(round.takeOut("doze"), false);
});

test("time passes the same in one stride or in many", () => {
  const play = (step) => { const r = createRound(october, { seat: 8 }); r.takeOut("tea"); for (let i = 0; i < 60 / step; i++) r.pass(step); return r.state; };
  const coarse = play(60), fine = play(1 / 16);
  assert.ok(Math.abs(coarse.spoiled[0].t - fine.spoiled[0].t) < 1e-6);
  assert.ok(coarse.spoiled[0].t - october.start < 16 + CHILL + 1);
});

test("the best route can be played and earns what it claims", () => {
  const best = bestRoute(october, 8), round = createRound(october, { seat: 8 });
  const total = KINDS.reduce((n, k) => n + THINGS[k].minutes, 0);
  for (const step of best.steps) {
    if (step.seat !== round.state.seat) assert.ok(round.walkTo(step.seat));
    if (round.state.end !== step.end) round.shuffle();
    while (round.state.t < step.start - 1e-6) round.pass(step.start - round.state.t);
    assert.ok(round.takeOut(step.kind));
    const before = round.state.finished.length;
    while (round.state.out) {
      if (round.state.out.kind !== "doze" && october.at(round.state.seat, round.state.end, round.state.t) !== SUN && october.at(round.state.seat, 1 - round.state.end, round.state.t) === SUN) round.shuffle();
      round.pass(1);
    }
    assert.equal(round.state.finished.length, before + 1, `${step.kind} at seat ${step.seat}`);
  }
  assert.equal(round.state.warm, best.warm);
  assert.ok(best.warm < total, "an afternoon should not be long enough for everything");
});

test("the shader marches the way the simulation does", () => {
  const glsl = fs.readFileSync(path.join(import.meta.dirname, "../site/src/draw/shade.js"), "utf8");
  assert.match(glsl, /FIRST/);
  assert.match(glsl, /LEAF_LIMIT/);
  assert.match(glsl, /HEART/);
});
