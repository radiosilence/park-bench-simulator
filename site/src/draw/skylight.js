import * as THREE from "three";
import { CEILING, SPAN } from "../sim/weather.js";
import { NIGHT_GLSL } from "./night.js";

// The light of a sky, as the plates print it. draw/shade.js and draw/plate.js take in the two pieces of shader below, so
// that everything on the sheet is under the same clouds; draw/weather.js has what falls, blows and lies about.

THREE.ColorManagement.enabled = false; // before the first colour is made
const c = (hex) => new THREE.Color(hex), { lerp, clamp } = THREE.MathUtils;
/** From 0 at `a` to 1 at `b`, whichever is the greater. */
const smoothstep = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/** Sun and cloud over a point, and the wind there. It goes in ahead of the shade, which clouds soften and fade. */
export const LIGHT_GLSL = /* glsl */ `
uniform sampler2D uClouds; // how soon each patch of sky clouds over, as a rank from 0 to 1
uniform vec2 uGone; // metres the clouds have gone: east, south
uniform vec4 uCover; // share of the sky under cloud: low, middle, high; and how clearly the low ones are told apart
uniform float uStrong; // the sun between the clouds
uniform vec4 uBlow; // the wind: where to (east, south), how hard it leans on a tree, and how much harder in a gust
uniform float uTime; // seconds
uniform float uChalk; // how far somebody is looking back or ahead
float sunned = -1.0; // the sun on this spot, worked out once
vec3 stands = vec3(0.0);

vec2 aloft(vec3 dir) { float up = max(dir.y, 0.0); return dir.xz / (up + 0.05 / (1.0 + 20.0 * up)); }
/** How much of the sun gets through the clouds to a point. sim/weather.js has the same sum. */
float lightHere(vec3 world) {
  if (sunned >= 0.0) return sunned;
  stands = world;
  float line = mix(-0.09, 1.09, uCover.x), n = texture(uClouds, (world.xz + aloft(uSunDir) * ${CEILING.toFixed(1)} - uGone) / ${SPAN.toFixed(1)}).r;
  float under = 1.0 - smoothstep(line - 0.09, line + 0.09, n);
  // Looking for the shade of another hour, the clouds thin, since it is the shade that was asked for.
  sunned = mix(uStrong * (1.0 - 0.92 * mix(uCover.x, under, uCover.w)), 1.0, uChalk * 0.7);
  return sunned;
}
/** A gust goes over the ground as a wave, from 0 to 1. draw/weather.js has the same sum. */
float gustAt(vec2 at) {
  float s = uTime - dot(at, uBlow.xy) / 13.0, g = 0.5 + 0.3 * sin(s * 0.62) + 0.2 * sin(s * 1.37 + 1.3 * sin(s * 0.23));
  return smoothstep(0.42, 0.95, g);
}
/** How far something \`tall\` metres up is pushed over, and trembles. */
vec3 bent(vec3 world, float tall, float own) {
  float k = min(tall / 12.0, 1.4), g = gustAt(world.xz), lean = uBlow.z + uBlow.w * g;
  float shiver = sin(uClock * (5.0 + 4.0 * own) + own * 40.0) * 0.35 + sin(uClock * 2.3 + own * 17.0) * 0.4;
  vec2 over = uBlow.xy * lean * k * (0.55 + 0.45 * shiver) + vec2(-uBlow.y, uBlow.x) * lean * 0.22 * k * shiver;
  return vec3(over.x, -0.18 * length(over), over.y);
}
/** How far a place on a flag is carried, \`fly\` being metres out from its pole, metres up it, and whose it is: the pole gives, and the cloth beats from there outwards. */
vec3 flown(vec3 world, vec3 fly) {
  float lean = min(1.6, uBlow.z + uBlow.w * gustAt(world.xz)), beat = sin(uClock * (5.0 + 3.0 * fly.z) * (0.6 + 0.6 * lean) - fly.x * 8.0 - fly.y * 1.3 + fly.z * 40.0);
  vec2 over = uBlow.xy * lean * (0.022 * fly.y * fly.y + 0.22 * fly.x) + vec2(-uBlow.y, uBlow.x) * lean * fly.x * 0.3 * beat;
  return vec3(over.x, -0.2 * length(over), over.y);
}`;

