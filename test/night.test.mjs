import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { isLit } from "../site/src/sim/hours.js";
import { sunDay, dayAfter, dayStart, clocksOf } from "../site/src/sim/sun.js";
import { nip, CHILL, DARK, LAMP } from "../site/src/sim/things.js";
import { about, regularOf } from "../site/src/sim/regulars.js";
import { clockWords } from "../site/src/words.js";
import { message } from "../site/src/cards.js";
import { present, saysOf } from "../site/src/afternoons.js";
import { createSky, HOUR } from "../site/src/sim/weather.js";
import { createTimetable, pack } from "../site/src/sim/buses.js";

const park = loadPlace("park"), catford = loadPlace("catford"), date = { y: 2026, m: 10, d: 1 };
/** An afternoon at one temperature, from so many minutes before sunset, and a sitting with nobody about. */
const evening = (world, temp, { before = 10, seat = 3, more = {} } = {}) => {
  const sky = { sky: { at: () => ({ temp, rain: 0, snow: 0, wet: 0, lying: 0, pools: 0, mist: 0, humid: 60, wind: 2, cover: 0, sun: 1, drips: 0, east: 0, north: 1 }), through: () => 1, date } };
  const { sunset } = sunDay(world, date), afternoon = createAfternoon(world, date, { start: sunset - before, sky });
  return createRound(afternoon, { naps: [], callers: [], sitters: [], seat, end: 1, side: afternoon.sides[seat], seed: 1, ...more });
};
const wait = (round, minutes) => { for (let left = minutes; left > 1e-9 && round.state.phase === "sitting";) left -= round.pass(left); };
const events = (round, type) => round.state.log.filter((e) => e.type === type);

test("the night runs to the next sunrise, and the clock goes round at midnight and is put back with the others", () => {
  for (const day of [date, { y: 2026, m: 6, d: 21 }, { y: 2026, m: 12, d: 31 }, { y: 2026, m: 10, d: 24 }, { y: 2027, m: 3, d: 27 }]) {
    const now = sunDay(park, day), next = sunDay(park, dayAfter(day));
    assert.deepEqual(now.next, dayAfter(day));
    assert.ok(Math.abs(now.wall(now.dawn) - next.sunrise) <= 1, `${JSON.stringify(day)} ${now.wall(now.dawn)} ${next.sunrise}`);
    assert.equal(now.wall(now.sunset), now.sunset);
  }
  assert.equal(sunDay(park, { y: 2026, m: 10, d: 24 }).dawn, 1907);
  assert.equal(clockWords(1505), "01:05");
  assert.ok(about(date, 1440 + 5.5 * 60).every((id) => about(dayAfter(date), 5.5 * 60).includes(id)));
});

test("the sun goes down on somebody and leaves them sitting there, with the afternoon counted up and another count begun", () => {
  const round = evening(park, 20), { state, afternoon } = round;
  wait(round, 10);
  assert.equal(events(round, "sunset").length, 1);
  const { warm } = state;
  assert.equal(state.after, 0);
  wait(round, 60);
  assert.deepEqual([state.phase, state.warm, state.after >= 58, state.cold], ["sitting", warm, true, false], "nothing after sunset is added to the afternoon");
  assert.equal(events(round, "sunset").length, 1);
  assert.equal(round.feel(), "dark");
  wait(round, 1440 - state.t + 30);
  assert.ok(state.t >= 1470 && state.phase === "sitting", "midnight is a time like any other");
  const again = createRound(afternoon, round.plan, checkedRound(JSON.parse(JSON.stringify(round.keep()))));
  assert.ok(again.resumed);
  assert.deepEqual([again.state.t, again.state.after, again.state.strip.length], [state.t, state.after, state.strip.length]);
  wait(round, 1e4);
  assert.deepEqual([state.over, state.t], ["dawn", afternoon.dawn]);
});

