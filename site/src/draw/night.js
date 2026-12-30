import * as THREE from "three";
import { kerbside } from "../sim/kerbside.js";
import { frontsOf, isLit } from "../sim/hours.js";

// The street after dark. By day it is paper with shade printed on it; at night the paper is dark and the light is printed.
// The colours that everything shares are turned down, and where a lamp reaches comes from a map of light seen from above,
// which plate() in draw/skylight.js looks at once for each pixel. However many lamps there are, it costs the same look.

const c = (hex) => new THREE.Color(hex), { lerp, smoothstep } = THREE.MathUtils;
const DARK = { light: c("#66749c"), ink: c("#454f78"), zenith: c("#232e4f"), horizon: c("#56546a"), cloud: c("#4a5069"), shade: c("#333c58"), haze: c("#38425f"), fog: c("#4d5268") };
const TOWN = { ...DARK, light: c("#75809f"), ink: c("#525a80"), zenith: c("#303a61"), horizon: c("#7d6f78"), cloud: c("#6d6579"), shade: c("#494a68"), haze: c("#474e6b"), fog: c("#5d5d70") }; // where a town lights its own sky
export const SODIUM = "#ffc873", WINDOW = "#ffdf9c", BEAM = "#fff0cf", TAIL = "#ff4a36", COLD = "#dbe6ee";
const FINE = 512, SPAN = 104; // texels and metres across the map that follows the eye
const DEEP = 6.2; // metres a shop front's light reaches over the pavement

export const NIGHT_GLSL = /* glsl */ `
uniform float uNight, uLamps, uTown; // how far the day has gone out, how far the lamps have come on, and how much of a town there is under the sky
uniform sampler2D uPools, uPoolsNear; // light on the ground: its colour, and how near its middle a place is
uniform vec4 uPoolBox, uPoolNearBox; // corner, extent
vec3 faces = vec3(0.0); // which way what is being printed faces, or nothing for the ground
float above = 0.0; // and how high over the ground it is
vec4 poolAt(vec2 at) {
  vec2 n = (at - uPoolNearBox.xy) / uPoolNearBox.zw, rim = min(n, 1.0 - n);
  return min(rim.x, rim.y) > 0.01 ? textureLod(uPoolsNear, n, 0.0) : textureLod(uPools, (at - uPoolBox.xy) / uPoolBox.zw, 0.0);
}
/** The same paper after dark: \`c\` is how the last of the day leaves it, and lamplight is laid on in flat steps with cut edges. */
vec3 afterDark(vec3 paper, vec3 c, vec3 world) {
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.86, 0.98, 1.3), 0.42 * uNight);
  c = mix(c, c * mix(1.3, 1.72, uTown) + mix(vec3(0.007, 0.0095, 0.019), vec3(0.021, 0.026, 0.046), uTown), uNight); // dark paper is never black
  if (uLamps <= 0.0) return c;
  vec2 at = vec2(world.x, -world.z) + vec2(faces.x, -faces.z) * 0.5;
  vec4 p = poolAt(at);
  float level = p.a - max(0.0, above - 3.2) * 0.13, w = clamp(fwidth(level), 0.002, 0.1);
  if (level <= 0.02) return c;
  vec3 hue = p.rgb / p.a;
  float side = 1.0 - smoothstep(0.35, 0.75, faces.y);
  if (side > 0.0 && dot(faces, faces) > 0.0) {
    // What stands up is lit from the side the light comes from.
    vec2 to = vec2(poolAt(at + vec2(0.7, 0.0)).a - poolAt(at - vec2(0.7, 0.0)).a, poolAt(at + vec2(0.0, 0.7)).a - poolAt(at - vec2(0.0, 0.7)).a);
    level *= mix(1.0, smoothstep(-0.25, 0.1, dot(normalize(to + 1e-5), normalize(vec2(faces.x, -faces.z) + 1e-5))), side * smoothstep(0.01, 0.04, length(to)));
  }
  float s = 0.5 * smoothstep(0.22 - w, 0.22 + w, level) + 0.42 * smoothstep(0.56 - w, 0.56 + w, level);
  return mix(c, max(c, paper * hue), s * uLamps);
}`;

