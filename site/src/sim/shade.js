import { heightAt, GROUND, SOLID, CROWN, UNDER } from "./world.js";

export const SHADE = 0, DAPPLE = 1, SUN = 2;

/** Whether the sun comes to a point through the crown of a tree that keeps its leaves. The same sum is in draw/shade.js. */
export function evergreen(world, x, y, z, sun) {
  return (world.evergreens ?? []).some(({ at: [u, v, w], r }) => { const [a, b, c] = [u - x, v - y, w - z], l = Math.hypot(sun.x, sun.y, sun.rise), on = (a * sun.x + b * sun.y + c * sun.rise) / l; return on > 0 && a * a + b * b + c * c - on * on < r * r; });
}

// The march, shared with the shader in draw/shade.js, which must be kept in step with it.
export const FIRST = 1; // metres before anything counts, so a wall does not shade its own face
export const stride = (t) => (t < 60 ? 1 : t < 160 ? 2 : 5);
export const LEAF_LIMIT = 30; // metres of canopy overhead after which trunks and undergrowth close the gap beneath it
export const HEART = 1; // metres above the ground at which a sitter feels the sun

/** What stands between a point `z` metres above the ground and the sun. */
export function lightAt(world, x, y, sun, z = HEART) {
  if (sun.rise <= 0) return SHADE;
  const from = heightAt(world, x, y, GROUND) + z;
  let leaves = 0, dappled = false;
  for (let t = FIRST; ; t += stride(t)) {
    const ray = from + t * sun.rise, px = x + sun.x * t, py = y + sun.y * t;
    if (ray > world.top || px < 0 || py < 0 || px >= world.w || py >= world.h) break;
    if (ray < heightAt(world, px, py, SOLID)) return SHADE;
    if (dappled) continue;
    const crown = heightAt(world, px, py, CROWN), under = heightAt(world, px, py, UNDER);
    if (crown - under > 0.5) leaves += stride(t);
    if (ray < crown && ray >= (leaves > LEAF_LIMIT ? heightAt(world, px, py, GROUND) : under)) dappled = true;
  }
  return dappled ? DAPPLE : SUN;
}
