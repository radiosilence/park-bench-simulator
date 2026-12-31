import * as THREE from "three";
import { FIRST, HEART, LEAF_LIMIT } from "../sim/shade.js";
import { LIGHT_GLSL } from "./skylight.js";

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
uniform vec4 uMetres, uDeepest;
in vec2 vUv;
out vec4 heights;

void main() {
  vec2 p = uCorner + vUv * uExtent;
  float ground = texture(uField, p / uWorld).r;
  float solid = -20.0, foot = -20.0, heart = -20.0, top = -20.0, leaves = 0.0, t = ${FIRST.toFixed(1)};
  if (uSun.z <= 0.0) { heights = (vec4(40.0) - uDeepest) / uMetres; return; }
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
  heights = (clamp(vec4(solid, foot, heart, top), -20.0, 40.0) - uDeepest) / uMetres;
}`;

const CELLS = 256;
/** Random numbers at whole coordinates, from the same sum as `hash21`, repeating after CELLS. */
function noiseTexture() {
  const fract = (x) => x - Math.floor(x), at = (x, y) => {
    let a = fract(x * 0.1031), b = fract(y * 0.1031), c = a;
    const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    return fract((a + d + b + d) * (c + d));
  };
  const data = new Uint8Array(CELLS * CELLS * 4), one = Float64Array.from({ length: CELLS * CELLS }, (_, i) => at(i % CELLS, Math.floor(i / CELLS)));
  for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) for (let k = 0; k < 4; k++) data[(y * CELLS + x) * 4 + k] = Math.round(255 * one[((y + (k >> 1)) % CELLS) * CELLS + ((x + (k & 1)) % CELLS)]);
  const texture = new THREE.DataTexture(data, CELLS, CELLS);
  texture.needsUpdate = true;
  return texture;
}

export const NOISE_GLSL = /* glsl */ `
uniform sampler2D uNoise; // the four corners of every cell, so that a patch of noise takes one look
float noise2(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  vec4 n = texelFetch(uNoise, ivec2(i) & ${CELLS - 1}, 0);
  n.xy = mix(n.xz, n.yw, f.x);
  return mix(n.x, n.y, f.y);
}`;

/** Reading the texture. `reach` is metres above the ground at `at` (grid east, north). */
export const SHADE_GLSL = /* glsl */ `
uniform sampler2D uNearA, uNearB, uFarA, uFarB;
uniform vec4 uNearBox; // corner, extent
uniform vec4 uMetres, uDeepest; // what a height of 1 in the texture is in metres, and what one of 0 is
uniform vec3 uNearSpot; // who it is fine for, and how far round them
uniform float uNearOn; // how far whatever is drawn closely round them is there at all: it comes as the view comes down to it
uniform float uLaidOn; // the same of the fine shade and the fine plan of the ground, which are seen from above too and are away only while they are laid elsewhere
uniform vec2 uWorld;
uniform vec4 uEver; // the crown of a tree that keeps its leaves, and how far it reaches
uniform float uBlend, uLeaf; // uLeaf: how much leaf the season has left on the trees
uniform vec3 uSunDir; // towards the sun: east, up, south
uniform vec3 uAnchor;
uniform vec2 uCoins; // how far the coins have been moved along with it
uniform float uClock;
${LIGHT_GLSL}

vec4 shadeHeights(vec2 at) {
  vec2 n = (at - uNearBox.xy) / uNearBox.zw, off = abs(at - uNearSpot.xy);
  float fine = min(1.0, (uNearSpot.z - max(off.x, off.y)) / 3.0) * uLaidOn;
  vec4 s = vec4(0.0);
  if (fine < 1.0) s = mix(texture(uFarA, at / uWorld), texture(uFarB, at / uWorld), uBlend);
  return (fine > 0.0 ? mix(s, mix(texture(uNearA, n), texture(uNearB, n), uBlend), min(fine, 1.0)) : s) * uMetres + uDeepest;
}

float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${NOISE_GLSL}