/** Every lamp that stands still: { x, y, out: [east, north], half, deep, spread, hue, round }, a round one measured from its middle and any other from the wall it is in. */
export function lampsOf(world) {
  const { posts, lamps } = kerbside(world), list = [];
  for (const [heads, reach, long, out] of [[posts, 12, 18, 1.2], [lamps, 11.5, 14, 0.85]]) for (const { x, y, yaw } of heads) {
    const e = Math.sin(yaw), n = Math.cos(yaw);
    list.push({ x: x + e * out, y: y + n * out, out: [e, n], half: long, deep: reach, hue: SODIUM, round: 1 });
  }
  for (const { x, y, out, wide, shop } of frontsOf(world)) list.push({ x, y, out, half: wide / 2, deep: DEEP, spread: 0.3, hue: shop.glow ?? WINDOW, shop });
  // Bus shelters, telephone boxes and the roof of the petrol station have a colder light.
  const { north, south } = world, cold = (x, y, half, deep = half, f = 0) => list.push({ x, y, out: [Math.sin((f * Math.PI) / 180), Math.cos((f * Math.PI) / 180)], half, deep, hue: COLD, round: 1 });
  for (const { x, y, f } of north?.shelters ?? []) cold(x, y, 3.6, 2.6, f);
  for (const { at: [x, y], dark } of south?.kiosks ?? []) if (!dark) cold(x, y, 1.9);
  if (north?.phone) cold(north.phone.box.x, north.phone.box.y, 1.9);
  if (north?.fuel) { const [x, y] = [0, 1].map((k) => north.fuel.columns.reduce((s, p) => s + p[k], 0) / north.fuel.columns.length); cold(x, y, 12, 13); }
  return list;
}

/** Paints pools of light, seen from above, into a texture. Where two of them meet the nearer one is what is seen. */
function painter(room) {
  const g = new THREE.InstancedBufferGeometry(), at = (size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * size), size); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const lies = at(4), size = at(4), hue = at(3), box = { value: new THREE.Vector4() };
  for (const [k, a] of Object.entries({ lies, size, hue })) g.setAttribute(k, a);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uBox: box }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */ `
      attribute vec4 lies, size; attribute vec3 hue; uniform vec4 uBox; varying vec2 vAt; varying vec4 vSize; varying vec3 vHue;
      void main() {
        float wide = size.x + size.y * size.z + 1.0;
        vAt = size.w > 0.5 ? position.xy * size.xy : vec2(position.x * wide, (position.y * 0.5 + 0.5) * size.y);
        vSize = size; vHue = hue;
        vec2 p = lies.xy + lies.zw * vAt.y + vec2(lies.w, -lies.z) * vAt.x;
        gl_Position = vec4((p - uBox.xy) / uBox.zw * 2.0 - 1.0, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying vec4 vSize; varying vec3 vHue;
      void main() {
        float level = vSize.w > 0.5 ? 1.0 - length(vAt / vSize.xy) : min(1.0 - vAt.y / vSize.y, 0.22 + (vSize.x + vAt.y * vSize.z - abs(vAt.x)) * 0.5);
        if (level <= 0.0) discard;
        gl_FragColor = vec4(vHue * level, level);
      }`,
  }));
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh), camera = new THREE.Camera(), tone = new THREE.Color();
  let n = 0;
  return {
    set count(k) { n = k; },
    get count() { return n; },
    add({ x, y, out: [e, north], half, deep, spread = 0, hue: colour, round = 0 }) {
      if (n >= room) return;
      lies.setXYZW(n, x, y, e, north); size.setXYZW(n, half, deep, spread, round); tone.set(colour); hue.setXYZ(n, tone.r, tone.g, tone.b);
      n++;
    },
    paint(renderer, target, to) {
      g.instanceCount = n;
      lies.needsUpdate = size.needsUpdate = hue.needsUpdate = true;
      box.value.copy(to);
      const was = renderer.getRenderTarget(), auto = renderer.autoClear, tint = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.setRenderTarget(was); renderer.setClearColor(tint, alpha); renderer.autoClear = auto;
    },
    dispose() { g.dispose(); mesh.material.dispose(); },
  };
}

export const nightUniforms = () => ({ uNight: { value: 0 }, uLamps: { value: 0 }, uTown: { value: 0 }, uPools: { value: null }, uPoolsNear: { value: null }, uPoolBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uPoolNearBox: { value: new THREE.Vector4(0, 0, 1, 1) } });

