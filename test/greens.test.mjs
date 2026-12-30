import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { fenced, heightAt, GROUND } from "../site/src/sim/world.js";
import { wayTo } from "../site/src/sim/gates.js";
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
  for (const [a, b] of [...GREENS.flatMap((g) => (g.bays ?? []).map((b) => b.pair))]) {
    const [p, q] = [seat(a), seat(b)], f = (p.f * Math.PI) / 180, far = Math.hypot(q.x - p.x, q.y - p.y);
    assert.ok(far > 2.5 && far < 5.5);
    assert.ok(((q.x - p.x) * Math.sin(f) + (q.y - p.y) * Math.cos(f)) / far > 0.98, `${a} looks at ${b}`);
    assert.ok(Math.abs(((p.f - q.f + 540) % 360)) < 1, `${b} looks back`);
  }
});

test("a green with benches has a way in", () => {
  for (const { p } of world.rails.filter((r) => r.k === "rail" && world.seats.some((s) => Math.hypot(s.x - r.p[0][0], s.y - r.p[0][1]) < 40)))
    if (p.length > 3) { const gap = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]); assert.ok(gap < 0.05 || gap > 1.3, `${gap}`); }
});

test("each bay has its benches, its gate and its bin on the paving, inside the railing", () => {
  const within = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
  const bays = GREENS.flatMap((g) => g.bays ?? []);
  assert.equal(world.pads.length, bays.length);
  bays.forEach(({ pair, bin }, i) => {
    const pad = world.pads[i], on = pair.map(seat);
    for (const s of on) { assert.equal(s.make, "plank"); assert.ok(within([s.x, s.y], pad), `${s.id} is on the paving`); }
    const its = world.bins.find((b) => within([b.x, b.y], pad)), gate = world.gates.find((g) => within(g.in, pad));
    assert.ok(its && gate && !gate.shut, `${pair}`);
    const [near, far] = [on[bin], on[1 - bin]].map((s) => Math.hypot(s.x - its.x, s.y - its.y));
    assert.ok(near < far && near > 1.3, "the bin is by the end of its bench and not on it");
    for (const s of on) assert.ok(wayTo(world, gate.out, [s.x, s.y], 12), "the gate is the way to it");
  });
});

test("a raised bed is raised", () => {
  for (const { p, h } of world.beds) {
    const x = p.slice(1).reduce((s, q) => s + q[0], 0) / (p.length - 1), y = p.slice(1).reduce((s, q) => s + q[1], 0) / (p.length - 1), rise = heightAt(world, x, y, GROUND) - heightAt(world, Math.min(...p.map((q) => q[0])) - 2, y, GROUND);
    assert.ok(rise > h - 0.3 && rise < h + 0.3, `${rise}`);
  }
});

test("seats that were there before keep their numbers, and the new ones never open an afternoon", () => {
  assert.equal(world.seats[72].id, 4000000000022);
  assert.deepEqual(world.seats.slice(88).map((s) => s.id), [4000000000021, 4000000000023, 4000000000028, 5000000000000, 5000000000001, 5000000000002, 5000000000003, 5000000000010]);
  assert.deepEqual(world.avoid, [88, 89, 90, 91, 92, 93, 94, 95]);
});
