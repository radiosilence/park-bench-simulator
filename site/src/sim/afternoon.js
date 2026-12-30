import { lightAt, evergreen, SUN, SHADE, DAPPLE, HEART } from "./shade.js";
import { sunDay } from "./sun.js";
import { sideOf, openSide } from "./sides.js";
import { heightAt, GROUND, SOLID, CROWN, UNDER } from "./world.js";
import { kindOf, onBench, share, SUNNY, DROPS } from "./weather.js";
import { SOAKED, nip } from "./things.js";
import { frontsOf, isLit, lightsAt } from "./hours.js";

export const PACES = 80; // metres to a minute on foot

export const LENGTH = 180; // minutes from the start of an afternoon to sunset
export const ENDS = [-1, 1];
const UNKNOWN = 255;
export const END_OFFSET = 0.42; // metres from the middle of the bench to each end's sitter

/** Where a sitter is, in grid metres. Benches face `f` degrees clockwise from grid north; `end` is 1 at the sitter's right and -1 at the left. */
export function sitterAt(seat, end) {
  const f = (seat.f * Math.PI) / 180;
  return { x: seat.x + Math.cos(f) * end * END_OFFSET, y: seat.y - Math.sin(f) * end * END_OFFSET };
}

/** How much leaf is on the trees, from 0 in winter to 1 in summer. The scan's crowns are drawn and counted as full. */
export function leafiness({ m, d }) {
  const day = (m - 1) * 30.4 + d, ramp = (from, to) => Math.min(1, Math.max(0, (day - from) / (to - from)));
  return day < 200 ? ramp(92, 135) : 1 - ramp(302, 340);
}

/** How much of it is lying about, from none in summer to all of it at the end of the year. */
export const leavesDown = ({ m, d }) => { const day = (m - 1) * 30.4 + d; return Math.min(1, Math.max(0, day > 200 ? (day - 265) / 45 : (85 - day) / 50)); };
const CLOSE = 12; // metres from a lit shop front that somebody still has some good of it
const OUT = 0.25; // the share of the sun that has to get through the clouds before anybody is in it, or out of it
const MIST = 0.35, SIGHT = [420, 130]; // how thick mist has to be to hide a bench, and metres seen through the thinnest and thickest of it

/** How much of the rain is kept off somebody sitting at a point, from 0 to 1: all of it by a roof or a thick crown in leaf, and next to none by a bare tree. */
export function coverAt(world, x, y, leaf) {
  const ground = heightAt(world, x, y, GROUND), crown = heightAt(world, x, y, CROWN);
  if (heightAt(world, x, y, SOLID) > ground + 1.8) return 1;
  return crown < ground + 2 ? 0 : Math.min(1, Math.max(0, (crown - heightAt(world, x, y, UNDER) - 0.6) / 1.9)) * (0.25 + 0.75 * leaf);
}
/** The wall a point is up against, if there is one: which way it is, and how much of the rain it keeps off when that is where the wind is from. */
export function wallAt(world, x, y) {
  const ground = heightAt(world, x, y, GROUND);
  for (let far = 0.5; far < 4; far += 0.5) for (let k = 0; k < 16; k++) {
    const east = Math.sin((k * Math.PI) / 8), north = Math.cos((k * Math.PI) / 8);
    if (heightAt(world, x + east * far, y + north * far, SOLID) > ground + 2.2) return { east, north, keeps: 0.5 * Math.min(1, (4 - far) / 3) };
  }
  return null;
}
const HOLDS = { plank: 1, table: 0.9 }, SLATS = 0.7, SOAKS = 15; // the most water that stays on each kind of bench, which runs off between slats, and the minutes between one look at it and the next

/**
 * The last hours of one day and the night after it: the light at both ends of every seat, minute by minute, and how far apart the seats are. The
 * ends are 0 and 1 as the seat is mapped, on whichever side of it one sits, and `sides` is the side each is begun on. It
 * begins at `start`, or three hours before sunset; the light can be asked for at any minute from `sunrise` on. After `sunset` it is dark, until `dawn`.
 *
 * `holder.sky` is the weather, which may come later than the afternoon does; without one it is clear. Cloud takes nothing
 * from anybody, because there is no sun to be out of. Rain wets whoever has nothing overhead, and then the sun is no matter.
 */