/** The sky itself, the air between here and there, and what the weather leaves on things. It goes in after the shade. */
const LAYER = "1.15"; // metres up within which most of the mist lies that is on the ground
export const AIR_GLSL = /* glsl */ `
uniform vec3 uGrey, uGreyInk, uCloudShade, uEmber, uFog;
uniform float uMist, uLies, uEyeUp, uLow, uGloom, uFlash; // uLies: how much mist lies along the ground; uEyeUp: how high over it the eye is; uLow: how far the sun has sunk
uniform vec4 uGround; // how wet it is, how full the puddles are, how much of the ground is under snow, and how deep

const vec3 SNOW = vec3(0.985, 0.985, 0.99);

/** Laid on in washes: the steps show, and their edges are soft. */
float washed(float m) { float s = m * 7.0; return mix(m, (floor(s) + smoothstep(0.3, 0.7, fract(s))) / 7.0, 0.5); }
/** Mist lies along the ground, thicker further off, in banks that drift. */
float mistTo(vec3 world) {
  if (uMist < 0.004) return 0.0;
  float d = distance(world, cameraPosition), up = max(0.0, world.y - texture(uField, vec2(world.x, -world.z) / uWorld).r);
  float bank = noise2(world.xz * 0.021 + uBlow.xy * uTime * 0.02) * 0.62 + noise2(world.xz * 0.06 - uTime * 0.009) * 0.38;
  float thick = uMist * (0.35 + 1.1 * bank) * mix(exp(-up / 5.0), 1.0, 0.35 + 0.4 * uMist) * uAir;
  float m = 1.0 - exp(-max(0.0, d - 5.0) * 0.026 * thick);
  return min(0.965, washed(m));
}

${NIGHT_GLSL}

/** The mist that lies along the ground, which somebody sitting looks out over the top of. */
float layerTo(vec3 world, float d, float up) {
  float a = uEyeUp / ${LAYER}, b = up / ${LAYER}, mean = abs(a - b) < 0.01 ? exp(-a) : (exp(-min(a, b)) - exp(-max(a, b))) / abs(a - b);
  float bank = noise2(world.xz * 0.043 + uBlow.xy * uTime * 0.03 + 5.0) * 0.6 + noise2(world.xz * vec2(0.11, 0.17) - uTime * 0.012) * 0.4;
  return uLies * uAir * mix(0.3, 1.25, smoothstep(0.3, 0.6, bank)) * mean * max(0.0, d - 7.0) * 0.16;
}
/** What stands in the air between the eye and a place: its colour, and how much it hides. The sun comes through it in shafts where nothing keeps it off, and a lamp lights what is round it. */
vec4 airTo(vec3 world) {
  if (uMist < 0.004 && uLies < 0.004) return vec4(uFog, 0.0);
  float d = distance(world, cameraPosition), up = max(0.0, world.y - texture(uField, vec2(world.x, -world.z) / uWorld).r);
  float m = 1.0 - (1.0 - mistTo(world)) * (1.0 - washed(1.0 - exp(-(uLies > 0.004 ? layerTo(world, d, up) : 0.0))));
  if (m < 0.01) return vec4(uFog, 0.0);
  vec3 air = uFog, way = (world - cameraPosition) / d;
  float beam = 0.0, sun = uStrong * (1.0 - uGloom), reach = min(d, 90.0);
  vec4 lamp = vec4(0.0);
  bool shafts = sun > 0.05 && uSunDir.y > 0.0, lamps = uLamps > 0.0;
  if (shafts || lamps) for (int i = 0; i < 5; i++) {
    float k = (float(i) + 0.6) / 5.0;
    vec3 p = cameraPosition + way * reach * k * k;
    vec2 at = vec2(p.x, -p.z);
    float h = p.y - texture(uField, at / uWorld).r;
    if (shafts) { vec4 s = texture(uFarA, at / uWorld); beam += smoothstep(-0.35, 0.35, h - s.r) * (1.0 - 0.7 * mix(0.35, 1.0, uLeaf) * smoothstep(-0.4, 0.4, min(s.g + h, s.a - h))) / 5.0; }
    if (lamps && h < 7.0) { vec4 q = textureLod(uPools, (at - uPoolBox.xy) / uPoolBox.zw, 0.0); lamp += q * smoothstep(7.0, 3.0, h) / 5.0; }
  }
  if (shafts) {
    float ahead = 0.5 + 0.5 * dot(way, uSunDir);
    air = mix(uFog * mix(vec3(0.80, 0.86, 0.94), vec3(1.0), 1.0 - sun), mix(uFog * 1.03, mix(uGlow, uEmber, 0.6 * uLow), (0.18 + 0.62 * pow(ahead, 6.0)) * sun), washed(beam));
    m *= mix(1.0, 0.86 + 0.18 * beam, sun);
  }
  if (lamps) air = mix(air, max(air, lamp.rgb), 0.75 * uLamps);
  return vec4(air, min(m, 0.965));
}

/** One flat piece of paper printed with the light on it, \`ink\` where the sun is kept off. */
vec3 plate(vec3 paper, float ink, float haze) {
  float lit = sunned < 0.0 ? uStrong : sunned;
  // Under cloud there is no yellow light to share, so colours keep to themselves; under a storm they go out.
  paper = max(vec3(0.0), mix(paper, vec3(dot(paper, vec3(0.3, 0.55, 0.15))), (0.24 * uGloom - 0.08) * (1.0 - lit)));
  vec3 c = paper * mix(mix(uGrey, uSunTint, lit), mix(uGreyInk, uInk, lit), ink * mix(0.26, 1.0, lit)) * (1.0 + uFlash * 0.5);
  if (uNight > 0.0) c = afterDark(paper, c, stands);
  c = mix(c, mix(uHaze, uHaze * mix(vec3(1.0), uInk, 0.42), ink * lit), haze);
  vec4 air = airTo(stands);
  return mix(c, air.rgb, air.a);
}

/** What rain and snow do to the top of a thing. \`settles\` is 0 for whatever shakes it off. */
vec3 weathered(vec3 paper, vec3 n, vec3 world, float settles, float wet) {
  if (wet > 0.0) {
    float soaked = wet * smoothstep(-0.2, 0.7, n.y);
    paper *= 1.0 - 0.26 * soaked;
    // The sky lies along wet slates and slats in strokes.
    vec3 v = normalize(world - cameraPosition);
    float shine = pow(1.0 - abs(dot(v, n)), 2.5) * soaked, stroke = noise2(vec2(dot(world.xz, vec2(0.8, 0.6)) * 3.0, dot(world.xz, vec2(-0.6, 0.8)) * 11.0));
    paper = mix(paper, uHorizon * 0.92, shine * smoothstep(0.42, 0.5, stroke) * 0.7);
  }
  if (uGround.z > 0.0 && settles > 0.0) {
    float ragged = noise2(world.xz * 5.0 + world.y * 3.0) * 0.6 + noise2(world.xz * 21.0 + world.y * 9.0) * 0.4, line = mix(1.32, 0.42, uGround.z), w = 0.05;
    paper = mix(paper, SNOW, smoothstep(line - w, line + w, n.y + (ragged - 0.5) * 0.55));
  }
  return paper;
}
vec3 weathered(vec3 paper, vec3 n, vec3 world, float settles) { return weathered(paper, n, world, settles, uGround.x); }

vec3 skyColour(vec3 dir) {
  vec3 d = normalize(dir);
  float up = max(dir.y, 0.0), toward = dot(d, uSunDir), beside = dot(normalize(dir.xz + 1e-5), normalize(uSunDir.xz + 1e-5)) * 0.5 + 0.5;
  float near = smoothstep(0.88, 1.0, toward), open = uStrong * (1.0 - 0.75 * uGloom) * (1.0 - uNight);
  vec3 c = mix(uHorizon, uZenith, smoothstep(0.02, 0.62, up));
  c = mix(c, uEmber, uLow * (1.0 - smoothstep(0.0, 0.16 + 0.34 * beside, up)) * (0.2 + 0.8 * beside * beside));
  c = mix(c, mix(uGlow, vec3(1.0), 0.45), 0.55 * open * smoothstep(0.93, 0.999, toward));
  c = mix(c, mix(uGlow, vec3(1.0), 0.6), open * smoothstep(0.99955, 0.99965, toward));
  if (uMoon > 0.0 && toward > 0.999) {
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir)), head = cross(uSunDir, side);
    vec2 q = vec2(dot(d, side), dot(d, head)) / 0.024;
    float r = length(q), w = fwidth(r);
    vec3 n = q.x * side + q.y * head - sqrt(max(0.0, 1.0 - r * r)) * uSunDir;
    float lit = smoothstep(-0.04, 0.04, dot(n, uAway)), sea = smoothstep(0.5, 0.54, noise2(q * 2.1 + 5.3));
    c = mix(c, mix(c * 1.22 + 0.015, vec3(0.97, 0.95, 0.84) * (1.0 - 0.13 * sea), lit), uMoon * (1.0 - smoothstep(1.0 - w, 1.0, r)));
  }
  vec2 over = aloft(d), p = dir.xz / (up + 0.22);
  vec3 lit = mix(uCloud, mix(uEmber, uCloud, 0.35), uLow * (0.25 + 0.6 * beside)), dark = mix(uCloudShade, uCloudShade * mix(vec3(1.0), uEmber, 0.4), uLow);
  // The highest are strokes of a dry brush, combed one way. Under a lid of low cloud neither they nor the next can be seen.
  bool lid = uCover.x > 0.97;
  if (uCover.z > 0.02 && !lid) {
    vec2 q = vec2(dot(over, vec2(0.83, 0.56)) * 0.42, dot(over, vec2(-0.56, 0.83)) * 2.1) + uGone * 0.00006;
    float n = noise2(q + 1.6 * noise2(q * 0.6)) * 0.6 + noise2(q * vec2(2.2, 4.3) + 7.0) * 0.28 + noise2(q * vec2(5.0, 15.0)) * 0.12, w = max(fwidth(n), 0.004), line = mix(0.74, 0.3, uCover.z);
    float veil = smoothstep(line - w, line + w, n) * 0.5 + smoothstep(line + 0.1 - w, line + 0.1 + w, n) * 0.5;
    c = mix(c, lit, veil * smoothstep(0.02, 0.16, up) * (0.34 + 0.3 * uCover.z));
  }
  // Long flat clouds with one cut edge.
  if (!lid) {
    vec2 q = p + uGone * 0.00008;
    float n = noise2(q * vec2(1.1, 2.6) + 3.0) * 0.6 + noise2(q * vec2(2.7, 6.0) + 11.0) * 0.3 + noise2(q * 13.0) * 0.1, w = max(fwidth(n), 0.003), line = mix(0.6, 0.34, uCover.y);
    c = mix(c, mix(lit, dark, 0.55 * smoothstep(line + 0.08, line + 0.09 + w, n) * uCover.y), smoothstep(line - w, line + w, n) * smoothstep(0.03, 0.12, up) * 0.85);
  }
  // The low ones are the same that lie on the grass as shadows. Each is cut three times: its rim, its body, its base.
  if (uCover.x > 0.01) {
    vec2 at = (cameraPosition.xz + over * ${CEILING.toFixed(1)} - uGone) / ${SPAN.toFixed(1)};
    float curl = (noise2(at * 46.0) - 0.5) * 0.10 + (noise2(at * 118.0) - 0.5) * 0.045, line = mix(-0.1, 1.12, uCover.x), n = textureLod(uClouds, at, up < 0.12 ? 1.0 : 0.0).r + curl;
    float w = clamp(fwidth(n), 0.004, 0.05), body = 1.0 - smoothstep(line - w, line + w, n), deep = line - n;
    // Lit from the side the sun is on.
    float facing = textureLod(uClouds, at + normalize(uSunDir.xz + 1e-5) * 0.022, 0.0).r + curl - n, thick = deep - facing * 1.6;
    float base = smoothstep(0.10 - w, 0.10 + w, thick), core = smoothstep(0.30 - w, 0.30 + w, thick);
    vec3 cloud = mix(lit, mix(lit, dark, 0.55), base);
    cloud = mix(cloud, dark, core);
    // Where it is all cloud, wide strokes of one grey over another.
    vec2 b = at * vec2(7.0, 17.0);
    float wash = noise2(b + 1.4 * noise2(b * 0.5)) * 0.72 + noise2(b * vec2(3.1, 2.3)) * 0.2 + noise2(b * vec2(9.0, 5.0)) * 0.08, ww = max(fwidth(wash), 0.004);
    float full = smoothstep(0.8, 1.0, uCover.x);
    vec3 sheet = mix(mix(lit, dark, 0.35), mix(lit, dark, 0.7), smoothstep(0.3, 0.55, wash));
    sheet = mix(sheet, dark * mix(1.0, 0.86, uGloom), smoothstep(0.54 - ww, 0.68 + ww, wash));
    // In a storm the bellies of it hang down.
    sheet = mix(sheet, dark * 0.72, uGloom * smoothstep(0.66 - ww, 0.66 + ww + 0.04, wash));
    cloud = mix(cloud, sheet, full * smoothstep(0.1, 0.5, deep));
    // Thin edges in front of the sun take fire.
    cloud = mix(cloud, mix(uGlow, vec3(1.0), 0.55), near * uStrong * (1.0 - uNight) * (1.0 - smoothstep(0.02, 0.3, deep)) * 0.8);
    c = mix(c, cloud, body * smoothstep(0.015, 0.10, up) * 0.97);
    // A strip of light stays along the foot of a dark sky.
    c = mix(c, uHorizon, full * (1.0 - smoothstep(0.0, 0.15, up)) * 0.75);
  }
  c += uFlash * (0.25 + 0.75 * noise2(over * 0.8 + 5.0)) * vec3(0.55, 0.56, 0.5);
  return mix(c, uFog, min(0.96, uMist * 1.25) * (1.0 - smoothstep(0.02, 0.2 + 0.55 * uMist, up)));
}`;

