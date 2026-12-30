// One device and several tabs: whose the afternoon is.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createSittings } from "../site/src/sittings.js";
import { satThrough } from "../site/src/sim/round.js";

const KEY = "park-bench-simulator", kept = {}, had = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { if (kept.full) throw new Error("full"); kept[k] = v; } } });
test.after(() => Object.defineProperty(globalThis, "localStorage", had ?? { configurable: true, value: undefined }));
/** A device with so many tabs open on it, each with what it remembers by itself. */
const open = async (n) => {
  for (const k of Object.keys(kept)) delete kept[k];
  return Promise.all(Array.from({ length: n }, async () => { const store = await import(`../site/src/store.js?tab=${Math.random()}`); return Object.assign(createSittings(store), store); }));
};
const at = (t, more) => ({ place: "park", date: { y: 2026, m: 10, d: 1 }, options: {}, round: { rules: 0, t, seat: 8, seats: 60, end: 0, out: null }, made: [], speaker: false, ...more });
const there = () => JSON.parse(kept[KEY]).sitting;

test("a tab that has stood on the title goes on with what is there now, and not with what it read", async () => {
  const [one, two] = await open(2), first = one.take();
  first.keep(at(900));
  assert.equal(two.find().round.t, 900);
  first.keep(at(960));
  assert.equal(two.find().round.t, 960, "however far it has got since");
  first.end();
  assert.equal(two.find(), undefined, "and nothing once it is over");
});

test("an afternoon belongs to whoever sat down to it last", async () => {
  const [one, two] = await open(2), first = one.take();
  first.keep(at(900));
  const second = two.take(two.find());
  assert.ok(first.lost && !first.over, "it is gone from the first as soon as it is taken up, before anything more is written");
  assert.ok(!first.keep(at(905)));
  assert.equal(there().round.t, 900, "which writes nothing over it");
  assert.ok(second.keep(at(960)) && !second.lost);
  assert.ok(!first.end(), "and cannot end it");
  assert.equal(there().round.t, 960);
  const back = one.take(one.find());
  assert.ok(second.lost && back.keep(at(970)), "and it can be taken back");
});

test("one that is over is not brought back, and is ended once", async () => {
  const [one, two] = await open(2), first = one.take();
  first.keep(at(900));
  const second = two.take(two.find());
  assert.ok(second.end());
  assert.ok(first.lost && first.over);
  assert.ok(!first.keep(at(910)) && !first.end());
  assert.ok(!there());
  assert.ok(!second.lost && !second.end(), "whoever ended it has not lost it");
});

test("sitting down afresh ends whichever is there, and is no trouble to the one after", async () => {
  const [one, two] = await open(2), ended = [], first = one.take(), waiting = two.take(null, (other) => ended.push(other.round.t));
  first.keep(at(900));
  assert.ok(!waiting.lost, "one that nobody has begun yet is nobody's to lose");
  first.keep(at(940));
  assert.ok(waiting.keep(at(880, { place: "catford" })));
  assert.deepEqual(ended, [940], "as far as it had got by then");
  assert.ok(first.lost && first.over && !first.keep(at(941)));
  assert.ok(waiting.keep(at(890, { place: "catford" })) && waiting.end() && first.over);
  assert.deepEqual(ended, [940]);
  const third = one.take();
  assert.ok(third.keep(at(700)) && !third.lost);
});

test("one kept by a version that gave them no names can be gone on with", async () => {
  const [one, two] = await open(2);
  one.remember("sitting", at(900));
  const mine = one.take(one.find());
  assert.ok(mine.keep(at(910)) && !mine.lost);
  two.remember("sitting", at(800));
  assert.ok(mine.lost, "and is given up to one that is written over it");
});

test("a device that is cleared, or has no room, takes nothing from whoever is playing", async () => {
  const [one] = await open(1), mine = one.take();
  mine.keep(at(900));
  delete kept[KEY];
  assert.ok(!mine.lost && mine.keep(at(910)));
  kept.full = true;
  assert.ok(mine.keep(at(920)) && mine.keep(at(930)) && !mine.lost);
  assert.equal(one.find().round.t, 930);
  delete kept.full;
  one.remember("loud", 2);
  assert.equal(there().round.t, 930, "and it is written down once there is room");
});

test("the clue with its letters, the rollup and the piece of music are kept as far as they make sense", async () => {
  const [one] = await open(1), more = { clue: { n: 4, typed: "HEN", given: 1, since: 890 }, rollup: { burnt: 0.3, lit: true }, tune: "Low Sun" }, part = (change) => { one.remember("sitting", at(900, { ...more, ...change })); const { clue, rollup, tune } = one.find(); return { clue, rollup, tune }; };
  assert.deepEqual(part({}), more);
  assert.deepEqual(part({ clue: { n: 4, typed: "<b>", given: -1 }, rollup: { burnt: 7 }, tune: 5 }), { clue: { n: 4, typed: "", given: 0, since: 0 }, rollup: undefined, tune: undefined });
  assert.deepEqual(part({ clue: { n: "x" }, rollup: null, tune: "" }), { clue: undefined, rollup: undefined, tune: undefined });
});

test("what an afternoon was settled as is kept with it, and nothing that makes no sense", async () => {
  const [one] = await open(1), kept = (settled) => { one.remember("sitting", at(1100, { settled })); return one.find().settled; };
  assert.deepEqual(kept({ kind: "grey", last: 31 }), { kind: "grey", last: 31 });
  assert.deepEqual(kept({ kind: "mist", last: -4 }), { kind: "mist", last: 0 });
  for (const wrong of [null, "grey", { kind: "toString" }, { last: 3 }]) assert.equal(kept(wrong), undefined);
});

test("an older save says by where it has been whether it has seen the sun go down", () => {
  assert.ok(satThrough({ since: 900, t: 1100, had: [] }, 1000));
  assert.ok(!satThrough({ since: 900, t: 990, had: [] }, 1000), "not yet");
  assert.ok(!satThrough({ since: 1050, t: 1100, had: [[900, 960]] }, 1000), "the present was gone back to on the other side of it, so it has still to be settled");
  assert.ok(satThrough({ since: 960, t: 970, had: [[900, 1010]] }, 1000), "it had been, before somebody went back to the present");
});
