import { THINGS, KINDS } from "./things.js";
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

/** Five things that need a little more sun than the afternoon has, one of them long. */
function packBag(rnd) {
  const lager = rnd() < 0.7;
  for (;;) {
    const bag = KINDS.map((k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, k]) => k), total = bag.reduce((n, k) => n + THINGS[k].minutes, 0);
    if (total >= 185 && total <= 225 && bag.includes("lager") === lager) return KINDS.filter((k) => bag.includes(k));
  }
}

/**
 * Where the cats are. A cat is never wrong: whatever bench it sleeps on has an hour of sun left at both ends, and when
 * no bench has, it goes to the one that will be lit last.
 */
function catNaps(afternoon, rnd, avoid) {
  const { start, sunset, seats } = afternoon, naps = [];
  for (let t = start, before = -1; t < sunset;) {
    const good = [];
    for (let s = 0; s < seats; s++) if (s !== avoid && s !== before && Math.min(afternoon.lasts(s, 0, t), afternoon.lasts(s, 1, t)) >= 60) good.push(s);
    if (!good.length) { naps.push({ seat: afternoon.last.seat, end: 1 - afternoon.last.end, from: t, to: sunset, last: true }); break; }
    const seat = pick(rnd, good), left = Math.min(afternoon.lasts(seat, 0, t), afternoon.lasts(seat, 1, t));
    naps.push({ seat, end: rnd() < 0.5 ? 0 : 1, from: t, to: t + left - 60 + 1 });
    before = seat;
    t += left - 60 + 6;
  }
  return naps;
}

/** Everything about one afternoon that is not sunshine: where you start, what is in the bag, and who turns up. */
export function planDay(afternoon, { name = "", seat, end, bag, avoid = [] } = {}) {
  const { y, m, d } = afternoon.date, rnd = dice(`${name} ${y}-${m}-${d}`), { start } = afternoon;
  const first = [];
  for (let s = 0; s < afternoon.seats; s++) for (const e of [0, 1]) {
    const left = afternoon.lasts(s, e, start);
    if (!avoid.includes(s) && afternoon.at(s, e, start) === SUN && left >= 14 && left <= 70) first.push([s, e]);
  }
  const [s0, e0] = first.length ? pick(rnd, first) : [afternoon.last.seat, afternoon.last.end];
  const from = seat ?? s0;
  const things = packBag(rnd), naps = [catNaps(afternoon, rnd, from), catNaps(afternoon, rnd, from)];
  // Callers come at a minute of the afternoon, and wait for one when you are sitting with something out.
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
  return { seat: from, end: seat === undefined ? e0 : (end ?? 1), bag: bag ?? things, naps, callers, seed: Math.floor(rnd() * 1e9) };
}

/** The cat on a seat at a minute, if there is one. */
export const catOn = (plan, seat, t) => plan.naps.flat().find((n) => n.seat === seat && t >= n.from && t < n.to) ?? null;
