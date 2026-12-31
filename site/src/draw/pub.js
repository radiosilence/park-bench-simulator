// The inside of the Black Horse & Barrow: one long room with the bar across the back of it, tables under the windows, a fire at the far end
// and whoever is always in. Everything is in metres as draw/shopkit.js has them. Whoever is in here is made up, and so is what is on the walls.
import * as THREE from "three";
import { flatCap } from "./people.js";
import { nutsBag } from "./glass.js";
import { crispBag } from "./fare.js";
import { bars, holeOf, leaf, LEAF, pierced } from "./pubfront.js";
import { face } from "./shopfronts.js";
import { FLOOR, EYES, boxer, staffOf } from "./shopkit.js";
import { PRINT } from "./vehicles.js";
import { dog } from "./pubdog.js";

const c = (hex) => new THREE.Color(hex), at3 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), chance = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
const X0 = 0.32, X1 = 14.25, HIGH = 3.95, BACK = -8.4, DADO = 1.24, WALL = -0.16; // of the room, and the inner face of the front
const BAR = { x0: 4.7, x1: 12.3, near: -5.5, far: -6.12, top: 1.2 }, STANDS = -6.75, SHELF = -8.02; // the bar, whoever is behind it, and the front of what is behind them
const TABLE = FLOOR + 0.75, SEAT = FLOOR + 0.535;
const OAK = c("#6b4128"), DEAL = c("#8a5a36"), PALE = c("#a8743f"), GREEN = c("#2f4f44"), OCHRE = c("#d6ab66"), CREAM = c("#ece2c8"), BRASS = c("#d0a448"), IRON = c("#2b2d30"), RED = c("#7d2f2c"), GLOW = c("#ffe4a4"), INK = c("#1f2225"), STEEL = c("#b4bbb9");
/** The tables: where the middle of each is, how wide it is, and where the chairs are, as [across, in]. */
const TABLES = [
  { x: 5.85, z: -1.35, r: 0.4, chairs: [[6.72, -1.72], [5.02, -1.2]] },
  { x: 9.35, z: -1.35, r: 0.44, chairs: [[8.5, -1.42], [10.2, -1.42]] },
  { x: 12.2, z: -3.25, r: 0.42, chairs: [[11.38, -3.5], [12.95, -4.3]] },
  { x: 2.05, z: -6.55, r: 0.42, chairs: [[2.05, -7.42], [1.2, -6.4]] },
  { x: 2.5, z: -3.7, r: 0.4, chairs: [[1.62, -3.75]] },
];
/** Which way somebody looks who has a place in front of them, clockwise from the back of the room. */
const towards = ([x, z], [u, w]) => (Math.atan2(u - x, z - w) * 180) / Math.PI;
const chairAt = (t, i) => [...TABLES[t].chairs[i], towards(TABLES[t].chairs[i], [TABLES[t].x, TABLES[t].z])];
const HEARTH = { z: -3.3, wide: 1.15, high: 1.06 };

