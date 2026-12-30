import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { createAfternoon, SUN } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { bestRoute } from "../site/src/sim/route.js";
import { scout } from "../site/src/sim/flock.js";
import { madeSky, kindOf, fine } from "../site/src/sim/weather.js";
import { STORY, SETTLE, PEACE, CLOUD, RAIN, DAMP, KINDS, FARES, COUNTERS } from "../site/src/sim/things.js";
import { scoreKey } from "../site/src/afternoons.js";
import { STORIES } from "../site/src/stories.js";
import * as W from "../site/src/words.js";
import { ICONS } from "../site/src/icons.js";
import { seenDoing } from "../site/src/regularwords.js";
import * as S from "../site/src/skywords.js";
import * as N from "../site/src/nightwords.js";

const { STRANGERS, MET, COLD } = W;
const world = loadPlace("park"), JUNE = { y: 2026, m: 6, d: 21 }, DECEMBER = { y: 2026, m: 12, d: 21 };
const under = (sky, date = JUNE) => createAfternoon(world, date, { sky: { sky: madeSky(date, sky) } });
const wet = under("rain"), bare = under("rain", DECEMBER), dewy = under("damp", DECEMBER), grey = under("grey"), broken = under("broken"), misty = under("mist");
const sit = (afternoon, seat, more = {}) => createRound(afternoon, { ...planDay(afternoon, { name: "test", seat, end: 1 }), naps: [], callers: [], ...more });
const wait = (round, minutes) => { for (let left = minutes; left > 1e-9 && round.state.phase === "sitting" && !round.state.caller;) left -= round.pass(left); };
const seats = world.seats.map((_, s) => s), always = (a, seat, is) => [0, 1].every((e) => a.feel(seat, e, a.start) === is);
const open = seats.find((s) => always(wet, s, "rain") && wet.harm(s, 1, wet.start) > 0.4);
const stranger = (a, stays = 20) => [{ t: a.start + 12, type: "stranger", who: 1, stays }];

test("each made sky is the kind of day it says, and only one with sun in it is a sunny day", () => {
  for (const [sky, kind] of Object.entries({ clear: "clear", broken: "broken", grey: "grey", rain: "wet", storm: "wet", mist: "mist", snow: "snow" })) assert.equal(kindOf(madeSky(JUNE, sky)), kind, sky);
  assert.ok(fine(madeSky(JUNE, "clear")));
  for (const sky of ["grey", "rain", "snow"]) assert.ok(!fine(madeSky(JUNE, sky)), sky);
});

test("cloud harms nobody and leaves the can alone, and where the sun gets through it is as on a clear day", () => {
  const clear = createAfternoon(world, JUNE);
  let hidden = 0, out = 0;
  for (let t = broken.start; t < broken.sunset; t += 3) for (const s of seats) for (const e of [0, 1]) {
    assert.equal(grey.harm(s, e, t) + grey.spoils(s, e, t), 0);
    if (broken.shines(s, t)) { out++; assert.equal(broken.harm(s, e, t), clear.harm(s, e, t)); } else { hidden++; assert.equal(broken.harm(s, e, t) + broken.spoils(s, e, t), 0); }
  }
  assert.ok(hidden > 1000 && out > 1000, `${hidden} under cloud and ${out} not`);
});

test("on a grey day nothing makes you leave", () => {
  for (const seat of [8, 26, 40]) {
    const round = sit(grey, seat);
    round.open();
    wait(round, grey.minutes);
    assert.equal(round.state.warm, Math.round(grey.minutes) - SETTLE);
    assert.ok(round.fresh() && round.state.strip.every((s) => s === CLOUD));
    assert.ok(!round.state.stayed, "there was no last of the sun to stay for");
  }
});

test("a thick crown keeps the rain off in June, and next to none of it in December", () => {
  const dry = seats.filter((s) => always(wet, s, "dry")), still = dry.filter((s) => always(bare, s, "dry"));
  assert.ok(dry.length > still.length && still.length > 0, `${dry.length} dry in June, ${still.length} in December`);
  const shady = dry.filter((s) => !still.includes(s) && createAfternoon(world, JUNE).lasts(s, undefined, wet.start, { limit: 3 }) < 60);
  assert.ok(shady.length > 0, "a crown that takes the sun keeps the wet off");
  const round = sit(wet, dry[0]);
  wait(round, 300);
  assert.equal(round.state.warm, Math.round(wet.minutes) - SETTLE);
});

