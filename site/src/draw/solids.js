import * as THREE from "three";
import { down, letGo, ordered } from "./cells.js";
import { solidMaterial } from "./plate.js";
import { GIVES } from "./skylight.js";
import { GROWN, GROWN_GLSL } from "./grown.js";
import { heightAt } from "../sim/world.js";

// The sides of a box: which way each faces, and its corners as seen from there.
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => {
  const u = n[1] ? [1, 0, 0] : [n[2], 0, -n[0]], v = n[1] ? [0, 0, -n[1]] : [0, 1, 0];
  return [n, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => n.map((k, i) => (k + u[i] * s + v[i] * t) / 2))];
});

/** Collects triangles with one flat colour each; `base` is the ground a thing stands on. Whatever one call makes is a piece, which draw/cells.js draws whole or leaves out. */
export function builder() {
  const position = [], normal = [], tint = [], base = [], pieces = [], held = [];
  let within = false, loose = null;
  const piece = (make) => (...a) => { if (within) return make(...a); pieces.push(base.length); within = true; make(...a); within = false; };
  const api = {
    get corners() { return base.length; },
    /** Has the wind move what `make` makes: `how(x, y, z)` tells for a corner how far it is carried at the hardest, in metres each way, and where in its swing it is, from 0 to 1. */
    loosely(how, make) { const before = loose; loose = how; make(); loose = before; },
    tri(a, b, c, colour, ground = 0, na, nb, nc) {
      if (!na) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
        na = nb = nc = n.map((k) => k / l);
      }
      position.push(...a, ...b, ...c);
      normal.push(...na, ...nb, ...nc);
      if (loose) for (const [i, p] of [a, b, c].entries()) held.push(base.length + i, ...loose(...p));
      for (let i = 0; i < 3; i++) { tint.push(colour.r, colour.g, colour.b); base.push(ground); }
    },
    quad(a, b, c, d, colour, ground, n) { api.tri(a, b, c, colour, ground, n, n, n); api.tri(a, c, d, colour, ground, n, n, n); },
    /** A round limb through `points`, each [x, y, z, radius]. */
    tube(points, colour, { sides = 10, ground = 0, squash = 1 } = {}) {
      const rings = points.map((p, i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
        const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        const side = new THREE.Vector3().crossVectors(Math.abs(dir.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), dir).normalize();
        const up = new THREE.Vector3().crossVectors(dir, side);
        return Array.from({ length: sides + 1 }, (_, k) => {
          const t = (k / sides) * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t) * squash);
          return { p: [p[0] + n.x * p[3], p[1] + n.y * p[3], p[2] + n.z * p[3]], n: n.normalize().toArray() };
        });
      });
      for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
        const [a, b, c, d] = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
        api.tri(a.p, b.p, c.p, colour, ground, a.n, b.n, c.n);
        api.tri(a.p, c.p, d.p, colour, ground, a.n, c.n, d.n);
      }
    },
    box(x, y, z, sx, sy, sz, colour, ground = 0) {
      for (const [n, corners] of SIDES) api.quad(...corners.map(([u, v, w]) => [x + u * sx, y + v * sy, z + w * sz]), colour, ground, n);
    },
    add(geometry, colour, matrix = new THREE.Matrix4(), base = 0) {
      const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrix), p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 9) {
        const at = (a, k) => [a[i + k], a[i + k + 1], a[i + k + 2]];
        api.tri(at(p, 0), at(p, 3), at(p, 6), colour, base, at(n, 0), at(n, 3), at(n, 6));
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("tint", new THREE.Float32BufferAttribute(tint, 3));
      g.setAttribute("base", new THREE.Float32BufferAttribute(base, 1));
      if (held.length) {
        const give = new Int8Array(base.length * 4), part = (metres) => Math.round(Math.max(-1, Math.min(1, metres / GIVES)) * 127);
        for (let i = 0; i < held.length; i += 5) give.set([part(held[i + 1]), part(held[i + 2]), part(held[i + 3]), -1 - Math.round((held[i + 4] - Math.floor(held[i + 4])) * 126)], held[i] * 4);
        g.setAttribute("loose", new THREE.BufferAttribute(give, 4, true));
      }
      g.userData.pieces = pieces;
      return g;
    },
  };
  for (const name of ["tri", "quad", "tube", "box", "add"]) api[name] = piece(api[name]);
  return api;
}