function chair(b, x, z, bearing) {
  const a = (bearing * Math.PI) / 180, m = at3(x, FLOOR, z).multiply(new THREE.Matrix4().makeRotationY(-a)), box = (u, v, w, su, sv, sw, colour) => b.add(new THREE.BoxGeometry(su, sv, sw), colour, m.clone().multiply(at3(u, v, w)));
  box(0, 0.45, 0, 0.43, 0.035, 0.42, DEAL); box(0, 0.475, 0, 0.38, 0.02, 0.37, RED);
  for (const s of [-1, 1]) { box(s * 0.19, 0.22, -0.18, 0.035, 0.44, 0.035, OAK); box(s * 0.19, 0.46, 0.2, 0.035, 0.92, 0.035, OAK); box(s * 0.095, 0.7, 0.2, 0.022, 0.36, 0.018, OAK); }
  box(0, 0.88, 0.2, 0.42, 0.09, 0.03, DEAL); box(0, 0.56, 0.2, 0.36, 0.04, 0.022, OAK); box(0, 0.16, 0, 0.36, 0.022, 0.022, OAK);
}
function table(b, { x, z, r }) {
  b.add(new THREE.CylinderGeometry(r, r, 0.035, 28), PALE, at3(x, TABLE - 0.0175, z)); b.add(new THREE.CylinderGeometry(r * 0.94, r * 0.9, 0.05, 24), OAK, at3(x, TABLE - 0.06, z));
  b.tube([[x, FLOOR + 0.08, z, 0.05], [x, FLOOR + 0.3, z, 0.035], [x, FLOOR + 0.55, z, 0.045], [x, TABLE - 0.06, z, 0.06]], IRON, { sides: 10 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.tube([[x, FLOOR + 0.12, z, 0.035], [x + Math.cos(a) * 0.2, FLOOR + 0.1, z + Math.sin(a) * 0.2, 0.028], [x + Math.cos(a) * 0.31, FLOOR + 0.02, z + Math.sin(a) * 0.31, 0.024]], IRON, { sides: 7 }); }
  // Mats, one of them torn into four.
  for (const [u, w, t] of [[0.17, 0.09, 0.3], [-0.12, -0.17, 1.1]]) b.add(new THREE.BoxGeometry(0.094, 0.003, 0.094).rotateY(t), u > 0 ? CREAM : c("#c9574a"), at3(x + u * r * 2, TABLE + 0.0015, z + w));
}

/** Everything that stands there whoever comes in. */
function furnish(b, shop, l) {
  const box = boxer(b), back = face(b, [0, 0, l, 0], () => 0), left = face(b, [X0, 0, X0, 9], () => 0), right = face(b, [X1, 9, X1, 0], () => 0), can = (x, y, z, r, h, colour, sides = 12, base = 0) => b.add(new THREE.CylinderGeometry(r, r, h, sides), colour, at3(x, y + h / 2, z), base);
  const front = (four, colour, base) => b.quad(...four, colour, base, [0, 0, -1]), holes = shop.bays.map(holeOf).filter((h) => h && h.s < X1 - 0.5);
  // Boards, a worn carpet round the bar, and a mat by the door.
  for (let i = 0, x = X0; x < X1; i++, x += 0.232) for (let j = 0; j < 3; j++) { const z0 = j ? -((j - 1) * 3.4 + 1.2 + (i % 4) * 0.8) : 0.1, z1 = j === 2 ? BACK : -(j * 3.4 + 1.2 + (i % 4) * 0.8); b.quad([x, FLOOR, z0], [Math.min(X1, x + 0.226), FLOOR, z0], [Math.min(X1, x + 0.226), FLOOR, z1], [x, FLOOR, z1], c(["#8f6640", "#875e3a", "#966c45", "#7f5836"][(i * 3 + j * 2) % 4]), 0, [0, 1, 0]); b.quad([x + 0.226, FLOOR, z0], [x + 0.232, FLOOR, z0], [x + 0.232, FLOOR, z1], [x + 0.226, FLOOR, z1], c("#5f4229"), 0, [0, 1, 0]); }
  { const [a, e, n, f] = [4.2, 12.5, -3.35, BAR.near + 0.04], y = FLOOR + 0.006; b.quad([a, y, n], [e, y, n], [e, y, f], [a, y, f], RED, 0, [0, 1, 0]); for (const k of [0.1, 0.16]) for (const [p, q, r, s] of [[a + k, n - k, e - k, n - k - 0.025], [a + k, f + k + 0.025, e - k, f + k]]) b.quad([p, y + 0.002, q], [r, y + 0.002, q], [r, y + 0.002, s], [p, y + 0.002, s], c("#c89a4e"), 0, [0, 1, 0]); for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) { const x = a + 0.36 + i * 0.306, z = n - 0.34 - j * 0.36 - (i % 2) * 0.18, r = 0.05; if (z > f + 0.3) b.quad([x - r, y + 0.002, z], [x, y + 0.002, z + r], [x + r, y + 0.002, z], [x, y + 0.002, z - r], c(j % 2 ? "#c89a4e" : "#a5473a"), 0, [0, 1, 0]); } }
  box(1.1, 3.1, FLOOR, FLOOR + 0.014, -0.35, -1.25, c("#4a4038"));
  // Three walls: green to the height of a chair, and what was once cream over it.
  const run = (f, s0, s1) => { f.quad(s0, s1, FLOOR, HIGH, 0, OCHRE); f.quad(s0, s1, FLOOR, DADO, 0.012, GREEN); f.quad(s0, s1, FLOOR, FLOOR + 0.16, 0.02, c("#223a33")); f.slab(s0, s1, DADO, DADO + 0.06, 0.045, DEAL, 0); for (let s = s0 + 0.3; s < s1 - 0.1; s += 0.62) { f.quad(s, s + 0.44, FLOOR + 0.26, DADO - 0.1, 0.02, c("#294539")); f.quad(s + 0.03, s + 0.41, FLOOR + 0.29, DADO - 0.13, 0.026, c("#35594d")); } f.slab(s0, s1, HIGH - 0.34, HIGH - 0.28, 0.05, CREAM, 0); f.quad(s0, s1, HIGH - 0.28, HIGH, 0.01, CREAM); };
  { const f = { quad: (s0, s1, h0, h1, d, ...more) => back.quad(s0, s1, h0, h1, BACK + d, ...more), slab: (s0, s1, h0, h1, d, colour, from = 0) => back.slab(s0, s1, h0, h1, BACK + d, colour, BACK + from) }; run(f, X0, X1); }
  run(left, -0.1, -BACK); run(right, 9 + BACK, 9.1);
  // The front from inside, with a sill to put a glass on.
  const inner = [], put = (four, colour, base) => (inner.push(1), front(four, colour, base));
  pierced(put, holes, [X0, X1, FLOOR, HIGH], WALL, OCHRE, 0.02, CREAM);
  pierced((four, colour) => front(four.map(([x, y, z]) => [x, y, z - 0.012]), colour), holes.map((h) => ({ ...h, spring: 9, rise: 0 })), [X0, X1, FLOOR, DADO], WALL, GREEN);
  for (const { s, wide, sill } of holes.filter((h) => h.sill)) { box(s - wide / 2 - 0.1, s + wide / 2 + 0.1, sill - 0.05, sill, 0.02, WALL - 0.16, DEAL); bars(front, { s, wide, sill, spring: 2.95, rise: 0.8 }, -0.02); }
  for (const { s, wide } of holes.filter((h) => !h.sill)) for (const m of [-1, 1]) box(s + m * (wide / 2 + 0.06) - 0.06, s + m * (wide / 2 + 0.06) + 0.06, FLOOR, 2.95, WALL - 0.03, WALL, DEAL);
  // Curtains that are never drawn.
  for (const { s, wide } of holes.filter((h) => h.sill)) for (const m of [-1, 1]) for (let i = 0; i < 4; i++) box(s + m * (wide / 2 + 0.05 + i * 0.05) - 0.03, s + m * (wide / 2 + 0.05 + i * 0.05) + 0.03, 0.75, 3.5, WALL - 0.05 - 0.03 * (i % 2), WALL - 0.02, c(i % 2 ? "#6d2826" : "#873633"));
  for (const { s, wide } of holes.filter((h) => h.sill)) b.tube([[s - wide / 2 - 0.32, 3.52, WALL - 0.07, 0.018], [s + wide / 2 + 0.32, 3.52, WALL - 0.07, 0.018]], BRASS, { sides: 6 });
  // A ceiling that has been painted the colour that it was going anyway, with beams.
  b.quad([X0, HIGH, 0.05], [X1, HIGH, 0.05], [X1, HIGH, BACK], [X0, HIGH, BACK], c("#b98d58"), 0, [0, -1, 0]);
  for (let x = 1.9; x < X1; x += 2.35) { box(x - 0.09, x + 0.09, HIGH - 0.2, HIGH, 0, BACK, OAK); }

  // The bar: panels, a rail for the feet, and a top that has been wiped every day since it was put in.
  const { x0, x1, near, far, top } = BAR;
  box(x0, x1, FLOOR, top - 0.06, near, far, OAK); box(x0 - 0.06, x1 + 0.06, top - 0.06, top, near + 0.09, far - 0.04, c("#4d2c1c")); box(x0 - 0.04, x1 + 0.04, top - 0.1, top - 0.06, near + 0.05, far, DEAL); box(x0, x1, FLOOR, FLOOR + 0.14, near + 0.012, near - 0.05, INK);
  for (let s = x0 + 0.12; s < x1 - 0.4; s += 0.76) { back.quad(s, s + 0.62, FLOOR + 0.24, top - 0.2, near + 0.014, DEAL); back.quad(s + 0.05, s + 0.57, FLOOR + 0.29, top - 0.25, near + 0.022, c("#7a4c2c")); back.quad(s + 0.09, s + 0.53, FLOOR + 0.33, top - 0.29, near + 0.028, OAK); }
  b.tube([[x0 + 0.05, FLOOR + 0.17, near + 0.16, 0.022], [x1 - 0.05, FLOOR + 0.17, near + 0.16, 0.022]], BRASS, { sides: 9 }); for (let s = x0 + 0.4; s < x1; s += 1.75) b.tube([[s, FLOOR + 0.17, near + 0.16, 0.014], [s, FLOOR + 0.15, near, 0.014]], BRASS, { sides: 6 });
  // Hand pumps, each with its clip.
  for (const [i, [name, on, ink]] of [["MARE'S TALE", "#2f4f44", "#f3e2b0"], ["OLD BARROW", "#8f3a2c", "#f6e9c8"], ["STUMP", "#e0b04a", "#2b2320"]].entries()) {
    const s = 6.42 + i * 0.3, z = far + 0.2; box(s - 0.045, s + 0.045, top, top + 0.16, z + 0.05, z - 0.05, BRASS); b.tube([[s, top + 0.14, z, 0.014], [s, top + 0.2, z, 0.012], [s, top + 0.25, z, 0.02], [s, top + 0.38, z, 0.026], [s, top + 0.46, z, 0.018]], i === 1 ? c("#2b2320") : CREAM, { sides: 10 }); b.add(new THREE.SphereGeometry(0.022, 10, 7), BRASS, at3(s, top + 0.475, z));
    b.tube([[s, top + 0.13, z + 0.05, 0.009], [s, top + 0.17, z + 0.12, 0.009], [s, top + 0.12, z + 0.13, 0.008]], BRASS, { sides: 6 });
    b.add(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 20).rotateX(Math.PI / 2), c(on), at3(s, top + 0.27, z + 0.045)); back.words([[name, ink]], s, top + 0.258, 0.021, 0.105, z + 0.052);
  }
  // A font for lager, lit from inside so that nobody need ask.
  { const z = far + 0.2, s0 = 7.72, s1 = 8.7; for (const s of [s0 + 0.12, s1 - 0.12]) b.tube([[s, top, z, 0.04], [s, top + 0.03, z, 0.03], [s, top + 0.27, z, 0.03]], STEEL, { sides: 12 }); b.tube([[s0, top + 0.3, z, 0.048], [s1, top + 0.3, z, 0.048]], STEEL, { sides: 14 }); for (let i = 0; i < 4; i++) { const s = s0 + 0.12 + i * 0.247; b.tube([[s, top + 0.3, z + 0.04, 0.013], [s, top + 0.27, z + 0.1, 0.012], [s, top + 0.21, z + 0.1, 0.01]], STEEL, { sides: 7 }); b.tube([[s, top + 0.33, z + 0.03, 0.008], [s, top + 0.42, z + 0.05, 0.013]], INK, { sides: 7 }); box(s - 0.045, s + 0.045, top + 0.36, top + 0.52, z + 0.012, z - 0.012, c(["#1d4654", "#c9a23a", "#8f2f2a", "#e6e2d6"][i]), PRINT); back.quad(s - 0.03, s + 0.03, top + 0.43, top + 0.46, z + 0.02, c(["#f6e9c8", "#2b2320", "#f6e9c8", "#8f2f2a"][i]), PRINT); } }
  for (const [s0, s1] of [[6.2, 7.25], [7.68, 8.76]]) { box(s0, s1, top, top + 0.006, far + 0.36, far + 0.1, c("#5d6b4a")); box(s0, s1, top + 0.001, top + 0.008, far + 0.33, far + 0.3, CREAM); }
  // A jar of eggs, a tin for the lifeboats, napkins, and the lamps that hang over all of it.
  can(5.25, top, far + 0.26, 0.085, 0.24, c("#d8dcc4"), 18); can(5.25, top + 0.24, far + 0.26, 0.07, 0.035, c("#b8413a"), 16); for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(0.03, 9, 7).scale(1, 1.25, 1), CREAM, at3(5.25 + Math.cos(i * 1.3) * 0.058, top + 0.06 + i * 0.03, far + 0.26 + Math.sin(i * 1.3) * 0.06));
  box(10.7, 10.86, top, top + 0.13, far + 0.36, far + 0.2, c("#2b5f9a")); box(10.71, 10.85, top + 0.13, top + 0.15, far + 0.35, far + 0.21, c("#e8762a"));
  // The till, on the inner side of the bar.
  box(9.35, 9.75, top, top + 0.08, far + 0.24, far + 0.02, INK); b.add(new THREE.BoxGeometry(0.34, 0.24, 0.02), INK, at3(9.55, top + 0.22, far + 0.12).multiply(new THREE.Matrix4().makeRotationX(0.25)));

  // Behind it: fridges with their lights on, a shelf, and a mirror with everything standing in front of it.
  box(x0 + 0.1, x1 - 0.1, FLOOR, FLOOR + 0.92, SHELF, BACK, OAK); box(x0 + 0.05, x1 - 0.05, FLOOR + 0.92, FLOOR + 0.97, SHELF + 0.05, BACK, c("#4d2c1c"));
  for (const [s0, s1] of [[5, 7.1], [7.3, 9.4], [9.6, 11.9]]) {
    back.quad(s0, s1, FLOOR + 0.1, FLOOR + 0.86, SHELF + 0.01, c("#f0e6c4"), PRINT); for (const y of [0.12, 0.49]) { box(s0, s1, FLOOR + y - 0.02, FLOOR + y, SHELF + 0.08, SHELF, STEEL); for (let i = 0, s = s0 + 0.07; s < s1 - 0.05; i++, s += 0.092) { const colour = c(["#4f6f3a", "#7a4a24", "#b8413a", "#e6c65a", "#3f7f8a", "#6b2f4a"][(Math.floor(i / 4) + Math.round(y * 5) + Math.round(s0)) % 6]); can(s, FLOOR + y, SHELF + 0.045, 0.03, 0.17, colour, 9); can(s, FLOOR + y + 0.17, SHELF + 0.045, 0.012, 0.07, colour, 6); can(s, FLOOR + y + 0.05, SHELF + 0.045, 0.031, 0.06, CREAM, 9); } }
    for (const s of [s0, (s0 + s1) / 2, s1]) box(s - 0.025, s + 0.025, FLOOR + 0.06, FLOOR + 0.9, SHELF + 0.1, SHELF, INK); box(s0, s1, FLOOR + 0.84, FLOOR + 0.9, SHELF + 0.1, SHELF, INK);
  }
  // The mirror has the lamps in it, and the backs of the bottles.
  back.quad(x0 + 0.35, x1 - 0.35, 1.2, 3.05, BACK + 0.03, c("#8f7f62")); back.quad(x0 + 0.45, x1 - 0.45, 1.25, 2.98, BACK + 0.036, c("#b5a47e")); for (const s of [5.6, 6.5, 8.6, 10.4]) back.quad(s, s + 0.36, 1.25, 2.98, BACK + 0.04, c("#c4b48e"));
  for (const s of [x0 + 0.3, 7.2, 9.5, x1 - 0.3]) { box(s - 0.08, s + 0.08, 1.1, 3.1, BACK + 0.2, BACK, OAK); box(s - 0.11, s + 0.11, 3.0, 3.12, BACK + 0.24, BACK, DEAL); } box(x0 + 0.15, x1 - 0.15, 3.1, 3.42, BACK + 0.26, BACK, OAK); box(x0 + 0.05, x1 - 0.05, 3.42, 3.5, BACK + 0.34, BACK, DEAL); back.words([["ESTABLISHED A LONG TIME", "#d9b45c"]], (x0 + x1) / 2, 3.18, 0.15, 5, BACK + 0.268, { serif: 1 });
  for (const y of [1.62, 2.12]) { box(x0 + 0.4, x1 - 0.4, y - 0.03, y, BACK + 0.22, BACK, DEAL); }
  for (let row = 0; row < 3; row++) for (let i = 0, s = x0 + 0.5; s < x1 - 0.5; i++, s += 0.105 + chance(i + row * 40) * 0.03) {
    if ([7.2, 9.5].some((p) => Math.abs(p - s) < 0.13) || (row && s > 8 && s < 9.35) || (!row && ((s > 5.55 && s < 6.25) || (s > 9.6 && s < 10.2)))) continue;
    const y = [FLOOR + 0.97, 1.62, 2.12][row], k = Math.floor(chance(i * 3 + row * 17) * 7), glass = c(["#7a4a24", "#cfe0d6", "#3f6a48", "#d8a850", "#8a3a34", "#e6e2cf", "#4a5f8a"][k]), h = 0.17 + 0.05 * chance(i + row);
    if (row === 1 && i % 9 > 5) { can(s, y, BACK + 0.12, 0.036, 0.13, c("#e3ebe6"), 10); continue; } // a run of clean glasses
    can(s, y, BACK + 0.12, 0.036, h, glass, 10); can(s, y + h, BACK + 0.12, 0.013, 0.08, glass, 7); can(s, y + h + 0.08, BACK + 0.12, 0.016, 0.02, c("#c9a23a"), 7); can(s, y + 0.04, BACK + 0.12, 0.037, 0.08, k % 2 ? CREAM : c("#e6cf8a"), 10);
  }
  // Spirits, upside down on their measures.
  box(8.02, 9.32, 2.42, 2.47, BACK + 0.16, BACK, IRON); for (let i = 0; i < 6; i++) { const s = 8.14 + i * 0.21, glass = c(["#c98a3a", "#dfe9e4", "#8f4a24", "#dfe9e4", "#b8762f", "#6b8f5a"][i]); can(s, 2.02, BACK + 0.14, 0.04, 0.28, glass, 12); can(s, 1.95, BACK + 0.14, 0.018, 0.07, glass, 8); can(s, 1.86, BACK + 0.14, 0.022, 0.09, STEEL, 10); can(s, 2.09, BACK + 0.14, 0.041, 0.13, i % 2 ? c("#8f2f2a") : CREAM, 12); }
  // Crisps in their boxes, nuts on a card, and the bell.
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) crispBag(b, at3(5.66 + i * 0.165, FLOOR + 0.975 + j * 0.001, BACK + 0.2 - j * 0.05), { on: ["#2f7fa8", "#c8452f", "#4f8a45", "#2f7fa8"][i], band: "#f6e9c8", plain: true });
  box(9.66, 10.14, 1.16, 1.59, BACK + 0.11, BACK + 0.09, c("#c8452f")); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) nutsBag(b, at3(9.73 + i * 0.113, 1.2 + j * 0.17, BACK + 0.13));
  { const s = 11.35; b.tube([[s, 2.6, BACK + 0.2, 0.012], [s, 2.58, BACK + 0.32, 0.012]], IRON, { sides: 6 }); b.tube([[s, 2.55, BACK + 0.32, 0.03], [s, 2.47, BACK + 0.32, 0.06], [s, 2.4, BACK + 0.32, 0.105], [s, 2.385, BACK + 0.32, 0.11]], BRASS, { sides: 16 }); b.tube([[s, 2.4, BACK + 0.32, 0.008], [s, 2.16, BACK + 0.32, 0.008]], RED, { sides: 5 }); }
  // What is on, in chalk.
  { const s = 10.95; box(s - 0.42, s + 0.42, 1.4, 2.08, BACK + 0.27, BACK + 0.24, DEAL); back.quad(s - 0.38, s + 0.38, 1.44, 2.04, BACK + 0.274, INK); for (const [i, [text, ink]] of [["TUESDAY  QUIZ", "#f3efe4"], ["THURSDAY  DARTS", "#e8b9c4"], ["SUNDAY  MEAT RAFFLE", "#f0d68a"], ["FRIDAY  FRIDAY", "#a9d4c4"]].entries()) back.words([[text, ink]], s, 1.92 - i * 0.14, 0.055, 0.68, BACK + 0.28); }

  // Lamps over the bar and over each table: brass, with light coming out of them that anybody would sit under.
  for (const [x, z, y] of LAMPS) { b.tube([[x, HIGH, z, 0.008], [x, y + 0.2, z, 0.008]], INK, { sides: 5 }); b.tube([[x, y + 0.24, z, 0.02], [x, y + 0.2, z, 0.05], [x, y + 0.1, z, 0.15], [x, y + 0.03, z, 0.2]], z < -5 ? c("#2f5a4a") : c("#8a3230"), { sides: 18 }); b.add(new THREE.SphereGeometry(0.095, 14, 10), GLOW, at3(x, y + 0.03, z), PRINT); }
  for (const [f, s] of [[left, 1.7], [left, 5], [right, 9 - 1.4], [right, 9 - 5.4]]) { f.slab(s - 0.05, s + 0.05, 2.05, 2.3, 0.05, BRASS, 0); f.quad(s - 0.1, s + 0.1, 2.28, 2.5, 0.12, GLOW, PRINT); f.quad(s - 0.07, s + 0.07, 2.5, 2.54, 0.12, GLOW, PRINT); }

  // The fire, at the end where the window is.
  { const m = 9 + HEARTH.z, w = HEARTH.wide / 2, h = FLOOR + HEARTH.high; right.slab(m - w - 0.32, m + w + 0.32, FLOOR, h + 0.24, 0.12, c("#5b5f60"), 0); right.slab(m - w - 0.42, m + w + 0.42, h + 0.24, h + 0.31, 0.26, c("#74797a"), 0); right.quad(m - w, m + w, FLOOR, h, 0.125, c("#1a1512")); right.slab(m - w - 0.07, m - w, FLOOR, h, 0.15, BRASS, 0.12); right.slab(m + w, m + w + 0.07, FLOOR, h, 0.15, BRASS, 0.12); right.slab(m - w - 0.07, m + w + 0.07, h, h + 0.07, 0.15, BRASS, 0.12); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) right.quad(m + s * (w + 0.2) - 0.075, m + s * (w + 0.2) + 0.075, FLOOR + 0.06 + i * 0.21, FLOOR + 0.25 + i * 0.21, 0.126, c(i % 2 ? "#4f8a7a" : "#c9b06a"));
    right.quad(m - w + 0.04, m + w - 0.04, FLOOR + 0.02, FLOOR + 0.62, 0.128, c("#7a2a14"), PRINT); box(X1 - 0.62, X1 - 0.1, FLOOR, FLOOR + 0.045, HEARTH.z + w + 0.25, HEARTH.z - w - 0.25, c("#4a4d4e")); for (let i = 0; i < 6; i++) b.tube([[X1 - 0.2 - (i % 2) * 0.07, FLOOR + 0.14 + Math.floor(i / 3) * 0.09, HEARTH.z - 0.32 + (i % 3) * 0.05, 0.045], [X1 - 0.17, FLOOR + 0.13 + Math.floor(i / 3) * 0.1, HEARTH.z + 0.1 + (i % 3) * 0.12, 0.04]], c(i % 2 ? "#4a3022" : "#6b4630"), { sides: 7 }); for (let i = 0; i < 7; i++) b.tube([[X1 - 0.34, FLOOR + 0.06, HEARTH.z - 0.42 + i * 0.14, 0.008], [X1 - 0.34, FLOOR + 0.24, HEARTH.z - 0.42 + i * 0.14, 0.008]], IRON, { sides: 5 });
    // A clock that is ten minutes fast, as they all are, and what has been won.
    right.slab(m - 0.17, m + 0.17, h + 0.31, h + 0.63, 0.2, OAK, 0.04); right.quad(m - 0.12, m + 0.12, h + 0.36, h + 0.59, 0.206, CREAM); for (const s of [-0.5, -0.36, 0.42]) { const z = -(9 - (m + s)), y = h + 0.31; b.tube([[X1 - 0.13, y, z, 0.05], [X1 - 0.13, y + 0.03, z, 0.02], [X1 - 0.13, y + 0.1, z, 0.018], [X1 - 0.13, y + 0.13, z, 0.045], [X1 - 0.13, y + 0.23, z, 0.055]], BRASS, { sides: 12 }); }
    // The horse, going one way, and the barrow, going the other.
    picture(right, m, 2.55, 1.5, 0.95); }
  // A settle along the wall under a row of small pictures, the darts, and a screen with the sound off.
  box(X0 + 0.02, X0 + 0.5, FLOOR + 0.42, FLOOR + 0.5, -3.1, -5.0, RED); box(X0 + 0.02, X0 + 0.46, FLOOR, FLOOR + 0.42, -3.1, -5.0, OAK); box(X0 + 0.02, X0 + 0.1, FLOOR + 0.5, FLOOR + 1.15, -3.1, -5.0, RED);
  for (const [f, s, y, w, h, i] of [[left, 3.3, 2.0, 0.5, 0.4, 0], [left, 3.95, 2.05, 0.4, 0.52, 1], [left, 4.5, 1.95, 0.36, 0.36, 2], [left, 7.5, 2.1, 0.6, 0.45, 3], [right, 9 - 6.9, 2.15, 0.66, 0.5, 4], [right, 9 - 7.7, 2.05, 0.4, 0.5, 5]]) { f.slab(s - w / 2, s + w / 2, y - h / 2, y + h / 2, 0.035, i % 2 ? BRASS : OAK, 0); f.quad(s - w / 2 + 0.035, s + w / 2 - 0.035, y - h / 2 + 0.035, y + h / 2 - 0.035, 0.042, c(["#a9b58a", "#c9b48a", "#8fa8b0", "#c4a06a", "#9ab0b8", "#b59a7a"][i])); f.quad(s - w / 2 + 0.035, s + w / 2 - 0.035, y - h / 2 + 0.035, y - h * 0.1, 0.046, c(["#5f7a4a", "#7a5a3a", "#4a6a72", "#6b4a2a", "#5a7058", "#6b4f42"][i])); f.quad(s - w * 0.14, s + w * 0.12, y - h * 0.2, y + h * 0.16, 0.05, c(["#3a4a34", "#4a3424", "#e6e2d0", "#3a2a1c", "#e6dcc0", "#3a2f2a"][i])); }
  { const s = 6.2, y = 2.0; left.slab(s - 0.42, s + 0.42, y - 0.42, y + 0.42, 0.05, c("#2b2320"), 0); const ring = (r, colour, d) => { for (let i = 0; i < 10; i++) { const p = (k) => left.at(s + Math.cos(k) * r, y + Math.sin(k) * r, d), [u, v] = [(i / 10) * Math.PI, ((i + 1) / 10) * Math.PI]; b.quad(p(-u), p(-v), p(v), p(u), c(colour)); } }; ring(0.26, "#1f2225", 0.06); ring(0.215, "#d8c9a0", 0.064); for (let i = 0; i < 20; i += 2) { const p = (k, r) => left.at(s + Math.cos(k) * r, y + Math.sin(k) * r, 0.068), u = (i / 20) * Math.PI * 2, v = ((i + 1) / 20) * Math.PI * 2; b.quad(p(u, 0.02), p(u, 0.21), p(v, 0.21), p(v, 0.02), c("#2b2320")); } ring(0.028, "#4f8a45", 0.072); ring(0.012, "#c8302a", 0.076); for (const [u, v] of [[0.05, 0.12], [0.07, 0.1], [-0.02, 0.16]]) { const p = left.at(s + u, y + v, 0.07), q = left.at(s + u, y + v + 0.02, 0.2); b.tube([[...p, 0.004], [...q, 0.006]], BRASS, { sides: 5 }); } }
  { const s = 3.6, y = 2.75, d = BACK + 0.12; back.slab(s - 0.72, s + 0.72, y - 0.42, y + 0.42, d, INK, BACK); back.quad(s - 0.68, s + 0.68, y - 0.38, y + 0.38, d + 0.006, c("#4f9a52"), PRINT); for (let i = 0; i < 5; i++) back.quad(s - 0.68 + i * 0.272, s - 0.544 + i * 0.272, y - 0.38, y + 0.2, d + 0.01, c("#58a65b"), PRINT); back.quad(s - 0.68, s + 0.68, y + 0.2, y + 0.38, d + 0.012, c("#8a6a72"), PRINT); back.quad(s - 0.005, s + 0.005, y - 0.38, y + 0.2, d + 0.014, CREAM, PRINT); for (let i = 0; i < 9; i++) back.quad(s - 0.6 + chance(i) * 1.15, s - 0.575 + chance(i) * 1.15, y - 0.32 + chance(i + 9) * 0.38, y - 0.25 + chance(i + 9) * 0.38, d + 0.016, c(i % 2 ? "#e6e2d6" : "#c8302a"), PRINT); back.quad(s - 0.66, s - 0.3, y + 0.27, y + 0.35, d + 0.018, INK, PRINT); back.words([["0", "#f3efe4"], ["0", "#f3efe4"]], s - 0.48, y + 0.285, 0.05, 0.3, d + 0.022, { lit: 1 }); }
  // A machine by the door that has never paid out to anybody present.
  { const x = X0 + 0.32, z = -1.95; box(X0 + 0.02, X0 + 0.58, FLOOR, 1.95, z + 0.36, z - 0.36, INK); const f = (z0, z1, y0, y1, colour, o = 0) => left.quad(-z0, -z1, y0, y1, 0.585 + o, c(colour), PRINT); f(z + 0.32, z - 0.32, 1.3, 1.9, "#b8413a"); f(z + 0.27, z - 0.27, 1.36, 1.62, "#f3e2a0", 0.005); for (let i = 0; i < 3; i++) { f(z + 0.23 - i * 0.165, z + 0.1 - i * 0.165, 1.39, 1.59, "#fbf6e6", 0.01); f(z + 0.2 - i * 0.165, z + 0.13 - i * 0.165, 1.44, 1.54, ["#c8302a", "#e6b04a", "#4f8a45"][i], 0.014); } f(z + 0.3, z - 0.3, 0.92, 1.26, "#3f6f9a"); for (let i = 0; i < 5; i++) f(z + 0.25 - i * 0.11, z + 0.18 - i * 0.11, 0.97, 1.03, ["#e6b04a", "#c8302a", "#e6b04a", "#4f8a45", "#e6b04a"][i], 0.01); left.words([["BARROW LOADS", "#fbf0c0"]], -z, 1.7, 0.1, 0.56, 0.6, { lit: 1 }); }
  // A door at the back with what it is for on it, and somewhere for the coats.
  { const s = 1.0, d = BACK; back.slab(s - 0.46, s + 0.46, FLOOR, 2.24, d + 0.05, OAK, d); back.quad(s - 0.39, s + 0.39, FLOOR, 2.17, d + 0.056, DEAL); for (const [y0, y1] of [[0.35, 1.05], [1.2, 2.0]]) back.quad(s - 0.28, s + 0.28, y0, y1, d + 0.064, OAK); back.words([["LOOS", "#ece2c8"]], s, 2.34, 0.13, 0.7, d + 0.03); }
  for (let i = 0; i < 4; i++) { const s = 13.0 + i * 0.28; if (s > X1 - 0.1) break; back.quad(s - 0.02, s + 0.02, 1.86, 1.92, BACK + 0.07, BRASS); if (i % 3 !== 2) { b.tube([[s, 1.86, BACK + 0.1, 0.05], [s, 1.7, BACK + 0.12, 0.12], [s, 1.2, BACK + 0.13, 0.14], [s, 0.86, BACK + 0.13, 0.16]], c(["#4a5a3a", "#8a7a55", "#2f4b63", "#7a4a3a"][i]), { sides: 12, squash: 0.6 }); } }

  TABLES.forEach((t, n) => { table(b, t); t.chairs.forEach((_, i) => { if (n !== 2 || !i) chair(b, ...chairAt(n, i)); }); });
  // The good chair, by the fire.
  { const [x, z, bearing] = chairAt(2, 1), m = at3(x, FLOOR, z).multiply(new THREE.Matrix4().makeRotationY((-bearing * Math.PI) / 180)), on = (u, v, w, su, sv, sw, colour) => b.add(new THREE.BoxGeometry(su, sv, sw), colour, m.clone().multiply(at3(u, v, w))), LEATHER = c("#5f3226"), WORN = c("#75422f"); on(0, 0.24, 0.02, 0.62, 0.4, 0.62, LEATHER); on(0, 0.45, -0.02, 0.5, 0.06, 0.56, WORN); on(0, 0.78, 0.33, 0.66, 0.78, 0.15, LEATHER); on(0, 0.8, 0.245, 0.5, 0.6, 0.03, WORN); for (const s of [-1, 1]) { on(s * 0.36, 0.38, 0, 0.13, 0.5, 0.64, LEATHER); on(s * 0.36, 0.65, -0.02, 0.15, 0.06, 0.62, WORN); on(s * 0.3, 1.02, 0.24, 0.09, 0.34, 0.2, LEATHER); } }
  // Stools along the bar.
  for (const x of [5.05, 11.35, 11.95]) { can(x, FLOOR + 0.7, near + 0.62, 0.17, 0.07, RED, 18); can(x, FLOOR + 0.67, near + 0.62, 0.175, 0.03, BRASS, 18); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.tube([[x + Math.cos(a) * 0.12, FLOOR + 0.68, near + 0.62 + Math.sin(a) * 0.12, 0.016], [x + Math.cos(a) * 0.2, FLOOR, near + 0.62 + Math.sin(a) * 0.2, 0.016]], OAK, { sides: 6 }); } }
  // A game of dominoes that has been going on since lunch, and a paper.
  { const t = TABLES[1]; for (let i = 0; i < 9; i++) { const x = t.x - 0.2 + i * 0.05, z = t.z + 0.05 + (i > 4 ? (i - 4) * 0.028 : 0); b.add(new THREE.BoxGeometry(i % 3 ? 0.046 : 0.022, 0.008, i % 3 ? 0.022 : 0.046), CREAM, at3(x, TABLE + 0.004, z)); b.add(new THREE.BoxGeometry(0.004, 0.0085, 0.02), INK, at3(x, TABLE + 0.0042, z)); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(0.008, 0.046, 0.022), CREAM, at3(t.x + s * 0.3, TABLE + 0.023, t.z - 0.06 + i * 0.03)); }
  { const t = TABLES[3]; b.add(new THREE.BoxGeometry(0.4, 0.006, 0.3).rotateY(0.1), CREAM, at3(t.x, TABLE + 0.004, t.z - 0.1)); for (let i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(0.15, 0.0065, 0.008).rotateY(0.1), c("#8f8a80"), at3(t.x - 0.09, TABLE + 0.0045, t.z - 0.01 - i * 0.04)); b.add(new THREE.BoxGeometry(0.15, 0.0065, 0.1).rotateY(0.1), c("#b5ac98"), at3(t.x + 0.1, TABLE + 0.0045, t.z - 0.06)); }
}
/** The picture over the fire: a black horse on one side of a field and a barrow on the other. */
function picture(f, s, y, w, h) {
  f.slab(s - w / 2, s + w / 2, y - h / 2, y + h / 2, 0.05, BRASS, 0); f.quad(s - w / 2 + 0.06, s + w / 2 - 0.06, y - h / 2 + 0.06, y + h / 2 - 0.06, 0.056, c("#cfd8c4")); f.quad(s - w / 2 + 0.06, s + w / 2 - 0.06, y - h / 2 + 0.06, y - 0.08, 0.06, c("#7a9458")); f.quad(s - w / 2 + 0.06, s + w / 2 - 0.06, y - 0.08, y - 0.02, 0.062, c("#56703f"));
  const q = (u0, u1, v0, v1, colour, d = 0.066) => f.quad(s + u0, s + u1, y + v0, y + v1, d, c(colour));
  q(-0.5, -0.12, -0.1, 0.12, "#2b2624"); q(-0.6, -0.48, 0.04, 0.3, "#2b2624"); q(-0.7, -0.56, 0.18, 0.29, "#2b2624"); for (const u of [-0.49, -0.41, -0.22, -0.15]) q(u, u + 0.045, -0.3, -0.08, "#2b2624"); q(-0.12, -0.07, -0.16, 0.1, "#1a1615"); q(-0.47, -0.43, 0.1, 0.3, "#1a1615", 0.07);
  q(0.2, 0.5, -0.14, 0.02, "#8a5a36"); q(0.46, 0.68, -0.05, -0.02, "#8a5a36"); q(0.22, 0.27, -0.27, -0.12, "#5f3f28"); q(0.46, 0.5, -0.27, -0.12, "#5f3f28"); q(0.12, 0.24, -0.27, -0.15, "#3a3230", 0.07); q(0.24, 0.46, 0.02, 0.08, "#5c7a45");
}
/** Where there is a lamp, as [along, in, up]. */
const LAMPS = [[5.7, -5.8, 2.55], [7.5, -5.8, 2.55], [9.3, -5.8, 2.55], [11.1, -5.8, 2.55], [5.85, -1.5, 2.5], [9.35, -1.5, 2.5], [12.3, -3.4, 2.5], [2.05, -6.4, 2.5], [2.3, -3.2, 2.55]];

