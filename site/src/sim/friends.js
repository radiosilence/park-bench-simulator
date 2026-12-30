// Four friends who bring a speaker down to the cafe of an evening: where they stand, which nights they are out, and how much
// of it can be heard from where. Nobody here is anybody. How they look and move is in draw/friends.js.

import { frontsOf } from "./hours.js";
import { heightAt, SOLID } from "./world.js";

/**
 * Where each is, in metres along the front of the cafe and out from it, and what they are looking towards. Marcia has the
 * speaker, and works the echo. Nobody stands between it and the green. Errol listens. Junior tells it, whatever it is, and Paulette has brought her own chair.
 */
export const FRIENDS = [
  { id: "marcia", along: 0.82, out: 0.98, faces: [-0.3, 2.1] },
  { id: "errol", along: 3, out: 0.95, faces: [0.6, 2] },
  { id: "junior", along: 1, out: 2.5, faces: [-0.2, 1.1] },
  { id: "paulette", along: -1.7, out: 1.4, faces: [1, 2.2], sits: true },
];
export const SPEAKER = { along: 1.55, out: 0.62 };
export const NOD = 19; // metres within which it is as good as having it on yourself
export const FAR = 75; // and past which there is nothing to hear
const DRY = 1.2, COLD = 3; // millimetres of rain an hour, and degrees, that keep them in
const GOODBYES = 25; // minutes that it takes four people to say goodnight

const hash = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** Which cafe it is: the one beside the last of the lights. A place may have none. */
export function cafeOf(world) {
  const fronts = frontsOf(world), late = fronts.filter(({ shop }) => shop.hours && (shop.hours.always || shop.hours.shuts > 1320));
  return fronts.filter(({ shop }) => shop.trade === "cafe" && shop.awning).map((f) => ({ f, by: late.filter((o) => Math.hypot(o.x - f.x, o.y - f.y) < 25).length })).filter(({ by }) => by).sort((a, b) => b.by - a.by)[0]?.f ?? null;
}

/** Where they stand on the ground. `at` turns metres along and out from the front of the cafe into a place. */
export function standing(world) {
  const cafe = cafeOf(world);
  if (!cafe) return null;
  const [e, n] = cafe.out, at = (along, out) => ({ x: cafe.x + n * along + e * out, y: cafe.y - e * along + n * out });
  const bearing = (from, to) => Math.atan2(to.x - from.x, to.y - from.y), box = at(SPEAKER.along, SPEAKER.out);
  return {
    at, box: { ...box, yaw: Math.atan2(e, n) }, middle: at(0.6, 1.6),
    people: FRIENDS.map(({ id, along, out, faces, sits }) => { const p = at(along, out); return { id, ...p, yaw: bearing(p, at(...faces)), sits: !!sits }; }),
  };
}

/** From when until when they are out on the evening of a day, as minutes of it, or null for a night that they stay in. */
export function eveningOut({ y, m, d }, sunset) {
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(), late = day === 5 || day === 6, k = hash(`friends ${y}-${m}-${d}`);
  if (!late && k < 0.12) return null;
  const from = Math.max(sunset + 35, 1185 + Math.floor(k * 40));
  return { from, till: (late ? 1500 : 1410) + Math.floor(hash(`home ${y}-${m}-${d}`) * 30) };
}

/** What they are at: `music` while it is on, `goodbyes` for a good while after, or null. `air` is the weather. */
export function outside(evening, t, air = null) {
  if (!evening || t < evening.from || t >= evening.till + GOODBYES || (air?.rain ?? 0) > DRY || (air?.temp ?? 10) < COLD) return null;
  return t < evening.till ? "music" : "goodbyes";
}

/** How far off the speaker sounds at a place: the metres, and as much again where a building is in the way. */
export function heardFrom(world, box, x, y) {
  const metres = Math.hypot(x - box.x, y - box.y);
  if (metres > FAR) return Infinity;
  let shut = 0;
  for (let d = 2; d < metres - 1; d++) { const k = d / metres, u = box.x + (x - box.x) * k, v = box.y + (y - box.y) * k; if (heightAt(world, u, v, SOLID) - heightAt(world, u, v) > 2.6) shut++; }
  return metres * (shut > 1 ? 2 : 1);
}

const TELLS = 17, LAUGHS = 4.5, THINKS = 6; // seconds
/** How far Junior has got: `tells`, then everybody `laughs`, and then he `thinks` of another one, each with the seconds since it began. */
export function story(clock) {
  const n = Math.floor(clock / (TELLS + LAUGHS + THINKS)), at = clock - n * (TELLS + LAUGHS + THINKS);
  return at < TELLS ? { n, is: "tells", since: at, left: TELLS - at } : at < TELLS + LAUGHS ? { n, is: "laughs", since: at - TELLS, left: TELLS + LAUGHS - at } : { n, is: "thinks", since: at - TELLS - LAUGHS, left: TELLS + LAUGHS + THINKS - at };
}
