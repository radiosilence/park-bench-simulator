import { heightAt, SOLID } from "../site/src/sim/world.js";
import { ROAD } from "./between.mjs";
import { roomFor, solidsOf } from "../site/src/sim/solid.js";

const NEAR = 4, FAR = 17, STEP = 0.3, WIDE = 0.45, KERB = 0.7, ALONG = 1; // how far from the middle of the road a footway is looked for, how finely, how much room somebody takes, how far from the kerb they like to keep, and metres from one point to the next
const BENCH = 1.7, SHORT = 25; // metres kept from a bench, and a piece too short to be worth walking
const reach = (x, y, p) => { let best = Infinity; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return best; };

/**
 * The lines people walk along on the two footways of the high street: lists of points a metre apart, one or more to each
 * side. Each keeps clear of everything that stands still, crosses the side roads, and bends as little as it can.
 */
export function strolls(world) {
  const solids = solidsOf(world), all = [], many = Math.round((FAR - NEAR) / STEP) + 1;
  const mains = world.lines.filter(({ k, main }) => k === "road" && main), sides = world.lines.filter(({ k, main }) => (k === "road" || k === "service") && !main);
  for (const route of [ROAD, [...ROAD].reverse()]) {
    // Points along the road, and at each of them what it costs to be so far to the left of it.
    const spots = [];
    for (let i = 0; i + 1 < route.length; i++) {
      const [ax, ay] = route[i], [bx, by] = route[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      for (let s = 0; s < l; s += ALONG) spots.push([ax + dx * s, ay + dy * s, dx, dy]);
    }
    const near = (list, x, y, room) => list.some(({ p, w }) => reach(x, y, p) < w / 2 + room);
    let run = [];
    const finish = () => {
      if (run.length * ALONG > SHORT) {
        let k = run.at(-1).cost.reduce((b, v, i, a) => (v < a[b] ? i : b), 0);
        const p = [];
        for (let i = run.length - 1; i >= 0; i--) { const { spot: [x, y, dx, dy], from } = run[i], left = NEAR + k * STEP; p.push([x - dy * left, y + dx * left]); k = from[k]; }
        p.reverse();
        // The corners are taken off, and a point is left out, only where that keeps clear as well.
        const clear = ([x, y]) => roomFor(solids, x, y, 0.32) && !near(mains, x, y, 0.2) && world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > BENCH - 0.2), calm = p.map((q, i) => { const part = p.slice(Math.max(0, i - 2), i + 3), m = [0, 1].map((n) => Math.round((part.reduce((sum, o) => sum + o[n], 0) / part.length) * 100) / 100); return clear(m) ? m : q.map((v) => Math.round(v * 100) / 100); }), kept = [calm[0]];
        const straight = ([ax, ay], [bx, by]) => [0.2, 0.4, 0.5, 0.6, 0.8].every((t) => clear([ax + (bx - ax) * t, ay + (by - ay) * t]));
        for (let i = 1; i < calm.length; i++) if (i === calm.length - 1 || i % 2 === 0 || !straight(kept.at(-1), calm[i + 1])) kept.push(calm[i]);
        all.push(kept);
      }
      run = [];
    };
    for (const spot of spots) {
      const [x, y, dx, dy] = spot, before = run.at(-1)?.cost, cost = [], from = [], roads = mains.filter(({ p }) => p.some(([u, v]) => Math.hypot(u - x, v - y) < 120)), mouths = sides.filter(({ p, w }) => reach(x, y, p) < FAR + w);
      let kerb = null;
      for (let k = 0; k < many; k++) {
        const left = NEAR + k * STEP, u = x - dy * left, v = y + dx * left;
        cost[k] = Infinity; from[k] = k;
        if (near(roads, u, v, 0.35)) continue;
        kerb ??= left;
        if (heightAt(world, u, v, SOLID) - heightAt(world, u, v) > 0.45 || !roomFor(solids, u, v, WIDE) || !roomFor(solids, u - (dx * ALONG) / 2, v - (dy * ALONG) / 2, WIDE) || world.seats.some((s) => Math.hypot(s.x - u, s.y - v) < BENCH)) continue;
        let best = before ? Infinity : 0;
        if (before) for (let j = Math.max(0, k - 1); j <= Math.min(many - 1, k + 1); j++) { const c = before[j] + (j === k ? 0 : 0.5); if (c < best) { best = c; from[k] = j; } }
        cost[k] = best + Math.abs(left - kerb - KERB - 1.1) * 0.12 + (near(mouths, u, v, 0) ? 0.4 : 0);
      }
      if (cost.every((c) => c === Infinity)) { finish(); continue; }
      run.push({ spot, cost, from });
    }
    finish();
  }
  return all;
}
