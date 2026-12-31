import { standing } from "./solid.js";

/**
 * Where the light of the sky is kept off the ground: right under and beside whatever stands on it. Each is
 *   { x, y, along: [east, north], half, deep, soft, dark, ends }
 * a square `half` metres to either side and `deep` to front and back, rounded off over `soft` metres beyond that, and how `dark` its middle is.
 * `ends` are for a wall: at each of them it stops (0), goes on in the same line (1) or turns a corner (2), where another is beside it.
 * They come from the list of what cannot be walked through, so whatever stands in the way also stands in its own shade.
 */
const REST = { soft: 0.3, dark: 0.75 }, WALL = { soft: 0.7, dark: 0.6 }, CAR = { soft: 0.4, dark: 1 }, BENCH = { soft: 0.36, dark: 0.8 };
export const FAR = 46, STRAYS = 6, ROOM = 1600; // metres from the eye that any is laid, how far somebody goes before the list is made again, and how long it can be
const LOW = 0.6, BIT = 5; // metres: what is lower hides no sky, and how much of a wall is taken together, since the ground under it may rise

function nookOf(s) {
  if (s.r !== undefined) return { x: s.x, y: s.y, along: [1, 0], half: s.r * 0.75, deep: s.r * 0.75, ...REST, soft: Math.min(REST.soft, 0.12 + s.r), ends: [0, 0] };
  const t = (s.f * Math.PI) / 180;
  return { x: s.x, y: s.y, along: [Math.cos(t), -Math.sin(t)], half: Math.max(0.03, s.w / 2 - 0.05), deep: Math.max(0.03, s.d / 2 - 0.05), ...(s.bench ? BENCH : s.d > 3 ? CAR : REST), ends: [0, 0] };
}
/** The stretches of all walls, in bits, each knowing what it meets at either end. */
function along(walls) {
  const meets = new Map(), key = ([x, y]) => `${Math.round(x * 20)},${Math.round(y * 20)}`, all = [];
  for (const { a, b, r } of walls) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.02) continue;
    const one = { a, b, r, l, way: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
    all.push(one);
    for (const [p, turn] of [[a, 1], [b, -1]]) { const k = key(p); if (!meets.has(k)) meets.set(k, []); meets.get(k).push({ one, way: one.way.map((v) => v * turn) }); }
  }
  /** Out of a place, each of what meets there goes its own way. */
  const end = (one, p, way) => { const others = meets.get(key(p)).filter((m) => m.one !== one); return !others.length ? 0 : others.some((m) => m.way[0] * way[0] + m.way[1] * way[1] < -0.94) ? 1 : 2; };
  return all.flatMap((one) => {
    const { a, b, r, l, way } = one, n = Math.ceil(l / BIT), ends = [end(one, a, way), end(one, b, way.map((v) => -v))];
    return Array.from({ length: n }, (_, k) => { const m = (l * (k + 0.5)) / n; return { x: a[0] + way[0] * m, y: a[1] + way[1] * m, along: way, half: l / n / 2, deep: r, ...WALL, ends: [k ? 1 : ends[0], k < n - 1 ? 1 : ends[1]] }; });
  });
}
export function nooksOf(world) {
  const all = standing(world).filter((s) => !s.barred && !(s.high < LOW));
  return [...along(all.filter((s) => s.a)), ...all.filter((s) => !s.a).map(nookOf)];
}
/** The same for a vehicle on the road and for somebody on foot. */
export const under = ({ x, y, yaw, bus }) => ({ x, y, along: [Math.cos(yaw), -Math.sin(yaw)], half: bus ? 1.2 : 0.88, deep: bus ? 5.2 : 2, ...CAR, ends: [0, 0] });
export const beneath = ({ x, y, r }) => ({ x, y, along: [1, 0], half: 0.06, deep: 0.06, soft: r + 0.12, dark: 0.6, ends: [0, 0] });

/** Every wall of a building in bits that one look at the shade can answer for: the middle of each, the way out of the house, half its length and its paint. */
export function wallsOf(world) {
  const walls = [];
  for (const { p, look } of world.buildings ?? []) {
    const turn = Math.sign(p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0));
    p.forEach(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length], l = Math.hypot(u - x, v - y), n = Math.max(1, Math.ceil(l / BIT));
      if (l < 1.5) return;
      const out = [((v - y) / l) * turn, (-(u - x) / l) * turn];
      for (let k = 0; k < n; k++) walls.push({ x: x + ((u - x) * (k + 0.5)) / n, y: y + ((v - y) * (k + 0.5)) / n, out, half: l / n / 2, paint: look?.wall });
    });
  }
  return walls;
}
