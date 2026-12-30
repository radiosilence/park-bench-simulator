import { heightAt, fenced, SOLID } from "./world.js";
import { twoWay } from "./sides.js";

const rad = Math.PI / 180;
export const LONG = 0.84; // metres from the middle of the bicycle to the front of a tyre, or to the back of one
const BAR = 0.11, SPAN = 2.4; // of the railings, as draw/railings.js puts them up
/** Where the lock goes, from the middle of the bicycle, along it. */
export const LOCK = -0.1;
const TOP = 0.8; // how high the part is that touches what the bicycle leans on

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
  // towards whoever is sitting there, but not where the afternoon's sun would put its shadow on them. One without a back
  // has only its slats to lean on, which are lower.
  if (seat.kind !== "table" && seat.make !== "plank") for (const side of [-1, 1]) {
    const [x, y] = local(side * (seat.back ? 1.09 : 1.12), seat.back ? -0.02 : 0.1);
    if (fits(x, y, seat.f, { room: 0.05 })) consider(side * (right[0] * Math.sin(215 * rad) + right[1] * Math.cos(215 * rad)) + side * 0.35, { x, y, f: seat.f, lean: -side * Math.atan2(seat.back ? 0.16 : 0.19, seat.back ? TOP : 0.45), on: "bench" });
  }
  if (found) return found;
  // On its side, chain up, with its wheels towards the bench or away from it.
  for (const d of [-0.6, 0.2, -1.5, -2.4, 1]) for (const u of [2.3, -2.3, 3.2, -3.2, 4.2, -4.2]) for (const turn of [20, -25, 80, 130, 200]) {
    const [x, y] = local(u, d), f = (seat.f + turn + 360) % 360, spot = { x, y, f, lean: -LYING, on: "grass" }, c = Math.cos(f * rad), s = Math.sin(f * rad);
    if (fits(x - c * 0.45, y + s * 0.45, f, { soft: true, wide: 0.5, room: 0.15 })) consider(score(x, y, 2.4) + Math.abs(turn - 20) / 200, spot);
  }
  const low = seat.kind !== "table" && !seat.back;
  return found ?? { x: local(-1.12, 0)[0], y: local(-1.12, 0)[1], f: seat.f, lean: Math.atan2(low ? 0.19 : 0.16, low ? 0.45 : TOP), on: "bench" };
}
/** How far over it is on the grass, where the pedal, the bars and both tyres hold it up. */
export const LYING = 1.17;
