import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { clearance, gap, roomFor, solidsOf } from "../site/src/sim/solid.js";
import { along, gait, keepOut, linesOf, stroll } from "../site/src/sim/strollers.js";
import { Body } from "../site/src/draw/body.js";

const world = loadPlace("catford"), solids = solidsOf(world), lines = linesOf(world), room = (x, y) => clearance(solids, x, y);

test("the lines people walk along are clear of everything that stands, of the main road and of the benches", () => {
  const reach = (x, y, p) => Math.min(...p.slice(1).map(([bx, by], i) => { const [ax, ay] = p[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));
  const mains = world.lines.filter(({ k, main }) => k === "road" && main);
  assert.ok(lines.reduce((s, l) => s + l.long, 0) > 1700, "both footways, most of the way");
  for (const line of lines) for (let u = 0; u < line.long; u += 0.5) {
    const { x, y } = along(line, u);
    assert.ok(roomFor(solids, x, y, 0.22), `something at ${x}, ${y}: ${JSON.stringify(solids.near(x, y).find((s) => gap(s, x, y)[0] < 0.22))}`);
    for (const { p, w } of mains) assert.ok(reach(x, y, p) > w / 2, `in the main road at ${x}, ${y}`);
    for (const s of world.seats) assert.ok(Math.hypot(s.x - x, s.y - y) > 1.4, `on a bench at ${x}, ${y}`);
  }
});

test("two people who meet go round each other, and round somebody who stands", () => {
  const line = lines.reduce((a, b) => (b.long > a.long ? b : a)), start = 60;
  const one = { line, u: start, dir: 1, speed: 1.3, aside: 0, stood: 0 }, two = { line, u: start + 14, dir: -1, speed: 1.2, aside: 0, stood: 0 };
  const at = (o) => { const { x, y } = along(line, o.u, o.aside); return { x, y, r: 0.24 }; };
  let least = Infinity;
  for (let t = 0; t < 20; t += 1 / 30) { const [p, q] = [at(one), at(two)]; stroll(one, 1 / 30, [q], room); stroll(two, 1 / 30, [p], room); least = Math.min(least, Math.hypot(p.x - q.x, p.y - q.y)); }
  assert.ok(least > 0.45, `they pass at ${least}`);
  assert.ok(one.u > start + 14 && two.u < start, "and both get by");
});

test("whoever cannot get by turns back, and nobody walks off the end", () => {
  const line = { p: [[0, 0], [0, 20]], at: [0, 20], long: 20 }, one = { line, u: 5, dir: 1, speed: 1.3, aside: 0, stood: 0 };
  for (let t = 0; t < 12; t += 1 / 30) stroll(one, 1 / 30, [{ x: 0, y: 10, r: 0.3 }], (x) => (Math.abs(x) < 0.01 ? 1 : 0));
  assert.equal(one.dir, -1);
  for (let t = 0; t < 30; t += 1 / 30) { stroll(one, 1 / 30, [], () => 1); assert.ok(one.u >= 0 && one.u <= 20); }
});

test("nobody goes through a pillar to get round somebody who stands beside it", () => {
  // The pillar at (761.8, 366.8), which leaves the line there a quarter of a metre.
  const line = lines.find(({ p }) => p.some(([x, y]) => Math.hypot(x - 761.8, y - 366.8) < 0.8)), n = line.p.findIndex(([x, y]) => Math.hypot(x - 761.8, y - 366.8) < 0.8), at = line.at[n], dir = line.p[n + 1][1] > line.p[n][1] ? 1 : -1;
  let near = 9, spots = 9, by = 0, all = 0, still = 0;
  for (let on = -3; on <= 4; on += 0.5) for (let a = -0.9; a <= 0.9; a += 0.15) for (const goes of [3, 99]) {
    const me = { ...along(line, at + on, a), r: 0.3 };
    if (room(me.x, me.y) < 0.3) continue;
    const one = { line, u: at - dir * 9, dir, speed: 1.3, aside: 0, stood: 0 }, q = along(line, one.u), body = new Body({}).place(q.x, -q.y, Math.atan2(q.dx * dir, q.dy * dir));
    for (let t = 0; t < 14; t += 1 / 30) {
      body.move(1 / 30, gait(one, stroll(one, 1 / 30, t < 6 + goes ? [me] : [], room), body.at));
      const s = along(line, one.u, one.aside), alone = room(body.at[0], -body.at[2]);
      spots = Math.min(spots, room(s.x, s.y));
      near = Math.min(near, alone);
      keepOut(solids, body.at);
      still = Math.max(still, 0.2 - room(body.at[0], -body.at[2]));
    }
    all++;
    by += dir * (one.u - at) > 5;
  }
  assert.ok(all > 60 && spots > 0.25 && near > 0.1 && still <= 0, `${all} ${spots} ${near} ${still}`);
  assert.ok(by > all * 0.6, `${by} of ${all} get by`);
});
