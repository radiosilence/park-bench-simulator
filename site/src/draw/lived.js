// What people leave, tie, put up and dig along the high street. sim/lived.js says what is there. Things that are there all day are in one piece with the rest of the
// street, and those that come and go are in one more, of which only what is out is drawn.
import * as THREE from "three";
import { builder } from "./solids.js";
import { boards } from "./letters.js";
import { down, ordered } from "./cells.js";
import { comersOf, facesOf, FORMS, inWay, outAt } from "../sim/lived.js";
import { takenAt } from "../sim/refuse.js";
import { lifts } from "../sim/solid.js";

const c = (hex) => new THREE.Color(hex), BLACK = c("#2b3238"), WHITE = c("#f1ede2"), STEEL = c("#8d979a"), ORANGE = c("#e2703a"), WOOD = ["#b39a72", "#a68c66", "#c4ac80"].map(c), CARD = ["#b08a5c", "#bd9868", "#a37d50"].map(c), SOAKED = ["#80613f", "#8a6a46", "#735637"].map(c);
const SHOWN = -8; // in place of the ground's height: lit after dark, as in vehicles.js
const chance = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, UP = [0, 1, 0];

/** Tools for a thing that is drawn by the matrix `m`: it stands at the origin and looks along -z. */
export function tools(b, m) {
  const v = new THREE.Vector3(), one = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = (p) => v.set(...p).applyMatrix4(m).toArray();
  const put = (g, [x, y, z], colour, [rx, ry, rz] = [0, 0, 0], base = 0) => b.add(g, colour, one.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)).premultiply(m), base);
  return {
    at, put,
    box: (x, y, z, sx, sy, sz, colour, turn, base) => put(new THREE.BoxGeometry(sx, sy, sz), [x, y, z], colour, turn, base),
    rod: (p, r, colour, sides = 4) => b.tube(p.map((k) => [...at(k), r]), colour, { sides }),
    quad: (p, colour, n) => b.quad(...p.map(at), colour, 0, n),
    /** Words on a face `z` in front of the middle, read by whoever looks at it, `h` metres up, `wide` at the most. `turned` for the other side. */
    words: (list, h, z, wide, tall, colour, turned = 0) => { const step = tall / list.length, s = turned ? -1 : 1; list.forEach((text, i) => { const size = Math.min(step * 0.68, wide / boards(text, 1, { solid: 0.86 }).width), { boards: four, width } = boards(text, size, { solid: 0.86 }), up = h + tall / 2 - (i + 0.5) * step - size / 2; for (const k of four) b.quad(...k.map(([u, w]) => at([s * (width / 2 - u), up + w, s * z])), Array.isArray(colour) ? colour[i] : colour); }); },
  };
}
/**
 * How the wind moves a thing that is drawn by the matrix `m`, for `loosely` of draw/solids.js: `gives(x, y, z)` says it for a corner in the thing's own
 * directions, as metres each way at the hardest, and where in its swing it is.
 */
export function swung(m, gives) {
  const back = m.clone().invert(), p = new THREE.Vector3(), spin = new THREE.Matrix4().extractRotation(m), own = m.elements[12] * 0.37 + m.elements[14] * 0.53;
  return (...at) => { p.set(...at).applyMatrix4(back); const [x, y, z, turn = 0] = gives(p.x, p.y, p.z); p.set(x, y, z).applyMatrix4(spin); return [p.x, p.y, p.z, own + turn]; };
}
/** What of the street the wind has hold of, and how. A board rocks on its feet, a panel shakes on its post, and whatever is tied or lies about lifts at the end that is free. */
export const LOOSE = {
  menu: () => (x, y) => [0, 0, 0.035 * y],
  bags: () => (x, y, z) => { const k = Math.max(0, y - 0.1); return [0.11 * k, 0.03 * k, 0.09 * k, x * 0.5 + z * 0.4]; },
  card: () => (x, y, z) => [0.09 * y, 0, 0.05 * y, z],
  torn: () => (x, y, z) => [0.03 * chance(x * 9 + z), 0.045 * chance(x * 31 + z * 17), 0, x + z],
  umbrella: () => (x, y) => [0.04 * y, 0.12 * y, 0.16 * y],
  agent: ({ up }) => (up ? (x, y, z) => [0.03 * Math.max(0, z), 0, 0] : (x, y) => [0, 0, 0.009 * y + 0.03 * x]),
  notice: ({ h }) => (x, y) => [0, 0, -0.015 * (2 + (h * 0.62 - y) / 0.19 + x / 0.14)],
  flowers: () => (x, y, z) => [0.03 * y, 0, 0.03 * y, x + z],
  barrier: () => (x, y) => [0, 0, 0.022 * y],
  warning: () => (x, y) => [0, 0, 0.03 * y],
  sign: ({ high }) => (x, y) => [0, 0, (0.022 * Math.max(0, y)) / high + 0.035 * x],
  weeds: () => (x, y, z) => [0.16 * Math.max(0, y), 0, 0.1 * Math.max(0, y), z * 0.7],
  palm: ({ high }) => (x, y, z) => { const out = Math.hypot(x, z), k = y > high - 1.2 && out > 0.2 ? out : 0; return [0.03 * k, 0.09 * k, 0.03 * k, Math.atan2(z, x) / 6.2832]; },
};
/** A sphere with few sides, pushed about so that no two are alike. */
export function lump(r, seed, [sx, sy, sz] = [1, 1, 1], round = 8) { const g = new THREE.SphereGeometry(r, round, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 23 + seed * 7) + 0.12 * Math.sin(p.getY(i) * 31 + p.getZ(i) * 27 + seed * 3); p.setXYZ(i, p.getX(i) * k * sx, Math.max(-r * 0.72, p.getY(i) * k) * sy, p.getZ(i) * k * sz); } g.computeVertexNormals(); return g; }

