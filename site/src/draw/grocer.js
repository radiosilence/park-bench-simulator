// The inside of an off licence, or of a grocer's that never shuts: one narrow aisle with the fridges down its left and the shelves
// down its right, both to the ceiling, and the counter across the end of it.
import * as THREE from "three";
import { BONE } from "./body.js";
import { chocolate, crispBag, cuppa, lagerCan, lolly, popCan } from "./fare.js";
import { CATS, catParts } from "./life.js";
import { LIGHTERS } from "./hands.js";
import { face } from "./shopfronts.js";
import { FLOOR, EYES, boxer, inkOn, lining, staffOf, trimOf } from "./shopkit.js";
import { PRINT } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), chance = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
const HIGH = 2.66, BACK = -6.3, COUNTER = { near: -4.72, far: -5.2, top: 1.08 }, STANDS = -5.6; // of the ceiling, the far wall, the counter and whoever is behind it
const FRIDGE = { deep: 0.62, from: -1.42, door: 0.68, high: 2.0 }, SHELF = { deep: 0.4, from: -1.35, to: -4.3, apart: 0.335 };
const CREAM = c("#f3efe4"), STEEL = c("#b4bbb9"), DULL = c("#8d979a"), BLACK = c("#2b3238"), TUBE = c("#fffaf0"), WOOD = c("#b98955");
/** What stands in the fridges besides what there is a name for, and what is in the packets and tins on the shelves. */
const DRINKS = ["#4f8f5a", "#e6b04a", "#3f7fa8", "#e8762a", "#d8d2c4", "#7a4a8a"], TINS = ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441", "#6f8f5a", "#b8653f"], BAGS = [["#2f7fa8", "#f6e9c8"], ["#c8452f", "#f0c86a"], ["#4f8a45", "#f6e9c8"], ["#8a3a5a", "#f0c0a0"], ["#e0a32e", "#24384c"]];

/** Who is at work, and the cardigans there are. */
const LOOKS = [
  { manner: { tall: 0.96, build: 1.12 }, legs: "#4a4f63", skin: "#a8714e", hair: "#8f8b82", head: { beard: "#a7a298" } },
  { manner: { tall: 0.93, build: 1.02 }, legs: "#3e4c58", skin: "#8b5a3d", hair: "#2f2622", head: { bun: true } },
  { manner: { tall: 1.03, build: 1.0 }, legs: "#4d5a62", skin: "#d9a077", hair: "#6a4a34" },
  { manner: { tall: 0.97, build: 0.96 }, legs: "#33383d", skin: "#b9825c", hair: "#241d1a", head: { long: 0.07 } },
  { manner: { tall: 0.98, build: 1.16 }, legs: "#4a5560", skin: "#6f4630", hair: "#2b2523" },
];
const KNITS = ["#7a4a5a", "#4f7068", "#a8683a", "#56688a", "#6f7a4a", "#8a5a48", "#5f5670"];
/** A cardigan done up over a shirt. */
const cardigan = (shirt) => (s, p, k) => { const H = p.hip; s.tube(BONE.chest, [[0, H + 0.47 * p.tall, -0.052, 0.034], [0, H + 0.36 * p.tall, -0.106 * k, 0.026], [0, H + 0.27 * p.tall, -0.113 * k, 0.008]], shirt, { sides: 8, squash: 0.5 }); for (let i = 0; i < 4; i++) s.box(BONE.chest, 0.006, H + 0.05 + i * 0.065, -0.128 * k, 0.014, 0.014, 0.006, "#e9dcb8"); };

/** Where things are across a room from `x0` to `x1`: the fronts of the fridges and the shelves, and the middle of the aisle. */
const planOf = (x0, x1) => { const f = x0 + FRIDGE.deep, s = x1 - SHELF.deep; return { f, s, a: (f + s) / 2 }; };

