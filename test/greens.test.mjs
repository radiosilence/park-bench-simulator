import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { fenced, heightAt, GROUND } from "../site/src/sim/world.js";
import { GREENS } from "../pipeline/greens.mjs";

const world = loadPlace("catford"), seat = (id) => world.seats.find((s) => s.id === id);

test("every green says how what stands round it is known", () => {
  for (const g of GREENS) {
    assert.ok(["rail", "brick"].includes(g.edge), `${g.way}`);
    assert.ok(["photo", "scan", "map", "guess"].includes(g.why), `${g.way}`);
    assert.equal(!g.source, g.why === "guess", `${g.way} names a source if and only if it has one`);
  }
  assert.ok(world.rails.some((r) => r.guess) && world.rails.some((r) => !r.guess), "the data keeps the guesses apart");
});

test("railings are thin, low, and clear of the benches", () => {
  for (const { h, p } of world.rails) { assert.ok(h > 0.4 && h < 1.2); assert.ok(p.length > 1); }
  for (const s of world.seats) assert.ok(!fenced(world, s.x, s.y, 0.4), `seat ${s.id} is in a railing`);
});

test("benches face each other across the paving on the greens", () => {
  for (const [a, b] of [...GREENS.filter((g) => g.pair).map((g) => g.pair), [5000000000000, 5000000000001]]) {
    const [p, q] = [seat(a), seat(b)], f = (p.f * Math.PI) / 180, far = Math.hypot(q.x - p.x, q.y - p.y);
    assert.ok(far > 2 && far < 4);
    assert.ok(((q.x - p.x) * Math.sin(f) + (q.y - p.y) * Math.cos(f)) / far > 0.99, `${a} looks at ${b}`);
    assert.ok(Math.abs(((p.f - q.f + 540) % 360)) < 1, `${b} looks back`);
  }
});

test("a green with benches has a way in", () => {
  for (const { p } of world.rails.filter((r) => r.k === "rail" && world.seats.some((s) => Math.hypot(s.x - r.p[0][0], s.y - r.p[0][1]) < 40)))
    if (p.length > 3) { const gap = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]); assert.ok(gap < 0.05 || gap > 1.4, `${gap}`); }
  const [a] = [seat(5000000000000)], ring = world.rails.find((r) => r.k === "rail" && r.p.length > 3 && r.p.some(([x, y]) => Math.hypot(x - a.x, y - a.y) < 14));
  assert.ok(Math.hypot(ring.p[0][0] - ring.p.at(-1)[0], ring.p[0][1] - ring.p.at(-1)[1]) > 1.4);
});

test("a raised bed is raised", () => {
  for (const { p, h } of world.beds) {
    const x = p.slice(1).reduce((s, q) => s + q[0], 0) / (p.length - 1), y = p.slice(1).reduce((s, q) => s + q[1], 0) / (p.length - 1), rise = heightAt(world, x, y, GROUND) - heightAt(world, Math.min(...p.map((q) => q[0])) - 2, y, GROUND);
    assert.ok(rise > h - 0.3 && rise < h + 0.3, `${rise}`);
  }
});

test("seats that were there before keep their numbers, and the new ones never open an afternoon", () => {
  assert.equal(world.seats[72].id, 4000000000022);
  assert.deepEqual(world.seats.slice(88).map((s) => s.id), [4000000000021, 4000000000023, 4000000000028, 5000000000000, 5000000000001]);
  assert.deepEqual(world.avoid, [88, 89, 90, 91, 92]);
});
