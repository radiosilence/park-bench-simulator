import { kerbside } from "./kerbside.js";

// What is lit after dark, and when the street goes to bed. A shop's `hours` come from pipeline/hours.mjs and are guesses: what the clocks say, counted from the midnight before
// the afternoon as in `clocksOf`, so that 1500 is one in the morning, and `always` for one that never shuts.

/** Whether a front has its lights on at a minute, of the day, the night after it or the next day. A shutter that is down has none at all. */
export function isLit({ open, hours }, t) {
  if (!open || open === "shutter") return false;
  if (hours?.always) return true;
  const { opens = 540, shuts = 1080 } = hours ?? {};
  return (t >= opens && t < shuts) || t - 1440 >= opens || t + 1440 < shuts;
}

/** Minutes before its lights go out at which a shop stops letting people in and turns off its sign. What is on the pavement comes in then, the sacks go out, the shutter comes down, and the lights go last. */
export const LOCKS = 10;
/** Whether a front still lets people in at a minute. */
export const isOpen = (shop, t) => isLit(shop, t) && isLit(shop, t + LOCKS);

const ROLLS = 3; // minutes that a shutter takes, with whoever is letting it down looking for the key
/** How far down the shutter of a front is, from 0 to 1. It comes down in the last minutes that the lights are on, and goes up in the first. */
export function closed({ hours }, t) {
  if (!hours?.roller) return 0;
  let down = 1;
  for (const day of [-1440, 0, 1440]) { const since = t - hours.opens - day, left = hours.shuts + day - t; if (since >= 0 && left > 0) down = Math.min(down, Math.max(0, 1 - since / ROLLS, 1 - left / ROLLS)); }
  return down;
}

/** Minutes before the doors are locked at which a pub rings for the last orders, and then calls time. */
export const BELLS = { last: 35, time: 20 };
/** What has been called in a pub by a minute: nothing yet, `last` orders, or `time`, after which there is only what is in front of you. */
export function called({ hours }, t) {
  const left = Math.min(...[-1440, 0, 1440].map((day) => hours.shuts + day - t).filter((left) => left > 0));
  return left <= BELLS.time ? "time" : left <= BELLS.last ? "last" : null;
}

/** The first minutes that shutting and opening are counted from, and how many ways there are for both. */
export const PACKED = { shuts: 720, opens: 300, steps: 289 * 32 };
/** Both hours as one number from 0.05 to 0.42, for a shader: opening to a quarter of an hour, and shutting to five minutes. */
export function packed({ opens = 540, shuts = 1080 }) {
  const step = (v, from, each, most) => Math.min(most, Math.max(0, Math.round((v - from) / each)));
  return 0.05 + (0.37 * (step(shuts, PACKED.shuts, 5, 288) * 32 + step(opens, PACKED.opens, 15, 31))) / PACKED.steps;
}

/** Every front that has lights in it: the middle of its wall, the way it faces, how wide it is, and the shop. */
export function frontsOf(world) {
  return (world.shops ?? []).filter(({ open }) => open && open !== "shutter").map((shop) => {
    const [ax, ay, bx, by] = shop.wall, wide = Math.hypot(bx - ax, by - ay);
    return { x: (ax + bx) / 2, y: (ay + by) / 2, out: [(by - ay) / wide, -(bx - ax) / wide], wide, shop };
  });
}

const eased = (t, from, to) => { const k = Math.min(1, Math.max(0, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
/** How many people are in and up, for the windows over the shops: half of them in the afternoon, the most from half past seven until ten, and a few all night until the first are up at five. */
export const awake = (t) => { const m = t < 300 ? t + 1440 : t >= 1740 ? t - 1440 : t; return 0.14 + 0.36 * eased(m, 300, 450) + 0.6 * eased(m, 930, 1170) - 0.96 * eased(m, 1320, 1520); };

const DEEP = 6.2, LATE = 11; // metres a shop front's light reaches over the pavement, and that of one which is lit all night
const known = new WeakMap();
/**
 * Every lamp that stands still in a town: { x, y, out: [east, north], half, deep, kind }, with `round` for one measured from
 * its middle; any other is measured from the wall it is in, and has its `shop`. A park has none.
 */
export function lightsOf(world) {
  if (known.has(world)) return known.get(world);
  const list = [];
  if (world.place === "catford") {
    const { posts, lamps } = kerbside(world), { north, south } = world;
    for (const [heads, deep, half, out] of [[posts, 12, 18, 1.2], [lamps, 11.5, 14, 0.85]]) for (const { x, y, yaw } of heads) {
      const e = Math.sin(yaw), n = Math.cos(yaw);
      list.push({ x: x + e * out, y: y + n * out, out: [e, n], half, deep, kind: "lamp", round: 1 });
    }
    for (const { x, y, out, wide, shop } of frontsOf(world)) list.push({ x, y, out, half: wide / 2, deep: shop.hours?.always ? LATE : DEEP, spread: shop.hours?.always ? 0.45 : 0.3, kind: "front", shop });
    // Bus shelters, telephone boxes and the roof of the petrol station have a colder light.
    const cold = (x, y, half, deep = half, f = 0) => list.push({ x, y, out: [Math.sin((f * Math.PI) / 180), Math.cos((f * Math.PI) / 180)], half, deep, kind: "cold", round: 1 });
    for (const { x, y, f } of north?.shelters ?? []) cold(x, y, 3.6, 2.6, f);
    for (const { at: [x, y], dark } of south?.kiosks ?? []) if (!dark) cold(x, y, 1.9);
    if (north?.phone) cold(north.phone.box.x, north.phone.box.y, 1.9);
    if (north?.fuel) { const [x, y] = [0, 1].map((k) => north.fuel.columns.reduce((s, p) => s + p[k], 0) / north.fuel.columns.length); cold(x, y, 12, 13); }
  }
  known.set(world, list);
  return list;
}
/** Where a point is in a light, as metres along it and out from it. */
const within = ({ x, y, out: [e, n] }, u, v) => [Math.abs((u - x) * n - (v - y) * e), (u - x) * e + (v - y) * n];
/** The lights that reach a point, lit or not. */
export const lightsAt = (world, x, y) => lightsOf(world).filter((one) => {
  const [along, out] = within(one, x, y);
  return one.round ? Math.hypot(along / one.half, out / one.deep) < 1 : out > 0 && out < one.deep && along < one.half + out * one.spread;
});