function furnish(b, shop, l, [x0, x1]) {
  const box = boxer(b), { f, s, a } = planOf(x0, x1), TRIM = c(trimOf(shop)), [WALL, SKIRT] = [c("#ece4d0"), c("#c9bfa8")], sign = shop.sign.on, { near, far, top } = COUNTER, over = face(b, [0, 0, l, 0], () => 0);
  // What is on the left looks right and the other way about; metres along either are counted from the left of whoever faces it.
  const left = face(b, [x0, 0, x0, 9], () => 0), right = face(b, [x1, 9, x1, 0], () => 0), can = (x, y, z, r, h, colour, sides = 10) => b.add(new THREE.CylinderGeometry(r, r, h, sides), colour, new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 14; j++) { const w = (x1 - x0) / 7, d = BACK / 14, x = x0 + i * w, z = j * d; b.quad([x, FLOOR, z], [x + w, FLOOR, z], [x + w, FLOOR, z + d], [x, FLOOR, z + d], c((i + j) % 2 ? "#a9aca2" : "#9a9e96"), 0, [0, 1, 0]); }
  box(a - 0.5, a + 0.5, FLOOR, FLOOR + 0.012, -0.25, -0.95, c("#4a5054"));
  b.quad([x0, HIGH, 0.05], [x1, HIGH, 0.05], [x1, HIGH, BACK], [x0, HIGH, BACK], c("#e2dccd"), PRINT);
  for (const z of [-0.9, -2.7, -4.3, -5.7]) { box(a - 0.62, a + 0.62, HIGH - 0.05, HIGH - 0.005, z - 0.08, z + 0.08, c("#cfc8b8"), PRINT); box(a - 0.58, a + 0.58, HIGH - 0.075, HIGH - 0.05, z - 0.03, z + 0.03, TUBE, PRINT); }
  over.quad(x0, x1, FLOOR, HIGH, BACK, WALL); left.quad(-0.05, -BACK, FLOOR, HIGH, 0, WALL); right.quad(9 + BACK, 9.05, FLOOR, HIGH, 0, WALL);
  left.quad(0, -FRIDGE.from, FLOOR, FLOOR + 0.1, 0.008, SKIRT); right.quad(9 + SHELF.from, 9, FLOOR, FLOOR + 0.1, 0.008, SKIRT);
  lining(b, shop, l, x0, x1, HIGH, false);

  // The fridges: four doors of them, the first a freezer, with the light in the back of each.
  for (let k = 0; k < 4; k++) {
    const z0 = FRIDGE.from - k * FRIDGE.door, z1 = z0 - FRIDGE.door, u0 = -z0, u1 = -z1;
    left.quad(u0, u1, 0.3, FRIDGE.high, 0.05, c(k ? "#e4f0ef" : "#cfe6f0"), PRINT);
    for (const z of [z0, z1 + 0.03]) box(x0, f - 0.03, 0.3, FRIDGE.high, z, z - 0.03, c("#d2dedd"), PRINT);
    for (const [y0, y1] of [[0.3, 0.36], [FRIDGE.high - 0.05, FRIDGE.high]]) box(f - 0.05, f, y0, y1, z0, z1, BLACK);
    for (const z of [z0, z1 + 0.035]) box(f - 0.05, f, 0.3, FRIDGE.high, z, z - 0.035, BLACK);
    box(f, f + 0.035, 0.95, 1.45, z1 + 0.09, z1 + 0.065, STEEL);
    for (let j = 0; j < 5; j++) {
      const y = 0.38 + j * 0.325; box(x0 + 0.05, f - 0.07, y - 0.018, y, z0 - 0.03, z1 + 0.03, STEEL);
      for (let i = 0; i < 8; i++) for (let row = 0; row < 2; row++) {
        const z = z0 - 0.075 - i * 0.0755, x = f - 0.12 - row * 0.09, seed = k * 41 + j * 7 + i;
        if (!k) { if (i % 2 === 0) box(x - 0.045, x + 0.04, y, y + (j % 2 ? 0.2 : 0.12), z + 0.03, z - 0.1, c(["#f3efe4", "#8fc4d8", "#e8b9c4", "#f0c86a"][(j + i / 2) % 4]), row ? 0 : PRINT); continue; }
        if (k > 1) {
          // Lager on the shelves that a hand goes to, and bottles above and below.
          if (j === 0 || j === 4) { const green = c(["#5a7a4a", "#7a5230", "#3f6a58"][Math.floor(i / 3 + j + k) % 3]); can(x, y, z, 0.031, 0.17, green); can(x, y + 0.17, z, 0.013, 0.075, green, 8); can(x, y + 0.045, z, 0.0322, 0.07, c(DRINKS[(k + j + Math.floor(i / 3)) % 6])); }
          else if (!row && k === 3 && (j === 2 || j === 3)) lagerCan(b, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 + (chance(seed) - 0.5) * 0.7)));
          else { can(x, y, z, 0.033, 0.066, c("#1d4654")); can(x, y + 0.066, z, 0.033, 0.094, c("#f6e9c8")); }
        } else if (j === 2 && !row) popCan(b, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 + (chance(seed) - 0.5) * 0.7)));
        else if (j < 2) { const colour = c(DRINKS[(j * 3 + Math.floor(i / 2)) % 6]); can(x, y, z, 0.034, 0.19, colour); can(x, y + 0.19, z, 0.014, 0.05, CREAM, 8); }
        else can(x, y, z, 0.033, 0.115, c(j === 2 ? "#a8234a" : DRINKS[(j + Math.floor(i / 2)) % 6]));
      }
    }
  }
  { const u0 = -FRIDGE.from, u1 = u0 + 4 * FRIDGE.door; box(x0, f, FLOOR, 0.3, -u0, -u1, BLACK); box(x0, f + 0.02, FRIDGE.high, 2.28, -u0, -u1, BLACK); left.quad(u0 + 0.02, u1 - 0.02, FRIDGE.high + 0.02, 2.26, FRIDGE.deep + 0.026, c("#2f7fa8"), PRINT); left.words([["COLD DRINKS", "#f3efe4"]], (u0 + u1) / 2 + 0.3, FRIDGE.high + 0.07, 0.14, 1.7, FRIDGE.deep + 0.034, { lit: 1 }); left.words([["ICES", "#f3efe4"]], u0 + 0.34, FRIDGE.high + 0.07, 0.14, 0.5, FRIDGE.deep + 0.034, { lit: 1 });
    // Whatever there is no other room for goes on top.
    for (let i = 0, u = u0 + 0.04; u < u1 - 0.3; i++) { const w = 0.28 + chance(i + 3) * 0.24, h = 0.16 + chance(i + 13) * 0.18; box(x0 + 0.04, f - 0.05 - chance(i) * 0.1, 2.28, 2.28 + h, -u, -u - w, c(["#c9a878", "#e9e2cf", "#b98955", "#d8c9a6"][i % 4])); left.quad(u + w * 0.3, u + w * 0.7, 2.28 + h * 0.35, 2.28 + h * 0.65, f - x0 - 0.04, c(TINS[i % 6])); u += w + 0.015; } }

  // The shelves: tins at the bottom, packets over them, crisps where they can be got at, and rolls of paper under the ceiling.
  box(x1 - 0.03, x1, FLOOR, 2.42, SHELF.from, SHELF.to, c("#d8d0bf")); for (const z of [SHELF.from, (SHELF.from + SHELF.to) / 2, SHELF.to + 0.03]) box(s, x1, FLOOR, 2.42, z, z - 0.03, CREAM);
  for (let j = 0; j < 7; j++) {
    const y = 0.26 + j * SHELF.apart; box(s, x1, y - 0.025, y, SHELF.from, SHELF.to, CREAM); right.quad(9 + SHELF.to, 9 + SHELF.from, y - 0.034, y + 0.008, SHELF.deep + 0.004, j === 3 || j === 4 ? TRIM : c("#e6c42a"));
    for (let i = 0, z = SHELF.from - 0.05; z > SHELF.to + 0.16; i++) {
      const seed = j * 57 + i, kind = Math.floor(chance(j * 13 + Math.floor(i / 3)) * 6);
      if (j === 3 || j === 4) { const [on, band] = BAGS[Math.floor(i / 3 + j) % 5], own = on === "#2f7fa8"; crispBag(b, new THREE.Matrix4().makeTranslation(s + 0.06, y, z - 0.08).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -Math.PI / 2 + (chance(seed) - 0.5) * 0.24, 0))), { on, band, plain: !own }); z -= 0.168; }
      else if (j < 2) { const r = 0.036 + 0.012 * (kind % 2), h = 0.1 + 0.02 * (kind % 3); for (let up = 0; up < 2; up++) { can(s + 0.055, y + up * (h + 0.003), z - r, r, h, c(TINS[kind]), 12); can(s + 0.055, y + up * (h + 0.003) + h * 0.3, z - r, r + 0.001, h * 0.4, CREAM, 12); } z -= r * 2 + 0.006; }
      else if (j === 6) { for (let up = 0; up < 1; up++) can(s + 0.12, y, z - 0.06, 0.056, 0.11, c(i % 6 < 3 ? "#f6f1e6" : "#cfe0e6"), 14); z -= 0.118; }
      else { const w = 0.075 + 0.03 * (kind % 3), h = 0.17 + 0.03 * ((kind + 1) % 3); box(s + 0.02 + 0.03 * chance(seed), x1 - 0.05, y, y + h, z, z - w, c(TINS[(kind + j) % 6])); right.quad(9 + z - w + 0.012, 9 + z - 0.012, y + h * 0.35, y + h * 0.7, SHELF.deep - 0.018, c(kind % 2 ? "#f6e9c8" : "#24384c")); z -= w + 0.006; }
    }
  }
  // By the window: bowls of fruit on one side of the door, and crates on the other.
  const { panes, door: { pane } } = shop, w = (l - 0.4) / panes, [d0, d1] = [0.2 + pane * w, 0.2 + (pane + 1) * w], fruit = ["#d98a3a", "#8fa648", "#e6c04a", "#c94c3c"];
  if (d0 - x0 > 0.45) for (let j = 0; j < 3; j++) { const x = x0 + 0.24, z = -0.42 - j * 0.33; box(x - 0.2, x + 0.2, FLOOR, 0.62 + j * 0.12, z + 0.16, z - 0.16, c("#6a5a48")); b.add(new THREE.CylinderGeometry(0.15, 0.09, 0.08, 16), STEEL, new THREE.Matrix4().makeTranslation(x, 0.66 + j * 0.12, z)); for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.043, 10, 7), c(fruit[(j + who(x0)) % 4]), new THREE.Matrix4().makeTranslation(x + Math.cos(i * 2.4) * (i < 7 ? 0.085 : 0.03), (i < 7 ? 0.72 : 0.775) + j * 0.12, z + Math.sin(i * 2.4) * (i < 7 ? 0.085 : 0.03))); }
  if (x1 - d1 > 0.45) for (let j = 0; j < 4; j++) { const z = -0.45 - (j % 2) * 0.42, y = FLOOR + 0.27 * Math.floor(j / 2); box(x1 - 0.42, x1 - 0.06, y, y + 0.25, z + 0.19, z - 0.19, c(j % 3 ? "#3f7fa8" : "#c8452f")); for (let i = 0; i < 6; i++) can(x1 - 0.35 + (i % 3) * 0.11, y + 0.2, z - 0.09 + Math.floor(i / 3) * 0.18, 0.04, 0.09, c("#dfe9ea"), 8); }

  // The counter, with a clear screen over it that has a way through in the middle, and chocolate along the front.
  box(x0, x1, FLOOR, top - 0.05, near, far, c("#cdbf9f")); box(x0, x1, top - 0.05, top, near + 0.05, far - 0.03, TRIM); box(x0, x1, FLOOR, FLOOR + 0.1, near + 0.006, near - 0.05, BLACK);
  for (const x of [x0 + 0.03, a - 0.43, a + 0.43, x1 - 0.03]) box(x - 0.014, x + 0.014, top, 2.02, near - 0.1, near - 0.125, STEEL); box(x0, x1, 2.0, 2.04, near - 0.09, near - 0.135, STEEL);
  for (const [u, v] of [[x0 + 0.1, a - 0.5], [a + 0.5, x1 - 0.1]]) for (const k of [0.2, 0.42]) { const x = u + (v - u) * k, y = 1.25; b.quad([x, y, near - 0.1], [x + 0.022 + 0.02 * k, y, near - 0.1], [x + 0.2, 1.92, near - 0.1], [x + 0.17, 1.92, near - 0.1], c("#f6f8f4"), PRINT, [0, 0, 1]); }
  for (let j = 0; j < 3; j++) { const y = 0.42 + j * 0.19, z = near + 0.19 - j * 0.05; box(a - 0.12, x1 - 0.5, y - 0.02, y, near, z, CREAM); over.quad(a - 0.12, x1 - 0.5, y - 0.02, y + 0.035, z + 0.004, TRIM); for (let i = 0, x = a - 0.075; x < x1 - 0.56; i++, x += 0.052) { const hue = Math.floor(i / 3 + j * 2) % 5; if (hue === 1) chocolate(b, new THREE.Matrix4().makeTranslation(x, y + 0.012, z - 0.075).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.45, Math.PI / 2, 0, "XYZ"))), { shut: true }); else b.add(new THREE.BoxGeometry(0.036, 0.016, 0.13), c(["#c8452f", "", "#e0a32e", "#7a4a8a", "#4f8a45"][hue]), new THREE.Matrix4().makeTranslation(x, y + 0.035, z - 0.075).multiply(new THREE.Matrix4().makeRotationX(0.45))); } }
  // The till and its screen, and tickets for a draw that nobody has heard of.
  const till = a - 0.72; box(till - 0.18, till + 0.18, top, top + 0.07, far + 0.18, far - 0.02, BLACK); b.add(new THREE.BoxGeometry(0.3, 0.21, 0.02), BLACK, new THREE.Matrix4().makeTranslation(till, top + 0.2, far + 0.06).multiply(new THREE.Matrix4().makeRotationX(0.28))); b.add(new THREE.BoxGeometry(0.17, 0.09, 0.012), c("#8fc7b0"), new THREE.Matrix4().makeTranslation(till, top + 0.24, far + 0.082).multiply(new THREE.Matrix4().makeRotationX(0.28)), PRINT);
  { const x = a + 0.72; box(x - 0.2, x + 0.2, top, top + 0.5, near - 0.16, far + 0.06, c("#dfe9ea")); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = x - 0.15 + i * 0.1, y = top + 0.06 + j * 0.145; over.quad(u - 0.042, u + 0.042, y, y + 0.125, near - 0.154, c(["#e0407a", "#f0b93a", "#3fa0c8", "#7ac04a", "#f07a2a"][(i * 2 + j) % 5]), PRINT); over.quad(u - 0.022, u + 0.022, y + 0.04, y + 0.085, near - 0.148, CREAM, PRINT); } box(x - 0.2, x + 0.2, top + 0.5, top + 0.64, near - 0.15, near - 0.18, c("#e0407a"), PRINT); over.words([["FEELING LUCKY", "#fff3b0"]], x, top + 0.535, 0.075, 0.36, near - 0.142, { lit: 1 }); }
  // A card of lighters by the way through.
  { const x = a - 0.33; box(x - 0.075, x + 0.075, top, top + 0.012, far + 0.24, far + 0.06, BLACK); for (let i = 0; i < 12; i++) { const u = x - 0.055 + (i % 4) * 0.0365, z = far + 0.21 - Math.floor(i / 4) * 0.05, y = top + 0.012 + Math.floor(i / 4) * 0.022; box(u - 0.011, u + 0.011, y, y + 0.058, z, z - 0.013, c(LIGHTERS[i % LIGHTERS.length])); box(u - 0.01, u + 0.01, y + 0.058, y + 0.071, z, z - 0.012, STEEL); } }
  // The papers, by the end of the fridges.
  { const x = x0 + 0.36, z = -4.42; box(x - 0.3, x + 0.3, FLOOR, 0.44, z + 0.24, z - 0.26, WOOD); for (let i = 0; i < 9; i++) b.add(new THREE.BoxGeometry(0.42, 0.017, 0.34), c(i % 3 ? "#efe8d6" : "#e2dac4"), new THREE.Matrix4().makeTranslation(x, 0.45 + i * 0.0175, z).multiply(new THREE.Matrix4().makeRotationY((chance(i) - 0.5) * 0.12))); }

  // Behind the counter: doors that keep the tobacco out of sight, bottles either side, and somewhere to put a kettle.
  const g0 = a - 0.42, g1 = a + 0.42; box(g0, g1, 1.02, 2.1, BACK, BACK + 0.26, c("#8f979a")); for (let i = 0; i < 3; i++) { const u = g0 + 0.02 + i * 0.27; over.quad(u, u + 0.26, 1.06, 1.88, BACK + 0.266, c("#c9ced0")); over.quad(u + 0.21, u + 0.23, 1.38, 1.52, BACK + 0.274, BLACK); } over.quad(g0 + 0.02, g1 - 0.02, 1.9, 2.08, BACK + 0.266, c("#e6e3da"), PRINT); over.words([["TOBACCO", "#2b3238"]], a, 1.945, 0.09, 0.7, BACK + 0.272, { lit: 1 });
  for (const [u, v] of [[x0 + 0.06, g0 - 0.04], [g1 + 0.04, x1 - 0.06]]) for (let j = 0; j < 3; j++) { const y = 1.42 + j * 0.31; if (j) box(u, v, y - 0.025, y, BACK, BACK + 0.2, WOOD); if (j) for (let i = 0, x = u + 0.055; x < v - 0.03; i++, x += 0.086) { const colour = c(["#7a4a24", "#c9d8d2", "#3f6a58", "#d8b060", "#8a3a34"][Math.floor(chance(i + j * 9 + u) * 5)]); can(x, y, BACK + 0.1, 0.034, 0.17, colour); can(x, y + 0.17, BACK + 0.1, 0.012, 0.07, colour, 8); can(x, y + 0.04, BACK + 0.1, 0.035, 0.08, CREAM); } }
  box(x0, x1, FLOOR, 1.0, BACK, BACK + 0.3, c("#a58f6c")); box(x0, x1, 1.0, 1.03, BACK, BACK + 0.32, c("#e2dac6"));
  { const x = a + 0.72, z = BACK + 0.17; b.add(new THREE.CylinderGeometry(0.066, 0.082, 0.19, 18), c("#dfe3df"), new THREE.Matrix4().makeTranslation(x + 0.16, 1.14, z)); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), BLACK, new THREE.Matrix4().makeTranslation(x + 0.16, 1.25, z)); b.tube([[x + 0.23, 1.21, z, 0.011], [x + 0.28, 1.19, z, 0.011], [x + 0.28, 1.09, z, 0.011], [x + 0.24, 1.07, z, 0.011]], BLACK, { sides: 6 }); for (let i = 0; i < 3; i++) cuppa(b, new THREE.Matrix4().makeTranslation(x - 0.05 - i * 0.09, 1.03, z), 0); can(x + 0.42, 1.03, z, 0.05, 0.13, c("#c8452f"), 14); }
  // The name again, over all of it, and a camera's picture of the fridges.
  box(x0 + 0.02, x1 - 0.02, 2.2, 2.6, BACK, BACK + 0.12, c("#26292c")); over.quad(x0 + 0.05, x1 - 0.05, 2.23, 2.57, BACK + 0.13, c(sign), PRINT); over.words(shop.sign.says.map(([text, ink]) => [text, ink ?? inkOn(sign)]), a, 2.31, 0.18, x1 - x0 - 0.3, BACK + 0.138, { serif: shop.sign.serif, lit: 1 });
  { const x = x0 + 0.34; box(x - 0.2, x + 0.2, 2.16, 2.46, far - 0.02, far - 0.1, BLACK); box(x - 0.012, x + 0.012, 2.46, HIGH, far - 0.05, far - 0.075, BLACK); over.quad(x - 0.175, x + 0.175, 2.185, 2.435, far - 0.014, c("#5f7a72"), PRINT); for (const [u0, u1, v0, v1, on] of [[-0.175, -0.09, 0, 0.21, "#a9c4b8"], [0.1, 0.175, 0, 0.21, "#86a498"], [-0.03, 0.05, 0.1, 0.16, "#3f554f"]]) over.quad(x + u0, x + u1, 2.185 + v0, 2.185 + v1, far - 0.008, c(on), PRINT); }
}
const who = (n) => Math.floor(chance(n) * 4);

