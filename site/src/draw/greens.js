import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex), IRON = c("#2b3238"), PALE = c("#e9e6da"), BRICKS = c("#b9694c"), COPING = c("#c4795a"), M = new THREE.Matrix4();
const SOIL = 0.42; // metres up to the top of the soil in a raised bed

const within = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/** The small greens along the main road: raised beds, garden walls and flowers. */
export function createGreens(world, plate, palette, ground, casts, { month = 6 } = {}) {
  const group = new THREE.Group(), show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return mesh; };

  // --- raised beds: a low brick wall with a coping, and grass up to the brim.
  if (world.beds.length) {
    const wall = builder(), top = [];
    // Garden walls, straight on both sides with a pillar at each end, and fences of boards.
    for (const { p, h, on, rail, board, hedge, lamps } of world.walls) if (!hedge) for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, za = heightAt(world, ax, ay), zb = heightAt(world, bx, by);
      const slab = (u0, u1, half, lo, hi, colour) => { const q = (u, s, up) => [ax + dx * u - dy * s, za + ((zb - za) * u) / l + up, -(ay + dy * u + dx * s)], [a, b, e, f] = [[u0, -half], [u1, -half], [u1, half], [u0, half]]; for (const [m, n] of [[a, b], [b, e], [e, f], [f, a]]) wall.quad(q(...m, lo), q(...n, lo), q(...n, hi), q(...m, hi), colour); wall.quad(q(...a, hi), q(...b, hi), q(...e, hi), q(...f, hi), colour); };
      if (board) {
        const many = Math.round(l / 0.15), tones = [1, 0.93, 1.06, 0.97].map((v) => c(board).multiplyScalar(v));
        for (let k = 0; k < many; k++) slab((k / many) * l + 0.006, ((k + 1) / many) * l - 0.006, 0.018, 0, h - 0.015 * (k % 3), tones[(k * 7) % 4]);
        for (let u = 0; u <= l + 0.1; u += l / Math.max(1, Math.round(l / 2.4))) slab(u - 0.06, u + 0.06, 0.07, -0.3, h + 0.04, tones[1]);
        continue;
      }
      const brick = on ? c(on) : palette.bricks[1], cope = on ? brick.clone().lerp(palette.kerb, 0.35) : palette.kerb, tall = h + (rail ?? 0.1);
      slab(0, l, 0.14, -0.4, h - 0.07, brick); slab(-0.05, l + 0.05, 0.18, h - 0.07, h, cope);
      if (rail) { slab(0, l, 0.016, h + 0.08, h + 0.12, IRON); slab(0, l, 0.016, h + rail - 0.14, h + rail - 0.1, IRON); for (let u = 0.3; u < l - 0.2; u += 0.125) slab(u - 0.009, u + 0.009, 0.009, h, h + rail, IRON); }
      const ends = i ? [l] : [0, l]; for (let u = 3; rail && u < l - 1.5; u += 3) ends.push(u);
      for (const u of ends) { slab(u - 0.2, u + 0.2, 0.2, -0.4, tall, brick); slab(u - 0.25, u + 0.25, 0.25, tall, tall + 0.09, cope); }
      // Lanterns on the piers of a gate.
      for (const u of lamps ?? []) { slab(u - 0.03, u + 0.03, 0.03, tall, tall + 0.2, IRON); slab(u - 0.11, u + 0.11, 0.11, tall + 0.2, tall + 0.46, PALE); for (const [r, y] of [[0.13, 0.18], [0.16, 0.46], [0.07, 0.51]]) slab(u - r, u + r, r, tall + y, tall + y + 0.05, IRON); }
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

  // --- paved bays: a course of brick round the paving, and a short post that nobody remembers the use of.
  if (world.edging?.length) {
    const course = builder(), REDS = ["#a87a64", "#b98f74", "#8f6a5a", "#c1a27c"].map(c), long = 0.215, turn = new THREE.Matrix4();
    for (const p of world.edging) for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / long)), yaw = Math.atan2(by - ay, bx - ax);
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, s = Math.abs(Math.sin(x * 57.3 + y * 91.1) * 437.58) % 1; course.add(new THREE.BoxGeometry(l / n - 0.012, 0.06, 0.1), REDS[Math.floor(s * 4)], turn.makeRotationY(yaw + (s - 0.5) * 0.03).setPosition(x, heightAt(world, x, y) - 0.012 + s * 0.006, -y)); }
    }
    for (const [x, y] of world.stubs ?? []) course.add(new THREE.CylinderGeometry(0.032, 0.036, 0.56, 10), c("#2e363c"), turn.identity().setPosition(x, heightAt(world, x, y) + 0.26, -y));
    casts.add(show(new THREE.Mesh(course.geometry(), solidMaterial(plate, { near: true, settles: true }))));
  }

  // --- where nobody has come for the leaves, they lie over everything: a sheet of them, and loose ones on top. One has five
  // points and a stalk, and curls up at the edge.
  const RIM = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.045 : i === 0 ? 0.03 : 0.085; return [Math.sin(a) * r, i % 2 ? 0.004 : 0.022, Math.cos(a) * r]; }), BROWNS = ["#c17a3a", "#a5612f", "#d6954c", "#8a5534"].map(c), rnd = (n) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
  const leaf = builder();
  RIM.forEach((q, i) => leaf.tri([0, 0.004, 0], q, RIM[(i + 1) % 10], c("#ffffff"), 0, [0, 1, 0], [0, 1, 0], [0, 1, 0]));
  const LEAF = leaf.geometry(), spin = new THREE.Euler(), turned = new THREE.Quaternion();
  const strew = (at, big = 0.7) => {
    const mesh = new THREE.InstancedMesh(LEAF, solidMaterial(plate, { settles: true }), at.length);
    at.forEach(([x, y, s, up], i) => { const k = 0.8 + rnd(s + 0.1) * big; mesh.setMatrixAt(i, M.compose(new THREE.Vector3(x, heightAt(world, x, y) + 0.012 + up * rnd(s + 0.9), -y), turned.setFromEuler(spin.set((rnd(s + 0.4) - 0.5) * 0.7, rnd(s + 0.5) * 6.28, (rnd(s + 0.6) - 0.5) * 0.7)), new THREE.Vector3(k, k, k))); mesh.setColorAt(i, BROWNS[Math.floor(rnd(s + 0.2) * 4)]); });
    group.add(mesh);
    return mesh;
  };
  const fallen = month === 11 || month === 12 || month === 1 ? 1 : month === 10 || month === 2 ? 0.4 : 0;
  if (fallen && world.litter?.length) {
    const SHEET = /* glsl */ `
      // Leaves cut from the sheet: each cell of a loose grid has one, turned its own way, over whichever lies beneath.
      vec2 q = vWorld.xz * 6.5; float cover = 0.0; vec3 tone = vec3(0.0); float top = -1.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 cell = floor(q) + vec2(float(i), float(j)); float a = hash21(cell), b = hash21(cell + 17.0), e = hash21(cell + 41.0);
        vec2 v = q - cell - vec2(b, e); float t = atan(v.y, v.x) + a * 6.283, r = length(v);
        if (r < (0.5 + 0.22 * cos(t * 5.0)) * (0.75 + 0.5 * e) && a > top) { top = a; cover = 1.0; tone = mix(mix(vec3(0.56, 0.37, 0.24), vec3(0.76, 0.53, 0.33), b), vec3(0.84, 0.65, 0.45), step(0.76, e)) * (r < 0.07 || abs(sin(t * 2.5)) < 0.12 ? 0.86 : 1.0); }
      }
      float lies = vBase + (noise2(vWorld.xz * 0.55) - 0.5) * 0.7 + (noise2(vWorld.xz * 2.7) - 0.5) * 0.35;
      if (lies < 0.42 || (cover < 0.5 && lies < 0.72)) discard;
      paper = cover < 0.5 ? vec3(0.42, 0.29, 0.20) : mix(tone, vec3(0.68, 0.47, 0.31), smoothstep(18.0, 40.0, d));`;
    const sheet = builder(), up = [0, 1, 0];
    for (const [n, { p, deep }] of world.litter.entries()) {
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), many = deep * fallen, at = [], bare = world.trees.filter(([x, y]) => within([x + 0.5, y + 0.5], p)), open = (x, y) => within([x, y], p) && !world.pads.some((q) => within([x, y], q));
      const lies = (x, y) => many * Math.min(1, ...bare.map(([u, v]) => 0.15 + (Math.hypot(u + 0.5 - x, v + 0.5 - y) - 0.4) * 0.7)), S = 0.5;
      if (many > 0.3) for (let y = Math.min(...ys); y < Math.max(...ys); y += S) for (let x = Math.min(...xs); x < Math.max(...xs); x += S) {
        const corners = [[x, y], [x + S, y], [x + S, y + S], [x, y + S]];
        if (open(x + S / 2, y + S / 2)) sheet.quad(...corners.map(([u, v]) => [u, heightAt(world, u, v) + 0.014, -v]), c("#ffffff"), lies(x + S / 2, y + S / 2), up);
      }
      const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)), total = area * 22 * many;
      for (let k = 0; k < total; k++) { const s = k + n * 9973, x = Math.min(...xs) + rnd(s + 0.11) * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rnd(s + 0.57) * (Math.max(...ys) - Math.min(...ys)); if (open(x, y) && rnd(s + 0.33) < lies(x, y) + 0.1) at.push([x, y, s, 0.05 * many]); }
      if (at.length) strew(at);
    }
    show(new THREE.Mesh(sheet.geometry(), solidMaterial(plate, { marks: SHEET })));
  }

  // --- the leaves of the planes, drifted against the railings from the autumn until somebody comes for them.
  if (world.drifts?.length && (month > 9 || month < 3)) {
    const at = [];
    const many = month > 10 || month < 2 ? 30 : 9; // to a metre of railing
    for (const p of world.drifts) for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay);
      for (let k = 0; k < l * many; k++) {
        const s = k + i * 977, u = rnd(s) * l, heap = 0.5 + 0.5 * Math.sin(u * 0.9 + i * 2), off = 0.08 + rnd(s + 0.3) ** 2 * (0.5 + 1.8 * heap);
        if (rnd(s + 0.7) > 0.25 + 0.75 * heap) continue;
        const x = ax + ((bx - ax) * u - (by - ay) * off) / l, y = ay + ((by - ay) * u + (bx - ax) * off) / l;
        if (!world.pads.some((q) => within([x, y], q))) at.push([x, y, s, heap * Math.max(0, 0.1 - off * 0.06)]);
      }
    }
    show(strew(at));
  }

  // --- shrubs, all twig in winter, and a young tree between two stakes with a bag of water at its foot.
  if (world.shrubs?.length || world.saplings?.length) {
    const b = builder(), rnd = (n) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1, TWIG = c("#7a6450"), LEAF = ["#7c8a4a", "#8f9650", "#6b7a42"].map(c), bare = month > 10 || month < 4, at = new THREE.Matrix4();
    (world.shrubs ?? []).forEach(([x, y], n) => {
      const z = heightAt(world, x, y), many = 26, tall = 0.75 + rnd(n) * 0.35;
      for (let i = 0; i < many; i++) {
        const a = i * 2.4 + n, out = 0.12 + rnd(n * 40 + i) * 0.5, up = tall * (0.7 + 0.3 * rnd(n * 9 + i)), tip = [x + Math.sin(a) * out, z + up, -y + Math.cos(a) * out];
        b.tube([[x + Math.sin(a) * 0.05, z - 0.05, -y + Math.cos(a) * 0.05, 0.011], [x + Math.sin(a + 0.3) * out * 0.6, z + up * 0.55, -y + Math.cos(a + 0.3) * out * 0.6, 0.007], [...tip, 0.003]], TWIG, { sides: 4 });
        for (let k = 0; k < (bare ? 1 : 6); k++) { const s = rnd(n * 77 + i * 7 + k), t = 0.55 + 0.5 * rnd(s * 91); b.add(new THREE.SphereGeometry(bare ? 0.016 : 0.055, 5, 3), LEAF[Math.floor(s * 3)], at.makeScale(1, 0.6, 1).setPosition(x + (tip[0] - x) * t + (s - 0.5) * 0.12, z + up * t, -y + (tip[2] + y) * t + (rnd(s * 13) - 0.5) * 0.12)); }
      }
    });
    for (const [x, y] of world.saplings ?? []) {
      const z = heightAt(world, x, y);
      b.tube([[x, z, -y, 0.02], [x + 0.03, z + 1.6, -y, 0.017], [x - 0.02, z + 3.4, -y + 0.04, 0.007]], c("#8a6a4c"), { sides: 6 });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, u = 1.7 + i * 0.17, l = 0.55 - i * 0.035; b.tube([[x, z + u, -y, 0.007], [x + Math.sin(a) * l, z + u + l * 1.1, -y + Math.cos(a) * l, 0.003]], c("#8a6a4c"), { sides: 4 }); }
      for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8), c("#a98a5e"), at.identity().setPosition(x + s * 0.24, z + 0.55, -y));
      b.box(x, z + 1.04, -y, 0.5, 0.045, 0.012, c("#2e363c"));
      b.add(new THREE.LatheGeometry([[0.24, 0], [0.25, 0.1], [0.2, 0.34], [0.09, 0.58], [0.03, 0.62]].map(([r, h]) => new THREE.Vector2(r, h)), 12), c("#3f6b4c"), at.identity().setPosition(x, z, -y));
    }
    casts.add(show(new THREE.Mesh(b.geometry(), solidMaterial(plate, { near: true, settles: true }))));
  }

  // --- hedges, bushes clipped round, and the ones that nobody clips.
  const hedges = (world.walls ?? []).filter((w) => w.hedge);
  if (world.bushes?.length || hedges.length) {
    const b = builder(), rnd = (n) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1, at = new THREE.Matrix4(), p = new THREE.Vector3();
    /** A lump of leaves: a ball with its skin pushed in and out, and tufts of lighter and darker leaf all over it. */
    const lump = (x, y, r, tall, green, rough, seed) => {
      const z = heightAt(world, x, y), ball = new THREE.IcosahedronGeometry(1, 2), a = ball.attributes.position, tones = [0.86, 1, 1.16].map((v) => c(green).multiplyScalar(v));
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); const k = 1 + rough * (Math.sin(p.x * 5 + seed) * Math.sin(p.y * 6 + seed * 2) * Math.sin(p.z * 5.5 + seed * 3)); a.setXYZ(i, p.x * k, p.y * k, p.z * k); }
      b.add(ball, tones[0], at.makeScale(r, tall / 2, r).setPosition(x, z + tall / 2 - 0.05, -y));
      for (let i = 0; i < 150 * r; i++) {
        const v = 1 - 1.75 * rnd(seed + i), t = i * 2.39996 + seed, w = Math.sqrt(1 - v * v), k = 0.045 + 0.05 * rnd(seed * 3 + i);
        b.add(new THREE.SphereGeometry(1, 4, 2), tones[Math.floor(rnd(i + seed * 7) * 3)], at.makeScale(k, k * 0.5, k).setPosition(x + Math.cos(t) * w * r, z + tall / 2 + (v * tall) / 2 - 0.05, -y + Math.sin(t) * w * r));
      }
    };
    (world.bushes ?? []).forEach(([x, y, r, wild], n) => lump(x, y, r, wild ? r * 1.9 : r * 1.95, wild ? "#6c7a3e" : ["#4f6b3c", "#5c7743"][n % 2], wild ? 0.5 : 0.08, n + 1));
    for (const { p: [[ax, ay], [bx, by]], h, hedge } of hedges) { const l = Math.hypot(bx - ax, by - ay), many = Math.ceil(l / 0.45); for (let k = 0; k <= many; k++) lump(ax + ((bx - ax) * k) / many, ay + ((by - ay) * k) / many, 0.42, h + 0.12 * rnd(k), hedge, 0.3, k + 40); }
    casts.add(show(new THREE.Mesh(b.geometry(), solidMaterial(plate, { settles: true }))));
  }

  // --- flowerbeds, planted for the season.
  const plants = [];
  for (const [n, p] of world.flowers.entries()) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    for (let y = Math.min(...ys), r = 0; y < Math.max(...ys); y += 0.32, r++) for (let x = Math.min(...xs) + (r % 2) * 0.18; x < Math.max(...xs); x += 0.36) { const s = Math.abs(Math.sin(x * 91.7 + y * 47.3) * 437.58) % 1; if (within([x, y], p)) plants.push({ x: x + (s - 0.5) * 0.3, y: y + (((s * 7) % 1) - 0.5) * 0.3, s, n }); }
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
  return group;
}