test("the rain soaks a sitter until they stop minding, and a cold can gets them there cheaper", () => {
  const sat = (can) => { const round = sit(wet, open); if (can) round.open(); wait(round, 300); return round; }, plain = sat(false), helped = sat(true), all = wet.minutes - SETTLE;
  assert.ok(plain.state.log.some((e) => e.type === "cold" && e.wet) && plain.state.log.some((e) => e.type === "warm" && e.wet));
  assert.ok(plain.state.strip.includes(RAIN));
  assert.ok(Math.abs(plain.state.warm - (all - PEACE)) <= 4, `${plain.state.warm} of ${all}`);
  assert.ok(helped.state.warm > plain.state.warm + 8 && helped.state.warm < all);
  const round = sit(wet, open);
  wait(round, 4);
  assert.ok(round.mood().wet);
});

test("a coffee fares in the rain and on a wet bench as a tea does", () => {
  const sat = (kind) => {
    const round = sit(wet, open), { state } = round;
    round.takeOut(kind);
    for (let i = 0; i < 90 && state.out; i++) round.pass(1);
    return { warm: state.warm, strip: state.strip, wet: state.log.filter((e) => e.wet !== undefined).map((e) => [e.type, e.t, e.wet]), left: state.out };
  }, tea = sat("tea"), coffee = sat("coffee");
  const over = Math.min(tea.strip.length, coffee.strip.length);
  assert.deepEqual(coffee.strip.slice(0, over), tea.strip.slice(0, over));
  assert.ok(coffee.wet.length > 0 && !coffee.left && !tea.left);
  assert.deepEqual(coffee.wet.slice(0, tea.wet.length), tea.wet);
  assert.deepEqual(Object.keys(S.WET).sort(), Object.keys(COLD).sort(), "whatever is said of in the cold is said of in the wet");
  assert.deepEqual([...Object.keys(S.DAMP_COLD), "crossword"].sort(), Object.keys(COLD).sort(), "and on a wet bench, where the paper is sat on");
  assert.ok(S.DONE_WET.tea && S.DONE_WET.coffee);
});

test("a wet sitting broken off goes on as if it had not been", () => {
  const through = sit(wet, open), first = sit(wet, open);
  wait(through, 20); wait(first, 20);
  const again = createRound(wet, { ...planDay(wet, { name: "test", seat: open, end: 1 }), naps: [], callers: [] }, checkedRound(JSON.parse(JSON.stringify(first.keep()))));
  assert.ok(again.resumed && again.state.peace > 0);
  wait(through, 200); wait(again, 200);
  assert.equal(again.state.warm, through.state.warm);
});

test("a bench holds water after a damp night, and gives it up first where the sun has been or something is overhead", () => {
  const wood = (a, s, t = a.start) => a.damp(s, t), sunny = (s) => { let n = 0; for (let t = dewy.sunrise + 1; t < dewy.start; t += 5) for (const e of [0, 1]) n += dewy.at(s, e, t) === SUN; return n; };
  const lying = seats.filter((s) => world.seats[s].kind !== "table" && !world.seats[s].make && dewy.open(s, 0, dewy.start) > 0.95), byLight = [...lying].sort((p, q) => sunny(p) - sunny(q)), some = Math.floor(lying.length / 4), of = (list) => list.reduce((n, s) => n + wood(dewy, s), 0) / list.length;
  assert.ok(of(byLight.slice(0, some)) > of(byLight.slice(-some)) + 0.15, `${of(byLight.slice(0, some))} in the shade, ${of(byLight.slice(-some))} in the sun`);
  assert.ok(seats.some((s) => wood(dewy, s) > 0.4) && seats.every((s) => wood(dewy, s) >= 0 && wood(dewy, s) <= 1));
  for (const s of seats) if (always(wet, s, "dry")) assert.ok(wood(wet, s) <= DAMP.felt, `${s} is dry overhead and ${wood(wet, s)} underneath`);
  for (const a of [createAfternoon(world, DECEMBER), under("clear"), under("grey", DECEMBER)]) assert.ok(seats.every((s) => wood(a, s) <= DAMP.felt));
  assert.deepEqual([dewy, bare, under("after", DECEMBER), under("snow", DECEMBER)].map((a) => a.wetted(a.start)), ["dew", "rain", "rain", "snow"]);
});

