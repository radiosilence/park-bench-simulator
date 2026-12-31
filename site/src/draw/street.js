import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { boards } from "./letters.js";
import { OUTSIDE } from "./takeaway.js";

const c = (hex) => new THREE.Color(hex), BLACK = c("#2b3238"), WHITE = c("#f1ede2"), RED = c("#c8302a"), STEEL = c("#8d979a"), GREEN = c("#6f8c7f"), AMBER = c("#e8b23a");
const cylinder = (b, r0, r1, h, y, colour, m, sides = 12) => b.add(new THREE.CylinderGeometry(r0, r1, h, sides), colour, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y + h / 2, 0)));
/** A rod between two points of a thing. */
function rod(b, p, q, r, colour, m, sides = 6) {
  const [a, z] = [p, q].map((v) => new THREE.Vector3(...v)), along = z.clone().sub(a), l = along.length();
  b.add(new THREE.CylinderGeometry(r, r, l, sides), colour, m.clone().multiply(new THREE.Matrix4().compose(a.add(z).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()), new THREE.Vector3(1, 1, 1))));
}
const box = (b, x, y, z, sx, sy, sz, colour, m) => b.add(new THREE.BoxGeometry(sx, sy, sz), colour, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)));

/** A bicycle from the side: it points along -z, and stands with its wheels on the ground. */
function bicycle(b, m, { frame, fork: blade = frame, guards = 0, basket = null, rack = 0, tyre = 0.018 }) {
  const r = 0.335, wheels = [-0.52, 0.5];
  for (const z of wheels) {
    const hub = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, r, z));
    b.add(new THREE.TorusGeometry(r - tyre, tyre, 5, 26).rotateY(Math.PI / 2), BLACK, hub);
    b.add(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 7).rotateZ(Math.PI / 2), STEEL, hub);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; rod(b, [0, 0, 0], [0, Math.sin(a) * (r - 0.03), Math.cos(a) * (r - 0.03)], 0.0022, STEEL, hub, 3); }
    if (guards) for (let k = 0; k < 8; k++) { const a = 0.15 + (k / 8) * 2.5, e = a + 2.5 / 8; rod(b, [0, Math.sin(a) * (r + 0.025), Math.cos(a) * (r + 0.025)], [0, Math.sin(e) * (r + 0.025), Math.cos(e) * (r + 0.025)], 0.016, BLACK, hub, 5); }
  }
  const pedals = [0, 0.29, 0.06], saddle = [0, 0.86, 0.26], head = [0, 0.86, -0.34], fork = [0, 0.7, -0.38], tube = guards ? 0.032 : 0.016;
  if (guards) { rod(b, fork, [0, 0.36, -0.12], tube * 1.5, frame, m, 8); rod(b, [0, 0.36, -0.12], pedals, tube * 1.5, frame, m, 8); box(b, 0, 0.5, -0.17, 0.09, 0.3, 0.12, STEEL, m); } else { rod(b, head, [0, 0.8, 0.24], tube, frame, m); rod(b, fork, pedals, tube * 1.2, frame, m); }
  rod(b, pedals, saddle, tube, frame, m); rod(b, pedals, [0, r, wheels[1]], tube * 0.7, frame, m); rod(b, [0, 0.72, 0.21], [0, r, wheels[1]], tube * 0.6, frame, m);
  rod(b, [0, r, wheels[0]], fork, tube * 0.9, blade, m); rod(b, fork, [0, 0.98, -0.32], tube, blade, m);
  rod(b, [-0.24, 1.0, -0.3], [0.24, 1.0, -0.3], 0.012, BLACK, m); for (const s of [-1, 1]) rod(b, [s * 0.24, 1.0, -0.3], [s * 0.27, 0.99, -0.16], 0.016, BLACK, m);
  rod(b, saddle, [0, 0.95, 0.29], 0.013, STEEL, m); b.add(new THREE.SphereGeometry(1, 8, 5), BLACK, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.97, 0.31)).scale(new THREE.Vector3(0.07, 0.03, 0.14)));
  b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 14).rotateZ(Math.PI / 2), STEEL, m.clone().multiply(new THREE.Matrix4().makeTranslation(0.05, 0.29, 0.06)));
  rod(b, [0.07, 0.29, 0.06], [0.07, 0.14, 0.0], 0.01, STEEL, m); rod(b, [-0.05, 0.29, 0.06], [-0.05, 0.44, 0.12], 0.01, STEEL, m); box(b, 0.12, 0.13, 0, 0.09, 0.02, 0.06, BLACK, m); box(b, -0.1, 0.45, 0.12, 0.09, 0.02, 0.06, BLACK, m);
  // A wire basket over the back wheel, for shopping.
  if (rack) { for (const y of [0.74, 0.86, 0.98]) for (const [p, q] of [[[-0.15, 0.36], [0.15, 0.36]], [[0.15, 0.36], [0.17, 0.74]], [[0.17, 0.74], [-0.17, 0.74]], [[-0.17, 0.74], [-0.15, 0.36]]]) rod(b, [p[0], y, p[1]], [q[0], y, q[1]], 0.004, BLACK, m, 3); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) rod(b, [s * 0.155, 0.74, 0.37 + k * 0.06], [s * 0.165, 0.98, 0.37 + k * 0.06], 0.003, BLACK, m, 3); rod(b, [0, r, wheels[1]], [0, 0.74, 0.62], 0.01, STEEL, m); }
  if (basket) { rod(b, [0, 0.78, -0.36], [0, 0.8, -0.6], 0.014, BLACK, m); rod(b, [0, r, wheels[0]], [0, 0.8, -0.58], 0.008, BLACK, m); box(b, 0, 0.81, -0.53, 0.28, 0.02, 0.22, basket, m); for (const y of [0.86, 0.915, 0.97]) for (const [x, z, sx, sz] of [[0, -0.645, 0.33, 0.012], [0, -0.415, 0.33, 0.012], [-0.16, -0.53, 0.012, 0.23], [0.16, -0.53, 0.012, 0.23]]) box(b, x, y, z, sx, 0.034, sz, basket, m); }
}