const WINDOWS = /* glsl */ `
  if (abs(n.y) < 0.2 && vBase > 0.0) {
    vec3 along = normalize(vec3(-n.z, 0.0, n.x));
    vec2 q = vec2(dot(vWorld, along) / 3.1, (vWorld.y - ground) / 3.3), f = fract(q);
    float pane = step(0.32, f.x) * step(f.x, 0.68) * step(0.3, f.y) * step(f.y, 0.78);
    paper = mix(paper, vec3(0.52, 0.56, 0.58), pane * (1.0 - smoothstep(150.0, 400.0, d)));
  }`;

export function createBuildings(world, plate, palette) {
  const b = builder();
  world.buildings.forEach((house, i) => {
    let ring = house.p.slice();
    let area = 0;
    ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % ring.length]; area += x * v - u * y; });
    if (area < 0) ring.reverse();
    if (Math.abs(area) < 16) return;
    const mansion = house.name?.includes("Mansion"), z = house.z - world.minH, wall = mansion ? palette.mansion : i % 3 ? palette.wall : palette.roof.clone().lerp(palette.wall, 0.45);
    // The scan's height is to the ridge, so the eaves sit a little lower.
    const pitched = !mansion && house.h > 4, eave = z + house.h * (pitched ? 0.7 : 1), low = z - 1.5;
    ring.forEach(([x, y], k) => {
      const [u, v] = ring[(k + 1) % ring.length], l = Math.hypot(u - x, v - y) || 1, n = [(v - y) / l, 0, (u - x) / l];
      b.quad([x, low, -y], [u, low, -v], [u, eave, -v], [x, eave, -y], wall, z + 1e-3, n);
    });
    const cap = THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), []);
    if (pitched && ring.length <= 8) {
      // A ridge along the longer axis of the footprint.
      let long = [1, 0], best = 0;
      ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % ring.length], l = Math.hypot(u - x, v - y); if (l > best) { best = l; long = [(u - x) / l, (v - y) / l]; } });
      const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cy = ring.reduce((a, p) => a + p[1], 0) / ring.length;
      const s = ring.map(([x, y]) => (x - cx) * long[0] + (y - cy) * long[1]), t = ring.map(([x, y]) => -(x - cx) * long[1] + (y - cy) * long[0]);
      const [s0, s1, t0, t1] = [Math.min(...s), Math.max(...s), Math.min(...t), Math.max(...t)], o = 0.3, top = z + house.h * 1.08, tm = (t0 + t1) / 2;
      const at = (a, c, height) => [cx + a * long[0] - c * long[1], height, -(cy + a * long[1] + c * long[0])];
      const colour = i % 4 ? palette.roof : palette.slate, e = eave - 0.1;
      b.quad(at(s0 - o, t0 - o, e), at(s1 + o, t0 - o, e), at(s1 + o, tm, top), at(s0 - o, tm, top), colour, 0);
      b.quad(at(s1 + o, t1 + o, e), at(s0 - o, t1 + o, e), at(s0 - o, tm, top), at(s1 + o, tm, top), colour, 0);
      b.tri(at(s0, t1, e), at(s0, t0, e), at(s0, tm, top - 0.1), wall, 0);
      b.tri(at(s1, t0, e), at(s1, t1, e), at(s1, tm, top - 0.1), wall, 0);
    } else for (const [p, q, r] of cap) {
      const at = (k) => [ring[k][0], eave, -ring[k][1]];
      b.tri(at(p), at(q), at(r), palette.slate, 0, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    }
  });
  const mesh = new THREE.Mesh(b.geometry(), solidMaterial(plate, { marks: WINDOWS }));
  mesh.frustumCulled = false;
  return mesh;
}

