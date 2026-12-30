// The regulars of Catford: who they are, when and where they are out, and what they do about you. Nobody here is anybody.
// How they look and move is in draw/regulars.js, and what is said about it in regularwords.js.

import { clocksOf, dayAfter } from "./sun.js";

const AT = 60, hash = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/**
 * `hours` are when each is about, in minutes of the day, and `days` the share of days. `road` keeps to benches with a road
 * in view. `errand` is what they came to do, as [doing, seconds], and `sees` what they do about the rain, an open can, the
 * speaker and a crow: the first of these that turns up interrupts the errand, once a visit and not before you have seen
 * what the errand is. `others` are errands for other visits, one to a visit. `sits` may ask to share the bench, and `dry` is the most rain, in millimetres an hour, they come out in.
 */
export const REGULARS = [
  { id: "mags", name: "Mags", hours: [[7 * AT, 10.5 * AT], [14.5 * AT, 20 * AT]], days: 0.8, road: true, errand: [["conducts", 34]], sees: { rain: ["hushes", 8], music: ["leads", 22] } },
  { id: "tony", name: "Tony", hours: [[5 * AT, 21.5 * AT]], days: 0.8, sits: true, errand: [["waits", 9], ["tidies", 5], ["waits", 3]], others: [[["waits", 5], ["pats", 8], ["waits", 3]], [["waits", 4], ["tells", 6], ["pats", 5]], [["waits", 3], ["throws", 5], ["fetches", 9], ["waits", 2]], [["waits", 4], ["offers", 11], ["waits", 3]]], sees: { rain: ["covers", 8], crow: ["waits", 6], music: ["dances", 12] } },
  { id: "phils", name: "The Phils", hours: [[9 * AT, 21 * AT]], days: 0.85, comesBack: true, errand: [["rests", 13]], sees: { rain: ["rests", 9], music: ["rests", 24] } },
  { id: "dennis", name: "Dennis", hours: [[10 * AT, 21 * AT]], days: 0.8, sits: true, errand: [["squares", 3], ["stares", 9], ["loses", 5]], dry: 5, sees: { rain: ["towels", 6], can: ["warns", 4], music: ["dances", 11] } },
  { id: "colette", name: "Colette", hours: [[4 * AT, 13 * AT], [15 * AT, 22 * AT]], days: 0.75, sits: true, errand: [["checks", 11]], sees: { rain: ["wipes", 7], crow: ["hides", 8], music: ["dances", 12] } },
  { id: "doreen", name: "Doreen", hours: [[8 * AT, 19 * AT]], days: 0.8, sits: true, errand: [["looks", 8], ["writes", 6]], dry: 3, sees: { rain: ["minds", 8], crow: ["asks", 9], can: ["advises", 6], music: ["asks", 7] } },
  { id: "perry", name: "Perry", hours: [[11 * AT, 21.5 * AT]], days: 0.8, sits: true, errand: [["speaks", 7], ["snips", 3], ["bows", 3]], sees: { rain: ["opens", 7], can: ["toasts", 7], music: ["attends", 10] } },
];
export const regular = Object.fromEntries(REGULARS.map((r) => [r.id, r]));
/** Those who may sit down beside you, in the order they follow the other strangers in: see `who` in plan.js. */
export const SITTERS = REGULARS.filter((r) => r.sits).map((r) => r.id);
/** As much rain as anybody takes notice of. */
export const WET = 0.12;
/** The crow that Doreen is after. */
export const DEBTOR = "len";
/** How many other strangers there are, who are numbered first. */
export const OTHERS = 6;
/** The regular that a stranger is, if they are one. */
export const regularOf = (who) => SITTERS[who - OTHERS] ?? null;

/** Everybody who is out on a day at a minute of it. The day decides, so that it is the same for everybody. */
export const about = (date, t, { road = true } = {}) => { if (t >= 1440) return about(dayAfter(date), clocksOf(date).clock(t) - 1440, { road }); const { y, m, d } = date; return REGULARS.filter((r) => (road || !r.road) && hash(`${r.id} ${y}-${m}-${d}`) < r.days && r.hours.some(([from, to]) => t >= from && t < to)).map((r) => r.id); };

/** Who comes along, one after another. `seen` is told who is in view already. */
export function createRota(date, rnd = Math.random) {
  let last = null, turns = [];
  return {
    next(t, { road, busy = [], rain = 0 } = {}) {
      const out = about(date, t, { road }).filter((id) => !busy.includes(id) && !(rain > regular[id].dry));
      // Everybody has a turn before anybody has another, but for the ones who are still at it.
      let fresh = out.filter((id) => !turns.includes(id));
      if (!fresh.length) { turns = []; fresh = out.filter((id) => id !== last || out.length === 1); }
      if (!fresh.length) return null;
      last = fresh[Math.floor(rnd() * fresh.length)];
      if (!regular[last].comesBack || rnd() < 0.5) turns.push(last);
      return last;
    },
  };
}

/**
 * One visit: what somebody is doing from when they come until they go. Those with more than one errand are on another at each `turn`. `step` is told whether they have got to where they
 * are going (`there`) and what they see: `rain`, in millimetres an hour; `can`, whether one is open; `music`, { loud } or null; and `crow`, the id of the
 * nearest one on the ground. It gives { doing, event }, the event being what has just begun, if anything has.
 */
export function createVisit(id, turn = 0) {
  const { errand: first, others = [], sees } = regular[id], errand = [first, ...others][turn % (others.length + 1)], done = new Set();
  let at = -1, left = 0, age = 0, reacts = null;
  const visit = {
    doing: "comes",
    step(dt, { there = true, rain = 0, can = false, music = null, crow = null } = {}) {
      if (visit.doing === "goes" || !there) return { doing: visit.doing, event: null };
      const now = { rain: rain > WET, crow: id !== "doreen" || crow === DEBTOR ? crow : null, can, music: music?.loud > 0 ? music : null };
      left -= dt;
      if (at >= 0) age += dt;
      if (reacts === "music" && !now.music) left = Math.min(left, 0.8);
      if (age > 4 && (!reacts || reacts === "music")) for (const what of ["crow", "rain", "can", "music"]) {
        if (!sees[what] || done.has(what) || !now[what]) continue;
        // An errand that has been broken off is gone back to from the beginning of what they were at.
        if (!reacts) at--;
        done.add(what);
        reacts = what;
        [visit.doing, left] = sees[what];
        return { doing: visit.doing, event: what };
      }
      if (left > 0) return { doing: visit.doing, event: null };
      reacts = null;
      if (++at >= errand.length) { visit.doing = "goes"; return { doing: "goes", event: null }; }
      [visit.doing, left] = errand[at];
      return { doing: visit.doing, event: done.has(visit.doing) ? null : (done.add(visit.doing), visit.doing) };
    },
  };
  return visit;
}

// --- what they remember
/** `saved` holds, for each, how often they have been seen (`s`), sat beside (`n`), and whether you last said no (`no`). */
const known = (saved, id) => (saved[id] ??= { s: 0, n: 0, no: 0 });
export const sawRegular = (saved, id) => { known(saved, id).s++; };
export function answeredRegular(saved, id, yes) { const k = known(saved, id); if (yes) { k.n++; k.no = 0; } else k.no = 1; }
/** How they greet you: as somebody `new`, as somebody they have sat with (`again`), or as whoever said no to them last time (`refused`). */
export const greets = (saved, id) => (saved[id]?.no ? "refused" : saved[id]?.n ? "again" : "new");
