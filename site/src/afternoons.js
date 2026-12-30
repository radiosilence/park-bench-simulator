import { today, sunDay, clocksOf, dayAfter, dayStart } from "./sim/sun.js";
import { TONIGHT } from "./nightwords.js";

export const PLACES = { park: "Beckenham Place Park", catford: "Catford" };
/** Where each is, as its scene has it, for what has to be known of its sun before the scene is there. */
const WHERE = { park: { lat: 51.418745803706024, lon: -0.013902567108609765, convergence: 0 }, catford: { lat: 51.44982651918889, lon: -0.02281922213428885, convergence: 0 } };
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

/** What the date is in a place and the time, `t`, to the second. Until it is light again there a night belongs to the day before it. `night` is whether the sun is down. */
export function present(place, { y, m, d, minutes, seconds = 0, at } = today()) {
  const date = { y, m, d }, { sunrise, sunset } = sunDay(WHERE[place], date);
  if (minutes >= sunrise) return { date, t: minutes + seconds / 60, night: minutes >= sunset };
  // Without the moment itself, a minute that there are two of is the first.
  const before = dayAfter(date, -1), t = at === undefined ? clocksOf(before).when(1440 + minutes)[0] + seconds / 60 : (at - dayStart(before)) / 60000;
  return { date: before, t, night: true };
}
/** The date and what the clocks say at a minute of a day or of the night after it. */
export const saysOf = (date, t) => ({ date: t < 1440 ? date : dayAfter(date), clock: clocksOf(date).clock(t) });
export function afternoons() {
  const daily = (place) => { const { date, t, night } = present(place); return { id: `today-${place}`, place, date, name: "Today", daily: true, ...(night && TONIGHT), options: { now: Math.floor(t) } }; };
  return Object.keys(PLACES).flatMap((place) => [daily(place), ...PICKED.filter((a) => a.place === place)]);
}
export const FIRST_AFTERNOON = PICKED[0];
/** Whether two dates are the same day. */
export const sameDay = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;
/**
 * The name an afternoon's best score is kept under, with one for each kind of sky it can be sat under. One that was begun at
 * whatever time it was, `now`, may have had the whole day, and is kept apart from those that begin three hours before sunset.
 */
export const scoreKey = (place, { y, m, d }, { seat = "", now } = {}, kind = "clear") => `${place} ${y}-${m}-${d}${seat === "" ? "" : ` ${seat}`}${kind === "clear" ? "" : ` ${kind}`}${now === undefined ? "" : " now"}`;
