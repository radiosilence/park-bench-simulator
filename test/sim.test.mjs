import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadPlace, DATA } from "./load.mjs";
import { createAfternoon, sitterAt, SUN, SHADE } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound } from "../site/src/sim/round.js";
import { planDay, catOn } from "../site/src/sim/plan.js";
import { KINDS, THINGS, CHILL, unitsIn } from "../site/src/sim/things.js";
import { bestRoute } from "../site/src/sim/route.js";
import { tallyWords } from "../site/src/words.js";
import { PICKED } from "../site/src/afternoons.js";
import { sunDay } from "../site/src/sim/sun.js";
import { lightAt } from "../site/src/sim/shade.js";

const world = loadPlace("park"), october = createAfternoon(world, { y: 2026, m: 10, d: 1 });
const quiet = { naps: [], callers: [] };
/** A round with chosen things in the bag, and nobody about unless asked for. */
const sit = (seat, bag, { end = 1, ...more } = {}) => createRound(october, { ...planDay(october, { name: "test", seat, end, bag }), ...quiet, ...more });
/** Finds a seat, an end and a minute where a test's condition holds. */
function find(test) {
  for (let t = october.start; t < october.sunset - 60; t += 5) for (let s = 0; s < october.seats; s++) for (const e of [0, 1]) if (test(s, e, t)) return { seat: s, end: e, t };
  assert.fail("no such place this afternoon");
}

test("the data carries no inscriptions and no names of people", () => {
  for (const place of fs.readdirSync(DATA)) {
    const scene = JSON.parse(fs.readFileSync(path.join(DATA, place, "scene.json"), "utf8")), allowed = new Set(["id", "kind", "x", "y", "f", "material", "back", "near"]);
    for (const seat of scene.seats) for (const key of Object.keys(seat)) assert.ok(allowed.has(key), `${place} seat field ${key}`);
    assert.doesNotMatch(JSON.stringify(scene), /inscription|memory of|memorial/i);
  }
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
  const still = sit(8, ["tea"]);
  still.takeOut("tea");
  still.pass(60);
  assert.equal(still.state.spoiled[0].kind, "tea");
  assert.equal(still.state.warm, 0);
  const wise = sit(8, ["tea"]);
  wise.takeOut("tea");
  wise.pass(14);
  wise.shuffle();
  wise.pass(60);
  assert.deepEqual(wise.state.finished.map((f) => f.kind), ["tea"]);
  assert.equal(wise.state.warm, 20);
});

test("a bench is good for one thing, sleepers do not shuffle, and packing up keeps half", () => {
  const round = sit(13, ["doze", "knitting", "orange"]);
  assert.ok(round.takeOut("doze"));
  assert.equal(round.takeOut("knitting"), false);
  assert.equal(round.shuffle(), false);
  round.pass(10);
  assert.ok(round.packUp());
  assert.equal(round.state.warm, 5);
  assert.equal(round.takeOut("knitting"), false);
  assert.ok(round.walkTo(31));
  assert.ok(round.takeOut("orange"));
});

test("food and drink come out as often as anybody likes, and only the first on a fresh bench earns its minutes", () => {
  const round = sit(13, ["tea", "chapter"]);
  for (let i = 0; i < 3; i++) { assert.ok(round.takeOut("tea")); while (round.state.out) round.pass(5); }
  assert.equal(round.state.warm, THINGS.tea.minutes);
  assert.deepEqual(round.state.finished.map((f) => f.kind), ["tea"]);
  assert.equal(round.takeOut("chapter"), false);
});

