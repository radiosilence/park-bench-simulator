// What a chicken shop and an all night grocer put out to be seen: painted boards of food, a bird, flags, stalls of fruit,
// a moped, menus behind the glass, and the light they lay on the pavement after dark.
import * as THREE from "three";
import { swung } from "./lived.js";

const c = (hex) => new THREE.Color(hex), STEP = 0.012; // metres between one layer of paint and the next
const RED = c("#c8302a"), WHITE = c("#f3efe4"), BLACK = c("#2b3238"), CRUST = c("#d9a45c"), CHEESE = c("#f0c04a"), CRISP = c("#c9762f"), DARK = c("#9a4f24"), LEAF = c("#6f9f42"), MEAT = c("#5f3626"), STEEL = c("#8d979a");

/** Paints flat shapes on a face: `put(u, v, d)` gives a point `u` along, `v` up and `d` out of it. */
export function painter(b, put, normal, base = 0) {
  const layer = (n, d) => d + n * STEP;
  const area = (points, colour, d) => { for (let i = 1; i + 1 < points.length; i += 2) { const four = [points[0], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]; b.quad(...four.map(([u, v]) => put(u, v, d)), colour, base, normal); } };
  const disc = (u, v, r, s, colour, d, from = 0, to = 2, sides = 12) => area(Array.from({ length: sides + (to - from < 2 ? 1 : 0) }, (_, i) => { const a = (from + ((to - from) * i) / sides) * Math.PI; return [u + Math.cos(a) * r, v + Math.sin(a) * s]; }), colour, d);
  return { area, disc, layer };
}

/** Each fits a square whose side is 1, about its middle. */
const FOOD = {
  pizza: ({ disc }, at) => { disc(...at(0, 0, 0.48, 0.42), CRUST, 0); disc(...at(0, 0, 0.4, 0.34), CHEESE, 1); for (const [x, y] of [[-0.2, 0.1], [0.05, 0.2], [0.22, 0.04], [-0.05, -0.05], [-0.18, -0.16], [0.12, -0.19]]) disc(...at(x, y, 0.075, 0.065), RED, 2, 0, 2, 6); },
  burger: ({ disc, area }, at) => { const band = (w, y0, y1, colour, n) => { const [u, v, r, s] = at(0, y0, w, y1 - y0); area([[u - r, v], [u + r, v], [u + r, v + s], [u - r, v + s]], colour, n); }; band(0.38, -0.36, -0.2, CRUST, 0); band(0.44, -0.2, -0.04, MEAT, 0); band(0.42, -0.07, 0.02, CHEESE, 1); band(0.46, 0.0, 0.08, LEAF, 0); disc(...at(0, 0.07, 0.42, 0.34), CRUST, 1, 0, 1, 8); },
  wings: ({ disc }, at) => { for (const [x, y, r, s, k] of [[-0.24, -0.14, 0.2, 0.15, 0], [0.22, -0.16, 0.21, 0.15, 1], [0, -0.06, 0.2, 0.17, 0], [-0.13, 0.13, 0.19, 0.15, 1], [0.16, 0.14, 0.18, 0.15, 0]]) { disc(...at(x, y, r, s), k ? DARK : CRISP, k, 0, 2, 8); disc(...at(x - 0.04, y + 0.05, r * 0.5, s * 0.4), k ? CRISP : CRUST, k + 1, 0, 2, 6); } },
  chips: ({ area }, at) => { const p = (x, y) => at(x, y, 0, 0).slice(0, 2); for (let i = 0; i < 6; i++) { const x = -0.24 + i * 0.085, t = 0.3 + 0.12 * ((i * 5) % 3) / 2; area([p(x, -0.1), p(x + 0.06, -0.1), p(x + 0.06 + (i - 2.5) * 0.02, t), p(x + (i - 2.5) * 0.02, t)], i % 2 ? CHEESE : CRUST, i % 2); } area([p(-0.22, -0.42), p(0.22, -0.42), p(0.3, 0.08), p(-0.3, 0.08)], RED, 2); },
  cup: ({ area }, at) => { const p = (x, y) => at(x, y, 0, 0).slice(0, 2); area([p(0.02, 0.2), p(0.07, 0.2), p(0.13, 0.45), p(0.08, 0.45)], WHITE, 0); area([p(-0.16, -0.42), p(0.16, -0.42), p(0.22, 0.2), p(-0.22, 0.2)], RED, 1); area([p(-0.19, -0.15), p(0.19, -0.15), p(0.2, 0.0), p(-0.2, 0.0)], WHITE, 2); area([p(-0.25, 0.18), p(0.25, 0.18), p(0.25, 0.25), p(-0.25, 0.25)], WHITE, 2); },
  fruit: ({ disc }, at) => { for (const [x, y, k] of [[-0.25, -0.1, 0], [0.02, -0.14, 1], [0.27, -0.1, 2], [-0.12, 0.13, 2], [0.15, 0.13, 0]]) disc(...at(x, y, 0.18, 0.17), [c("#d98a3a"), c("#8fa648"), c("#c94c3c")][k], k, 0, 2, 8); },
  parcels: ({ area }, at) => { const HUES = ["#d4302c", "#2f5fb0", "#f0c23a", "#6a3f96", "#3f9a5a", "#e8762a"].map(c); for (let i = 0; i < 16; i++) { const v = (n) => { const s = Math.sin((i + 1) * n) * 43758.5; return s - Math.floor(s); }, [x, y, w, h] = at(v(12.9) * 0.76 - 0.38, v(78.2) * 0.7 - 0.35, 0.07 + v(37.7) * 0.06, 0.06 + v(93.9) * 0.09), t = v(5.1) - 0.5, r = (a, e) => [x + a * w * Math.cos(t) - e * h * Math.sin(t), y + a * w * Math.sin(t) + e * h * Math.cos(t)]; area([r(-1, -1), r(1, -1), r(1, 1), r(-1, 1)], HUES[i % 6], i % 3); area([r(-0.8, -0.1), r(0.8, -0.1), r(0.8, 0.35), r(-0.8, 0.35)], i % 2 ? WHITE : CHEESE, (i % 3) + 1); } },
};
/** Pictures of food in a row, or in rows of `across`, in a space that starts at `u0`, `v0`. */
export function menu(b, put, normal, food, [u0, v0, wide, high], d, { across = food.length, base = 0 } = {}) {
  const down = Math.ceil(food.length / across), w = wide / across, h = high / down, size = Math.min(w, h) * 0.94, { area, disc } = painter(b, put, normal, base);
  food.forEach((what, i) => { const u = u0 + ((i % across) + 0.5) * w, v = v0 + high - (Math.floor(i / across) + 0.5) * h, at = (x, y, r, s) => [u + x * size, v + y * size, r * size, s * size]; FOOD[what]({ area: (p, colour, n) => area(p, colour, d + n * STEP), disc: (x, y, r, s, colour, n, ...arc) => disc(x, y, r, s, colour, d + n * STEP, ...arc) }, at); });
}

