import { heightAt, SOLID } from "./world.js";

const STEP = 0.8; // metres between the places looked at on the way
/**
 * Whether something `tall` metres high and `wide` to either side of (x, y) is wholly behind buildings, for an eye at { x, y, z } in the metres of
 * the map. Trees, railings and whatever goes about hide nobody.
 */
export function behind(world, eye, x, y, { tall = 1.9, wide = 0.5 } = {}) {
  const l = Math.hypot(x - eye.x, y - eye.y) || 1, across = [(y - eye.y) / l, -(x - eye.x) / l];
  return [-1, 1].every((side) => {
    const u = x + across[0] * wide * side, v = y + across[1] * wide * side, dx = u - eye.x, dy = v - eye.y, far = Math.hypot(dx, dy), top = heightAt(world, u, v) + tall;
    // One place alone may be a sign or the corner of a ledge.
    for (let d = 1, deep = 0; d < far - 0.6; d += STEP) { const k = d / far; deep = heightAt(world, eye.x + dx * k, eye.y + dy * k, SOLID) > eye.z + (top - eye.z) * k + 0.3 ? deep + 1 : 0; if (deep > 1) return true; }
    return false;
  });
}

/** The furthest off, in metres, that somebody who is looked at may turn up or go, and that anybody may who is not. */
export const CLEAR = { ahead: 230, aside: 160 };
/** The same for a place that is `looked` at or not: nobody comes from nowhere, or goes there, unless it is hidden or as far off as that. */
export const hides = (world, eye, x, y, looked, how) => { const far = Math.hypot(x - eye.x, y - eye.y); return far > (looked ? (how?.ahead ?? CLEAR.ahead) : CLEAR.aside) || behind(world, eye, x, y, how); };
