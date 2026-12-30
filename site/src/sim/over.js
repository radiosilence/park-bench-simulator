import { heightAt } from "./world.js";
import { gap, roomFor } from "./solid.js";
import { WIDE } from "./walk.js";

// Getting over a low fence. How high it is decides how: a hop, a hand on the top and over, or not at all.
const HOP = 0.55, HAND = 1.16, HEDGE = 0.7; // metres: up to a knee, up to a waist, and the most hedge that anybody would jump, since it holds no hand
const REACH = 1.3, SQUARE = 0.62, STANDS = 0.36, DROP = 0.9; // how far off a fence is offered, how squarely it is faced (as a cosine), how near to it the feet are as it is taken, and how far down the other side may be
const LANDS = [0.5, 0.65, 0.8, 1.0, 1.25], STEP = 0.4, ENOUGH = 6; // metres past it where the feet may come down; and somebody can walk on who can get this far from there

const BAR = 0.11, SPAN = 2.4; // metres between bars, and between posts
/** How a railing `l` metres long is divided: into `spans` between posts, each `span` long, with bars `pitch` apart. A `leaf` of a gate is all one. */
export function spacing(l, leaf = false) { const spans = leaf ? 1 : Math.max(1, Math.round(l / SPAN)), span = l / spans; return { spans, span, pitch: span / Math.max(1, Math.round(span / BAR)) }; }

/** Whether a place is on the carriageway of a road. */
export function onRoad({ lines = [] }, x, y, room = 0) {
  return lines.some(({ k, p, w }) => (k === "road" || k === "service") && p.some(([bx, by], i) => {
    if (!i) return false;
    const [ax, ay] = p[i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y) < w / 2 + room;
  }));
}

const known = new WeakMap();
/** Whether somebody put down at a place could walk `ENOUGH` metres away from it. */
function leads(world, solids, x, y) {
  if (!known.has(solids)) known.set(solids, new Map());
  const memo = known.get(solids), key = `${Math.round(x * 2)},${Math.round(y * 2)}`;
  if (memo.has(key)) return memo.get(key);
  const seen = new Set(["0,0"]), queue = [[0, 0]];
  let out = false;
  while (queue.length && !out) {
    const [i, j] = queue.shift();
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + u, b = j + v, k = `${a},${b}`;
      if (seen.has(k)) continue;
      seen.add(k);
      // Halfway too, so that nobody gets through a railing between two steps.
      if (!roomFor(solids, x + a * STEP, y + b * STEP, WIDE) || !roomFor(solids, x + (i + u / 2) * STEP, y + (j + v / 2) * STEP, WIDE - 0.02)) continue;
      if (Math.hypot(a, b) * STEP > ENOUGH) { out = true; break; }
      queue.push([a, b]);
    }
  }
  memo.set(key, out);
  return out;
}

/**
 * The fence that somebody at a place and looking `yaw` degrees could get over, or nothing: { by: "hop" or "hand", high, from, at, to },
 * where `from` is the place to go up from, `at` the one on the fence and `to` the one to come down at, each [x, y], `s` is its shape from sim/solid.js and `n` the way over it. `movers` are in the way as they are for a walk.
 */
