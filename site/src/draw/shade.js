import * as THREE from "three";
import { FIRST, HEART, LEAF_LIMIT } from "../sim/shade.js";

/**
 * How the shade stands over every patch of ground, in metres:
 *   r  height of the shade cast by anything solid
 *   g  how far inside leaf shade a point on the ground is, negative outside it
 *   b  the same at the height of a sitter's heart
 *   a  height of the highest leaf shade, for things up among the crowns
 * The sun can pass beneath a crown as well as over it, so leaf shade is a slab with a gap below; both of its faces are
 * level sheets to a vertical line, which is why two samples of it give the depth at any height near the ground.
 * One texture therefore answers for grass, walls, trunks and shoes, and because every channel changes smoothly,
 * blending two moments moves every edge smoothly between them.
 */
const MARCH = /* glsl */ `
precision highp float;
uniform sampler2D uField;
uniform vec2 uWorld, uCorner, uExtent;
uniform vec3 uSun; // grid east, grid north, rise per metre
uniform float uTop;
in vec2 vUv;
out vec4 heights;

void main() {
  vec2 p = uCorner + vUv * uExtent;
  float ground = texture(uField, p / uWorld).r;
  float solid = -20.0, foot = -20.0, heart = -20.0, top = -20.0, leaves = 0.0, t = ${FIRST.toFixed(1)};
  if (uSun.z <= 0.0) { heights = vec4(40.0); return; }
  for (int i = 0; i < 420; i++) {
    float drop = t * uSun.z + ground;
    if (uTop - drop < -6.0) break;
    vec2 q = p + uSun.xy * t;
    if (q.x < 0.0 || q.y < 0.0 || q.x >= uWorld.x || q.y >= uWorld.y) break;
    vec4 cell = texture(uField, q / uWorld);
    float stride = t < 60.0 ? 1.0 : t < 160.0 ? 2.0 : 5.0;
    solid = max(solid, cell.g - drop);
    float thick = cell.b - cell.a;
    if (thick > 0.5) leaves += stride;
    if (thick > 0.02) {
      float under = (leaves > ${LEAF_LIMIT.toFixed(1)} ? cell.r : cell.a) - drop, crown = cell.b - drop;
      top = max(top, crown);
      foot = max(foot, min(-under, crown));
      heart = max(heart, min(${HEART.toFixed(1)} - under, crown - ${HEART.toFixed(1)}));
    }
    t += stride;
  }
  heights = clamp(vec4(solid, foot, heart, top), -20.0, 40.0);
}`;

/** Reading the texture. `reach` is metres above the ground at `at` (grid east, north). */
export const SHADE_GLSL = /* glsl */ `
uniform sampler2D uNearA, uNearB, uFarA, uFarB;
uniform vec4 uNearBox; // corner, extent
uniform vec2 uWorld;
uniform float uBlend;
uniform vec3 uSunDir; // towards the sun: east, up, south
uniform vec3 uAnchor;

vec4 shadeHeights(vec2 at) {
  vec2 n = (at - uNearBox.xy) / uNearBox.zw;
  vec2 rim = min(n, 1.0 - n);
  if (min(rim.x, rim.y) > 0.01) return mix(texture(uNearA, n), texture(uNearB, n), uBlend);
  return mix(texture(uFarA, at / uWorld), texture(uFarB, at / uWorld), uBlend);
}

float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}

// Coins of light between the leaves. The pattern lives on a plane square to the sun and turns about a point in the
// canopy, so it stretches along the ground at a low sun and slides as the sun moves.
float coins(vec3 world, float depth) {
  vec3 side = normalize(vec3(-uSunDir.z, 0.0, uSunDir.x)), up = cross(uSunDir, side);
  vec3 r = world - uAnchor - vec3(0.0, 7.0, 0.0);
  vec2 q = vec2(dot(r, side), dot(r, up));
  float n = 0.62 * noise2(q * 2.1) + 0.38 * noise2(q * 5.3 + 7.0);
  float line = mix(0.50, 0.665, smoothstep(0.0, 3.0, depth)), w = max(fwidth(n), 0.004);
  // Past the size of a pixel the coins average to an even tone.
  return mix(smoothstep(line - w, line + w, n), 0.2, smoothstep(0.15, 0.5, w));
}

/** Ink laid down by the scanned world: 0 in sun, 1 in shade. */
float shadeInk(vec3 world, float reach) {
  vec2 at = vec2(world.x, -world.z), off = min(at, uWorld - at);
  if (min(off.x, off.y) < 1.0) return 0.0; // nothing was scanned out there
  vec4 s = shadeHeights(at);
  float a = s.r - reach, w = max(fwidth(a), 0.002) * 0.75;
  float ink = smoothstep(-w, w, a);
  float b = mix(s.g, s.b, reach / ${HEART.toFixed(1)}), v = max(fwidth(b), 0.002) * 0.75;
  float leaf = smoothstep(-v, v, b);
  return max(ink, leaf * (1.0 - coins(world, b)));
}`;

