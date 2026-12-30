import { lightAt, SUN, SHADE, DAPPLE } from "./shade.js";
import { sunDay } from "./sun.js";

export const LENGTH = 180; // minutes from the start of an afternoon to sunset
export const ENDS = [-1, 1];
const UNKNOWN = 255;
export const END_OFFSET = 0.42; // metres from the middle of the bench to each end's sitter

/** Where a sitter is, in grid metres. Benches face `f` degrees clockwise from grid north; end 1 is the sitter's right. */
export function sitterAt(seat, end) {
  const f = (seat.f * Math.PI) / 180;
  return { x: seat.x + Math.cos(f) * end * END_OFFSET, y: seat.y - Math.sin(f) * end * END_OFFSET };
}

/** How much leaf is on the trees, from 0 in winter to 1 in summer. The scan's crowns are drawn and counted as full. */
export function leafiness({ m, d }) {
  const day = (m - 1) * 30.4 + d, ramp = (from, to) => Math.min(1, Math.max(0, (day - from) / (to - from)));
  return day < 200 ? ramp(92, 135) : 1 - ramp(302, 340);
}

/**
 * The last hours of one day: the light at both ends of every seat, minute by minute, and how far apart the seats are. It
 * begins at `start`, or three hours before sunset; the light can be asked for at any minute the sun is up.
 */
export function createAfternoon(world, date, { start, minutes: length = LENGTH } = {}) {
  const day = sunDay(world, date), { sunrise, sunset } = day, from = Math.min(sunset - 1, Math.max(sunrise, start ?? sunset - length)), n = world.seats.length;
  const suns = [], span = sunset - sunrise + 1, light = new Uint8Array(n * 2 * span).fill(UNKNOWN), leaf = leafiness(date);
  const spots = world.seats.map((seat) => ENDS.map((end) => sitterAt(seat, end)));
  const at = (seat, e, t) => {
    const m = Math.min(span - 1, Math.max(0, Math.floor(t) - sunrise)), i = (seat * 2 + e) * span + m;
    if (light[i] === UNKNOWN) light[i] = lightAt(world, spots[seat][e].x, spots[seat][e].y, (suns[m] ??= day.at(sunrise + m)));
    return light[i];
  };
  // Three hours of it are worked out now; what comes before them waits until somebody asks.
  for (let t = Math.max(from, sunset - LENGTH); t <= sunset; t++) for (let s = 0; s < n; s++) for (const e of [0, 1]) at(s, e, t);
  const dapple = 0.1 + 0.4 * leaf;
  /** Minutes of harm done by one minute in this light. Bare branches let most of the sun through. */
  const chill = (l) => (l === SUN ? 0 : l === DAPPLE ? dapple : 1);
  /** The same for a cold can, which the sun spoils and the shade keeps. */
  const warming = (l) => (l === SUN ? 1 : l === DAPPLE ? 0.05 + 0.5 * (1 - leaf) : 0);
  /** Minutes until `limit` of harm has been done at a seat, at one end or, with none given, at whichever is kinder. */
  function lasts(seat, end, t, { limit = 1, cold = false } = {}) {
    const harms = cold ? warming : chill;
    let harm = 0, m = 0;
    for (; t + m < sunset; m++) {
      harm += end === undefined ? Math.min(harms(at(seat, 0, t + m)), harms(at(seat, 1, t + m))) : harms(at(seat, end, t + m));
      if (harm >= limit) break;
    }
    return m;
  }
  let last = { seat: 0, end: 0, t: from };
  for (let s = 0; s < n; s++) for (let e = 0; e < 2; e++) for (let t = sunset; t > last.t; t--) if (at(s, e, t) === SUN) { last = { seat: s, end: e, t }; break; }
  return {
    world, day, date, leaf, start: from, sunrise, sunset, minutes: sunset - from, seats: n,
    /** Light on seat number `seat`, end 0 (left) or 1 (right), at a London minute. */
    at, chill, warming, lasts,
    last,
    /** Whole minutes on foot, allowing a quarter extra for paths that wander. */
    walk: (a, b) => (a === b ? 0 : Math.max(1, Math.round((Math.hypot(world.seats[a].x - world.seats[b].x, world.seats[a].y - world.seats[b].y) * 1.25) / 80))),
  };
}

export { SUN, SHADE, DAPPLE };
