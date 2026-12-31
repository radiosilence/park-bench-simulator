import * as THREE from "three";
import { NOISE_GLSL, SHADE_GLSL } from "./shade.js";
import { BARS_GLSL } from "./bars.js";
import { AIR_GLSL } from "./skylight.js";
import { throughUniforms } from "./air.js";
import { nightUniforms } from "./night.js";

THREE.ColorManagement.enabled = false; // Colours are mixed as inks on paper, in the numbers written here.
const c = (hex) => new THREE.Color(hex);

/** The two plates for early October: what each thing is in the sun, and the one ink printed over it in the shade. */
export const OCTOBER = {
  ink: c("#3d5672"), sun: c("#fff6e0"), glow: c("#ffd23e"),
  zenith: c("#7fb6c9"), horizon: c("#f6e3bd"), haze: c("#c9d3c4"), cloud: c("#fbeed3"),
  lawn: c("#b4bd4a"), lawnDark: c("#a1b044"), rough: c("#c0b356"), floor: c("#bfa050"), path: c("#ecd2a0"), road: c("#b3aca0"),
  water: c("#8fbfc6"),
  leaves: [c("#8fa53c"), c("#a4ae3f"), c("#7c9a43"), c("#c9a93a"), c("#6f9048"), c("#d08a34")],
  bark: c("#a5835c"), wall: c("#e8d9b8"), roof: c("#b0664a"), slate: c("#8b93a0"), mansion: c("#f7efdc"),
  paving: c("#dccfb8"), kerb: c("#efe5cf"), bricks: [c("#c98a5e"), c("#d9b98a"), c("#b9694c"), c("#e3cfa4"), c("#cfa071")], render: [c("#efe4cb"), c("#e6d3b4"), c("#dfe0d2")],
  signs: [c("#d6503a"), c("#2f7f86"), c("#e3a52f"), c("#2c4a63"), c("#5f8a4c"), c("#b2455e"), c("#e9dcb8")],
};

// Only the colours that a season changes; the rest are October's.
const SEASONS = {
  march: {
    ink: c("#45607d"), sun: c("#fffaf0"), glow: c("#ffe173"), zenith: c("#7fb4d6"), horizon: c("#eaf0dc"), haze: c("#c5d3d2"), cloud: c("#fdf9ec"),
    lawn: c("#a3bf52"), lawnDark: c("#8fb049"), rough: c("#b7ba5c"), floor: c("#c2b06c"), leaves: [c("#a9c94f"), c("#bfd05a"), c("#93b84c"), c("#e9c3c4"), c("#86a95a"), c("#d9d56a")],
  },
  june: {
    ink: c("#34586b"), sun: c("#fffbe6"), glow: c("#ffe04d"), zenith: c("#55aed3"), horizon: c("#e8efd4"), haze: c("#b9d3c6"), cloud: c("#fffaf0"),
    lawn: c("#a5bf44"), lawnDark: c("#8db13f"), rough: c("#cfc763"), floor: c("#a9a94f"), leaves: [c("#74a63c"), c("#8db544"), c("#5f963f"), c("#a7bd4a"), c("#4f8a45"), c("#7fae52")],
  },
  december: {
    ink: c("#4b5f86"), sun: c("#ffeed6"), glow: c("#ffc95c"), zenith: c("#9cbccf"), horizon: c("#f7dfc6"), haze: c("#c9cdd0"), cloud: c("#fbe9d8"),
    lawn: c("#5e7f3b"), lawnDark: c("#4f6d34"), rough: c("#6c6c41"), floor: c("#7d694b"), leaves: [c("#8c7a5c"), c("#7e8a58"), c("#9a8465"), c("#b5793f"), c("#5f7a52"), c("#a5643a")], bark: c("#776b60"),
  },
};
/** The palette of a day, mixed between the two nearest of four printed ones. */
export function paletteFor({ m, d }) {
  const day = (m - 1) * 30.4 + d, stops = [[-10, SEASONS.december], [80, SEASONS.march], [172, SEASONS.june], [225, SEASONS.june], [274, OCTOBER], [305, OCTOBER], [345, SEASONS.december], [445, SEASONS.march]];
  const i = stops.findIndex(([at], k) => day <= stops[k + 1]?.[0]), [a, from] = stops[Math.max(0, i)], [b, to] = stops[Math.max(0, i) + 1], k = Math.min(1, Math.max(0, (day - a) / (b - a)));
  const mix = (key) => { const p = from[key] ?? OCTOBER[key], q = to[key] ?? OCTOBER[key]; return Array.isArray(p) ? p.map((x, j) => x.clone().lerp(q[j], k)) : p.clone().lerp(q, k); };
  return Object.fromEntries(Object.keys(OCTOBER).map((key) => [key, mix(key)]));
}

