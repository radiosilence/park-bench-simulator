import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt } from "../site/src/sim/world.js";
import { createSolids, roomFor, gap, FEET, PARTS } from "../site/src/sim/solid.js";
import { createWalker, upFrom, seatBy, doorBy, WIDE, SPEED } from "../site/src/sim/walk.js";
import { streetOf } from "./street.mjs";
import { sideOf, twoWay } from "../site/src/sim/sides.js";
import { createAfternoon, PACES } from "../site/src/sim/afternoon.js";
import { createRound, checkedRound } from "../site/src/sim/round.js";
import { isLit } from "../site/src/sim/hours.js";
import { SETTLE, COUNTERS } from "../site/src/sim/things.js";

const PLACES = ["catford", "park"], worlds = Object.fromEntries(PLACES.map((p) => [p, loadPlace(p)])), solids = Object.fromEntries(PLACES.map((p) => [p, createSolids(worlds[p])]));
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test("everything that is drawn standing on the ground has a size, or is said to have none", () => {
  const { street, north, south } = worlds.catford;
  for (const { k } of [...street, ...north.kerb]) assert.ok(Object.hasOwn(FEET, k), `${k} has no size in FEET of sim/solid.js`);
  for (const part of [...Object.keys(north), ...Object.keys(south)]) assert.ok(Object.hasOwn(PARTS, part), `${part} is not in PARTS of sim/solid.js`);
});

test("a shape says how far off it is and the way out of it", () => {
  const wall = { a: [0, 0], b: [10, 0], r: 0.1 }, box = { x: 0, y: 0, f: 90, w: 4, d: 2 }, near = (got, want) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-9, `${got}`));
  near(gap(wall, 5, 1), [0.9, 0, 1]);
  near(gap(wall, 12, 0), [1.9, 1, 0]);
  near(gap({ x: 0, y: 0, r: 1 }, 0, -3), [2, 0, -1]);
  // Looking east, it is four metres from north to south and two from east to west.
  near(gap(box, 3, 0), [2, 1, 0]);
  near(gap(box, 0, 1.8), [-0.2, 0, 1]);
});

/** Which way to go from anywhere to one place, in squares of `size` metres, as somebody who keeps clear of things would. */
function routes(place, to, size = 0.4) {
  const { w, h } = worlds[place], W = Math.floor(w / size), H = Math.floor(h / size), next = new Int32Array(W * H).fill(-1), at = ([x, y]) => Math.floor(y / size) * W + Math.floor(x / size), mid = (i) => [((i % W) + 0.5) * size, (Math.floor(i / W) + 0.5) * size];
  const start = at(to), queue = [start];
  next[start] = start;
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n], c = i % W, r = (i / W) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = c + a, v = r + b, j = v * W + u;
      if (u * size < 28 || v * size < 28 || u > W - 28 / size || v > H - 28 / size || next[j] !== -1) continue;
      next[j] = roomFor(solids[place], ...mid(j), WIDE + 0.03) ? i : -2;
      if (next[j] === i) queue.push(j);
    }
  }
  return { from: (p) => { let i = at(p); if (next[i] < 0) return null; const way = []; while (i !== start) way.push(mid((i = next[i]))); return way; } };
}
/** The same for the few places that the squares are too coarse for, over a few metres. */
function threaded(place, from, reached, size = 0.1) {
  const key = (c, r) => c * 1e6 + r, by = new Map(), c0 = Math.round(from[0] / size), r0 = Math.round(from[1] / size), queue = [[c0, r0]];
  by.set(key(c0, r0), null);
  for (let n = 0; n < queue.length; n++) {
    const [c, r] = queue[n], p = [c * size, r * size];
    if (reached(p)) { const way = []; for (let q = [c, r]; q; q = by.get(key(...q))) way.unshift([q[0] * size, q[1] * size]); return way; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = c + a, v = r + b; if (Math.abs(u - c0) * size > 25 || Math.abs(v - r0) * size > 25 || by.has(key(u, v)) || !roomFor(solids[place], u * size, v * size, WIDE + 0.01)) continue; by.set(key(u, v), [c, r]); queue.push([u, v]); }
  }
  return null;
}
/** A way with its corners cut, as anybody would who can see where they are going. */
function taut(place, way) {
  const open = ([ax, ay], [bx, by]) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.2); for (let i = 1; i < n; i++) if (!roomFor(solids[place], ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, WIDE)) return false; return true; }, out = [way[0]];
  for (let i = 0; i < way.length - 1; ) { let far = i + 1; for (let step = 64; step >= 1; step /= 2) while (far + step < way.length && open(way[i], way[far + step])) far += step; out.push(way[(i = far)]); }
  return out;
}
/** Walks a walker along a way, `dt` seconds to a frame. Says where they gave up, or nothing. */
function follow(me, way, dt, place) {
  let k = 0, still = 0;
  while (k < way.length) {
    const [x, y] = way[k], d = Math.hypot(x - me.x, y - me.y);
    if (d < 0.22) { k++; continue; }
    const was = [me.x, me.y];
    me.go(dt, { ahead: Math.min(1, d / (SPEED.brisk * dt)), yaw: (Math.atan2(x - me.x, y - me.y) * 180) / Math.PI, brisk: true });
    assert.ok(solids[place].near(me.x, me.y).every((s) => gap(s, me.x, me.y)[0] > WIDE - 0.05), `in something at ${me.x.toFixed(2)}, ${me.y.toFixed(2)}`);
    still = Math.hypot(me.x - was[0], me.y - was[1]) < 0.004 ? still + 1 : 0;
    if (still > 20) return `${me.x.toFixed(1)}, ${me.y.toFixed(1)}`;
  }
  return null;
}

