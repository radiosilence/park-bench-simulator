import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial, PLATE_GLSL } from "./plate.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex), BLACK = c("#36434d"), STEEL = c("#8d9797"), BRICKS = c("#b9694c"), COPING = c("#c4795a"), M = new THREE.Matrix4();
const BAR = 0.11, SPAN = 2.4, SOIL = 0.42; // metres between bars and between posts, and up to the top of the soil in a raised bed

// Bars too thin to model one by one: how much of a stretch `wide` metres long they cover, for any width of view.
const BARS = /* glsl */ `
  varying float vAlong, vUp, vHigh, vPitch, vKind;
  float covered(float x, float pitch, float bar) { return floor(x / pitch) * bar + clamp(mod(x, pitch) - (pitch - bar) * 0.5, 0.0, bar); }
  float bars(float x, float pitch, float bar, float wide) { bar = min(bar, pitch); wide = max(wide, 1e-4); return clamp((covered(x + wide * 0.5, pitch, bar) - covered(x - wide * 0.5, pitch, bar)) / wide, 0.0, 1.0); }
  float band(float y, float at, float thick, float wide) { wide = max(wide, 1e-4); return clamp((min(y + wide * 0.5, at + thick * 0.5) - max(y - wide * 0.5, at - thick * 0.5)) / wide, 0.0, 1.0); }
  // A bar ends in a spear head above the top rail; a barrier's stops at the rail.
  float girth(float y) { float t = y - (vHigh - 0.12); return vKind > 0.5 ? step(y, vHigh - 0.02) : t < 0.0 ? 1.0 : t < 0.045 ? 1.0 + t * 24.0 : 2.1 * max(0.0, 1.0 - (t - 0.045) / 0.075); }
  float railing(float x, float y, float bar, float rail, float wideX, float wideY) {
    float top = vKind > 0.5 ? vHigh - 0.02 : vHigh - 0.17;
    return 1.0 - (1.0 - bars(x, vPitch, bar * girth(y), wideX)) * (1.0 - band(y, top, rail, wideY)) * (1.0 - band(y, 0.13, rail, wideY));
  }`;

