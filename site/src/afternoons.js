import { today, sunDay, dayAfter } from "./sim/sun.js";
import { SPOT } from "./sim/weather.js";
import { TONIGHT } from "./nightwords.js";

export const PLACES = { park: "Beckenham Place Park", catford: "Catford" };
const FIRST = { seat: 8, end: 1, out: "tea", says: "Tea poured, sun on your face. It won't stay there." };

// Afternoons picked by hand, each for one thing the shade does, which takes a clear sky. The rest of the year is dealt by the date.
export const PICKED = [
  { id: "first", place: "park", date: { y: 2026, m: 10, d: 1 }, name: "The first one", words: "Tea is out already. Watch the shade come over the path and decide when to go.", options: FIRST },
  { id: "gaps", place: "park", date: { y: 2026, m: 11, d: 8 }, name: "Gaps in the trees", words: "By the lake the sun goes, and comes back, and goes. Some benches are worth waiting on.", options: { seat: 26, end: 0 } },
  { id: "short", place: "park", date: { y: 2026, m: 12, d: 21 }, name: "The short one", words: "The sun is gone by ten to four, but there are no leaves to stop it.", options: { seat: 12, end: 1 } },
  { id: "front", place: "catford", date: { y: 2026, m: 3, d: 21 }, name: "Front of the pub", words: "Walls have straight edges. The pub has a front and a back, and never the sun on both.", options: { seat: 85, end: 1 } },
  { id: "street", place: "catford", date: { y: 2026, m: 6, d: 21 }, name: "The High Street goes dark", words: "The sun drops behind the shops at quarter past seven, and finds a gap an hour later.", options: { seat: 56, end: 1 } },
  { id: "clocks", place: "catford", date: { y: 2026, m: 10, d: 31 }, name: "After the clocks", words: "Sunset at half past four. The shade crosses the road quicker than the people do.", options: { seat: 77, end: 1 } },
].map((a) => ({ ...a, options: { ...a.options, sky: "clear" } }));

/** Today, or from sunset until it is light again the night that is going on, which belongs to the day before it. `t` is then what the time is. */
export function present({ y, m, d, minutes } = today()) {
  const date = { y, m, d }, { sunrise, sunset } = sunDay(SPOT, date);
  if (minutes >= sunrise) return { date, t: minutes < sunset ? null : minutes };
  const before = dayAfter(date, -1), t = 1440 + minutes;
  return { date: before, t: t + minutes - sunDay(SPOT, before).wall(t) };
}
export function afternoons() {
  const { date, t } = present(), daily = (place) => ({ id: `today-${place}`, place, date, name: "Today", daily: true, options: {}, ...(t !== null && { ...TONIGHT, options: { now: t } }) });
  return Object.keys(PLACES).flatMap((place) => [daily(place), ...PICKED.filter((a) => a.place === place)]);
}
export const FIRST_AFTERNOON = PICKED[0];
/** The name an afternoon's best score is kept under, with one for each kind of sky it can be sat under. */
export const scoreKey = (place, { y, m, d }, seat = "", kind = "clear") => `${place} ${y}-${m}-${d}${seat === "" ? "" : ` ${seat}`}${kind === "clear" ? "" : ` ${kind}`}`;
