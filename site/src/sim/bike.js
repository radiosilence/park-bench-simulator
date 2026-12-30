import { heightAt, fenced, SOLID } from "./world.js";
import { footing, twoWay } from "./sides.js";

const rad = Math.PI / 180;
export const LONG = 0.84; // metres from the middle of the bicycle to the front of a tyre, or to the back of one
const BAR = 0.11, SPAN = 2.4; // of the railings, as draw/railings.js puts them up
/** Where the lock goes, from the middle of the bicycle, along it. */
export const LOCK = -0.1;
const TOP = 0.8; // how high the part is that touches what the bicycle leans on

/**
 * Where it leans on the end of each make of bench: metres out from the middle of it and ahead, how many degrees its front wheel is
 * turned away, and what there is of that end to lean on, as boxes: how far out they reach, and how high and how far forward they
 * begin and end. test/bike.test.mjs holds the drawn shapes to these: they touch, and do not go through one another.
 */
export const LEANS = {
  bench: { out: 1.09, ahead: -0.02, end: [[0.9, 0.395, 0.468, -0.253, 0.253], [0.9, 0.53, 0.63, -0.27, -0.24], [0.9, 0.665, 0.765, -0.3, -0.27], [0.9, 0.8, 0.9, -0.33, -0.3], [0.863, 0.655, 0.681, -0.29, 0.27], [0.848, 0, 0.43, 0.172, 0.228], [0.848, 0, 0.43, -0.248, -0.192], [0.846, 0.38, 0.43, -0.25, 0.25], [0.848, 0.4, 0.96, -0.313, -0.267]] },
  stool: { out: 1.012, ahead: -0.1, end: [[0.9, 0.395, 0.468, -0.253, 0.253], [0.848, 0, 0.43, 0.172, 0.228], [0.848, 0, 0.43, -0.248, -0.192], [0.846, 0.38, 0.43, -0.25, 0.25]] },
  table: { out: 1.075, ahead: 0.72, end: [[0.9, 0.72, 0.76, 0.352, 1.088], [0.9, 0.43, 0.47, -0.143, 0.143], [0.9, 0.43, 0.47, 1.297, 1.583]] },
  plank: { out: 1.176, ahead: 0, end: [[1.05, 0.416, 0.468, -0.198, 0.268], [0.95, 0.688, 0.893, -0.27, -0.2]] },
  title: { out: 1.252, ahead: -0.25, turn: 18, end: [[1.02, 0.396, 0.468, -0.155, 0.29], [1.02, 0.565, 0.837, -0.268, -0.25], [1.02, 0.85, 1.122, -0.313, -0.295], [0.995, 0.676, 0.704, -0.26, 0.3], [0.981, 0, 0.42, 0.19, 0.25], [0.981, 0, 0.42, -0.23, -0.17], [0.978, 0.375, 0.425, -0.25, 0.25], [0.978, 0.4, 1.15, -0.345, -0.17]] }, // so that no part of it is seen through the letters
};
const WHEELS = 0.4925; // metres from the middle of it to either axle
/** What of it can touch a thing beside it: lines through its middle, as metres to the side, up and forward, and how thick it is there. */
const SIDES = [
  [[0, 0.778, -0.19, 0.021], [0, 0.797, 0.264, 0.021]], [[0, 0.282, -0.09, 0.02], [0, 0.785, -0.216, 0.017], [0, 0.944, -0.257, 0.017]], [[0, 0.734, 0.323, 0.018], [0, 0.282, -0.09, 0.018]], [[0, 0.698, 0.334, 0.021], [0, 0.828, 0.297, 0.021], [0, 0.89, 0.316, 0.014], [0, 0.926, 0.398, 0.018]], [[0.037, 0.69, 0.337, 0.012], [0.031, 0.646, 0.377, 0.012]],
  [[0.034, 0.6, -0.334, 0.008], [0.013, 0.773, -0.224, 0.008]], [[0.034, 0.6, -0.334, 0.008], [0.057, 0.3375, -0.4925, 0.022]], [[0.057, 0.3375, -0.4925, 0.016], [0.02, 0.282, -0.09, 0.012]], [[0.03, 0.7, 0.338, 0.013], [0.05, 0.3375, 0.4925, 0.013]],
  [[0.006, 0.955, -0.12, 0.01], [0.014, 0.956, -0.202, 0.013], [0.034, 0.952, -0.262, 0.017], [0.05, 0.952, -0.31, 0.018], [0.054, 0.953, -0.356, 0.017], [0.046, 0.958, -0.384, 0.016], [0, 0.958, -0.396, 0.014]], [[0, 0.94, -0.26, 0.01], [0.026, 0.94, -0.26, 0.01]], [[0.021, 0.94, -0.22, 0.005], [0.021, 0.94, -0.3, 0.005], [0.026, 0.95, -0.36, 0.013]], [[0, 0.925, 0.398, 0.02], [0.264, 0.931, 0.376, 0.019]],
  [[0, 0.537, 0.064, 0.042], [0, 0.625, 0.144, 0.042]], [[0, 0.63, 0.15, 0.028], [0, 0.671, 0.187, 0.014]], [[0, 0.822, 0.232, 0.026], [0, 0.85, 0.232, 0.026]], [[0.018, 0.832, 0.25, 0.005, 1], [0.032, 0.829, 0.267, 0.006, 1]], [[0, 0.856, -0.258, 0.022], [0, 0.856, -0.288, 0.017]], [[0, 0.876, -0.258, 0.022], [0, 0.876, -0.288, 0.017]],
].flatMap((line) => line.slice(1).flatMap((b, i) => { const a = line[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.015); return Array.from({ length: n + 1 }, (_, k) => a.map((v, j) => v + ((b[j] - v) * k) / n)); })).concat(
  [WHEELS, -WHEELS].flatMap((hub) => Array.from({ length: 72 }, (_, i) => [0, 0.3375 + Math.sin(i * 5 * rad) * 0.323, hub + Math.cos(i * 5 * rad) * 0.323, 0.015])),
  // The foot of the bottle.
  Array.from({ length: 13 }, (_, i) => { const t = i * 15 * rad; return [0.0385 * Math.sin(t), 0.507 - 0.026 * Math.cos(t), 0.037 + 0.0284 * Math.cos(t), 0.006]; }),
  // The chainwheel, on the right, and the pedals, the one on that side behind and low.
  Array.from({ length: 36 }, (_, i) => [0.042, 0.282 + Math.sin(i * 10 * rad) * 0.086, -0.09 + Math.cos(i * 10 * rad) * 0.086, 0.01, 1]),
  [-1, 1].flatMap((s) => { const a = -2.55 + (s < 0 ? Math.PI : 0), y = 0.282 + Math.sin(a) * 0.165, z = -0.09 + Math.cos(a) * 0.165; return [0.06, 0.08, 0.1, 0.12, 0.14, 0.158].flatMap((x) => [-0.036, 0, 0.036].map((d) => [s * x, y, z + d, 0.012, s])); }),
);
/** How far over it is, in radians, when it rests on something: `end` as in LEANS, `up` and `pitch` how high it stands and how it slopes. */
function restsOn({ out, ahead, turn = 0, end }, side, up, pitch) {
  const c = Math.cos(turn * rad), s = Math.sin(turn * rad), cp = Math.cos(pitch), sp = Math.sin(pitch), GAP = 0.004;
  const touches = (over) => { const co = Math.cos(over), so = Math.sin(over); return SIDES.some(([w, h, l, r, one]) => {
    // Towards the bench is what counts, so a point that is on both sides of the bicycle is taken on that one.
    const v = one ? -side * w : w, u = v * co + h * so, high = h * co - v * so, y = high * cp + l * sp + up, on = l * cp - high * sp, x = out - u * c + on * s, z = ahead + on * c + u * s;
    return end.some(([wide, y0, y1, z0, z1]) => { const dx = Math.max(0, x - wide), dy = Math.max(0, y0 - y, y - y1), dz = Math.max(0, z0 - z, z - z1); return dx * dx + dy * dy + dz * dz < (r + GAP) ** 2; });
  }); };
  // It may go in under one part of the bench to reach another, so of all the ways it can rest it is the one nearest to the usual slant, or null if there is none.
  const SLANT = 11 * rad, STEP = 0.01;
  let best = null;
  for (let at = 0.05, free = !touches(at), found = Infinity; at < 0.36; at += STEP) {
    const next = !touches(at + STEP);
    if (free && !next && Math.abs(at - SLANT) < found) { found = Math.abs(at - SLANT); best = at; }
    free = next;
  }
  if (best !== null) for (let i = 0, step = STEP / 2; i < 5; i++, step /= 2) if (!touches(best + step)) best += step;
  return best;
}

