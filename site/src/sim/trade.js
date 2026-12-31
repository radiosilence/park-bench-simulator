import { bankHoliday, kindOf } from "./buses.js";
import { doorOf, wayRound } from "./footing.js";
import { called, isLit } from "./hours.js";
import { clearance, gap, solidsOf, stood } from "./solid.js";
import { linesOf } from "./strollers.js";

// Whoever belongs to the things of sim/lived.js: which shop somebody comes out of to put a thing out or take it in and how often they have to go, who is at the
// works and when, and how many are at the pub, in it and before it. draw/trade.js and draw/inn.js have them do it.

const chance = (...a) => { const s = Math.sin(a.reduce((sum, v, i) => sum + v * (12.9898 + i * 37.719), 1.7)) * 43758.5453; return s - Math.floor(s); };
const after = ({ y, m, d }, n) => { const at = new Date(Date.UTC(y, m - 1, d + n)); return { y: at.getUTCFullYear(), m: at.getUTCMonth() + 1, d: at.getUTCDate(), w: at.getUTCDay() }; };
/** The day that a minute falls on, and the minute of that. */
const dayAt = (date, t) => { const n = Math.floor(t / 1440); return [after(date, n), t - n * 1440]; };

// --- putting out and taking in

const is = (forms, name) => forms.some((f) => f.startsWith(name));
/**
 * What somebody goes to and fro with to make one place look as it should, from the `forms` that are out there: { load, out, then } for each time, with
 * what is out there after it. Nothing if it is no business of the shop's.
 */
export function tripsFor(one, now, want) {
  switch (one.k) {
    case "menu": return [...(now.length ? [{ load: "board", out: false, then: [] }] : []), ...(want.length ? [{ load: "board", out: true, then: want }] : [])];
    case "crates":
      if (is(want, "crates")) return [...(is(now, "props") ? [] : [{ load: is(now, "stack") ? null : "crates", out: true, then: ["props"] }]), { load: "fruit", out: true, then: want }];
      return [...(is(now, "crates") ? [{ load: "fruit", out: false, then: ["props"] }] : []), ...(is(want, "stack") ? [{ load: null, out: true, then: want }] : [{ load: "crates", out: false, then: [] }])];
    case "bags": return !now.length && want.length ? [{ load: "sacks", out: true, then: want.filter((f) => f.startsWith("bags")) }, ...(want.length > 1 ? [{ load: "card", out: true, then: want }] : [])] : null;
    case "trays": return now.length && !want.length ? [{ load: "trays", out: false, then: [] }] : null;
    default: return null;
  }
}
/** What the two behind the lorry take between them from a heap. */
export const loadsOf = (forms) => (is(forms, "bags") ? ["sacks", ...(forms.length > 1 ? ["card"] : [])] : []);

const FAR = 16; // metres from a thing within which its shop is
const homes = new WeakMap();
/** The door that the things of a place come out of: that of the nearest shop with its hours, or nothing where no door of it is drawn. */
export function homeOf(world, one) {
  if (!homes.has(world)) homes.set(world, world.shops.filter(({ open, hours }) => open && open !== "shutter" && hours).map((shop) => doorOf(shop)).filter(Boolean));
  const own = homes.get(world).filter(({ shop: { hours: h } }) => h.opens === one.opens && h.shuts === one.shuts && !h.always === !one.always).map((door) => [Math.hypot(door.at[0] - one.x, door.at[1] - one.y), door]).sort((a, b) => a[0] - b[0])[0];
  return own && own[0] < FAR ? own[1] : null;
}
/** Where somebody stands who has come to a thing, and the way there from its door: { door, at, yaw, way }. Null if there is none. */
export function errandTo(world, one) {
  const door = homeOf(world, one);
  if (!door) return null;
  const from = [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7], past = inTheWay(world, one);
  for (const { at, yaw } of besides(world, one, from, past)) { const way = wayRound(world, from, at, { past }); if (way) return { door, from, at, yaw, way }; }
  return null;
}
/** What else may be out near a place, and the thing itself. */
const inTheWay = (world, one) => (world.lived?.comes ?? []).filter((o) => o.k !== "umbrella" && Math.hypot(o.x - one.x, o.y - one.y) < 14).flatMap(stood);
/** The places beside a thing where somebody has room, the nearest to `from` first, each with the way they face there. */
export function besides(world, one, [x, y], past = inTheWay(world, one), on = () => false) {
  const solids = solidsOf(world), own = stood(one), out = [];
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2, e = Math.sin(t), n = Math.cos(t);
    for (let r = 0.4; r < 1.5; r += 0.1) {
      const at = [one.x + e * r, one.y + n * r];
      if (own.some((s) => gap(s, ...at)[0] < 0.34)) continue;
      if (clearance(solids, ...at) > 0.3 && past.every((s) => gap(s, ...at)[0] > 0.3) && (!world.kerbs || on(...at) || world.kerbs.close(...at) > 0.3)) out.push({ at, yaw: t + Math.PI, far: Math.hypot(at[0] - x, at[1] - y) + r });
      break;
    }
  }
  return out.sort((a, b) => a.far - b.far);
}