/** A cockerel in white with his chest out, `size` metres tall, looking to the right. */
export function bird(b, put, normal, u, v, size, d, base = 0) {
  const { area, disc } = painter(b, put, normal, base), p = (...points) => points.map(([x, y]) => [u + x * size, v + y * size]), o = (x, y, r, s, colour, n, ...arc) => disc(u + x * size, v + y * size, r * size, s * size, colour, d + n * STEP, ...arc);
  area(p([-0.12, -0.16], [-0.36, 0.0], [-0.5, 0.26], [-0.34, 0.18], [-0.36, 0.36], [-0.2, 0.2], [-0.04, 0.02]), WHITE, d); // his tail
  o(0, -0.1, 0.24, 0.24, WHITE, 1); area(p([0.02, -0.02], [0.24, -0.08], [0.24, 0.3], [0.08, 0.3]), WHITE, d + STEP); o(0.16, 0.31, 0.12, 0.11, WHITE, 2);
  for (const [x, y] of [[0.08, 0.43], [0.16, 0.46], [0.24, 0.42]]) o(x, y, 0.045, 0.065, RED, 1, 0, 2, 6);
  area(p([0.27, 0.35], [0.4, 0.3], [0.27, 0.26]), CHEESE, d + STEP); o(0.26, 0.2, 0.035, 0.06, RED, 3, 0, 2, 6); o(0.19, 0.34, 0.018, 0.022, BLACK, 3, 0, 2, 6);
  o(-0.05, -0.1, 0.14, 0.1, c("#d9d3c4"), 2, 1, 2, 8);
  for (const x of [-0.07, 0.07]) { area(p([x - 0.018, -0.46], [x + 0.018, -0.46], [x + 0.018, -0.31], [x - 0.018, -0.31]), CHEESE, d); area(p([x - 0.05, -0.49], [x + 0.09, -0.49], [x + 0.09, -0.455], [x - 0.05, -0.455]), CHEESE, d); }
}