test("an afternoon broken off goes on as if it had not been", () => {
  const plan = { ...planDay(october, { name: "test", seat: 8, end: 1, bag: ["tea", "lager", "crossword", "chapter", "doze"] }), naps: [], callers: [{ t: october.start + 12, type: "stranger", who: 1, stays: 20 }, { t: october.start + 70, type: "dog", who: 0 }] };
  const early = (r) => { r.takeOut("tea"); r.pass(10); r.open(); r.swig(); r.plant(world.seats[8].x + 4, world.seats[8].y); r.pass(3); };
  const through = createRound(october, plan), first = createRound(october, plan);
  early(through); early(first);
  assert.ok(first.state.caller, "somebody is asking when it is broken off");
  const kept = JSON.parse(JSON.stringify(first.keep()));
  assert.deepEqual(JSON.parse(JSON.stringify(checkedRound(kept))), kept, "what is kept passes its own check");
  const again = createRound(october, plan, checkedRound(kept));
  assert.ok(again.resumed);
  again.pass(0.5);
  assert.equal(again.state.caller?.who, 1, "and asks again");
  // The half minute it took to ask again is taken out of the comparison by letting it go by for the other as well.
  through.answer(false); again.answer(false); through.pass(0.5);
  for (const r of [through, again]) { r.shuffle(); for (let i = 0; i < 10; i++) r.pass(5); r.walkTo(31); r.takeOut("chapter"); for (let i = 0; i < 30; i++) { r.pass(5); if (r.state.caller) r.answer(true); } r.goHome(); }
  const { log: a, reckoned: x, refused: p, ...one } = through.state, { log: b, reckoned: y, refused: q, ...two } = again.state, sits = (log) => log.filter((e) => e.type === "sit").map((e) => [e.seat, e.end, Math.round(e.t)]);
  assert.deepEqual(sits(b), sits(a));
  assert.equal(two.warm, one.warm);
  assert.deepEqual([two.finished, two.packed, two.spoiled].map((l) => l.map((f) => f.kind)), [one.finished, one.packed, one.spoiled].map((l) => l.map((f) => f.kind)));
  assert.equal(two.units, one.units);
  assert.equal(two.fed, one.fed);
  assert.equal(two.strip.length, one.strip.length);
  assert.equal(createRound(october, plan, { ...kept, seats: 5 }).resumed, false, "a place with other benches is begun afresh");
  assert.equal(createRound(october, plan, { ...kept, t: 5 }).resumed, false);
  assert.equal(again.keep(), null, "nothing is kept of one that is over");
});

