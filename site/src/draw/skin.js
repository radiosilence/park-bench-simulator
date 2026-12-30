import * as THREE from "three";
import { builder } from "./solids.js";
import { smooth } from "./motion.js";

const c = (hex) => (typeof hex === "string" ? new THREE.Color(hex) : hex);
export const shade = (hex, k) => c(hex).clone().multiplyScalar(k);

/**
 * Collects a shape whose corners each follow up to three bones. `on` says which: a bone, or a function of a corner that
 * gives [bone, weight, ...]. Everything is built where it is when the bones are at rest. What is
 * `plain` has half as many sides to everything round, for further off.
 */
export function skinner({ plain = false } = {}) {
  const b = builder(), parts = [], round = (n) => (plain && n > 5 ? Math.max(5, Math.ceil(n / 2)) : n);
  const api = {
    on(bones, build) { const start = b.corners; build(b); parts.push([start, b.corners, typeof bones === "function" ? bones : () => [bones, 1]]); return api; },
    tube(bones, points, colour, { sides = 10, ...more } = {}) { return api.on(bones, (q) => q.tube(points, c(colour), { sides: round(sides), ...more })); },
    ball(bones, x, y, z, sx, sy, sz, colour, { turn = [0, 0, 0], fine = 14 } = {}) { return api.on(bones, (q) => q.add(new THREE.SphereGeometry(1, round(fine), Math.round(round(fine) * 0.72)), c(colour), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(sx, sy, sz)))); },
    box(bones, x, y, z, sx, sy, sz, colour) { return api.on(bones, (q) => q.box(x, y, z, sx, sy, sz, c(colour))); },
    disc(bones, x, y, z, r, wide, colour, sides = 18) { return api.on(bones, (q) => q.add(new THREE.CylinderGeometry(r, r, wide, round(sides)).rotateZ(Math.PI / 2), c(colour), new THREE.Matrix4().makeTranslation(x, y, z))); },
    /** A cord that hangs in a curve between three bones kept at its ends and its middle. */
    cord([a, m, z], thick, colour, { sides = 5, long = 10, squash = 1, taper = 1 } = {}) {
      // The points are apart only so that the corners know how far along they are: each bone puts them back.
      const points = Array.from({ length: long + 1 }, (_, i) => [0, 0, i / long, thick * (1 - (1 - taper) * (i / long))]);
      return api.on(([, , t]) => { const k = Math.min(1, Math.max(0, t)); return [a, (1 - k) ** 2, m, 2 * k * (1 - k), z, k * k]; }, (q) => q.tube(points, c(colour), { sides, squash }));
    },
    geometry() {
      const g = b.geometry(), at = g.attributes.position.array, bones = new Uint16Array(b.corners * 4), weights = new Float32Array(b.corners * 4);
      for (const [start, end, which] of parts) for (let i = start; i < end; i++) {
        const w = which([at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]);
        for (let k = 0; k < w.length; k += 2) { bones[i * 4 + k / 2] = w[k]; weights[i * 4 + k / 2] = w[k + 1]; }
      }
      g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(bones, 4));
      g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
      return g;
    },
  };
  return api;
}
/** Passes from one bone to the next between two heights, the first being the lower bone's. */
export const joint = (upper, lower, y, soft) => ([, h]) => { const k = smooth(h, y - soft, y + soft); return [upper, k, lower, 1 - k]; };

/** A mesh that follows `bones`, a list of 4 by 4 matrices already in the world, one after another. */
export function skinned(geometry, material, bones) {
  const mesh = new THREE.SkinnedMesh(geometry, material), n = bones.length / 16, skeleton = new THREE.Skeleton(Array.from({ length: n }, () => new THREE.Bone()));
  skeleton.computeBoneTexture();
  // The matrices are written by whoever moves the bones, so there is nothing to work out from the bones themselves.
  skeleton.update = () => { skeleton.boneMatrices.set(bones); skeleton.boneTexture.needsUpdate = true; };
  mesh.bindMode = "detached";
  mesh.userData.bones = bones;
  mesh.bind(skeleton, new THREE.Matrix4());
  mesh.frustumCulled = mesh.matrixAutoUpdate = false;
  return mesh;
}
