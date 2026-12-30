// What the page is given from outside: what was saved on the device, and what the address asks for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checked } from "../site/src/store.js";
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

test("words are harmless in the page's markup", () => assert.equal(escaped(`<img src=x onerror="a('b')">&`), "&#60;img src=x onerror=&#34;a(&#39;b&#39;)&#34;&#62;&#38;"));
