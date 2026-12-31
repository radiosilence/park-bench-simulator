// What people leave, tie, put up and dig along a high street. The places are in `lived` of a scene, from pipeline/lived.mjs; which of them are in
// use goes by the date, the hour and the weather, and is the same for everybody on that day.
import { LOCKS } from "./hours.js";
import { stood } from "./solid.js";

const dayOf = ({ y, m, d }) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
/** From 0 to 1, the same every time for the same numbers. */
const chance = (...a) => { const mix = (h) => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return h ^ (h >>> 16); }; let h = 0x9747b28c; for (const v of a) h = mix(h ^ Math.imul(Math.round(v * 100), 0xcc9e2d51)); return (h >>> 0) / 4294967296; };
const pick = (list, v) => list[Math.floor(v * list.length)], turn = (f) => ((f % 360) + 360) % 360, round = (v) => Math.round(v * 100) / 100;

// --- for days

/** Agents with nobody behind them, but for the one that has an office on the road, and what they have to say. */
const AGENTS = [{ says: ["PUDDIFER", "& MOAT"], on: "#2f5a4a", ink: "#f3efe4" }, { says: ["GANDER", "& QUILL"], on: "#e9b93a", ink: "#2b3036" }, { says: ["HOBNAIL", "& FITCH"], on: "#a8353c", ink: "#f3efe4" }, { says: ["ROBERTSON", "JAMESON"], on: "#2c4a7a", ink: "#f3efe4" }];
const NOTICES = [{ on: "#f3efe4", says: ["LOST CAT", "TORTIE", "SHY"], cat: 1 }, { on: "#f0d060", says: ["JUMBLE", "SALE", "SATURDAY"] }, { on: "#c9dcc0", says: ["CHOIR", "ALL VOICES", "ANY KEY"] }, { on: "#f3efe4", says: ["PIANO", "FREE TO", "COLLECT"] }, { on: "#e9b8a8", says: ["SOUP", "AND TALK", "THURSDAY"] }, { on: "#b9d0e0", says: ["FOUND", "ONE GLOVE", "LEFT"] }];
const WOOLS = ["#b8433f", "#3f6f8a", "#d9a441", "#6a4f7a", "#4f7a55", "#e3d9c8"];
/** The cat has been found, for the last days that its notice is up. */
const HOME = 0.7;

/** What of `stays` is there on a day: each place has its own calendar, `long` days round, and is in use for the first `share` of some rounds. */
function kept(stays, day) {
  const out = [], round = (one, long) => { const at = day + Math.floor(chance(one.x, one.y) * long); return { n: Math.floor(at / long), gone: (at % long) / long }; };
  for (const one of stays) {
    const own = (n, ...more) => chance(one.x, one.y, n, ...more);
    if (one.k === "agent") {
      const { n, gone } = round(one, 63), sells = own(n, 2) < 0.4;
      if (own(n, 1) < 0.07 && gone < 0.85) out.push({ ...one, ...pick(AGENTS, own(n, 3)), word: gone < 0.6 ? (sells ? "FOR SALE" : "TO LET") : sells ? "SOLD" : "LET", lean: one.up ? 0 : (own(n, 4) - 0.5) * 0.12 });
    } else if (one.k === "rail") {
      const { n, gone } = round(one, 18), v = own(n, 1);
      if (v < 0.13 && gone < 0.5) out.push({ ...one, k: "glove", what: pick(["glove", "mitten", "hat"], own(n, 2)), on: pick(WOOLS, own(n, 3)) });
      else if (v > 0.9) { const what = pick(NOTICES, own(n, 2)); out.push({ ...one, k: "notice", ...what, ...(what.cat && gone > HOME && { says: ["HOME AND", "WELL", "THANKS"] }) }); }
      else if (v > 0.875 && gone < 0.8) out.push({ ...one, k: "flowers", faded: gone > 0.35 });
    } else if (one.k === "mattress") { const { n, gone } = round(one, 14); if (own(n, 1) < 0.3 && gone < 0.45) out.push({ ...one, what: pick(["mattress", "chair", "door"], own(n, 2)) }); }
    else if (one.k === "stickers") out.push({ ...one, seed: Math.floor(own(Math.floor(day / 40)) * 1000) });
  }
  return out;
}