/** Keeps the map of light, and turns the day down. `town` is null where there are no lamps. */
export function createNight(renderer, world, plate, palette, town) {
  const NIGHT = town ? TOWN : DARK, ink = palette.ink.clone(), fixed = town ? lampsOf(world) : [], brush = town ? painter(2048) : null;
  const sheet = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  let far = null, near = null, lit = -1, minute = 0;
  plate.uTown.value = town ? 1 : 0;
  if (town) {
    const xs = fixed.map((l) => l.x), ys = fixed.map((l) => l.y), x0 = Math.min(...xs) - 16, y0 = Math.min(...ys) - 16, w = Math.max(...xs) + 16 - x0, h = Math.max(...ys) + 16 - y0;
    plate.uPoolBox.value.set(x0, y0, w, h);
    far = { target: sheet(Math.round(w), Math.round(h)), stale: true };
    near = sheet(FINE, FINE);
  }
  return {
    fixed,
    /** Paints the fixed map afresh before the next picture. */
    again() { if (far) far.stale = true; },
    /** Turns the shared colours down for the sun at `altitude` at the minute `t`, once the light of the day has been worked out. */
    light(altitude, t) {
      minute = t;
      const night = 1 - smoothstep(altitude, -0.11, 0.02), gone = 1 - smoothstep(altitude, -0.17, -0.02);
      plate.uNight.value = night;
      plate.uLamps.value = town ? 1 - smoothstep(altitude, -0.025, 0.012) : 0;
      plate.uInk.value.copy(ink);
      if (!night) return;
      const to = (k, colour, by = night) => plate[k].value.lerp(colour, by);
      to("uGrey", NIGHT.light); to("uSunTint", NIGHT.light); to("uGreyInk", NIGHT.ink); to("uInk", NIGHT.ink);
      to("uZenith", NIGHT.zenith); to("uHorizon", NIGHT.horizon); to("uCloud", NIGHT.cloud); to("uCloudShade", NIGHT.shade); to("uHaze", NIGHT.haze); to("uFog", NIGHT.fog);
      plate.uLow.value = lerp(plate.uLow.value, 0, gone);
      plate.uStrong.value *= 1 - night;
    },
    /** Paints the light round the eye, with whatever is driving about in it. */
    draw(at) {
      if (!town || plate.uLamps.value <= 0) return;
      const still = fixed.reduce((n, one) => n + (one.shop && isLit(one.shop, minute) ? 1 : 0), 0);
      if (still !== lit) { lit = still; far.stale = true; }
      if (far.stale) { brush.count = 0; for (const one of fixed) if (!one.shop || isLit(one.shop, minute)) brush.add(one); brush.paint(renderer, far.target, plate.uPoolBox.value); far.stale = false; far.count = brush.count; }
      const step = SPAN / FINE, x = Math.round((at.x - SPAN / 2) / step) * step, y = Math.round((-at.z - SPAN / 2) / step) * step;
      plate.uPoolNearBox.value.set(x, y, SPAN, SPAN);
      brush.count = far.count;
      for (const { x, y } of town.flags) brush.add({ x, y, out: [0, 1], half: 5, deep: 5, hue: COLD, round: 1 });
      for (const { x: vx, y: vy, yaw, bus } of town.driving(at.x, -at.z, SPAN)) {
        const e = Math.sin(yaw), n = Math.cos(yaw), nose = bus ? 5.4 : 2.1, tail = bus ? 5.4 : 2.1;
        brush.add({ x: vx + e * nose, y: vy + n * nose, out: [e, n], half: 0.9, deep: 17, spread: 0.2, hue: BEAM });
        brush.add({ x: vx - e * tail, y: vy - n * tail, out: [-e, -n], half: 0.8, deep: 3.4, spread: 0.12, hue: TAIL });
        if (bus) for (const s of [-1, 1]) brush.add({ x: vx + n * s * 1.25, y: vy - e * s * 1.25, out: [n * s, -e * s], half: 4.6, deep: 3.2, spread: 0.2, hue: WINDOW });
      }
      brush.paint(renderer, near, plate.uPoolNearBox.value);
      plate.uPools.value = far.target.texture;
      plate.uPoolsNear.value = near.texture;
    },
    dispose() { far?.target.dispose(); near?.dispose(); brush?.dispose(); },
  };
}
