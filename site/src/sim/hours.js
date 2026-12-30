import { kerbside } from "./kerbside.js";

// What is lit after dark, and when the street goes to bed. A shop's `hours` come from pipeline/hours.mjs and are guesses: minutes after the midnight before
// the afternoon, so that 1500 is one in the morning, and `always` for one that never shuts.

/** Whether a front has its lights on at a minute. A shutter that is down has none all day. */
export const isLit = ({ open, hours }, t) => !!open && open !== "shutter" && (hours?.always === 1 || t < (hours?.shuts ?? 1080));

/** Every front that has lights in it: the middle of its wall, the way it faces, how wide it is, and the shop. */
export function frontsOf(world) {
  return (world.shops ?? []).filter(({ open }) => open && open !== "shutter").map((shop) => {
    const [ax, ay, bx, by] = shop.wall, wide = Math.hypot(bx - ax, by - ay);
    return { x: (ax + bx) / 2, y: (ay + by) / 2, out: [(by - ay) / wide, -(bx - ax) / wide], wide, shop };
  });
}

/** How many people are still up, for the windows over the shops: everybody until ten, and a few all night. */
export const awake = (t) => { const k = Math.min(1, Math.max(0, (t - 1320) / 200)); return 1 - 0.86 * k * k * (3 - 2 * k); };

const DEEP = 6.2; // metres a shop front's light reaches over the pavement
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
    for (const { x, y, out, wide, shop } of frontsOf(world)) list.push({ x, y, out, half: wide / 2, deep: DEEP, spread: 0.3, kind: "front", shop });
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
