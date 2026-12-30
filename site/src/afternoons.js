import { today } from "./sim/sun.js";

export const PLACES = { park: "Beckenham Place Park", catford: "Catford" };
const FIRST = { seat: 8, end: 1, bag: ["tea", "lager", "crossword", "chapter", "doze"], out: "tea", says: "Tea poured. Twenty minutes, if the sun stays where it is. It won't." };

// Afternoons picked by hand, each for one thing the shade does. The rest of the year is dealt by the date.
export const PICKED = [
  { id: "first", place: "park", date: { y: 2026, m: 10, d: 1 }, name: "The first one", words: "Tea is out already. Watch the shade come over the path and decide when to go.", options: FIRST },
  { id: "gaps", place: "park", date: { y: 2026, m: 11, d: 8 }, name: "Gaps in the trees", words: "By the lake the sun goes, and comes back, and goes. Some benches are worth waiting on.", options: { seat: 26, end: 0 } },
  { id: "short", place: "park", date: { y: 2026, m: 12, d: 21 }, name: "The short one", words: "The sun is gone by ten to four, but there are no leaves to stop it.", options: { seat: 12, end: 1 } },
  { id: "front", place: "catford", date: { y: 2026, m: 3, d: 21 }, name: "Front of the pub", words: "Walls have straight edges. The pub has a front and a back, and never the sun on both.", options: { seat: 85, end: 1 } },
  { id: "street", place: "catford", date: { y: 2026, m: 6, d: 21 }, name: "The High Street goes dark", words: "The sun drops behind the shops at quarter past seven, and finds a gap an hour later.", options: { seat: 56, end: 1 } },
  { id: "clocks", place: "catford", date: { y: 2026, m: 10, d: 31 }, name: "After the clocks", words: "Sunset at half past four. The shade crosses the road quicker than the people do.", options: { seat: 77, end: 1 } },
];

export function afternoons() {
  const { y, m, d } = today(), daily = (place, words) => ({ id: `today-${place}`, place, date: { y, m, d }, name: "Today", words, daily: true, options: {} });
  return [
    daily("park", "Today's sun, minute for minute. Everybody gets the same bag and the same cats."), ...PICKED.filter((a) => a.place === "park"),
    daily("catford", "Today's sun, minute for minute. Everybody gets the same bag and the same cats."), ...PICKED.filter((a) => a.place === "catford"),
  ];
}
export const FIRST_AFTERNOON = PICKED[0];
/** The name an afternoon's best score is kept under. */
export const scoreKey = (place, { y, m, d }, seat = "") => `${place} ${y}-${m}-${d}${seat === "" ? "" : ` ${seat}`}`;