for (const place of PLACES) test(`every bench in ${place} can be walked to from every other, ten frames a second`, () => {
  const world = worlds[place], hub = place === "catford" ? 70 : 20, spot = (i) => { const p = upFrom(solids[place], world.seats[i]); return [p.x, p.y]; }, map = routes(place, spot(hub)), ways = new Map();
  world.seats.forEach((_, i) => {
    let way = map.from(spot(i));
    if (!way) { const out = threaded(place, spot(i), (p) => map.from(p)); assert.ok(out, `bench ${i} is shut in`); way = [...out, ...map.from(out.at(-1))]; }
    ways.set(i, [spot(i), ...way]);
  });
  // Whether a bench is walked to or picked from above, it takes about as long.
  const { walk } = createAfternoon(world, { y: 2026, m: 10, d: 1 }), costs = [...ways].filter(([i]) => i !== hub).map(([i, way]) => { const p = taut(place, way); return [p.slice(1).reduce((sum, [x, y], k) => sum + Math.hypot(x - p[k][0], y - p[k][1]) / PACES, 0), walk(i, hub), i]; });
  for (const [foot, above, i] of costs) assert.ok(Math.abs(foot - above) < 3, `bench ${i}: ${foot.toFixed(1)} minutes on foot and ${above} from above`);
  const [foot, above] = [0, 1].map((k) => costs.reduce((sum, c) => sum + c[k], 0));
  assert.ok(Math.abs(foot / above - 1) < 0.15, `${foot.toFixed(0)} minutes on foot and ${above} from above`);
  // Each bench to the one in the middle and back is a way from every one to every other.
  for (const [i, way] of ways) for (const there of [way, way.toReversed()]) {
    const me = createWalker(world, solids[place], { x: there[0][0], y: there[0][1] }), stuck = follow(me, there, 0.1, place);
    assert.equal(stuck, null, `bench ${i}, ${there === way ? "going" : "coming"}`);
  }
});

test("nobody gets into anything, however they blunder and however slow the frames", () => {
  for (const place of PLACES) {
    const world = worlds[place], rnd = random(7);
    for (let i = 0; i < world.seats.length; i += 3) {
      const me = createWalker(world, solids[place], upFrom(solids[place], world.seats[i]));
      let yaw = rnd() * 360, went = 0;
      for (let n = 0; n < 240; n++) {
        const dt = [1 / 60, 0.05, 0.1, 0.25][n % 4], x = me.x, y = me.y;
        if (rnd() < 0.04) yaw = rnd() * 360;
        me.go(dt, { ahead: 1, right: rnd() < 0.3 ? 1 : 0, yaw, brisk: rnd() < 0.7 });
        const by = Math.min(...solids[place].near(me.x, me.y).map((s) => gap(s, me.x, me.y)[0]), 9), d = Math.hypot(me.x - x, me.y - y);
        assert.ok(by > WIDE - 0.05, `${place} ${i}: ${by.toFixed(3)} m at ${me.x.toFixed(2)}, ${me.y.toFixed(2)}`);
        assert.ok(d < SPEED.brisk * dt + 0.12, "nobody is thrown");
        went += d;
      }
      assert.ok(went > 4, `${place} ${i}: ${went.toFixed(1)} m`);
    }
  }
});