const at = (m) => { const p = new THREE.Vector3(); return (u, v, w) => p.set(u, v, w).applyMatrix4(m).toArray(); };
const box = (b, x, y, z, sx, sy, sz, colour, m, base) => b.add(new THREE.BoxGeometry(sx, sy, sz), colour, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), base);
const side = (m, turn) => m.clone().multiply(new THREE.Matrix4().makeRotationY(turn));

/** What stands on the pavement before such a shop. Like the rest of the street they look along -z. */
export const OUTSIDE = {
  /** A tall thin flag bent like a feather, on both sides of which is food. `up` is where its foot is, and `lean` how far it hangs out. */
  feather: (b, m, { up = 0, tall = 3.2, on = "#c8302a", food = [], tilt = 0 }) => {
    const put0 = at(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, up, 0)).multiply(new THREE.Matrix4().makeRotationZ(tilt))), n = 9, edge = (t) => 0.62 * Math.min(1, (1 - t) * 5) ** 0.5 * (0.72 + 0.28 * t);
    b.tube(Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [...put0(-0.02 + 0.62 * Math.max(0, t - 0.82) ** 1.6 * 4, t * tall * (1 - 0.02 * t), 0), 0.013]; }), BLACK, { sides: 4 });
    for (const s of [-1, 1]) {
      const put = (u, v, d = 0) => put0(u, v, -s * (0.008 + d)), foot = 0.24;
      for (let i = 0; i < n; i++) { const [t, q] = [i / n, (i + 1) / n], h = (k) => (foot + (1 - foot) * k) * tall * 0.98; b.quad(put(0, h(t)), put(edge(t), h(t)), put(edge(q), h(q)), put(0, h(q)), c(i === 0 || i === n - 1 ? "#24272b" : on)); }
      menu(b, put, undefined, food, [0.03, tall * 0.34, 0.44, tall * 0.5], 0.012, { across: 1 });
    }
  },
  /** A lean-to on legs, out by the kerb, with a picture of dinner on both sides of it. */
  hut: (b, m, { wide = 1.6, food = [], roof = "#3a3f43", low = 0 }) => {
    const tall = low ? 1.18 : 1.3;
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(b, (x * wide) / 2, tall / 2, z * 0.42, 0.09, tall + 0.1, 0.09, RED, m);
    box(b, 0, 0.7, 0, wide - 0.08, 0.92, 0.8, WHITE, m); for (const v of [0.22, 1.18]) box(b, 0, v, 0, wide, 0.05, 0.88, RED, m);
    if (low) box(b, 0, tall + 0.05, 0, wide + 0.06, 0.05, 0.98, WHITE, m); else for (const s of [0, Math.PI]) { const p = at(side(m, s)); b.quad(p(wide / 2 + 0.1, 1.24, -0.56), p(-wide / 2 - 0.1, 1.24, -0.56), p(-wide / 2 - 0.1, 1.85, 0), p(wide / 2 + 0.1, 1.85, 0), c(roof)); for (let k = 1; k < 4; k++) { const [y, z] = [1.24 + 0.1525 * k, -0.56 + 0.14 * k]; b.quad(p(wide / 2 + 0.1, y - 0.02, z - 0.03), p(-wide / 2 - 0.1, y - 0.02, z - 0.03), p(-wide / 2 - 0.1, y + 0.012, z - 0.022), p(wide / 2 + 0.1, y + 0.012, z - 0.022), BLACK); } b.tri(p(wide / 2 + 0.02, 1.26, -0.44), p(wide / 2 + 0.02, 1.26, 0.44), p(wide / 2 + 0.02, 1.82, 0), RED); }
    for (const s of [0, Math.PI]) { const p = at(side(m, s)); menu(b, (u, v, d) => p(-u, v, -0.405 - d), undefined, food, [-wide / 2 + 0.1, 0.27, wide - 0.2, 0.86], 0.012, { across: Math.ceil(food.length / 2) }); }
  },
  /** A small motorbike with a box on the back for other people's dinners. */
  moped: (b, m, { on = "#30363a", box: chest = "#2b2f33" }) => {
    const paint = c(on), rod = (points, r, colour, sides = 6) => { const p = at(m); b.tube(points.map((q) => [...p(...q), r]), colour, { sides }); };
    for (const z of [-0.64, 0.6]) { b.add(new THREE.TorusGeometry(0.2, 0.055, 6, 16).rotateY(Math.PI / 2), BLACK, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.25, z))); b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10).rotateZ(Math.PI / 2), STEEL, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.25, z))); }
    rod([[0, 0.25, -0.64], [0, 0.62, -0.5], [0, 1.02, -0.36]], 0.03, STEEL); rod([[-0.32, 1.04, -0.3], [0, 1.02, -0.36], [0.32, 1.04, -0.3]], 0.018, BLACK);
    box(b, 0, 0.7, -0.45, 0.34, 0.5, 0.1, paint, m); box(b, 0, 0.92, -0.45, 0.24, 0.16, 0.16, paint, m); box(b, 0, 0.93, -0.54, 0.13, 0.1, 0.02, WHITE, m); box(b, 0, 0.3, -0.12, 0.3, 0.06, 0.52, BLACK, m);
    box(b, 0, 0.5, 0.36, 0.28, 0.34, 0.6, paint, m); box(b, 0, 0.71, 0.32, 0.27, 0.09, 0.66, BLACK, m); box(b, 0, 0.6, 0.72, 0.16, 0.08, 0.05, RED, m); box(b, 0, 1.02, 0.62, 0.46, 0.46, 0.46, c(chest), m); box(b, 0, 1.26, 0.62, 0.48, 0.04, 0.48, BLACK, m); box(b, 0, 0.47, -0.71, 0.13, 0.04, 0.3, paint, m);
    for (const x of [-1, 1]) rod([[x * 0.32, 1.06, -0.3], [x * 0.36, 1.2, -0.34]], 0.008, BLACK, 4); for (const x of [-1, 1]) box(b, x * 0.37, 1.23, -0.35, 0.1, 0.07, 0.02, BLACK, m);
  },
  /** An awning on posts with crates in steps under it, `wide` along the shop and `deep` out from it, closed at its left end. The shop is behind. */
  stall: (b, m, { wide, deep, on = "#2f3337" }) => {
    const p = at(m), CLOTH = c(on), DIM = CLOTH.clone().multiplyScalar(0.8), hi = 3.05, lo = 2.6, HUES = ["#d98a3a", "#8fa648", "#c94c3c", "#e6c04a", "#5f8f3f", "#a8485a", "#d9713a", "#b9c46a", "#7a5a8a"].map(c), v = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    const [l, r] = [wide / 2, -wide / 2]; // it looks along -z, so its left as you face it is at +x
    b.quad(p(l, lo, -deep), p(r, lo, -deep), p(r, hi, 0), p(l, hi, 0), CLOTH); b.quad(p(l, hi - 0.03, 0), p(r, hi - 0.03, 0), p(r, lo - 0.03, -deep), p(l, lo - 0.03, -deep), DIM);
    const folds = Math.max(2, Math.round(wide / 0.45)); b.loosely(swung(m, (x, y) => { const low = Math.max(0, lo + 0.01 - y); return [0, 0.16 * low, -0.36 * low, x * 0.38]; }), () => { for (let i = 0; i < folds; i++) box(b, ((i + 0.5) / folds - 0.5) * wide, lo - 0.14, -deep, wide / folds, 0.3, 0.05, CLOTH, m); }); box(b, l, 1.3, -deep / 2, 0.06, 2.6, deep, c("#26292c"), m); for (const x of [l, 0.1 * wide, r]) box(b, x, 1.3, -deep + 0.05, 0.08, 2.6, 0.08, DIM, m);
    // Bills stuck on the outside of the end.
    for (let k = 0; k < 6; k++) { const z = -deep * (0.18 + 0.32 * (k % 3)), y = 1.0 + 0.75 * (k > 2) + 0.2 * v(k); box(b, l + 0.035, y, z, 0.012, 0.36 + 0.2 * v(k + 9), 0.34, [CHEESE, WHITE, LEAF, WHITE, RED, CHEESE][k], m); }
    // Lamps under the cloth, and crates in three steps on either side of the way in.
    for (const x of [-0.3, 0.3]) box(b, x * wide, lo + 0.1, -deep * 0.55, 0.9, 0.05, 0.1, c("#fff3d0"), m, -2);
    const bank = (x0, x1) => { const many = Math.max(1, Math.round((x1 - x0) / 0.44)), w = (x1 - x0) / many; for (let s = 0; s < 4; s++) { const y = 0.42 + s * 0.27, z = -deep + 0.42 + s * 0.42; box(b, (x0 + x1) / 2, y / 2, z, x1 - x0, y, 0.42, s ? c("#6a5a48") : c("#8f9a94"), m); for (let k = 0; k < many; k++) { const x = x0 + (k + 0.5) * w, seed = k * 7 + s * 31 + x0 * 5, hue = HUES[Math.floor(v(seed) * HUES.length)]; box(b, x, y + 0.06, z, w - 0.05, 0.12, 0.38, c(k % 2 ? "#b39a72" : "#4f7f5a"), m); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.add(new THREE.SphereGeometry(1, 5, 3), hue.clone().multiplyScalar(0.88 + 0.24 * v(seed + i * 3 + j)), m.clone().multiply(new THREE.Matrix4().makeTranslation(x + (i - 1) * (w * 0.27), y + 0.14 + 0.025 * v(seed + i), z + (j - 0.5) * 0.17)).scale(new THREE.Vector3(w * 0.16, 0.075, 0.09))); } } };
    bank(-wide / 2 + 0.12, -wide * 0.12); bank(wide * 0.2, wide / 2 - 0.12);
  },
  /** The corner of a showroom of the thirties: a round turret with a half dome behind a balcony. */
  turret: (b, m, { high, r = 1.5, on, dark, board }) => {
    const WALL = c(on), drum = (r0, r1, y0, y1, colour, sides = 18) => b.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1), colour, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, (y0 + y1) / 2, 0)));
    drum(r, r, -0.4, 3.1, c(dark)); drum(r + 0.12, r + 0.12, 2.9, 3.8, c(board)); drum(r + 0.14, r + 0.14, 3.8, 3.92, CHEESE); drum(r, r, 3.9, high, WALL); drum(r + 0.14, r + 0.14, high - 0.75, high - 0.55, WALL); drum(r + 0.12, r + 0.12, high - 0.1, high + 0.08, WALL);
    b.add(new THREE.SphereGeometry(r * 0.94, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), WALL.clone().multiplyScalar(0.93), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, high + 0.08, 0))); drum(0.12, 0.05, high + r * 0.94, high + r * 0.94 + 0.5, WALL, 6);
    for (let k = 0; k < 5; k++) { const a = -1.1 + k * 0.55, q = side(m, a); box(b, 0, (4.3 + high - 1.1) / 2, -r - 0.01, 0.42, high - 5.6, 0.04, c("#7d8f98"), q); }
  },
};

