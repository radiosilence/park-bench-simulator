// Solar position after Meeus via the suncalc formulation, as in bpp-sun: good to a fraction of a degree, which is well
// inside the error of a 1m surface model.
export const rad = Math.PI / 180, OBLIQUITY = rad * 23.4397;
/** Degrees that the Earth has turned under the stars, `d` days after noon on the first of January 2000. */
export const turned = (d) => 280.16 + 360.9856235 * d;

/** Azimuth clockwise from true north and altitude, both radians. */
export function sunPosition(ms, lat, lon) {
  const d = ms / 864e5 - 0.5 + 2440588 - 2451545;
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(L));
  const ra = Math.atan2(Math.sin(L) * Math.cos(OBLIQUITY), Math.cos(L));
  const phi = rad * lat, hour = rad * turned(d) + rad * lon - ra;
  return {
    azimuth: Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI,
    altitude: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hour)),
  };
}

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
});
function london(ms) {
  const f = Object.fromEntries(parts.formatToParts(ms).map((p) => [p.type, +p.value]));
  return { y: f.year, m: f.month, d: f.day, minutes: f.hour * 60 + f.minute, seconds: f.second };
}

/** UTC ms of midnight London wall-clock minutes 0 on a date, from its offset at noon. */
export function dayStart({ y, m, d }) {
  const noon = Date.UTC(y, m - 1, d, 12), f = london(noon);
  return noon - f.minutes * 60000;
}

/** Whether something is a day there has been or will be, within a couple of centuries. */
export function isDate(date) {
  const { y, m, d } = date ?? {};
  if (![y, m, d].every(Number.isInteger) || y < 1900 || y > 2199) return false;
  const at = new Date(Date.UTC(y, m - 1, d));
  return at.getUTCMonth() === m - 1 && at.getUTCDate() === d;
}
export const today = () => london(Date.now());
/** The date so many days after another. */
export const dayAfter = ({ y, m, d }, days = 1) => { const at = new Date(Date.UTC(y, m - 1, d + days)); return { y: at.getUTCFullYear(), m: at.getUTCMonth() + 1, d: at.getUTCDate() }; };

/**
 * The sun over a place on one date: `at(minutes)` takes London wall-clock minutes and may be fractional. It is up from `sunrise` until
 * `sunset`, and again from `dawn`, which is after the midnight and so more than 1440. `wall` is what a clock says at any of
 * those minutes: it goes round at midnight, and is put on or back in the night when the others are.
 */
export function sunDay(place, date) {
  const start = dayStart(date), turn = place.convergence * rad;
  const at = (minutes) => {
    const { azimuth, altitude } = sunPosition(start + minutes * 60000, place.lat, place.lon), a = azimuth + turn;
    // Grid east and north, and metres of rise per metre along the ground.
    return { x: Math.sin(a), y: Math.cos(a), rise: Math.tan(altitude), azimuth: a, altitude };
  };
  let sunset = 12 * 60, sunrise = sunset;
  while (sunset < 24 * 60 && at(sunset).altitude > 0) sunset++;
  while (sunrise > 0 && at(sunrise - 1).altitude > 0) sunrise--;
  const next = dayAfter(date), changes = Date.UTC(next.y, next.m - 1, next.d, 1), put = (dayStart(next) - start) / 60000 - 1440;
  let dawn = 1440;
  while (dawn < 2160 && !(at(dawn).altitude > 0)) dawn++;
  const wall = (minutes) => (minutes < 1440 ? minutes : minutes - 1440 - (start + minutes * 60000 >= changes ? put : 0));
  return { date, at, sunrise, sunset, dawn, next, wall };
}