test("somebody who walks into a wall aslant goes along it, and one who walks off the place slows to a stand", () => {
  const world = { w: 200, h: 200, field: new Float32Array(200 * 200 * 4) }, wall = { near: () => [{ a: [100, 0], b: [100, 200], r: 0.1 }] };
  const me = createWalker(world, wall, { x: 99, y: 50 });
  for (let i = 0; i < 40; i++) me.go(0.1, { ahead: 1, yaw: 45 });
  assert.ok(me.x < 99.7 && me.y > 53.2, `${me.x}, ${me.y}`);
  const out = createWalker(world, { near: () => [] }, { x: 170, y: 100 });
  for (let i = 0; i < 600; i++) out.go(0.1, { ahead: 1, yaw: 90, brisk: true });
  assert.ok(out.x > 180 && out.x < 187 && out.held && out.speed < 0.1, `${out.x}`);
  out.go(0.5, { ahead: 1, yaw: 270 });
  assert.ok(out.speed > 1, "and can turn back");
});

const world = worlds.catford, street = () => { const { roads } = streetOf(world), { advance } = roads; let t = 720; roads.clock(t); roads.advance(0); return Object.assign(roads, { advance(dt) { roads.clock(t += dt / 60); advance(dt); } }); }, TICK = 0.05;
/** How near any vehicle's own body is to somebody. */
const nearest = (roads, me) => Math.min(9, ...roads.shapes(me.x, me.y).filter((s) => s.d > 4 && s.w > 1.8 && (s.d === 4.2 || s.d === 10.6)).map((s) => gap(s, me.x, me.y)[0]));

test("traffic stops for somebody standing in the road, says so after a while, and goes on when they have gone", () => {
  const roads = street(), [x, y] = roads.on(roads.lanes[0], roads.lanes[0].length / 2), me = createWalker(world, solids.catford, { x, y });
  let horns = 0, least = 9;
  for (let i = 0; i < 90 / TICK; i++) { roads.see(me); roads.advance(TICK); horns += roads.heard().length; if (i > 40) least = Math.min(least, nearest(roads, me)); }
  assert.ok(least > 0.5 && least < 3, `${least}`);
  assert.ok(horns > 1 && horns < 14, `${horns}`);
  roads.see(null);
  for (let i = 0; i < 20 / TICK; i++) roads.advance(TICK);
  assert.ok(roads.lanes[0].traffic.some((v) => v.speed > 4));
});

test("nobody is run over, wherever and whenever they cross", () => {
  const roads = street(), rnd = random(3), lane = roads.lanes[0];
  let crossed = 0;
  for (let n = 0; n < 60; n++) {
    const s = 120 + rnd() * (lane.length - 240), [x, y] = roads.on(lane, s), [u, v] = roads.on(lane, s + 1), yaw = (Math.atan2(u - x, v - y) * 180) / Math.PI, side = rnd() < 0.5 ? 1 : -1, a = ((yaw - 90 * side) * Math.PI) / 180;
    const from = { x: x - Math.sin(a) * 6, y: y - Math.cos(a) * 6 };
    if (from.x < 30 || from.y < 30 || from.x > world.w - 30 || from.y > world.h - 30 || !roomFor(solids.catford, from.x, from.y, WIDE) || roads.shapes(from.x, from.y).some((s) => gap(s, from.x, from.y)[0] < WIDE)) continue;
    const me = createWalker(world, solids.catford, from);
    for (let i = 0; i < 25 / TICK; i++) {
      roads.see(me); roads.advance(TICK);
      const x0 = me.x, y0 = me.y;
      me.go(TICK, { ahead: 1, yaw: (a * 180) / Math.PI, brisk: rnd() < 0.5 }, roads.shapes(me.x, me.y));
      const by = nearest(roads, me);
      assert.ok(by > WIDE - 0.1, `${n}: ${by.toFixed(2)} m`);
      assert.ok(Math.hypot(me.x - x0, me.y - y0) < 0.3, "nobody is pushed along");
      if (Math.hypot(me.x - from.x, me.y - from.y) > 11) { crossed++; break; }
    }
  }
  assert.ok(crossed > 15, `${crossed} got over`);
});