/** The room behind the front of `shop`, `l` metres wide, with the `who`th of those who work in one. It is no wider than somebody can see to, wherever the door is, and the rest of the front is the backs of shelves. */
export function grocer(shop, l, who) {
  const wide = clamp(l * 0.55, 2.9, 3.4), w = (l - 0.4) / shop.panes, door = 0.2 + (shop.door.pane + 0.5) * w, x0 = clamp(door - wide * 0.52, 0.05, l - wide - 0.05), x1 = x0 + wide, { f, s, a } = planOf(x0, x1), { top, far } = COUNTER;
  const fridge = (k, j) => [f - 0.1, 0.46 + j * 0.325, FRIDGE.from - (k + 0.5) * FRIDGE.door], from = [a + 0.05, STANDS], stands = clamp(door, f + 0.5, s - 0.5); // clear of the fridges, where the door is hard by them
  return {
    walls: [x0, x1, HIGH, BACK], furnish: (b) => furnish(b, shop, l, [x0, x1]),
    eye: [stands, FLOOR + EYES, -0.72], home: [a, STANDS], handed: [a, top + 0.002, far + 0.3],
    // The way up the aisle, as [across, in]: what is on the shelves is had by whoever wants it, who stops for it so far `in`.
    aisle: [[stands, -0.72], [a, -1.9], [a, -3.42]],
    kept: {
      lager: { at: fridge(3, 2), stop: -3.42 }, pop: { at: fridge(1, 2), stop: -1.95 }, lolly: { at: fridge(0, 3), stop: -1.25 }, crisps: { at: [s + 0.05, 1.7, -2.9], stop: -2.4 }, choc: { at: [a + 0.2, 0.46, COUNTER.near + 0.1], stop: -3.42 },
      tobacco: { at: [a + 0.05, 2.06, BACK + 0.24], from, reach: [a + 0.05, 1.5, BACK + 0.36], behind: true }, lighter: { at: [a - 0.33, top + 0.1, far + 0.14], from: [a - 0.2, STANDS], reach: [a - 0.33, top + 0.08, far + 0.06] }, cuppa: { at: [a + 0.72, 1.14, BACK + 0.2], from: [a + 0.66, STANDS], reach: [a + 0.72, 1.14, BACK + 0.3], behind: true, takes: 2.6 },
    },
    goods: {
      lager: (b) => lagerCan(b), pop: (b) => popCan(b), crisps: (b) => crispBag(b), choc: (b) => chocolate(b, new THREE.Matrix4(), { shut: true }), lolly: (b) => lolly(b, new THREE.Matrix4(), { shut: true }), cuppa: (b) => cuppa(b),
      tobacco: (b) => { const box = boxer(b); box(-0.055, 0.055, 0, 0.085, 0.012, -0.012, c("#6b6a4a")); box(-0.056, 0.056, 0.05, 0.086, 0.014, -0.0125, c("#7d7b58")); box(-0.032, 0.032, 0.012, 0.03, 0.0135, 0.012, CREAM); box(0.062, 0.076, 0, 0.07, 0.008, -0.008, c("#e6b04a")); },
      lighter: LIGHTERS.map((colour) => (b) => { const box = boxer(b); box(-0.011, 0.011, 0, 0.058, 0.0065, -0.0065, c(colour)); box(-0.01, 0.01, 0.058, 0.071, 0.006, -0.006, STEEL); }),
    },
    cat: who % 2 ? { at: [x0 + 0.36, 0.61, -4.42], shape: () => catParts(CATS[who % CATS.length]) } : null,
    staff: staffOf({ ...LOOKS[who % LOOKS.length], coat: KNITS[(who * 3) % KNITS.length], short: false }, { dress: cardigan(who % 2 ? "#e9e2cf" : "#c9d3d6") }),
  };
}