/** The wettest bench of a damp winter afternoon that the sun is on, so that nothing but the bench is felt there. */
const soggy = seats.filter((s) => dewy.lasts(s, 1, dewy.start) > 45).sort((p, q) => dewy.damp(q, dewy.start) - dewy.damp(p, dewy.start))[0];

test("a wet bench is felt until it has dried under somebody, and a newspaper or a cold can sees to it", () => {
  const sat = (first = () => {}) => { const round = sit(dewy, soggy); first(round); wait(round, 40); return round; }, count = (round, type) => round.state.log.filter((e) => e.type === type).length;
  const plain = sat(), papered = sat((r) => r.takeOut("crossword")), canned = sat((r) => r.open());
  assert.deepEqual(["damp", "cold", "warm"].map((type) => count(plain, type)), [1, 1, 1]);
  assert.ok(plain.state.log.find((e) => e.type === "cold").damp && plain.state.water < DAMP.felt && !plain.damp);
  assert.ok(papered.state.paper && !count(papered, "cold") && !count(canned, "cold"));
  assert.ok(papered.state.warm > plain.state.warm && canned.state.warm > plain.state.warm);
  const begun = sit(dewy, soggy);
  wait(begun, 1);
  assert.ok(begun.mood().damp && begun.mood().left < Infinity);
  assert.equal(count(sit(grey, open), "damp"), 0);
});

test("in the winter rain it pays to look at the benches, and the best of it can be played with the paper underneath", () => {
  const stays = (s) => { const round = sit(bare, s); round.takeOut("crossword"); wait(round, 300); return round.state.warm; }, all = seats.map(stays).sort((p, q) => p - q);
  assert.ok(all.at(-1) > all[Math.floor(all.length / 2)] + 8, `${all.at(-1)} at the best, ${all[Math.floor(all.length / 2)]} at most of them`);
  const from = seats.find((s) => always(bare, s, "rain") && bare.open(s, 1, bare.start) === 1), best = bestRoute(bare, from), round = sit(bare, from), { state } = round;
  for (const step of best.steps) {
    if (step.seat !== state.seat) assert.ok(round.walkTo(step.seat));
    round.takeOut("crossword");
    while (state.t < step.end && state.phase === "sitting") {
      if (state.t === step.can) round.open();
      if (bare.harm(state.seat, state.end, state.t) > bare.harm(state.seat, 1 - state.end, state.t)) round.shuffle();
      wait(round, 1);
    }
  }
  assert.ok(Math.abs(state.warm - best.warm) <= 2, `${state.warm} of ${best.warm}`);
});

test("the best route in the rain can be played, and earns what it claims", () => {
  const best = bestRoute(wet, open), round = sit(wet, open), { state } = round;
  for (const step of best.steps) {
    if (step.seat !== state.seat) assert.ok(round.walkTo(step.seat));
    while (state.t < step.end && state.phase === "sitting") {
      if (state.t === step.can) round.open();
      if (wet.harm(state.seat, state.end, state.t) > wet.harm(state.seat, 1 - state.end, state.t)) round.shuffle();
      wait(round, 1);
    }
  }
  assert.ok(Math.abs(state.warm - best.warm) <= 1, `${state.warm} of ${best.warm}`);
});

test("the clock can be moved while somebody is waiting, or halfway through their story", () => {
  const round = sit(grey, 8, { callers: stranger(grey) }), { state } = round;
  for (let i = 0; i < 99 && !state.caller; i++) round.pass(5);
  const left = state.caller.until - state.t;
  assert.ok(round.setClock(state.t + 20));
  assert.equal(state.caller.until - state.t, left);
  round.answer(true);
  const next = state.company.next - state.t;
  assert.ok(round.setClock(state.t - 10));
  assert.equal(state.company.next - state.t, next);
});

test("mist hides the far benches, unless somebody has told you of one", () => {
  const round = sit(misty, 8), hidden = seats.filter((s) => !round.knows(s));
  assert.ok(hidden.length > 5 && hidden.length < seats.length - 5, `${hidden.length} hidden`);
  assert.equal(round.walkTo(hidden[0]), false);
  round.state.tips.push({ seat: hidden[0], until: misty.sunset, dry: false });
  assert.ok(round.walkTo(hidden[0]));
  assert.ok(seats.every((s) => sit(grey, 8).knows(s)));
});

