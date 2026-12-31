import { putOut } from "./lived.js";

// The lorry that takes what the shops put out: when it comes down each side of the high street in the morning, where it stops, and which heaps it takes at each stop. How it drives, and
// how the traffic gets by, is in sim/traffic.js; the two who walk behind it are in draw/refuse.js.

export const LORRY = { nose: 4.2, half: 1.22, axle: 1.95, rear: 4.2 }; // metres from its middle to the front, to the side, to either axle and to the back
const STARTS = 303, NEXT = 331, SETS = 20; // minutes after midnight at which it is at the first heap going up the road, and the soonest that it is at the first coming back, and minutes it needs to be on the way before
const APART = 16, AHEAD = 5.4, WAITS = 0.35, EACH = 0.2; // metres of heaps that are taken from one place, metres past the last of them that its middle is, and minutes for a stop and for each heap
export const CRAWL = 2.3, HOPS = 5.5, DRIVES = 8; // metres a second while the two walk behind it, while they ride to a stop further on, and otherwise
export const RIDES = 38; // metres to the next stop from which they ride
const TIGHT = 1.35, MOST = 1.6; // metres its middle is from the kerb while it works, and the furthest it leaves the middle of the lane for that
const LATER = 1745; // when anything else has gone, off the road that it comes down

const known = new WeakMap(), smooth = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** How far along a line of points four metres apart a place is, and how far to the left. */
function beside(p, x, y) {
  let near = Infinity, n = 0;
  p.forEach(([u, v], i) => { const d = (u - x) ** 2 + (v - y) ** 2; if (d < near) { near = d; n = i; } });
  const [ax, ay] = p[Math.max(0, n - 1)], [bx, by] = p[Math.min(p.length - 1, n + 1)], l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, [mx, my] = p[n];
  return { s: n * 4 + (x - mx) * dx + (y - my) * dy, left: (y - my) * dx - (x - mx) * dy, off: Math.sqrt(near) };
}

/** The two ways it goes, each with the heaps by the kerb and what they are along it, where it must not stop, and how far to the kerb there is to pull in. */
function ways(world) {
  if (known.has(world)) return known.get(world);
  const places = (world.lived?.comes ?? []).filter(({ k }) => k === "bags"), out = world.routes.slice(0, 2).map((p) => {
    const walks = [...(world.crossings ?? []), ...(world.signals ?? []).flatMap(({ walks }) => walks)].map(({ a, b, wide = 3 }) => ({ ...beside(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), half: wide / 2 + 1 })).filter(({ left }) => Math.abs(left) < 9);
    const kerb = p.map(([x, y]) => Math.min(9, Math.abs(world.kerbs?.close(x, y) ?? 2.9))), low = kerb.map((_, i) => Math.max(0, Math.min(MOST, Math.min(...kerb.slice(Math.max(0, i - 3), i + 4)) - TIGHT)));
    return { p, long: (p.length - 1) * 4, walks, kerb, beside: (x, y) => beside(p, x, y), near: low.map((_, i) => (low[Math.max(0, i - 1)] + low[i] + low[Math.min(low.length - 1, i + 1)]) / 3) };
  });
  const heaps = places.map((one) => { const [a, b] = out.map(({ p }) => beside(p, one.x, one.y)), way = b && b.off < a.off && b.left > 0 ? 1 : a.left > 0 || !b ? 0 : 1, { s, left } = way ? b : a; return { one, way, s, by: left > 2.2 && left < 6 }; });
  const all = { ways: out, heaps, rounds: new Map() };
  known.set(world, all);
  return all;
}
/** The two ways through the town, for whatever else stops along them. */
export const waysOf = (world) => ways(world).ways;
/** Where a way goes `s` metres along it. */
export function onWay({ p }, s) { const u = Math.max(0, Math.min(p.length - 1.001, s / 4)), i = Math.floor(u), f = u - i, [ax, ay] = p[i], [bx, by] = p[i + 1]; return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, yaw: Math.atan2(bx - ax, by - ay) }; }
/** The least that it is from there to the kerb, `about` so many points on either side. */
export const reach = ({ kerb }, s, about) => { const u = s / 4, i = Math.max(0, Math.floor(u)), least = (n) => Math.min(...kerb.slice(Math.max(0, n - about), n + about + 1)); return least(i) + (least(i + 1) - least(i)) * (u - i); };
/** Whether it may stand with its middle `s` metres along: on no crossing, and at no mouth of another road. */
const stands = ({ walks, kerb }, s) => walks.every((w) => Math.abs(w.s - s) > w.half + LORRY.nose + 0.8) && kerb[Math.round(s / 4)] < 4.6;

