// When the street goes to bed. A shop's `hours` come from pipeline/hours.mjs and are guesses: minutes after the midnight before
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