// Coins of light between the leaves. The pattern lives on a plane square to the sun and turns about a point in the
// canopy, so it stretches along the ground at a low sun and slides as the sun moves.
float coins(vec3 world, float depth, float inLeaf) {
  vec3 side = normalize(vec3(-uSunDir.z, 0.0, uSunDir.x)), up = cross(uSunDir, side);
  vec3 r = world - uAnchor - vec3(0.0, 7.0, 0.0);
  vec2 q = vec2(dot(r, side), dot(r, up)) + uCoins;
  float n = 0.62 * noise2(q * 2.1) + 0.38 * noise2(q * 5.3 + 7.0);
  float line = mix(0.50, 0.665, smoothstep(0.0, 3.0, depth)) - 0.13 * (1.0 - inLeaf), w = max(fwidth(n), 0.004);
  // Past the size of a pixel the coins average to an even tone.
  return mix(smoothstep(line - w, line + w, n), mix(0.5, 0.2, inLeaf), smoothstep(0.15, 0.5, w));
}

/** Ink laid down by the scanned world: 0 in sun, 1 in shade. Cloud softens its edges to both sides and moves none of them. */
float shadeInk(vec3 world, float reach) {
  float cloud = 1.0 - lightHere(world), loose = cloud * 0.55 * min(1.0, uSunDir.y);
  vec2 at = vec2(world.x, -world.z), off = min(at, uWorld - at);
  if (min(off.x, off.y) < 1.0) return 0.0; // nothing was scanned out there
  vec4 s = shadeHeights(at);
  float a = s.r - reach, w = max(fwidth(a), 0.002) * 0.75 + loose;
  float ink = smoothstep(-w, w, a);
  // Bytes tell no foot lower than 12 m and no heart lower than 4. Up a wall that would be leaves where there are none, and further down than they hang.
  if (uMetres.x > 1.0 && s.b < -3.95) s.b = s.g < -11.9 ? s.g : s.g + ${HEART.toFixed(1)};
  float b = mix(s.g, s.b, reach / ${HEART.toFixed(1)}), v = max(fwidth(b), 0.002) * 0.75 + loose;
  float leaf = smoothstep(-v, v, b);
  if (leaf <= 0.0 && fwidth(leaf) <= 0.0) return ink; // a neighbour's coins are measured against this one's
  // The one tree still in leaf in winter shades like a wall, a coin or two aside.
  vec3 ever = uEver.xyz - world; float on = dot(ever, uSunDir), kept = uLeaf < 0.5 && on > 0.0 && dot(ever, ever) - on * on < uEver.w * uEver.w ? 1.0 : 0.0, inLeaf = max(uLeaf, kept);
  return max(ink, leaf * (1.0 - mix(coins(world, b, inLeaf) * (1.0 - 0.8 * kept), 0.25, cloud * 0.85)) * mix(0.82, 1.0, inLeaf));
}`;

const QUAD = /* glsl */ `in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const NEAR_SPAN = 96;
const REACH = NEAR_SPAN / 2 - 1, STEP = 3, AHEAD = 5; // metres: how far the fine window serves, what it moves by, and how far off its middle somebody may be
const SLICES = 10; // frames over which the next moment is worked out

/** Whether this device can draw to half floats. Most can, but nothing says that they must. */
function drawsHalves(renderer) {
  const gl = renderer.getContext(), one = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }), before = renderer.getRenderTarget();
  renderer.setRenderTarget(one);
  const can = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  renderer.setRenderTarget(before);
  one.dispose();
  return can;
}