export function createAfternoon(world, date, { start, minutes: length = LENGTH, sky: holder = null } = {}) {
  const day = sunDay(world, date), { sunrise, sunset, dawn } = day, from = Math.min(dawn - 1, Math.max(sunrise, start ?? sunset - length)), n = world.seats.length;
  const suns = [], span = sunset - sunrise + 1, light = new Uint8Array(n * 4 * span).fill(UNKNOWN), leaf = leafiness(date);
  const sides = world.seats.map((seat) => openSide(world, seat)), spots = world.seats.map((seat) => [0, 1].map((side) => ENDS.map((end) => sitterAt(sideOf(seat, side), side ? -end : end))));
  // Turning round on a bench leaves you where you were; at a table it takes you to the other side.
  const apart = world.seats.map((seat) => seat.kind === "table");
  const at = (seat, e, t, side = sides[seat]) => {
    const m = Math.min(span - 1, Math.max(0, Math.floor(t) - sunrise)), k = apart[seat] ? side : 0, i = (seat * 4 + k * 2 + e) * span + m;
    if (light[i] === UNKNOWN) {
      const { x, y } = spots[seat][k][e], sun = (suns[m] ??= day.at(sunrise + m));
      light[i] = lightAt(world, x, y, sun);
      // When the rest are bare, a tree in leaf is as good as a wall.
      if (light[i] === DAPPLE && leaf < 0.5 && evergreen(world, x, y, heightAt(world, x, y) + HEART, sun)) light[i] = SHADE;
    }
    return light[i];
  };
  // Three hours of it are worked out now; what comes before them waits until somebody asks.
  for (let t = Math.max(Math.min(from, sunset), sunset - LENGTH); t <= sunset; t++) for (let s = 0; s < n; s++) for (const e of [0, 1]) at(s, e, t);
  // --- the weather, a minute at a time
  let read = null, minutes = [], over = new Map(), covers = [], walls = [], soaked = [];
  function now(t) {
    const sky = holder?.sky ?? null, m = Math.min(dawn, Math.max(0, Math.floor(t)));
    if (sky !== read) { read = sky; minutes = []; over = new Map(); soaked = []; }
    return sky && (minutes[m] ??= sky.at(m));
  }
  /** Whether the sun is out over a seat, whoever it falls on there. */
  function shines(seat, t) {
    if (t >= sunset) return false;
    const air = now(t);
    if (!air) return true;
    const m = Math.floor(t), key = m * n + seat;
    if (!over.has(key)) over.set(key, read.through(m, world.seats[seat].x, world.seats[seat].y, (suns[m - sunrise] ??= day.at(m))) >= OUT);
    return over.get(key);
  }
  const rains = (t) => (now(t)?.rain ?? 0) > DROPS;
  function cover(seat, e, side) {
    const k = apart[seat] ? side : 0;
    return (covers[seat * 4 + k * 2 + e] ??= coverAt(world, spots[seat][k][e].x, spots[seat][k][e].y, leaf));
  }
  /** The share of the rain that lands on somebody there, from 0 to 1, allowing for a wall if the wind is from that side of them. */
  function open(seat, e, t, side = sides[seat]) {
    const k = seat * 4 + (apart[seat] ? side : 0) * 2 + e, wall = (walls[k] ??= [wallAt(world, spots[seat][(k >> 1) & 1][e].x, spots[seat][(k >> 1) & 1][e].y)])[0], air = wall && now(t);
    return (1 - cover(seat, e, side)) * (air ? 1 - wall.keeps * (0.5 - 0.5 * (air.east * wall.east + air.north * wall.north)) : 1);
  }
  /** How wet a bench is at a minute, from 0 to 1, by all that has fallen on it since midnight and all the sun it has had. */
  function damp(seat, t) {
    if (!now(t)) return 0;
    const line = (soaked[seat] ??= []), holds = HOLDS[world.seats[seat].kind === "table" ? "table" : world.seats[seat].make] ?? SLATS, u = Math.min(dawn, Math.max(0, t)) / SOAKS, i = Math.floor(u);
    const sky = (m) => (open(seat, 0, m) + open(seat, 1, m)) / 2;
    if (!line.length) line.push(Math.min(holds, now(0).wet) * sky(0));
    for (let k = line.length; k <= i + 1; k++) {
      const m = (k - 1) * SOAKS, air = now(m), day = m > sunrise && m < sunset, out = day && line[k - 1] > 0 ? share(air) : 0;
      const sun = out > 0.05 ? (out * [0, 1].reduce((n, e) => { const l = at(seat, e, m); return n + (l === SUN ? 1 : l === DAPPLE ? 0.3 : 0); }, 0)) / 2 : 0;
      line.push(onBench(line[k - 1], air, SOAKS / 60, { open: sky(m), holds, sun, night: !day }));
    }
    return line[i] + (line[i + 1] - line[i]) * (u - i);
  }
  /** What has wetted a bench: `snow` or `frost` that is on it still, `rain` in the last ten hours or lying in puddles, or only `dew`. */
  function wetted(t) {
    const air = now(t);
    if (air.lying > 0.3) return "snow";
    if (air.pools > 0.1) return "rain";
    for (let m = t; m > Math.max(0, t - 600); m -= SOAKS) if (now(m).rain > DROPS) return "rain";
    return air.temp < 1 ? "frost" : "dew";
  }
  // --- after dark
  const fronts = world.seats.map(() => []), lamps = [], spot = (seat, e, side) => (apart[seat] ? side : 0) * 2 + e;
  /** The nearest shop front that is lit and close enough to sit by, or nothing. */
  function front(seat, e, t, side = sides[seat]) {
    if (t < sunset) return null;
    const near = (fronts[seat][spot(seat, e, side)] ??= (({ x, y }) => frontsOf(world).map((f) => ({ ...f, far: Math.hypot(f.x - x, f.y - y) })).filter((f) => f.far < CLOSE).sort((a, b) => a.far - b.far))(spots[seat][apart[seat] ? side : 0][e]));
    return near.find((f) => isLit(f.shop, day.clock(t))) ?? null;
  }
  /** By when the last light close to a bench is out, at whichever end of it: `dawn` for one that never is, and 0 where there is none. */
  function litTill(seat) {
    let last = 0;
    for (const e of [0, 1]) { front(seat, e, sunset); for (const { shop } of fronts[seat][spot(seat, e, sides[seat])]) { const shuts = shop.hours?.shuts ?? 1080, till = shop.hours?.always ? dawn : day.when(shuts)[0] ?? shuts; if (isLit(shop, day.clock(till - 1))) last = Math.max(last, till); } }
    return Math.min(dawn, last);
  }
  /** Whether a lamp or a shop has its light on somebody there. */
  function lamplit(seat, e, t, side = sides[seat]) {
    if (t < sunset) return false;
    const { x, y } = spots[seat][apart[seat] ? side : 0][e], here = (lamps[seat * 4 + spot(seat, e, side)] ??= lightsAt(world, x, y));
    return here.some((l) => !l.shop || isLit(l.shop, day.clock(t)));
  }
  const DRY = 0.85; // as good as a roof
  /** What it is like to sit there: `sun`, `leaves` or `shade` while the sun is out, `cloud`, `dark` once it has set, or `rain` and `dry` for out in it and under something. */
  function feel(seat, e, t, side = sides[seat]) {
    if (rains(t)) return cover(seat, e, side) >= DRY ? "dry" : "rain";
    if (t >= sunset) return "dark";
    if (!shines(seat, t)) return "cloud";
    const l = at(seat, e, t, side);
    return l === SUN ? "sun" : l === DAPPLE ? "leaves" : "shade";
  }
  const dapple = 0.1 + 0.4 * leaf;
  /** Minutes of harm done to a sitter by one minute there. Bare branches let most of the sun through. */
  function harm(seat, e, t, side = sides[seat]) {
    const is = feel(seat, e, t, side);
    return is === "shade" ? 1 : is === "leaves" ? dapple : is === "rain" ? Math.min(1, Math.max(0.1, now(t).rain / SOAKED)) * open(seat, e, t, side) : 0;
  }
  /** The same for a cold can, which the sun spoils and nothing else does. */
  function spoils(seat, e, t, side = sides[seat]) { const is = feel(seat, e, t, side); return is === "sun" ? 1 : is === "leaves" ? 0.05 + 0.5 * (1 - leaf) : 0; }
  /** The harm of a clear day, for what has to come out the same whatever the sky. */
  const fair = (seat, e, t, side) => { const l = at(seat, e, t, side); return l === SUN ? 0 : l === DAPPLE ? dapple : 1; };
  /** The least harm done by a minute at a seat, wherever on it one sits. */
  const kinder = (harms, seat, t) => { let least = Infinity; for (const side of apart[seat] ? [0, 1] : [sides[seat]]) for (const e of [0, 1]) least = Math.min(least, harms(seat, e, t, side)); return least; };
  /**
   * Minutes until `limit` of harm has been done at a seat, at one end of the side it is begun on or, with none given,
   * wherever is kinder. `clear` leaves the weather out of it.
   */
  function lasts(seat, end, t, { limit = 1, cold = false, clear = false } = {}) {
    const harms = cold ? spoils : clear ? fair : harm;
    let harmed = 0, m = 0;
    for (; t + m < sunset; m++) {
      harmed += end === undefined ? kinder(harms, seat, t + m) : harms(seat, end, t + m, sides[seat]);
      if (harmed >= limit) break;
    }
    return m;
  }
  const place = (one) => (typeof one === "number" ? world.seats[one] : one);
  /** Whether one bench can be made out from another, or from any { x, y }. */
  function sees(a, b, t) {
    const mist = now(t)?.mist ?? 0;
    return mist < MIST || a === b || Math.hypot(place(a).x - place(b).x, place(a).y - place(b).y) < SIGHT[0] + (SIGHT[1] - SIGHT[0]) * (mist - MIST) / (1 - MIST);
  }
  let last = { seat: 0, end: 0, t: from < sunset ? from : sunset - LENGTH };
  for (let s = 0; s < n; s++) for (let e = 0; e < 2; e++) for (let t = sunset; t > last.t; t--) if (at(s, e, t) === SUN) { last = { seat: s, end: e, t }; break; }
  return {
    world, day, date, leaf, start: from, sunrise, sunset, dawn, minutes: Math.max(0, sunset - from), seats: n,
    /** What a clock says at a minute, round from midnight and as the hours of shops are counted, and the date it is by then. */
    wall: day.wall, clock: day.clock, dateAt: (t) => (t < 1440 ? date : day.next),
    front, lamplit, litTill, dark: (t) => t >= sunset,
    /** The weather at a minute, or null where none is known. */
    air: (t) => now(t) ?? null,
    /** The harm that the cold of the hour does in a minute after dark, to somebody with nothing against it. */
    nip: (t) => (t < sunset ? 0 : nip(now(t)?.temp ?? 12)),
    /** Light on seat number `seat`, end 0 (left) or 1 (right) as it is mapped, at a London minute, on side 0 or 1. */
    at, sides, open, damp, wetted, feel, harm, spoils, kinder, lasts, shines, rains, sees,
    /** What kind of day it is, and whether there is any sun in it to follow. */
    get kind() { return holder?.sky ? kindOf(holder.sky) : "clear"; },
    get sunny() { return SUNNY.includes(this.kind); },
    last,
    /** Whole minutes on foot between seats, or from any { x, y }, allowing a quarter extra for paths that wander. */
    walk: (a, b) => (a === b ? 0 : Math.max(1, Math.round((Math.hypot(place(a).x - place(b).x, place(a).y - place(b).y) * 1.25) / PACES))),
  };
}

export { SUN, SHADE, DAPPLE };
