// Asks Open-Meteo for the weather of a date, once, and keeps the answer in the browser. All it is ever sent is the one
// fixed spot in sim/weather.js and the date.
import { today, isDate } from "./sim/sun.js";
import { createSky, madeSky, onGround, fine, HOUR, MADE, SPOT } from "./sim/weather.js";

const KEY = "park-bench-simulator weather", VERSION = 3, KEPT = 60; // days kept
const RECORD = "https://archive-api.open-meteo.com/v1/archive", FORECAST = "https://api.open-meteo.com/v1/forecast";
const LEAD = 13; // days asked for before the date, to know what snow is lying, what is still wet, and when there was last any sun
const LONG_AGO = 45; // days before those, asked about only when there was none in any of them
const AHEAD = 14, LATE = 2; // days the forecast reaches in full, and days before the record is complete
// Each service names the same things in its own way, and only the forecast has some of them.
const FIELDS = { low: "cloud_cover_low", mid: "cloud_cover_mid", high: "cloud_cover_high", beam: "direct_normal_irradiance", rain: "rain", snow: "snowfall", wind: "wind_speed_10m", from: "wind_direction_10m", gust: "wind_gusts_10m", temp: "temperature_2m", humid: "relative_humidity_2m" };
const MORE = { showers: "showers", sight: "visibility", code: "weather_code" };

const words = ({ y, m, d }) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const noon = ({ y, m, d }) => Date.UTC(y, m - 1, d, 12), plus = (date, days) => new Date(noon(date) + days * 864e5).toISOString().slice(0, 10);
/** Days from today to a date. */
const daysTo = (date, now) => Math.round((noon(date) - noon(now)) / 864e5);

const addressOf = (record, first, last, names) => `${record ? RECORD : FORECAST}?${new URLSearchParams({ latitude: SPOT.lat, longitude: SPOT.lon, start_date: first < "1940-01-01" ? "1940-01-01" : first, end_date: last, timezone: "Europe/London", hourly: names.join(",") })}`;
/** The address to ask for a date and the night after it, or null where nobody knows: before 1940, or further off than the forecast sees. */
export function askFor(date, now = today(), record = daysTo(date, now) <= -LATE) {
  if (!isDate(date) || date.y < 1940 || daysTo(date, now) > AHEAD) return null;
  return addressOf(record, plus(date, -LEAD), plus(date, 1), Object.values(record ? FIELDS : { ...FIELDS, ...MORE }));
}
/** Whether there is weather to be had for a date. */
export const known = (date) => askFor(date) !== null;

const read = (day) => { const [y, m, d] = day.split("-").map(Number); return { y, m, d }; };
/** The hours an answer has for each of its days that has enough of them, by date. */
function daysOf({ time: times, ...hourly }) {
  const days = {};
  times.forEach((time, i) => { for (const [k, name] of Object.entries(FIELDS)) ((days[time.slice(0, 10)] ??= {})[k] ??= Array(24).fill(null))[+time.slice(11, 13)] = hourly[name]?.[i] ?? null; });
  return Object.fromEntries(Object.entries(days).filter(([, hours]) => hours.low.filter(Number.isFinite).length >= 18));
}
/** The last sunny day of an answer that comes before a date, or null. */
function lastFine(hourly, before) {
  const days = daysOf(hourly);
  return Object.keys(days).filter((day) => day < before).sort().reverse().find((day) => fine(createSky(read(day), { hours: days[day] }))) ?? null;
}

/** Boils an answer down to the hours of the day and the next, what lay on the ground at midnight and the last sunny day before it, or null if it says too little. */
export function readAnswer(answer, date) {
  const hourly = answer?.hourly, times = hourly?.time;
  if (!Array.isArray(times)) return null;
  const day = words(date), next = plus(date, 1), hours = Object.fromEntries(Object.keys(HOUR).map((k) => [k, Array(48).fill(null)])), value = (name, i) => { const v = hourly[name]?.[i]; return Number.isFinite(v) ? v : null; };
  let before = { lying: 0, wet: 0, pools: 0 }, found = 0;
  times.forEach((time, i) => {
    const one = Object.fromEntries(Object.entries(FIELDS).map(([k, name]) => [k, value(name, i)]));
    const showers = value(MORE.showers, i), code = value(MORE.code, i);
    if (showers !== null) one.rain = (one.rain ?? 0) + showers;
    one.sight = value(MORE.sight, i);
    one.thunder = code === null ? null : code >= 95 ? 1 : 0;
    const late = time.startsWith(next);
    if (late || time.startsWith(day)) {
      const h = +time.slice(11, 13) + (late ? 24 : 0);
      for (const k of Object.keys(hours)) if (one[k] !== null) hours[k][h] = Math.round(one[k] * 100) / 100;
      if (!late && one.low !== null && one.temp !== null) found++;
    } else if (time < day) before = onGround(before, { rain: one.rain ?? 0, snow: one.snow ?? 0, temp: one.temp ?? 10, wind: (one.wind ?? 8) / 3.6, humid: one.humid ?? 75 }, 1, one.beam === null ? 0 : Math.min(1, one.beam / 600));
  });
  if (found < 18) return null;
  for (const k of Object.keys(before)) before[k] = Math.round(before[k] * 100) / 100;
  return { hours, before, sunny: lastFine(hourly, day) };
}