test("the clock is set to any minute of the night by hand, without the sun going down on the way", () => {
  const round = evening(park, 20), { state, afternoon } = round;
  assert.ok(round.setClock(1500));
  assert.deepEqual([state.t, state.byHand, events(round, "sunset").length], [1500, true, 0]);
  assert.ok(round.setClock(1e6));
  assert.equal(state.t, afternoon.dawn - 1);
  assert.ok(round.setClock(600));
  assert.equal(state.t, 600);
});

test("one that is begun after sunset has no afternoon in it", () => {
  const { sunset } = sunDay(park, date), late = createAfternoon(park, date, { start: 1500 }), round = createRound(late, planDay(late));
  assert.ok(sunset < 1500);
  assert.deepEqual([late.start, late.minutes, round.state.t], [1500, 0, 1500]);
  wait(round, 30);
  assert.equal(round.state.warm, 0);
  assert.ok(round.state.strip.every((s) => s === DARK), "and a park has no lamps");
});

test("the cold follows the temperature: never on a warm night, after forty minutes at ten degrees and ten at freezing", () => {
  assert.equal(nip(14), 0);
  for (const [temp, minutes] of [[10, 40], [0, 10]]) {
    assert.ok(Math.abs(CHILL / nip(temp) - minutes) < 1e-9);
    const round = evening(park, temp, { before: 0.5 }), { state } = round;
    wait(round, 0.5);
    state.chill = 0;
    wait(round, minutes - 1);
    assert.ok(!state.cold, `${temp} degrees, before`);
    wait(round, 2);
    assert.ok(state.cold && events(round, "cold")[0].night, `${temp} degrees, after`);
    const { after } = state;
    wait(round, 20);
    assert.equal(state.after, after, "and nobody who is cold counts anything");
  }
});

test("tea, company, a dog, music and a can each keep the cold of the night off", () => {
  const cold = () => { const round = evening(park, 0, { before: 0.5 }); wait(round, 14); assert.ok(round.state.cold); return round; };
  for (const [name, does] of [["cup", (r) => r.takeOut("tea")], ["company", (r) => { r.state.company = { who: 1, until: 1e9, told: 4, next: 1e9 }; }], ["dog", (r) => { r.state.dog = true; }], ["music", (r) => { r.music = true; }]]) {
    const round = cold();
    does(round);
    assert.equal(round.warmth(), name);
    wait(round, 3);
    assert.ok(!round.state.cold, name);
  }
  const round = cold(), { state } = round;
  round.open();
  wait(round, 1);
  assert.ok(!state.cold);
  wait(round, 30);
  assert.ok(state.cold && events(round, "spent").length === 1, "the first can, for as long as it does any good");
});

test("a lit shop front close by is as good as the sun until it shuts", () => {
  const { sunset } = sunDay(catford, date), afternoon = createAfternoon(catford, date);
  const found = catford.seats.map((_, seat) => ({ seat, front: afternoon.front(seat, 1, sunset + 30) })).find(({ front }) => front && !front.shop.hours?.always);
  assert.ok(found, "some bench has one");
  const { shuts } = found.front.shop.hours, last = Math.max(...Array.from({ length: 1400 }, (_, i) => (afternoon.front(found.seat, 1, sunset + i) ? sunset + i : 0)));
  assert.ok(isLit(found.front.shop, shuts - 1) && !isLit(found.front.shop, shuts));
  const round = evening(catford, 0, { seat: found.seat, before: 0.5 }), { state } = round;
  wait(round, 20);
  assert.ok(round.warmth() === "window" && !state.cold);
  if (last < afternoon.dawn - 60) { round.setClock(last + 1); wait(round, 15); assert.ok(state.cold, "and then it is a bench in the dark"); }
  assert.ok(state.strip.some((s) => s === LAMP));
});