// --- the works

const STARTS = 480, STOPS = 990, NOON = 780, TEA = [[600, 615], [750, 785]]; // minutes at which they come and go, and go on a Saturday, and when they have their tea
/** What the two at the works are at: "works", or "tea", or nothing when there is nobody there. `air` is the weather. */
export function atWork(date, t, air = {}) {
  const [day, m] = dayAt(date, t);
  if (day.w === 0 || bankHoliday(day) || m < STARTS || m >= (day.w === 6 ? NOON : STOPS) || (air.gust ?? 0) > 15 || (air.rain ?? 0) > 2.5) return null;
  return TEA.some(([from, to]) => m >= from && m < to) ? "tea" : "works";
}
/** Where they stand at each kind of works, as `on` along the way it looks and `off` to the left of that, `down` in a hole or `up` on the boards, and what each has to do. */
const CREW = {
  hole: [{ does: "digs", on: -0.5, off: 0.05, down: 0.32, faces: 0 }, { does: "minds", on: 0.7, off: 1.55, faces: 90 }],
  trench: [{ does: "digs", on: -0.4, off: 0, down: 0.32, faces: 0 }, { does: "minds", on: 0.5, off: -1.2, faces: -90 }],
  skip: [{ does: "carries", on: 0.6, off: 1.45, faces: 90 }, { does: "sorts", on: -0.9, off: 1.35, faces: 90 }],
  scaffold: [{ does: "hammers", on: 0.7, off: 1.1, up: 2.7, faces: 180 }, { does: "foots", on: 1.75, off: -1.2, faces: 180 }],
};
/** Both of them on a day: { does, x, y, yaw, down, up }, and for whoever carries, the `way` to and fro between the skip and the nearest door. */
export function crewOf(world) {
  const { works } = world.today ?? {};
  if (!works) return [];
  const t = (works.f * Math.PI) / 180, e = Math.sin(t), n = Math.cos(t), solids = solidsOf(world), lines = linesOf(world);
  const at = (on, off) => [works.x + e * on - n * off, works.y + n * on + e * off], fits = ([x, y]) => clearance(solids, x, y) > 0.28 && !(world.kerbs?.close(x, y) < 0.25), clear = ([x, y]) => lines.every(({ p }) => p.every(([u, v]) => Math.hypot(u - x, v - y) > 0.75));
  return CREW[works.kind].map(({ does, on, off, faces, down = 0, up = 0 }) => {
    let spot = at(on, off);
    // On the pavement they are out of the way of whoever comes by, and in nothing.
    if (!down && !up) spot = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3].flatMap((u) => [0, 0.2, 0.4, 0.6].map((v) => at(on + u, off + Math.sign(off) * v))).sort((a, b) => clear(b) - clear(a)).find(fits);
    if (!spot) return null;
    const one = { does, x: spot[0], y: spot[1], yaw: t + (faces * Math.PI) / 180, down, up };
    if (does === "carries") {
      const doors = world.shops.map((shop) => shop.wall && doorOf(shop)).filter((d) => d && Math.hypot(d.at[0] - one.x, d.at[1] - one.y) < 22).sort((a, b) => Math.hypot(a.at[0] - one.x, a.at[1] - one.y) - Math.hypot(b.at[0] - one.x, b.at[1] - one.y));
      for (const door of doors.slice(0, 3)) { const from = [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7], way = wayRound(world, from, spot); if (way) return { ...one, door, from, way }; }
      return { ...one, does: "sorts" };
    }
    return one;
  }).filter(Boolean);
}

