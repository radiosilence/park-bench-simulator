import { SUN } from "./shade.js";
import { about, OTHERS, SITTERS } from "./regulars.js";

/** The same numbers for everyone who asks with the same words, which is how one day is one afternoon for everybody. */
export function dice(text) {
  let h = 1779033703 ^ text.length;
  for (const c of text) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

/**
 * Whoever is on a bench knows. A cat, a crow that is a friend, or somebody you have sat with before only stays on one that
 * will have its sun at both ends for so many minutes yet, or in the rain its dry, and what a neighbour says of a bench
 * is about one of those too. None of them is ever wrong.
 */
export const KNOWS = 45;
/** For how many minutes from `t` a bench goes on as it is, at whichever end is the first to change. */
export const keeps = (afternoon, seat, t, { clear = true } = {}) => Math.min(afternoon.lasts(seat, 0, t, { clear }), afternoon.lasts(seat, 1, t, { clear }));
/**
 * The benches within `far` minutes on foot of a seat that will still be good when you get there, nearest first, as
 * [minutes, seat]. A bench that is lost in the mist is only for somebody who has been there: `told` is for them.
 */
export function goodFrom(afternoon, seat, t, { far = 9, told = false } = {}) {
  const good = [], wet = afternoon.rains(t);
  if (wet || afternoon.sunny) for (let s = 0; s < afternoon.seats; s++) {
    const walk = afternoon.walk(seat, s), at = Math.ceil(t) + walk;
    if (s === seat || walk > far || at >= afternoon.sunset || !(told || afternoon.sees(seat, s, t)) || (wet && [0, 1].some((e) => afternoon.feel(s, e, at) === "rain"))) continue;
    if (keeps(afternoon, s, at, { clear: !wet }) >= KNOWS) good.push([walk, s]);
  }
  return good.sort((a, b) => a[0] - b[0]);
}

/**
 * Where the cats are. A cat wants more than the others: whatever bench it sleeps on has an hour of sun left at both ends, and when
 * no bench has, it goes to the one that will be lit last. In the rain it is an hour of dry that it wants, or it stays at home.
 */
function catNaps(afternoon, rnd, avoid, clear = true) {
  const { start, sunset, seats } = afternoon, naps = [], left = (s, t) => keeps(afternoon, s, t, { clear });
  for (let t = start, before = -1; t < sunset;) {
    const good = [];
    for (let s = 0; s < seats; s++) if (s !== avoid && s !== before && left(s, t) >= 60) good.push(s);
    if (!good.length) { naps.push({ seat: afternoon.last.seat, end: 1 - afternoon.last.end, from: t, to: sunset, last: true }); break; }
    const seat = pick(rnd, good), stays = left(seat, t) - 60;
    naps.push({ seat, end: rnd() < 0.5 ? 0 : 1, from: t, to: t + stays + 1 });
    before = seat;
    t += stays + 6;
  }
  return naps;
}

const SOON = [6, 14]; // minutes of sun left, at least and at most, where somebody sits down who has only just come
const LINGER = 60; // minutes that a shop is still to be open for, where somebody first sits down at night
const STAY = 20; // minutes that somebody sits for, at least
/**
 * Where those of the regulars you have sat with (`known`) are sitting themselves, one after another. Each has benches they
 * like, the same ones every day, and is on the best of those near `from` for as long as it is good and they are out.
 * Whoever is going to ask to sit with you has got up in time to walk over.
 */
function haunts(afternoon, known, { from, naps, callers }) {
  const { start, sunset, world, date } = afternoon, clear = afternoon.kind !== "wet", held = naps.flat(), sitters = [];
  const near = world.seats.map((_, s) => s).filter((s) => s !== from && afternoon.walk(from, s) <= 4);
  for (const id of SITTERS.filter((one) => known.includes(one))) {
    const who = OTHERS + SITTERS.indexOf(id), asks = Math.min(sunset, ...callers.filter((c) => c.type === "stranger" && c.who === who).map((c) => c.t - 5)), liking = new Map(near.map((s) => [s, dice(`${id} ${world.place} ${world.seats[s].id ?? s}`)()])), liked = near.toSorted((a, b) => liking.get(b) - liking.get(a));
    for (let t = start; t + STAY <= asks;) {
      const s = [t, t + STAY].every((at) => about(date, at).includes(id)) ? liked.find((one) => !held.some((n) => n.seat === one && n.to > t) && keeps(afternoon, one, t, { clear }) >= KNOWS + STAY) : undefined;
      if (s === undefined) { t += 10; continue; }
      let to = t;
      for (const good = Math.min(asks, t + keeps(afternoon, s, t, { clear }) - KNOWS + 1); to < good && about(date, to).includes(id);) to++;
      sitters.push({ who, seat: s, end: liking.get(s) < 0.5 ? 0 : 1, from: t, to });
      held.push(sitters.at(-1));
      t = to + 6;
    }
  }
  return sitters;
}

/**
 * Everything about one afternoon that is not sunshine: where you start, where the cats are, who turns up, and where those
 * you have sat with before are. It is the same whatever the weather, apart from who is on a bench, who would sooner be dry.
 */
export function planDay(afternoon, { name = "", seat, end, side, avoid = [], known = [], soon = false } = {}) {
  const { y, m, d } = afternoon.date, rnd = dice(`${name} ${y}-${m}-${d}`), { start } = afternoon;
  let first = [];
  for (let s = 0; s < afternoon.seats; s++) for (const e of [0, 1]) {
    const left = afternoon.lasts(s, e, start, { clear: true });
    if (!avoid.includes(s) && afternoon.at(s, e, start) === SUN && left >= (soon ? SOON[0] : 14) && left <= 70) first.push([s, e, left]);
  }
  // The shade is on its way to whoever comes in the course of the day, soon enough to be watched for.
  if (soon && first.some(([, , left]) => left <= SOON[1])) first = first.filter(([, , left]) => left <= SOON[1]);
  // After dark it is one with a light by it, where there is one.
  if (!first.length && afternoon.dark(start)) {
    const free = [...Array(afternoon.seats).keys()].filter((s) => !avoid.includes(s)).flatMap((s) => [[s, 0], [s, 1]]), by = [([s, e]) => afternoon.front(s, e, start + LINGER), ([s, e]) => afternoon.lamplit(s, e, start), () => true];
    first.push(...by.map((good) => free.filter(good)).find((some) => some.length));
  }
  const [s0, e0] = first.length ? pick(rnd, first) : [afternoon.last.seat, afternoon.last.end];
  const from = seat ?? s0;
  let naps = [catNaps(afternoon, rnd, from), catNaps(afternoon, rnd, from)];
  if (afternoon.kind === "wet") { const wet = dice(`dry cats ${name} ${y}-${m}-${d}`); naps = [0, 1].map(() => catNaps(afternoon, wet, from, false).filter((nap) => !nap.last)); }
  // Callers come at a minute of the afternoon, and wait for one when you are settled.
  const callers = [
    { type: "stranger", t: start + 5 + Math.floor(rnd() * 5), stays: 18 + Math.floor(rnd() * 14), who: Math.floor(rnd() * 6) },
    { type: "dog", t: start + 24 + Math.floor(rnd() * 16), who: Math.floor(rnd() * 3) },
    { type: "stranger", t: start + 58 + Math.floor(rnd() * 25), stays: 18 + Math.floor(rnd() * 14), who: Math.floor(rnd() * 6) },
    { type: "dog", t: start + 100 + Math.floor(rnd() * 20), who: Math.floor(rnd() * 3) },
  ];
  // Whoever has come early in the day has somebody by every so often until the sun is down.
  const long = dice(`day ${name} ${y}-${m}-${d}`);
  for (let t = start + 140 + Math.floor(long() * 20), dog = false; t < afternoon.sunset; t += 35 + Math.floor(long() * 20), dog = !dog) callers.push(dog ? { type: "dog", t, who: Math.floor(long() * 3) } : { type: "stranger", t, stays: 18 + Math.floor(long() * 14), who: Math.floor(long() * 6) });
  // After sunset they come further apart, and go on coming until the last of them is on the way home. The park is for whoever has a dog to walk.
  const late = dice(`evening ${name} ${y}-${m}-${d}`), town = afternoon.world.place === "catford";
  for (let t = Math.max(afternoon.sunset + 25, callers.at(-1).t + 30); t < (town ? 1590 : 1380); t += 45 + Math.floor(late() * 30) + (t > 1440 ? 25 : 0)) {
    const dog = late() < (town ? 0.3 : 0.55) && t < 1410, stays = 20 + Math.floor(late() * 16), who = Math.floor(late() * (dog ? 3 : 6));
    callers.push(dog ? { type: "dog", t, who } : { type: "stranger", t, stays, who });
  }
  // Nobody comes twice running.
  for (const [type, n] of [["stranger", 6], ["dog", 3]]) callers.filter((c) => c.type === type).forEach((c, i, all) => { if (i && c.who === all[i - 1].who) c.who = (c.who + 1) % n; });
  // In Catford some of the strangers are regulars, if they are out by then. The other dice fall as they would have.
  if (afternoon.world.place === "catford") {
    const again = dice(`regulars ${name} ${y}-${m}-${d}`), asked = [];
    for (const c of callers.filter((one) => one.type === "stranger")) {
      const out = SITTERS.filter((id) => about(afternoon.date, c.t).includes(id) && !asked.includes(id)), one = pick(again, out);
      if (one && again() < 0.8) { asked.push(one); c.who = OTHERS + SITTERS.indexOf(one); }
    }
  }
  return { seat: from, end: seat === undefined ? e0 : (end ?? 1), side: side ?? afternoon.sides[from], naps, callers, sitters: known.length ? haunts(afternoon, known, { from, naps, callers }) : [], seed: Math.floor(rnd() * 1e9) };
}

/** The cat on a seat at a minute, if there is one. */
export const catOn = (plan, seat, t) => plan.naps.flat().find((n) => n.seat === seat && t >= n.from && t < n.to) ?? null;
