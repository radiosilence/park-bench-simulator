// What the page is given from outside: what was saved on the device, and what the address asks for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checked, joinBirds } from "../site/src/store.js";
import { numberIn, oneOf, dateIn, clockIn, companyIn } from "../site/src/address.js";
import { isDate, sunDay } from "../site/src/sim/sun.js";
import { escaped } from "../site/src/words.js";

test("a saved game keeps what is good and loses the rest", () => {
  for (const nothing of [123, "x", null, undefined, true, []]) assert.deepEqual(checked(nothing), {});
  const good = { place: "catford", played: 3, book: 2, clues: 9, loud: 3, food: "walnut", best: { "park 2026-10-1 8": 70 }, well: { "park 2026-10-1 8": 150 }, notes: { park: { 8: "tea till 16:10, 1 October" } }, swigged: 1, birds: { known: { keith: { t: 0.6, n: 4, g: 1 } }, tin: [{ k: "button", by: "keith", at: "park" }], stolen: [] } };
  assert.deepEqual(checked(good), good);
  assert.deepEqual(checked({ place: "nowhere", played: 1 }), { played: 1 });
  assert.deepEqual(checked({ place: "constructor", played: "1", book: -3, clues: "many", loud: 9, food: "cake" }), {});
  assert.deepEqual(checked({ book: 2.5, clues: 1e300, played: null }), {});
  assert.deepEqual(checked({ well: { a: 5, b: "<b>", c: -1, d: null }, notes: { park: { 8: "kept", 9: 4 }, moon: { 1: "x" }, catford: 7 } }), { well: { a: 5 }, notes: { park: { 8: "kept" }, catford: {} } });
  assert.deepEqual(checked({ birds: { known: null } }), { birds: { known: {}, tin: [], stolen: [] } });
  assert.deepEqual(checked({ birds: { known: { dave: { t: 1, n: 1 }, keith: { t: "x", n: 3 }, pam: { t: 7, n: 2, g: 1 }, sue: 5 }, tin: [{ k: "button", by: "dave" }, { k: "sword", by: "pam" }, null, { k: "key", by: "pam" }], stolen: "all of it" } }),
    { birds: { known: { keith: { t: 0, n: 3, g: 0 }, pam: { t: 1, n: 2, g: 1 } }, tin: [{ k: "key", by: "pam" }], stolen: [] } });
  assert.deepEqual(checked({ later: { any: 1 } }), { later: { any: 1 } }, "what a later version has kept is left for it");
});