test("everybody stops for whoever waits at a crossing with stripes, and none of them does so for ever", () => {
  const roads = street(), all = world.crossings;
  assert.equal(all.length, 1);
  for (const { a, b, wide } of all) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), who = { x: a[0] - ((b[0] - a[0]) / l) * 0.8, y: a[1] - ((b[1] - a[1]) / l) * 0.8 };
    assert.ok(l > 8 && l < 20 && wide > 2 && wide < 5, `${l}, ${wide}`);
    let clear = 0;
    for (let i = 0; i < 40 / TICK; i++) {
      roads.see(who); roads.advance(TICK);
      if (roads.clear) clear += TICK;
      if (i * TICK > 6 && i * TICK < 12) for (const lane of roads.lanes) for (const v of lane.traffic) { const p = roads.place(lane, v); if (Math.hypot(p.x - (a[0] + b[0]) / 2, p.y - (a[1] + b[1]) / 2) < 6) assert.ok(v.speed < 0.3, "over the crossing"); }
    }
    assert.ok(clear > 10 && clear < 16, `${clear}`);
    roads.see(null);
  }
});

test("the traffic stops at every crossing with stripes that is in use, in each lane", () => {
  const [one] = world.crossings, half = [(one.b[0] - one.a[0]) / 2, (one.b[1] - one.a[1]) / 2], [lane] = street().lanes, at = street().along(lane, one.a[0] + half[0], one.a[1] + half[1]).s;
  const [x, y] = street().on(lane, at + 60), two = { ...one, a: [x - half[0], y - half[1]], b: [x + half[0], y + half[1]] };
  const { roads } = streetOf({ ...world, crossings: [one, two] }), by = ({ a, b }) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0] - ((b[0] - a[0]) / l) * 0.75, y: a[1] - ((b[1] - a[1]) / l) * 0.75, waits: true }; };
  let t = 720, over = [0, 0];
  const run = (seconds, each) => { for (let i = 0; i < seconds / TICK; i++) { roads.clock(t += TICK / 60); roads.advance(TICK); each?.(i * TICK); } };
  /** How many go over either of them in a minute, from when those who were too near to stop have gone. */
  const passed = () => { over = [0, 0]; const was = new Map(); run(60, (s) => { for (const l of roads.lanes) [one, two].forEach(({ a, b }, k) => { const c = roads.along(l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (c && Math.abs(c.left) < 6) for (const v of l.traffic) { const key = `${v.id} ${k}`; if (s > 6 && was.get(key) < c.s && v.s >= c.s) over[k]++; was.set(key, v.s); } }); }); return over; };
  roads.clock(t); roads.advance(0);
  const free = passed();
  assert.ok(free[0] > 1 && free[1] > 1, `${free}`);
  roads.meet([by(one), by(two)]);
  assert.deepEqual(passed(), [0, 0]);
  roads.see(by(one)); roads.meet([by(two)]);
  run(4);
  for (const l of roads.lanes) for (const { a, b } of [one, two]) { const c = roads.along(l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (c && Math.abs(c.left) < 4) assert.ok(l.lines.some((s) => s < c.s && s > c.s - 5), "a line before each"); }
  roads.see(null); roads.meet([]);
  run(1);
  assert.ok(!roads.clear);
});

test("a bench can be sat down on by whoever walks up to it, on the side they come from", () => {
  for (const place of PLACES) worlds[place].seats.forEach((own, i) => {
    for (const side of twoWay(own) ? [0, 1] : [0]) {
      const seat = sideOf(own, side), p = upFrom(solids[place], seat), found = seatBy(worlds[place], p, (Math.atan2(seat.x - p.x, seat.y - p.y) * 180) / Math.PI, { sideOf, twoWay });
      assert.ok(found, `${place} ${i} from ${Math.hypot(p.x - seat.x, p.y - seat.y).toFixed(1)} m`);
      if (Math.hypot(p.x - seat.x, p.y - seat.y) < 1) assert.equal(found.seat, i);
    }
  });
});

const sitting = () => { const round = createRound(createAfternoon(worlds.park, { y: 2026, m: 10, d: 1 })); round.takeOut("tea"); for (let i = 0; i < 40; i++) round.pass((SETTLE + 6) / 40); return round; };