/** Uniforms every printed thing shares, so changing one changes the whole sheet. */
export function createPlate(shade, palette, light, hazy = 1) {
  return {
    ...shade.uniforms, ...light, ...nightUniforms(), ...throughUniforms(),
    uInk: { value: palette.ink }, uSunTint: { value: palette.sun.clone() }, uGlow: { value: palette.glow },
    uSmall: { value: null }, uSmallMatrix: { value: new THREE.Matrix4() }, uSmallOn: { value: 1 }, uMid: { value: null }, uMidMatrix: { value: new THREE.Matrix4() }, uRails: { value: Array.from({ length: 8 }, () => new THREE.Matrix4()) }, uRailCount: { value: 0 }, uMidFar: { value: 90 }, uChalk: { value: 0 }, uChalkFar: { value: 0 }, uSeat: { value: new THREE.Vector3() }, uClock: { value: 0 },
    uAir: { value: 1 }, uHazy: { value: hazy }, uDusk: { value: 0 }, uAwake: { value: 0 }, uHour: { value: 720 }, uThere: { value: 1 }, uWayLow: { value: new THREE.Vector3() }, uWayHigh: { value: new THREE.Vector3(0, 1, 0) }, uWayOn: { value: 0 }, uCoal: { value: 0 },
  };
}

export const PLATE_GLSL = /* glsl */ `
${SHADE_GLSL}
uniform sampler2D uField;
uniform vec3 uInk, uSunTint, uGlow, uHaze, uZenith, uHorizon, uCloud, uSeat;
precision highp sampler2DShadow;
uniform sampler2DShadow uSmall; // the bench and whatever is on it, seen from the sun
uniform mat4 uSmallMatrix;
uniform float uSmallOn; // goes out while it is taken from one bench to the next
uniform sampler2DShadow uMid; // whatever moves or was never scanned, within a street's width
uniform mat4 uMidMatrix;
uniform float uMidFar; // and how far from the eye it is still looked for
uniform float uCoal; // how hard a rollup is being drawn on
uniform float uDusk, uAwake; // how much has a light on by now, and how many windows of those who may have gone to bed
uniform float uHour; // the minute of the day it is
uniform float uChalkFar, uAir, uHazy, uFar; // uAir thins the haze when the view leaves the ground, uHazy where there is less of it

float smallInk(vec3 world) {
  if (max(uStrong, uChalk) <= 0.0) return 0.0; // without a sun nothing is drawn from it
  vec4 s = uSmallMatrix * vec4(world, 1.0);
  vec3 q = s.xyz * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z > 1.0) return 0.0;
  // A window four texels wide that slides, rather than steps, so that a shadow has a straight edge. The card compares four
  // texels at a look and weighs them by where between them it is asked, so nine looks see all twenty-five.
  vec2 size = vec2(textureSize(uSmall, 0)), p = q.xy * size - 0.5, f = fract(p);
  vec3 w = vec3(2.0 - f.x, 1.0, 1.0 + f.x), h = vec3(2.0 - f.y, 1.0, 1.0 + f.y);
  vec3 u = (floor(p.x) + 0.5 + vec3(-2.0 + 1.0 / w.x, 0.0, 1.0 + f.x / w.z)) / size.x, v = (floor(p.y) + 0.5 + vec3(-2.0 + 1.0 / h.x, 0.0, 1.0 + f.y / h.z)) / size.y;
  float sum = 0.0;
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) sum += w[i] * h[j] * texture(uSmall, vec3(u[i], v[j], q.z - 0.0008));
  return smoothstep(0.25, 0.75, sum / 16.0) * uSmallOn * uNearOn * mix(0.1 * min(1.0, uStrong * 12.0), 1.0, lightHere(world));
}

float midInk(vec3 world) {
  if (max(uStrong, uChalk) <= 0.0) return 0.0;
  vec3 q = (uMidMatrix * vec4(world, 1.0)).xyz * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z > 1.0) return 0.0;
  vec2 size = vec2(textureSize(uMid, 0)), p = q.xy * size - 0.5, f = fract(p), a = 2.0 - f, b = 1.0 + f;
  vec2 lo = (floor(p) - 0.5 + 1.0 / a) / size, hi = (floor(p) + 1.5 + f / b) / size;
  float z = q.z - 0.0011, sum = a.x * a.y * texture(uMid, vec3(lo, z)) + b.x * a.y * texture(uMid, vec3(hi.x, lo.y, z)) + a.x * b.y * texture(uMid, vec3(lo.x, hi.y, z)) + b.x * b.y * texture(uMid, vec3(hi, z));
  vec2 rim = min(q.xy, 1.0 - q.xy);
  return smoothstep(0.25, 0.75, sum / 9.0) * smoothstep(0.0, 0.12, min(rim.x, rim.y)) * smoothstep(1.0, 0.7, distance(world, cameraPosition) / uMidFar) * uNearOn * mix(0.1 * min(1.0, uStrong * 12.0), 1.0, lightHere(world));
}

${BARS_GLSL}

// Distance is printed in flat steps, paler each time, the way a print stacks its hills.
float hazeStep(float d) {
  d *= 1.0 + 1.8 * uFar;
  return min(1.25, uAir * uHazy * (1.0 + 0.75 * uFar)) * (d < 45.0 ? 0.0 : d < 90.0 ? 0.13 : d < 170.0 ? 0.28 : d < 320.0 ? 0.44 : d < 600.0 ? 0.6 : 0.74);
}
float hazeSmooth(float d) { return min(0.93, uAir * uHazy * (1.0 + 0.75 * uFar) * 0.76) * (1.0 - exp(-max(0.0, d - 30.0) * (1.0 + 1.8 * uFar) / 330.0)); }

${AIR_GLSL}
`;

