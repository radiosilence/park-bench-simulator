import * as THREE from "three";
import { ONLY_BELOW } from "./underfoot.js";
import { PLATE_GLSL, SHEET, solidMaterial } from "./plate.js";
import { builder } from "./solids.js";
import { createSkylight, gustNow } from "./skylight.js";
import { heightAt, CROWN, UNDER } from "../sim/world.js";
import { gap, solidsOf } from "../sim/solid.js";
import { openingOf } from "./shopfronts.js";

const { clamp } = THREE.MathUtils, smooth = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const BOX = [26, 15, 26]; // metres of falling rain or snow kept round the viewer
const HIGH = 20; // metres over the ground from which nothing that falls is seen any more
const PRINTS = 420, STRIDE = 0.37, BLOWN = 170, DRIPS = 240, SPLASHES = 340;

const FLAT = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
function copies(count, attributes) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(FLAT, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, size, list] of attributes) g.setAttribute(name, new THREE.InstancedBufferAttribute(list ?? Float32Array.from({ length: count * size }, Math.random), size));
  g.instanceCount = 0;
  return g;
}

/** Whether a crown or a roof keeps the weather off a point. */
const SHELTER = /* glsl */ `
  bool kept(vec3 p, float own) { vec4 f = texture(uField, vec2(p.x, -p.z) / uWorld); return p.y < f.g - 0.05 || p.y < f.r || (f.b - f.a > 0.6 && p.y < f.b && own < 0.25 + 0.68 * uLeaf); }`;

/**
 * Everything of the weather that is not light: what falls, what blows about, what is left lying, and the street upside
 * down in the wet. It is handed the things it needs to see and changes none of them.
 */