test("time on foot goes by, is worth nothing and costs nothing else", () => {
  const round = sitting(), { state } = round, { t, well, gone } = state;
  assert.ok(well > 0);
  state.chill = 2;
  assert.ok(round.getUp({ x: 1, y: 2 }));
  assert.ok(!round.getUp({ x: 1, y: 2 }) && !round.takeOut("tea") && !round.shuffle() && state.bag.tea, "what was out is back in the bag");
  for (let i = 0; i < 40; i++) round.pass(0.2);
  assert.ok(Math.abs(state.t - t - 8) < 1e-6 && Math.abs(state.gone - gone - 8) < 1e-6);
  assert.equal(state.well, well);
  assert.equal(state.chill, 0, "nobody walking is cold");
  assert.equal(state.strip.filter((s) => s === "walk").length, 8);
});

test("back on the same bench it goes on as it was, and another begins afresh", () => {
  const round = sitting(), { state } = round, { settled, seat, here } = state;
  round.getUp({ x: 1, y: 2 });
  round.pass(2);
  assert.ok(round.sitDown(seat, { end: 1 }));
  assert.deepEqual([state.settled, state.here, state.afoot, state.end], [settled, here, null, 1]);
  assert.ok(!round.sitDown(seat), "nobody sits down twice");
  round.getUp({ x: 1, y: 2 });
  const t = state.t, next = (seat + 1) % worlds.park.seats.length;
  assert.ok(round.sitDown(next, { end: 0 }));
  assert.deepEqual([state.seat, state.t, state.settled, state.here, state.afoot], [next, t, 0, 0, null]);
  assert.equal(state.log.at(-1).type, "sit");
});

test("a bench picked from above while on foot is as far as it is from there, and the one that was left can be picked", () => {
  const round = sitting(), { state } = round, { seat } = state, own = worlds.park.seats[seat];
  assert.ok(!round.walkTo(seat));
  round.getUp({ x: own.x, y: own.y });
  Object.assign(state.afoot, { x: own.x + 320, y: own.y });
  const { t } = state;
  assert.ok(round.walkTo(seat));
  assert.equal(state.t - t, 5);
});

test("a day on foot ends at dawn, and one broken off begins again from the bench that was left", () => {
  const round = sitting(), { state } = round, { seat } = state;
  round.getUp({ x: 1, y: 2 });
  const kept = checkedRound(round.keep()), again = createRound(round.afternoon, undefined, kept);
  assert.ok(again.resumed && again.state.seat === seat && !again.state.afoot);
  for (let i = 0; i < 4 && !state.over; i++) round.pass(1500);
  assert.equal(state.over, "dawn");
});

test("a door is gone in by from in front of it, looking at it", () => {
  const door = { x: 10, y: 10, f: 90, does: "shop" }, doors = [door, { ...door, y: 14 }];
  assert.equal(doorBy({ doors }, { x: 11, y: 10 }, 270), door);
  assert.equal(doorBy({ doors }, { x: 11, y: 13.8 }, 250), doors[1], "the nearer of two");
  for (const [x, yaw] of [[11, 90], [9, 90], [13, 270]]) assert.ok(!doorBy({ doors }, { x, y: 10 }, yaw), "looking away, from inside, from too far");
  assert.ok(!doorBy(worlds.park, { x: 11, y: 10 }, 270), "a place need have none");
});
test("the door of a shop is at its front, and can be walked up to", () => {
  const { catford } = worlds;
  assert.ok(catford.doors.length);
  for (const door of catford.doors) {
    const shop = catford.shops.find((s) => s.room === door.does && Math.hypot(s.door.x - door.x, s.door.y - door.y) < 1), a = (door.f * Math.PI) / 180;
    assert.ok(shop && COUNTERS[shop.room]);
    assert.ok(shop.hours?.always || (isLit(shop, 900) && isLit(shop, { chicken: 1500, cafe: 1080 }[shop.room] ?? 1300) && !isLit(shop, 1700)), "open late, and not all night");
    for (const far of [0.4, 0.8, 1.6, 2.2]) {
      const at = { x: door.x + Math.sin(a) * far, y: door.y + Math.cos(a) * far };
      assert.ok(roomFor(solids.catford, at.x, at.y, WIDE), `${far} m in front of ${shop.sign.says?.[0][0] ?? shop.trade} (${door.x}, ${door.y}) facing ${door.f}`);
      assert.equal(doorBy(catford, at, door.f + 180), door);
    }
  }
});