/** Water standing on wood in drops, more of them towards an edge, or the rime they have frozen into. */
const BEADS = /* glsl */ `
vec3 beaded(vec3 paper, vec3 n, vec3 at, float d, float wet, float edge) {
  float close = 1.0 - smoothstep(4.0, 9.0, d), up = smoothstep(0.5, 0.9, n.y);
  if (wet < 0.0) {
    float rime = mix(0.5, noise2(at.xz * vec2(170.0, 260.0)), close) * 0.6 + noise2(at.xz * vec2(9.0, 40.0)) * 0.4;
    return mix(paper, SNOW, up * min(0.8, -wet * (0.3 + 0.25 * edge + 0.7 * smoothstep(0.42, 0.72, rime))));
  }
  paper *= 1.0 - 0.16 * wet * up;
  vec2 p = at.xz * 34.0, cell = floor(p), q = fract(p) - 0.5;
  float r = 0.12 + 0.3 * hash21(cell + 3.7) * hash21(cell + 9.1), there = step(1.0 - wet * (0.12 + 0.88 * edge), hash21(cell));
  vec2 off = q - (vec2(hash21(cell + 1.3), hash21(cell + 5.9)) - 0.5) * (1.0 - 2.0 * r);
  float far = length(off) / r, w = max(fwidth(p.x) / r, 0.04), drop = there * up * close * (1.0 - smoothstep(0.0, 0.3, uGround.z)) * smoothstep(1.0 + w, 1.0 - w, far);
  vec3 c = mix(paper * 0.62, mix(paper, uHorizon, 0.45), smoothstep(-0.5, 0.7, off.y / r));
  c = mix(c, vec3(1.0), smoothstep(0.34 + w, 0.34 - w, length(off / r - vec2(-0.3, -0.35))));
  return mix(paper, c, drop);
}
`;

/**
 * What the scene is drawn on, the right way up and upside down alike. A browser on a Mac keeps under 96 pipelines, one for each
 * shader, layout of corners and kind of sheet, and makes them anew in every frame that asks for more.
 */
export const SHEET = { samples: 4, type: THREE.UnsignedByteType, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false };

/**
 * A material for solid things: flat paper colours, ink wherever the scan, the bench or the thing itself blocks the sun.
 * Snow `settles` on what stands still, what `bends` goes over in the wind, and what `flies` is cloth on a pole. What `soaks` is as wet as each one of it
 * says, whatever the ground is, and `edge` is how near a place on it is to where drops gather. `sheen` is how much of the sky lies along it in the wet. What `fades` can be there in part: see `thin`.
 */