const PLANE = new THREE.Color("#a7a59a"), DARK = new THREE.Color("#3f362f"), SMOOTH = new THREE.Color("#8b8873"), OLD = new THREE.Color("#7f7264");
const BARK = /* glsl */ `
  float ridge = noise2(vec2(atan(n.x, n.z) * 6.0 + vWorld.y * 0.35, vWorld.y * 1.3));
  // A plane sheds its bark in plates, cream and olive over grey.
  if (vTint.b > vTint.r * 0.86) {
    float plates = noise2(vec2(atan(n.x, n.z) * 2.6 + vWorld.x, vWorld.y * 2.4)) * 0.7 + noise2(vec2(atan(n.x, n.z) * 6.0, vWorld.y * 6.0)) * 0.3, close = 1.0 - smoothstep(25.0, 60.0, d);
    paper = mix(paper, vec3(0.80, 0.77, 0.63), step(0.58, plates) * close);
    paper = mix(paper, paper * vec3(0.80, 0.84, 0.70), step(plates, 0.36) * close);
    ridge = 0.0;
  }
  paper *= mix(1.0, 0.82, step(0.56, ridge) * (1.0 - smoothstep(12.0, 40.0, d)));
  ink = mix(ink, max(ink, 0.5 * step(0.62, ridge)), 1.0 - smoothstep(8.0, 30.0, d));`;

const READY = GROWN.reach + 14, GONE = READY + 22; // metres from whoever is there at which a tree is grown twig by twig, before any of it shows, and forgotten
/** Leaves out more and more of a tree the further off it is, and less and less of the post that stands for it there. */
const giveWay = (material, close) => { material.fragmentShader = material.fragmentShader.replace("void main() {", `${GROWN_GLSL}\nvoid main() { float own = hash21(gl_FragCoord.xy + 0.5); if (grown(vWorld, 0.5 + 0.5 * own) ${close ? "<" : ">="} 0.5 || aside(vWorld) <= own) discard;`); return material; };