// What the colours of a clear day are mixed towards.
const GREY = { zenith: c("#cbd3d6"), horizon: c("#e9ebe7"), cloud: c("#e3e7e7"), shade: c("#c3cbcf"), haze: c("#cdd3d0"), light: c("#f3f3ed"), ink: c("#8a949a") };
const STORM = { zenith: c("#47535f"), horizon: c("#c9c3a4"), cloud: c("#909ba1"), shade: c("#5a6773"), haze: c("#7f8e94"), light: c("#a2b0b7"), ink: c("#566774") };
const SNOWY = { horizon: c("#e9ebee"), light: c("#e6ebf0"), ink: c("#a0b2c6"), shade: c("#c6ced4"), cloud: c("#e3e7e8") };
const FAIR = { shade: c("#c3c4bf"), ember: c("#f59a5b"), pink: c("#ee8f82"), dusk: c("#6f7ba0"), fog: c("#e8e6da"), fogGrey: c("#cdd3d1") };

/** The share of a gust there is at a moment; the shader above has the same sum. */
export const gustNow = (seconds, along = 0) => { const s = seconds - along / 13, g = 0.5 + 0.3 * Math.sin(s * 0.62) + 0.2 * Math.sin(s * 1.37 + 1.3 * Math.sin(s * 0.23)); return smoothstep(g, 0.42, 0.95); };