/**
 * The round of the morning after `evening`, a day by its number: one run for each way, { id, way, calls, points, from, to }. Every call is { s, at, leaves, heaps }, in minutes after the midnight
 * before the evening, and `points` are [minute, s] between which it goes evenly. No lorry comes on the morning after a night on which nothing is put out.
 */
export function roundOf(world, evening) {
  if (!world.routes?.length || !world.lived) return [];
  const all = ways(world);
  if (all.rounds.has(evening)) return all.rounds.get(evening);
  let after = 0;
  const runs = all.ways.map((road, way) => {
    const heaps = all.heaps.filter((h) => h.way === way && h.by && putOut(h.one, evening)).sort((a, b) => a.s - b.s), calls = [];
    for (const h of heaps) { const last = calls.at(-1); if (last && h.s - last.heaps[0].s <= APART) last.heaps.push(h); else calls.push({ heaps: [h] }); }
    if (!calls.length) return null;
    let t = 1440 + Math.max(way ? NEXT : STARTS, after - 1440 + 6), was = null;
    for (const call of calls) {
      const wish = call.heaps.at(-1).s + AHEAD;
      call.s = [0, 1, -1, 2, -2, 3, 4, -3, 5, 6, -4, 7, 8, 9, 10, 11, 12].map((d) => wish + d).find((s) => stands(road, s) && s > (was?.s ?? 0)) ?? wish;
      if (was) t = was.leaves + (call.s - was.s) / (call.s - was.s > RIDES ? HOPS - 1 : CRAWL - 0.3) / 60 + (call.s - was.s > RIDES ? 0.12 : 0.05);
      call.at = t; call.leaves = t + WAITS + EACH * call.heaps.length;
      was = call;
    }
    const points = [[calls[0].at - calls[0].s / (DRIVES - 1) / 60, 0], ...calls.flatMap(({ s, at, leaves }) => [[at, s], [leaves, s]]), [was.leaves + (road.long - was.s) / (DRIVES - 1) / 60, road.long]];
    after = points.at(-1)[0];
    return { id: evening * 2 + way, way, size: LORRY, calls, points, from: points[0][0], to: after };
  }).filter(Boolean);
  all.rounds.set(evening, runs);
  return runs;
}
/** When what is put out at a place on an evening has gone, in minutes after the midnight before it. */
export function takenAt(world, one, evening) {
  const { heaps } = ways(world), own = heaps.find((h) => h.one === one || (h.one.x === one.x && h.one.y === one.y));
  for (const { calls } of roundOf(world, evening)) for (const call of calls) if (call.heaps.includes(own)) return call.at + (call.leaves - call.at) * 0.7;
  // What is round a corner goes while it is nearest.
  const run = roundOf(world, evening).find(({ way }) => way === own?.way), k = run?.points.findIndex(([, s]) => s > own.s) ?? -1;
  if (k < 1) return LATER;
  const [[t0, s0], [t1, s1]] = [run.points[k - 1], run.points[k]];
  return Math.min(1440 + 357, t0 + ((t1 - t0) * (own.s - s0)) / (s1 - s0));
}
/** What sim/traffic.js asks: the run that is on the road at a minute `t` of a day, with its times counted as `t` is, and how far it has pulled in, `s` metres along it. */
export function createRefuse(world, { y, m, d: date }) {
  const day = Math.round(Date.UTC(y, m - 1, date) / 864e5);
  return {
    due(t) {
      for (const d of [Math.floor(t / 1440) - 1, Math.floor(t / 1440)]) { const add = d * 1440, run = roundOf(world, day + d).find((r) => t >= r.from + add && t < r.to + add); if (run) return { ...run, add }; }
      return null;
    },
    aside(run, s) {
      const { near } = ways(world).ways[run.way], i = Math.max(0, Math.min(near.length - 2, Math.floor(s / 4))), f = s / 4 - i, first = run.calls[0].s, last = run.calls.at(-1).s;
      return (near[i] + (near[i + 1] - near[i]) * f) * smooth((s - first + 45) / 38) * (1 - smooth((s - last - 6) / 32));
    },
  };
}
/** Where a run is by its times: metres along, and which call is next. */
export function planned(run, t) {
  const at = t - run.add, i = run.points.findIndex(([m]) => m > at);
  if (i < 1) return null;
  const [[t0, s0], [t1, s1]] = [run.points[i - 1], run.points[i]], next = run.calls.findIndex(({ leaves }) => leaves > at);
  return { s: s0 + ((s1 - s0) * (at - t0)) / (t1 - t0), next: next < 0 ? run.calls.length : next };
}
