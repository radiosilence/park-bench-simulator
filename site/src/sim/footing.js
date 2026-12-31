import { clearance, gap, solidsOf } from "./solid.js";

// Ways over the footway for whoever has something to do there: from the door of a shop to a place on the pavement and back, round what stands about and clear of the road.

const STEP = 0.3, ROOM = 0.3, SLACK = 0.55, WIDE = 5; // metres between the places that are tried, that somebody needs from their middle, about either end within which less will do, and beyond both ends that a way may go
const AWAY = 0.2; // metres kept from the kerb

/** The door of a shop that somebody could come out of: { s, wide } along its wall from the left, `at` on the ground there, `out` the way it faces, and `yaw`. None behind a shutter that never goes up. */
export function doorOf(shop) {
  const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], out = [u[1], -u[0]], own = shop.door?.pane ?? shop.door, from = 0.2 + (shop.entry?.wide ?? 0), pane = (l - 0.2 - from) / (shop.panes ?? 1);
  const [s, wide] = shop.bays ? shop.bays.filter(([kind]) => kind === "porch").map(([, at]) => [at, 1.96])[0] ?? [] : shop.open === "arches" ? shop.arches.filter(([, , , way]) => way).map(([at, w]) => [at, w])[0] ?? [] : shop.open === "wall" && own > 0 && own < 1 ? [l * own, 0.95] : shop.open === "glass" && own < shop.panes ? [from + pane * (own + 0.5), pane - 0.11] : [];
  return s === undefined ? null : { s, wide, at: [ax + u[0] * s, ay + u[1] * s], out, yaw: Math.atan2(...out), shop };
}

/**
 * The way on foot from one place to another, as places to walk to in turn, or null if there is none. `also(x, y)` lets somebody go where they would not, as behind a
 * lorry, `past` are more shapes to keep clear of, and `room` is how much of it they need.
 */
export function wayRound(world, from, to, { also = () => false, past = [], room = ROOM } = {}) {
  const solids = solidsOf(world), { kerbs } = world, x0 = Math.min(from[0], to[0]) - WIDE, y0 = Math.min(from[1], to[1]) - WIDE, wide = Math.ceil((Math.abs(from[0] - to[0]) + 2 * WIDE) / STEP) + 1, tall = Math.ceil((Math.abs(from[1] - to[1]) + 2 * WIDE) / STEP) + 1, near = (x, y, [u, v]) => Math.hypot(u - x, v - y) < SLACK;
  /** Metres to spare at a place, less than none where nobody can stand. */
  const spare = (x, y) => {
    if (!also(x, y) && kerbs && kerbs.close(x, y) < AWAY) return -1;
    const clear = Math.min(clearance(solids, x, y), ...past.map((s) => gap(s, x, y)[0]));
    return clear >= room ? clear - room : clear > 0.02 && (near(x, y, from) || near(x, y, to)) ? 0 : -1;
  };
  const known = new Float32Array(wide * tall).fill(NaN), at = (i) => [x0 + (i % wide) * STEP, y0 + Math.floor(i / wide) * STEP], fits = (i) => (known[i] === known[i] ? known[i] : (known[i] = spare(...at(i))));
  /** Whether it can be walked straight. */
  const straight = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l / 0.12); for (let k = 1; k < n; k++) if (spare(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n) < 0) return false; return true; };
  if (straight(from, to)) return [to];
  const cell = ([x, y]) => { let best = null, least = 0.7; const c = Math.round((x - x0) / STEP), r = Math.round((y - y0) / STEP); for (let v = r - 2; v <= r + 2; v++) for (let u = c - 2; u <= c + 2; u++) { const i = v * wide + u, [p, q] = at(i), d = Math.hypot(p - x, q - y); if (u >= 0 && v >= 0 && u < wide && v < tall && d < least && fits(i) >= 0) { least = d; best = i; } } return best; };
  const start = cell(from), goal = cell(to);
  if (start === null || goal === null) return null;
  const cost = new Float32Array(wide * tall).fill(Infinity), by = new Int32Array(wide * tall).fill(-1), done = new Uint8Array(wide * tall), [gx, gy] = at(goal), heap = [[0, start]];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  cost[start] = 0;
  while (heap.length) {
    const [, i] = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    const c = i % wide, r = Math.floor(i / wide);
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      if ((!u && !v) || c + u < 0 || r + v < 0 || c + u >= wide || r + v >= tall) continue;
      const j = i + v * wide + u, has = fits(j);
      if (done[j] || has < 0) continue;
      const next = cost[i] + Math.hypot(u, v) * STEP * (1 + 0.8 * Math.max(0, 0.3 - has));
      if (next < cost[j]) { cost[j] = next; by[j] = i; const [x, y] = at(j); push([next + Math.hypot(x - gx, y - gy), j]); }
    }
  }
  if (!done[goal]) return null;
  const steps = [to];
  for (let i = goal; i !== -1; i = by[i]) steps.unshift(at(i));
  // Corners are cut wherever there is room for it.
  const out = [];
  let here = from, i = 0;
  while (i < steps.length) { let k = i; for (let j = steps.length - 1; j > i; j--) if (straight(here, steps[j])) { k = j; break; } out.push(steps[k]); here = steps[k]; i = k + 1; }
  return out;
}
/** How far it is that way. */
export const lengthOf = (from, way) => way.reduce(([sum, p], q) => [sum + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, from])[0];
