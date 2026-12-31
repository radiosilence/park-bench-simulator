import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import "./solids.mjs";
import { standing } from "../site/src/sim/solid.js";
import { FAR, nooksOf, ROOM, STRAYS, wallsOf } from "../site/src/sim/nooks.js";

const PLACES = ["catford", "park"], worlds = Object.fromEntries(PLACES.map((p) => [p, loadPlace(p)])), nooks = Object.fromEntries(PLACES.map((p) => [p, nooksOf(worlds[p])]));
const empty = { town: false, buildings: [], fences: [], seats: [], trees: [], w: 100, h: 100 };

test("whatever stands on the ground is darkest right under itself, and a railing is not", () => {
  for (const p of PLACES) {
    const things = standing(worlds[p]).filter((s) => !s.a && !(s.high < 0.6)), there = new Set(nooks[p].map(({ x, y }) => `${x},${y}`));
    assert.ok(things.length > 100);
    for (const { x, y } of things) assert.ok(there.has(`${x},${y}`), `nothing under what stands at ${x}, ${y}`);
    for (const { half, deep, soft, dark, along } of nooks[p]) assert.ok(half > 0 && deep > 0 && soft > 0 && dark > 0 && dark <= 1 && Math.abs(Math.hypot(...along) - 1) < 1e-6);
  }
  const p = [[0, 0], [8, 0]];
  assert.equal(nooksOf({ ...empty, fences: [{ k: "rail", h: 1, p }] }).length, 0);
  assert.equal(nooksOf({ ...empty, fences: [{ h: 0.45, p }] }).length, 0);
  assert.ok(nooksOf({ ...empty, fences: [{ h: 1, p }] }).length);
});

test("the shade at the foot of a wall is whole where the wall goes on, and halved between two at a corner", () => {
  const got = nooksOf({ ...empty, fences: [{ h: 1, p: [[0, 0], [8, 0], [12, 0], [12, 3]] }] });
  assert.deepEqual(got.map(({ x, y, half, ends }) => [x, y, half, ...ends]), [[2, 0, 2, 0, 1], [6, 0, 2, 1, 1], [10, 0, 2, 1, 2], [12, 1.5, 1.5, 2, 0]]);
});

test("the way out of a wall is out of its house, whichever way round the house is listed", () => {
  const ring = [[0, 0], [10, 0], [10, 6], [0, 6]];
  for (const p of [ring, ring.toReversed()]) for (const { x, y, out: [e, n] } of wallsOf({ buildings: [{ p }] })) assert.ok(x + e < 0 || x + e > 10 || y + n < 0 || y + n > 6, `${x}, ${y} goes ${e}, ${n}`);
});

test("there is room for all of it wherever somebody is", () => {
  for (const p of PLACES) {
    const { w, h } = worlds[p], reach = FAR + STRAYS;
    for (const list of [nooks[p], wallsOf(worlds[p])]) {
      const counts = new Map(), CELL = 10;
      for (const s of list) for (let c = Math.floor((s.x - reach - s.half) / CELL); c <= (s.x + reach + s.half) / CELL; c++) for (let r = Math.floor((s.y - reach - s.half) / CELL); r <= (s.y + reach + s.half) / CELL; r++)
        if (c >= 0 && r >= 0 && c * CELL < w && r * CELL < h && Math.hypot(c * CELL - s.x, r * CELL - s.y) < reach + s.half) counts.set(c * 1e4 + r, (counts.get(c * 1e4 + r) ?? 0) + 1);
      assert.ok(Math.max(0, ...counts.values()) < ROOM - 200, `${Math.max(...counts.values())} in ${p}`);
    }
  }
});

test("only what has moved is sent to the graphics card again", async () => {
  const { createNooks } = await import("../site/src/draw/nooks.js"), nooks = createNooks(worlds.catford, { uStrong: { value: 1 }, uNight: { value: 0 } }), [seat] = worlds.catford.seats;
  const all = nooks.group.children.flatMap(({ geometry }) => Object.values(geometry.attributes).filter((a) => a.isInstancedBufferAttribute)), folk = [2, 4].map((d) => ({ x: seat.x + d, y: seat.y, r: 0.25 }));
  /** How many numbers are sent after a frame, as three.js does it: the ranges, or everything if there are none. */
  const sent = (...frame) => { const was = all.map((a) => a.version); nooks.lay(...frame); return all.reduce((n, a, i) => { const m = a.version === was[i] ? 0 : a.updateRanges.length ? a.updateRanges.reduce((k, r) => k + r.count, 0) : a.array.length; a.clearUpdateRanges(); return n + m; }, 0); };
  assert.ok(sent(seat.x, seat.y, 1.2, [], folk) > 500, "the place itself");
  assert.equal(sent(seat.x, seat.y, 1.2, [], folk), 0, "nothing has moved");
  const one = sent(seat.x, seat.y, 1.2, [], [folk[0], { ...folk[1], x: folk[1].x + 0.02 }]);
  assert.ok(one > 0 && one <= 10, `${one} for one of them`);
  assert.equal(sent(seat.x, seat.y, 99, [], folk), 0, "from high above there are none");
  assert.ok(sent(seat.x + 30, seat.y, 1.2, [], folk) > 100, "another place");
});