export function createShade(renderer, world, { near = 512, far = 850 } = {}) {
  const half = new Uint16Array(world.field.length);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(world.field[i]);
  const field = new THREE.DataTexture(half, world.w, world.h, THREE.RGBAFormat, THREE.HalfFloatType);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;

  const noise = noiseTexture(), halves = drawsHalves(renderer);
  // Bytes are told finer where the edges of leaf shade are, close to nothing, and up to the roofs for the rest.
  const steps = { value: halves ? new THREE.Vector4(1, 1, 1, 1) : new THREE.Vector4(42, 16, 8, 60) }, floor = { value: halves ? new THREE.Vector4() : new THREE.Vector4(-4, -12, -4, -20) };

  const target = (size) => new THREE.WebGLRenderTarget(size, Math.round((size * (size === near ? 1 : world.h / world.w))), {
    type: halves ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  // Three moments of each window: the two on show, and the next one, which is worked out a few rows at a time.
  const three = (size) => Array.from({ length: 3 }, () => ({ target: target(size), key: null, rows: 0 }));
  const slots = { near: three(near), far: three(far) }, corner = new THREE.Vector2();
  // Where a walker is going, the same is worked out for the next window, which takes over once it is whole.
  let coming = null, spare = null;
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: MARCH, depthTest: false, depthWrite: false,
    uniforms: {
      uField: { value: field }, uWorld: { value: new THREE.Vector2(world.w, world.h) }, uCorner: { value: new THREE.Vector2() },
      uExtent: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector3() }, uTop: { value: world.top }, uMetres: steps, uDeepest: floor,
    },
  });
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);

  const shown = { near: [], far: [] };
  const uniforms = {
    uField: { value: field }, uNoise: { value: noise }, uNearA: { value: null }, uNearB: { value: null }, uFarA: { value: null }, uFarB: { value: null }, uMetres: steps, uDeepest: floor,
    uNearBox: { value: new THREE.Vector4(0, 0, NEAR_SPAN, NEAR_SPAN) }, uWorld: { value: material.uniforms.uWorld.value },
    uBlend: { value: 0 }, uLeaf: { value: 1 }, uEver: { value: new THREE.Vector4(0, -99, 0, 0) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uAnchor: { value: new THREE.Vector3() },
    uNearSpot: { value: new THREE.Vector3(0, 0, REACH) }, uNearOn: { value: 1 }, uLaidOn: { value: 1 }, uCoins: { value: new THREE.Vector2() },
  };

  const side = new THREE.Vector3(), up = new THREE.Vector3(), moved = new THREE.Vector3();
  function nearestEver(x, y) {
    const near = (e) => Math.hypot(e.at[0] - x, e.at[1] - y), ever = (world.evergreens ?? []).reduce((a, b) => (a && near(a) < near(b) ? a : b), null);
    if (ever) uniforms.uEver.value.set(ever.at[0], ever.at[2], -ever.at[1], ever.r);
  }
  /** Works out `rows` more rows of a slot. */
  function march(which, slot, sun, rows, at = corner) {
    const u = material.uniforms, isNear = which === "near", { target: to } = slot, from = slot.rows;
    const count = Math.min(rows, to.height - from);
    if (count <= 0) return false;
    if (isNear) { u.uCorner.value.copy(at); u.uExtent.value.set(NEAR_SPAN, NEAR_SPAN); } else { u.uCorner.value.set(0, 0); u.uExtent.value.set(world.w, world.h); }
    u.uSun.value.set(sun.x, sun.y, sun.rise);
    const before = renderer.getRenderTarget();
    to.scissor.set(0, from, to.width, count);
    to.scissorTest = true;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
    slot.rows += count;
    return true;
  }
  /** The slot for a moment, taking over one that holds nothing in `keep` if there is none yet. */
  function slotFor(list, key, keep) {
    let slot = list.find((s) => s.key === key);
    if (!slot) { slot = list.find((s) => s.key === null || !keep.includes(s.key)) ?? list[2]; slot.key = key; slot.rows = 0; }
    return slot;
  }

  /** The coins turn about a point near by, and stay where they are when it moves. */
  function carry(x, y, z) {
    const { uAnchor: { value: anchor }, uCoins: { value: coins }, uSunDir: { value: sun } } = uniforms;
    side.set(-sun.z, 0, sun.x).normalize();
    up.crossVectors(sun, side);
    moved.set(x, z, -y).sub(anchor);
    coins.x += moved.dot(side); coins.y += moved.dot(up);
    anchor.set(x, z, -y);
  }

  return {
    uniforms, field,

    /** Centres the fine window, which follows the seat. */
    centre(x, y, z) {
      corner.set(Math.round(x) - NEAR_SPAN / 2, Math.round(y) - NEAR_SPAN / 2);
      uniforms.uNearBox.value.set(corner.x, corner.y, NEAR_SPAN, NEAR_SPAN);
      uniforms.uAnchor.value.set(x, z, -y);
      uniforms.uCoins.value.set(0, 0);
      uniforms.uNearSpot.value.set(x, y, REACH);
      coming = null;
      nearestEver(x, y);
      for (const slot of slots.near) slot.key = null;
    },
    /** Has the fine window worked out for another place, a slice in each call of `show`, and moves it there in one go once it is whole. Nothing of it shows meanwhile. */
    bring(x, y, z) {
      coming ??= spare ?? { slots: three(near), corner: new THREE.Vector2() };
      spare = null;
      coming.corner.set(Math.round(x) - NEAR_SPAN / 2, Math.round(y) - NEAR_SPAN / 2);
      for (const slot of coming.slots) slot.key = null;
      carry(x, y, z);
      uniforms.uNearSpot.value.set(x, y, REACH);
      nearestEver(x, y);
    },
    get coming() { return !!coming; },
    /** Takes the fine window along with somebody on foot. The next one is worked out ahead of them, a slice in each call of `show`. */
    follow(x, y, z) {
      const { uNearSpot: { value: spot } } = uniforms;
      carry(x, y, z);
      const off = [x - corner.x, y - corner.y].map((v) => v - NEAR_SPAN / 2), far1 = Math.max(...off.map(Math.abs));
      spot.set(x, y, Math.max(0, Math.min(REACH - far1, spot.z + 0.05)));
      if (far1 > AHEAD && !coming) {
        coming = spare ?? { slots: three(near), corner: new THREE.Vector2() };
        spare = null;
        // Past the middle, so that somebody who keeps on has further to go before the one after.
        coming.corner.set(...off.map((v, i) => corner.getComponent(i) + STEP * Math.round((v * 1.7) / STEP)));
        for (const slot of coming.slots) slot.key = null;
      }
      nearestEver(x, y);
    },

    /**
     * Shows the shade between two moments of `day`. Given the moment that will be wanted `next`, it works out a slice of
     * it each frame, so that no single frame pays for a whole new minute.
     */
    show(day, from, to, blend, next = null) {
      const keep = [from, to, next];
      let drawn = 0;
      if (coming) {
        const { slots: list, corner: at } = coming, pair = [from, to].map((t) => [slotFor(list, t, keep), t]), some = Math.ceil(pair[0][0].target.height / SLICES);
        for (const [slot, t] of pair) march("near", slot, day.at(t), some, at);
        if (pair.every(([{ rows, target: { height } }]) => rows >= height)) {
          spare = { slots: slots.near, corner: corner.clone() };
          slots.near = list;
          corner.copy(at);
          uniforms.uNearBox.value.set(at.x, at.y, NEAR_SPAN, NEAR_SPAN);
          coming = null;
        }
      }
      for (const which of ["near", "far"]) {
        const list = slots[which], a = slotFor(list, from, keep), b = slotFor(list, to, keep), all = a.target.height;
        drawn += march(which, a, day.at(from), all);
        drawn += march(which, b, day.at(to), all);
        if (next !== null) march(which, slotFor(list, next, keep), day.at(next), Math.ceil(all / SLICES));
        shown[which] = [a.target, b.target];
      }
      [uniforms.uNearA.value, uniforms.uNearB.value] = shown.near.map((t) => t.texture);
      [uniforms.uFarA.value, uniforms.uFarB.value] = shown.far.map((t) => t.texture);
      uniforms.uBlend.value = blend;
      const sun = day.at(from + (to - from) * blend);
      uniforms.uSunDir.value.set(sun.x, sun.rise, -sun.y).normalize();
      return drawn;
    },

    /** The heights over one point as drawn, for checking the picture against the simulation. */
    async read(x, y) {
      const out = [];
      for (const target of shown.near) {
        const px = halves ? new Uint16Array(4) : new Uint8Array(4), s = target.width / NEAR_SPAN;
        renderer.readRenderTargetPixels(target, Math.floor((x - corner.x) * s), Math.floor((y - corner.y) * s), 1, 1, px);
        out.push([...px].map((v, i) => (halves ? THREE.DataUtils.fromHalfFloat(v) : (v / 255) * steps.value.getComponent(i) + floor.value.getComponent(i))));
      }
      return out;
    },

    dispose() { for (const list of [slots.near, slots.far, coming?.slots ?? [], spare?.slots ?? []]) for (const s of list) s.target.dispose(); field.dispose(); noise.dispose(); material.dispose(); quad.geometry.dispose(); },
  };
}
