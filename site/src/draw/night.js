import * as THREE from "three";
import { lightsOf, isLit } from "../sim/hours.js";
import { MOONLIT } from "../sim/moon.js";
import { createLamplit, LAMPLIT_GLSL } from "./lamplit.js";

// The street after dark. By day it is paper with shade printed on it; at night the paper is dark and the light is printed.
// The colours that everything shares are turned down, and where a lamp reaches comes from a map of light seen from above,
// which plate() in draw/skylight.js looks at once for each pixel. However many lamps there are, it costs the same look.
// Once the sun is well down the moon stands in its place, and what drew the shade by day draws it by moonlight.

// These are measured as light and come out darker than they are written, unlike the colours of draw/plate.js.
const c = (hex) => new THREE.Color(hex), MOON = c("#9aabd8"), GLINT = c("#aeb5a2"), { lerp, smoothstep } = THREE.MathUtils;
const DARK = { light: c("#66749c"), ink: c("#454f78"), zenith: c("#232e4f"), horizon: c("#56546a"), cloud: c("#4a5069"), shade: c("#333c58"), haze: c("#38425f"), fog: c("#4d5268") };
const TOWN = { ...DARK, light: c("#606d94"), ink: c("#3f4a72"), zenith: c("#19233f"), horizon: c("#4c5878"), cloud: c("#2d3757"), shade: c("#222b47"), haze: c("#38425f"), fog: c("#4b5570") }; // where a town lights its own sky
const LID = { zenith: c("#3a3b55"), horizon: c("#6a5f69"), cloud: c("#544f63"), shade: c("#3a3a54") }; // and where cloud hands that light back
const DEEP = { light: c("#4c5a84"), ink: c("#323d63"), horizon: c("#2f3b58"), haze: c("#28324c") }; // with most of the town in bed
// The hours in between: the blue once the sun is down, the grey rose before it is up, and the last and the first of the sun itself.
const BLUE = { light: c("#9babd2"), ink: c("#54689c"), zenith: c("#456199"), horizon: c("#a9b8d6"), cloud: c("#8395bd"), shade: c("#6076a8"), haze: c("#8198c2"), fog: c("#96a8cc") };
const FIRST = { light: c("#b1b3cf"), ink: c("#646f9c"), zenith: c("#6d86b8"), horizon: c("#e6bcbd"), cloud: c("#c3aec2"), shade: c("#8c90b4"), haze: c("#a9a9c6"), fog: c("#c0b8cc") };
const LAST = { sun: c("#ffcf9c"), ink: c("#b9c3e6"), haze: c("#f8d8bc"), early: c("#ffdcc0") };
export const SODIUM = "#ffc873", WINDOW = "#ffdf9c", BEAM = "#fff0cf", TAIL = "#ff4a36", COLD = "#dbe6ee";
const FINE = 512, SPAN = 104; // texels and metres across the map that follows the eye

