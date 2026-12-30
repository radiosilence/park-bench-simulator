import { rad, OBLIQUITY, turned, dayStart, sunPosition } from "./sun.js";

// Where the moon is and how much of it is lit, by the largest terms of Meeus's sums: good to about half a degree, its own width.
const { sin, cos, tan, asin, acos, atan2 } = Math;

/** Azimuth clockwise from true north and altitude, both radians, as seen from a place and not from the middle of the Earth. */
export function moonPosition(ms, lat, lon) {
  const d = ms / 864e5 - 0.5 + 2440588 - 2451545;
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d), D = rad * (297.85 + 12.190749 * d), S = rad * (357.529 + 0.98560028 * d);
  const l = L + rad * (6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(S) - 0.114 * sin(2 * F) + 0.059 * sin(2 * D - 2 * M) + 0.057 * sin(2 * D - S - M) + 0.053 * sin(2 * D + M) + 0.046 * sin(2 * D - S));
  const b = rad * (5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F) + 0.173 * sin(2 * D - F) + 0.055 * sin(2 * D - M + F) + 0.046 * sin(2 * D - M - F));
  const dec = asin(sin(b) * cos(OBLIQUITY) + cos(b) * sin(OBLIQUITY) * sin(l)), ra = atan2(sin(l) * cos(OBLIQUITY) - tan(b) * sin(OBLIQUITY), cos(l));
  const phi = rad * lat, hour = rad * turned(d) + rad * lon - ra, high = asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(hour));
  // It is near enough for somebody at the side of the Earth to see it up to a degree lower.
  return { azimuth: atan2(sin(hour), cos(hour) * sin(phi) - tan(dec) * cos(phi)) + Math.PI, altitude: high - asin((6378 / (385001 - 20905 * cos(M))) * cos(high)) };
}

/**
 * The moon over a place, `at(minutes)` of a date in London as `sunDay` has the sun, with `full`, the share of its face that
 * is lit, from 0 to 1.
 */
export function moonDay(place, date) {
  const start = dayStart(date), turn = place.convergence * rad;
  return {
    at(minutes) {
      const ms = start + minutes * 60000, { azimuth, altitude } = moonPosition(ms, place.lat, place.lon), sun = sunPosition(ms, place.lat, place.lon), a = azimuth + turn;
      const apart = acos(Math.min(1, Math.max(-1, sin(altitude) * sin(sun.altitude) + cos(altitude) * cos(sun.altitude) * cos(azimuth - sun.azimuth))));
      return { x: sin(a), y: cos(a), rise: tan(altitude), azimuth: a, altitude, full: (1 - cos(apart)) / 2, apart };
    },
  };
}

/** How far down the sun has to be, in radians, before the moon is what throws the shadows. */
export const MOONLIT = -0.12;