const QUAD = /* glsl */ `in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const NEAR_SPAN = 96;

export function createShade(renderer, world, { near = 512, far = 850 } = {}) {
  const half = new Uint16Array(world.field.length);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(world.field[i]);
  const field = new THREE.DataTexture(half, world.w, world.h, THREE.RGBAFormat, THREE.HalfFloatType);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;

  const target = (size) => new THREE.WebGLRenderTarget(size, Math.round((size * (size === near ? 1 : world.h / world.w))), {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  const pairs = { near: [target(near), target(near)], far: [target(far), target(far)] };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: MARCH, depthTest: false, depthWrite: false,
    uniforms: {
      uField: { value: field }, uWorld: { value: new THREE.Vector2(world.w, world.h) }, uCorner: { value: new THREE.Vector2() },
      uExtent: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector3() }, uTop: { value: world.top },
    },
  });
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);

  const corner = new THREE.Vector2();
  const stamps = { near: [null, null], far: [null, null] };
  const uniforms = {
    uField: { value: field }, uNearA: { value: null }, uNearB: { value: null }, uFarA: { value: null }, uFarB: { value: null },
    uNearBox: { value: new THREE.Vector4(0, 0, NEAR_SPAN, NEAR_SPAN) }, uWorld: { value: material.uniforms.uWorld.value },
    uBlend: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uAnchor: { value: new THREE.Vector3() },
  };

  function render(which, slot, sun, key) {
    if (stamps[which][slot] === key) return false;
    const u = material.uniforms, isNear = which === "near";
    u.uCorner.value.copy(isNear ? corner : new THREE.Vector2(0, 0));
    if (isNear) u.uExtent.value.set(NEAR_SPAN, NEAR_SPAN); else u.uExtent.value.set(world.w, world.h);
    u.uSun.value.set(sun.x, sun.y, sun.rise);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(pairs[which][slot]);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
    stamps[which][slot] = key;
    return true;
  }

  return {
    uniforms, field,

    /** Centres the fine window, which follows the seat. */
    centre(x, y, z) {
      corner.set(Math.round(x) - NEAR_SPAN / 2, Math.round(y) - NEAR_SPAN / 2);
      uniforms.uNearBox.value.set(corner.x, corner.y, NEAR_SPAN, NEAR_SPAN);
      uniforms.uAnchor.value.set(x, z, -y);
      stamps.near = [null, null];
    },

    /**
     * Shows the shade between two moments of `day`. A pair is kept while the clock runs through it; its later moment
     * becomes the next pair's earlier one, so running forward costs one march per window per step.
     */
    show(day, from, to, blend) {
      let drawn = 0;
      for (const which of ["near", "far"]) {
        const keys = stamps[which], pair = pairs[which];
        if (keys[0] !== from && keys[1] === from) { pair.reverse(); keys.reverse(); }
        drawn += render(which, 0, day.at(from), from);
        drawn += render(which, 1, day.at(to), to);
      }
      [uniforms.uNearA.value, uniforms.uNearB.value] = pairs.near.map((t) => t.texture);
      [uniforms.uFarA.value, uniforms.uFarB.value] = pairs.far.map((t) => t.texture);
      uniforms.uBlend.value = blend;
      const sun = day.at(from + (to - from) * blend);
      uniforms.uSunDir.value.set(sun.x, sun.rise, -sun.y).normalize();
      return drawn;
    },

    /** The heights over one point as drawn, for checking the picture against the simulation. */
    async read(x, y) {
      const out = [];
      for (const target of pairs.near) {
        const px = new Uint16Array(4), s = target.width / NEAR_SPAN;
        renderer.readRenderTargetPixels(target, Math.floor((x - corner.x) * s), Math.floor((y - corner.y) * s), 1, 1, px);
        out.push([...px].map(THREE.DataUtils.fromHalfFloat));
      }
      return out;
    },
  };
}