/** Where the light of a shop falls on the pavement after dark: a pool before each that has a `glow`, deepest by the door. */
export function createGlow(world, plate, ground) {
  const position = [], hue = [], strong = [];
  for (const { wall: [ax, ay, bx, by], glow } of world.shops) if (glow) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, colour = c(glow), rows = [[0, 0.06, 1], [1.4, 0, 0.72], [3.2, -0.08, 0.34], [5.4, -0.18, 0]], n = 6;
    const point = (r, i) => { const [d, inset, power] = rows[r], t = i / n, s = l * (inset + (1 - 2 * inset) * t), x = ax + dx * s + dy * (d + 0.1), y = ay + dy * s - dx * (d + 0.1); return [[x, ground(x, y) + 0.06, -y], power * Math.min(1, 4 * Math.min(t, 1 - t) + 0.05)]; };
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) for (const [q, k] of [[r, i], [r + 1, i], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r, i + 1]]) { const [p, power] = point(q, k); position.push(...p); hue.push(colour.r, colour.g, colour.b); strong.push(power); }
  }
  if (!position.length) return null;
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [["position", position, 3], ["hue", hue, 3], ["strong", strong, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uDusk: plate.uDusk, uLamps: plate.uLamps }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60,
    vertexShader: "attribute vec3 hue; attribute float strong; varying vec4 vLight; void main() { vLight = vec4(hue, strong); gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }",
    fragmentShader: "uniform float uDusk, uLamps; varying vec4 vLight; void main() { gl_FragColor = vec4(vLight.rgb, vLight.a * uDusk * (1.0 - uLamps) * 0.46); }",
  }));
  mesh.renderOrder = 1;
  return mesh;
}
