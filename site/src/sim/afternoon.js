import { lightAt, SUN, SHADE, DAPPLE } from "./shade.js";
import { sunDay } from "./sun.js";

export const LENGTH = 180; // minutes from the start of an afternoon to sunset
export const ENDS = [-1, 1];
export const END_OFFSET = 0.42; // metres from the middle of the bench to each end's sitter

/** Where a sitter is, in grid metres. Benches face `f` degrees clockwise from grid north; end 1 is the sitter's right. */
export function sitterAt(seat, end) {
  const f = (seat.f * Math.PI) / 180;
  return { x: seat.x + Math.cos(f) * end * END_OFFSET, y: seat.y - Math.sin(f) * end * END_OFFSET };
}

/** The last hours of one day: the light at both ends of every seat, minute by minute, and how far apart the seats are. */
export function createAfternoon(world, date, { start } = {}) {
  const day = sunDay(world, date), from = start ?? day.sunset - LENGTH, minutes = day.sunset - from, n = world.seats.length;
  const light = new Uint8Array(n * 2 * (minutes + 1));
  const spots = world.seats.map((seat) => ENDS.map((end) => sitterAt(seat, end)));
  for (let m = 0; m <= minutes; m++) {
    const sun = day.at(from + m);
    for (let s = 0; s < n; s++) for (let e = 0; e < 2; e++) light[(s * 2 + e) * (minutes + 1) + m] = lightAt(world, spots[s][e].x, spots[s][e].y, sun);
  }
  const at = (seat, e, t) => light[(seat * 2 + e) * (minutes + 1) + Math.min(minutes, Math.max(0, Math.floor(t - from)))];
  let last = { seat: 0, end: 0, t: from };
  for (let s = 0; s < n; s++) for (let e = 0; e < 2; e++) for (let t = day.sunset; t > last.t; t--) if (at(s, e, t) === SUN) { last = { seat: s, end: e, t }; break; }
  return {
    world, day, date, start: from, sunset: day.sunset, minutes, seats: n,
    /** Light on seat number `seat`, end 0 (left) or 1 (right), at a London minute. */
    at,
    last,
    /** Whole minutes on foot, allowing a quarter extra for paths that wander. */
    walk: (a, b) => (a === b ? 0 : Math.max(1, Math.round((Math.hypot(world.seats[a].x - world.seats[b].x, world.seats[a].y - world.seats[b].y) * 1.25) / 80))),
  };
}

export { SUN, SHADE, DAPPLE };