export const NIGHT_GLSL = /* glsl */ `
uniform float uMoon; // how clearly the moon is seen where uSunDir points
uniform vec3 uAway; // towards the sun that lights it
uniform float uBlind; // how far there is neither moon nor lamp to see by
uniform float uNight, uLamps, uTown; // how far the day has gone out, how far the lamps have come on, and how much of a town there is under the sky
uniform sampler2D uPools, uPoolsNear; // light on the ground: its colour, and how near its middle a place is
uniform vec4 uPoolBox, uPoolNearBox; // corner, extent
${LAMPLIT_GLSL}vec3 faces = vec3(0.0); // which way what is being printed faces, or nothing for the ground
float above = 0.0; // and how high over the ground it is
float body = 0.0; // 1 for somebody, whom a lamp overhead lights all round
vec4 poolAt(vec2 at) {
  vec2 n = (at - uPoolNearBox.xy) / uPoolNearBox.zw, rim = min(n, 1.0 - n);
  // Only the near one has the lights of what drives about, so it gives way to the other over some metres.
  float k = smoothstep(0.01, 0.12, min(rim.x, rim.y));
  vec4 p = k > 0.0 ? textureLod(uPoolsNear, n, 0.0) : vec4(0.0);
  return k < 1.0 ? mix(textureLod(uPools, (at - uPoolBox.xy) / uPoolBox.zw, 0.0), p, k) : p;
}
/** How far the ground at a place is lit by the finer map, where close by things throw shadows. */
float closeTo(vec2 at) { return uPoolCloseAt.w > 0.0 ? uPoolCloseAt.w * (1.0 - smoothstep(uPoolCloseAt.z - 3.5, uPoolCloseAt.z, distance(at, uPoolCloseAt.xy))) : 0.0; }
float steps(float level, float w) { return 0.5 * smoothstep(0.22 - w, 0.22 + w, level) + 0.42 * smoothstep(0.56 - w, 0.56 + w, level); }
/** The same paper after dark: \`c\`is how the last of the day leaves it, and lamplight is laid on in flat steps with cut edges. */
vec3 afterDark(vec3 paper, vec3 c, vec3 world) {
  c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.82, 0.98, 1.34), 0.6 * uNight);
  // Dark paper is never black, and where there is no lamp whoever sits there has got used to it and makes out what is close by.
  float close = 1.0 - smoothstep(3.0, 18.0, distance(cameraPosition, world));
  c = mix(c, c * mix(1.5 + (0.55 + 0.5 * uBlind) * close, 1.34, uTown) + mix(vec3(0.011, 0.0145, 0.027) * (1.0 + (0.6 + 1.1 * uBlind) * close), vec3(0.012, 0.016, 0.031), uTown), uNight);
  // Whatever stands within a step or two parts from the ground: a little of the sky on what looks up, and a cold cut edge where it turns away.
  float beside = dot(faces, faces) > 0.0 ? uNight * (1.0 - smoothstep(2.4, 7.0, distance(cameraPosition, world))) * smoothstep(0.02, 0.07, above) : 0.0;
  if (beside > 0.0) {
    float turned = 1.0 - abs(dot(faces, normalize(cameraPosition - world))), w = clamp(fwidth(turned), 0.01, 0.2);
    c += beside * ((paper * 0.07 + vec3(0.003, 0.006, 0.014)) * (0.4 + 0.6 * max(0.0, faces.y)) + vec3(0.032, 0.046, 0.072) * smoothstep(0.7 - w, 0.7 + w, turned));
  }
  if (uLamps <= 0.0) return c;
  vec2 at = vec2(world.x, -world.z) + vec2(faces.x, -faces.z) * 0.5;
  float k = dot(faces, faces) > 0.0 ? 0.0 : closeTo(at);
  vec4 q = k > 0.0 ? textureLod(uPoolsClose, (at - uPoolCloseBox.xy) / uPoolCloseBox.zw, 0.0) : vec4(0.0), p = k < 1.0 ? poolAt(at) : q;
  float level = p.a - max(0.0, above - 3.2) * 0.13, w = clamp(fwidth(level), 0.002, 0.1), v = clamp(fwidth(q.a), 0.002, 0.1);
  // Where one map gives way to the other it is their two pictures that are mixed: the light has only two steps, and all of a shadow would take one at once.
  vec3 nigh = k > 0.0 && k < 1.0 && q.a > 0.02 ? mix(c, max(c, paper * q.rgb / q.a), steps(q.a, v) * uLamps) : c;
  if (k >= 1.0) k = 0.0;
  if (level <= 0.02) return mix(c, nigh, k);
  vec3 hue = p.rgb / p.a;
  float side = 1.0 - smoothstep(0.35, 0.75, faces.y);
  if (side > 0.0 && dot(faces, faces) > 0.0) {
    // What stands up is lit from the side the light comes from. A front's light ends at its wall, so the look either way is long enough to pass it at any angle.
    vec2 to = vec2(poolAt(at + vec2(1.25, 0.0)).a - poolAt(at - vec2(1.25, 0.0)).a, poolAt(at + vec2(0.0, 1.25)).a - poolAt(at - vec2(0.0, 1.25)).a);
    level *= mix(1.0, smoothstep(-0.25, 0.1, dot(normalize(to + 1e-5), normalize(vec2(faces.x, -faces.z) + 1e-5))), side * smoothstep(0.01, 0.04, length(to)) * (1.0 - 0.85 * body));
  }
  return mix(mix(c, max(c, paper * hue), steps(level, w) * uLamps), nigh, k);
}`;

