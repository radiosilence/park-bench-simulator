import * as THREE from "three";
import { heightAt } from "../sim/world.js";

const MOST = 12000, EDGE = 0.15; // boards at once, and how far the paper shows round one, in heights of a capital

/** The names of the roads, lettered on the ground in the picture from above: ink with paper round it, as on a street plan, so that they read in the sun and the shade alike. */
export function createNames(world) {
  const geometry = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(MOST * 12), 3).setUsage(THREE.DynamicDrawUsage), ink = new THREE.BufferAttribute(new Uint8Array(MOST * 4), 1).setUsage(THREE.DynamicDrawUsage), index = new Uint16Array(MOST * 6);
  for (let i = 0; i < MOST; i++) index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  geometry.setAttribute("position", at);
  geometry.setAttribute("ink", ink);
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: "attribute float ink; varying float vInk; void main() { vInk = ink; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }",
    fragmentShader: "varying float vInk; void main() { gl_FragColor = vec4(mix(vec3(0.98, 0.965, 0.92), vec3(0.122, 0.2, 0.278), vInk), 1.0); }",
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.visible = false;
  return {
    mesh,
    /** Letters what lettering.js has laid out, all the paper before any of the ink. */
    write(laid) {
      let n = 0;
      for (const inked of [0, 1]) for (const { size, letters } of laid) for (const [boards, width, x, y, angle] of letters) {
        const c = Math.cos(angle) * size, s = Math.sin(angle) * size, z = heightAt(world, x, y) + 0.1;
        for (const board of boards) {
          if (n >= MOST) break;
          board.forEach(([u, v], k) => {
            if (!inked) for (const [p, q] of [board[(k + 1) % 4], board[(k + 3) % 4]]) { const l = Math.hypot(board[k][0] - p, board[k][1] - q); u += ((board[k][0] - p) / l) * EDGE; v += ((board[k][1] - q) / l) * EDGE; }
            // The middle of the capitals is on the line of the road.
            at.setXYZ(n * 4 + k, x + c * (u - width / 2) - s * (v - 0.5), z, -(y + s * (u - width / 2) + c * (v - 0.5)));
            ink.setX(n * 4 + k, inked);
          });
          n++;
        }
      }
      at.needsUpdate = ink.needsUpdate = true;
      geometry.setDrawRange(0, n * 6);
    },
  };
}
