// What the game remembers on this device: how far through the book you are, pencilled notes on benches, best scores.
import { PLACES } from "./afternoons.js";
import { byId, GIFTS } from "./sim/cast.js";
import { FOODS } from "./sim/flock.js";
import { checkedRound } from "./sim/round.js";
import { regular } from "./sim/regulars.js";
import { isDate } from "./sim/sun.js";
import { KINDS } from "./sim/things.js";

const KEY = "park-bench-simulator";
const object = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), list = (v) => (Array.isArray(v) ? v : []);
const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : undefined), oneOf = (names) => (v) => (typeof v === "string" && Object.hasOwn(names, v) ? v : undefined);
/** The entries of an object that `check` still finds something in. */
const entries = (v, check) => Object.fromEntries(Object.entries(object(v)).map(([k, one]) => [k, check(one, k)]).filter(([, one]) => one !== undefined));
const presents = (v) => list(v).map(object).filter(({ k, by }) => oneOf(GIFTS)(k) && oneOf(byId)(by)).slice(-60);

const CHECKS = {
  place: oneOf(PLACES),
  played: count, book: count, clues: count,
  loud: (v) => (count(v) <= 3 ? v : undefined),
  food: (v) => (FOODS.includes(v) ? v : undefined),
  best: (v) => entries(v, count),
  notes: (v) => entries(v, (notes, place) => (oneOf(PLACES)(place) ? entries(notes, (words) => (typeof words === "string" ? words : undefined)) : undefined)),
  birds: (v) => ({
    known: entries(object(v).known, (bird, id) => (oneOf(byId)(id) && bird && typeof bird === "object" ? { t: Number.isFinite(bird.t) ? Math.min(1, Math.max(0, bird.t)) : 0, n: count(bird.n) ?? 0, g: count(bird.g) ?? 0 } : undefined)),
    tin: presents(object(v).tin), stolen: presents(object(v).stolen),
  }),
  regulars: (v) => entries(v, (one, id) => (oneOf(regular)(id) ? { s: count(object(one).s) ?? 0, n: count(object(one).n) ?? 0, no: object(one).no ? 1 : 0 } : undefined)),
  /** An afternoon broken off: where and when it was, how it was dealt, and how far it had got. */
  sitting: (v) => {
    const { place, date, options, round, made, speaker } = object(v), checked = checkedRound(round), { seat, end, bag, start } = object(options);
    if (!oneOf(PLACES)(place) || !isDate(date) || !checked) return undefined;
    const dealt = { ...(count(seat) < checked.seats ? { seat, end: end === 0 ? 0 : 1 } : {}), ...(list(bag).length === 5 && bag.every((k) => KINDS.includes(k)) && new Set(bag).size === 5 ? { bag } : {}), ...(count(start) < 24 * 60 ? { start } : {}) };
    return { place, date: { y: date.y, m: date.m, d: date.d }, options: dealt, round: checked, made: list(made).filter(oneOf(byId)), speaker: !!speaker };
  },
};
/**
 * What is still good of a saved game, whatever has happened to it, so that nothing else has to ask. Names without a
 * check are only ever asked whether they are there, or belong to a later version, and are left alone.
 */
export const checked = (saved) => entries(saved, (value, name) => (Object.hasOwn(CHECKS, name) ? CHECKS[name](value) : value));

function read() {
  const saved = localStorage.getItem(KEY);
  try { return checked(JSON.parse(saved)); } catch { return {}; }
}
let memory = {};
try { memory = read(); } catch { /* Private windows may refuse; the game plays on without a memory. */ }
export const recall = (name, otherwise) => memory[name] ?? otherwise;
/** Changes one thing and leaves the rest as it is on the device, where another tab may have been since. */
export function remember(name, value) {
  try {
    const next = { ...read(), [name]: value };
    localStorage.setItem(KEY, JSON.stringify(next));
    memory = next;
  } catch { memory[name] = value; }
}