test("an afternoon broken off is kept as far as it makes sense", () => {
  const f = { kind: "tea", seat: 8, t: 900 }, round = { rules: 2, t: 960.5, since: 940, had: [[900, 955.5]], days: { "2026-10-1": [[900, 955.5]] }, dealt: 7, gone: 85.5, byHand: false, end: 1, seats: 60, out: { kind: "chapter", minutes: 20, done: 12, solved: 0 }, bag: { doze: { kind: "doze", minutes: 75, done: 30, solved: 0 } }, finished: [f, f], well: 61.5, late: 3.5, here: 20, longest: 41.5, settled: 5, chill: 1, cold: false, cool: 12.5, sits: [{ t: 880, seat: 9, end: 0 }, { t: 910, seat: 8, end: 1 }], strip: [0, 1, "walk", 2, 3], tips: [{ seat: 3, until: 1000, dry: false }], can: { left: 200, heat: 1.5 }, twig: { x: 1, y: 2, t: 955, lit: true }, company: { who: 2, until: 990, told: 1, next: 970 }, units: 1.5, waiting: 1, cans: 1, rollups: 0, fed: 1, refused: 0, shared: 1, stayed: false, called: 60, dog: true, wet: false, water: 0.4, paper: true, remarked: true, peace: 0, longestAt: 8, seat: 8, litter: [{ k: "can", x: 40.2, y: 51.6, up: 0.47, turn: 1.2, on: 8 }], got: ["wings"], met: [{ type: "stranger", who: 2 }, { type: "cat", who: 0 }] };
  const good = { place: "park", date: { y: 2026, m: 10, d: 1 }, options: { seat: 9, end: 0, start: 640, now: 1210, sky: "clear" }, round, made: ["keith"], speaker: true, back: { lines: ["x"], to: ["y"] }, worth: 30 };
  assert.deepEqual(checked({ sitting: good }).sitting, good);
  const none = (change) => assert.deepEqual(checked({ sitting: { ...good, ...change } }), {}, JSON.stringify(change)), part = (change) => checked({ sitting: { ...good, round: { ...round, ...change } } }).sitting?.round;
  for (const change of [{ place: "moon" }, { date: "today" }, { date: { y: 2026, m: 2, d: 30 } }, { round: null }, { round: 5 }, { round: { ...round, t: "late" } }, { round: { ...round, t: -1 } }, { round: { ...round, seat: 60 } }, { round: { ...round, end: 2 } }, { round: { ...round, seats: null } }]) none(change);
  for (const nothing of [null, 7, "x", []]) assert.deepEqual(checked({ sitting: nothing }), {});
  assert.deepEqual(part({ out: { kind: "constructor", minutes: 1, done: 0 }, can: { left: 9999, heat: 0 }, twig: { x: "x" }, company: { who: 40, until: 5 }, units: -1, cans: "<b>", strip: "abc", bag: { tea: 0, lager: { minutes: 1, done: 0 }, sword: {}, chapter: { minutes: 50, done: 51 } }, well: "x", settled: 9, cool: -1, finished: [f, null, { kind: "sword", seat: 1, t: 1 }], litter: [{ k: "sofa", x: 1, y: 1, up: 0 }, null] }), { ...round, litter: [], out: null, can: null, twig: null, company: null, units: 0, cans: 0, strip: [], bag: {}, well: 0, settled: 0, cool: 25, finished: [f] });
  assert.deepEqual(part({ rules: undefined, bag: { tea: 0 }, used: [8] }), { rules: 1, t: 960.5, seat: 8, seats: 60, end: 1, out: null }, "one from before says when and where it was, and nothing else");
  assert.deepEqual(part({ gone: undefined, byHand: undefined, since: undefined, had: undefined, days: undefined, dealt: undefined, late: undefined }), { ...round, gone: null, since: 880, had: [], days: {}, dealt: null, late: 0 }, "one kept before the clock could be set");
  assert.deepEqual(part({ days: { "2026-10-1": "x", sofa: [[1, 2]], "2026-10-2": [[1, 2], [3], null, ["a", 4]] }, dealt: "x" }), { ...round, days: { "2026-10-1": [], "2026-10-2": [[1, 2]] }, dealt: null });
  assert.deepEqual(checked({ sitting: { ...good, options: { seat: 400, end: 7, start: 5000, sky: "purple", bag: ["tea"] }, made: ["dave", "keith", 4], speaker: "yes", back: { lines: [4, "x"], to: "y" } } }).sitting, { ...good, options: {}, made: ["keith"], back: { lines: ["x"], to: [] } });
  assert.deepEqual(part({ longestAt: 60, met: [{ type: "stranger", who: 2 }, { type: "ghost", who: 0 }, null, { type: "dog", who: "x" }] }), { ...round, longestAt: null, met: [{ type: "stranger", who: 2 }] });
  for (const unsent of [5, { place: "moon" }, { place: "park", date: "today" }]) assert.deepEqual(checked({ unsent }), {});
});

