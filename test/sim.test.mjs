import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadPlace, DATA } from "./load.mjs";
import { createAfternoon, sitterAt, SUN, SHADE } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound, satThrough, satDown } from "../site/src/sim/round.js";
import { planDay, catOn } from "../site/src/sim/plan.js";
import { KINDS, THINGS, ALL, LASTED, FARES, COUNTERS, STAPLES, stockOf, RULES, SETTLE, CHILL, WARMS, HOLD, HELD, WAITS, SIP, heatOf, unitsIn, unitsOf } from "../site/src/sim/things.js";
import { bestRoute } from "../site/src/sim/route.js";
import { tallyWords } from "../site/src/words.js";
import { message } from "../site/src/cards.js";
import { PICKED } from "../site/src/afternoons.js";
import { sunDay } from "../site/src/sim/sun.js";
import { lightAt } from "../site/src/sim/shade.js";

const world = loadPlace("park"), october = createAfternoon(world, { y: 2026, m: 10, d: 1 });
const quiet = { naps: [], callers: [] };
/** A round on a chosen bench, with nobody about unless asked for. */
const sit = (seat, { end = 1, ...more } = {}) => createRound(october, { ...planDay(october, { name: "test", seat, end }), ...quiet, ...more });
/** Lets that many minutes go by, whatever happens in them. */
const wait = (round, minutes) => { for (let left = minutes; left > 1e-9 && round.state.phase === "sitting" && !round.state.caller;) left -= round.pass(left); };
const events = (round, type) => round.state.log.filter((e) => e.type === type);
/** Finds a seat, an end and a minute where a test's condition holds. */
function find(test) {
  for (let t = october.start; t < october.sunset - 60; t += 5) for (let s = 0; s < october.seats; s++) for (const e of [0, 1]) if (test(s, e, t)) return { seat: s, end: e, t };
  assert.fail("no such place this afternoon");
}