export const SACKS = ["#2a2e33", "#2f343a", "#24282d", "#4a4f55", "#3d5a46"].map(c);
/** Tied sacks in a heap: the first ones on the ground and one on top. */
function sacks({ box, put }, seed) {
  const many = 3 + Math.floor(chance(seed) * 3), spots = [[-0.24, 0.05], [0.22, -0.08], [0.02, 0.3], [-0.05, -0.32], [0.05, 0.04]];
  for (let i = 0; i < many; i++) { const [x, z] = spots[i], top = i === many - 1 && many > 3, r = 0.22 + 0.06 * chance(seed + i * 3), y = r * 0.72 + (top ? 0.3 : 0), on = SACKS[Math.floor(chance(seed + i * 5) * SACKS.length)]; put(lump(r, seed + i, [1.05, 1.12, 1]), [x, y, z], on, [0, i * 1.7, 0]); put(new THREE.ConeGeometry(0.05, 0.15, 5), [x + 0.02, y + r * 1.12 + 0.03, z], on, [0.25 * (chance(seed + i) - 0.5), 0, 0.5]); box(x + 0.02, y + r * 1.1, z, 0.045, 0.03, 0.045, WHITE); }
}
/** Boxes broken down and leaned on the sacks, with one left whole on top or, once it has rained, sunk into itself. */
function cartons({ box }, seed, soaked) {
  const on = soaked ? SOAKED : CARD;
  for (let i = 0; i < 3; i++) box(0.5 + i * 0.035, soaked ? 0.17 : 0.27, -0.06 + i * 0.05, 0.02, soaked ? 0.42 : 0.55, 0.62 - i * 0.1, on[i], [0.08 * i, 0.25 * (chance(seed + i) - 0.5), soaked ? 0.75 : 0.32]);
  const x = -0.52, z = -0.22, h = soaked ? 0.13 : 0.27, w = 0.36;
  for (const [dx, dz, sx, sz] of [[0, -w / 2, w, 0.015], [0, w / 2, w, 0.015], [-w / 2, 0, 0.015, w], [w / 2, 0, 0.015, w]]) box(x + dx, h / 2, z + dz, sx, h, sz, on[0], [soaked ? dz * 1.6 : 0, 0, soaked ? -dx * 1.6 : 0]);
  box(x, 0.015, z, w, 0.02, w, on[2]); if (!soaked) for (const s of [-1, 1]) box(x + s * (w / 2 + 0.07), h - 0.02, z, 0.17, 0.012, w, on[1], [0, 0, -s * 0.5]);
}
export const FRUIT = ["#d98a3a", "#8fa648", "#c94c3c", "#e6c04a", "#5f8f3f", "#a8485a", "#d9713a", "#7a5a8a"].map(c);
/** An open crate, `on` the colour of the plastic, with something in it. */
export function crate({ box, put }, x, y, z, on, full, tilt = 0, seed = 0) {
  const [w, h, d] = [0.56, 0.17, 0.36];
  box(x, y + 0.015, z, w, 0.03, d, on, [tilt, 0, 0]);
  const turned = (dy, dz) => [y + dy * Math.cos(tilt) - dz * Math.sin(tilt), z + dy * Math.sin(tilt) + dz * Math.cos(tilt)];
  for (const s of [-1, 1]) { const [y0, z0] = turned(h / 2, (s * d) / 2); box(x, y0, z0, w, h, 0.02, on, [tilt, 0, 0]); const [y1, z1] = turned(h / 2, 0); box(x + (s * w) / 2, y1, z1, 0.02, h, d, on, [tilt, 0, 0]); }
  if (full) for (let i = 0; i < 12; i++) { const [y0, z0] = turned(h - 0.02, (Math.floor(i / 4) - 1) * 0.1); put(new THREE.IcosahedronGeometry(0.062, 0), [x + ((i % 4) - 1.5) * 0.13, y0, z0], full, [i + seed, i, 0]); }
}
export const PLASTIC = ["#3f6fa8", "#4f8f5a", "#2b3238", "#b8433f"].map(c);