test("a walk that it gets light on is partly yesterday's and partly today's, and nobody has settled at the end of it", () => {
  const round = evening(park, 20), { state, afternoon } = round, far = afternoon.seats && [...Array(afternoon.seats).keys()].find((s) => afternoon.walk(state.seat, s) === 10);
  round.setClock(afternoon.dawn - 1);
  const { gone } = state, walked = state.strip.length;
  assert.ok(round.walkTo(far));
  assert.deepEqual([state.over, state.t, state.gone - gone, state.strip.length - walked], ["dawn", afternoon.dawn, 1, 1]);
  const next = createAfternoon(park, dayAfter(date), { start: 0 }), again = createRound(next, planDay(next), checkedRound(JSON.parse(JSON.stringify(round.tomorrow(next.sunrise)))));
  assert.deepEqual([again.state.t, again.state.gone, again.state.settled, again.state.seat], [next.sunrise + 9, 9, 0, far]);
  assert.deepEqual(again.state.strip, Array(9).fill("walk"));
  again.plan.callers.length = 0;
  wait(again, 4);
  assert.ok(!again.state.log.some((e) => e.type === "settled"));
  wait(again, 2);
  assert.ok(again.state.log.some((e) => e.type === "settled"), "it is a new bench like any other");
});

test("at dawn it is another day on the same bench, with whatever was there still on it", () => {
  const round = evening(park, 20), { state, afternoon } = round;
  state.litter.push({ k: "can", x: 1, y: 2, up: 0, turn: 0, on: null });
  wait(round, afternoon.dawn - state.t - 20);
  round.open();
  round.takeOut("knitting");
  wait(round, 40);
  assert.equal(state.over, "dawn");
  assert.equal(state.out?.kind, "knitting", "nobody is told to put anything away");
  const next = createAfternoon(park, dayAfter(date), { start: 0 }), kept = checkedRound(JSON.parse(JSON.stringify(round.tomorrow(next.sunrise)))), again = createRound(next, planDay(next), kept);
  assert.ok(again.resumed && again.state.byHand);
  assert.deepEqual([again.state.t, again.state.seat, again.state.out, again.state.can, again.state.litter], [next.sunrise, state.seat, state.out, state.can, state.litter]);
  assert.deepEqual([again.state.warm, again.state.after, again.state.strip.length, again.state.units, again.state.cool], [0, 0, 0, 0, 25]);
});

test("tonight belongs to the day it began on, and is gone into at the time that it is", () => {
  const day = { y: 2026, m: 10, d: 2 };
  assert.deepEqual(present("park", { ...day, minutes: 900 }), { date: day, t: 900, night: false });
  assert.deepEqual(present("park", { ...day, minutes: 1300, seconds: 30 }), { date: day, t: 1300.5, night: true });
  assert.deepEqual(present("park", { ...day, minutes: 65 }), { date, t: 1505, night: true });
  assert.deepEqual(present("park", { y: 2026, m: 10, d: 25, minutes: 300 }), { date: { y: 2026, m: 10, d: 24 }, t: 1440 + 360, night: true });
});

test("a night is over in each place at the minute that its own sun comes up", () => {
  for (const world of [park, catford]) for (let i = 0, day = { y: 2026, m: 1, d: 1 }; i < 365; i++, day = dayAfter(day)) {
    const { sunrise } = sunDay(world, day), yesterday = sunDay(world, dayAfter(day, -1)), at = (t) => present(world.place, { ...day, minutes: Math.floor(t), seconds: 15, at: dayStart(day) + t * 60000 + 15000 });
    assert.deepEqual(at(sunrise), { date: day, t: sunrise + 0.25, night: false }, `${world.place} ${day.m}-${day.d}`);
    const before = at(sunrise - 1);
    assert.deepEqual(before.date, yesterday.date);
    assert.ok(before.t < yesterday.dawn && before.t > yesterday.dawn - 1, `${world.place} ${day.m}-${day.d}: ${before.t}, ${yesterday.dawn}`);
  }
});