const specs = (colour) => ({ b }) => { for (const k of [-1, 1]) { b(k * 0.034, 0.171, -0.0935, 0.023, 0.019, 0.004, colour, { fine: 12 }); b(k * 0.034, 0.171, -0.0965, 0.0175, 0.0145, 0.003, "#cfd8d4", { fine: 12 }); b(k * 0.074, 0.174, -0.045, 0.004, 0.004, 0.045, colour, { fine: 6 }); } };
const turned = (bearing) => (bearing * Math.PI) / 180;
/** The one who runs it. */
const DOLLY = { manner: { tall: 0.95, build: 1.08, arms: 0.4 }, skin: "#e3b293", hair: "#d9c9a0", coat: "#7a3f5a", collar: "#d0a448", legs: "#33383d", head: { bun: true, long: 0.02 } };
/** Whoever is always in. `sit` and `stand` are where, `has` what is in front of them, and `mate` whom they talk to when nobody new has come in. */
const REGULARS = [
  { name: "Len", look: { manner: { tall: 1.06, build: 1.2 }, skin: "#dda084", hair: "#a7a298", coat: "#4b5a4a", legs: "#5a4a3a", head: { beard: "#b5b0a4", draw: flatCap("#6b5a44") } }, at: [5.5, -4.98], bearing: 28, has: "pint", rest: [5.72, BAR.top, -5.62], mate: [7.6, 1.6, STANDS] },
  { name: "Verna", look: { manner: { tall: 0.93, build: 1.05 }, skin: "#6b4230", hair: "#d8d4c8", coat: "#3f6f8a", legs: "#4a4f63", collar: "#f3e7cb", head: { bun: true, draw: specs("#8a3a4a") } }, chair: [1, 0], has: "half", rest: [9.05, TABLE, -1.62], mate: 2 },
  { name: "Cyril", look: { manner: { tall: 1.0, build: 0.94 }, skin: "#5a3a2a", hair: "#c9c4b8", coat: "#8a6a3a", legs: "#3e4c58", collar: "#e9e2cf", head: { draw: flatCap("#3f4a54") } }, chair: [1, 1], has: "pint", rest: [9.62, TABLE, -1.06], mate: 1 },
  { name: "Pat", look: { manner: { tall: 0.96, build: 1.0 }, skin: "#e6b89a", hair: "#b0553a", coat: "#5f7f52", legs: "#6a5a4a", head: { long: 0.05 } }, chair: [2, 1], has: "short", rest: [12.42, TABLE, -3.5], mate: [X1 - 0.3, 0.6, HEARTH.z] },
  { name: "Mr Adeyemi", look: { manner: { tall: 1.03, build: 1.02 }, skin: "#4f3325", hair: "#3a3431", coat: "#2f3b52", legs: "#2f3b52", collar: "#e9e2cf", head: { draw: specs("#c9a04e") } }, chair: [3, 0], has: "soda", rest: [2.34, TABLE, -6.42], mate: [2.05, TABLE, -6.6] },
];

