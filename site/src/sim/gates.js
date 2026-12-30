import { fenced } from "./world.js";

const ROOM = 0.45, side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);

/** Whether going straight from `a` to `b` means going over a railing, a wall or a gate that is shut. */
export function crosses(world, a, b) {
  for (const { p } of world.fences ?? []) for (let i = 0; i + 1 < p.length; i++) {
    const c = p[i], d = p[i + 1];
    if (side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0) return true; // through a corner post counts
  }
  return false;
}

/**
 * The way on foot from one place to another, as the places to walk to in turn: straight there if nothing is in between, or
 * else round the railings and in by a gate. Null if there is none within `far` metres.
 */
export function wayTo(world, from, to, far = 30) {
  if (!crosses(world, from, to)) return [to];
  const near = ([x, y]) => Math.min(Math.hypot(x - from[0], y - from[1]), Math.hypot(x - to[0], y - to[1])) < far, spots = [{ at: from, cost: 0 }, { at: to, cost: Infinity }];
  for (const g of world.gates ?? []) if (!g.shut && near(g.in)) { const pair = [{ at: g.in, cost: Infinity }, { at: g.out, cost: Infinity }]; pair[0].twin = pair[1]; pair[1].twin = pair[0]; spots.push(...pair); }
  for (const { p } of world.fences ?? []) for (const [x, y] of p) if (near([x, y])) for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const at = [x + u * 0.7, y + v * 0.7]; if (!fenced(world, ...at, ROOM)) spots.push({ at, cost: Infinity }); }
  const open = new Set(spots), goal = spots[1];
  while (open.size) {
    let here = null;
    for (const s of open) if (!here || s.cost < here.cost) here = s;
    if (here.cost === Infinity) return null;
    open.delete(here);
    if (here === goal) break;
    for (const s of open) { const cost = here.cost + Math.hypot(s.at[0] - here.at[0], s.at[1] - here.at[1]); if (cost < s.cost && (s === here.twin || !crosses(world, here.at, s.at))) Object.assign(s, { cost, by: here }); }
  }
  const way = [];
  for (let s = goal; s.by; s = s.by) way.unshift(s.at);
  return way;
}