test("the back of a card tells the afternoon and what came after it", () => {
  const words = ({ state, afternoon }) => message({ state, afternoon, world: park }).lines.join(" ");
  const round = evening(park, 20), { state } = round;
  wait(round, 74);
  state.well = 141;
  assert.match(words(round), /141 minutes before the sun went down, and 6\d after it\. Stayed till .+ (seven|eight)\./);
  round.takeOut("doze");
  wait(round, 90);
  assert.match(words(round), /middle of the night/);
  wait(round, 1500);
  assert.match(words(round), /Stayed till it got light again/);
  const late = createAfternoon(park, date, { start: 1500 }), dark = createRound(late, planDay(late));
  wait(dark, 30);
  assert.match(words(dark), /It was dark when I sat down\./);
});

test("somebody comes by now and then after dark, later in the town than in the park, and knows whose light is the last to go out", () => {
  let comes = 0;
  for (let d = 1; d <= 12; d++) for (const world of [park, catford]) {
    const day = { y: 2026, m: 10, d }, afternoon = createAfternoon(world, day), { callers } = planDay(afternoon), late = callers.filter((c) => c.t >= afternoon.sunset);
    comes += late.length;
    assert.ok(late.length > 1 && late.every((c, i) => !i || c.t - late[i - 1].t >= 45), `${late.map((c) => c.t)}`);
    assert.ok(late.at(-1).t < (world === park ? 1380 : 1590));
    for (const c of late) if (c.who >= 6) assert.ok(about(day, c.t).includes(regularOf(c.who)));
  }
  assert.ok(comes > 60);
  const afternoon = createAfternoon(catford, date), seat = catford.seats.findIndex((_, s) => !afternoon.litTill(s) && catford.seats.some((_, o) => afternoon.litTill(o) > 1300 && afternoon.walk(s, o) < 7));
  assert.ok(seat >= 0);
  const round = createRound(afternoon, { naps: [], callers: [], sitters: [], seat, end: 1, side: afternoon.sides[seat], seed: 1 }), { state } = round;
  wait(round, afternoon.sunset + 60 - state.t);
  state.caller = { type: "stranger", who: 1, stays: 20, until: state.t + 6 };
  const { tip } = round.answer(true);
  assert.ok(tip.lit && tip.until > 1300 && round.knows(tip.seat));
  assert.ok([0, 1].some((e) => afternoon.front(tip.seat, e, Math.min(tip.until, afternoon.dawn) - 1)) && ![0, 1].some((e) => tip.until < afternoon.dawn && afternoon.front(tip.seat, e, tip.until)), "and it is true");
  const kept = checkedRound(JSON.parse(JSON.stringify(round.keep())));
  assert.deepEqual(kept.tips, [tip]);
});

test("the last light by a bench is one that is on until then, and the card says when it went", () => {
  const { afternoon } = evening(catford, 20), lit = [...catford.seats.keys()].filter((s) => afternoon.litTill(s) > afternoon.sunset && afternoon.litTill(s) < afternoon.dawn);
  assert.ok(lit.length > 5);
  for (const s of lit) {
    const till = afternoon.litTill(s), by = (t) => [0, 1].some((e) => afternoon.front(s, e, t));
    assert.ok(by(till - 1) && !by(till + 1), `bench ${s} at ${till}`);
  }
  const last = lit.sort((a, b) => afternoon.litTill(b) - afternoon.litTill(a))[0], back = (seat, minutes) => {
    const round = evening(catford, 20, { seat });
    wait(round, minutes);
    return message({ state: round.state, afternoon: round.afternoon, world: catford }).lines.join(" ");
  };
  const till = afternoon.litTill(last) - afternoon.sunset + 10;
  assert.match(back(last, till + 30), /last window went dark at .+, and nobody minded/);
  assert.doesNotMatch(back(last, till - 20), /last window/, "not while it is lit");
});