test("whoever sits down speaks of the sun, or of the dry, or of neither, and finishes the story where nobody has to go", () => {
  const met = (a) => { const round = sit(a, a === wet ? open : 8, { callers: stranger(a) }); for (let i = 0; i < 99 && !round.state.caller; i++) round.pass(5); const { tip } = round.answer(true); return { round, tip }; };
  assert.equal(met(grey).tip, null);
  const { tip } = met(wet);
  assert.ok(tip.dry && [0, 1].some((e) => wet.feel(tip.seat, e, tip.until - 5) === "dry"));
  assert.equal(met(createAfternoon(world, JUNE)).tip.dry, false);
  for (let seat = 0; seat < bare.seats; seat += 4) {
    const round = sit(bare, seat, { callers: stranger(bare) });
    for (let i = 0; i < 99 && !round.state.caller; i++) round.pass(5);
    const { tip } = round.answer(true);
    assert.ok(!tip || [0, 1].some((e) => bare.feel(tip.seat, e, tip.until - 5) !== "rain"), `from ${seat}, somebody calls ${tip?.seat} dry`);
  }
  const told = (a) => { const { round } = met(a); wait(round, 60); return round.state.log.filter((e) => e.type === "story"); };
  assert.deepEqual(told(grey).map((e) => e.part), [0, 1, 2, 3]);
  assert.ok(told(createAfternoon(world, JUNE)).length < STORY.parts);
});

test("crows sit where it is dry in the rain, and stay with you on a grey day", () => {
  const ask = (a) => scout(a, { seat: 8, t: a.start, used: new Set(), n: 3 });
  assert.deepEqual(ask(grey), []);
  for (const s of ask(wet)) assert.ok(always(wet, s, "dry") || wet.lasts(s, 0, wet.start) >= 45);
});

test("a day begins on the same bench whatever the weather, and has a best for each", () => {
  const begun = (a) => { const { seat, end, side, callers } = planDay(a, { name: "park", avoid: world.avoid }); return { seat, end, side, callers }; };
  for (const a of [wet, grey, broken, misty]) assert.deepEqual(begun(a), begun(createAfternoon(world, JUNE)));
  assert.equal(scoreKey("park", JUNE), "park 2026-6-21");
  assert.equal(scoreKey("park", JUNE, { now: 600 }), "park 2026-6-21 now", "one begun whenever it was is apart from the last three hours");
  assert.equal(scoreKey("park", JUNE, { seat: 8 }, "wet"), "park 2026-6-21 8 wet");
});

test("there is something to say for every kind of day and everybody's story", () => {
  assert.deepEqual([STORIES.length, MET.stranger.length], [STRANGERS.length, STRANGERS.length]);
  assert.match(seenDoing("doreen", "can", 0), /shade/);
  assert.doesNotMatch(seenDoing("doreen", "can", 0, false), /shade/);
  for (const parts of STORIES) assert.equal(parts.length, STORY.parts);
  for (const kind of ["clear", "broken", "grey", "mist", "snow", "wet"]) assert.ok(kind in S.KIND && kind in S.BEST_IN && !S.TODAY(kind, false).includes("undefined"));
  for (const is of ["sun", "leaves", "shade", "cloud", "rain", "dry"]) assert.ok(S.SHUFFLED[is]);
  for (const is of ["cloud", "rain", "dry", "damp"]) assert.ok(S.CAN[is] && S.HERE[is]);
  for (const why of ["rain", "dew", "frost", "snow"]) assert.ok(S.DAMP[why] && S.WOOD(0.5, why));
  // Nobody can be cold from the bench with the crossword out, because the rest of the paper is underneath them.
  for (const kind of KINDS) if (kind !== "lager" && kind !== "crossword") assert.ok(S.DAMP_COLD[kind], kind);
});

test("whatever a counter has can be asked for, had on a bench and left there in so many words", () => {
  for (const kind of FARES) for (const said of [W.NAMES, W.OUT, W.DONE, W.DONE_COLD, W.COLD, W.PACKED, W.GO_ON, W.LEFT, W.HANDS, W.EATS, S.WET, S.DAMP_COLD, S.DONE_WET, N.COLD, ICONS]) assert.ok(said[kind]?.length, kind);
  for (const kind of COUNTERS.grocer) assert.ok(W.SHOPS.grocer.usual[kind], kind);
  for (const [room, kinds] of Object.entries(COUNTERS)) {
    const { go, sells, hello, soon, here, more, bye } = W.SHOPS[room];
    assert.ok(go && hello.length && soon.length && bye.length, room);
    for (const said of [sells, here, more]) assert.deepEqual(Object.keys(said), kinds, room);
  }
});