const HUES = { lamp: SODIUM, front: WINDOW, cold: COLD };
/** Every lamp that stands still, as sim/hours.js has it, with its `hue`. */
export const lampsOf = (world) => lightsOf(world).map((one) => ({ ...one, hue: one.shop?.glow ?? HUES[one.kind] }));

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
        float level = vSize.w > 0.5 ? vSize.w * (1.0 - length(vAt / vSize.xy)) : min(1.0 - vAt.y / vSize.y, 0.22 + (vSize.x + vAt.y * vSize.z - abs(vAt.x)) * 0.5);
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
    /** `round` is 0 for a beam, and for a circle how bright its middle is, from above 0.5 to 1. */
    add({ x, y, out: [e, north], half, deep, spread = 0, hue: colour, round = 0 }) {
      if (n >= room) return;
      lies.setXYZW(n, x, y, e, north); size.setXYZW(n, half, deep, spread, round); tone.set(colour); hue.setXYZ(n, tone.r, tone.g, tone.b);
      n++;
    },
    paint(renderer, target, to, fresh = true) {
      g.instanceCount = n;
      lies.needsUpdate = size.needsUpdate = hue.needsUpdate = true;
      box.value.copy(to);
      const was = renderer.getRenderTarget(), auto = renderer.autoClear, tint = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.autoClear = fresh;
      renderer.render(scene, camera);
      renderer.setRenderTarget(was); renderer.setClearColor(tint, alpha); renderer.autoClear = auto;
    },
    dispose() { g.dispose(); mesh.material.dispose(); },
  };
}

export const nightUniforms = () => ({ uNight: { value: 0 }, uBlind: { value: 0 }, uMoon: { value: 0 }, uAway: { value: new THREE.Vector3(0, -1, 0) }, uLamps: { value: 0 }, uTown: { value: 0 }, uPools: { value: null }, uPoolsNear: { value: null }, uPoolBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uPoolNearBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uPoolsClose: { value: null }, uPoolCloseBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uPoolCloseAt: { value: new THREE.Vector4() } });