export function overBy(world, solids, { x, y }, yaw, movers = []) {
  const a = (yaw * Math.PI) / 180, u = Math.sin(a), v = Math.cos(a), low = (s) => s.a && s.high && s.high <= (s.hedge ? HEDGE : HAND);
  let best = null;
  for (const s of new Set([...solids.near(x, y), ...solids.near(x + u * 0.8, y + v * 0.8)])) {
    if (!low(s)) continue;
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = Math.hypot(dx, dy), across = u * dy - v * dx;
    if (l < 0.05 || Math.abs(across) / l < SQUARE) continue;
    const far = ((s.a[0] - x) * dy - (s.a[1] - y) * dx) / across, along = ((s.a[0] - x) * v - (s.a[1] - y) * u) / across;
    if (far > 0 && far < REACH && along >= 0 && along <= 1 && (!best || far < best.far)) { const side = Math.sign(across); best = { s, far, n: [(dy / l) * side, (-dx / l) * side] }; }
  }
  if (!best) return null;
  const { s, far, n } = best, at = [x + u * far, y + v * far], from = [at[0] - n[0] * STANDS, at[1] - n[1] * STANDS];
  let { high } = s;
  /** Room for somebody on the way past, but for what is low enough to go over. */
  const clear = ([px, py]) => [...solids.near(px, py), ...movers].every((o) => { if (gap(o, px, py)[0] >= WIDE - 0.02) return true; if (!low(o)) return false; high = Math.max(high, o.high); return true; });
  const way = ([ax, ay], [bx, by]) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.1); for (let i = 0; i <= n; i++) if (!clear([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n])) return false; return true; };
  for (const past of LANDS) {
    const to = [at[0] + n[0] * (s.r + past), at[1] + n[1] * (s.r + past)];
    if (to[0] < 15 || to[1] < 15 || to[0] > world.w - 15 || to[1] > world.h - 15) return null;
    if (!roomFor(solids, ...to, WIDE + 0.02) || !movers.every((o) => gap(o, ...to)[0] > WIDE) || onRoad(world, ...to, 0.3) || Math.abs(heightAt(world, ...to) - heightAt(world, x, y)) > DROP) continue;
    high = s.high;
    if (!way([x, y], from) || !way(from, to) || !leads(world, solids, ...to)) return null;
    return { by: high <= HOP ? "hop" : "hand", high, from, at, to, s, n };
  }
  return null;
}

/** Where a hand goes on top of a fence that is being got over: a little to the right of the way over it, or with -1 to the left, and between two bars where they have points. */
export function gripOn({ s, at, n }, side) {
  const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), e = [(s.b[0] - s.a[0]) / l, (s.b[1] - s.a[1]) / l], x = at[0] + n[1] * side * 0.2, y = at[1] - n[0] * side * 0.2;
  let u = Math.max(0.05, Math.min(l - 0.05, (x - s.a[0]) * e[0] + (y - s.a[1]) * e[1]));
  if (s.barred) { const { pitch } = spacing(l, s.barred === "leaf"); u = Math.min(l - pitch / 2, (Math.floor(u / pitch) + 0.5) * pitch); }
  return [s.a[0] + e[0] * u, s.a[1] + e[1] * u];
}

const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const LANDING = 0.34; // seconds that the knees take to give and come back
/** Seconds from the first step to the feet coming down. Who comes at it quicker is over it sooner, and whoever wants less movement soonest. */
export const lasts = ({ by }, run, calm) => (calm ? 0.45 : (by === "hop" ? 0.62 : 0.8) - 0.12 * Math.min(1, run / 2.5));
/**
 * Somebody on the way over, `k` from 0 to 1, who began at `start`: where they are, how far their eyes are above or below where they would be
 * standing there, how far they look down for the fence in degrees, and how much the hand is on it.
 */
export function onWay({ from, to, by }, start, k, calm) {
  const RUN = 0.3, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], t = Math.max(0, (k - RUN) / (1 - RUN)), up = Math.sin(Math.PI * Math.min(1, t * 1.04)), sinks = Math.sin(Math.PI * Math.min(1, k / (RUN + 0.12)));
  return {
    at: k < RUN ? mix(start, from, k / RUN) : mix(from, to, t),
    lift: calm ? 0.1 * up : (by === "hop" ? 0.26 : 0.34) * up - 0.09 * sinks,
    nod: calm ? 0 : (by === "hop" ? 5 : 15) * ease(k / 0.35) * (1 - ease((k - 0.55) / 0.45)),
    hand: by === "hand" ? ease(k / 0.32) * (1 - ease((k - 0.68) / 0.3)) : 0,
  };
}
/** How far the eyes are down, `t` seconds after landing. */
export const landed = (t, by) => (t < LANDING ? -(by === "hop" ? 0.08 : 0.13) * Math.sin(Math.PI * Math.sqrt(t / LANDING)) : 0);
