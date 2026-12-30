import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { gap, roomFor, solidsOf } from "../site/src/sim/solid.js";
import { createWalker, WIDE } from "../site/src/sim/walk.js";
import { gripOn, landed, LANDING, lasts, onRoad, onWay, overBy } from "../site/src/sim/over.js";

const worlds = Object.fromEntries(["park", "catford"].map((place) => [place, loadPlace(place)]));
/** Somebody facing a fence from both sides of it, every half metre along. */
function* along(world) {
  for (const { h = 1, rail = 0, hedge, k, p } of world.fences) for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay);
    for (let d = 0.25; d < l; d += 0.5) for (const side of [1, -1]) {
      const n = [((by - ay) / l) * side, (-(bx - ax) / l) * side], me = { x: ax + ((bx - ax) * d) / l - n[0] * 0.6, y: ay + ((by - ay) * d) / l - n[1] * 0.6 };
      if (roomFor(solidsOf(world), me.x, me.y, WIDE)) yield { me, n, yaw: (Math.atan2(...n) * 180) / Math.PI, high: h + rail, hedge, k };
    }
  }
}

test("a fence that is offered can be got over, and what is behind it stood on and walked away from", () => {
  const tally = {};
  for (const [place, world] of Object.entries(worlds)) for (const { me, n, yaw, high, hedge, k } of along(world)) {
    const solids = solidsOf(world), way = overBy(world, solids, me, yaw), name = `${k ?? "wall"} of ${high} m at ${me.x.toFixed(1)}, ${me.y.toFixed(1)} in ${place}`;
    const kind = (tally[k ?? "wall"] ??= { all: 0, over: 0 });
    if (high <= 1.16 && !hedge) kind.all++;
    if (!way) continue;
    kind.over++;
    const [x, y] = way.to;
    assert.ok(way.high <= 1.16, `${name} is too high`);
    assert.ok(roomFor(solids, x, y, WIDE), `${name}: no room behind it`);
    assert.ok(!onRoad(world, x, y), `${name} ends on the road`);
    assert.ok((x - way.at[0]) * n[0] + (y - way.at[1]) * n[1] > WIDE, `${name} is behind them`);
    // One of the ways on is open, for as far as a few steps.
    assert.ok([0, 45, -45, 90, -90, 135, -135].some((turn) => { const on = createWalker(world, solids, { x, y }); for (let t = 0; t < 1.6; t += 0.1) on.go(0.1, { ahead: 1, yaw: yaw + turn }); return Math.hypot(on.x - x, on.y - y) > 1.4; }), `${name}: nowhere to walk to`);
    const [gx, gy] = gripOn(way, 1);
    assert.ok(Math.abs(gap(way.s, gx, gy)[0] + way.s.r) < 0.01 && Math.hypot(gx - way.at[0], gy - way.at[1]) < 0.5, `${name}: the hand is on it`);
  }
  assert.ok(tally.rail.over / tally.rail.all > 0.8 && tally.wall.over / tally.wall.all > 0.6, JSON.stringify(tally));
});
test("nobody gets over what is tall, what is not faced or what is out of reach", () => {
  const { catford } = worlds, solids = solidsOf(catford);
  const tall = catford.fences.filter(({ h = 1, rail = 0 }) => h + rail > 1.2), low = catford.fences.filter(({ k }) => k === "rail");
  assert.ok(tall.length > 5 && low.length > 5);
  let turned = 0;
  for (const { me, n, yaw, high } of along({ ...catford, fences: low })) {
    assert.ok(high < 1.16);
    if (!overBy(catford, solids, me, yaw)) continue;
    const away = overBy(catford, solids, me, yaw + 180), far = overBy(catford, solids, { x: me.x - n[0] * 2.4, y: me.y - n[1] * 2.4 }, yaw);
    assert.ok(!away || (away.at[0] - me.x) * n[0] + (away.at[1] - me.y) * n[1] < 0);
    assert.ok(!far || Math.hypot(far.at[0] - me.x + n[0] * 2.4, far.at[1] - me.y + n[1] * 2.4) < 1.3);
    if (++turned > 300) break;
  }
  assert.ok(turned > 300);
});
test("somebody in the way behind it is waited for", () => {
  const { catford } = worlds, solids = solidsOf(catford);
  for (const { me, yaw } of along({ ...catford, fences: catford.fences.filter(({ k }) => k === "rail") })) {
    const way = overBy(catford, solids, me, yaw);
    if (!way) continue;
    const crowd = [0.3, 0.7, 1.1, 1.5].map((d) => ({ x: way.at[0] + way.n[0] * d, y: way.at[1] + way.n[1] * d, r: 0.24 }));
    return assert.equal(overBy(catford, solids, me, yaw, crowd), null);
  }
});
test("the way over begins where they stand, ends where they land, and takes about a second", () => {
  const start = [0, 0], from = [0, 0.4], to = [0, 1.4];
  for (const by of ["hop", "hand"]) for (const calm of [false, true]) {
    const way = { by, from, to }, first = onWay(way, start, 0, calm), last = onWay(way, start, 1, calm);
    assert.deepEqual([first.at, last.at], [start, to]);
    for (const k of ["lift", "nod", "hand"]) assert.ok(Math.abs(first[k]) < 0.02 && Math.abs(last[k]) < 0.05, `${k} of a ${by}`);
    let was = first;
    for (let k = 0.02; k <= 1; k += 0.02) { const now = onWay(way, start, k, calm); assert.ok(Math.abs(now.lift - was.lift) < 0.06 && now.at[1] >= was.at[1], "no jolt"); was = now; }
    assert.ok(onWay(way, start, 0.65, calm).lift > 0.05, "up in the middle");
    assert.equal(Math.max(...[0.3, 0.45, 0.6].map((k) => onWay(way, start, k, calm).hand)) > 0.9, by === "hand");
  }
  const slow = lasts({ by: "hand" }, 0, false);
  assert.ok(slow + LANDING > 0.9 && slow + LANDING < 1.3 && lasts({ by: "hand" }, 2.5, false) < slow && lasts({ by: "hand" }, 0, true) < 0.5);
  assert.ok(landed(LANDING / 4, "hand") < -0.1 && Math.abs(landed(LANDING, "hand")) < 1e-9);
});
