// What the things drawn by hand along the northern half of the road have in common: their colours, what the bricks, bars
// and windows of them are, and tools to put them together with.
import * as THREE from "three";
import { LAMPS } from "./vehicles.js";
import { face } from "./shopfronts.js";

export const c = (hex) => new THREE.Color(hex);
export const WHITE = c("#f1eee6"), PALEST = c("#f7f5ef"), SHADED = c("#d5d3cb"), BLACK = c("#2b3238"), DIM = c("#46545e"), STEEL = c("#8d979a"), PANE = c("#93a4ab"), DARKER = c("#5d6c75");

/** Codes in `base` for what a flat colour cannot say. Those of lamps are in vehicles.js; below WINDOW each window has a chance of its own. */
export const SPECKLE = -11, BARS = -12, RAILS = -13, FOLIAGE = -14, WINDOW = -20;
export const MARKS = /* glsl */ `${LAMPS}
  if (vBase < -19.5) {
    float own = -20.0 - vBase;
    lamp = vec4(roomLight(0.01 + 0.98 * fract(own * 97.31), mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.90, 0.66), fract(own * 7.0))), step(own, uAwake * uAwake * 0.6) * mix(0.1, 0.9, dim));
  } else if (vBase < -10.5) {
    vec3 side = normalize(vec3(-n.z, 0.0, n.x)); float along = dot(vWorld, side);
    if (vBase < -14.5) {
    } else if (vBase < -13.5) {
      float close = 1.0 - smoothstep(40.0, 110.0, d); paper *= mix(1.0, 0.6 + 0.65 * smoothstep(0.3, 0.72, noise2(vec2(along, vWorld.y) * 7.0) * 0.6 + noise2(vec2(along + vWorld.y, vWorld.y - along) * 17.0) * 0.4), close);
    } else if (vBase > -11.5) {
      vec2 brick = vec2(along / 0.24, vWorld.y / 0.085); brick.x += 0.5 * mod(floor(brick.y), 2.0);
      float r = mix(noise2(vec2(along * 2.6, vWorld.y * 7.0)) * 0.6 + noise2(vec2(along * 6.5, vWorld.y * 13.0)) * 0.4, hash21(floor(brick)), 1.0 - smoothstep(25.0, 60.0, d)), close = 1.0 - smoothstep(70.0, 200.0, d);
      paper = mix(paper, mix(paper * 0.8, paper * vec3(1.32, 1.12, 0.92), smoothstep(0.4, 0.62, r)), mix(0.34, 0.7, smoothstep(20.0, 60.0, d)) * close);
      vec2 joint = min(fract(brick), 1.0 - fract(brick)) * vec2(0.24, 0.085); paper *= 1.0 - 0.16 * (1.0 - smoothstep(0.004, 0.012, min(joint.x, joint.y))) * (1.0 - smoothstep(7.0, 18.0, d));
    } else paper = mix(vBase > -12.5 ? vec3(0.40, 0.45, 0.48) : vec3(0.13, 0.14, 0.15), paper, mix(step(0.55, fract(along / 0.13)), 0.42, smoothstep(30.0, 70.0, d)));
  }`;

export const mix = (a, b, t) => a + (b - a) * t, apart = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** How soon after dark there is a light on in a window, which each has for itself. */
export const lit = (s, i) => WINDOW - 0.999 * chance(s, i);

/** A hedge along a face from `s0` to `s1`, between two distances out from it, clipped by hand and so never quite level. */
export function hedge(b, f, s0, s1, front, back, low, high, colour) {
  const n = Math.max(1, Math.round((s1 - s0) / 0.8)), at = (i) => [mix(s0, s1, i / n), high + (chance(i, s0) - 0.5) * 0.22, front + (chance(i, s1) - 0.5) * 0.18], up = [0, 1, 0];
  for (let i = 0; i < n; i++) { const [a, h, d] = at(i), [e, k, g] = at(i + 1); b.quad(f.at(a, low, d), f.at(e, low, g), f.at(e, k - 0.12, g), f.at(a, h - 0.12, d), colour, FOLIAGE); b.quad(f.at(a, h - 0.12, d), f.at(e, k - 0.12, g), f.at(e, k, g - 0.2), f.at(a, h, d - 0.2), colour, FOLIAGE); b.quad(f.at(a, h, d - 0.2), f.at(e, k, g - 0.2), f.at(e, k, back), f.at(a, h, back), colour, 0, up); b.quad(f.at(a, low, back), f.at(e, low, back), f.at(e, k, back), f.at(a, h, back), colour, FOLIAGE); }
  for (const i of [0, n]) { const [s, h, d] = at(i); b.quad(f.at(s, low, d), f.at(s, low, back), f.at(s, h, back), f.at(s, h, d), colour, FOLIAGE); }
}

/** Tools for a thing that stands at a point and looks along -z, as in street.js. */
export function kit(b, x, y, z, f, size = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, z, -y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-f * Math.PI) / 180), new THREE.Vector3(size, size, size)), one = new THREE.Matrix4(), v = new THREE.Vector3();
  const at = (p) => v.set(...p).applyMatrix4(m).toArray(), box = (cx, cy, cz, sx, sy, sz, colour, base) => b.add(new THREE.BoxGeometry(sx, sy, sz), colour, one.makeTranslation(cx, cy, cz).premultiply(m), base);
  return {
    at, box,
    rod: (p, q, r, colour, sides = 6) => b.tube([[...at(p), r], [...at(q), r]], colour, { sides }),
    quad: (p, q, r, s, colour, base) => b.quad(at(p), at(q), at(r), at(s), colour, base),
    tri: (p, q, r, colour) => b.tri(at(p), at(q), at(r), colour),
    /** The four sides of something square: each is given a function from metres to the right, up and out to a place. */
    round: (draw) => { for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; draw((u, h, d) => at([d * s - u * c, h, -u * s - d * c]), k); } },
  };
}

/** A ring of wall with a flat top, and what the bricks of it are. */
export function mass(b, p, z, h, colour, { code = 0, top = STEEL, edge = null, low = -1.2, skip = null } = {}) {
  let ring = p.slice();
  if (ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0) < 0) ring = ring.reverse();
  const up = [0, 1, 0], sides = ring.map((q, i) => face(b, [...q, ...ring[(i + 1) % ring.length]], () => z));
  for (const [i, f] of sides.entries()) { if (skip?.([...ring[i], ...ring[(i + 1) % ring.length]])) continue; f.quad(0, f.l, low, h, 0, colour, code); if (edge) f.slab(-0.1, f.l + 0.1, h - 0.3, h + 0.1, 0.12, edge, 0); }
  for (const t of THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), [])) b.tri(...t.map((k) => [ring[k][0], z + h, -ring[k][1]]), top, 0, up, up, up);
  return { ring, sides };
}
