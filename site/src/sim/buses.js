import { clocksOf, dayAfter } from "./sun.js";

// The buses of TfL's timetable, from pipeline/buses.mjs. Times are minutes after the midnight before the afternoon, as everywhere.

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", MOST = 61;
/** Writes a list of minutes that only grows as the first of them and the gaps after it, a letter to each; a gap of 61 or more is carried on in the next letter. */
export const pack = ([first, ...rest]) => { let was = first; return `${first}:${rest.map((t) => { let gap = t - was, out = ""; was = t; for (; gap >= MOST; gap -= MOST) out += DIGITS[MOST]; return out + DIGITS[gap]; }).join("")}`; };
export function unpack(text) {
  const [first, gaps] = text.split(":"), out = [+first];
  let sum = +first;
  for (const letter of gaps) { const gap = DIGITS.indexOf(letter); sum += gap; if (gap < MOST) out.push(sum); }
  return out;
}

const number = ({ y, m, d }) => Date.UTC(y, m - 1, d) / 864e5, weekday = (date) => new Date(Date.UTC(date.y, date.m - 1, date.d)).getUTCDay();
/** Easter Sunday, as days since 1970. */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7, k = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return number({ y, m: Math.floor(k / 31), d: (k % 31) + 1 });
}
/** Whether a day is a bank holiday in England, with the days taken instead of those that fall on a weekend. */
export function bankHoliday(date) {
  const { y, m, d } = date, w = weekday(date), n = number(date) - easter(y);
  if (n === -2 || n === 1) return true;
  if (w === 1 && ((m === 5 && (d <= 7 || d > 24)) || (m === 8 && d > 24))) return true;
  if (m === 1) return d === 1 || (w === 1 && d <= 3);
  return m === 12 && (d === 25 || d === 26 || ((w === 1 || w === 2) && (d === 27 || d === 28)));
}
/** Whether the schools are shut on a weekday. The weeks are the usual ones: at Christmas and Easter two, the summer's six, and three halves of a term. */
function schoolHoliday(date) {
  const { y, m, d } = date, n = number(date) - easter(y), week = (month, day) => { const at = number({ y, m: month, d: day }); return Math.abs(number(date) - at) < 5; };
  return (m === 12 && d > 20) || (m === 1 && d < 4) || (n > -10 && n < 8) || (m === 7 && d > 22) || m === 8 || week(2, 17) || week(5, 28) || week(10, 27);
}
/** The kind of timetable a day has, as pipeline/buses.mjs has them, or nothing on Christmas Day, when there are no buses. */
export function kindOf(date) {
  if (date.m === 12 && date.d === 25) return null;
  const w = weekday(date);
  if (w === 0 || bankHoliday(date)) return "u";
  if (w === 6) return "s";
  return schoolHoliday(date) ? (w === 5 ? "g" : "n") : w === 5 ? "f" : "m";
}

/**
 * The timetable round an afternoon. A journey is { id, route, at }: which of `routes`, and the minute it is at the first of its stops. When the clocks
 * change in the night, those of an hour that is left out do not go, and those of one that comes round again go twice.
 */
export function createTimetable({ stops, routes }, date) {
  const all = [], times = new Map(), { clock, when } = clocksOf(date);
  const lists = routes.map(({ days }) => (kind) => { const key = kind && Object.keys(days).find((k) => k.includes(kind)); if (!key) return []; if (!times.has(days[key])) times.set(days[key], unpack(days[key])); return times.get(days[key]); });
  // A day's buses run on after its midnight, so the day before has some of the first. On Christmas Eve they stop there.
  for (const day of [-1, 0, 1]) { const kind = kindOf(dayAfter(date, day)), eve = !kindOf(dayAfter(date, day + 1)); lists.forEach((list, route) => { for (const t of list(kind)) if (t < 1440 || !eve) for (const at of when(day * 1440 + t)) all.push({ id: `${route}/${at}`, route, at }); }); }
  all.sort((a, b) => a.at - b.at || a.route - b.route);
  /** The place in the list of the first journey at or after a minute. */
  const after = (t) => { let lo = 0, hi = all.length; while (lo < hi) { const k = (lo + hi) >> 1; if (all[k].at < t) lo = k + 1; else hi = k; } return lo; };
  const LONG = Math.max(...routes.flatMap(({ calls }) => calls.map(([, on]) => on)));
  return {
    stops, routes, clock,
    /** The journeys that are at their first stop from one minute up to another. */
    between: (from, to) => all.slice(after(from), after(to)),
    /** The next `n` buses at a stop, soonest first: { journey, route, at }. */
    next(stop, t, n = 3) {
      const out = [];
      for (let i = after(t - LONG); i < all.length && all[i].at < t + 180 && (out.length < n || all[i].at <= out[n - 1].at); i++) {
        const call = routes[all[i].route].calls.find(([s]) => s === stop);
        if (call && all[i].at + call[1] >= Math.floor(t)) { out.push({ journey: all[i], route: routes[all[i].route], at: all[i].at + call[1] }); out.sort((a, b) => a.at - b.at); out.length = Math.min(out.length, n); }
      }
      return out;
    },
    /** The routes that call at a stop, in the order a flag has them. */
    calling: (stop) => [...new Set(routes.filter(({ calls }) => calls.some(([s]) => s === stop)).map((r) => r.number))].sort((a, b) => /^N/.test(a) - /^N/.test(b) || a.replace("N", "") - b.replace("N", "")),
  };
}