/** Keeps the map of light, and turns the day down. `town` is null where there are no lamps. */
export function createNight(renderer, world, plate, palette, town) {
  const NIGHT = town ? TOWN : DARK, tone = new THREE.Color(), ink = palette.ink.clone(), glow = palette.glow.clone(), fixed = town ? lampsOf(world) : [], [brush, second] = town ? [painter(2048), painter(2048)] : []; // the first keeps the lamps that stand still from one picture to the next
  const sheet = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const passing = [];
  let far = null, near = null, close = null, shops = -1, burns = false, minute = 0;
  plate.uTown.value = town ? 1 : 0;
  if (town) {
    const xs = fixed.map((l) => l.x), ys = fixed.map((l) => l.y), x0 = Math.min(...xs) - 16, y0 = Math.min(...ys) - 16, w = Math.max(...xs) + 16 - x0, h = Math.max(...ys) + 16 - y0;
    plate.uPoolBox.value.set(x0, y0, w, h);
    far = { target: sheet(Math.round(w), Math.round(h)), stale: true };
    near = sheet(FINE, FINE);
  }
  const burning = () => fixed.filter((one) => !one.shop || isLit(one.shop, minute));
  return {
    fixed,
    /** Has the lamps throw shadows, of whatever `things` has the meshes of. */
    shadows(things) { if (town) close = createLamplit(renderer, plate, fixed, { world, ...things }); },
    /** Has what the lamps' shadows are drawn with made ready, without waiting for it. */
    ready() { close?.ready(); },
    /** Paints the fixed map afresh before the next picture. */
    again() { if (far) far.stale = true; close?.again(); },
    /** Turns the shared colours down for the `sun` when the clocks say `t`, once the light of the day has been worked out, and `moon` up if it is that which throws the shadows. */
    light(sun, t, moon = null) {
      const { altitude } = sun, strong = plate.uStrong.value;
      minute = t;
      const night = 1 - smoothstep(altitude, -0.11, 0.02), gone = 1 - smoothstep(altitude, -0.17, -0.02);
      plate.uNight.value = night;
      plate.uLamps.value = town ? 1 - smoothstep(altitude, -0.025, 0.012) : 0;
      plate.uInk.value.copy(ink);
      plate.uGlow.value.copy(glow);
      plate.uMoon.value = 0;
      plate.uBlind.value = town ? 0 : night;
      const to = (k, colour, by = night) => plate[k].value.lerp(colour, by), early = (t % 1440) < 720;
      // As it goes down, what the sun is on turns to embers and what it is off turns blue.
      const last = (1 - smoothstep(altitude, 0.012, 0.085)) * (1 - 0.6 * plate.uCover.value.x);
      if (last > 0) { to("uSunTint", early ? LAST.early : LAST.sun, (early ? 0.6 : 0.85) * last); to("uInk", LAST.ink, 0.65 * last); to("uGreyInk", LAST.ink, 0.35 * last); to("uHaze", LAST.haze, 0.45 * last * Math.min(1, strong)); }
      if (!night) return;
      const between = early ? FIRST : BLUE, dark = 1 - smoothstep(altitude, -0.19, -0.075), lid = town ? smoothstep(plate.uCover.value.x, 0.6, 1) : 0, late = town ? smoothstep(t % 1440, 0, 60) * (1 - smoothstep(t % 1440, 270, 345)) : 0;
      const hour = (key) => { tone.copy(NIGHT[key]); if (lid && LID[key]) tone.lerp(LID[key], lid); if (late && DEEP[key]) tone.lerp(DEEP[key], late); return tone.lerp(between[key], 1 - dark); };
      to("uGlow", GLINT);
      for (const [k, key] of [["uGrey", "light"], ["uSunTint", "light"], ["uGreyInk", "ink"], ["uInk", "ink"], ["uZenith", "zenith"], ["uHorizon", "horizon"], ["uCloud", "cloud"], ["uCloudShade", "shade"], ["uHaze", "haze"], ["uFog", "fog"]]) to(k, hour(key));
      plate.uLow.value = lerp(plate.uLow.value, 0, gone);
      plate.uStrong.value *= 1 - night;
      if (!moon) return;
      const shows = smoothstep(moon.altitude, 0, 0.06) * smoothstep(MOONLIT - altitude, 0, 0.05), power = shows * smoothstep(moon.altitude, 0.02, 0.3) * moon.full ** 0.7;
      plate.uMoon.value = shows;
      if (!town) plate.uBlind.value *= 1 - Math.min(1, strong * power * 2);
      plate.uAway.value.set(sun.x, sun.rise, -sun.y).normalize();
      plate.uStrong.value += strong * power;
      plate.uSunTint.value.lerp(MOON, power);
    },
    /** Paints the light round the eye, `dt` seconds after the last time, with whatever is driving about in it and whatever else `glows`. */
    draw(at, glows = [], up = Infinity, dt = 0) {
      const lit = !!town && plate.uLamps.value > 0;
      if (burns && !lit) close?.rest();
      burns = lit;
      if (!lit) return;
      const still = fixed.reduce((n, one) => n + (one.shop && isLit(one.shop, minute) ? 1 : 0), 0);
      if (still !== shops) { shops = still; this.again(); }
      if (far.stale) { brush.count = 0; for (const one of burning()) brush.add(one); brush.paint(renderer, far.target, plate.uPoolBox.value); far.stale = false; far.count = brush.count; }
      const step = SPAN / FINE, x = Math.round((at.x - SPAN / 2) / step) * step, y = Math.round((-at.z - SPAN / 2) / step) * step;
      plate.uPoolNearBox.value.set(x, y, SPAN, SPAN);
      passing.length = 0;
      for (const { x, y } of town.flags) passing.push({ x, y, out: [0, 1], half: 5, deep: 5, hue: COLD, round: 1 });
      for (const { x: vx, y: vy, yaw, bus, long } of town.driving(at.x, -at.z, SPAN)) {
        const e = Math.sin(yaw), n = Math.cos(yaw), nose = long ?? (bus ? 5.4 : 2.1), tail = nose;
        passing.push({ x: vx + e * nose, y: vy + n * nose, out: [e, n], half: 0.9, deep: 17, spread: 0.2, hue: BEAM });
        passing.push({ x: vx - e * tail, y: vy - n * tail, out: [-e, -n], half: 0.8, deep: 3.4, spread: 0.12, hue: TAIL });
        if (bus) for (const s of [-1, 1]) passing.push({ x: vx + n * s * 1.25, y: vy - e * s * 1.25, out: [n * s, -e * s], half: 4.6, deep: 3.2, spread: 0.2, hue: WINDOW });
      }
      passing.push(...town.glows(at.x, -at.z, SPAN / 2 + 5), ...glows);
      brush.count = far.count;
      for (const one of passing) brush.add(one);
      brush.paint(renderer, near, plate.uPoolNearBox.value);
      plate.uPools.value = far.target.texture;
      plate.uPoolsNear.value = near.texture;
      close?.draw(at.x, -at.z, up, second, burning, passing, dt);
    },
    dispose() { close?.dispose(); far?.target.dispose(); near?.dispose(); brush?.dispose(); second?.dispose(); },
  };
}