// --- the works

const SPELL = 11, UP = 9; // days from one lot of works to the next, and how many of them they are there
const LONG = 6.4, WIDE = 1.7, TAPER = 5; // metres that works at the kerb take up along the road and out from it, and that the cones before them are spread over
const BARRIERS = [-1, 1].flatMap((s) => [-1, 0, 1].map((n) => ({ k: "barrier", on: n * 2.05, off: s * (WIDE / 2), turned: s > 0 ? 270 : 90 })));
const CONES = [...[0, 1, 2].map((n) => ({ k: "cone", on: -LONG / 2 - 1 - n * (TAPER / 3), off: -0.62 + n * 0.5 })), { k: "warning", on: -LONG / 2 - TAPER - 4, off: WIDE / 2 - 0.35, turned: 180 }];
/** What stands at each kind of works, `on` metres along the way it looks and `off` to the left of that. */
const LAYOUT = {
  hole: [{ k: "hole", on: 0, off: 0.05, long: 3.4, wide: 0.95 }, { k: "spoil", on: 2.35, off: 0 }, ...BARRIERS, { k: "barrier", on: -LONG / 2, off: 0, turned: 180, short: 1 }, { k: "barrier", on: LONG / 2, off: 0, short: 1 }, ...CONES],
  skip: [{ k: "skip", on: 0, off: 0 }, ...[-1, 1].map((s) => ({ k: "cone", on: s * 2.5, off: -0.7 })), ...[-1, 1].map((s) => ({ k: "lamp", on: s * 1.7, off: -0.84, up: 1.2 })), ...CONES],
  trench: [{ k: "hole", on: 0, off: 0, long: 2.4, wide: 0.7 }, ...[-1, 1].flatMap((s) => [-0.5, 0.5].map((n) => ({ k: "barrier", on: n * 2.05, off: s * 0.72, turned: s > 0 ? 270 : 90 }))), { k: "barrier", on: -2.15, off: 0, turned: 180, short: 1 }, { k: "barrier", on: 2.15, off: 0, short: 1 }],
  scaffold: [{ k: "scaffold", on: 0.1, off: 0 }],
};
/** The things of some works where they stand. */
export function laid({ kind, x, y, f, wide, high }) {
  const t = (f * Math.PI) / 180, e = Math.sin(t), n = Math.cos(t);
  return LAYOUT[kind].map(({ on, off, turned = 0, ...one }) => ({ ...one, ...(wide && { wide, high }), x: round(x + e * on - n * off), y: round(y + n * on + e * off), f: turn(f + turned) }));
}
/** The works that are there on a day, if any are: { kind, ...site }. A site has more than one kind if there is room for each. */
export function worksOn(sites, date) {
  if (!sites?.length) return null;
  const day = dayOf(date), n = Math.floor(day / SPELL);
  return day % SPELL < UP ? spell(sites, n) : null;
}
/** Every site has its turn before any has another, in an order that is new each time round, and none has two running. */
function spell(sites, n) {
  const many = sites.length, order = (r) => sites.map((_, i) => i).sort((a, b) => chance(r, a, 5) - chance(r, b, 5)), r = Math.floor(n / many), now = order(r);
  if (many > 2 && now[0] === order(r - 1).at(-1)) now.unshift(...now.splice(1, 1));
  const site = sites[now[n - r * many]];
  return { ...site, kind: pick(site.kinds, chance(n, 6)) };
}
/** The holes that have been filled in since, as strips of tarmac darker than what is round them. */
function mended(sites, date) {
  const n = Math.floor(dayOf(date) / SPELL), out = [];
  for (let k = 1; k <= 6; k++) { const { kind, x, y, f } = spell(sites, n - k); if (kind !== "hole" && kind !== "trench") continue; const { long, wide } = LAYOUT[kind][0], t = (f * Math.PI) / 180, [e, c] = [Math.sin(t) * (long / 2 + 0.15), Math.cos(t) * (long / 2 + 0.15)]; out.push({ p: [[round(x - e), round(y - c)], [round(x + e), round(y + c)]], w: wide + 0.3, on: k < 3 ? "tar" : "tarred" }); }
  return out;
}