test("the clock's hands go either way, and everything that was under way still is", () => {
  const far = 25, callers = () => [{ type: "stranger", t: october.start + 5, stays: 20, who: 0 }, { type: "dog", t: october.start + far, who: 0 }];
  for (const to of [october.sunrise, 640, 12 * 60, 1000, 1060]) {
    const round = sit(13, ["chapter", "lager"], { callers: callers() }), { state } = round;
    round.takeOut("chapter");
    round.pass(10);
    round.answer(true);
    round.pass(3);
    round.plant(world.seats[13].x + 4, world.seats[13].y);
    const { done, chill } = state.out, { left } = { left: state.company.until - state.t }, gone = state.gone, strip = state.strip.length;
    assert.ok(round.setClock(to));
    assert.equal(state.t, to);
    assert.ok(state.byHand, "it was set by hand");
    assert.deepEqual([state.out.done, state.out.chill, state.gone, state.strip.length], [done, chill, gone, strip], "no time was spent");
    assert.ok(Math.abs(state.company.until - state.t - left) < 1e-9, "whoever is here stays as long as they would have");
    assert.equal(state.twig, null);
    assert.equal(round.warm("lager"), false, "the can is no warmer");
    // Whoever was coming is as far off as they were, and nobody comes all at once.
    state.company = null;
    Object.assign(state.out, { chill: -1e3 });
    round.pass(far - gone - 1);
    assert.equal(state.caller, null, `at ${to}`);
    round.pass(1.5);
    assert.equal(state.caller?.type, "dog", `at ${to}`);
    const again = createRound(october, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
    assert.ok(again.resumed && again.state.byHand && again.state.t === state.t && again.state.gone === state.gone, "and it is all kept");
  }
  const late = sit(13, ["tea"]);
  assert.ok(late.setClock(1e6));
  assert.equal(late.state.t, october.sunset - 1);
  assert.equal(late.setClock(NaN), false);
  late.pass(5);
  assert.equal(late.state.over, "sunset");
  assert.equal(late.setClock(900), false, "nobody brings back an afternoon that is over");
});

test("the light is there from sunrise, and an afternoon may begin at any of it", () => {
  assert.ok(october.sunrise > 6 * 60 + 50 && october.sunrise < 7 * 60 + 15);
  for (const date of [{ y: 2026, m: 6, d: 21 }, { y: 2026, m: 12, d: 21 }, { y: 1987, m: 3, d: 1 }]) for (const start of [0, 10 * 60, 1430]) {
    const a = createAfternoon(world, date, { start }), round = createRound(a, planDay(a, { name: "park", avoid: world.avoid }), null, { byHand: true });
    assert.ok(a.start >= a.sunrise && a.start < a.sunset);
    assert.ok(a.day.at(a.sunrise).altitude > 0 && a.day.at(a.sunrise - 1).altitude <= 0);
    assert.equal(round.state.t, a.start);
    for (const t of [a.sunrise, 720, a.sunset - 1]) assert.equal(a.at(3, 1, t), lightAt(world, ...Object.values(sitterAt(world.seats[3], 1)), a.day.at(t)));
    assert.ok(round.state.byHand);
    round.pass(1);
  }
  assert.equal(createAfternoon(world, october.date, { start: 600 }).at(8, 1, october.start), october.at(8, 1, october.start));
});

test("what putting a thing away would keep is what it keeps", () => {
  const round = sit(13, ["chapter"]);
  assert.equal(round.keeps(), 0);
  round.takeOut("chapter");
  round.pass(13);
  const would = round.keeps();
  assert.equal(would, 6);
  round.packUp();
  assert.equal(round.state.warm, would);
});

test("time passes the same in one stride or in many", () => {
  const play = (step) => { const r = sit(8, ["tea"]); r.takeOut("tea"); for (let i = 0; i < 60 / step; i++) r.pass(step); return r.state; };
  const coarse = play(60), fine = play(1 / 16);
  assert.ok(Math.abs(coarse.spoiled[0].t - fine.spoiled[0].t) < 1e-6);
  assert.ok(coarse.spoiled[0].t - october.start < 16 + CHILL + 1);
});

test("the lager is the other way round: sun ruins it, shade keeps it, and so does nothing for long in the bag", () => {
  const shady = find((s, e, t) => t === october.start && october.lasts(s, e, t, { cold: true, limit: 0.5 }) > 30), sunny = find((s, e, t) => t === october.start && october.lasts(s, e, t) > 30);
  const cool = sit(shady.seat, ["lager"], shady), warm = sit(sunny.seat, ["lager"], sunny);
  for (const r of [cool, warm]) { assert.ok(r.takeOut("lager")); r.pass(60); }
  assert.deepEqual(cool.state.finished.map((f) => f.kind), ["lager"]);
  assert.deepEqual(warm.state.spoiled.map((f) => f.kind), ["lager"]);
  const late = sit(shady.seat, ["lager"], shady);
  late.pass(60);
  late.pass(THINGS.lager.keeps);
  assert.ok(late.takeOut("lager"), "it still opens");
  assert.equal(late.state.out, null, "and earns nothing");
  assert.equal(late.state.can.heat, CHILL);
});

test("units are counted by the swig, without limit and without a minute to the score, and old tallies stay blank", () => {
  assert.equal(unitsIn(500, 5), 2.5);
  const dry = sit(8, ["chapter", "tea"]), wet = sit(8, ["chapter", "tea"]);
  for (const r of [dry, wet]) r.takeOut("chapter");
  for (let i = 0; i < 25; i++) wet.swig();
  assert.equal(wet.state.units, 6.25);
  assert.equal(wet.state.cans, 3);
  for (const r of [dry, wet]) { r.walkTo(13); r.takeOut("tea"); }
  assert.equal(wet.state.can.left, 250, "the can comes along");
  for (let i = 0; i < 40; i++) { dry.pass(1); wet.swig(); wet.pass(1); }
  assert.equal(wet.state.warm, dry.state.warm);
  assert.equal(tallyWords({ units: 2.75, cans: 2, rollups: 1 }), "2.75 units, 2 cans, 1 rollup");
  assert.equal(tallyWords({ units: 1, cans: 1, rollups: 0 }), "1 unit, 1 can");
  assert.equal(tallyWords(undefined), "");
});

test("a rollup keeps strangers away", () => {
  const smoker = sit(13, ["chapter"], { callers: [{ type: "stranger", t: october.start + 2, stays: 20, who: 0 }] });
  smoker.takeOut("chapter");
  smoker.state.smoking = true;
  smoker.pass(10);
  assert.equal(smoker.state.caller, null);
  assert.ok(smoker.state.log.some((e) => e.type === "putoff"));
});

test("a twig earns a look ahead only where the light changes in about ten minutes", () => {
  const spot = (want) => {
    for (let r = 2; r < 9; r += 0.25) for (let a = 0; a < 360; a += 10) {
      const x = world.seats[8].x + Math.sin(a) * r, y = world.seats[8].y + Math.cos(a) * r, lit = (m) => lightAt(world, x, y, october.day.at(october.start + m), 0.05) === SUN;
      let m = 0;
      while (m < 13 && lit(m) === lit(0)) m += 0.5;
      if (want(m)) return [x, y];
    }
    assert.fail("no such spot");
  };
  const good = sit(8, []), bad = sit(8, []);
  assert.equal(good.plant(...spot((m) => m > 9 && m < 11)), null);
  assert.equal(good.plant(world.seats[8].x + 5, world.seats[8].y), "one");
  assert.equal(bad.plant(world.seats[8].x, world.seats[8].y), "own");
  assert.equal(bad.plant(...spot((m) => m > 0 && m < 6)), null);
  for (const r of [good, bad]) while (r.state.twig) r.pass(1);
  assert.equal(good.state.ahead, 1);
  assert.equal(bad.state.ahead, 0);
  assert.ok(good.lookAhead());
  assert.equal(good.lookAhead(), false);
});

test("the clock waits for an answer, a stranger takes the other end and tells the truth, a dog takes the sandwich", () => {
  const t = october.start, callers = [{ type: "stranger", t: t + 2, stays: 20, who: 0 }, { type: "dog", t: t + 25, who: 0 }, { type: "dog", t: t + 26, who: 1 }];
  const round = sit(13, ["doze", "chapter"], { callers });
  round.takeOut("chapter");
  round.pass(10);
  assert.equal(round.state.caller.type, "stranger");
  assert.equal(round.pass(5), 0);
  const { tip } = round.answer(true);
  assert.ok(tip.seat !== 13);
  assert.ok(Math.max(october.at(tip.seat, 0, tip.until - 1), october.at(tip.seat, 1, tip.until - 1)) > SHADE);
  assert.equal(round.shuffle(), false);
  while (round.state.company) round.pass(5);
  assert.ok(round.shuffle());
  while (!round.state.caller) round.pass(5);
  round.answer(true);
  assert.equal(round.limit(), CHILL * 2);
  for (let i = 0; i < 6; i++) round.pass(1);
  assert.equal(round.state.caller, null, "the sandwich has gone, so the second dog keeps walking");
});

test("a cat is never wrong", () => {
  const plan = planDay(october, { name: "park" });
  for (const nap of plan.naps.flat()) {
    if (nap.last) assert.equal(nap.seat, october.last.seat);
    else assert.ok(Math.min(october.lasts(nap.seat, 0, nap.from), october.lasts(nap.seat, 1, nap.from)) >= 60);
    assert.equal(catOn(plan, nap.seat, nap.from)?.seat, nap.seat);
  }
});

test("one day is the same afternoon for everybody, and the next day is another", () => {
  const other = createAfternoon(world, { y: 2026, m: 10, d: 2 });
  assert.deepEqual(planDay(october, { name: "park" }), planDay(october, { name: "park" }));
  assert.notDeepEqual(planDay(october, { name: "park" }).callers, planDay(other, { name: "park" }).callers);
  for (const day of [october, other]) assert.ok(!world.avoid.includes(planDay(day, { name: "park", avoid: world.avoid }).seat));
});

test("the best route can be played and earns what it claims", () => {
  const bag = ["tea", "lager", "crossword", "chapter", "doze"], best = bestRoute(october, 8, { bag }), round = sit(8, bag);
  const total = bag.reduce((n, k) => n + THINGS[k].minutes, 0);
  for (const step of best.steps) {
    if (step.seat !== round.state.seat) assert.ok(round.walkTo(step.seat));
    if (step.end !== undefined && round.state.end !== step.end) round.shuffle();
    while (round.state.t < step.start - 1e-6) round.pass(step.start - round.state.t);
    assert.ok(round.takeOut(step.kind), step.kind);
    const before = round.state.finished.length, harm = THINGS[step.kind].cold ? october.warming : october.chill;
    while (round.state.out) {
      const { seat, end, t } = round.state;
      if (step.kind !== "doze" && harm(october.at(seat, end, t)) > harm(october.at(seat, 1 - end, t))) round.shuffle();
      round.pass(1);
    }
    assert.equal(round.state.finished.length, before + 1, `${step.kind} at seat ${step.seat}`);
  }
  assert.equal(round.state.warm, best.warm);
  assert.ok(best.warm <= total);
});

test("the shader marches the way the simulation does", () => {
  const glsl = fs.readFileSync(path.join(import.meta.dirname, "../site/src/draw/shade.js"), "utf8");
  assert.match(glsl, /FIRST/);
  assert.match(glsl, /LEAF_LIMIT/);
  assert.match(glsl, /HEART/);
});

test("every hand-picked afternoon starts in the sun, is worth two hours, and does what its words say", () => {
  for (const { id, place, date, options } of PICKED) {
    const a = createAfternoon(loadPlace(place), date), plan = planDay(a, { name: place, avoid: a.world.avoid, ...options });
    assert.equal(a.at(plan.seat, plan.end, a.start), SUN, id);
    assert.ok(bestRoute(a, plan.seat, { bag: plan.bag }).warm >= 120, id);
    const light = Array.from({ length: a.minutes }, (_, m) => a.at(plan.seat, plan.end, a.start + m) === SUN), returns = light.filter((on, m) => m && on && !light[m - 1]).length;
    if (id === "gaps" || id === "street") assert.ok(returns > 0, `${id}: the sun comes back`);
    if (id === "short") assert.ok(a.sunset < 15 * 60 + 50);
  }
});

test("callers who are all late come one at a time, and not straight after a reload either", () => {
  const callers = [5, 20, 40, 60].map((m, who) => ({ type: "stranger", t: october.start + m, stays: 1, who })), round = sit(13, ["doze", "chapter"], { callers }), { state } = round, came = [];
  for (let i = 0; i < 90; i++) round.pass(1);
  round.takeOut("chapter");
  state.out.chill = -1e6;
  const kept = () => checkedRound(JSON.parse(JSON.stringify(round.keep())));
  while (came.length < 2) { round.pass(1); if (state.caller) { came.push(state.gone); round.answer(false); } }
  assert.ok(came[1] - came[0] >= 12, String(came));
  const again = createRound(october, { ...round.plan, callers }, kept());
  again.state.out.chill = -1e6;
  for (let i = 0; i < 11; i++) again.pass(1);
  assert.equal(again.state.caller, null);
  for (let i = 0; i < 3 && !again.state.caller; i++) again.pass(1);
  assert.equal(again.state.caller?.who, 2);
});