const object = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
/** A kept day that still makes sense, or null. An older one has no night after it, and does until there is an answer that has. */
function checked(kept) {
  const { v, asked, sure, hours, before, sunny } = object(kept), ground = object(before);
  if ((v !== VERSION && v !== 2) || typeof asked !== "string" || !Object.keys(HOUR).every((k) => Array.isArray(object(hours)[k]) && [24, 48].includes(hours[k].length) && hours[k].every((n) => n === null || Number.isFinite(n)))) return null;
  return ["lying", "wet", "pools"].every((k) => Number.isFinite(ground[k])) ? { v, asked, sure: !!sure, hours, before, sunny: typeof sunny === "string" && isDate(read(sunny)) ? sunny : null } : null;
}
function readKept() { try { return object(JSON.parse(localStorage.getItem(KEY))); } catch { return {}; } }
function keep(day, record) {
  try {
    const kept = Object.entries({ ...readKept(), [day]: record }).sort(([, a], [, b]) => (String(a?.asked) < String(b?.asked) ? 1 : -1)).slice(0, KEPT);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch { /* Private windows may refuse; it is asked for again next time. */ }
}

async function ask(date, now) {
  for (const record of daysTo(date, now) <= -LATE ? [true, false] : [false]) {
    // The forecast service remembers the last three months, for days the record has not caught up with.
    if (!record && daysTo(date, now) < -80) return null;
    const answer = await fetch(askFor(date, now, record), { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(9000) });
    if (!answer.ok) return null;
    const found = readAnswer(await answer.json(), date);
    if (found) return { v: VERSION, asked: words(now), sure: record && found.hours.temp[47] !== null, ...found };
  }
  return null;
}

const asking = new Map();
/** The record of a date from the browser or, failing that, from the service. Null when there is none to be had. */
function recordOf(date) {
  const now = today(), day = words(date), kept = checked(readKept()[day]);
  // A forecast is good for the day it was made, and until the record replaces it.
  if (kept?.v === VERSION && (kept.sure || kept.asked === words(now))) return Promise.resolve(kept);
  if (!askFor(date, now)) return Promise.resolve(null);
  if (!asking.has(day)) {
    const job = ask(date, now).catch(() => null).then((found) => {
      if (found) keep(day, found);
      // Whoever refused once is left in peace for a while.
      setTimeout(() => asking.delete(day), found ? 0 : 10 * 60000);
      return found ?? kept;
    });
    asking.set(day, job);
  }
  return asking.get(day);
}

let looked = null;
/** The last sunny day before today, or null if nobody can say. It is only worth asking when today has no sun. */
export async function lastSunny() {
  const now = today(), record = await recordOf(now);
  if (!record || record.sunny) return record && read(record.sunny);
  looked ??= (async () => {
    const answer = await fetch(addressOf(false, plus(now, -LEAD - LONG_AGO), plus(now, -LEAD - 1), ["low", "mid", "high", "beam", "rain"].map((k) => FIELDS[k])), { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(9000) });
    const { hourly } = answer.ok ? object(await answer.json()) : {}, sunny = Array.isArray(hourly?.time) ? lastFine(hourly, words(now)) : null;
    if (sunny) keep(words(now), { ...record, sunny });
    return sunny && read(sunny);
  })().catch(() => null);
  return looked;
}

/**
 * The sky of a date. It can be used at once, and is clear until the weather comes, if it does; `come` resolves then, and
 * `real` says whether it did. `made` names a sky made up by hand instead.
 */
export function skyOf(date, made = null) {
  const holder = { sky: madeSky(date, made && Object.hasOwn(MADE, made) ? made : "clear"), come: Promise.resolve(), real: false };
  if (!made) holder.come = recordOf(date).then((record) => { if (record) { holder.sky = createSky(date, record); holder.real = true; } });
  return holder;
}
