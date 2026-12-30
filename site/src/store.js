// What the game remembers on this device: how far through the book you are, pencilled notes on benches, best scores.
import { PLACES } from "./afternoons.js";
import { byId, GIFTS } from "./sim/cast.js";
import { FOODS } from "./sim/flock.js";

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
};
/**
 * What is still good of a saved game, whatever has happened to it, so that nothing else has to ask. Names without a
 * check are only ever asked whether they are there, or belong to a later version, and are left alone.
 */
export const checked = (saved) => entries(saved, (value, name) => (Object.hasOwn(CHECKS, name) ? CHECKS[name](value) : value));

let memory = {};
try { memory = checked(JSON.parse(localStorage.getItem(KEY))); } catch { /* Private windows may refuse; the game plays on without a memory. */ }
export const recall = (name, otherwise) => memory[name] ?? otherwise;
export function remember(name, value) {
  memory[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* as above */ }
}