export function createWeather({ renderer, scene, world, plate, palette, sky, ground, seats, date, phone = false, calm = false }) {
  const group = new THREE.Group(), uniforms = { ...plate, uFallen: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector3(0, -1, 0) }, uMuch: { value: 0 }, uPixel: { value: 0.001 }, uBox: { value: new THREE.Vector3(...BOX) }, uHere: { value: new THREE.Vector3() }, uBench: { value: new THREE.Vector4(0, 0, 0, -1) }, uDrip: { value: 0 } };
  const show = (geometry, material, order) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = m.visible = false; m.renderOrder = order; group.add(m); return m; };
  const thin = (vertexShader, fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...more });
  const wash = "varying float vA; varying vec2 vAt; varying vec3 vTone;";

  // --- rain, in short strokes along the way it falls
  const RAIN = phone ? 1400 : 5200, rain = show(copies(RAIN, [["seed", 4]]), thin(/* glsl */ `
    ${PLATE_GLSL.replaceAll("fwidth", "abs")} ${wash} ${SHELTER}
    attribute vec4 seed; uniform vec3 uFallen, uFall, uBox; uniform float uPixel, uMuch;
    void main() {
      // Half of it falls close by, and half is strokes of a wider brush further off.
      float away = step(0.5, seed.x), own = fract(seed.x * 2.0);
      vec3 box = uBox * mix(1.0, 3.2, away), p = mod(vec3(own, seed.yz) * box + uFallen * (0.86 + 0.28 * seed.w) - cameraPosition, box) - box * vec3(0.5, 0.4, 0.5) + cameraPosition;
      float d = distance(p, cameraPosition), wide = max((0.0016 + 0.002 * seed.w) * mix(1.0, 3.0, away), d * uPixel * 0.75);
      vec3 across = normalize(cross(uFall, p - cameraPosition));
      vAt = position.xy;
      vA = smoothstep(0.5, 1.6, d) * mix(smoothstep(13.0, 8.0, d), smoothstep(6.0, 12.0, d) * smoothstep(41.0, 26.0, d) * 0.62, away) * (0.42 + 0.4 * seed.w);
      vTone = mix(uHorizon, vec3(1.0), 0.35);
      if (uLamps > 0.0) {
        // After dark it is only where a lamp lights it that rain is seen well.
        vec4 q = textureLod(uPools, (vec2(p.x, -p.z) - uPoolBox.xy) / uPoolBox.zw, 0.0);
        float h = p.y - texture(uField, vec2(p.x, -p.z) / uWorld).r, lit = smoothstep(0.08, 0.5, q.a - 0.07 * max(h, 0.0)) * smoothstep(7.5, 6.0, h);
        vTone = mix(vTone, mix(vTone * 0.8, mix(q.rgb / max(q.a, 0.01), vec3(1.0), 0.25), lit), uLamps);
        vA *= mix(1.0, mix(0.45, 1.4, lit), uLamps);
      }
      p += across * position.x * wide + uFall * (0.13 + 0.2 * seed.w) * mix(1.0, 2.6, away) * position.y;
      gl_Position = kept(p, seed.w) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * (viewMatrix * vec4(p, 1.0));
    }`, `${wash} void main() { gl_FragColor = vec4(vTone, vA * smoothstep(1.0, 0.2, abs(vAt.x)) * smoothstep(-1.0, 0.4, vAt.y)); }`), 30);
  // --- where it lands
  const LAND = phone ? 120 : SPLASHES, splash = show(copies(LAND, [["seed", 4]]), thin(/* glsl */ `
    ${PLATE_GLSL.replaceAll("fwidth", "abs")} ${wash} ${SHELTER}
    attribute vec4 seed; uniform vec4 uBench; uniform vec3 uHere;
    void main() {
      float t = uTime * (2.4 + seed.w) + seed.x * 9.0, turn = floor(t), k = fract(t), a = hash21(vec2(turn, seed.y * 91.0)), b = hash21(vec2(turn + 7.0, seed.z * 57.0));
      vec3 p;
      if (seed.w < 0.2 && uBench.w > 0.0) {
        // On the seat itself.
        vec2 q = vec2((a - 0.5) * 1.9, (b - 0.5) * 0.42);
        p = uHere + vec3(uBench.x * q.x - uBench.y * q.y, uBench.z, uBench.y * q.x + uBench.x * q.y);
      } else {
        float r = 0.8 + 11.0 * sqrt(a), w = b * 6.283;
        p = uHere + vec3(cos(w) * r, 0.0, sin(w) * r);
        p.y = texture(uField, vec2(p.x, -p.z) / uWorld).r + 0.012;
      }
      vAt = position.xy; vA = (1.0 - k) * 0.7; vTone = mix(uHorizon, vec3(1.0), 0.4);
      float wide = 0.012 + 0.05 * k;
      bool off = kept(p + vec3(0.0, 0.6, 0.0), seed.w);
      p += vec3(position.x, 0.0, position.y) * wide;
      gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * (viewMatrix * vec4(p, 1.0));
    }`, `${wash} void main() { float l = length(vAt), w = fwidth(l); gl_FragColor = vec4(vTone, vA * smoothstep(0.62 - w, 0.7, l) * smoothstep(1.0, 0.9, l)); }`), 21);
  // --- snow
  const SNOW = phone ? 1800 : 8000, snow = show(copies(SNOW, [["seed", 4]]), thin(/* glsl */ `
    ${PLATE_GLSL.replaceAll("fwidth", "abs")} ${wash} ${SHELTER}
    attribute vec4 seed; uniform vec3 uFallen, uBox; uniform float uPixel;
    void main() {
      float away = step(0.55, seed.x), own = away > 0.5 ? (seed.x - 0.55) / 0.45 : seed.x / 0.55;
      vec3 box = uBox * mix(0.62, 2.0, away), p = vec3(own, seed.yz) * box + uFallen * (0.7 + 0.6 * seed.w);
      p.xz += 0.35 * vec2(sin(uTime * (0.7 + seed.w) + seed.x * 30.0), cos(uTime * (0.9 + 0.6 * seed.y) + seed.z * 30.0));
      p = mod(p - cameraPosition, box) - box * vec3(0.5, 0.4, 0.5) + cameraPosition;
      float d = distance(p, cameraPosition), size = max((0.015 + 0.024 * seed.w * seed.w) * mix(1.0, 2.2, away), d * uPixel * 1.3);
      vAt = position.xy; vA = smoothstep(1.0, 2.2, d) * mix(smoothstep(8.0, 5.5, d), smoothstep(4.0, 8.0, d) * smoothstep(26.0, 17.0, d), away);
      vTone = mix(vec3(1.0), uGrey, 0.1 * seed.y);
      vec4 eye = viewMatrix * vec4(p, 1.0);
      eye.xy += position.xy * size;
      gl_Position = kept(p, seed.w) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * eye;
    }`, `${wash} void main() { float l = length(vAt), w = max(fwidth(l), 0.02); gl_FragColor = vec4(vTone, vA * (1.0 - smoothstep(0.95 - w, 0.95, l))); }`), 30);
  // --- drops off the trees, for a while after the rain
  const from = new Float32Array(DRIPS * 8), drip = show(copies(DRIPS * 2, [["seed", 4, from], ["part", 1, Float32Array.from({ length: DRIPS * 2 }, (_, i) => +(i >= DRIPS))]]), thin(/* glsl */ `
    ${PLATE_GLSL.replaceAll("fwidth", "abs")} ${wash} varying float vPart;
    attribute vec4 seed; attribute float part; uniform float uPixel, uDrip;
    void main() {
      float ground = texture(uField, vec2(seed.x, -seed.z) / uWorld).r, high = max(0.05, seed.y - ground), falls = sqrt(high / 4.9), wait = 1.2 + 3.5 * seed.w, t = mod(uTime + seed.w * 37.0, falls + wait), k = (t - falls) / 0.45, hangs = smoothstep(falls + 0.4, falls + wait, t);
      vPart = part; vAt = position.xy; vTone = mix(uHorizon, vec3(1.0), 0.45);
      vec3 p = seed.xyz;
      bool on = hash21(seed.xz) < uDrip;
      if (uLamps > 0.0) { vec4 q = poolAt(vec2(seed.x, -seed.z)); vTone = mix(vTone, mix(vTone * 0.75, q.rgb / max(q.a, 0.01), smoothstep(0.1, 0.4, q.a)), uLamps); }
      if (part < 0.5) {
        p.y -= 4.9 * t * t;
        vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), p - cameraPosition));
        p += across * position.x * max(0.004, distance(p, cameraPosition) * uPixel * 0.8) + vec3(0.0, position.y * (0.02 + 0.03 * t), 0.0);
        if (t > falls) p = seed.xyz + vec3(0.0, -0.004, 0.0) + across * position.x * max(0.0045 * hangs, distance(p, cameraPosition) * uPixel * 0.8 * hangs) + vec3(0.0, position.y * 0.008 * hangs, 0.0);
        vA = 0.85; on = on && (t < falls || hangs > 0.1);
      } else {
        p.y = ground + 0.014;
        p += vec3(position.x, 0.0, position.y) * (0.02 + 0.09 * k);
        vA = (1.0 - k) * 0.8; on = on && k > 0.0 && k < 1.0;
      }
      gl_Position = on ? projectionMatrix * (viewMatrix * vec4(p, 1.0)) : vec4(2.0, 2.0, 2.0, 1.0);
    }`, `${wash} varying float vPart; void main() { float l = length(vAt), w = fwidth(l); gl_FragColor = vec4(vTone, vA * (vPart < 0.5 ? smoothstep(1.0, 0.6, l) : smoothstep(0.66 - w, 0.74, l) * smoothstep(1.0, 0.9, l))); }`), 21);

  // --- footprints in the snow
  const prints = copies(PRINTS, [["foot", 4, new Float32Array(PRINTS * 4)], ["fresh", 2, new Float32Array(PRINTS * 2)]]), tracks = show(prints, new THREE.ShaderMaterial({
    uniforms: plate, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40,
    vertexShader: "attribute vec4 foot; attribute vec2 fresh; varying vec2 vAt, vFresh; varying vec3 vWorld; void main() { vAt = position.xy; vFresh = fresh; float c = cos(foot.w), s = sin(foot.w); vec2 q = position.xy * (fresh.y > 1.5 ? vec2(0.045, 0.1) : fresh.y > 0.5 ? vec2(0.034, 0.04) : vec2(0.062, 0.15)); vWorld = foot.xyz + vec3(c * q.x + s * q.y, 0.012, s * q.x - c * q.y); gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0)); }",
    fragmentShader: /* glsl */ `${PLATE_GLSL} varying vec2 vAt, vFresh; varying vec3 vWorld;
      void main() {
        vec2 p = vAt;
        float sole = min(length((p - vec2(0.0, 0.32)) * vec2(1.05, 1.62)) , length((p + vec2(0.0, 0.62)) * vec2(1.35, 2.7))), paw = min(length((p + vec2(0.0, 0.3)) * vec2(1.6, 1.9)), min(length((p - vec2(0.42, 0.45)) * vec2(3.2, 2.6)), min(length((p - vec2(-0.42, 0.45)) * vec2(3.2, 2.6)), length((p - vec2(0.0, 0.68)) * vec2(3.2, 2.8)))));
        float drag = max(abs(p.x) * 1.1, abs(p.y) * 1.02), l = vFresh.y > 1.5 ? drag : vFresh.y > 0.5 ? paw : sole, w = max(fwidth(l), 0.03), a = (1.0 - smoothstep(0.98 - w, 0.98, l)) * vFresh.x * uGround.z;
        if (a < 0.02) discard;
        // The wall of a print nearest the sun is dark, and the far one catches the light.
        float ink = shadeInk(vWorld, 0.0), d = distance(vWorld, cameraPosition);
        vec3 deep = plate(SNOW * mix(vec3(0.70, 0.77, 0.86), vec3(0.82, 0.87, 0.93), smoothstep(-0.2, 0.7, l)), max(ink, 0.45 * sunned), hazeSmooth(d));
        gl_FragColor = vec4(deep, a);
      }`,
  }), 1);
  tracks.geometry.instanceCount = PRINTS;
  let next = 0, seen = new Map();
  const foot = prints.attributes.foot, fresh = prints.attributes.fresh, at = (x, y) => heightAt(world, clamp(x, 1, world.w - 2), clamp(y, 1, world.h - 2));
  /** `yaw` is clockwise from north. `paw` is 1 for a paw, and 2 for the furrow of what is dragged. */
  function press(x, y, yaw, side, paw = 0, how = 1) {
    foot.setXYZW(next, x + Math.cos(yaw) * side * 0.085, at(x, y), -(y - Math.sin(yaw) * side * 0.085), yaw);
    fresh.setXY(next, how, paw);
    next = (next + 1) % PRINTS;
    foot.needsUpdate = fresh.needsUpdate = true;
  }

  // --- leaves that a gust picks up, and which lie where it drops them
  const day = (date.m - 1) * 30.4 + date.d, litter = smooth(day, 265, 300) + smooth(day, 75, 40), scrap = builder();
  scrap.quad([-0.042, 0, 0], [0, 0.008, -0.07], [0.042, 0, 0], [0, 0.008, 0.07], new THREE.Color("#ffffff"));
  const blown = new THREE.InstancedMesh(scrap.geometry(), solidMaterial(plate, { near: true, marks: "ink *= 0.3; // the light comes through a leaf\n" }), BLOWN), bits = Array.from({ length: BLOWN }, (_, i) => ({ p: null, v: new THREE.Vector3(), spin: i * 2.4, up: false, light: 0.7 + Math.random() * 0.6 }));
  blown.frustumCulled = false;
  bits.forEach((_, i) => blown.setColorAt(i, palette.leaves[[3, 5, 1, 5, 0][i % 5]]));
  group.add(blown);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
  /** Keeps a leaf out of what it is blown against, along which it goes on. It goes through railings, and under benches. */
  function against(b) {
    for (const s of solidsOf(world).near(b.p.x, -b.p.z)) {
      if (s.bench || s.high || (s.bin && b.p.y - at(b.p.x, -b.p.z) > 1.1)) continue;
      const [d, east, north] = gap(s, b.p.x, -b.p.z), into = b.v.x * east - b.v.z * north;
      if (d > 0.05) continue;
      b.p.x += east * (0.05 - d); b.p.z -= north * (0.05 - d);
      if (into < 0) { b.v.x -= into * east; b.v.z += into * north; }
    }
  }
  function blow(dt, now, seat, driving) {
    // In summer only a gale has anything to throw about.
    const hard = now.gust - now.wind, many = Math.round(BLOWN * clamp(litter + smooth(now.gust, 17, 28) * 0.6, 0, 1) * smooth(now.gust, 6, 12) * (1 - smooth(now.lying, 0.5, 2)) * (calm ? 0 : 1) * (phone ? 0.5 : 1)) || (world.town && !calm && now.lying < 0.5 ? 26 : 0), wakes = driving.filter((v) => v.bus && v.speed > 4);
    blown.count = many;
    blown.visible = many > 0;
    for (let i = 0; i < many; i++) {
      const b = bits[i];
      if (!b.p || Math.hypot(b.p.x - seat.x, b.p.z + seat.y) > 14) {
        const a = Math.random() * 6.283, r = 1.5 + 11.5 * Math.sqrt(Math.random()), back = b.p ? 3 : 0, x = seat.x + Math.cos(a) * r - now.east * back, y = seat.y + Math.sin(a) * r - now.north * back;
        b.up = !!b.p && Math.random() < 0.6;
        b.p = new THREE.Vector3(x, at(x, y) + (b.up ? 0.2 + Math.random() * 2.6 : 0.015), -y); b.v.set(0, 0, 0); b.age = 0;
      }
      const g = gustNow(seconds, b.p.x * now.east - b.p.z * now.north), speed = (now.wind + hard * g) * 0.3, low = at(b.p.x, -b.p.z) + 0.015;
      // What a bus goes by gets up behind it, and lies down again.
      for (const v of wakes) if (Math.hypot(b.p.x - v.x, b.p.z + v.y) < 5.5 && Math.random() < dt * 6) { b.up = true; b.v.x += Math.sin(v.yaw) * v.speed * 0.32; b.v.z -= Math.cos(v.yaw) * v.speed * 0.32; b.v.y = 0.7 + Math.random() * 0.9; }
      if (!b.up && speed * b.light > 2.1 && Math.random() < dt * 5) { b.up = true; b.v.y = 0.8 + speed * 0.55 * Math.random(); }
      if (b.up) {
        const pull = Math.min(1, dt * 3.2), eddy = Math.sin(seconds * 3 + i) * 0.8;
        b.v.x += (now.east * speed * 1.3 - now.north * eddy - b.v.x) * pull;
        b.v.z += (-now.north * speed * 1.3 - now.east * eddy - b.v.z) * pull;
        b.v.y += ((speed > 1.9 ? 0.9 * Math.sin(seconds * 2.1 + i * 1.7) + 0.3 : -0.9) - b.v.y) * Math.min(1, dt * 1.8);
        b.p.addScaledVector(b.v, dt);
        against(b);
        b.spin += dt * (3 + speed * 2);
        if (b.p.y < low) { b.p.y = low; if (speed * b.light < 1.9) b.up = false; else b.v.y = 0.25 + Math.random() * 0.7; }
      } else b.p.y = low;
      blown.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(b.up ? E.set(Math.sin(b.spin) * 1.3, b.spin * 0.7, Math.cos(b.spin * 1.3) * 1.2) : E.set(0.06, b.spin, 0.05)), ONE.setScalar(Math.min(1, (b.age += dt) * 3))));
    }
    if (many) blown.instanceMatrix.needsUpdate = true;
  }

  // --- the street upside down, for the wet to show
  const upside = world.town && !phone ? new THREE.WebGLRenderTarget(4, 4, { ...SHEET, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null, under = new THREE.PerspectiveCamera(), looked = new THREE.Matrix4(), dir = new THREE.Vector3(), level = { y: 0 };
  ground.uniforms.uPuddle.value = upside?.texture ?? null;
  under.layers.enable(ONLY_BELOW);
  let drawnAt = -1, since = 0;
  /** How far the view has gone from the one that was drawn, in metres and, near enough, radians. */
  const strayed = ({ elements: a }, { elements: b }) => Math.max(Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]), Math.hypot(a[8] - b[8], a[9] - b[9], a[10] - b[10]));
  function mirror(camera, clock, hidden) {
    const on = upside && plate.uGround.value.x > 0.12 ? 1 - smooth(camera.position.y - level.y, 6, 26) : 0, u = ground.uniforms;
    u.uPuddleAt.value.set(level.y, on);
    if (!on) return;
    camera.updateMatrixWorld();
    // It is drawn again on twos like the ripples in it, and in every second frame while the view moves. In between it is
    // looked up through the view it was drawn for, so that nothing in it slides.
    const far = strayed(looked, camera.matrixWorld);
    if (drawnAt >= 0 && far < 0.1 && (++since < 2 || (drawnAt === clock && far < 0.004))) return;
    drawnAt = clock;
    since = 0;
    turnOver(camera, hidden);
  }
  function turnOver(camera, hidden) {
    const u = ground.uniforms;
    looked.copy(camera.matrixWorld);
    under.projectionMatrix.copy(camera.projectionMatrix);
    under.position.set(camera.position.x, 2 * level.y - camera.position.y, camera.position.z);
    camera.getWorldDirection(dir);
    under.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    under.up.y *= -1;
    under.lookAt(under.position.x + dir.x, under.position.y - dir.y, under.position.z + dir.z);
    under.updateMatrixWorld();
    u.uPuddleMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
    const was = hidden.map((o) => o.visible), before = renderer.getRenderTarget(), tick = plate.uTime.value;
    hidden.forEach((o) => { o.visible = false; });
    u.uPuddle.value = null;
    renderer.setRenderTarget(upside);
    renderer.clear();
    renderer.render(scene, under);
    renderer.setRenderTarget(before);
    u.uPuddle.value = upside.texture;
    hidden.forEach((o, i) => { o.visible = was[i]; });
  }

  /** Finds where trees would drip round a place. Drops within `keep` metres of it go on falling where they were. */
  function gather(x0, y0, keep = 0) {
    Object.assign(shed, { x: x0, y: y0 });
    const spots = [];
    for (let y = Math.floor(y0) - 13; y <= y0 + 13; y++) for (let x = Math.floor(x0) - 13; x <= x0 + 13; x++) { const lowest = heightAt(world, x, y, UNDER); if (heightAt(world, x, y, CROWN) - lowest > 0.8 && lowest - at(x, y) > 1.6) spots.push([x, y, lowest]); }
    // Along a rail and the edge of an awning they gather, and hang before they fall.
    const edge = [], along = (ax, ay, bx, by, up, reach, apart) => {
      const l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l / apart);
      for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n; if (Math.hypot(x - x0, y - y0) < reach) edge.push([x, y, typeof up === "number" ? up : at(x, y) + up(), true]); }
    };
    for (const { p, h } of world.rails ?? []) for (let i = 0; i + 1 < p.length; i++) along(...p[i], ...p[i + 1], () => h - 0.19, 7, 0.09);
    for (const { awning, wall: [ax, ay, bx, by], z, ...shop } of world.shops ?? []) if (awning) {
      const l = Math.hypot(bx - ax, by - ay), out = (awning.reach ?? 1.15) + 0.02, [e, n] = [((by - ay) / l) * out, (-(bx - ax) / l) * out], { name } = openingOf(shop, l);
      along(ax + e, ay + n, bx + e, by + n, () => name - 0.44 - (awning.over ? 0.52 : 0.34), 30, 0.16);
    }
    // The roof of a bus shelter runs with it along the front.
    for (const { x, y, f } of world.north?.shelters ?? []) { const t = (f * Math.PI) / 180, [e, n] = [x + 1.19 * Math.sin(t), y + 1.19 * Math.cos(t)], h = at(x, y) + 2.36; along(e - 2.5 * Math.cos(t), n + 2.5 * Math.sin(t), e + 2.5 * Math.cos(t), n - 2.5 * Math.sin(t), h, 30, 0.16); }
    const { seed } = drip.geometry.attributes;
    for (let i = 0; i < DRIPS; i++) {
      if (keep && seed.array[i * 4 + 1] && Math.hypot(seed.array[i * 4] - x0, seed.array[i * 4 + 2] + y0) < keep) continue;
      const from = edge.length && (i % 3 || !spots.length) ? edge : spots, [x, y, high, hung] = from.length ? from[Math.floor(Math.random() * from.length)] : [0, 0, 0], one = hung ? [x, high, -y, Math.random()] : [x + Math.random(), high + 0.3, -(y + Math.random()), Math.random()];
      seed.array.set(one, i * 4);
      seed.array.set(one, (i + DRIPS) * 4);
    }
    drip.userData.any = spots.length + edge.length > 0 || !!keep;
    seed.needsUpdate = true;
  }

  const afoot = { x: 0, y: 0, f: 0 }, shed = { x: 0, y: 0 };
  let seconds = 0, seat = null, flash = 0, struck = -1, told = null, trail = null;
  return {
    group,
    /** Draws the street upside down whether or not anything shows it. */
    warm(camera) { if (upside) turnOver(camera, []); },
    /** The height of the water that shows the street upside down, or null while nothing does. */
    get water() { return upside && plate.uGround.value.x > 0.12 ? level.y : null; },
    /** Hears of a stroke of lightning as it is seen: { far }, in kilometres. */
    strike() { const s = told; told = null; return s; },
    /** Somewhere to sit, whose trees may drip and whose path may be walked on. `lane` is a list of points people go along, and an empty one leaves the snow as it has been trodden. Somebody who came on foot finds the drips and the puddles as they were. */
    settle(to, lane, onFoot = to.kind === "foot") {
      seat = to;
      const f = (to.f * Math.PI) / 180, z = at(to.x, to.y), table = to.kind === "table";
      uniforms.uHere.value.set(to.x, z, -to.y);
      uniforms.uBench.value.set(Math.cos(f), Math.sin(f), table ? 0.765 : 0.472, table || to.kind === "foot" ? 0 : 1);
      trail = lane;
      if (!onFoot) {
        level.y = at(to.x + Math.sin(f) * 6, to.y + Math.cos(f) * 6);
        gather(to.x, to.y);
      }
      if (lane?.length === 0) return;
      for (const b of bits) b.p = null;
      seen.clear();
      fresh.array.fill(0);
      // Somebody has been by already, and so has a dog.
      if (lane) for (const [back, way, paw] of [[0.15, 1, 0], [-0.35, -1, 0], [0.55, 1, 1]]) {
        let side = 1, carry = 0;
        for (let i = 0; i + 1 < lane.length; i++) {
          const [a, b] = way > 0 ? [lane[i], lane[i + 1]] : [lane[lane.length - 1 - i], lane[lane.length - 2 - i]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), yaw = Math.atan2(dx, dy), gap = paw ? 0.19 : STRIDE;
          for (; carry < l; carry += gap) { const u = carry / l, wander = back + 0.16 * Math.sin((i + u) * 1.3 + back * 9); press(a[0] + dx * u + Math.cos(yaw) * wander * way, a[1] + dy * u - Math.sin(yaw) * wander * way, yaw + 0.05 * side, side * (paw ? 0.6 : 1), paw, paw ? 0.75 : 0.62 + 0.2 * back); side = -side; }
          carry -= l;
        }
      }
    },
    /** Takes what falls near by along with somebody on foot: `f` is the way they face, and `bench` what they are sitting on, if they are. */
    follow(x, y, f, bench) {
      const a = (f * Math.PI) / 180, to = at(x + Math.sin(a) * 6, y + Math.cos(a) * 6);
      seat = bench ?? Object.assign(afoot, { x, y, f });
      uniforms.uHere.value.set(x, at(x, y), -y);
      if (!bench) uniforms.uBench.value.w = 0;
      // The street upside down is drawn for one height, which follows the ground ahead without a jump.
      level.y += Math.max(-0.01, Math.min(0.01, to - level.y));
      if (Math.hypot(x - shed.x, y - shed.y) > 4) gather(x, y, 14);
    },
    /** Whether anything is falling or blown about near by. */
    get falls() { return group.visible && [rain, splash, snow, drip, blown].some((m) => m.visible); },
    /** Draws the weather `dt` seconds on. `walkers` tells of whoever is going by. */
    draw(camera, clock, dt, { walkers = () => [], driving = [], hidden = [], blind = false } = {}) {
      const { now } = sky;
      seconds = plate.uTime.value;
      const lift = seat ? camera.position.y - at(camera.position.x, -camera.position.z) : 99, here = seat && lift < HIGH, nigh = 1 - smooth(lift, 9, HIGH), slow = calm ? 0.22 : 1;
      const g = gustNow(seconds, camera.position.x * now.east - camera.position.z * now.north), blows = (now.wind + (now.gust - now.wind) * g) * 0.42, fallen = uniforms.uFallen.value, fall = uniforms.uFall.value;
      const raining = smooth(now.rain, 0.03, 0.3), white = smooth(now.snow, 0.015, 0.15);
      fall.set(now.east * blows, white > raining ? -1.15 : -8.2, -now.north * blows);
      if (white > raining) { fall.x *= 0.5; fall.z *= 0.5; }
      fallen.addScaledVector(fall, dt * slow);
      fall.normalize();
      uniforms.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, renderer.domElement.height) * renderer.getPixelRatio();
      ground.uniforms.uRain.value = raining * clamp(0.18 + now.rain / 5, 0, 0.85) * (calm ? 0.4 : 1);
      const count = (mesh, many) => { mesh.geometry.instanceCount = Math.round(many * nigh); mesh.visible = !!here && many >= 1; };
      count(rain, RAIN * raining * clamp(0.2 + now.rain / 5.5, 0, 1) * (calm ? 0.35 : 1));
      count(splash, LAND * raining * clamp(0.25 + now.rain / 4, 0, 1) * (calm ? 0 : 1));
      count(snow, SNOW * white * clamp(0.25 + now.snow / 1.2, 0, 1) * (calm ? 0.4 : 1));
      const drips = Math.max(now.drips, 0.9 * raining);
      uniforms.uDrip.value = drips;
      count(drip, drips > 0.03 && drip.userData.any && !calm ? DRIPS * 2 : 0);
      if (here) blow(dt, now, seat, driving); else blown.visible = false;

      // Whoever goes by leaves a print at each step, and falling snow fills them in.
      tracks.visible = !!seat && plate.uGround.value.z > 0.25;
      if (tracks.visible) {
        const feet = new Map();
        for (const { who, paws, drags } of walkers()) {
          const [x, , z] = who.at, y = -z, last = seen.get(who), dx = x - (last?.x ?? x), dy = y - (last?.y ?? y), l = Math.hypot(dx, dy);
          const gap = drags ? 0.17 : paws ? 0.19 : STRIDE;
          if (!last || l > 3 || l >= gap) feet.set(who, { x, y, side: -(last?.side ?? 1) }); else feet.set(who, last);
          if (last && l <= 3 && l >= gap) press(drags ? x - dx / 2 : x, drags ? y - dy / 2 : y, Math.atan2(dx, dy), drags ? 0 : last.side * (paws ? 0.6 : 1), drags ? 2 : paws ? 1 : 0);
        }
        seen = feet;
        const fills = now.snow * sky.rush * dt / 60 / 1.4;
        if (fills > 0) { for (let i = 0; i < PRINTS; i++) fresh.array[i * 2] = Math.max(0, fresh.array[i * 2] - fills); fresh.needsUpdate = true; }
      } else seen.clear();

      // Lightning is a glow behind the clouds that comes up and dies away. It never flickers.
      if (sky.sky && sky.t !== undefined) {
        const i = sky.sky.strikes.findIndex((s) => s.t > (struck < 0 ? sky.t : struck) && s.t <= sky.t);
        if (i >= 0) { const s = sky.sky.strikes[i]; if (sky.rush < 2 && now.thunder > 0.1) { flash = 1; told = { far: s.far, side: s.side }; } }
        struck = sky.t;
      }
      flash = Math.max(0, flash - dt * 0.7);
      plate.uFlash.value = calm ? 0 : 0.26 * smooth(flash, 1, 0.8) * smooth(flash, 0, 0.75);
      if (!blind) mirror(camera, clock, [ground.group, group, ...hidden]);
    },
    resize(width, height) { upside?.setSize(Math.max(2, Math.round(width * 0.4)), Math.max(2, Math.round(height * 0.4))); drawnAt = -1; },
    dispose() { upside?.dispose(); },
  };
}
/** The wind down where the smoke is, in metres a second east and north: the day's, with the wandering it always had. */
export const windBelow = (sky, wander) => (t) => {
  const [x, y] = wander(t), { now } = sky;
  if (!now) return [x, y];
  const turn = Math.atan2(y, x), speed = 0.08 + 0.085 * now.wind + 0.1 * (now.gust - now.wind) * gustNow(t), to = Math.atan2(now.north, now.east), a = to + 0.45 * Math.sin(turn);
  return [Math.cos(a) * speed, Math.sin(a) * speed];
};
export { createSkylight };