/** The room, for whoever is standing on the pavement with a hand on the door. */
export function pub(shop, l) {
  const door = shop.bays.find(([kind]) => kind === "porch")[1], bar = 7.3;
  return {
    walls: [X0, X1, HIGH, BACK], furnish: (b) => furnish(b, shop, l), warm: [1.04, 0.95, 0.8], lamps: LAMPS.map(([x, z, y]) => [x, y - 0.5, z]), fire: [X1 - 0.24, FLOOR + 0.12, HEARTH.z],
    eye: [bar, FLOOR + EYES, -4.72], home: [7.55, STANDS], handed: [7.36, BAR.top, -5.66], apart: 0.17,
    way: [[door, 0.25], [door + 0.15, -1.2], [4.0, -3.1], [6.2, -4.3]],
    leaves: [1, -1].map((turn) => ({ at: [door - turn * LEAF.wide, 0, 0.06], turn, build: (b) => leaf((four, colour, base) => b.quad(...four, colour, base, [0, 0, 1]), 0, 0, turn) })),
    kept: {
      pint: { at: [6.72, BAR.top + 0.42, BAR.far + 0.2], from: [6.74, STANDS + 0.05], reach: [6.72, BAR.top + 0.34, BAR.far + 0.14], fills: [6.72, BAR.top + 0.004, BAR.far + 0.31], takes: 3.6 },
      half: { at: [8.21, BAR.top + 0.42, BAR.far + 0.2], from: [8.2, STANDS + 0.05], reach: [8.21, BAR.top + 0.36, BAR.far + 0.16], fills: [8.21, BAR.top + 0.006, BAR.far + 0.31], takes: 2.6 },
      short: { at: [8.7, 2.1, BACK + 0.14], from: [8.6, -7.35], reach: [8.7, 1.72, BACK + 0.2], behind: true, takes: 1.6 },
      soda: { at: [6.6, FLOOR + 0.5, SHELF + 0.1], from: [6.6, -7.2], reach: [6.6, FLOOR + 0.68, SHELF + 0.16], behind: true, takes: 1.8 },
      crisps: { at: [5.92, FLOOR + 1.1, BACK + 0.2], from: [5.95, -7.3], reach: [5.92, FLOOR + 1.12, BACK + 0.28], behind: true },
      nuts: { at: [9.9, 1.42, BACK + 0.12], from: [9.85, -7.3], reach: [9.9, 1.4, BACK + 0.2], behind: true },
    },
    seats: [
      { words: "Sit by the window", at: [TABLES[0].x + 0.3, TABLE + 0.28, TABLES[0].z], eye: [6.7, FLOOR + 1.2, -1.76], bearing: -150, pitch: -13, rests: [6.2, TABLE + 0.002, -1.3], along: [-0.14, -0.11] },
      { words: "Sit by the fire", at: [TABLES[2].x, TABLE + 0.28, TABLES[2].z], eye: [11.42, FLOOR + 1.2, -3.52], bearing: 100, pitch: -14, rests: [11.98, TABLE + 0.002, -3.38], along: [0.1, 0.15] },
    ],
    staff: staffOf({ ...DOLLY, short: false }),
    folk: REGULARS.map(({ look, chair: seat, mate, ...one }) => ({
      ...one, look: staffOf({ ...look, short: false }),
      ...(seat && (([x, z, bearing]) => { const yaw = turned(bearing), low = seat[0] === 2 ? 0.02 : 0; return { sit: { at: [x + Math.sin(yaw) * 0.02, SEAT + low, z - Math.cos(yaw) * 0.02], yaw, tucks: low ? null : 0.6, stand: [x + Math.sin(yaw) * 0.42, z - Math.cos(yaw) * 0.42] } }; })(chairAt(...seat))),
      ...(one.at && { stand: one.at, yaw: turned(one.bearing) }), mate,
    })),
    dog: { build: dog, at: [13.1, FLOOR + 0.05, -2.35], turn: 1.2 },
    bell: true, hum: true,
  };
}
