import { binFor, createLob, handAt, powerOf, thrown, HAND, HOLD } from "../site/src/sim/lob.js";
import { sitterAt } from "../site/src/sim/afternoon.js";
import { footing, sideOf, twoWay } from "../site/src/sim/sides.js";
import { heightAt } from "../site/src/sim/world.js";
import { blocksOf } from "../site/src/sim/hang.js";

/** Every bin that can be thrown at in a place: from which bench, on which side and end of it. */
export const chances = (world, k = "can") => world.seats.flatMap((own, i) => (twoWay(own) ? [0, 1] : [0]).flatMap((side) => [-1, 1].map((end) => ({ i, side, end, seat: sideOf(own, side), ...binFor(world, sideOf(own, side), end, k) })))).filter((c) => c.bin);

/** Somebody on a bench with their eyes on its bin, `off` degrees out. Gives `go`, which throws after so many seconds of holding. */
export function thrower(world, { seat, end, bin }, { k = "can", side = end, wind = [0, 0], off = 0 } = {}) {
  const f = (seat.f * Math.PI) / 180, p = sitterAt(seat, end), at = (right, ahead) => [p.x + Math.cos(f) * right + Math.sin(f) * ahead, p.y - Math.sin(f) * right + Math.cos(f) * ahead], eye = at(0, -0.5);
  const yaw = (Math.atan2(bin.x - eye[0], bin.y - eye[1]) * 180) / Math.PI + off, h = handAt(HAND.loose, side, yaw - seat.f), hand = at(h[0], -h[2]), far = Math.hypot(bin.x - eye[0], bin.y - eye[1]), bins = world.bins.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) < 12);
  const go = (held) => {
    const lob = createLob({ k, at: [...hand, footing(world, seat) + h[1]], v: thrown({ power: powerOf(held), hand, eye, yaw, far }), wind, bins, floor: (x, y) => heightAt(world, x, y), blocks: blocksOf(world) });
    while (!lob.still) lob.move(0.05);
    return lob;
  };
  /** The shortest and longest holds that put it in the bin, if any does. */
  const holds = (step = 0.02) => { const good = []; for (let held = 0; held <= HOLD.full + HOLD.least; held += step) if (go(held).in) good.push(held); return good.length ? [good[0], good.at(-1)] : null; };
  return { go, holds, yaw: yaw - seat.f };
}