const EASE = 26, ASIDE = 0.62; // metres before works at the kerb in which the traffic moves over, and how far
/** A line that traffic keeps to, given way to the works where it goes by them on their side. */
export function eased(p, { x, y, f, road }) {
  if (!road) return p;
  const t = (f * Math.PI) / 180, e = Math.sin(t), n = Math.cos(t);
  let moved = false;
  const out = p.map(([u, v, ...more], i) => {
    const on = (u - x) * e + (v - y) * n, off = (u - x) * n - (v - y) * e, [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]], past = Math.abs(on) - LONG / 2 - 1;
    if (past > EASE || off < 0.4 || off > 5 || (b[0] - a[0]) * e + (b[1] - a[1]) * n <= 0) return p[i];
    const k = past <= 0 ? 1 : 0.5 + 0.5 * Math.cos((past / EASE) * Math.PI);
    moved = true;
    return [u + n * ASIDE * k, v - e * ASIDE * k, ...more];
  });
  return moved ? out : p;
}

// --- a day of a place

const days = new WeakMap();
/**
 * A place as it is on a date: with `today`, { stays, works, lamps }, and with the lines of the traffic and of whoever walks by going round any works.
 * It is the same object for as long as the same day is asked for, so that what is known by the place is worked out once.
 */
export function worldOn(world, date) {
  if (!world?.lived) return world;
  const name = dayOf(date);
  if (days.get(world)?.name === name) return days.get(world).day;
  const { stays, works: sites } = world.lived, works = worksOn(sites, date), things = works ? laid(works) : [], walks = world.strolls.slice();
  const lamps = things.filter(({ k }) => k === "barrier").filter((_, i) => i % 2 === 0).concat(things.filter(({ k }) => k === "lamp"));
  for (const { line, from, to, p } of works?.ways ?? []) walks[line] = [...walks[line].slice(0, from), ...p, ...walks[line].slice(to)];
  const day = {
    ...world, strolls: walks, paint: [...mended(sites, date), ...world.paint], today: { date, works, stays: [...kept(stays, name), ...things.filter(({ k }) => k !== "lamp")], lamps },
    ...(works?.road && { routes: world.routes.map((p) => eased(p, works)), buses: { ...world.buses, lines: world.buses.lines.map((p) => eased(p, works)) } }),
  };
  days.set(world, { name, day });
  return day;
}

// --- by the hour

const MENUS = {
  cafe: [["SOUP", "LEEK"], ["TOAST", "ALL DAY"], ["SOUP", "PARSNIP"], ["PIE", "& PEAS"], ["FISH", "FRIDAY"], ["BIG", "BREAKFAST"], ["ROAST", "TILL GONE"]], pub: [["OPEN", "FIRE"], ["QUIZ", "TONIGHT"], ["PIE", "NIGHT"], ["DARTS", "TONIGHT"], ["MUSIC", "TONIGHT"], ["FOOTBALL", "HERE"], ["ROASTS", "12 TILL 6"]], barber: [["WALK IN", "ANY TIME"]],
}; // from Monday
const GUSTY = 15; // metres a second in the gusts at which a board would be over in the road
/** The boards that a place has, one for each thing it has to say. */
export const facesOf = ({ look, for: whose }) => (look ? [look] : MENUS[whose].map((says) => ({ says: says.map((word, i) => [word, i ? "#f0d27a" : "#f1ede2"]), frame: "#7a5a3c", on: "#2b3432" })));