export function solidMaterial(plate, { near = false, marks = "", head = "", wall = false, settles = !near, bends = false, flies = false, stirs = false, soaks = false, sheen = 1, edge = "0.0", fades = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: plate, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${bends || flies || stirs ? PLATE_GLSL.replaceAll("fwidth", "abs") : ""}
      ${flies ? "attribute vec3 fly; // metres out from the pole, metres up it, and whose it is" : ""}
      ${stirs ? "attribute vec4 loose; // how far the wind carries it, and where in its swing it is, which is below nothing for whatever is loose" : ""}
      attribute vec3 tint;
      ${wall ? "attribute vec4 wall, look; varying vec4 vWall, vLook;" : ""}
      ${soaks ? "attribute float soaked; varying float vSoaked;" : ""}
      attribute float base; // height of the ground the thing stands on
      #include <skinning_pars_vertex>
      varying vec3 vWorld, vNormal, vTint, vLocal;
      varying float vBase, vBody;
      void main() {
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        vBody = 0.0;
        #ifdef USE_SKINNING
          vBody = 1.0;
          mat4 bones = skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y) + skinWeight.z * getBoneMatrix(skinIndex.z);
          p = bones * p; n = mat3(bones) * n;
        #endif
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vTint = tint;
        #ifdef USE_INSTANCING_COLOR
          vTint *= instanceColor;
        #endif
        p = modelMatrix * p;
        ${bends ? "p.xyz += bent(p.xyz, max(0.0, p.y - base - 1.5), 0.3);" : ""}
        ${flies ? "p.xyz += flown(p.xyz, fly);" : ""}
        ${stirs ? "if (loose.w < 0.0) p.xyz += loose.xyz * stirred(p.xz, -loose.w);" : ""}
        vWorld = p.xyz; vNormal = normalize(mat3(modelMatrix) * n); vLocal = position; vBase = base;${wall ? " vWall = wall; vLook = look;" : ""}${soaks ? " vSoaked = soaked;" : ""}
        gl_Position = projectionMatrix * (viewMatrix * p);
      }`,
    fragmentShader: /* glsl */ `
      ${PLATE_GLSL}
      ${head}
      ${soaks ? BEADS : ""}
      varying vec3 vWorld, vNormal, vTint, vLocal;
      varying float vBase, vBody;
      ${wall ? "varying vec4 vWall;" : ""}
      ${soaks ? "varying float vSoaked; // below nothing when it is frost" : ""}
      ${fades ? "uniform float uThere;" : ""}
      void main() {
        ${fades ? "if (uThere < 1.0 && hash21(gl_FragCoord.xy + 0.5) >= uThere) discard;" : ""}
        vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
        float d = distance(vWorld, cameraPosition), facing = dot(n, uSunDir);
        float ground = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r;
        // What is turned from the sun is in shade already, whatever else stands in its way.
        float ink = smoothstep(0.03, -0.03, facing);
        lightHere(vWorld + n * 0.03);
        if (facing > -0.06) ink = max(ink, shadeInk(vWorld + n * 0.03, vWorld.y - ground));
        if (ink < 1.0 && d < uMidFar) ink = max(ink, midInk(vWorld + n * 0.05));
        ${near ? "float across = fineness(vWorld); if (ink < 1.0) ink = max(ink, max(smallInk(vWorld + n * 0.006), railInk(vWorld, across)));" : ""}
        if (uNight > 0.0) { faces = n; body = vBody; above = vWorld.y - ground; ink = mix(ink, 0.5 - 0.5 * dot(n, vec3(0.42, 0.72, 0.55)), uNight * (1.0 - uStrong)); }
        vec3 paper = vTint;
        vec4 lamp = vec4(0.0); // light of its own, which no shade falls on
        float dim = max(ink, 1.0 - sunned); // how little sun there is to drown a lamp
        ${marks}
        paper = weathered(paper, n, vWorld, ${settles ? "1.0" : "0.0"}${soaks ? ", max(0.0, vSoaked)" : sheen < 1 ? `, uGround.x * ${sheen.toFixed(2)}` : ""});
        ${soaks ? `if (vSoaked != 0.0 && uGround.z < 0.3) paper = beaded(paper, n, vLocal, d, vSoaked, ${edge});` : ""}
        gl_FragColor = vec4(mix(plate(paper, ink, hazeSmooth(d)), lamp.rgb, lamp.a), 1.0);
      }`,
  });
}

/** Has only so much of a thing drawn, from 0 to 1, for when it comes or goes a long way off where nothing hides it. Its materials are ones that fade. */
export function thin(plate, thing, much) {
  if (much >= 1 && !thing.userData.thin) return;
  thing.userData.thin = much < 1;
  thing.traverse((o) => {
    if (!o.isMesh || !o.material.isShaderMaterial) return;
    const set = (k) => () => { plate.uThere.value = k; o.material.uniformsNeedUpdate = true; };
    o.onBeforeRender = much < 1 ? set(much) : () => {}; o.onAfterRender = much < 1 ? set(1) : () => {};
  });
}

/** Paper grain and the slightly starved look of ink rolled over it. */
export function createPress(renderer, noise) {
  const target = new THREE.WebGLRenderTarget(4, 4, { ...SHEET });
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uSheet: { value: target.texture }, uSize: { value: new THREE.Vector2() }, uFine: { value: new THREE.Vector4(1, 1, 1, 1) }, uDpr: { value: 1 }, uLids: { value: 0 }, uLidLight: { value: 1 }, uTime: { value: 0 }, uNoise: { value: noise }, uSway: { value: 0 }, uNight: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uSheet; uniform vec2 uSize;
      uniform vec4 uFine; // the share of the sheet that is printed on, and the last of it that can be read
      uniform float uDpr, uLids, uLidLight, uTime, uSway, uNight; varying vec2 vUv;
      ${NOISE_GLSL}
      vec3 sheet(vec2 at) { return texture2D(uSheet, min(clamp(at, 0.0, 1.0) * uFine.xy, uFine.zw)).rgb; }
      void main() {
        vec2 px = vUv * uSize / uDpr;
        vec3 c = sheet(vUv);
        if (uSway > 0.0) {
          // After a few cans the sheet swims a little, and the second pull of the press comes down out of register.
          vec2 at = vUv + uSway * 0.004 * vec2(sin(vUv.y * 5.0 + uTime * 0.7), cos(vUv.x * 4.0 + uTime * 0.55));
          vec2 slip = uSway * 0.007 * vec2(sin(uTime * 0.31), 0.6 * cos(uTime * 0.23));
          c = mix(sheet(at), sheet(at + slip), 0.4 * uSway);
        }
        if (uLids > 0.0) {
          // Eyelids: red with the sun through them, cold without it, and never quite still.
          vec2 e = vUv - 0.5;
          float open = 0.57 * (1.0 - uLids) * (1.0 - 1.9 * e.x * e.x) - 0.01, edge = abs(e.y + 0.05);
          float drift = noise2(e * vec2(3.0, 4.0) + vec2(uTime * 0.07, -uTime * 0.05)) * 0.65 + noise2(e * 9.0 - uTime * 0.04) * 0.35;
          vec3 red = drift > 0.56 ? vec3(0.90, 0.42, 0.20) : drift > 0.42 ? vec3(0.85, 0.34, 0.18) : vec3(0.77, 0.27, 0.17);
          vec3 cold = drift > 0.5 ? vec3(0.15, 0.20, 0.29) : vec3(0.12, 0.16, 0.24);
          float warmth = smoothstep(0.35, 0.65, uLidLight + (drift - 0.5) * 0.7);
          c = mix(c, mix(cold, red, warmth), smoothstep(open - 0.004, open + 0.004, edge));
        }
        float dark = 1.0 - dot(c, vec3(0.3, 0.59, 0.11));
        float tooth = 0.55 * noise2(px * 0.9) + 0.45 * noise2(px * vec2(0.23, 0.31) + 9.0);
        c += (tooth - 0.5) * mix(0.018, 0.075, smoothstep(0.35, 0.85, dark));
        c = mix(c, vec3(0.97, 0.93, 0.84), 0.28 * (1.0 - 0.86 * uNight) * smoothstep(0.84, 0.93, tooth) * smoothstep(0.4, 0.8, dark));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  let fine = 1;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  return {
    uniforms: material.uniforms,
    dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); },
    /** How many pixels tall the sheet is printed. */
    get height() { return Math.max(1, Math.round(target.height * fine)); },
    resize(width, height, dpr) { target.setSize(width, height); material.uniforms.uSize.value.set(width, height); material.uniforms.uDpr.value = dpr; this.refine(fine); },
    /** Prints the world on a share of the sheet's width and height, which is then spread over all of it. The grain of the paper stays as fine as ever. */
    refine(share) {
      fine = share;
      const w = Math.max(1, Math.round(target.width * share)), h = Math.max(1, Math.round(target.height * share));
      target.viewport.set(0, 0, w, h);
      target.scissor.set(0, 0, w, h);
      target.scissorTest = share < 1;
      material.uniforms.uFine.value.set(w / target.width, h / target.height, (w - 0.5) / target.width, (h - 0.5) / target.height);
    },
    /** Has whatever the world is drawn with made ready, without waiting for it. `step` is told before each thing in it. */
    async ready(world, view, step) {
      for (const one of [...world.children]) {
        await step();
        renderer.setRenderTarget(target);
        renderer.compile(one, view, world);
        renderer.setRenderTarget(null);
      }
      renderer.compile(scene, camera);
    },
    print(world, view) {
      renderer.setRenderTarget(target);
      renderer.render(world, view);
      renderer.setRenderTarget(null);
      this.pull();
    },
    /** Prints what there is on the sheet, through the eyelids. */
    pull() { renderer.render(scene, camera); },
    /** Whether the eyelids are shut, so that nothing of the sheet can be seen. */
    get shut() { return material.uniforms.uLids.value >= 1; },
  };
}