/**
 * Keeps the uniforms of the sky, which every printed thing shares. `holder` is what skies.js gives: a sky that may be
 * replaced once by a better one when the record arrives.
 */
export function createSkylight(palette, holder, { calm = false, still = false } = {}) {
  let sky = null, before = null, now = null, turned = null, rush = 0, settled = false;
  const texture = new THREE.DataTexture(new Uint16Array(1), 1, 1, THREE.RedFormat, THREE.HalfFloatType);
  Object.assign(texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  const colour = (from) => ({ value: from.clone() }), uniforms = {
    uClouds: { value: texture }, uGone: { value: new THREE.Vector2() }, uCover: { value: new THREE.Vector4(0, 0, 0, 1) }, uStrong: { value: 1 }, uBlow: { value: new THREE.Vector4(1, 0, 0, 0) }, uTime: { value: 40 },
    uGrey: colour(GREY.light), uGreyInk: colour(GREY.ink), uCloudShade: colour(FAIR.shade), uEmber: colour(FAIR.ember), uFog: colour(FAIR.fog), uMist: { value: 0 }, uLies: { value: 0 }, uEyeUp: { value: 1.3 }, uFar: { value: 0 }, uLow: { value: 0 }, uGloom: { value: 0 }, uFlash: { value: 0 }, uGround: { value: new THREE.Vector4() },
    uZenith: colour(palette.zenith), uHorizon: colour(palette.horizon), uCloud: colour(palette.cloud), uHaze: colour(palette.haze),
  };
  const u = uniforms, put = (to, from, ...steps) => { to.value.copy(from); for (const [towards, k] of steps) to.value.lerp(towards, k); };

  /** Takes a sky's clouds, which are its own. */
  function take(next) {
    sky = next;
    const { size, ranks } = sky.field, half = new Uint16Array(ranks.length);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(ranks[i]);
    texture.dispose();
    texture.image = { data: half, width: size, height: size };
    texture.needsUpdate = true;
  }

  return {
    uniforms,
    get now() { return now; },
    get sky() { return sky; },
    /** The London minute that is on show. */
    get t() { return before?.t; },
    /** Minutes that pass in a second, as the picture has them just now. */
    get rush() { return rush; },
    /** The share of a gust that is blowing. */
    get gust() { return gustNow(u.uTime.value); },
    /** Lights everything for a London minute, with the sun at `altitude`. */
    show(t, altitude) {
      if (holder.sky !== sky) { turned = settled && sky && now ? { from: now, k: 0 } : null; take(holder.sky); }
      now = sky.at(t);
      // A record that comes late takes over by degrees.
      if (turned) { if (turned.k >= 1) turned = null; else for (const k of Object.keys(now)) if (!k.startsWith("gone")) now[k] = lerp(turned.from[k], now[k], turned.k); }
      before = { was: before?.t ?? t, t };
      // A plain grey sky lets plenty of light through; only the clouds that bring rain are dark.
      const { low, mid, high, cover, sun, mist, rain, snow, lying } = now, dark = clamp((now.dark - 0.3) / 0.6, 0, 1), sinks = smoothstep(altitude, 0.3, 0.02), closed = clamp(smoothstep(cover, 0.55, 1) * (1 - 0.6 * sun * (1 - cover)) + 0.35 * mid * (1 - sun), 0, 1), white = smoothstep(Math.max(snow * 6, lying * 0.5), 0.1, 2) * (1 - dark * 0.5) * closed;
      u.uCover.value.set(cover, clamp(mid + 0.05 * (1 - cover), 0, 1), high, u.uCover.value.w);
      u.uStrong.value = sun;
      u.uGone.value.set(now.goneEast, -now.goneNorth);
      u.uMist.value = clamp(mist + 0.1 * smoothstep(rain, 0.2, 6) + 0.1 * smoothstep(snow, 0.05, 1.5), 0, 1);
      u.uLies.value = clamp(now.lies ?? 0, 0, 1);
      u.uFar.value = clamp((now.haze ?? 0) + 0.5 * smoothstep(rain, 0.1, 4), 0, 1.3);
      u.uLow.value = sinks * (1 - closed * 0.8) * (0.35 + 0.65 * Math.max(sun, 0.4));
      u.uGloom.value = dark;
      u.uGround.value.set(smoothstep(now.wet, 0.03, 0.75), now.pools * (1 - smoothstep(lying, 0.3, 2)), smoothstep(lying, 0.05, 3.2), clamp(lying / 14, 0, 1));
      u.uBlow.value.set(now.east, -now.north, lean(now.wind), lean(now.gust) - lean(now.wind));
      put(u.uZenith, palette.zenith, [FAIR.dusk, sinks * 0.45], [GREY.zenith, closed], [STORM.zenith, dark]);
      put(u.uHorizon, palette.horizon, [FAIR.pink, sinks * 0.3], [GREY.horizon, closed], [SNOWY.horizon, white], [STORM.horizon, dark * 0.8]);
      put(u.uCloud, palette.cloud, [GREY.cloud, closed], [SNOWY.cloud, white], [STORM.cloud, dark]);
      put(u.uCloudShade, FAIR.shade, [GREY.shade, smoothstep(low + mid * 0.5, 0.35, 0.95)], [SNOWY.shade, white], [STORM.shade, dark]);
      put(u.uHaze, palette.haze, [GREY.haze, closed], [STORM.haze, dark]);
      put(u.uGrey, GREY.light, [SNOWY.light, white], [STORM.light, dark]);
      put(u.uGreyInk, GREY.ink, [SNOWY.ink, white], [STORM.ink, dark]);
      // The last of the light goes out of a grey sky as well.
      const dim = 1 - 0.34 * smoothstep(altitude, 0.2, 0);
      for (const k of ["uGrey", "uGreyInk"]) u[k].value.multiplyScalar(dim);
      for (const k of ["uZenith", "uCloudShade", "uCloud", "uHorizon"]) u[k].value.multiplyScalar(1 - (1 - dim) * 0.8 * closed);
      put(u.uFog, FAIR.fog, [palette.sun, 0.35], [FAIR.fogGrey, Math.max(closed, 1 - sun)], [u.uHorizon.value, 0.25], [STORM.haze, dark * 0.8], [FAIR.ember, sinks * sun * 0.22]);
      if (still) { u.uCover.value.w = 1; settled = true; }
    },
    /** How far the wind has the trees go to and fro in a second, in radians as they are seen from near by. */
    get sways() { return calm || still ? 0 : lean(now?.gust ?? 0) * 0.033; },
    /** Moves on by `dt` real seconds. The faster the afternoon goes, the less each cloud is told from the next. */
    pass(dt) {
      if (turned) turned.k = Math.min(1, turned.k + dt / 3);
      settled = true;
      u.uTime.value = (u.uTime.value + dt) % 3600;
      if (!before || still) return;
      const pace = dt > 0 ? Math.min(20, Math.abs(before.t - before.was) / dt) : 0;
      rush += (pace - rush) * Math.min(1, dt * 3);
      const metres = rush * 60 * now.wind * 0.22;
      u.uCover.value.w = (calm ? 0 : 1) * (1 - smoothstep(metres, 170, 520));
    },
    dispose() { texture.dispose(); },
  };
}
/** How far the top of a tree goes over in a wind, in metres. */
const lean = (wind) => 0.04 * Math.min(34, wind) + 0.0014 * Math.min(34, wind) ** 2;