/** What each form of what comes and goes is made of. */
const FORM = {
  menu(k, one, n) {
    const { frame, on, says } = facesOf(one)[n];
    for (const turned of [0, 1]) { const lean = turned ? -0.17 : 0.17, s = turned ? 1 : -1; k.box(0, 0.5, s * 0.17, 0.62, 1.0, 0.03, c(frame), [lean, 0, 0]); k.box(0, 0.55, s * 0.187, 0.52, 0.8, 0.02, c(on), [lean, 0, 0]); }
    // The words follow the slope of the board.
    const step = 0.72 / says.length;
    says.forEach(([text, colour], i) => { const size = Math.min(step * 0.62, 0.44 / boards(text, 1, { solid: 0.86 }).width), { boards: four, width } = boards(text, size, { solid: 0.86 }), up = 0.91 - (i + 0.5) * step - size / 2; for (const s of [1, -1]) for (const q of four) k.quad(q.map(([u, v]) => { const h = up + v - 0.5; return [s * (width / 2 - u), 0.5 + h * Math.cos(0.17), -s * (0.17 + 0.042 - h * Math.sin(0.17))]; }), c(colour)); });
  },
  bags: (k, one, n) => sacks(k, one.x + n * 11), card: (k, one, n) => cartons(k, one.y + n, false), soft: (k, one, n) => cartons(k, one.y + n, true),
  /** What the fox has had out. */
  torn: (k, one) => { const LITTER = ["#e8e0cc", "#c8302a", "#e9b93a", "#d8d2c4", "#b9c2c0"].map(c); for (let i = 0; i < 16; i++) { const a = chance(one.x + i) * 6.28, r = 0.45 + chance(one.y + i) * 0.75, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7, w = 0.05 + chance(i + one.x) * 0.09, t = chance(i) * 3; k.quad([[-w, -w * 0.6], [w, -w * 0.6], [w, w * 0.6], [-w, w * 0.6]].map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), 0.02 + 0.012 * (i % 3), z + u * Math.sin(t) + v * Math.cos(t)]).reverse(), LITTER[i % 5], UP); } k.put(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 8), [0.62, 0.05, -0.3], WHITE, [0, 0.4, 1.5]); },
  /** The two that the others lean on, for as long as it takes to fetch those. */
  props(k, one) { const on = PLASTIC[Math.floor(chance(one.x) * 4)]; for (let i = 0; i < 2; i++) crate(k, 0, 0.18 * i, 0.09, on, null); },
  crates(k, one) { const on = PLASTIC[Math.floor(chance(one.x) * 4)]; for (let i = 0; i < 2; i++) crate(k, 0, 0.18 * i, 0.09, on, null); crate(k, 0, 0.4, 0.08, on, FRUIT[Math.floor(chance(one.y) * 8)], -0.35, 1); crate(k, 0, 0.1, -0.2, PLASTIC[Math.floor(chance(one.y + 2) * 4)], FRUIT[Math.floor(chance(one.y + 5) * 8)], -0.35, 4); },
  stack(k, one) { const on = PLASTIC[Math.floor(chance(one.x) * 4)]; for (let i = 0; i < 5; i++) crate(k, 0.02 * Math.sin(i * 5), 0.18 * i, 0.09, i === 3 ? PLASTIC[1] : on, null); },
  /** A trolley from the supermarket: a basket of wire, wider at the back, on a low frame with a wheel at each corner. */
  trolley(k) {
    const R = 0.0055, top = [[-0.2, 0.86, -0.46], [0.2, 0.86, -0.46], [0.27, 0.98, 0.36], [-0.27, 0.98, 0.36]], low = [[-0.16, 0.56, -0.42], [0.16, 0.56, -0.42], [0.22, 0.52, 0.3], [-0.22, 0.52, 0.3]], mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, many = i % 2 ? 9 : 5;
      k.rod([top[i], top[j]], 0.011, STEEL); k.rod([low[i], low[j]], 0.008, STEEL, 3); for (const t of [0.35, 0.68]) k.rod([mix(low[i], top[i], t), mix(low[j], top[j], t)], R, STEEL, 3);
      for (let n = 0; n < many; n++) k.rod([mix(low[i], low[j], n / many), mix(top[i], top[j], n / many)], R, STEEL, 3);
    }
    for (let n = 1; n < 6; n++) k.rod([mix(low[0], low[1], n / 6), mix(low[3], low[2], n / 6)], R, STEEL, 3);
    for (const s of [-1, 1]) { k.rod([[s * 0.25, 0.98, 0.34], [s * 0.24, 0.2, 0.42], [s * 0.17, 0.17, -0.42], [s * 0.15, 0.56, -0.36]], 0.013, STEEL); for (const z of [-0.4, 0.4]) k.put(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 9), [s * (z > 0 ? 0.23 : 0.17), 0.065, z], BLACK, [0, 0, Math.PI / 2]); }
    k.rod([[-0.27, 1.0, 0.42], [0.27, 1.0, 0.42]], 0.018, c("#b8433f"), 6); for (const s of [-1, 1]) k.rod([[s * 0.26, 0.98, 0.35], [s * 0.26, 1.0, 0.42]], 0.01, STEEL, 3);
  },
  trays(k, one) { const many = 4 + Math.floor(chance(one.x) * 4), on = PLASTIC[Math.floor(chance(one.y) * 2)]; for (let i = 0; i < many; i++) { k.box(0, 0.02 + i * 0.12, 0, 0.58, 0.02, 0.4, on); for (const s of [-1, 1]) { k.box(0, 0.06 + i * 0.12, s * 0.2, 0.58, 0.07, 0.015, on); k.box(s * 0.29, 0.06 + i * 0.12, 0, 0.015, 0.07, 0.4, on); } } for (let i = 0; i < 6; i++) k.box(((i % 3) - 1) * 0.18, many * 0.12 - 0.03, i < 3 ? -0.09 : 0.09, 0.15, 0.09, 0.15, c("#c08a4a")); },
  /** Turned inside out by the wind and left. */
  umbrella(k, one) { const on = c(["#2b3238", "#3a4a6a", "#5a2f3f"][Math.floor(chance(one.x) * 3)]), hub = [0.42, 0.3, 0], rim = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, r = 0.36 + 0.12 * chance(i + one.y); return [hub[0] + 0.12 + 0.2 * chance(i * 3 + one.x), hub[1] + Math.sin(a) * r * 0.8, Math.cos(a) * r]; }); k.rod([[0.38, 0.29, 0], [1.02, 0.03, 0.12]], 0.007, STEEL); k.rod([[1.02, 0.03, 0.12], [1.08, 0.02, 0.1], [1.09, 0.03, 0.04]], 0.012, BLACK, 5); rim.forEach((p, i) => { p[1] = Math.max(0.015, p[1]); k.rod([hub, p], 0.004, STEEL, 3); if (i !== 2 && i !== 5) { const q = rim[(i + 1) % 8]; q[1] = Math.max(0.015, q[1]); k.quad([hub, p, q, hub], on); k.quad([hub, q, p, hub], on); } }); },
  /** Rain in the bottom of a hole. */
  pool: (k, { long, wide }) => k.quad([[-wide * 0.42, 0.034, long * 0.36], [wide * 0.36, 0.034, long * 0.42], [wide * 0.42, 0.034, -long * 0.3], [-wide * 0.36, 0.034, -long * 0.42]], c("#7f969c"), UP),
};

