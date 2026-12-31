import * as THREE from "three";
import { hides } from "../sim/sight.js";
import { heightAt } from "../sim/world.js";

/**
 * What can be seen from the camera, for whoever has people or vehicles come and go: `hides` says whether something may turn up at a place, or go from
 * it, with nobody any the wiser, however quickly they turn round. `cut` is true for a frame in which the eye is somewhere else altogether, as on a new page.
 */
export function createSight(world) {
  const eye = { x: 0, y: 0, z: 0 }, was = { x: Infinity, y: Infinity }, at = new THREE.Vector3();
  let camera = null, cut = true;
  return {
    eye,
    get cut() { return cut; },
    look(from) {
      camera = from;
      const { x, y, z } = from.position;
      Object.assign(eye, { x, y: -z, z: y });
      cut = Math.hypot(eye.x - was.x, eye.y - was.y) > 50;
      was.x = eye.x; was.y = eye.y;
    },
    /** Whether a place is in the picture, or nearly. */
    looks(x, y, up = 1) { if (!camera) return false; at.set(x, heightAt(world, x, y) + up, -y).project(camera); return at.z < 1 && Math.abs(at.x) < 1.15 && Math.abs(at.y) < 1.3; },
    hides(x, y, how) { return !camera || hides(world, eye, x, y, this.looks(x, y), how); },
  };
}