test("changing one thing leaves what another tab has written", async () => {
  const kept = {}, had = Object.getOwnPropertyDescriptor(globalThis, "localStorage"), key = "park-bench-simulator";
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { if (kept.full) throw new Error("full"); kept[k] = v; } } });
  try {
    const [one, two] = await Promise.all(["one", "two"].map((tab) => import(`../site/src/store.js?${tab}`)));
    one.remember("played", 4); two.remember("book", 2); one.remember("loud", 3);
    assert.deepEqual(JSON.parse(kept[key]), { played: 4, book: 2, loud: 3 });
    assert.equal(one.recall("book"), 2);
    kept[key] = "{torn";
    one.remember("loud", 2);
    assert.deepEqual(JSON.parse(kept[key]), { loud: 2 }, "a save that cannot be read is replaced");
    kept.full = true;
    one.remember("played", 5); one.remember("food", "crumb");
    assert.deepEqual([one.recall("played"), one.recall("food")], [5, "crumb"], "it plays on with what it cannot write down");
  } finally { Object.defineProperty(globalThis, "localStorage", had ?? { configurable: true, value: undefined }); }
});

test("the address gets a default for nonsense and a limit for too much", () => {
  const p = new URLSearchParams("n=12&big=999999&bad=abc&none=&inf=Infinity&d=2026-10-1&e=not-a-date&f=2026-02-30&g=99999-1-1&t=15:44.5&u=abc&v=16&w=dog-1,stranger-99,bogus,constructor-1,dog-x&thing=constructor");
  assert.deepEqual(["n", "big", "bad", "none", "inf", "gone"].map((k) => numberIn(p, k, 7, 0, 300)), [12, 300, 7, 7, 7, 7]);
  assert.deepEqual(["d", "e", "f", "g", "gone"].map((k) => dateIn(p, k)), [{ y: 2026, m: 10, d: 1 }, null, null, null, null]);
  assert.deepEqual(["t", "u", "v", "gone"].map((k) => clockIn(p, k)), [944.5, null, 960, null]);
  assert.deepEqual(companyIn(p, "w", { dog: 3, stranger: 6 }), [{ type: "dog", who: 1 }, { type: "stranger", who: 3 }, { type: "dog", who: 0 }]);
  assert.equal(oneOf(p, "thing", ["tea"]), null);
  assert.ok(isDate({ y: 2028, m: 2, d: 29 }) && !isDate({ y: 2027, m: 2, d: 29 }) && !isDate(null));
  assert.ok(sunDay({ lat: 80, lon: 0, convergence: 0 }, { y: 2026, m: 6, d: 21 }).sunset <= 24 * 60, "a sun that never sets does not hang the page");
});

test("what two tabs do for the birds is added up, and what either takes away is gone", () => {
  const button = { k: "button", by: "keith" }, screw = { k: "screw", by: "pam" }, bead = { k: "bead", by: "keith" };
  const before = { known: { keith: { t: 0.5, n: 4, g: 1 } }, tin: [button], stolen: [screw] }, birds = structuredClone(before), { known, tin } = birds, keith = known.keith;
  Object.assign(keith, { t: 0.6, n: 5 });
  known.colin = { t: 0.2, n: 1, g: 0 };
  tin.push(bead);
  birds.stolen.shift();
  joinBirds(before, birds, { known: { keith: { t: 0.7, n: 7, g: 2 }, pam: { t: 0.1, n: 1, g: 0 }, colin: { t: 0.3, n: 2, g: 0 } }, tin: [button, button], stolen: [screw] });
  assert.equal(keith.t.toFixed(3), "0.800");
  assert.deepEqual(birds, { known: { keith: { ...keith, n: 8, g: 2 }, colin: { t: 0.3, n: 3, g: 0 }, pam: { t: 0.1, n: 1, g: 0 } }, tin: [button, button, bead], stolen: [] });
  assert.ok(birds.tin === tin && birds.known.keith === keith, "in place, for whoever is holding them");
});

test("words are harmless in the page's markup", () => assert.equal(escaped(`<img src=x onerror="a('b')">&`), "&#60;img src=x onerror=&#34;a(&#39;b&#39;)&#34;&#62;&#38;"));
