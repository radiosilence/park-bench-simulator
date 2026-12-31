import { doorOf, wayRound } from "./footing.js";
import { createRefuse, onWay, reach, waysOf } from "./refuse.js";
import { clearance, solidsOf } from "./solid.js";

// The vans that bring the shops what they sell: which come in a morning, where each stops, and which shop it is for. How one drives, and how the traffic gets by, is in sim/traffic.js, which has it
// in the place of the lorry of sim/refuse.js, since that has gone before the first is due. Whoever drives it is in draw/deliveries.js.

export const VAN = { nose: 3, half: 1.02, axle: 1.85, rear: 3, floor: 0.55, ramp: 1.9 }; // metres from its middle to the front, to the side, to either axle and to the back, how high its floor is, and how long the ramp behind is
const FIRST = 372, EVERY = 36, MANY = 9, CALLS = 3; // the minute after midnight at which the first may come into the road, minutes from one to the next, how many there may be, and the most shops that one goes to
const DRIVES = 7, STAYS = [4.5, 3.5]; // metres a second on the way, and the least minutes that it stands at a shop and how many more it may
export const BEHIND = VAN.rear + 2.3; // metres that whoever unloads it stands behind its middle
const FAR = 28, SPARE = 0.2; // metres that a door may be from there, and between it and the kerb
const GOODS = { groceries: "greens", greengrocer: "greens", supermarket: "greens", convenience: "boxes", cafe: "bread", coffee: "bread", sandwiches: "bread", bakery: "bread", butcher: "boxes", newsagent: "boxes", chemist: "boxes", books: "boxes", inn: "boxes", "pound shop": "boxes", housewares: "boxes", carpets: "boxes", "baby goods": "boxes", "party goods": "boxes", restaurant: "greens", noodles: "greens", chicken: "boxes", "fried chicken": "boxes", smoothies: "greens", desserts: "boxes", "food centre": "greens" };

const known = new WeakMap(), chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** Where a van stands with its middle `s` metres along a way: { x, y, yaw }, as near to the kerb as it gets. */
export function standsAt(road, s) {
  const { x, y, yaw } = onWay(road, s), left = pulls(road, s);
  return { x: x - Math.cos(yaw) * left, y: y + Math.sin(yaw) * left, yaw };
}
const pulls = (road, s) => Math.max(0, Math.min(2, reach(road, s, 2) - VAN.half - SPARE));
/** A place in the frame of a van that stands somewhere: metres on from its middle, and to the left. */
export const about = ({ x, y, yaw }, on, left) => [x + Math.sin(yaw) * on - Math.cos(yaw) * left, y + Math.cos(yaw) * on + Math.sin(yaw) * left];
/** On the pavement beside it or behind it, `on` metres on from its middle, or null where there is no room. */
export function pavement(world, p, on) {
  for (let left = 1.4; left < 5; left += 0.2) { const at = about(p, on, left); if (world.kerbs.close(...at) > 0.35 && clearance(solidsOf(world), ...at) > 0.34) return at; }
  return null;
}
/** Whether it may stand there: where it is out of the way of the traffic, on no crossing, at the mouth of no road, and not where a bus stops or has to get back in after one. */
function stands(world, road, s) {
  if (s < 60 || s > road.long - 60 || pulls(road, s) < 1.45) return false;
  for (let d = -10; d <= 7; d += 4) { const wide = reach(road, s + d, 0); if (wide < 2.3 || wide > 3.8) return false; }
  if (road.walks.some((w) => w.s > s - w.half - 8 && w.s < s + w.half + 12) || road.stops.some((at) => at > s - 9 && at < s + 34)) return false;
  const p = standsAt(road, s);
  return [2, -BEHIND].every((on) => pavement(world, p, on));
}
/** Every shop that has things brought, with where a van stops for it: { shop, door, goods, way, s }. */
export function dropsOf(world) {
  if (known.has(world)) return known.get(world).drops;
  const roads = waysOf(world), stops = (world.buses?.stops ?? []).map(({ x, y }) => roads.map((road) => road.beside(x, y)));
  roads.forEach((road, i) => { road.stops = stops.map((both) => both[i]).filter(({ left }) => left > 0 && left < 9).map(({ s }) => s); });
  const drops = [];
  for (const shop of world.shops ?? []) {
    const goods = GOODS[shop.trade], door = goods && shop.hours && shop.open !== "shutter" ? doorOf(shop) : null;
    if (!door) continue;
    const step = [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7], sides = roads.map((road, way) => ({ way, ...road.beside(...step) })).filter(({ left }) => left > 2.5 && left < FAR).sort((a, b) => a.left - b.left), [side] = sides;
    if (!side) continue;
    const s = [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, -8].map((d) => side.s + BEHIND + d).find((at) => stands(world, roads[side.way], at) && wayRound(world, pavement(world, standsAt(roads[side.way], at), -BEHIND), step));
    if (s !== undefined) drops.push({ shop, door, goods, way: side.way, s });
  }
  known.set(world, { drops, days: new Map() });
  return drops;
}