const turnTo = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
const within = ([...p], x, y) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/**
 * Where a bicycle is left by somebody who is going to sit on `seat`: { x, y } in the grid, `f` the way it points in degrees
 * clockwise from north, `lean` how far it is over to its right in radians, or to its left if that is less than nothing, and
 * `on` what it is against: "stand", "rail", "lamp", "tree", "bench", or "grass", where it lies down. `kind(x, y)` tells what is
 * underfoot and `trunks` lists the trees as they are drawn: [x, y, radius]. It is near enough to be seen by whoever looks
 * round, but not between them and what is in front of the bench, and it is in nobody's way.
 */
export function parkBike(world, from, { kind = () => "paving", trunks = [] } = {}) {
  const seat = from.of ?? from, both = twoWay(seat), inRoad = kind(seat.x, seat.y) === "road"; // turning round on a bench moves nothing beside it
  const a = seat.f * rad, ahead = [Math.sin(a), Math.cos(a)], right = [Math.cos(a), -Math.sin(a)], local = (u, d) => [seat.x + right[0] * u + ahead[0] * d, seat.y + right[1] * u + ahead[1] * d];
  // Whether the way from there to the bench keeps off the road.
  const beside = (o) => Array.from({ length: 12 }, (_, i) => (i + 1) / 13).every((k) => kind(o.x + (seat.x - o.x) * k, o.y + (seat.y - o.y) * k) !== "road");
  const near = (list, far) => (list ?? []).filter((o) => Math.hypot((o.x ?? o[0]) - seat.x, (o.y ?? o[1]) - seat.y) < far), point = (o) => [o.x ?? o[0], o.y ?? o[1]];
  const stands = (world.street ?? []).filter((o) => o.k === "stand");
  const beds = [...(world.beds ?? []).map((b) => b.p), ...(world.flowers ?? [])].filter((p) => p.some(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < 30));
  const about = [[near(world.bins, 27), 0.42], [near(world.lamps, 27), 0.25], [near(stands, 27), 0.3], [near(world.street?.filter((o) => o.k !== "stand"), 27), 1.1], [near(world.shrubs, 27), 0.9], [near(world.saplings, 27), 0.4], [near(world.seats.filter((s) => s !== seat && s !== seat.of && s.id !== seat.id), 27), 1.25]];
  const gates = (world.gates ?? []).flatMap((g) => [...g.p, ...(g.leaves ?? []).map(([, tip]) => tip)]).filter((p) => Math.hypot(p[0] - seat.x, p[1] - seat.y) < 28);
  const fences = { fences: (world.fences ?? []).flatMap(({ p }) => p.slice(1).map((b, i) => ({ p: [p[i], b] }))).filter(({ p: [a, b] }) => Math.min(a[0], b[0]) < seat.x + 27 && Math.max(a[0], b[0]) > seat.x - 27 && Math.min(a[1], b[1]) < seat.y + 27 && Math.max(a[1], b[1]) > seat.y - 27) };
  /** Whether a bicycle can stand there without being on or in anything. `past` is whatever it is leaning on, which it may touch. */
  const fits = (x, y, f, { soft = false, past = null, wide = 0.2, room = 0.1 } = {}) => {
    const s = Math.sin(f * rad), c = Math.cos(f * rad);
    if (gates.some((g) => Math.hypot(g[0] - x, g[1] - y) < LONG + 0.55)) return false;
    for (let u = -LONG; u <= LONG + 1e-6; u += LONG / 4) for (const v of [-wide, 0, wide]) {
      const px = x + s * u + c * v, py = y + c * u - s * v, on = kind(px, py);
      if (px < 3 || py < 3 || px > world.w - 3 || py > world.h - 3 || (on === "road" && !inRoad) || on === "water" || (soft && on !== "grass")) return false;
      if (heightAt(world, px, py, SOLID) - heightAt(world, px, py) > 0.45 || beds.some((p) => within(p, px, py)) || (room && fenced(fences, px, py, room))) return false;
      if (about.some(([list, r]) => list.some((o) => o !== past && Math.hypot(point(o)[0] - px, point(o)[1] - py) < r)) || trunks.some((t) => t !== past && Math.hypot(t[0] - px, t[1] - py) < t[2] * 1.2 + 0.1)) return false;
    }
    return Math.abs(heightAt(world, x + s * 0.5, y + c * 0.5) - heightAt(world, x - s * 0.5, y - c * 0.5)) < 0.22;
  };
  // Near, and to one side or behind. What is left standing in front of a bench is between somebody and the shade.
  const score = (x, y, best = 3.6) => { const d = Math.hypot(x - seat.x, y - seat.y), aside = turnTo(a, Math.atan2(x - seat.x, y - seat.y)) / rad, off = both ? 90 - Math.abs(90 - aside) : aside; return Math.abs(d - best) * 0.6 + Math.max(0, 62 - off) / 7 + Math.max(0, off - 125) / 30; };
  let found = null;
  const consider = (cost, spot) => { if (!found || cost < found.cost) found = { cost, ...spot }; };
  /** A bicycle at a place, against something on the side of `to`, with its chain towards the seat. `off` is how far away what it touches is. */
  const against = (x, y, f, to, off, more) => {
    const c = Math.cos(f * rad), s = Math.sin(f * rad);
    if (c * (seat.x - x) - s * (seat.y - y) < 0) f += 180;
    const side = Math.sign(Math.cos(f * rad) * (to[0] - x) - Math.sin(f * rad) * (to[1] - y)) || 1;
    return { x, y, f: ((f % 360) + 360) % 360, lean: side * Math.atan2(off, TOP), ...more };
  };

  // A stand for bicycles is what it is for: beside the hoop, which runs the way `f` says, where nobody else's is.
  // One in sight of the bench comes first, and then one that is walked past on the way.
  for (const far of [14, 25]) for (const o of found ? [] : near(stands, far).filter(beside)) for (const side of [-1, 1].filter((s) => !o.bikes?.some((b) => b.side === s))) for (const way of [0, 180]) {
    const x = o.x + Math.cos(o.f * rad) * side * 0.2, y = o.y - Math.sin(o.f * rad) * side * 0.2, spot = against(x, y, o.f + way, [o.x, o.y], 0.09, { on: "stand" });
    if (fits(x, y, spot.f, { past: o, wide: 0.12 })) consider(score(x, y), spot);
  }
  if (found) return found;
  // Locked to a railing: on the footway's side of it if there is the room, as everybody else does.
  for (const { k, p } of world.rails ?? []) if (k === "rail") for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], l = Math.hypot(p[i + 1][0] - ax, p[i + 1][1] - ay), dx = (p[i + 1][0] - ax) / l, dy = (p[i + 1][1] - ay) / l, off = 0.205;
    if (l < LONG * 2 + 0.4 || Math.abs((seat.x - ax) * dy - (seat.y - ay) * dx) > 9) continue;
    const span = l / Math.max(1, Math.round(l / SPAN)), pitch = span / Math.max(1, Math.round(span / BAR)), side = Math.sign((seat.x - ax) * dy - (seat.y - ay) * dx) || 1;
    for (let n = Math.ceil((LONG + 0.2) / pitch); (n + 0.5) * pitch < l - LONG - 0.2; n += 2) for (const out of [-side, side]) for (const way of [-1, 1]) {
      // The lock is round a bar, and a bar stands in the middle of each gap.
      const u = (n + 0.5) * pitch - way * LOCK, on = [ax + dx * u, ay + dy * u], x = on[0] + dy * out * off, y = on[1] - dx * out * off, d = Math.hypot(x - seat.x, y - seat.y), post = ((u + way * LOCK) % span + span) % span;
      if (d > 8.5 || d < 1.7 || u < LONG || u > l - LONG || Math.min(post, span - post) < 0.09) continue;
      const cost = score(x, y) + (out === side ? 2.5 : 0) - (near(world.bins, 9).some((b) => Math.hypot(b.x - x, b.y - y) < 2.4) ? 0.8 : 0);
      if (found && cost >= found.cost) continue;
      const spot = against(x, y, Math.atan2(dx * way, dy * way) / rad, on, 0.097, { on: "rail" });
      if (turnTo(spot.f * rad, Math.atan2(dx * way, dy * way)) > 0.1 || !fits(x, y, spot.f, { wide: 0.12, room: 0.06 })) continue;
      consider(cost, spot);
    }
  }
  if (found) return found;
  for (const l of near(world.lamps, 7)) for (let k = 0; k < 8; k++) {
    const t = k * 45 * rad, x = l[0] + Math.sin(t) * 0.27, y = l[1] + Math.cos(t) * 0.27, spot = against(x, y, k * 45 + 90, l, 0.16, { on: "lamp" });
    if (Math.hypot(x - seat.x, y - seat.y) > 1.7 && fits(x, y, spot.f, { past: l })) consider(score(x, y), spot);
  }
  for (const t of trunks) if (Math.hypot(t[0] - seat.x, t[1] - seat.y) < 7.5) for (let k = 0; k < 16; k++) {
    const g = k * 22.5 * rad, off = t[2] * 1.06 + 0.17, x = t[0] + Math.sin(g) * off, y = t[1] + Math.cos(g) * off, spot = against(x, y, k * 22.5 + 90, t, off - t[2] - 0.04, { on: "tree" });
    // On the side that can be seen from the bench.
    if (Math.hypot(x - seat.x, y - seat.y) > 1.8 && Math.cos(g - Math.atan2(seat.x - t[0], seat.y - t[1])) > 0.2 && fits(x, y, spot.f, { past: t })) consider(score(x, y) - Math.cos(g - Math.atan2(seat.x - t[0], seat.y - t[1])), spot);
  }
  if (found && found.cost < 5) return found;
  found = null;
  // Against the end of the bench, pointing the way it does, so that the bars clear the back of it. The left has the chain
  // towards whoever is sitting there, but not where the afternoon's sun would put its shadow on them.
  const place = LEANS[seat.kind === "table" ? "table" : seat.make ?? (seat.back ? "bench" : "stool")] ?? LEANS.bench, leant = (side) => {
    // Where the ground there puts a pedal level with the bar between the legs, it goes a little further along.
    for (const along of [0, 0.3, -0.3]) {
      const ahead = place.ahead + along, [x, y] = local(side * place.out, ahead), f = seat.f + side * (place.turn ?? 0), [front, back] = [WHEELS, -WHEELS].map((u) => heightAt(world, x + Math.sin(f * rad) * u, y + Math.cos(f * rad) * u));
      const over = restsOn({ ...place, ahead }, side, (front + back) / 2 - footing(world, seat), Math.atan2(front - back, WHEELS * 2));
      if (over !== null) return { x, y, f: (f + 360) % 360, lean: -side * over, on: "bench" };
    }
    return null;
  };
  if (seat.kind !== "table" && seat.make !== "plank") for (const side of [-1, 1]) {
    const spot = leant(side);
    if (spot && fits(spot.x, spot.y, spot.f, { room: 0.05 })) consider(side * (right[0] * Math.sin(215 * rad) + right[1] * Math.cos(215 * rad)) + side * 0.35, spot);
  }
  if (found) return found;
  // On its side, chain up, with its wheels towards the bench or away from it.
  for (const d of [-0.6, 0.2, -1.5, -2.4, 1]) for (const u of [2.3, -2.3, 3.2, -3.2, 4.2, -4.2]) for (const turn of [20, -25, 80, 130, 200]) {
    const [x, y] = local(u, d), f = (seat.f + turn + 360) % 360, spot = { x, y, f, lean: -LYING, on: "grass" }, c = Math.cos(f * rad), s = Math.sin(f * rad);
    if (fits(x - c * 0.45, y + s * 0.45, f, { soft: true, wide: 0.5, room: 0.15 })) consider(score(x, y, 2.4) + Math.abs(turn - 20) / 200, spot);
  }
  return found ?? leant(-1) ?? leant(1);
}
/** How far over it is on the grass, where the pedal, the bars and both tyres hold it up. */
export const LYING = 1.17;