const PANEL = c("#e8e4d8"), SPOIL = ["#8a7355", "#77624a", "#9a8464"].map(c);
/** What stands or hangs all day, drawn in one piece with the street. */
export const LEFT = {
  /** An agent's board: on a post, or with `up` on a bracket that far up a wall, across the pavement so that it is read from along the road. */
  agent(b, m, { up, on, ink, says, word }) {
    const k = tools(b, up ? m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(-0.52, up, 0)) : m), h = up ? 0 : 1.85, [wide, tall] = up ? [0.62, 0.86] : [0.6, 0.8];
    if (up) k.rod([[0.55, 0.3, 0], [-0.32, 0.3, 0]], 0.016, STEEL), k.rod([[0.55, -0.3, 0], [-0.32, -0.3, 0]], 0.016, STEEL); else k.box(0, 0.95, 0, 0.055, 2.7, 0.055, WHITE);
    // Two sheets with the post between them.
    const thick = up ? 0.03 : 0.066, face = thick / 2;
    k.box(0, h, 0, wide, tall, thick, c(on));
    for (const turned of [0, 1]) { k.words(says, h + tall * 0.17, -face - 0.005, wide * 0.84, tall * 0.4, c(ink), turned); k.box(0, h - tall * 0.27, (turned ? 1 : -1) * (face + 0.003), wide, tall * 0.28, 0.008, c(ink)); k.words([word], h - tall * 0.27, -face - 0.013, wide * 0.8, tall * 0.26, c(on), turned); }
  },
  /** Somebody has found it, and put it where whoever lost it will look. */
  glove(b, m, { what, on, h }) {
    const k = tools(b, m), wool = c(on), cuff = wool.clone().multiplyScalar(0.78);
    if (what === "hat") { k.put(new THREE.SphereGeometry(0.105, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), [0, h, 0], wool, [0.15, 0, 0.1]); k.put(new THREE.CylinderGeometry(0.112, 0.112, 0.05, 10), [0, h, 0], cuff, [0.15, 0, 0.1]); k.put(new THREE.IcosahedronGeometry(0.035, 0), [-0.012, h + 0.13, 0.016], WHITE); return; }
    k.box(0, h + 0.02, 0, 0.075, 0.07, 0.035, cuff, [0, 0, 0.08]); k.box(-0.006, h + 0.095, 0, 0.09, 0.1, 0.032, wool, [0, 0, 0.08]); k.box(0.06, h + 0.09, 0, 0.026, 0.07, 0.028, wool, [0, 0, -0.5]);
    if (what === "mitten") k.put(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 10), [-0.011, h + 0.145, 0], wool, [Math.PI / 2, 0, 0]); else for (let i = 0; i < 4; i++) k.box(-0.045 + i * 0.024, h + 0.17 - Math.abs(i - 1.4) * 0.008, 0, 0.019, 0.075, 0.026, wool, [0, 0, 0.14 - i * 0.05]);
  },
  flowers(b, m, { faded, h }) {
    const k = tools(b, m), HEADS = (faded ? ["#a08a6a", "#8a7458", "#b39c7c"] : ["#e3c04a", "#d96a7a", "#f1ede2", "#8a5a9a"]).map(c), LEAF = c(faded ? "#7a7050" : "#5f8a4a"), PAPER = c(faded ? "#cfc7b4" : "#d8e2dc");
    k.put(new THREE.ConeGeometry(0.13, 0.42, 7, 1, true), [0, h * 0.5, -0.09], PAPER, [Math.PI + 0.15, 0, 0]); k.put(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 7), [0, h * 0.4, -0.08], c("#8a5a9a"));
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.035 * Math.sqrt(i), y = h * 0.5 + 0.23 + 0.05 * chance(i) - (faded ? 0.05 : 0); k.put(new THREE.IcosahedronGeometry(0.036, 0), [Math.cos(a) * r, y, -0.1 + Math.sin(a) * r], i % 3 === 2 ? LEAF : HEADS[i % HEADS.length], [i, i, 0]); }
  },
  /** A sheet in a plastic sleeve, tied on at its corners. */
  notice(b, m, { on, says, cat, h }) {
    const k = tools(b, m.clone().multiply(new THREE.Matrix4().makeRotationZ((chance(says[0].length + h) - 0.5) * 0.08))), y = h * 0.62, INK = c("#3a3f43");
    k.box(0, y, -0.03, 0.25, 0.34, 0.006, c(on)); k.box(0, y, -0.026, 0.28, 0.37, 0.004, c("#c9d2d2")); for (const u of [-1, 1]) for (const v of [-1, 1]) k.box(u * 0.13, y + v * 0.175, -0.032, 0.03, 0.012, 0.03, BLACK, [0, 0, u * v * 0.6]);
    k.words(says, y + (cat ? 0.095 : 0), -0.036, 0.21, cat ? 0.13 : 0.27, INK);
    if (cat) { const p = (list) => k.quad(list.map(([u, v]) => [u, y - 0.09 + v, -0.036]), c("#7a5a3c")); p([[0.05, -0.05], [-0.04, -0.05], [-0.03, 0.03], [0.035, 0.02]]); p([[0.075, 0.02], [0.02, 0.02], [0.02, 0.065], [0.075, 0.065]]); p([[0.075, 0.06], [0.058, 0.062], [0.07, 0.085], [0.07, 0.085]]); p([[0.037, 0.062], [0.02, 0.06], [0.025, 0.085], [0.025, 0.085]]); p([[-0.03, -0.05], [-0.085, -0.03], [-0.08, -0.015], [-0.03, -0.03]]); }
  },
  /** On the back of a sign, where nobody minds: round, square and torn ones, and none of them says anything. */
  stickers(b, m, { at: h, wide, seed }) {
    const k = tools(b, m), HUES = ["#e2703a", "#3f8fc4", "#e9b93a", "#c8302a", "#4f9a6a", "#8a5a9a", "#f1ede2", "#2b3238"].map(c), v = (n) => chance(seed + n * 3.7);
    for (let i = 0; i < 2 + Math.floor(v(1) * 4); i++) {
      const s = 0.028 + v(i + 9) * 0.03, x = (i % 2 ? 1 : -1) * (0.05 + s + v(i + 19) * Math.max(0, wide - 0.09)), y = h + (v(i + 29) - 0.5) * 0.3, t = (v(i + 39) - 0.5) * 0.9, z = -0.045 + i * 0.0015, put = (list, colour, d = 0) => k.quad(list.map(([p, q]) => [x + p * Math.cos(t) - q * Math.sin(t), y + p * Math.sin(t) + q * Math.cos(t), z + d]), colour);
      const sort = Math.floor(v(i + 49) * 3), on = HUES[Math.floor(v(i + 59) * 8)], ink = HUES[Math.floor(v(i + 69) * 8)];
      if (sort === 0) for (let n = 0; n < 4; n++) { const [a, e] = [n, n + 1].map((q) => (q / 4) * Math.PI * 2), at = (q, r = s) => [Math.cos(q) * r, Math.sin(q) * r]; put([[0, 0], at(a), at((a + e) / 2), at(e)], on); put([[0, 0], at(a, s * 0.5), at((a + e) / 2, s * 0.5), at(e, s * 0.5)], ink, 0.001); }
      else { put([[-s * 1.3, -s], [s * 1.3, -s], [s * 1.3, s], [-s * 1.3, s * (sort === 2 ? 0.3 : 1)]], on); put([[-s, -s * 0.5], [s * 0.9, -s * 0.5], [s * 0.9, -s * 0.15], [-s, -s * 0.15]], ink, 0.001); if (sort === 1) put([[-s, s * 0.2], [s * 0.4, s * 0.2], [s * 0.4, s * 0.6], [-s, s * 0.6]], ink, 0.001); }
    }
  },
  /** Too big for the bin: a mattress on its side, an armchair or a door. */
  mattress(b, m, { what }) {
    const k = tools(b, m);
    if (what === "chair") { const ON = c("#8a5f4a"), DIM = ON.clone().multiplyScalar(0.82); k.box(0, 0.26, -0.04, 0.8, 0.36, 0.7, DIM); k.box(0, 0.5, -0.1, 0.52, 0.16, 0.56, ON, [0.06, 0, 0.05]); k.box(0, 0.68, 0.25, 0.78, 0.6, 0.18, ON, [0.14, 0, 0]); for (const s of [-1, 1]) k.box(s * 0.36, 0.5, -0.06, 0.15, 0.3, 0.68, ON); k.box(0.1, 0.66, 0.13, 0.22, 0.12, 0.02, c("#d9cba8"), [0.14, 0, 0.3]); return; }
    if (what === "door") { k.box(0, 0.93, 0.1, 0.76, 1.94, 0.04, c("#6d8a8f"), [0.13, 0, 0]); for (const [y, h] of [[1.38, 0.72], [0.48, 0.62]]) for (const s of [-1, 1]) k.box(s * 0.17, y, 0.07 + (y - 0.93) * 0.13, 0.25, h, 0.012, c("#7f9ca0"), [0.13, 0, 0]); k.box(-0.32, 0.95, 0.06, 0.03, 0.13, 0.05, c("#d9b45c"), [0.13, 0, 0]); return; }
    const TICK = c("#e3dccb"), DIM = c("#c9bfa9"); k.box(0, 0.68, 0.06, 1.86, 1.32, 0.2, TICK, [0.17, 0, 0.03]); for (let i = -3; i <= 3; i++) k.box(i * 0.26, 0.69 + i * 0.008, -0.046, 0.05, 1.3, 0.012, c("#9fb0ba"), [0.17, 0, 0.03]); k.box(0.3, 0.75, -0.06, 0.5, 0.34, 0.008, DIM, [0.17, 0, 0.3]);
  },

  /** Ground opened between two cuts: what was laid on top, what is under that, and a pipe across the dark at the bottom. */
  hole(b, m, { long, wide }) { const k = tools(b, m), flat = (w, l, y, colour) => k.quad([[-w / 2, y, l / 2], [w / 2, y, l / 2], [w / 2, y, -l / 2], [-w / 2, y, -l / 2]], colour, UP); flat(wide, long, 0.02, c("#6a5a48")); flat(wide - 0.13, long - 0.13, 0.024, c("#4a3f35")); flat(wide - 0.26, long - 0.26, 0.028, c("#2a2622")); for (const s of [-1, 1]) k.quad([[s * wide * 0.12, 0.031, long * 0.42], [s * wide * 0.12 + 0.07, 0.031, long * 0.42], [s * wide * 0.12 + 0.07, 0.031, -long * 0.42], [s * wide * 0.12, 0.031, -long * 0.42]], c(s > 0 ? "#3f6fa8" : "#d9a441"), UP); },
  /** What came out of it, with a shovel in. */
  spoil(b, m) { const k = tools(b, m); k.put(lump(0.42, 3, [1, 0.9, 1.05], 10), [0, 0.12, 0], SPOIL[0]); k.put(lump(0.26, 7, [1, 0.9, 1]), [0.22, 0.1, 0.22], SPOIL[1]); for (let i = 0; i < 7; i++) k.box((chance(i) - 0.5) * 0.8, 0.05 + 0.2 * chance(i + 7), (chance(i + 3) - 0.5) * 0.8, 0.12, 0.05, 0.1, i % 2 ? c("#4d5256") : SPOIL[2], [i, i * 2, i * 3]); k.rod([[0.05, 0.3, 0], [0.3, 1.16, 0.12]], 0.016, WOOD[1], 5); k.rod([[0.22, 1.13, 0.08], [0.38, 1.18, 0.16]], 0.016, BLACK, 5); },
  /** A plastic barrier with bars of orange and white, on feet that a lorry could not blow over. */
  barrier(b, m, { short }) {
    const k = tools(b, m), w = short ? 1.55 : 1.95;
    k.box(0, 0.86, 0, w, 0.2, 0.045, PANEL); const n = short ? 5 : 6; for (let i = 0; i < n; i += 1) k.box((i + 0.5 - n / 2) * (w / n), 0.86, 0, w / n / 2, 0.202, 0.05, ORANGE);
    k.box(0, 0.36, 0, w, 0.15, 0.045, ORANGE); for (let i = 0; i < 5; i++) k.box((i / 4 - 0.5) * (w - 0.06), 0.5, 0, 0.06, 0.86, 0.04, ORANGE); for (const s of [-1, 1]) k.box(s * (w / 2 - 0.25), 0.05, 0, 0.12, 0.09, 0.5, BLACK);
  },
  cone(b, m) { const k = tools(b, m), part = (r0, r1, y, h, colour) => k.put(new THREE.CylinderGeometry(r1, r0, h, 9, 1, true), [0, y + h / 2, 0], colour); k.box(0, 0.025, 0, 0.38, 0.05, 0.38, BLACK); part(0.145, 0.105, 0.05, 0.22, ORANGE); part(0.106, 0.07, 0.27, 0.2, PANEL); part(0.07, 0.03, 0.47, 0.24, ORANGE); },
  /** A red triangle on a frame: somebody digging. */
  warning(b, m) {
    const k = tools(b, m), tri = (r, z, colour, h = 0.62) => k.quad([[-r, h - r * 0.55, z], [0, h + r * 1.18, z], [0, h + r * 1.18, z], [r, h - r * 0.55, z]], colour), INK = BLACK, q = (list) => k.quad(list.map(([u, v]) => [-u, 0.62 + v, -0.036]).reverse(), INK);
    k.box(0, 0.1, 0.02, 0.7, 0.05, 0.05, BLACK); for (const s of [-1, 1]) { k.box(s * 0.3, 0.26, 0.02, 0.04, 0.5, 0.04, BLACK); k.box(s * 0.3, 0.03, 0.02, 0.08, 0.06, 0.4, BLACK); }
    k.quad([[0.44, 0.38, -0.012], [0, 1.14, -0.012], [0, 1.14, -0.012], [-0.44, 0.38, -0.012]], STEEL); k.quad([[-0.44, 0.38, -0.02], [0, 1.14, -0.02], [0, 1.14, -0.02], [0.44, 0.38, -0.02]], c("#c8302a")); tri(0.265, -0.028, PANEL);
    q([[-0.13, -0.11], [-0.02, -0.11], [0.03, 0.03], [-0.03, 0.05]]); q([[-0.02, 0.03], [0.05, 0.0], [0.11, -0.05], [0.09, -0.07]]); q([[-0.03, 0.06], [0.02, 0.06], [0.02, 0.11], [-0.03, 0.11]]); q([[0.06, -0.13], [0.2, -0.13], [0.15, -0.07], [0.1, -0.07]]);
  },
  /** A skip with sloping ends, full of somebody's old kitchen. */
  skip(b, m) {
    const k = tools(b, m), ON = c("#e0a92e"), DIM = c("#b98a26"), [w, h] = [0.84, 1.12], end = [1.05, 1.82];
    for (const s of [-1, 1]) {
      const wall = [[s * w, 0.12, -s * end[0]], [s * w, 0.12, s * end[0]], [s * w, h, s * end[1]], [s * w, h, -s * end[1]]]; k.quad(wall, ON); k.quad(wall.map(([x, y, z]) => [x - s * 0.04, y, z]).reverse(), DIM);
      const face = [[s * w, 0.12, s * end[0]], [-s * w, 0.12, s * end[0]], [-s * w, h * 0.92, s * end[1]], [s * w, h * 0.92, s * end[1]]]; k.quad(face, DIM); k.quad(face.map(([x, y, z]) => [x, y, z - s * 0.05]).reverse(), DIM);
      k.box(s * w, h, 0, 0.09, 0.07, end[1] * 2, ON); k.box(0, h * 0.92, s * end[1], w * 2, 0.07, 0.08, ON); for (const z of [-0.7, 0, 0.7]) k.box(s * (w + 0.02), 0.62, z, 0.05, 0.96, 0.07, DIM); for (const z of [-1, 1]) k.put(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), [s * (w + 0.05), 0.72, z * 1.05], STEEL, [0, 0, Math.PI / 2]);
      for (const x of [-1, 1]) k.quad([[-0.2, 0.55, 0], [0.2, 0.55, 0], [0.2, 0.67, 0], [-0.2, 0.67, 0]].map(([u, v]) => [x * 0.5 + u * s * -1, v, s * (end[0] + (end[1] - end[0]) * ((v - 0.12) / (h * 0.92 - 0.12)) + 0.012)]), x > 0 ? c("#c8302a") : PANEL);
    }
    k.quad([[-w, 0.8, 1.6], [w, 0.8, 1.6], [w, 0.86, -1.6], [-w, 0.86, -1.6]], SPOIL[1], UP);
    for (let i = 0; i < 16; i++) k.box((chance(i + 1) - 0.5) * 1.3, 0.88 + 0.14 * chance(i + 40), (chance(i + 20) - 0.5) * 2.9, 0.2 + 0.2 * chance(i), 0.09, 0.14, [SPOIL[0], SPOIL[2], c("#a8553f"), c("#c9c2b2")][i % 4], [chance(i) * 2, i, chance(i + 5)]);
    k.box(-0.3, 1.2, 0.5, 0.1, 0.03, 2.3, WOOD[0], [0.22, 0.2, 0]); k.box(-0.1, 1.16, 0.3, 0.08, 0.05, 2.1, WOOD[1], [0.16, -0.25, 0]); k.box(0.42, 1.22, -0.55, 0.6, 0.04, 0.95, c("#cfd6d2"), [0.3, 0.4, 0.35]); k.box(0.1, 1.06, -1.1, 0.5, 0.4, 0.42, c("#e8e6dc"), [0.2, 0.5, 0.1]); k.put(new THREE.CylinderGeometry(0.11, 0.15, 0.3, 9), [-0.45, 1.1, -0.9], ORANGE, [0.3, 0, 1.2]);
  },
  /** Tubes and boards against a front, `wide` and `high`: two rows of uprights, a lift of boards over the door and one more every two metres, a ladder and a lamp at either end. */
  scaffold(b, m, { wide, high }) {
    const k = tools(b, m), T = 0.026, all = [...lifts(wide)].sort((a, e) => a - e), levels = Array.from({ length: Math.max(1, Math.floor((high - 2.65) / 2) + 1) }, (_, i) => 2.65 + i * 2), top = Math.min(high, levels.at(-1) + 1.15), [near, far] = [-0.15, -1.25], half = wide / 2;
    for (const u of all) for (const z of [near, far]) { k.rod([[u, 0, z], [u, top, z]], T, STEEL, 6); k.box(u, 0.02, z, 0.16, 0.035, 0.16, WOOD[1]); }
    // Tape and foam at the height of whoever walks into things.
    for (const u of all) for (let i = 0; i < 4; i++) k.put(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 7), [u, 0.55 + i * 0.36, far], i % 2 ? BLACK : c("#e8b23a"));
    levels.forEach((y, n) => {
      for (const z of [near, far]) k.rod([[-half - 0.15, y - 0.08, z], [half + 0.15, y - 0.08, z]], T, STEEL, 6); for (const u of all) k.rod([[u, y - 0.03, near + 0.12], [u, y - 0.03, far - 0.18]], T, STEEL, 6);
      for (let i = 0; i < 4; i++) k.box(0.02 * Math.sin(i * 9 + n), y + 0.03, near - 0.14 - i * 0.26, wide + 0.22, 0.04, 0.23, WOOD[(i + n) % 3]);
      k.box(0, y + 0.14, far + 0.05, wide + 0.15, 0.18, 0.03, WOOD[n % 3]); for (const up of [0.55, 1.05]) k.rod([[-half - 0.15, y + up, far], [half + 0.15, y + up, far]], T, STEEL, 6);
    });
    for (let i = 0; i + 1 < levels.length; i++) { const s = i % 2 ? 1 : -1; k.rod([[-s * half, levels[i], far - 0.05], [s * half, levels[i + 1], far - 0.05]], T, STEEL, 6); }
    // Netting over the upper lifts, with the light through it.
    const NET = c("#6f9a86"); const many = Math.round(wide / 0.7), each = (wide + 0.2) / many, held = (u) => Math.min(1, ...all.map((p) => Math.abs(u - p) / 0.6));
    b.loosely(swung(m, (x, y) => [0, 0, -0.1 * held(x), y * 0.12 + x * 0.1]), () => { for (let y = levels[0] + 0.3; y < top - 0.02; y += 0.36) for (let i = 0; i < many; i++) k.box((i + 0.5 - many / 2) * each, y, far - 0.04, each, 0.33, 0.006, NET); });
    const x = half - 0.5; for (const s of [-1, 1]) k.rod([[x + s * 0.19, levels[0], far + 0.35], [x + s * 0.19, Math.min(top, levels[0] + 2.7), near - 0.2]], 0.018, WOOD[0], 5); for (let i = 1; i < 9; i++) { const t = i / 9; k.rod([[x - 0.19, levels[0] + 2.7 * t, far + 0.35 + (near - 0.55 - far) * t], [x + 0.19, levels[0] + 2.7 * t, far + 0.35 + (near - 0.55 - far) * t]], 0.012, WOOD[0], 4); }
    for (const u of [all[0], all.at(-1)]) { k.box(u, 2.2, far - 0.06, 0.09, 0.16, 0.09, BLACK); k.box(u, 2.2, far - 0.108, 0.07, 0.11, 0.01, c("#ff6a3c"), undefined, SHOWN); }
  },
};