/** The small greens along the main road: railings round them, raised beds, flowers. */
export function createGreens(world, plate, palette, ground, casts, near, { month = 6 } = {}) {
  const group = new THREE.Group(), show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return mesh; };

  // --- railings. The scan's ground is in steps of five centimetres, which a rail smooths out.
  const level = (x, y, dx, dy) => { let sum = 0; for (let k = -3; k <= 3; k++) sum += heightAt(world, x + dx * k * 0.7, y + dy * k * 0.7); return sum / 7; };
  const at = { panel: [], shadow: [] }, posts = [], edges = [];
  for (const { k, h, p } of world.rails) for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay);
    if (l < 0.05) continue;
    const dx = (bx - ax) / l, dy = (by - ay) / l, spans = Math.max(1, Math.round(l / SPAN)), pitch = l / spans / Math.max(1, Math.round(l / spans / BAR)), guard = k === "guard" ? 1 : 0, steps = Math.ceil(l);
    for (let n = 0; n <= spans; n++) { const x = ax + (dx * l * n) / spans, y = ay + (dy * l * n) / spans; if (posts.every((q) => Math.hypot(q.x - x, q.y - y) > (n && n < spans ? 0.3 : 0.9))) posts.push({ x, y, z: level(x, y, dx, dy), h, guard, yaw: Math.atan2(dx, dy) }); }
    edges.push({ ax, ay, dx, dy, l, h, pitch, guard });
    const point = (n) => { const u = (n / steps) * l, x = ax + dx * u, y = ay + dy * u; return { u, x, y, z: level(x, y, dx, dy) }; };
    for (let n = 0; n < steps; n++) {
      const a = point(n), b = point(n + 1), put = (list, q, up) => list.push(q.x, q.z, -q.y, dx, -dy, q.u, up, h, pitch, guard), strip = (list, lo, hi) => { put(list, a, lo); put(list, b, lo); put(list, b, hi); put(list, a, lo); put(list, b, hi); put(list, a, hi); };
      strip(at.panel, 0, h);
      // The top rail lies flat, and is what a railing looks like from above. A height of -1 marks it as solid.
      const flat = (q, s) => at.panel.push(q.x - dy * s * 0.022, q.z + h + 1 - (guard ? 0.02 : 0.17), -(q.y + dx * s * 0.022), dx, -dy, q.u, -1, h, pitch, guard);
      flat(a, -1); flat(b, -1); flat(b, 1); flat(a, -1); flat(b, 1); flat(a, 1);
      for (let r = 0; r < 4; r++) strip(at.shadow, (h * r) / 4, (h * (r + 1)) / 4);
    }
  }
  const sheet = (list) => { const g = new THREE.BufferGeometry(), data = new THREE.InterleavedBuffer(new Float32Array(list), 10); [["position", 3, 0], ["along", 2, 3], ["bar", 4, 5], ["kind", 1, 9]].forEach(([name, size, offset]) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(data, size, offset))); return g; };
  const pass = "vAlong = bar.x; vUp = bar.y; vHigh = bar.z; vPitch = bar.w; vKind = kind; vDir = along;", takes = "attribute vec2 along; attribute vec4 bar; attribute float kind; varying vec3 vWorld; varying vec2 vDir;";
  if (posts.length) {
    show(new THREE.Mesh(sheet(at.panel), new THREE.ShaderMaterial({
      uniforms: { ...plate, uBlack: { value: BLACK }, uSteel: { value: STEEL } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: `${takes} ${BARS} void main() { ${pass} vWorld = position + vec3(0.0, bar.y, 0.0); gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0)); }`,
      fragmentShader: /* glsl */ `${PLATE_GLSL} ${BARS} varying vec3 vWorld; varying vec2 vDir; uniform vec3 uBlack, uSteel;
        void main() {
          float d = distance(vWorld, cameraPosition), ground = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r;
          // Seen along its length a railing closes up, because its bars are as deep as they are wide.
          vec2 v = normalize(vWorld.xz - cameraPosition.xz);
          float s = max(abs(v.x * vDir.y - v.y * vDir.x), 0.02), deep = 1.0 + min(abs(dot(v, vDir)) / s, 7.0);
          float a = vUp < -0.5 ? 1.0 : railing(vAlong, vUp, 0.016 * deep, 0.022, fwidth(vAlong), fwidth(vUp));
          if (a < 0.01) discard;
          float ink = shadeInk(vWorld, max(0.0, vWorld.y - ground));
          if (d < 60.0) ink = max(ink, midInk(vWorld));
          gl_FragColor = vec4(plate(mix(uBlack, uSteel, vKind), ink, hazeSmooth(d)), a);
        }`,
    })));
    // Its shadow: the same bars sheared along the ground by the sun, and softer the further they fall.
    const shadow = show(new THREE.Mesh(sheet(at.shadow), new THREE.ShaderMaterial({
      uniforms: plate, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      vertexShader: /* glsl */ `uniform vec3 uSunDir; uniform vec2 uWorld; uniform sampler2D uField; ${takes} ${BARS}
        void main() {
          ${pass}
          float cot = length(uSunDir.xz) / max(uSunDir.y, 0.02), most = min(1.0, 16.0 / (bar.z * cot));
          vUp *= most;
          vWorld = position - vec3(uSunDir.x, 0.0, uSunDir.z) / max(uSunDir.y, 0.02) * vUp;
          vWorld.y = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r + 0.012;
          gl_Position = distance(position, cameraPosition) > 130.0 || uSunDir.y < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * (viewMatrix * vec4(vWorld, 1.0));
        }`,
      fragmentShader: /* glsl */ `${PLATE_GLSL} ${BARS} varying vec3 vWorld; varying vec2 vDir;
        void main() {
          vec2 sun = normalize(uSunDir.xz);
          float s = max(abs(sun.x * vDir.y - sun.y * vDir.x), 0.03), lean = abs(dot(sun, vDir)), blur = 0.0093 * vUp / uSunDir.y, tall = uSunDir.y / length(uSunDir.xz);
          float a = railing(vAlong, vUp, 0.016 * (s + lean) / s, 0.012 + 0.04 * tall * s, max(fwidth(vAlong), blur / s), max(fwidth(vUp), blur / length(uSunDir.xz)));
          float ink = shadeInk(vWorld, 0.0), d = distance(vWorld, cameraPosition);
          ink = max(ink, max(midInk(vWorld), smallInk(vWorld)));
          a *= (1.0 - ink) * (1.0 - hazeSmooth(d)) * sunned;
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(vec3(1.0), uInk / uSunTint, a), 1.0);
        }`,
    })));
    shadow.renderOrder = -1;
    const paint = solidMaterial(plate), set = (list, make) => { const b = builder(); make(b); const mesh = new THREE.InstancedMesh(b.geometry(), paint, list.length); list.forEach((q, i) => mesh.setMatrixAt(i, M.makeRotationY(-q.yaw).setPosition(q.x, q.z, -q.y))); show(mesh); casts.add(mesh); };
    const ball = (b, y, r, colour) => b.add(new THREE.SphereGeometry(r, 8, 6), colour, new THREE.Matrix4().makeTranslation(0, y, 0));
    if (posts.some((q) => !q.guard)) set(posts.filter((q) => !q.guard), (b) => { b.box(0, 0.43, 0, 0.05, 1.06, 0.05, BLACK); b.box(0, 0.965, 0, 0.075, 0.03, 0.075, BLACK); ball(b, 1.02, 0.045, BLACK); });
    if (posts.some((q) => q.guard)) set(posts.filter((q) => q.guard), (b) => { b.box(0, 0.48, 0, 0.06, 1.16, 0.06, STEEL); });
  }

  // --- raised beds: a low brick wall with a coping, and grass up to the brim.
  if (world.beds.length) {
    const wall = builder(), top = [];
    // Garden walls, straight on both sides with a pillar at each end.
    for (const { p, h } of world.walls) for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, za = heightAt(world, ax, ay), zb = heightAt(world, bx, by);
      const slab = (u0, u1, half, lo, hi, colour) => { const q = (u, s, up) => [ax + dx * u - dy * s, za + ((zb - za) * u) / l + up, -(ay + dy * u + dx * s)], [a, b, e, f] = [[u0, -half], [u1, -half], [u1, half], [u0, half]]; for (const [m, n] of [[a, b], [b, e], [e, f], [f, a]]) wall.quad(q(...m, lo), q(...n, lo), q(...n, hi), q(...m, hi), colour); wall.quad(q(...a, hi), q(...b, hi), q(...e, hi), q(...f, hi), colour); };
      slab(0, l, 0.14, -0.4, h - 0.1, palette.bricks[1]); slab(-0.05, l + 0.05, 0.2, h - 0.1, h, palette.kerb);
      for (const u of [0, l]) { slab(u - 0.24, u + 0.24, 0.24, -0.4, h + 0.3, palette.bricks[1]); slab(u - 0.3, u + 0.3, 0.3, h + 0.3, h + 0.42, palette.kerb); }
    }
    for (const { p, h } of world.beds) {
      const ring = p.slice(0, -1), turn = ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0) > 0 ? 1 : -1;
      const base = ring.map(([x, y]) => heightAt(world, x, y)), inner = (i, by) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], e = ring[(i + 1) % ring.length], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(-turn * (r[1] - q[1])) / l, (turn * (r[0] - q[0])) / l]; }, [u, v] = [n(a, b), n(b, e)], k = by / Math.max(0.4, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k]; };
      ring.forEach((_, i) => {
        const j = (i + 1) % ring.length, q = (n, by, up) => { const [x, y] = inner(n, by); return [x, base[n] + up, -y]; };
        const face = (by, lo, hi, colour) => wall.quad(q(i, by, lo), q(j, by, lo), q(j, by, hi), q(i, by, hi), colour), flat = (from, to, up, colour) => wall.quad(q(i, from, up), q(j, from, up), q(j, to, up), q(i, to, up), colour);
        face(0, -0.4, h - 0.07, BRICKS); face(-0.03, h - 0.07, h, COPING); face(0.25, SOIL - 0.1, h, COPING);
        flat(-0.03, 0.25, h, COPING); flat(-0.03, 0, h - 0.07, COPING);
      });
      const lip = ring.map((_, i) => inner(i, 0.2)), up = (i) => [lip[i][0], base[i] + SOIL, -lip[i][1]];
      for (const t of THREE.ShapeUtils.triangulateShape(lip.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const i of t) top.push(...up(i));
    }
    const COURSES = /* glsl */ `
      if (abs(n.y) < 0.2) {
        vec2 q = vec2(dot(vWorld.xz, normalize(vec2(-n.z, n.x))) / 0.225, vWorld.y / 0.075);
        q.x += 0.5 * mod(floor(q.y), 2.0);
        vec2 joint = abs(fract(q) - 0.5), w = fwidth(q) + 0.04;
        float line = max(smoothstep(0.5 - w.x, 0.5, joint.x), smoothstep(0.5 - w.y, 0.5, joint.y));
        paper *= (1.0 + (hash21(floor(q)) - 0.5) * 0.16) * (1.0 - 0.14 * line * (1.0 - smoothstep(8.0, 22.0, d)));
      }`;
    casts.add(show(new THREE.Mesh(wall.geometry(), solidMaterial(plate, { marks: COURSES }))));
    const turf = new THREE.BufferGeometry();
    turf.setAttribute("position", new THREE.Float32BufferAttribute(top, 3));
    const lawn = ground.material.clone();
    lawn.uniforms = ground.uniforms;
    lawn.side = THREE.DoubleSide;
    lawn.vertexShader = "varying vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }";
    show(new THREE.Mesh(turf, lawn));
  }

  // --- flowerbeds, planted for the season.
  const plants = [], inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
  for (const [n, p] of world.flowers.entries()) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    for (let y = Math.min(...ys), r = 0; y < Math.max(...ys); y += 0.32, r++) for (let x = Math.min(...xs) + (r % 2) * 0.18; x < Math.max(...xs); x += 0.36) { const s = Math.abs(Math.sin(x * 91.7 + y * 47.3) * 437.58) % 1; if (inside([x, y], p)) plants.push({ x: x + (s - 0.5) * 0.3, y: y + (((s * 7) % 1) - 0.5) * 0.3, s, n }); }
  }
  if (plants.length) {
    const leaf = builder(), bloom = builder(), paint = solidMaterial(plate), COLOURS = (month < 3 || month > 9 ? ["#e9c13c", "#7d5a9a", "#f2ead6"] : month < 5 ? ["#d6503a", "#f0c23a", "#f2ead6"] : ["#d6503a", "#e58a3a", "#d77f9a"]).map(c);
    leaf.add(new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), c("#6f8f3f"), new THREE.Matrix4().makeScale(0.24, 0.16, 0.22));
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.03 + i * 0.024; bloom.add(new THREE.SphereGeometry(1, 5, 3), c("#ffffff"), new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, 0.175 - r * 0.35, Math.sin(a) * r), new THREE.Quaternion(), new THREE.Vector3(0.045, 0.026, 0.045))); }
    for (const [b, tinted] of [[leaf, false], [bloom, true]]) {
      const mesh = new THREE.InstancedMesh(b.geometry(), paint, plants.length);
      plants.forEach((q, i) => { mesh.setMatrixAt(i, M.makeRotationY(q.s * 6.28).scale(new THREE.Vector3(0.75 + q.s * 0.5, 0.7 + q.s * 0.8, 0.75 + q.s * 0.5)).setPosition(q.x, heightAt(world, q.x, q.y) - 0.01, -q.y)); if (tinted) mesh.setColorAt(i, COLOURS[(q.n + (q.s > 0.72 ? 1 : 0)) % 3]); });
      show(mesh);
    }
  }
  // Bars beside the seat are solid too, so that their shadows climb over the bench and the boots.
  const solid = new THREE.Mesh(new THREE.BufferGeometry(), solidMaterial(plate, { near: true }));
  solid.frustumCulled = false;
  near.add(solid);
  return {
    group,
    settle(seat) {
      const b = builder();
      for (const { ax, ay, dx, dy, l, h, pitch, guard } of edges) for (let u = pitch / 2; u < l; u += pitch) {
        const x = ax + dx * u, y = ay + dy * u;
        if (Math.hypot(x - seat.x, y - seat.y) > 5.5) continue;
        const z = level(x, y, dx, dy), rail = guard ? h - 0.02 : h - 0.17, turn = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(x, z, -y), put = (sx, sy, sz, up) => b.add(new THREE.BoxGeometry(sx, sy, sz), guard ? STEEL : BLACK, new THREE.Matrix4().makeTranslation(0, up, 0).premultiply(turn));
        put(0.016, rail + 0.05, 0.016, (rail + 0.05) / 2);
        for (const up of [rail, 0.13]) put(pitch, 0.012, 0.04, up);
        if (!guard) b.add(new THREE.ConeGeometry(0.017, 0.09, 4), BLACK, new THREE.Matrix4().makeTranslation(0, h - 0.055, 0).premultiply(turn));
      }
      solid.geometry.dispose();
      solid.geometry = b.geometry();
    },
  };
}