/** The vans of a day by its number, as runs like those of sim/refuse.js: { id, way, size, van, calls, points, from, to }, in minutes after the midnight before it. Fewer come on a Sunday. */
export function vansOf(world, day) {
  if (!world.town || !world.lived || !world.routes?.length) return [];
  const drops = dropsOf(world), { days } = known.get(world);
  if (days.has(day)) return days.get(day);
  const roads = waysOf(world), sunday = (((day + 4) % 7) + 7) % 7 === 0, runs = [], had = new Set();
  for (let i = 0; i < MANY; i++) {
    const from = FIRST + i * EVERY + chance(day, i) * 6;
    if (chance(day, i + 20) > (sunday ? 0.35 : 0.9)) continue;
    // Whoever is open by the time it gets there, and has not had anything yet.
    const opens = ({ s, shop: { hours } }) => { const t = from + s / DRIVES / 60; return hours.always || (t > hours.opens + 4 && t < hours.shuts - 60); };
    const all = drops.filter((d) => !had.has(d.shop) && opens(d)).map((d, n) => [chance(day * 3 + i, n) + (d.way === (i + day) % 2 ? 0 : 1), d]).sort((a, b) => a[0] - b[0]).map(([, d]) => d), way = all[0]?.way, list = all.filter((d) => d.way === way && d.goods === all[0].goods), calls = [];
    for (const d of list) if (calls.length < CALLS && calls.every((o) => Math.abs(o.s - d.s) > 45)) calls.push({ ...d });
    if (!calls.length) continue;
    calls.sort((a, b) => a.s - b.s);
    let t = from, s = 0;
    for (const [n, call] of calls.entries()) { had.add(call.shop); t += (call.s - s) / (DRIVES - 1) / 60 + 0.1; call.at = t; call.trips = chance(day + n, i + 60) < 0.4 ? 1 : 2; t = call.leaves = t + STAYS[0] + STAYS[1] * chance(day + n, i + 80); s = call.s; }
    const long = roads[way].long, points = [[from, 0], ...calls.flatMap(({ s: at, at: a, leaves }) => [[a, at], [leaves, at]]), [t + (long - s) / (DRIVES - 1) / 60, long]];
    runs.push({ id: `van ${day} ${i}`, van: true, size: VAN, look: Math.floor(chance(day, i + 100) * 3), way, calls, points, from, to: points.at(-1)[0] });
  }
  days.set(day, runs);
  return runs;
}

/** What sim/traffic.js asks, for the lorry and the vans alike: the run that is on the road at a minute `t` of a day, with its times counted as `t` is, and how far it has pulled in, `s` metres along it. */
export function createRounds(world, date) {
  const refuse = createRefuse(world, date), day = Math.round(Date.UTC(date.y, date.m - 1, date.d) / 864e5);
  return {
    due(t) {
      const lorry = refuse.due(t), d = Math.floor(t / 1440);
      if (lorry) return lorry;
      const run = t - d * 1440 < FIRST ? null : vansOf(world, day + d).find((r) => t - d * 1440 >= r.from && t - d * 1440 < r.to);
      return run ? { ...run, add: d * 1440 } : null;
    },
    aside(run, s) {
      if (!run.van) return refuse.aside(run, s);
      const near = Math.min(...run.calls.map((call) => Math.abs(s - call.s) + (s > call.s ? 4 : 0)));
      return near > 34 ? 0 : pulls(waysOf(world)[run.way], s) * (1 - ease((near - 6) / 24));
    },
  };
}
