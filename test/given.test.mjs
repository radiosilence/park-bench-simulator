// What the page is given from outside: what was saved on the device, and what the address asks for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checked, joinBirds } from "../site/src/store.js";
import { numberIn, oneOf, dateIn, clockIn, companyIn } from "../site/src/address.js";
import { isDate, sunDay } from "../site/src/sim/sun.js";
import { escaped } from "../site/src/words.js";

test("a saved game keeps what is good and loses the rest", () => {
  for (const nothing of [123, "x", null, undefined, true, []]) assert.deepEqual(checked(nothing), {});
  const good = { place: "catford", played: 3, book: 2, clues: 9, loud: 3, food: "walnut", best: { "park 2026-10-1 8": 70 }, notes: { park: { 8: "tea till 16:10, 1 October" } }, swigged: 1, birds: { known: { keith: { t: 0.6, n: 4, g: 1 } }, tin: [{ k: "button", by: "keith", at: "park" }], stolen: [] } };
  assert.deepEqual(checked(good), good);
  assert.deepEqual(checked({ place: "nowhere", played: 1 }), { played: 1 });
  assert.deepEqual(checked({ place: "constructor", played: "1", book: -3, clues: "many", loud: 9, food: "cake" }), {});
  assert.deepEqual(checked({ book: 2.5, clues: 1e300, played: null }), {});
  assert.deepEqual(checked({ best: { a: 5, b: "<b>", c: -1, d: null }, notes: { park: { 8: "kept", 9: 4 }, moon: { 1: "x" }, catford: 7 } }), { best: { a: 5 }, notes: { park: { 8: "kept" }, catford: {} } });
  assert.deepEqual(checked({ birds: { known: null } }), { birds: { known: {}, tin: [], stolen: [] } });
  assert.deepEqual(checked({ birds: { known: { dave: { t: 1, n: 1 }, keith: { t: "x", n: 3 }, pam: { t: 7, n: 2, g: 1 }, sue: 5 }, tin: [{ k: "button", by: "dave" }, { k: "sword", by: "pam" }, null, { k: "key", by: "pam" }], stolen: "all of it" } }),
    { birds: { known: { keith: { t: 0, n: 3, g: 0 }, pam: { t: 1, n: 2, g: 1 } }, tin: [{ k: "key", by: "pam" }], stolen: [] } });
  assert.deepEqual(checked({ later: { any: 1 } }), { later: { any: 1 } }, "what a later version has kept is left for it");
});

test("an afternoon broken off is kept as far as it makes sense", () => {
  const f = { kind: "tea", seat: 8, t: 900 }, round = { t: 960.5, gone: 85.5, called: 60, byHand: false, seat: 8, end: 1, seats: 60, out: { kind: "chapter", minutes: 50, done: 12, chill: 1, solved: 0, earns: true }, bag: { tea: 0, chapter: 0, doze: 1 }, used: [8, 9], finished: [f], packed: [], spoiled: [], sits: [{ t: 880, seat: 9, end: 0 }, { t: 910, seat: 8, end: 1 }], strip: [0, 1, "walk", 2], tips: [{ seat: 3, until: 1000 }], can: { left: 200, heat: 1.5 }, twig: { x: 1, y: 2, t: 955, lit: true }, company: { who: 2, until: 990 }, ahead: 1, units: 1.5, waiting: 1, cans: 1, rollups: 0, fed: 1, refused: 0, shared: 1, sandwich: false, stayed: false, dog: true };
  const good = { place: "park", date: { y: 2026, m: 10, d: 1 }, options: { seat: 9, end: 0, bag: ["tea", "lager", "crossword", "chapter", "doze"], start: 640 }, round, made: ["keith"], speaker: true };
  assert.deepEqual(checked({ sitting: good }).sitting, good);
  const none = (change) => assert.deepEqual(checked({ sitting: { ...good, ...change } }), {}, JSON.stringify(change)), part = (change) => checked({ sitting: { ...good, round: { ...round, ...change } } }).sitting?.round;
  for (const change of [{ place: "moon" }, { date: "today" }, { date: { y: 2026, m: 2, d: 30 } }, { round: null }, { round: 5 }, { round: { ...round, t: "late" } }, { round: { ...round, t: -1 } }, { round: { ...round, seat: 60 } }, { round: { ...round, end: 2 } }, { round: { ...round, seats: null } }]) none(change);
  for (const nothing of [null, 7, "x", []]) assert.deepEqual(checked({ sitting: nothing }), {});
  assert.deepEqual(part({ out: { kind: "constructor", minutes: 1, done: 0 }, can: { left: 9999, heat: 0 }, twig: { x: "x" }, company: { who: 40, until: 5 }, units: -1, ahead: 99, cans: "<b>", strip: "abc", used: [8, 700, "x"], finished: [f, f, null, { kind: "sword", seat: 1, t: 1 }] }), { ...round, out: null, can: null, twig: null, company: null, units: 0, ahead: 0, cans: 0, strip: [], used: [8], finished: [f] });
  assert.deepEqual(part({ gone: undefined, byHand: undefined }), { ...round, gone: null }, "one kept before the clock could be set");
  assert.deepEqual(checked({ sitting: { ...good, options: { seat: 400, end: 7, start: 2000, bag: ["tea", "tea", "tea", "tea", "tea"] }, made: ["dave", "keith", 4], speaker: "yes" } }).sitting, { ...good, options: {}, made: ["keith"] });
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