const EVERY = 0.4, NEAR = 5, SMALL = 170, JUMP = 2, BACK = 600; // seconds between looks, metres from the eye within which nothing changes and beyond which nobody would notice, minutes at once that are a jump, and minutes for which rain and gusts are remembered

/**
 * Everything that comes and goes, as one mesh. Its corners are all there from the beginning, and the list of its triangles is written afresh when something
 * is put out or taken in. Where somebody is looking it takes hands to do that. `drawn` has the kinds of draw/street.js, and `place` gives the matrix a thing is drawn with.
 */
export function createComers(world, material, { drawn, place }) {
  const { date } = world.today, spots = comersOf(world, (one, evening) => takenAt(world, one, evening)).map((one) => ({ ...one, forms: [] })), b = builder(), part = [], names = [];
  for (const [i, one] of spots.entries()) {
    const m = place(one).clone(), k = tools(b, m);
    for (const name of FORMS[one.k](one)) { const [, sort, n] = name.match(/^([a-z]+)(\d*)$/), from = b.corners; const draw = () => (FORM[sort] ? FORM[sort](k, one, +n) : drawn[sort](b, m, one)); if (LOOSE[sort]) b.loosely(swung(m, LOOSE[sort](one)), draw); else draw(); names.push({ i, name, from }); }
  }
  const whole = b.geometry(), { pieces } = whole.userData;
  for (let i = 0, n = 0; i < pieces.length; i++) { while (n + 1 < names.length && names[n + 1].from <= pieces[i]) n++; part.push(-n); }
  const made = ordered(whole, part), { geometry } = made, all = geometry.index.array.slice(), solid = new Map();
  names.forEach((one, n) => { one.to = down(made, -n); one.from = n ? down(made, 1 - n) : 0; });
  geometry.index.setUsage(THREE.DynamicDrawUsage);
  geometry.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; mesh.visible = false;
  let since = EVERY, told = null, turns = 0;

  function write() {
    const { index } = geometry;
    let n = 0;
    solid.clear();
    for (const { i, name, from, to } of names) if (spots[i].forms.includes(name)) { index.array.set(all.subarray(from, to), n); n += to - from; }
    for (const one of spots) for (const s of inWay(one, one.forms)) solid.set(s, one);
    index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true;
    geometry.setDrawRange(0, n);
    mesh.visible = n > 0;
  }
  return {
    mesh, spots,
    /** Whoever sees to a place in view, if anybody can: `hands(one, forms)` says whether they do, and then `put` says when it is done. A place that is `held` by somebody is left to them. */
    hands: null,
    put(one, forms, held = false) { one.forms = forms; one.held = held; write(); },
    /** How many times the clock has jumped, since nobody goes on with what they were at then. */
    get turns() { return turns; },
    /** What of it somebody could walk into near a place. */
    shapes: (x, y, far = 12) => [...solid.keys()].filter((s) => Math.abs(s.x - x) < far && Math.abs(s.y - y) < far),
    /** Puts out and takes in what is due at the minute `t`. `sky` gives the weather at any minute, and `hidden(x, y, near, far)` says whether a place is out of sight. */
    move(dt, t, sky, hidden) {
      const jumped = told === null || Math.abs(t - told) > JUMP;
      if (!jumped && (since += dt) < EVERY) { return; }
      const now = sky?.at(t) ?? { gust: 0, wet: 0, rain: 0 }, air = { ...now, rained: false, blew: 0 };
      if (sky) for (let k = 0; k <= BACK; k += 60) { const then = sky.at(t - k); air.blew = Math.max(air.blew, then.gust); if (then.rain > 0.15 && k <= 300) air.rained = true; }
      told = t; since = 0;
      if (jumped) { turns++; for (const one of spots) one.held = false; }
      let changed = false;
      for (const one of spots) {
        const forms = outAt(one, date, t, air), same = forms.length === one.forms.length && forms.every((f, i) => f === one.forms[i]);
        // What was seen to before its time stays so until that has come.
        if (one.held === "early" && same) one.held = false;
        if (one.held || same) continue;
        if (!jumped && !hidden(one.x, one.y, NEAR, SMALL)) { one.held = !!this.hands?.(one, forms); continue; }
        one.forms = forms; changed = true;
      }
      if (changed || jumped) write();
    },
  };
}