test("the data carries no inscriptions and no names of people", () => {
  for (const place of fs.readdirSync(DATA)) {
    const scene = JSON.parse(fs.readFileSync(path.join(DATA, place, "scene.json"), "utf8")), allowed = new Set(["id", "kind", "x", "y", "f", "material", "make", "back", "near"]);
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

test("every minute settled and comfortable counts, with something out or nothing at all", () => {
  const idle = sit(13), busy = sit(13);
  busy.takeOut("chapter");
  for (const r of [idle, busy]) wait(r, SETTLE);
  assert.equal(idle.state.warm, 0, "settling takes a while");
  assert.equal(events(idle, "settled").length, 1);
  for (const r of [idle, busy]) wait(r, 30);
  assert.equal(idle.state.warm, 30);
  assert.equal(busy.state.warm, 30);
});

test("the shade takes a few minutes to be felt, stops the count, and is mended by shuffling back into the sun", () => {
  const edge = find((s, e, t) => october.lasts(s, e, t, { limit: 0.1 }) > 8 && Array.from({ length: 6 }, (_, i) => t + october.lasts(s, e, t, { limit: CHILL }) + i).every((m) => october.at(s, e, m) === SHADE && october.at(s, 1 - e, m) === SUN)), still = sit(edge.seat, edge), wise = sit(edge.seat, edge);
  const until = october.lasts(edge.seat, edge.end, edge.t, { limit: CHILL });
  for (const r of [still, wise]) { r.setClock(edge.t); r.takeOut("radio"); wait(r, until + 1); assert.ok(r.state.cold); }
  const warm = still.state.warm;
  assert.ok(Math.abs(warm - (until + 1 - SETTLE)) <= 1);
  wait(still, 4);
  assert.equal(still.state.warm, warm);
  assert.ok(wise.shuffle());
  wait(wise, 4);
  assert.equal(events(wise, "warm").length, 1);
  assert.equal(wise.state.warm, warm + 3, "it takes a minute of sun");
  assert.ok(wise.state.out.done > until, "and the book went on all the while");
});

test("somebody settled is still settled when they come back, whatever part of a minute they sat down at", () => {
  const round = sit(13);
  round.pass(0.3);
  round.walkTo(31);
  wait(round, SETTLE + 3);
  assert.equal(checkedRound(JSON.parse(JSON.stringify(round.keep()))).settled, SETTLE);
});

test("getting up settles somebody afresh, and shuffling does not", () => {
  const round = sit(13);
  wait(round, 20);
  round.shuffle();
  assert.equal(round.state.settled, SETTLE);
  round.walkTo(31);
  assert.deepEqual([round.state.settled, round.state.chill, round.state.here, round.state.longest], [0, 0, 0, 20 - SETTLE]);
});

test("a coffee is drunk a sip at a time, out or in the bag, and cools by the minute whether or not it is drunk", () => {
  const round = sit(8), { state } = round;
  assert.equal(round.heat(10), null, "there is none yet");
  round.takeOut("chapter");
  round.sip();
  assert.deepEqual([state.out.kind, state.bag.coffee.done, round.heat(10)], ["chapter", SIP, 1]);
  wait(round, 10);
  assert.equal(state.bag.coffee.done, SIP, "nobody drinks it in the bag");
  assert.ok(Math.abs(round.heat(10) - heatOf(10, 10)) < 1e-9 && round.heat(0) < round.heat(10) && round.heat(10) < 0.6);
  round.takeOut("coffee");
  const again = createRound(october, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
  assert.equal(again.heat(10), round.heat(10), "it is no hotter for having been left");
  round.setClock(october.start + 5);
  assert.ok(Math.abs(round.heat(10) - heatOf(10, 10)) < 1e-9, "nor for moving the hands of the clock");
  round.takeOut("chapter");
  for (let i = 1; i < THINGS.coffee.minutes / SIP; i++) round.sip();
  assert.deepEqual([state.bag.coffee, state.finished.at(-1).kind, state.out.kind, round.heat(10)], [undefined, "coffee", "chapter", null]);
  assert.ok(round.takeOut("coffee") && round.heat(10) === 1, "and there is always another");
});

test("anything can be done on any bench, at any time, as often as anybody likes, and is left where it was", () => {
  const dark = find((s, e, t) => t === october.start && october.lasts(s, undefined, t) === 0);
  for (const [seat, end] of [[dark.seat, dark.end], [13, 1]]) {
    const round = sit(seat, { end }), { state } = round;
    for (let i = 0; i < 2; i++) for (const kind of KINDS.filter((k) => k !== "lager" && k !== "doze")) {
      assert.ok(round.takeOut(kind), kind);
      wait(round, 2.5);
      assert.equal(state.out.kind, kind);
      assert.equal(state.out.done, 2.5 * (i + 1), `${kind} goes on from where it was`);
    }
    round.takeOut("orange");
    wait(round, 20);
    assert.deepEqual(state.finished.map((f) => f.kind), ["orange"]);
    assert.ok(round.takeOut("orange"), "and there is always another");
    assert.equal(state.out.done, 0);
    round.walkTo(31);
    assert.equal(state.bag.orange.done, 0);
    assert.ok(round.takeOut("radio"));
    assert.equal(state.out.done, 5, "it comes along to the next bench");
    assert.ok(round.packUp());
    assert.equal(state.bag.radio.done, 5);
    for (let i = 0; i < 5; i++) { assert.ok(round.open()); while (state.can.left) round.swig(); }
    assert.equal(state.cans, 5);
  }
});

test("what a counter has is fetched on foot, goes along to any bench, and there is always more of it", () => {
  assert.deepEqual([...new Set(Object.values(COUNTERS).flat())].sort(), [...FARES, ...STAPLES].sort(), "all of it is to be had somewhere");
  for (let m = 1; m <= 12; m++) assert.equal(stockOf("grocer", m).includes("lolly"), !stockOf("grocer", m).includes("cuppa"), "one or the other by the month");
  const round = sit(13), { state } = round;
  for (const kind of FARES) assert.ok(!round.takeOut(kind) && !round.fetch(kind), `${kind} is in a shop, and this is a bench`);
  round.getUp({ x: 0, y: 0 });
  const { t } = state;
  for (let i = 0; i < 3; i++) for (const kind of FARES) assert.ok(round.fetch(kind), kind);
  assert.ok(!round.fetch("tea"));
  assert.deepEqual([state.got, state.t, state.units ?? 0], [FARES, t, 0], "asking again costs nothing");
  round.walkTo(31);
  for (const kind of FARES) {
    assert.ok(round.takeOut(kind), kind);
    wait(round, 4);
    assert.deepEqual([state.out.kind, state.out.done], [kind, 4]);
  }
  const kept = checkedRound(JSON.parse(JSON.stringify(round.keep())));
  assert.deepEqual([kept.got, kept.out.kind, kept.bag.wings.done], [FARES, FARES.at(-1), 4]);
  assert.deepEqual(checkedRound({ ...JSON.parse(JSON.stringify(round.keep())), got: ["wings", "gold", 4] }).got.sort(), [...FARES].sort(), "what has been begun was fetched");
  assert.deepEqual(checkedRound({ ...round.tomorrow(october.sunrise) }).got, FARES, "through the night as well");
  wait(round, ALL[FARES.at(-1)].minutes);
  assert.ok(state.finished.some((f) => f.kind === FARES.at(-1)) && round.takeOut(FARES.at(-1)), "and there is always another");
});

test("what a pub and a cafe have can be had there, a mouthful at a time, and what is left comes along", () => {
  const round = sit(13), { state } = round;
  assert.equal(round.sup("pint"), null, "not without having asked for one");
  round.getUp({ x: 0, y: 0 });
  const { t } = state, litter = state.litter.length;
  for (const kind of COUNTERS.pub) {
    round.fetch(kind);
    const { goes } = ALL[kind], before = state.units;
    for (let i = 1; i < goes; i++) assert.ok(round.sup(kind).done < ALL[kind].minutes, `${kind} ${i}`);
    const thing = round.sup(kind);
    assert.ok(thing.done >= ALL[kind].minutes - 1e-6, kind);
    assert.ok(Math.abs(state.units - before - unitsOf(kind)) < 1e-6, `${kind} has ${unitsOf(kind)} units`);
    assert.equal(state.finished.at(-1).kind, kind);
  }
  assert.ok(Math.abs(unitsOf("pint") - 2.39) < 0.01 && unitsOf("soda") === 0);
  assert.deepEqual([state.t, state.litter.length], [t, litter], "it takes no time that is not taken, and the glass is not left on a bench");
  round.fetch("pint");
  round.sup("pint");
  round.walkTo(31);
  assert.ok(round.takeOut("pint"));
  assert.equal(state.out.done, ALL.pint.minutes / ALL.pint.goes, "as full as it was");
  const units = state.units;
  wait(round, ALL.pint.minutes);
  assert.ok(Math.abs(state.units - units - (unitsOf("pint") * 7) / 8) < 1e-6);
  assert.ok(state.litter.some((l) => l.k === "beaker"));
});

test("a dozer wakes up cold, may lie down in it again, and does not shuffle", () => {
  const dark = find((s, e, t) => t === october.start && october.lasts(s, undefined, t) === 0), round = sit(dark.seat, dark);
  round.takeOut("doze");
  assert.equal(round.shuffle(), false);
  round.pass(10);
  assert.equal(round.state.out, null);
  const { done } = round.state.bag.doze;
  assert.ok(done > CHILL - 1);
  assert.ok(round.takeOut("doze"));
  wait(round, 10);
  assert.equal(round.state.out.done, done + 10);
});

test("an afternoon broken off goes on as if it had not been", () => {
  const plan = { ...planDay(october, { name: "test", seat: 8, end: 1 }), naps: [], callers: [{ t: october.start + 12, type: "stranger", who: 1, stays: 20 }, { t: october.start + 70, type: "dog", who: 0 }] };
  const early = (r) => { r.takeOut("tea"); wait(r, 10); r.open(); r.swig(); r.plant(world.seats[8].x + 4, world.seats[8].y); wait(r, 3); };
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
  for (const r of [through, again]) { r.shuffle(); for (let i = 0; i < 10; i++) r.pass(5); r.walkTo(31); r.takeOut("radio"); for (let i = 0; i < 30; i++) { r.pass(5); if (r.state.caller) r.answer(true); } r.goHome(); }
  const { log: a, reckoned: x, refused: p, ...one } = through.state, { log: b, reckoned: y, refused: q, ...two } = again.state, sits = (log) => log.filter((e) => e.type === "sit").map((e) => [e.seat, e.end, Math.round(e.t)]);
  assert.deepEqual(sits(b), sits(a));
  assert.equal(two.warm, one.warm);
  assert.deepEqual(two.finished.map((f) => f.kind), one.finished.map((f) => f.kind));
  assert.deepEqual([two.longest, two.cool, two.bag], [one.longest, one.cool, one.bag]);
  assert.equal(two.units, one.units);
  assert.equal(two.fed, one.fed);
  assert.equal(two.strip.length, one.strip.length);
  assert.equal(createRound(october, plan, { ...kept, seats: october.seats + 1 }).resumed, false, "a place that has lost a bench is begun afresh");
  assert.equal(createRound(october, plan, { ...kept, seats: october.seats - 1 }).resumed, true, "and one that has gained a bench is not");
  assert.equal(createRound(october, plan, { ...kept, t: 5 }).resumed, false);
  const old = checkedRound({ ...kept, rules: undefined, bag: { tea: 0 }, used: [8] });
  assert.notEqual(old.rules, RULES);
  assert.equal(createRound(october, plan, old).resumed, false, "and so is one begun under other rules");
  assert.equal(again.keep(), null, "nothing is kept of one that is over");
});

test("the clock's hands go either way, and everything that was under way still is", () => {
  const far = 25, callers = () => [{ type: "stranger", t: october.start + 5, stays: 20, who: 0 }, { type: "dog", t: october.start + far, who: 0 }];
  for (const to of [october.sunrise, 640, 12 * 60, 1000, 1060]) {
    const round = sit(13, { callers: callers() }), { state } = round;
    round.takeOut("chapter");
    wait(round, 10);
    round.answer(true);
    wait(round, 3);
    round.plant(world.seats[13].x + 4, world.seats[13].y);
    const { done } = state.out, { chill, settled } = state, left = state.company.until - state.t, gone = state.gone, strip = state.strip.length;
    assert.ok(round.setClock(to));
    assert.equal(state.t, to);
    assert.ok(state.byHand, "it was set by hand");
    assert.deepEqual([state.out.done, state.chill, state.settled, state.gone, state.strip.length], [done, chill, settled, gone, strip], "no time was spent");
    assert.ok(Math.abs(state.company.until - state.t - left) < 1e-9, "whoever is here stays as long as they would have");
    assert.equal(state.twig, null);
    // Whoever was coming is as far off as they were, and nobody comes all at once.
    state.company = null;
    wait(round, far - gone - 1);
    assert.equal(state.caller, null, `at ${to}`);
    wait(round, 1.5);
    assert.equal(state.caller?.type, "dog", `at ${to}`);
    const again = createRound(october, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
    assert.ok(again.resumed && again.state.byHand && again.state.t === state.t && again.state.gone === state.gone, "and it is all kept");
  }
  const late = sit(13);
  assert.ok(late.setClock(1e6));
  assert.equal(late.state.t, october.dawn - 1);
  assert.equal(late.setClock(NaN), false);
  wait(late, 5);
  assert.equal(late.state.over, "dawn");
  assert.equal(late.setClock(900), false, "nobody brings back an afternoon that is over");
});

test("the light is there from sunrise, and an afternoon may begin at any of it", () => {
  assert.ok(october.sunrise > 6 * 60 + 50 && october.sunrise < 7 * 60 + 15);
  for (const date of [{ y: 2026, m: 6, d: 21 }, { y: 2026, m: 12, d: 21 }, { y: 1987, m: 3, d: 1 }]) for (const start of [0, 10 * 60, 1430]) {
    const a = createAfternoon(world, date, { start }), round = createRound(a, planDay(a, { name: "park", avoid: world.avoid }), null, { byHand: true });
    assert.ok(a.start >= a.sunrise && a.start < a.dawn);
    assert.ok(a.day.at(a.sunrise).altitude > 0 && a.day.at(a.sunrise - 1).altitude <= 0);
    assert.equal(round.state.t, a.start);
    for (const t of [a.sunrise, 720, a.sunset - 1]) assert.equal(a.at(3, 1, t), lightAt(world, ...Object.values(sitterAt(world.seats[3], 1)), a.day.at(t)));
    assert.ok(round.state.byHand);
    round.pass(1);
  }
  assert.equal(createAfternoon(world, october.date, { start: 600 }).at(8, 1, october.start), october.at(8, 1, october.start));
});

test("time passes the same in one stride or in many", () => {
  const play = (step) => { const r = sit(8); r.takeOut("tea"); for (let i = 0; i < 60 / step; i++) wait(r, step); return r; };
  const coarse = play(60), fine = play(1 / 16);
  assert.ok(Math.abs(events(coarse, "cold")[0].t - events(fine, "cold")[0].t) < 1e-6);
  assert.equal(coarse.state.warm, fine.state.warm);
});

test("a cold can keeps the shade off for so long in an afternoon, and one the sun has been at does not", () => {
  const shady = find((s, e, t) => t === october.start && october.lasts(s, e, t, { cold: true, limit: 0.5 }) > 60 && october.at(s, e, t) === SHADE && october.at(s, e, t + 30) === SHADE), sunny = find((s, e, t) => t === october.start && october.lasts(s, e, t) > 30);
  const without = sit(shady.seat, shady), cool = sit(shady.seat, shady);
  for (const r of [without, cool]) wait(r, SETTLE);
  assert.ok(cool.state.cold);
  assert.ok(cool.open());
  assert.equal(cool.open(), false, "one cold can at a time");
  assert.deepEqual([without.mood(), cool.mood()], [{ is: "cold", left: 0 }, { is: "held", left: HOLD }]);
  for (const r of [without, cool]) wait(r, 60);
  assert.equal(without.state.warm, 0);
  assert.equal(cool.state.warm, HOLD);
  assert.equal(cool.state.strip.filter((s) => s === HELD).length, HOLD);
  while (cool.state.can.left) cool.swig();
  assert.ok(cool.open(), "there is always another");
  wait(cool, 20);
  assert.equal(cool.state.warm, HOLD, "for drinking");
  const soup = sit(sunny.seat, sunny);
  soup.open();
  wait(soup, WARMS + 1);
  assert.equal(soup.fresh(), false);
  assert.equal(events(soup, "soup").length, 1);
  assert.ok(soup.open(), "nobody has to finish it first");
  assert.ok(soup.fresh());
});

test("units are counted by the swig, without limit, and in the sun without a minute to the score, and old tallies stay blank", () => {
  assert.equal(unitsIn(500, 5), 2.5);
  const dry = sit(8), wet = sit(8);
  for (let i = 0; i < 25; i++) wet.swig();
  assert.equal(wet.state.units, 6.25);
  assert.equal(wet.state.cans, 3);
  for (const r of [dry, wet]) r.walkTo(13);
  assert.equal(wet.state.can.left, 250, "the can comes along");
  for (let i = 0; i < 40; i++) { dry.pass(1); wet.swig(); wet.pass(1); }
  assert.equal(wet.state.warm, dry.state.warm);
  assert.equal(tallyWords({ units: 2.75, cans: 2, rollups: 1 }), "2.75 units, 2 cans, 1 rollup");
  assert.equal(tallyWords({ units: 1, cans: 1, rollups: 0 }), "1 unit, 1 can");
  assert.equal(tallyWords(undefined), "");
});

test("a rollup keeps strangers away", () => {
  const smoker = sit(13, { callers: [{ type: "stranger", t: october.start + 2, stays: 20, who: 0 }] });
  smoker.takeOut("chapter");
  smoker.state.smoking = true;
  wait(smoker, 10);
  assert.equal(smoker.state.caller, null);
  assert.ok(smoker.state.log.some((e) => e.type === "putoff"));
  const lights = sit(13, { callers: [{ type: "stranger", t: october.start + 2, stays: 20, who: 0 }] });
  lights.takeOut("chapter");
  while (!lights.state.caller) lights.pass(1);
  lights.state.smoking = true;
  lights.pass(1);
  assert.equal(lights.state.caller, null, "one who is already there goes too");
  assert.equal(lights.state.log.at(-1).type, "putoff");
});

test("somebody who is given no answer goes after a while, and the afternoon does not stop for them", () => {
  for (const type of ["stranger", "dog"]) {
    const round = sit(13, { callers: [{ type, t: october.start + 2, stays: 20, who: 0 }] }), { state } = round;
    round.takeOut("chapter");
    while (!state.caller) round.pass(1);
    const { t, well } = state, { done } = state.out;
    while (state.caller) round.pass(1);
    assert.ok(Math.abs(state.t - t - WAITS) <= 0.5 + 1e-9, `${state.t - t}`);
    assert.ok(state.well > well && state.out.done > done, "it all goes on meanwhile");
    assert.deepEqual([state.refused, state.company, state.dog, state.met], [1, null, false, []]);
    assert.equal(state.log.at(-1).caller.type, type);
    assert.ok(round.shuffle(), "and the other end is still free");
  }
});

test("a twig is right only where the light changes in about ten minutes", () => {
  const spot = (want) => {
    for (let r = 2; r < 9; r += 0.25) for (let a = 0; a < 360; a += 10) {
      const x = world.seats[8].x + Math.sin(a) * r, y = world.seats[8].y + Math.cos(a) * r, lit = (m) => lightAt(world, x, y, october.day.at(october.start + m), 0.05) === SUN;
      let m = 0;
      while (m < 13 && lit(m) === lit(0)) m += 0.5;
      if (want(m)) return [x, y];
    }
    assert.fail("no such spot");
  };
  const good = sit(8), bad = sit(8);
  assert.equal(good.plant(...spot((m) => m > 9 && m < 11)), null);
  assert.equal(good.plant(world.seats[8].x + 5, world.seats[8].y), "one");
  assert.equal(bad.plant(world.seats[8].x, world.seats[8].y), "own");
  assert.equal(bad.plant(...spot((m) => m > 0 && m < 6)), null);
  for (const r of [good, bad]) while (r.state.twig) r.pass(1);
  assert.deepEqual([good, bad].map((r) => r.state.reckoned.map((e) => e.right)), [[true], [false]]);
});

test("a stranger who is made room for takes the other end and tells the truth, a dog keeps your feet warm", () => {
  const t = october.start, callers = [{ type: "stranger", t: t + 2, stays: 20, who: 0 }, { type: "dog", t: t + 25, who: 0 }, { type: "dog", t: t + 26, who: 1 }];
  const round = sit(13, { callers });
  round.takeOut("chapter");
  round.pass(SETTLE - 1);
  assert.equal(round.state.caller, null, "nobody asks somebody who has only just sat down");
  wait(round, 5);
  assert.equal(round.state.caller.type, "stranger");
  const { tip } = round.answer(true);
  assert.ok(tip.seat !== 13);
  assert.ok(Math.max(october.at(tip.seat, 0, tip.until - 1), october.at(tip.seat, 1, tip.until - 1)) > SHADE);
  assert.equal(round.shuffle(), false);
  while (round.state.company) round.pass(5);
  assert.ok(round.shuffle());
  while (!round.state.caller) round.pass(5);
  round.answer(true);
  assert.ok(round.state.dog);
  wait(round, 6);
  assert.equal(round.state.caller, null, "one dog is enough, so the second keeps walking");
});

test("the back of a card tells the longest sit, who came and how the light went, and goes on being true after a break", () => {
  const words = ({ state }) => message({ state, afternoon: october, world }).lines.join(" "), { seat, end, t } = find((s, e, t) => october.lasts(s, e, t) > 40);
  const round = sit(seat, { end, naps: [{ seat, end: 1 - end, from: 0, to: 2000 }] });
  assert.match(words(round), /^Sat down\. Got up again\./);
  round.state.t = t;
  wait(round, 30);
  assert.equal(round.state.longestAt, seat);
  assert.match(words(round), /^2\d minutes on the .+, without moving\. Shared it with a cat\. Went home at \d\d:\d\d/);
  round.state.caller = { type: "dog", who: 1 };
  round.answer(true);
  round.state.longest = 61;
  const later = createRound(october, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
  assert.equal(words(later), words(round));
  assert.match(words(later), /^An hour and 1 minute on .+ Shared it with a cat and a small white dog\./);
  later.state.t = october.sunset - 1;
  wait(later, 2);
  assert.match(words(later), /Saw the sun off at \d\d:\d\d\.|last of the sun/);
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

test("the best route can be played and earns what it claims, and beats sitting still", () => {
  for (const from of [8, 26, 40]) {
    const best = bestRoute(october, from), round = sit(from), { state } = round, still = sit(from);
    for (const step of best.steps) {
      if (step.seat !== state.seat) assert.ok(round.walkTo(step.seat));
      assert.equal(state.t, step.start);
      while (state.t < step.end && state.phase === "sitting") {
        if (state.t === step.can) assert.ok(round.open());
        if (october.harm(state.seat, state.end, state.t) > october.harm(state.seat, 1 - state.end, state.t)) round.shuffle();
        wait(round, 1);
      }
    }
    assert.equal(state.warm, best.warm, `from ${from}`);
    wait(still, 200);
    assert.ok(best.warm >= still.state.warm);
  }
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
    assert.ok(bestRoute(a, plan.seat).warm >= 120, id);
    const light = Array.from({ length: a.minutes }, (_, m) => a.at(plan.seat, plan.end, a.start + m) === SUN), returns = light.filter((on, m) => m && on && !light[m - 1]).length;
    if (id === "gaps" || id === "street") assert.ok(returns > 0, `${id}: the sun comes back`);
    if (id === "short") assert.ok(a.sunset < 15 * 60 + 50);
  }
});

test("callers who are all late come one at a time, and not straight after a reload either", () => {
  const callers = [5, 20, 40, 60].map((m, who) => ({ type: "stranger", t: october.start + m, stays: 1, who })), round = sit(13, { callers }), { state } = round, came = [];
  // Nobody comes to somebody asleep, so all of them are late by the time this one wakes.
  round.takeOut("doze");
  wait(round, 70);
  round.takeOut("chapter");
  const kept = () => checkedRound(JSON.parse(JSON.stringify(round.keep())));
  while (came.length < 2) { round.pass(1); if (state.caller) { came.push(state.gone); round.answer(false); } }
  assert.ok(came[1] - came[0] >= 12, String(came));
  const again = createRound(october, { ...round.plan, callers }, kept());
  for (let i = 0; i < 11; i++) again.pass(1);
  assert.equal(again.state.caller, null);
  for (let i = 0; i < 3 && !again.state.caller; i++) again.pass(1);
  assert.equal(again.state.caller?.who, 2);
});

test("back to now, no minute counts for the time between, and none counts twice", () => {
  const round = sit(13), { state } = round;
  round.plan.callers.length = 0;
  while (state.settled < SETTLE) round.pass(0.5);
  wait(round, 10);
  const { t, well, gone } = state;
  assert.ok(round.setClock(t - 6.25, { now: true }));
  assert.ok(state.t === t - 6.25 && !state.byHand && state.gone === gone, "to the very second, and not by hand");
  round.open();
  wait(round, 6);
  assert.equal(state.well, well, "those minutes have been had");
  const again = createRound(october, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
  assert.equal(again.had, t, "which is kept");
  wait(round, 4);
  assert.ok(state.well > well + 3 && state.well < well + 4, `${state.well - well}`);
  const then = state.well;
  round.setClock(state.t + 30, { now: true });
  assert.equal(state.well, then, "nothing counts for a time that was skipped");
  wait(round, 2);
  assert.ok(state.well > then + 1.5, "and it goes on from there");
  round.setClock(state.t + 60);
  wait(round, 3);
  const here = state.t;
  round.setClock(here - 90, { now: true });
  assert.equal(round.had, null, "hours that nobody sat through are still to be had");
  round.setClock(here - 2, { now: true });
  assert.equal(round.had, here, "and three minutes are only three minutes");
});

test("a stretch that is wound back to by hand is not counted again, however often", () => {
  const round = sit(13), { state } = round;
  round.plan.callers.length = 0;
  while (state.settled < SETTLE) round.pass(0.5);
  wait(round, 20);
  const { t, well } = state;
  for (let i = 0; i < 60; i++) {
    assert.ok(round.setClock(t - 10));
    wait(round, t - state.t);
    assert.equal(state.well, well);
  }
  assert.ok(state.byHand);
  assert.ok(checkedRound(JSON.parse(JSON.stringify(round.keep()))).had.some(([a, b]) => a < t - 15 && b >= t), "and the whole of it is kept");
  round.open();
  wait(round, 4);
  assert.ok(state.well > well + 3, "after it, it counts");
});

test("a save from when fewer people came by has everybody who was still to come, and one from now has nobody twice", () => {
  const catford = loadPlace("catford"), winter = createAfternoon(catford, { y: 2026, m: 12, d: 18 }), plan = planDay(winter, { name: "catford" }), due = plan.callers.map((c) => c.t - winter.start);
  const left = (kept) => createRound(winter, plan, checkedRound(JSON.parse(JSON.stringify(kept)))).plan.callers.map((c) => c.t - winter.start), { keep } = createRound(winter, plan), at = (gone, waiting) => ({ ...keep(), t: winter.start + gone, gone, waiting });
  const older = (gone, waiting, called = null) => { const { late, since, had, dealt, ...kept } = at(gone, waiting); return { ...kept, called }; }, evening = (...of) => ({ ...older(...of), late: 0 });
  assert.ok(due.length > 8 && due[0] < 12);
  assert.deepEqual(left(older(3, 4)), due, "nobody had come yet of the four there were");
  assert.deepEqual(left(older(due[1] + 1, 4)), due, "nor while the first of them was slept through");
  assert.deepEqual(left(older(due[3] + 1, 2, 80)), due.slice(2), "and later on as many are gone as had been");
  assert.deepEqual(left(evening(due[1] + 1, 14)), due, "nobody had asked yet of those there were when some first came after dark");
  assert.deepEqual(left(evening(due[2] + 1, 12, 80)), due.slice(3), "and once somebody has, those whose time has come are gone");
  const { dealt, ...asking } = at(due[1] + 1, due.length - 1);
  assert.deepEqual(left({ ...asking, called: null, refused: 1 }), due.slice(1), "whoever was sent away does not come again because the next one was asking when it was kept");
  assert.deepEqual(left({ ...evening(due[1] + 1, due.length - 1), shared: 1 }), due.slice(1));
  assert.deepEqual(left(at(due[1] + 1, due.length - 1)), due.slice(1), "somebody who has been slept through still comes");
  assert.deepEqual(left(at(due[2] + 1, due.length - 3)), due.slice(3));
  assert.deepEqual(left({ ...at(due[1] + 1, 4), dealt: 4 }), due, "however many there are another time");
});

test("minutes sat through on one day are not counted again after a look at another", () => {
  const next = createAfternoon(world, { y: 2026, m: 10, d: 2 }), there = (afternoon, kept) => { const round = createRound(afternoon, { ...planDay(afternoon, { name: "test", seat: 13, end: 1 }), ...quiet }, checkedRound(JSON.parse(JSON.stringify(kept)))); assert.ok(round.resumed); return round; };
  let round = sit(13);
  while (round.state.settled < SETTLE) round.pass(0.5);
  wait(round, 10);
  const { t, well } = round.state;
  assert.equal(well, 10);
  round = there(next, round.moved(next.date, t - 10));
  assert.ok(round.state.byHand && round.state.well === well && !round.had, "the other day has not been sat through");
  wait(round, 4);
  assert.equal(round.state.well, well + 4);
  for (let i = 0; i < 3; i++) {
    round = there(october, round.moved(october.date, t - 10));
    wait(round, 10);
    assert.equal(round.state.well, well + 4, "nor does the first one count again");
    round = there(next, round.moved(next.date, t - 10));
    wait(round, 4);
    assert.equal(round.state.well, well + 4);
  }
  wait(round, 3);
  assert.equal(round.state.well, well + 7, "after it, it does");
  round = there(october, round.moved(october.date, t - 5));
  assert.equal(round.had, t, "and another sky over the same day changes nothing");
});

test("a walk over sunset had not been settled by a version that kept it while it was still being shown, and one after that had", () => {
  const round = sit(13), kept = () => checkedRound(JSON.parse(JSON.stringify(round.keep()))), far = [...Array(october.seats).keys()].find((s) => october.walk(13, s) >= 6), down = () => satDown(kept(), october.sunset);
  wait(round, october.sunset - 2 - round.state.t);
  assert.ok(!down());
  round.walkTo(far);
  assert.ok(round.state.t > october.sunset && satThrough(kept(), october.sunset) && !down());
  round.pass(0.5);
  assert.ok(down());
  wait(round, 10);
  round.walkTo(13);
  assert.ok(down());
});

test("an older save that does not say when it was begun has been sat through since then, unless the clock was moved", () => {
  const { keep } = sit(13), { since, had, ...kept } = keep(), read = (more) => checkedRound(JSON.parse(JSON.stringify({ ...kept, t: october.sunset + 5, ...more })));
  assert.ok(satThrough(read(), october.sunset));
  assert.ok(!satThrough(read({ byHand: true }), october.sunset));
});

test("what took longer in an older version is still out or in the bag, with no more to go than it has now", () => {
  const { keep } = sit(13), thing = (kind, minutes, done, solved = 0) => ({ kind, minutes, done, solved }), read = (more) => checkedRound(JSON.parse(JSON.stringify({ ...keep(), ...more })));
  for (const [kind, most] of Object.entries(LASTED)) for (const done of [0, 3, most - 2]) {
    const kept = read({ out: thing(kind, most, done), bag: { [kind]: thing(kind, most, done) } });
    for (const one of [kept.out, kept.bag[kind]]) assert.deepEqual([one.kind, one.done, one.minutes - one.done], [kind, done, Math.min(most - done, ALL[kind].minutes)]);
    assert.deepEqual(read(kept), kept, "and it is the same the next time");
    assert.equal(read({ out: thing(kind, most + 1, done) }).out, null, "nothing ever took longer than that");
  }
  assert.deepEqual(read({ out: thing("crossword", 31, 10, 1) }).out, thing("crossword", 31, 10, 1), "a clue solved then has still been solved");
  const round = createRound(october, planDay(october, { name: "test", seat: 13, end: 1 }), read({ out: thing("chapter", 50, 12) }));
  round.plan.callers.length = 0;
  wait(round, 19);
  assert.equal(round.state.out?.kind, "chapter");
  wait(round, 1.5);
  assert.ok(round.state.finished.some((f) => f.kind === "chapter"));
  for (const bad of [thing("chapter", 20, 21), thing("chapter", -1, 0), thing("chapter", "20", 0), thing("tea", 21, 0), thing("lager", 5, 0), thing("gold", 5, 0), { kind: "tea" }, 7]) assert.equal(read({ out: bad }).out, null, JSON.stringify(bad));
});

test("what lay about when a round was kept is lying there still, as it was", () => {
  const { keep } = sit(13), lies = (l) => checkedRound({ ...keep(), litter: [{ x: 1, y: 2, up: 0, turn: 0.5, on: null, ...l }] }).litter;
  assert.deepEqual(lies({ k: "paper" }), lies({ k: "wrapper" }), "newspaper thrown in an older version is a ball of paper");
  assert.deepEqual(lies({ k: "can", roll: 2, lodged: -1.2 }), [{ k: "can", x: 1, y: 2, up: 0, turn: 0.5, roll: 2, lodged: -1.2, on: null }], "with whatever the wind has blown it up against");
  for (const bad of [{ k: "gold" }, { k: "toString" }, { k: "can", x: "1" }, { k: "can", up: 9 }]) assert.deepEqual(lies(bad), []);
  assert.deepEqual(checkedRound({ ...keep(), litter: [null, 3, "can"] }).litter, []);
});

test("whoever is due leaves a minute after settling, and after waking up", () => {
  const round = sit(13, { callers: [{ type: "stranger", t: october.start + 2, stays: 20, who: 0 }, { type: "stranger", t: october.start + 50, stays: 20, who: 1 }] }), { state } = round;
  const comes = (from) => { while (!state.caller && state.phase === "sitting") round.pass(0.5); return state.t - from; };
  while (state.settled < SETTLE) round.pass(0.5);
  assert.ok(comes(state.t) >= 1, "after settling");
  round.answer(false);
  round.takeOut("doze");
  wait(round, 60);
  assert.equal(state.caller, null, "nobody wakes a sleeper");
  round.packUp();
  assert.ok(comes(state.t) >= 1, "after waking up");
});