/** Every form that a place's things may take, which draw/lived.js has made ready. */
export const FORMS = { menu: (one) => facesOf(one).map((_, i) => `menu${i}`), bags: () => ["bags0", "bags1", "card0", "soft0", "card1", "soft1", "torn"], crates: () => ["props", "crates", "stack"], trolley: () => ["trolley"], trays: () => ["trays"], moped: () => ["moped"], umbrella: () => ["umbrella"], pool: () => ["pool"] };
const NONE = [], TAKEN = 1745; // and the minute by which anything put out has gone, where no lorry is known
/** Whether a shop lets people in at a minute counted from the midnight before the day, or on either side of that. */
const open = ({ opens, shuts, always }, t) => !!always || [-1440, 0, 1440].some((d) => t >= opens + d && t < shuts - LOCKS + d);
/** The nights on which a shop's bags are put out: three or four of every week, by its place, and every night where food is sold. */
export const putOut = ({ x, y, food }, day) => { const week = (((day + 3) % 7) + 7) % 7; return week !== 6 && (food ? chance(x, y, day) < 0.85 : week % 2 === Math.floor(chance(x, y, 8) * 2)); };

/**
 * What is out at one place at a minute `t` of a day, as names of FORMS. `air` is the weather then, with `rained` for whether it has since the evening and `blew` for the
 * strongest gust of the hours before.
 */
export function outAt(one, date, t, air) {
  const day = dayOf(date), own = (...more) => chance(one.x, one.y, ...more);
  switch (one.k) {
    case "menu": { const early = own(1) * 6; if (one.always || !open({ opens: one.opens + 5, shuts: one.shuts - early }, t) || air.gust > GUSTY) return NONE; const many = facesOf(one).length, n = Math.floor(day + (t - 240) / 1440); return [`menu${many > 1 ? (((n + 3) % 7) + 7) % 7 : 0}`]; }
    case "crates": return open(one, t) && !(air.gust > GUSTY + 6) ? ["crates"] : one.always || own(day) < 0.6 ? NONE : ["stack"];
    case "trolley": return own(Math.floor((day + t / 1440) * 2)) < 0.3 ? ["trolley"] : NONE;
    // Bread comes before anybody is up to take it in.
    case "trays": return [0, 1440].some((d) => t - d > 275 + own(day, 2) * 50 && t - d < one.opens + 6) && own(day + (t > 1440 ? 1 : 0)) < 0.8 ? ["trays"] : NONE;
    case "moped": { if (!open(one, t)) return NONE; const hour = ((t / 60) % 24 + 24) % 24, busy = hour < 4 ? 0.5 : hour < 12 ? 0.15 : hour < 14.5 ? 0.55 : hour < 17 ? 0.25 : hour < 22.5 ? 0.8 : 0.6; return own(day, Math.floor((t + own(3) * 19) / 19)) < busy ? ["moped"] : NONE; }
    case "umbrella": return air.blew > GUSTY && own(day, 4) < 0.35 && t > 300 ? ["umbrella"] : NONE;
    case "pool": return air.wet > 0.45 ? ["pool"] : NONE;
    // Until the lorry of sim/refuse.js has been.
    case "bags": for (const d of [-1440, 0]) {
      const evening = day + d / 1440, out = (one.always ? 1384 + own(evening, 1) * 26 : one.shuts - LOCKS + 1 + own(evening, 1) * 4) + d, gone = (one.taken?.(evening) ?? TAKEN) + d;
      if (t < out || t >= gone || !putOut(one, evening)) continue;
      const n = own(evening, 2) < 0.5 ? 0 : 1;
      return [`bags${n}`, ...(own(evening, 3) < 0.75 ? [`${air.rained ? "soft" : "card"}${n}`] : NONE), ...(one.food && own(evening, 5) < 0.4 && t > 1500 + own(evening, 6) * 120 + d ? ["torn"] : NONE)];
    }
    default: return NONE;
  }
}
/** The places whose things come and go in a day of a place. */
export const comersOf = ({ lived, today }, taken) => [...(lived?.comes ?? []).map((one) => (one.k === "bags" && taken ? { ...one, taken: (evening) => taken(one, evening) } : one)), ...(lived?.stays ?? []).filter(({ k }) => k === "umbrella"), ...(today?.stays ?? []).filter(({ k }) => k === "hole").map((one) => ({ ...one, k: "pool" }))];
/** What somebody would walk into of what is out at a place. */
export const inWay = (one, forms) => (forms.length ? stood(one) : NONE);
