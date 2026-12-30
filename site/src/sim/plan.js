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
 * Where the cats are. A cat is never wrong: whatever bench it sleeps on has an hour of sun left at both ends, and when
 * no bench has, it goes to the one that will be lit last. In the rain it is an hour of dry that it wants, or it stays at home.
 */
function catNaps(afternoon, rnd, avoid, clear = true) {
  const { start, sunset, seats } = afternoon, naps = [], left = (s, t) => Math.min(afternoon.lasts(s, 0, t, { clear }), afternoon.lasts(s, 1, t, { clear }));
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

/**
 * Everything about one afternoon that is not sunshine: where you start, where the cats are, and who turns up. It is the same
 * whatever the weather, apart from the cats, who would sooner be dry.
 */
export function planDay(afternoon, { name = "", seat, end, side, avoid = [] } = {}) {
  const { y, m, d } = afternoon.date, rnd = dice(`${name} ${y}-${m}-${d}`), { start } = afternoon;
  const first = [];
  for (let s = 0; s < afternoon.seats; s++) for (const e of [0, 1]) {
    const left = afternoon.lasts(s, e, start, { clear: true });
    if (!avoid.includes(s) && afternoon.at(s, e, start) === SUN && left >= 14 && left <= 70) first.push([s, e]);
  }
  const [s0, e0] = first.length ? pick(rnd, first) : [afternoon.last.seat, afternoon.last.end];
  const from = seat ?? s0;
  let naps = [catNaps(afternoon, rnd, from), catNaps(afternoon, rnd, from)];
  if (afternoon.kind === "wet") { const wet = dice(`dry cats ${name} ${y}-${m}-${d}`); naps = [0, 1].map(() => catNaps(afternoon, wet, from, false).filter((nap) => !nap.last)); }
  // Callers come at a minute of the afternoon, and wait for one when you are settled.
  const callers = [
    { type: "stranger", t: start + 22 + Math.floor(rnd() * 25), stays: 18 + Math.floor(rnd() * 14), who: Math.floor(rnd() * 6) },
    { type: "dog", t: start + 48 + Math.floor(rnd() * 30), who: Math.floor(rnd() * 3) },
    { type: "stranger", t: start + 92 + Math.floor(rnd() * 25), stays: 18 + Math.floor(rnd() * 14), who: Math.floor(rnd() * 6) },
    { type: "dog", t: start + 126 + Math.floor(rnd() * 20), who: Math.floor(rnd() * 3) },
  ];
  // In Catford some of the strangers are regulars, if they are out by then. The other dice fall as they would have.
  if (afternoon.world.place === "catford") {
    const again = dice(`regulars ${name} ${y}-${m}-${d}`), asked = [];
    for (const c of callers.filter((one) => one.type === "stranger")) {
      const out = SITTERS.filter((id) => about(afternoon.date, c.t).includes(id) && !asked.includes(id)), one = pick(again, out);
      if (one && again() < 0.8) { asked.push(one); c.who = OTHERS + SITTERS.indexOf(one); }
    }
  }
  return { seat: from, end: seat === undefined ? e0 : (end ?? 1), side: side ?? afternoon.sides[from], naps, callers, seed: Math.floor(rnd() * 1e9) };
}

/** The cat on a seat at a minute, if there is one. */
export const catOn = (plan, seat, t) => plan.naps.flat().find((n) => n.seat === seat && t >= n.from && t < n.to) ?? null;