/** What each kind of thing on the pavement is made of. They stand at the origin and look along -z. */
export const KINDS = {
  /** A hoop to lock a bicycle to, which runs the way it faces. `bikes` are the ones left there: which side, whether they point the same way, and their colour. */
  stand: (b, m, { bikes = [] }) => {
    const BLUE = c("#2f86c4"), p = new THREE.Vector3(), put = (z, y) => p.set(0, y, z).applyMatrix4(m).toArray(), bend = (s, k) => put(s * (0.25 + 0.13 * Math.cos(k)), 0.67 + 0.13 * Math.sin(k));
    b.tube([put(-0.38, -0.1), put(-0.38, 0.67), ...[0.4, 0.8, 1.2].map((k) => bend(-1, k)), put(-0.25, 0.8), put(0.25, 0.8), ...[1.2, 0.8, 0.4].map((k) => bend(1, k)), put(0.38, 0.67), put(0.38, -0.1)].map((q) => [...q, 0.03]), BLUE, { sides: 7 });
    box(b, 0, 0.24, 0, 0.02, 0.17, 0.76, BLUE, m); box(b, 0, 0.8, 0, 0.066, 0.066, 0.13, AMBER, m); for (const s of [-1, 1]) box(b, 0, 0.52, s * 0.38, 0.066, 0.11, 0.066, AMBER, m);
    for (const { side, way, frame, rack } of bikes) bicycle(b, m.clone().multiply(new THREE.Matrix4().makeRotationZ(side * 0.09)).multiply(new THREE.Matrix4().makeTranslation(side * 0.15, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(way ? Math.PI : 0)), { frame: c(frame), rack });
  },
  /** What grows along the foot of a wall that nobody weeds. */
  weeds: (b, m, { long }) => {
    const LEAF = ["#5f8a3f", "#74993f", "#4d7437"].map(c), p = new THREE.Vector3(), v = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < long * 95; i++) { const z = (v(i) - 0.5) * long, lush = 0.55 + 0.45 * Math.sin(z * 2.3 + 1), out = 0.01 + 0.34 * lush * v(i + 900) ** 1.6, y = (0.02 + 0.27 * lush * v(i + 300)) * (1.1 - 2 * out), a = v(i + 600) * 6.283, l = 0.024 + 0.022 * v(i + 1200); b.quad(...[[-l, 0], [0, -l * 0.6], [l, 0], [0, l * 0.6]].map(([q, w]) => p.set(out + Math.cos(a) * q - Math.sin(a) * w, y + (w + q) * 0.35, z + Math.sin(a) * q + Math.cos(a) * w).applyMatrix4(m).toArray()), LEAF[i % 3], 0, [0, 1, 0]); }
  },
  /** A bed for plants knocked together from pallets. */
  pallet: (b, m, { long }) => { const WOOD = ["#b39a72", "#a68c66", "#bda67e"].map(c); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) box(b, 0, 0.1 + k * 0.14, s * 0.24, long, 0.1, 0.02, WOOD[(k + (s > 0)) % 3], m); for (const s of [-1, 0, 1]) box(b, s * (long / 2 - 0.05), 0.3, 0, 0.08, 0.6, 0.46, WOOD[1], m); box(b, 0, 0.5, 0, long - 0.06, 0.04, 0.44, c("#4d4236"), m); KINDS.weeds(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.5, 0.1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), { long: long * 0.9 }); },
  /** A yellow box on an island, with an arrow for the side to pass it on. */
  keep: (b, m) => {
    box(b, 0, 0.5, 0, 0.3, 1.1, 0.16, AMBER, m); box(b, 0, 1.07, 0, 0.32, 0.06, 0.18, BLACK, m);
    for (const s of [0, Math.PI]) { const side = m.clone().multiply(new THREE.Matrix4().makeRotationY(s)), p = new THREE.Vector3(), put = (u, v) => p.set(u, 0.74 + v, -0.096).applyMatrix4(side).toArray(); b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 20).rotateX(Math.PI / 2), c("#2c5aa0"), side.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.74, -0.086)));
      b.quad(put(-0.07, 0.04), put(-0.04, 0.07), put(0.05, -0.02), put(0.02, -0.05), WHITE); b.tri(put(0.07, -0.07), put(0.075, 0.02), put(-0.02, -0.075), WHITE); }
  },
  /** A post with blue panels for whoever is coming towards it, and a round one under them. */
  sign: (b, m, { high, panels = [], disc, no, arrow }) => {
    rod(b, [0, -0.2, 0], [0, high, 0], 0.045, BLACK, m, 8);
    for (const { y, wide, high: tall, on, says, ink, fill = 0.5 } of panels) { box(b, 0, y, -0.055, wide + 0.03, tall + 0.03, 0.012, WHITE, m); box(b, 0, y, -0.063, wide, tall, 0.012, c(on), m); const p = new THREE.Vector3(); says.forEach(([text, part], i) => { const size = Math.min((tall / says.length) * fill, (wide * part) / boards(text, 1).width), { boards: four, width } = boards(text, size); for (const q of four) b.quad(...q.map(([u, v]) => p.set(width / 2 - u, y + tall / 2 - ((i + 0.5) * tall) / says.length - size / 2 + v, -0.076).applyMatrix4(m).toArray()), ink ? c(ink) : WHITE); }); }
    if (disc) { b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.012, 22).rotateX(Math.PI / 2), c("#2c5aa0"), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, disc, -0.06))); for (const [x, y, w, h] of [[0, 0.09, 0.05, 0.05], [0, 0, 0.07, 0.11], [-0.02, -0.1, 0.025, 0.1], [0.02, -0.1, 0.025, 0.1]]) box(b, x, disc + y, -0.07, w, h, 0.006, WHITE, m); }
    // A red one with a bar where there is no way in, and a blue one with an arrow where there is no way out.
    if (no) { b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 26).rotateX(Math.PI / 2), RED, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, no, -0.06))); box(b, 0, no, -0.07, 0.44, 0.1, 0.006, WHITE, m); }
    if (arrow) { box(b, 0, arrow, -0.055, 0.45, 0.6, 0.012, WHITE, m); box(b, 0, arrow, -0.063, 0.42, 0.57, 0.012, c("#2c5aa0"), m); box(b, 0, arrow - 0.05, -0.072, 0.07, 0.34, 0.006, WHITE, m); const p = new THREE.Vector3(), put = (u, v) => p.set(u, arrow + v, -0.076).applyMatrix4(m).toArray(); b.tri(put(-0.13, 0.08), put(0, 0.23), put(0.13, 0.08), WHITE); }
  },
  bollard: (b, m, { band, on }) => { if (on) { cylinder(b, 0.045, 0.045, 1.05, -0.1, c(on), m); return; } cylinder(b, 0.062, 0.078, 0.9, -0.1, BLACK, m); cylinder(b, 0.076, 0.076, 0.035, 0.8, BLACK, m); cylinder(b, 0.045, 0.074, 0.06, 0.835, BLACK, m); if (band) cylinder(b, 0.068, 0.07, 0.15, 0.62, WHITE, m); },
  pillar: (b, m) => { cylinder(b, 0.26, 0.26, 0.26, -0.1, BLACK, m, 20); cylinder(b, 0.23, 0.23, 1.14, 0.16, RED, m, 20); cylinder(b, 0.285, 0.265, 0.07, 1.3, RED, m, 20); cylinder(b, 0.05, 0.27, 0.13, 1.37, RED, m, 20); box(b, 0, 1.18, -0.228, 0.28, 0.045, 0.02, BLACK, m); box(b, 0, 0.64, -0.224, 0.27, 0.62, 0.016, c("#b52a25"), m); box(b, 0, 0.98, -0.232, 0.15, 0.18, 0.012, WHITE, m); },
  bin: (b, m) => { box(b, 0, 0.42, 0, 0.5, 0.84, 0.5, BLACK, m); box(b, 0, 1.14, 0, 0.52, 0.12, 0.52, BLACK, m); for (const x of [-0.23, 0.23]) for (const z of [-0.23, 0.23]) box(b, x, 0.95, z, 0.04, 0.3, 0.04, BLACK, m); },
  /** Doors on a plinth under a lid, one to a cabinet or two to a wide one. */
  cabinet: (b, m, { wide = 1.1, tall = 1.29, deep = 0.42, on }) => {
    const paint = on ? c(on) : GREEN, two = wide > 0.8, leaf = paint.clone().multiplyScalar(1.1);
    box(b, 0, tall / 2, 0, wide, tall, deep, paint, m); box(b, 0, tall + 0.03, 0, wide + 0.06, 0.06, deep + 0.06, paint.clone().multiplyScalar(0.82), m); box(b, 0, 0.05, 0, wide + 0.05, 0.12, deep + 0.05, BLACK, m);
    for (const s of two ? [-1, 1] : [0]) { box(b, (s * wide) / 4, tall * 0.52, -deep / 2 - 0.006, wide / (two ? 2 : 1) - 0.08, tall * 0.84, 0.012, leaf, m); box(b, (s * wide) / 4 + (s ? -s : 1) * (wide / (two ? 4 : 2) - 0.12), tall * 0.55, -deep / 2 - 0.02, 0.03, 0.12, 0.03, BLACK, m); }
  },
  /** A plain hoop to lock a bicycle to, which runs the way it faces. */
  hoop: (b, m) => { const p = new THREE.Vector3(), put = (z, y) => [...p.set(0, y, z).applyMatrix4(m).toArray(), 0.026]; b.tube([put(-0.37, -0.1), put(-0.37, 0.62), put(-0.33, 0.74), put(-0.22, 0.8), put(0.22, 0.8), put(0.33, 0.74), put(0.37, 0.62), put(0.37, -0.1)], STEEL, { sides: 7 }); },
  /** A telephone kiosk: four posts under a round roof, glass on three sides that only its rails and a shine tell of, and the telephone at the back. */
  kiosk: (b, m) => {
    const FRAME = c("#3a4247"), PANE = c("#9fb4ba");
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) box(b, x, 1.0, z, 0.055, 2.2, 0.055, FRAME, m);
    for (const y of [0.24, 1.02, 1.94]) { box(b, 0, y, 0.42, 0.84, 0.045, 0.03, FRAME, m); for (const x of [-0.42, 0.42]) box(b, x, y, 0, 0.03, 0.045, 0.84, FRAME, m); }
    box(b, 0, 2.08, 0, 0.92, 0.2, 0.92, FRAME, m); b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.92, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.42, 1), FRAME, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.17, 0)));
    for (const s of [0, 1, 2, 3]) { const side = m.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2)), p = new THREE.Vector3(), { boards: four, width } = boards("TELEPHONE", 0.1); for (const q of four) b.quad(...q.map(([u, v]) => p.set(width / 2 - u, 2.03 + v, -0.468).applyMatrix4(side).toArray()), WHITE); }
    // A cut of light across each pane stands for the glass.
    for (const s of [1, 2, 3]) { const side = m.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2)), p = new THREE.Vector3(), put = (u, y) => p.set(u, y, -0.418).applyMatrix4(side).toArray(); b.quad(put(-0.36, 1.2), put(-0.2, 1.2), put(0.16, 1.88), put(0, 1.88), PANE); b.quad(put(-0.12, 1.2), put(-0.06, 1.2), put(0.3, 1.88), put(0.24, 1.88), PANE); }
    box(b, 0, 1.28, 0.33, 0.5, 0.72, 0.12, STEEL, m); box(b, 0, 1.0, 0.24, 0.5, 0.03, 0.26, STEEL, m); box(b, -0.13, 1.34, 0.25, 0.06, 0.26, 0.06, BLACK, m); box(b, 0.09, 1.3, 0.262, 0.16, 0.18, 0.02, BLACK, m); box(b, 0.06, 1.52, 0.262, 0.28, 0.08, 0.02, WHITE, m);
  },
  /** The name of a street, on two short posts. */
  plate: (b, m, { says }) => {
    for (const s of [-1, 1]) box(b, s * 0.42, 0.38, 0.03, 0.05, 0.92, 0.05, BLACK, m);
    box(b, 0, 0.66, 0, 1.2, 0.3, 0.02, BLACK, m); box(b, 0, 0.66, -0.012, 1.16, 0.26, 0.012, WHITE, m);
    const { boards: four, width } = boards(says, 0.115, { solid: 0.8, space: 0.16 }), fit = Math.min(1, 1.04 / width), p = new THREE.Vector3();
    for (const q of four) b.quad(...q.map(([u, v]) => p.set((width / 2 - u) * fit, 0.66 + v - 0.0575, -0.024).applyMatrix4(m).toArray()), BLACK);
  },
  wheelie: (b, m, { on }) => {
    const paint = c(on), lid = paint.clone().multiplyScalar(1.25), at = m.clone();
    b.add(new THREE.CylinderGeometry(0.4, 0.33, 0.95, 4, 1).rotateY(Math.PI / 4), paint, at.multiply(new THREE.Matrix4().makeTranslation(0, 0.53, 0)));
    box(b, 0, 1.03, 0.02, 0.6, 0.06, 0.66, lid, m); box(b, 0, 1.0, 0.36, 0.5, 0.05, 0.07, lid, m);
    for (const x of [-0.25, 0.25]) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10).rotateZ(Math.PI / 2), BLACK, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0.1, 0.28)));
  },
  // Yellow, so that everybody slows down for it and nobody else.
  camera: (b, m) => { box(b, 0, 1.35, 0, 0.18, 2.9, 0.18, BLACK, m); box(b, 0, 3.08, 0, 0.42, 0.62, 0.72, AMBER, m); box(b, 0, 3.42, 0.04, 0.5, 0.08, 0.84, AMBER, m); box(b, 0, 3.12, -0.37, 0.28, 0.34, 0.02, BLACK, m); box(b, 0.3, 2.92, -0.1, 0.24, 0.26, 0.3, AMBER, m); },
  stool: (b, m) => { const WOOD = c("#b98a52"); box(b, 0, 0.44, 0, 0.34, 0.05, 0.34, WOOD, m); for (const x of [-1, 1]) for (const z of [-1, 1]) rod(b, [x * 0.12, 0.42, z * 0.12], [x * 0.17, 0, z * 0.17], 0.016, WOOD, m); for (const s of [-1, 1]) { rod(b, [-0.15, 0.17, s * 0.15], [0.15, 0.17, s * 0.15], 0.011, WOOD, m); } },
  /** What a shop puts out on the pavement, the same on both sides. */
  board: (b, m, { frame, on, says }) => {
    for (const turn of [0, Math.PI]) {
      const side = m.clone().multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationX(-0.17)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.17));
      box(b, 0, 0.5, 0, 0.62, 1.0, 0.03, c(frame), side); box(b, 0, 0.55, -0.018, 0.52, 0.8, 0.02, c(on), side);
      const step = 0.72 / says.length, p = new THREE.Vector3();
      says.forEach(([text, colour], i) => { const size = Math.min(step * 0.62, 0.44 / boards(text, 1, { solid: 0.86 }).width), { boards: four, width } = boards(text, size, { solid: 0.86 }), up = 0.55 + 0.36 - (i + 0.5) * step - size / 2; for (const q of four) b.quad(...q.map(([u, v]) => p.set(width / 2 - u, up + v, -0.045).applyMatrix4(side).toArray()), c(colour)); });
    }
  },
  /** A palm with a coat of old leaves under its head, `high` metres to the top of the trunk. */
  palm: (b, m, { high }) => {
    const BARK = c("#7d6b55"), OLD = c("#9a8a5e"), LEAF = ["#5f7a3f", "#71894a", "#4f6a38"].map(c), p = new THREE.Vector3(), blade = (from, to, wide, colour, droop) => {
      const a = new THREE.Vector3(...from), z = new THREE.Vector3(...to), side = new THREE.Vector3().subVectors(z, a).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(wide), mid = a.clone().lerp(z, 0.5); mid.y += droop;
      const at = (v, s) => p.copy(v).addScaledVector(side, s).applyMatrix4(m).toArray();
      b.quad(at(a, -0.6), at(a, 0.6), at(mid, 1), at(mid, -1), colour); b.quad(at(mid, -1), at(mid, 1), at(z, 0.1), at(z, -0.1), colour);
    };
    cylinder(b, 0.12, 0.2, high + 0.3, -0.3, BARK, m, 9);
    for (let k = 0; k < 90; k++) { const a = k * 2.39996, lift = Math.sin(((k + 0.5) / 90) * 1.9 - 0.75), out = Math.cos(Math.asin(lift)), long = 0.95 + 0.2 * ((k * 7) % 5) / 5; blade([0, high, 0], [Math.cos(a) * out * long, high + lift * long - 0.06, Math.sin(a) * out * long], 0.032, lift < -0.45 ? OLD : LEAF[k % 3], 0.05); }
  },
  pole: (b, m, { high }) => { cylinder(b, 0.2, 0.22, 0.4, -0.1, WHITE, m, 12); cylinder(b, 0.105, 0.16, high, 0, WHITE, m, 12); cylinder(b, 0.07, 0.07, 0.3, high, BLACK, m, 8); box(b, 0, high + 0.35, -0.08, 0.14, 0.14, 0.34, BLACK, m); },
  /** Window frames leaning on a wall, one before the other. */
  frames: (b, m, { many = 3 }) => { for (let k = 0; k < many; k++) { const lean = m.clone().multiply(new THREE.Matrix4().makeTranslation((k % 2) * 0.3 - 0.1, 0, -0.12 * k)).multiply(new THREE.Matrix4().makeRotationX(0.16)), w = 0.9 + (k % 3) * 0.12, h = 1.9 - (k % 2) * 0.25; box(b, 0, h / 2, 0, w, h, 0.05, WHITE, lean); for (const s of [-1, 1]) box(b, s * w * 0.24, h / 2, 0, w * 0.4, h - 0.2, 0.062, c("#8fa0a8"), lean); } },
  // For hire, from nobody in particular.
  hire: (b, m) => { bicycle(b, m, { frame: c("#eeeae0"), fork: c("#4fa06a"), guards: 1, basket: c("#4fa06a"), tyre: 0.026 }); for (const s of [-0.03, 0.03]) box(b, s, 0.62, 0.52, 0.012, 0.24, 0.5, BLACK, m); rod(b, [0.05, 0.3, 0.16], [0.17, 0.0, 0.2], 0.012, BLACK, m); },
};