/** Trunks: grown twig by twig near whoever is there, a few limbs further off, and plain posts where no bench is near. */
export function createTrunks(world, plate, palette) {
  const whole = solidMaterial(plate, { marks: BARK, bends: true }), going = giveWay(solidMaterial(plate, { marks: BARK, bends: true }), true), close = new THREE.Group();
  const posts = builder();
  // Most trunks are guessed from the highest point of each crown, and one that would stand on somebody's feet is a wrong
  // guess. A mapped one has a fifth value, and keeps its place beside a bench.
  const trees = world.trees.filter(([x, y, , , mapped]) => world.seats.every((s) => Math.hypot(s.x - x - 0.5, s.y - y - 0.5) > (mapped ? 1.2 : 3.6)));
  const coat = (kind) => (kind === 8 ? OLD : kind === 5 || kind === 10 ? palette.bark.clone().lerp(SMOOTH, 0.85) : kind === 2 ? palette.bark.clone().lerp(PLANE, 0.7) : kind === undefined ? palette.bark : palette.bark.clone().lerp(DARK, 0.6));
  const girth = (kind, height) => (kind === 5 ? 0.15 : Math.max(kind === 0 ? 0.08 : 0.13, Math.min(0.55, height / (kind === 0 ? 50 : 40))));
  for (const [x, y, height, spread, , kind] of trees) {
    const cx = x + 0.5, cy = y + 0.5, g = heightAt(world, cx, cy), r = girth(kind, height), bark = coat(kind), limbs = kind !== 1 && kind !== 9 && world.seats.some((s) => Math.hypot(s.x - cx, s.y - cy) < 200), fork = height * (limbs ? 0.36 : 0.6);
    posts.tube([[cx, g - 0.5, -cy, r * 1.2], [cx, g + fork, -cy, r * (limbs ? 0.85 : 0.6)]], bark, { sides: 4, ground: g });
    // Bare in winter, so what holds the twigs up has to be seen: four limbs, and a lesser one off each.
    if (limbs) for (let k = 0; k < 4; k++) {
      const turn = x * 1.7 + y + k * 1.75, out = spread * (k ? 0.62 : 0.2), at = (t, a = turn, more = 0) => [cx + Math.cos(a) * (out * t ** 0.8 + more), g + fork - 0.1 + (height * (k ? 0.88 : 0.95) - fork) * t, -cy + Math.sin(a) * (out * t ** 0.8 + more)];
      posts.tube([[...at(0), r * 0.6], [...at(0.45), r * 0.4], [...at(1), 0.02]], bark, { sides: 3, ground: g });
      posts.tube([[...at(0.45), r * 0.34], [...at(0.85, turn + (k % 2 ? 0.7 : -0.7), spread * 0.22), 0.02]], bark, { sides: 3, ground: g });
    }
  }
  const far = new THREE.Mesh(posts.geometry(), giveWay(solidMaterial(plate, {}), false));
  far.frustumCulled = false;

  /** One tree, always the same. From further off it is drawn without its twigs, which go one at a time and the thinnest first. */
  function grown([x, y, height, spread, , kind]) {
    const b = builder(), tips = [], lasts = [], cx = x + 0.5, cy = y + 0.5, whole = () => ({ ...ordered(b.geometry(), Float32Array.from(lasts)), tips });
    const { tube, add } = b, slight = (thick) => lasts.push(thick > 0.03 ? 999 - lasts.length * 1e-3 : 32 + thick * 900 + ((lasts.length * 0.618) % 1) * 6);
    b.tube = (points, ...how) => { slight(Math.max(...points.map((q) => q[3]))); tube(points, ...how); };
    b.add = (shape, skin, at, ...on) => { slight(at.getMaxScaleOnAxis() / 5); add(shape, skin, at, ...on); };
    let seed = 1 + x * 31 + y * 17;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    rnd();
    const g = heightAt(world, cx, cy), vase = kind === 5, r = girth(kind, height), lime = kind === 6, old = kind === 7 || kind === 10, fork = vase ? 2.3 : old ? 2.9 : lime ? height * 0.36 : height * (0.3 + 0.1 * rnd()), bark = coat(kind);
    /** A bough from one point to another, sagging or lifting by `bend`, with lesser ones off it. */
    const bough = (from, a, out, up, thick, deep, bend = 0, [far1, high] = [0.9, 1.25], skin = bark) => {
      const at = (t) => [from[0] + Math.cos(a) * out * t ** far1 - Math.sin(a) * bend * Math.sin(t * 3.14), from[1] + up * t ** high, from[2] + Math.sin(a) * out * t ** far1 + Math.cos(a) * bend * Math.sin(t * 3.14)];
      b.tube([0, 0.35, 0.7, 1].map((t) => [...at(t), Math.max(0.006, thick * (1 - 0.9 * t))]), skin, { sides: thick > 0.09 ? 7 : thick > 0.03 ? 4 : 3, ground: g });
      if (deep) for (let k = 0, n = deep > 1 ? 3 : 2 + (thick < 0.03); k < n; k++) { const t = 0.32 + (0.5 * (k + rnd() * 0.6)) / n, turn = (k % 2 ? 1 : -1) * (0.45 + 0.5 * rnd()), l = (1 - t * 0.55) * (0.6 + 0.3 * rnd()); bough(at(t), a + turn, out * l * 0.75, up * l * 0.8, thick * (1 - 0.8 * t) * 0.62, deep - 1, (rnd() - 0.5) * out * 0.16, undefined, skin); }
      return at(1);
    };
    if (kind === 3) {
      // Many stems from one stool, most of them leaning out over the paving.
      for (const [a, out, up, thick, bend] of [[3.35, 0.68, 0.56, 0.17, 0.4], [3.9, 0.6, 0.55, 0.12, -0.4], [0.3, 0.12, 0.82, 0.14, 0.3], [4.5, 0.1, 0.86, 0.15, -0.3], [2.5, 0.32, 0.7, 0.11, 0.4], [5.6, 0.3, 0.66, 0.1, 0.3]])
        tips.push((([u, v, q]) => [u, -q, v])(bough([cx + Math.cos(a) * 0.16, g + 0.95, -cy + Math.sin(a) * 0.16], a, out * height, up * height, thick, 3, bend, out > 0.4 ? [1.35, 0.72] : undefined)));
      b.tube([[cx, g - 0.3, -cy, 0.6], [cx, g + 0.12, -cy, 0.44], [cx, g + 0.5, -cy, 0.33], [cx, g + 0.95, -cy, 0.33], [cx, g + 1.3, -cy, 0.2]], bark, { sides: 12, ground: g });
      return whole();
    }
    const heap = (world.heaps ?? []).find((e) => Math.hypot(e.at[0] - cx, e.at[1] - cy) < 1);
    if (heap) {
      // One leaning trunk, and a limb up into each of the great masses of leaves.
      const [u, v] = heap.lean, stem = (t) => [cx + u * t ** 1.2, g + heap.fork * t, -cy - v * t ** 1.2], top = stem(1);
      const sooty = palette.bark.clone().lerp(new THREE.Color("#2f2a26"), 0.85);
      b.tube([[cx, g - 0.4, -cy, r * 2.4], [cx, g + 0.08, -cy, r * 1.75], [...stem(0.12), r * 1.25], [...stem(0.35), r * 1.02], [...stem(0.7), r * 0.94], [...top, r * 0.98]], sooty, { sides: 12, ground: g });
      for (const [mx, my, mz, mr] of heap.masses.slice(0, heap.limbs)) { const dx = mx - top[0], dz = -my - top[2], from = stem(0.86 + 0.14 * rnd()); tips.push((([a, h, c]) => [a, -c, h])(bough(from, Math.atan2(dz, dx), Math.hypot(dx, dz), g + mz + mr * 0.2 - from[1], r * (0.34 + 0.09 * mr), 2, (rnd() - 0.5) * 2.6, [1.05, 0.85], sooty))); }
      return whole();
    }
    if (kind === 9) {
      // A cedar: one stem to the top, and boughs held out level in tiers.
      b.tube([[cx, g - 0.4, -cy, r * 1.6], [cx, g + height * 0.5, -cy, r * 0.8], [cx, g + height * 0.96, -cy, 0.04]], bark, { ground: g });
      for (let k = 0; k < 26; k++) { const t = 0.14 + 0.78 * (k / 26); bough([cx, g + height * t, -cy], k * 2.4 + rnd(), spread * (1.02 - 0.86 * t) * (0.8 + 0.3 * rnd()), 0.35 - 0.3 * rnd(), r * 0.3 * (1.1 - t), 1); }
      return whole();
    }
    if (kind === 11) {
      // A weeping tree that leans: a bare trunk to a swollen elbow, a few twisted limbs, and twigs hanging from all of them.
      const up = height * 0.5, stem = (k) => [cx + 0.2 * k, g + up * k, -cy - 0.3 * k - 1.7 * k ** 4], elbow = stem(1);
      b.tube([[cx, g - 0.4, -cy, 0.62], [cx, g + 0.15, -cy, 0.44], [...stem(0.35), 0.34], [...stem(0.62), 0.33], [...stem(0.84), 0.42], [...elbow, 0.28]], bark, { sides: 11, ground: g });
      const hang = ([u, v, q], a, l, n) => { for (let i = 0; i < n; i++) { const e = a + (rnd() - 0.5) * 2.6, o = 0.25 + 0.5 * rnd(), d = l * (0.55 + 0.6 * rnd()), at = (t, w) => [u + Math.cos(e) * o * t, v + 0.18 * Math.sin(t * 3.14) - w * d, q + Math.sin(e) * o * t]; b.tube([[u, v, q, 0.014], [...at(0.6, 0.08), 0.011], [...at(1, 0.5), 0.008], [...at(1.05, 1), 0.004]], bark, { sides: 3, ground: g }); } };
      for (const [k, a, out, rise, thick] of [[0.66, 1.45, 4.6, 1.4, 0.2], [0.8, 1.1, 3.8, 3.4, 0.2], [0.95, -1.9, 2.2, 1.6, 0.17], [1, -0.7, 3.2, 3, 0.16], [1, 0.9, 3.6, 3.6, 0.17], [1, 2.6, 3.2, 2.8, 0.15], [0.95, 3.6, 2.2, 1.8, 0.13]]) {
        let at = k === 1 ? elbow : stem(k), turn = a; const line = [[...at, thick]], lift = rise / 5;
        for (let i = 1; i <= 6; i++) { turn += (rnd() - 0.5) * 1.3; at = [at[0] + Math.cos(turn) * (out / 6), at[1] + lift * (1.9 - i * 0.55) + (rnd() - 0.5) * 0.25, at[2] + Math.sin(turn) * (out / 6)]; line.push([...at, Math.max(0.02, thick * (1 - i * 0.14))]); hang(at, turn, 0.9 + i * 0.22, 7); if (i === 3) { const side = turn + (rnd() > 0.5 ? 1 : -1), tip = [at[0] + Math.cos(side) * 1.1, at[1] + 0.35, at[2] + Math.sin(side) * 1.1]; b.tube([[...at, thick * 0.4], [(at[0] + tip[0]) / 2, tip[1] + 0.15, (at[2] + tip[2]) / 2, thick * 0.3], [...tip, 0.015]], bark, { sides: 5, ground: g }); hang(tip, side, 1.4, 7); hang([(at[0] + tip[0]) / 2, tip[1] + 0.15, (at[2] + tip[2]) / 2], side, 1.3, 6); } }
        b.tube(line, bark, { sides: 6, ground: g });
      }
      return whole();
    }
    const lean = [(rnd() - 0.5) * 0.09 * height, (rnd() - 0.5) * 0.09 * height], p = (t) => [cx + lean[0] * t * t, g + fork * t, -cy + lean[1] * t * t];
    if (kind === 8) {
      // Swollen at the foot and lumpy all the way up, where branches were taken off.
      const lumps = Array.from({ length: 9 }, (_, i) => { const t = 0.1 + i * 0.1; return [...p(t), r * (1.2 - 0.4 * t) * (1 + (i % 2 ? 0.13 : -0.03) * (1.2 - t))]; });
      b.tube([[cx, g - 0.4, -cy, r * 2.2], [cx, g + 0.1, -cy, r * 1.7], [cx, g + 0.35, -cy, r * 1.3], ...lumps, [...p(1), r * 0.8]], bark, { sides: 11, ground: g });
      for (let i = 0; i < 11; i++) { const t = 0.08 + 0.075 * i, a = i * 2.4 + rnd(), [u, v, q] = p(t), d = r * (1.02 - 0.38 * t), size = r * (0.32 + 0.2 * rnd()); b.add(new THREE.SphereGeometry(1, 8, 6), bark, new THREE.Matrix4().makeScale(size, size * 0.75, size).setPosition(u + Math.cos(a) * d, v, q + Math.sin(a) * d)); }
    }
    else if (old) b.tube([[cx, g - 0.4, -cy, 1.05], [cx, g + 0.1, -cy, 0.82], [cx, g + 0.5, -cy, 0.66], [...p(0.4), 0.6], [...p(0.55), 0.68], [...p(0.8), 0.5], [...p(1), 0.52]], bark, { sides: 14, ground: g });
    else b.tube([[cx, g - 0.4, -cy, r * 1.9], [cx, g + 0.12, -cy, r * 1.45], [...p(0.16), r * 1.05], [...p(0.55), r * 0.92], [...p(1), r * 0.86]], bark, { ground: g });
    // Burrs: knots the size of a fist, or of a head, with a few shoots out of each.
    if (lime) for (let k = 0; k < 26; k++) {
      const t = 0.14 + 0.9 * rnd(), a = rnd() * 6.283, size = 0.05 + 0.1 * rnd() ** 2, [x, y0, z0] = p(t), out = r * 0.95, c = [x + Math.cos(a) * out, y0, z0 + Math.sin(a) * out];
      b.add(new THREE.SphereGeometry(1, 6, 4), bark, new THREE.Matrix4().makeScale(size, size * 1.3, size).setPosition(...c), g);
      for (let q = 0; q < 2; q++) { const s = a + (rnd() - 0.5) * 1.6, l = 0.15 + 0.3 * rnd(); b.tube([[...c, 0.012], [c[0] + Math.cos(s) * l, c[1] + l * 0.9, c[2] + Math.sin(s) * l, 0.004]], bark, { sides: 3, ground: g }); }
    }
    // The limbs climb, wander and divide, each part as thick as what it carries, and turn back where the crown ends:
    // `wide` metres from the trunk, and round.
    const top = p(1), wide = Math.max(1.2, spread * (lime ? 0.72 : 1)), low = g + fork * 0.8, tall = g + height - low;
    const out = ([u, v, q]) => Math.hypot((u - top[0]) / wide, (q - top[2]) / wide, (v - low - tall * 0.49) / (tall * 0.47));
    const wander = vase ? 0.12 : 0.24, turnBy = ([u, v, q], a, e) => { const flat = Math.hypot(u, q) || 1e-3, side = [-q / flat, 0, u / flat], over = [-u * v / flat, flat, -q * v / flat]; return [u, v, q].map((n, i) => n * Math.cos(e) + (side[i] * Math.cos(a) + over[i] * Math.sin(a)) * Math.sin(e)); };
    const grow = (from, way, thick, long, deep) => {
      const line = [[...from, thick]], steps = deep > 2 ? 5 : 3;
      let at = from, dir = way;
      for (let i = 1; i <= steps; i++) {
        const past = Math.max(0, out(at) - 0.75) * 1.1, pull = [top[0] - at[0], low + tall * 0.5 - at[1], top[2] - at[2]], far1 = Math.hypot(...pull) || 1;
        dir = dir.map((n, k) => n + (rnd() - 0.5) * 2 * wander + (pull[k] / far1) * past + (k === 1 ? 0.07 : 0));
        const l = Math.hypot(...dir); dir = dir.map((n) => n / l);
        at = at.map((n, k) => n + (dir[k] * long) / steps);
        line.push([...at, Math.max(0.005, thick * (1 - 0.32 * (i / steps)))]);
        if (out(at) > 0.96) { deep = 0; break; }
      }
      b.tube(line, bark, { sides: thick > 0.1 ? 8 : thick > 0.035 ? 5 : 3, ground: g });
      if (deep && thick > 0.008) {
        const a = rnd() * 6.283, end = thick * 0.68;
        grow(at, turnBy(dir, a, 0.25 + 0.25 * rnd()), end * 0.86, long * (0.72 + 0.14 * rnd()), deep - 1);
        grow(at, turnBy(dir, a + 3.14 + (rnd() - 0.5), 0.45 + 0.4 * rnd()), end * 0.68, long * (0.6 + 0.16 * rnd()), deep - 1);
        const k = 1 + Math.floor(rnd() * (steps - 1)), [u, v, q, thin] = line[k];
        if (rnd() < 0.75) grow([u, v, q], turnBy(way, rnd() * 6.283, 0.7 + 0.4 * rnd()), thin * 0.42, long * 0.55, deep - 1);
      }
      return at;
    };
    const limbs = vase ? 6 : old ? 4 : 3 + Math.floor(rnd() * 2), turn = rnd() * 6.283, stem = old ? 0.46 : r * 0.86;
    for (let k = 0; k < limbs; k++) {
      const a = turn + (k / limbs) * 6.283 + (rnd() - 0.5) * 0.8, rise = vase ? 1.15 : k ? 0.6 + 0.35 * rnd() : 1.2, reach = Math.min(wide / Math.cos(rise) , tall / Math.sin(rise)) * 0.4 * (0.85 + 0.3 * rnd());
      const [tx, ty, tz] = grow([top[0], top[1] - 0.12, top[2]], [Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise)], stem * (vase ? 0.5 : k ? 0.62 : 0.74), reach, 5);
      tips.push([tx, -tz, ty]);
    }
    return whole();
  }

  const group = new THREE.Group(), tips = [], standing = new Map(), perched = { x: Infinity, y: Infinity };
  group.add(close, far);
  // A twig of each that is never seen, so that their colours are mixed before the first tree is grown.
  for (const material of [whole, going]) { const twig = builder(); twig.tube([[0, -9, 0, 0.01], [0, -8, 0, 0.01]], palette.bark, { sides: 3, ground: -9 }); group.add(Object.assign(new THREE.Mesh(twig.geometry(), material), { visible: false })); }
  /** Grows up to `work` of the trees near (x, y), and forgets those left behind. */
  function plant(x, y, work = Infinity) {
    let changed = false, left = 0;
    const wanted = trees.map((tree, i) => [Math.hypot(tree[0] + 0.5 - x, tree[1] + 0.5 - y), i]).filter(([d, i]) => d < READY && !standing.has(i)).sort(([a], [b]) => a - b);
    left = wanted.length - work;
    for (const [, i] of wanted.slice(0, work)) {
      const tree = grown(trees[i]), mesh = new THREE.Mesh(letGo(tree.geometry), whole);
      mesh.matrixAutoUpdate = false;
      tree.geometry.boundingSphere.radius += 2; // the wind takes it over
      close.add(mesh);
      standing.set(i, { ...tree, mesh });
      changed = true;
    }
    for (const [i, { mesh }] of standing) if (Math.hypot(trees[i][0] + 0.5 - x, trees[i][1] + 0.5 - y) > GONE) { mesh.removeFromParent(); mesh.geometry.dispose(); standing.delete(i); changed = true; }
    if (changed || x !== perched.x || y !== perched.y) { Object.assign(perched, { x, y }); tips.length = 0; for (const [i, tree] of standing) if (Math.hypot(trees[i][0] + 0.5 - x, trees[i][1] + 0.5 - y) < GROWN.to) tips.push(...tree.tips); }
    return left > 0;
  }
  return {
    group,
    /** All of them, with no more than their greatest limbs. */
    stand: far,
    /** The ends of the limbs round about, [east, north, height], where something could perch. */
    tips,
    /** Every trunk that is drawn, as [east, north, how thick it is at the height of a knee]. */
    stems: trees.map(([x, y, height, , , kind]) => [x + 0.5, y + 0.5, kind === 7 || kind === 10 ? 0.67 : kind === 3 ? 0.36 : kind === 5 ? 0.2 : Math.max(0.13, Math.min(0.55, height / 40)) * (kind === 9 ? 1.6 : 1.3)]),
    settle(x, y) { plant(x, y); },
    /** The same in parts. */
    parts: (x, y) => [() => plant(x, y, 1)],
    /** Takes them along with somebody on foot, growing no more than one tree at a time. */
    follow(x, y) { plant(x, y, 1); },
    /** Chooses how much of each tree to draw from where the camera is. */
    watch(eye) {
      for (const [i, tree] of standing) {
        const d = Math.hypot(trees[i][0] + 0.5 - eye.x, trees[i][1] + 0.5 + eye.z);
        tree.geometry.setDrawRange(0, down(tree, Math.max(0, d)));
        // Nothing is left out short of half way over the stretch, and a tree is some metres wide.
        tree.mesh.material = d > (GROWN.from + GROWN.to) / 2 - 12 || plate.uLaidOn.value < 1 || plate.uEyeUp.value > 4 || plate.uWayOn.value > 0 ? going : whole;
      }
    },
  };
}