const spring = { y: 2026, m: 3, d: 28 }, autumn = { y: 2026, m: 10, d: 24 };
test("on the nights that the clocks change, everything goes by what is on them", () => {
  const says = (day, t) => { const { date, clock } = saysOf(day, t); return `${date.d} ${clockWords(clock)}`; };
  assert.deepEqual([1439, 1499, 1500, 1515].map((t) => says(spring, t)), ["28 23:59", "29 00:59", "29 02:00", "29 02:15"]);
  assert.deepEqual([1515, 1559, 1560, 1575, 1620].map((t) => says(autumn, t)), ["25 01:15", "25 01:59", "25 01:00", "25 01:15", "25 02:00"]);
  for (const day of [spring, autumn, date]) { const { clock, when } = clocksOf(day); for (let t = 1300; t < 1800; t += 7) assert.ok(when(clock(t)).includes(t)); }
  assert.deepEqual([clocksOf(spring).when(1530), clocksOf(autumn).when(1530)], [[], [1530, 1590]]);

  // The weather of each hour, which here is its number.
  for (const day of [spring, autumn]) {
    const hours = Object.fromEntries(Object.keys(HOUR).map((k) => [k, Array.from({ length: 48 }, (_, h) => (k === "temp" ? h : HOUR[k]))])), sky = createSky(day, { hours }), { clock } = clocksOf(day);
    for (const t of [900, 1440, 1510, 1590, 1700]) assert.ok(Math.abs(sky.at(t).temp - clock(t) / 60) < 0.05, `${t}: ${sky.at(t).temp}`);
  }

  // A shop that shuts at two shuts an hour sooner on the one night and an hour later on the other.
  for (const [day, till] of [[spring, 1500], [autumn, 1620], [date, 1560]]) {
    const late = { ...catford, shops: catford.shops.map((s) => (s.hours && !s.hours.always ? { ...s, hours: { ...s.hours, shuts: 1560 } } : { ...s, open: null })) }, afternoon = createAfternoon(late, day), seat = [...late.seats.keys()].find((s) => afternoon.front(s, 0, 1300));
    assert.ok(afternoon.front(seat, 0, till - 1) && !afternoon.front(seat, 0, till), `${till}`);
    assert.equal(afternoon.litTill(seat), till);
  }
});

test("on those nights a bus of the hour that is left out does not go, and one of the hour that comes round again goes twice", () => {
  const table = (day) => createTimetable({ stops: [{}], routes: [{ number: "N1", calls: [[0, 0]], days: { mfngsu: pack([30, 75, 105, 135, 600]) } }] }, day).between(1440, 1700).map(({ at }) => at);
  assert.deepEqual(table(date), [1470, 1515, 1545, 1575]);
  assert.deepEqual(table(spring), [1470, 1515], "the quarter past one is not there, and the quarter past two is an hour sooner");
  assert.deepEqual(table(autumn), [1470, 1515, 1545, 1575, 1605, 1635]);
});

test("the time that it is on those nights is the time that has gone by", () => {
  const { Date: Clock } = globalThis, now = (...utc) => { const ms = Clock.UTC(...utc); globalThis.Date = class extends Clock { constructor(...a) { if (a.length) super(...a); else super(ms); } static now() { return ms; } }; try { return present("catford"); } finally { globalThis.Date = Clock; } };
  assert.deepEqual(now(2026, 2, 29, 0, 59, 30), { date: spring, t: 1499.5, night: true });
  assert.deepEqual(now(2026, 2, 29, 1, 15), { date: spring, t: 1515, night: true });
  assert.deepEqual(now(2026, 9, 25, 0, 15), { date: autumn, t: 1515, night: true });
  assert.deepEqual(now(2026, 9, 25, 1, 15), { date: autumn, t: 1575, night: true }, "a quarter past one for the second time");
  assert.deepEqual(now(2026, 9, 25, 2, 15), { date: autumn, t: 1635, night: true });
});