// --- the pub

const EVENING = [[660, 0.06], [780, 0.26], [870, 0.16], [990, 0.24], [1050, 0.5], [1140, 0.78], [1230, 1], [1320, 0.92], [1380, 0.5], [1400, 0.12]], WEEK = [0.55, 0.32, 0.42, 0.42, 0.66, 1, 0.92]; // how full it is from when it opens until it shuts, and on each day from Sunday
/** The house that can be gone into, if a place has one: its shop, and its door. */
export function houseOf(world) { const shop = (world.shops ?? []).find((s) => s.room === "pub"); return shop ? { shop, door: doorOf(shop) } : null; }
/**
 * How the pub is at a minute: `full` from 0 to 1, how many are seen `inside`, how many stand `outside` it, how many of those only came out to `smoke`, and how many go in or come out in an `hour`.
 * New Year's Eve is as good as a Friday.
 */
export function atPub({ hours }, date, t, air = {}) {
  const [day, m] = dayAt(date, t), late = m < 300 ? after(day, -1) : day, on = m < 300 ? m + 1440 : m, none = { full: 0, inside: 0, outside: 0, smoke: 0, hour: 0 };
  if (!isLit({ open: true, hours }, on) || kindOf(late) === null) return none;
  const i = EVENING.findIndex(([at]) => at > on), [a, p] = EVENING[i < 0 ? EVENING.length - 1 : Math.max(0, i - 1)], [b, q] = i < 0 ? [a + 1, p] : EVENING[i], full = (p + ((q - p) * (on - a)) / (b - a)) * (late.m === 12 && late.d === 31 ? 1 : WEEK[late.w]);
  const { rain = 0, temp = 10, gust = 0 } = air, fair = rain > 0.3 || gust > 15 ? 0 : Math.min(1, Math.max(0.3, (temp + 4) / 18)) * (rain > 0.05 ? 0.4 : 1), some = full * 7 * fair, round = Math.floor(on / 9);
  const outside = Math.min(6, Math.round(some + (chance(late.d, round) - 0.5) * 0.9 * Math.min(1, some)));
  return { full, inside: Math.round(full * 15), outside, smoke: Math.min(outside, temp < 6 ? Math.ceil(outside * 0.7) : Math.ceil(outside * 0.35)), hour: called({ hours }, on) === "time" ? 8 + full * 60 : full * 46 };
}
const GROUPS = [[4.6, 1.3], [8.2, 1.15], [-1.1, 1.3]], RING = [[-0.42, 0], [0.42, 0.1], [0.05, 0.72]]; // where those outside gather, as metres along the front and out from it, and where each stands in a group
/** The places outside where somebody with a glass has room and is in nobody's way, each with the middle of its group: { x, y, yaw, group }. */
export function outsideOf(world, { shop }) {
  const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], solids = solidsOf(world), lines = linesOf(world);
  const at = (s, d) => [ax + u[0] * s + u[1] * d, ay + u[1] * s - u[0] * d];
  return GROUPS.flatMap(([s, d], group) => RING.map(([along, out]) => { const [x, y] = at(s + along, d + out), [mx, my] = at(s, d + 0.3); return { x, y, yaw: Math.atan2(mx - x, my - y), group }; }))
    .filter(({ x, y }) => clearance(solids, x, y) > 0.3 && !(world.kerbs?.close(x, y) < 0.6) && lines.every(({ p }) => p.every(([v, w]) => Math.hypot(v - x, w - y) > 0.8)));
}
