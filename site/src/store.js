// What the game remembers on this device: how far through the book you are, pencilled notes on benches, best scores. The
// scores under `best` were made when finishing things was what counted. They are kept as they are and nothing asks for them.
import { PLACES } from "./afternoons.js";
import { byId, GIFTS } from "./sim/cast.js";
import { FOODS } from "./sim/flock.js";
import { checkedRound } from "./sim/round.js";
import { regular } from "./sim/regulars.js";
import { isDate } from "./sim/sun.js";
import { COUNTERS } from "./sim/things.js";
import { MADE, KINDS } from "./sim/weather.js";

const KEY = "park-bench-simulator";
const object = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), list = (v) => (Array.isArray(v) ? v : []);
const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : undefined), oneOf = (names) => (v) => (typeof v === "string" && Object.hasOwn(names, v) ? v : undefined);
/** The entries of an object that `check` still finds something in. */
const entries = (v, check) => Object.fromEntries(Object.entries(object(v)).map(([k, one]) => [k, check(one, k)]).filter(([, one]) => one !== undefined));
const name = (v) => typeof v === "string" && v.length > 0 && v.length < 80;
const texts = (v) => list(v).filter((s) => typeof s === "string");
const presents = (v) => list(v).map(object).filter(({ k, by }) => oneOf(GIFTS)(k) && oneOf(byId)(by)).slice(-60);

const CHECKS = {
  place: oneOf(PLACES),
  played: count, book: count, clues: count, lighter: count,
  usual: (v) => (COUNTERS.grocer.includes(v) ? v : undefined),
  sat: count,
  loud: (v) => (count(v) <= 3 ? v : undefined),
  food: (v) => (FOODS.includes(v) ? v : undefined),
  well: (v) => entries(v, count),
  notes: (v) => entries(v, (notes, place) => (oneOf(PLACES)(place) ? entries(notes, (words) => (typeof words === "string" ? words : undefined)) : undefined)),
  birds: (v) => ({
    known: entries(object(v).known, (bird, id) => (oneOf(byId)(id) && bird && typeof bird === "object" ? { t: Number.isFinite(bird.t) ? Math.min(1, Math.max(0, bird.t)) : 0, n: count(bird.n) ?? 0, g: count(bird.g) ?? 0 } : undefined)),
    tin: presents(object(v).tin), stolen: presents(object(v).stolen),
  }),
  regulars: (v) => entries(v, (one, id) => (oneOf(regular)(id) ? { s: count(object(one).s) ?? 0, n: count(object(one).n) ?? 0, no: object(one).no ? 1 : 0 } : undefined)),
  /** The afternoons that are over, by the names sittings.js gave them. */
  over: (v) => list(v).filter(name),
  /** An afternoon broken off: where and when it was, how it was dealt, how far it had got, what its minutes were settled as if its sun has gone down, and whose it is. */
  sitting: (v) => {
    const { place, date, options, round, made, speaker, back, worth, id, n, clue, rollup, tune, settled } = object(v), checked = checkedRound(round), { seat, end, side, start, now, sky } = object(options);
    if (!oneOf(PLACES)(place) || !isDate(date) || !checked) return undefined;
    const dealt = { ...(count(seat) < checked.seats ? { seat, end: end === 0 ? 0 : 1, ...(side === 0 || side === 1 ? { side } : {}) } : {}), ...(count(start) < 48 * 60 ? { start } : {}), ...(count(now) < 48 * 60 ? { now } : {}), ...(oneOf(MADE)(sky) ? { sky } : {}) };
    return { place, date: { y: date.y, m: date.m, d: date.d }, options: dealt, round: checked, made: list(made).filter(oneOf(byId)), speaker: !!speaker,
      ...(back ? { back: { lines: texts(back.lines), to: texts(back.to) } } : {}), ...(Number.isFinite(worth) ? { worth } : {}), ...(KINDS.includes(object(settled).kind) ? { settled: { kind: settled.kind, last: count(settled.last) ?? 0 } } : {}),
      ...(name(id) ? { id, n: count(n) ?? 0 } : {}), ...(count(object(clue).n) !== undefined ? { clue: { n: clue.n, typed: /^[A-Z]{1,30}$/.test(clue.typed) ? clue.typed : "", given: count(clue.given) ?? 0, since: Number.isFinite(clue.since) ? clue.since : 0 } } : {}),
      ...(rollup && rollup.burnt >= 0 && rollup.burnt <= 1 ? { rollup: { burnt: rollup.burnt, lit: !!rollup.lit } } : {}), ...(name(tune) ? { tune } : {}) };
  },
  /** The card of an afternoon that is over, until it has been put in the shoebox, where the rest of it is checked. */
  unsent: (v) => (oneOf(PLACES)(object(v).place) && isDate(v.date) ? v : undefined),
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
const unwritten = new Set(); // names of what the device had no room for
try { memory = read(); } catch { /* Private windows may refuse; the game plays on without a memory. */ }
export const recall = (name, otherwise) => memory[name] ?? otherwise;
/** What is on the device now, where another tab may have been since it was last read. */
export function latest(name, otherwise) { try { return (unwritten.has(name) ? memory : read())[name] ?? otherwise; } catch { return recall(name, otherwise); } }
/** Changes `birds` to what is `now` kept of them with whatever has happened to them here since `before` added to it. */
export function joinBirds(before, birds, now) {
  const known = (birds.known ??= {}), id = JSON.stringify;
  for (const who of new Set([...Object.keys(known), ...Object.keys(now.known ?? {})])) {
    const mine = known[who], was = before.known?.[who], theirs = now.known?.[who];
    if (!theirs) continue;
    if (!mine) known[who] = { ...theirs };
    else if (!was) Object.assign(mine, { t: Math.max(mine.t, theirs.t), n: mine.n + theirs.n, g: mine.g + theirs.g });
    else Object.assign(mine, { t: Math.min(1, Math.max(0, theirs.t + mine.t - was.t)), n: theirs.n + mine.n - was.n, g: theirs.g + mine.g - was.g });
  }
  /** Those of one list that are not in another, one for one. */
  const without = (all, some) => { const left = some.map(id); return all.filter((x) => { const i = left.indexOf(id(x)); if (i >= 0) left.splice(i, 1); return i < 0; }); };
  for (const list of ["tin", "stolen"]) {
    const mine = (birds[list] ??= []), was = before[list] ?? [];
    mine.splice(0, mine.length, ...[...without(now[list] ?? [], without(was, mine)), ...without(mine, was)].slice(-60));
  }
}
/** Changes one thing and leaves the rest as it is on the device, where another tab may have been since. */
export function remember(name, value) {
  try {
    const next = { ...read(), ...Object.fromEntries([...unwritten].map((n) => [n, memory[n]])), [name]: value };
    localStorage.setItem(KEY, JSON.stringify(next));
    memory = next;
    unwritten.clear();
  } catch { memory[name] = value; unwritten.add(name); }
}