Object.assign(KINDS, OUTSIDE);

/** Where a thing stands, as the matrix that every kind is drawn with. */
export const standing = ({ x, y, f = 0, lean = 0 }, z, at = new THREE.Matrix4()) => at.compose(new THREE.Vector3(x, z, -y), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-f * Math.PI) / 180, lean, "YXZ")), new THREE.Vector3(1, 1, 1));

/** The things that stand in the street where the photographs have them, all in one piece. */
export function createStreet(world, material, casts, ground, plate) {
  const b = builder(), cloth = builder(), flags = [], at = new THREE.Matrix4();
  for (const one of world.street) {
    const { k, x, y, up = 0 } = one, foot = ground(x, y);
    if (k === "feather") flags.push([cloth.corners, x, -y, foot + up]);
    KINDS[k]?.(k === "feather" ? cloth : b, standing(one, foot, at), one);
  }
  const group = new THREE.Group();
  group.add(casts.add(new THREE.Mesh(b.geometry(), material)));
  if (!flags.length) return group;
  // Each corner of a flag knows how far out from the pole it is, how far up, and whose it is, for the wind.
  const g = cloth.geometry(), p = g.attributes.position, fly = new Float32Array(p.count * 3);
  flags.forEach(([first, x, z, foot], n) => { for (let i = first; i < (flags[n + 1]?.[0] ?? p.count); i++) fly.set([Math.max(0, Math.hypot(p.getX(i) - x, p.getZ(i) - z) - 0.03), Math.max(0, p.getY(i) - foot), (n * 0.618) % 1], i * 3); });
  g.setAttribute("fly", new THREE.BufferAttribute(fly, 3));
  group.add(casts.add(new THREE.Mesh(g, solidMaterial(plate, { flies: true }))));
  return group;
}
