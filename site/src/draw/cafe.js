// The inside of a cafe: a counter across the back with the machine on it, cakes under glass, what there is in chalk, and somewhere by the window
// to have it. The smallest is as wide as its door and one pane. Everything is in metres as draw/shopkit.js has them.
import * as THREE from "three";
import { BONE } from "./body.js";
import { paperCup } from "./coffee.js";
import { cuppa } from "./fare.js";
import { cake, roll } from "./glass.js";
import { face } from "./shopfronts.js";
import { FLOOR, EYES, boxer, inkOn, lining, staffOf, trimOf } from "./shopkit.js";
import { PRINT } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex), at3 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), chance = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
const HIGH = 2.86, BACK = -4.7, COUNTER = { near: -2.75, far: -3.32, top: 1.14 }, STANDS = -3.82, TABLE = FLOOR + 0.75, LEDGE = FLOOR + 0.98;
const CREAM = c("#f3efe4"), STEEL = c("#b9c0be"), DULL = c("#8d979a"), BLACK = c("#262b2f"), PLY = c("#cda774"), OAK = c("#8a6040"), TUBE = c("#fff2d2"), LEAF = c("#5c8a4c");
/** Who is at work, one for each cafe in turn, and the colours of their walls. */
const LOOKS = [
  { manner: { tall: 1.02, build: 0.95 }, legs: "#33383d", skin: "#c98f6a", hair: "#241d1a", coat: "#e6dfcc", head: { beard: "#2b2320", bun: true } },
  { manner: { tall: 0.94, build: 1.04 }, legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", coat: "#d9c27a", head: { long: 0.05 } },
  { manner: { tall: 0.98, build: 1.12 }, legs: "#3e4c58", skin: "#dfae8c", hair: "#b9b4a6", coat: "#a9c0c8" },
  { manner: { tall: 1.0, build: 1.0 }, legs: "#4d5a62", skin: "#5a3a2a", hair: "#241d1a", coat: "#c98a8a", head: { bun: true } },
  { manner: { tall: 0.97, build: 0.96 }, legs: "#33383d", skin: "#e0b090", hair: "#8a5a34", coat: "#b8c79a" },
];
const WALLS = ["#e9e0cc", "#efe6d2", "#dfe4d6", "#ead9d6", "#e2ddd0"];
const apron = (s, p, k) => { const H = p.hip; s.tube(BONE.chest, [[0, H + 0.03, -0.016, 0.178 * k], [0, H + 0.16, -0.016, 0.164 * k], [0, H + 0.3, -0.017, 0.15 * k]], "#3a4a52", { sides: 20, squash: 0.7 }); s.tube(BONE.pelvis, [[0, H - 0.3, -0.012, 0.21 * k], [0, H - 0.1, -0.012, 0.204 * k], [0, H + 0.05, -0.012, 0.184 * k]], "#3a4a52", { sides: 20, squash: 0.74 }); };

/** Where things are, by where the door is: the counter keeps clear of it, and whoever is served stands before the middle. */
function planOf(shop, l) {
  const { panes, door: { pane } } = shop, w = (l - 0.4) / panes, x0 = 0.06, x1 = l - 0.06, door = 0.2 + (pane + 0.5) * w, windows = Array.from({ length: panes }, (_, i) => i).filter((i) => i !== pane).map((i) => 0.2 + (i + 0.5) * w);
  const till = clamp(door, x0 + 1.1, x1 - 1.1), small = l < 3.4;
  return { x0, x1, w, door, windows, till, small, by: windows.toSorted((a, b) => Math.abs(b - door) - Math.abs(a - door))[0] };
}

function furnish(b, shop, l, who) {
  const box = boxer(b), { x0, x1, door, windows, till, small, by, w } = planOf(shop, l), { near, far, top } = COUNTER, back = face(b, [0, 0, l, 0], () => 0), left = face(b, [x0, 0, x0, 9], () => 0), right = face(b, [x1, 9, x1, 0], () => 0), TRIM = c(trimOf(shop)), WALL = c(WALLS[who % WALLS.length]);
  const can = (x, y, z, r, h, colour, sides = 14, base = 0) => b.add(new THREE.CylinderGeometry(r, r, h, sides), colour, at3(x, y + h / 2, z), base);
  for (let i = 0; i < Math.ceil((x1 - x0) / 0.3); i++) for (let j = 0; j < 16; j++) { const x = x0 + i * 0.3, z = j * 0.3 * -1; if (z < BACK) break; b.quad([x, FLOOR, z], [Math.min(x1, x + 0.3), FLOOR, z], [Math.min(x1, x + 0.3), FLOOR, Math.max(BACK, z - 0.3)], [x, FLOOR, Math.max(BACK, z - 0.3)], c((i + j) % 2 ? "#d9d2c0" : "#5d6468"), 0, [0, 1, 0]); }
  b.quad([x0, HIGH, 0.05], [x1, HIGH, 0.05], [x1, HIGH, BACK], [x0, HIGH, BACK], c("#efe9da"), 0, [0, -1, 0]);
  // Two walls to look at, and brick tiles behind the counter.
  for (const [f, s0, s1] of [[left, -0.05, -BACK], [right, 9 + BACK, 9.05]]) { f.quad(s0, s1, FLOOR, HIGH, 0, WALL); f.quad(s0, s1, FLOOR, 1.1, 0.01, TRIM); f.slab(s0, s1, 1.1, 1.14, 0.03, PLY, 0); }
  back.quad(x0, x1, FLOOR, HIGH, BACK, CREAM); for (let y = 1.1, k = 0; y < 2; y += 0.1, k++) { back.quad(x0, x1, y, y + 0.008, BACK + 0.006, c("#d3cbb8")); for (let x = x0 + (k % 2 ? 0.1 : 0.2); x < x1; x += 0.2) back.quad(x, x + 0.008, y, y + 0.1, BACK + 0.006, c("#d3cbb8")); }
  lining(b, shop, l, x0, x1, HIGH, false);
  // A shelf at the window with stools at it, and a table where there is room for one.
  for (const x of small ? [by] : windows) { const half = w / 2 - 0.06; box(x - half, x + half, LEDGE - 0.04, LEDGE, -0.1, -0.44, PLY); for (const s of [-1, 1]) box(x + s * (half - 0.08) - 0.015, x + s * (half - 0.08) + 0.015, LEDGE - 0.24, LEDGE - 0.04, -0.12, -0.36, BLACK); for (const u of half > 0.6 ? [-0.38, 0.38] : [0]) stool(b, x + u, -0.74); can(x + half - 0.12, LEDGE, -0.2, 0.035, 0.07, c("#c9d3d0"), 12); for (let i = 0; i < 5; i++) b.tube([[x + half - 0.12, LEDGE + 0.06, -0.2, 0.004], [x + half - 0.12 + Math.cos(i * 1.3) * 0.05, LEDGE + 0.2, -0.2 + Math.sin(i * 1.3) * 0.04, 0.012]], i % 2 ? LEAF : c("#e0b04a"), { sides: 5 }); }
  if (!small) for (const [x, z] of tablesOf(shop, l)) { b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24), PLY, at3(x, TABLE - 0.015, z)); b.tube([[x, FLOOR, z, 0.17], [x, FLOOR + 0.03, z, 0.03], [x, TABLE - 0.03, z, 0.03]], BLACK, { sides: 12 }); stool(b, x - 0.55, z, 0.46); stool(b, x + 0.55, z, 0.46); can(x, TABLE, z - 0.18, 0.03, 0.09, c("#c8452f"), 10); can(x + 0.07, TABLE, z - 0.18, 0.025, 0.08, CREAM, 10); }
  // The counter, in boards, with cakes on it.
  box(x0, x1, FLOOR, top - 0.05, near, far, OAK); for (let x = x0; x < x1; x += 0.14) back.quad(x, x + 0.012, FLOOR + 0.1, top - 0.05, near + 0.006, c("#6b4830")); box(x0, x1, top - 0.05, top, near + 0.05, far - 0.04, PLY); box(x0, x1, FLOOR, FLOOR + 0.1, near + 0.01, near - 0.04, BLACK);
  const dome = till + (small ? 0.62 : 0.95), rolls = till + (small ? -0.72 : -1.0);
  // Three kinds of cake on stands, under covers that nobody would notice but for the light on them.
  can(dome, top, near - 0.26, 0.045, 0.07, CREAM); can(dome, top + 0.07, near - 0.26, 0.17, 0.014, CREAM, 26); for (let i = 0; i < 6; i++) { const a = i * 1.047; if (i !== 1) cake(b, at3(dome + Math.cos(a) * 0.075, top + 0.082, near - 0.26 + Math.sin(a) * 0.075).multiply(new THREE.Matrix4().makeRotationY(-a)), { paper: false }); } for (const [a, r] of [[0.9, 0.172], [2.5, 0.172]]) b.quad([dome + Math.cos(a) * r, top + 0.09, near - 0.26 + Math.sin(a) * r], [dome + Math.cos(a + 0.12) * r, top + 0.09, near - 0.26 + Math.sin(a + 0.12) * r], [dome + Math.cos(a + 0.1) * r * 0.86, top + 0.24, near - 0.26 + Math.sin(a + 0.1) * r * 0.86], [dome + Math.cos(a) * r * 0.86, top + 0.24, near - 0.26 + Math.sin(a) * r * 0.86], c("#fbfdf8"), PRINT);
  // The cover over it, as its edges and the light on them.
  for (const turn of [0.35, 1.92]) b.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI, r = 0.165 * Math.cos(a); return [dome + r * Math.cos(turn), top + 0.086 + 0.2 * Math.sin(a) ** 0.7, near - 0.26 + r * Math.sin(turn), 0.0022]; }), c("#e6efec"), { sides: 5 });
  b.add(new THREE.SphereGeometry(0.016, 10, 8), PLY, at3(dome, top + 0.3, near - 0.26));
  // Rolls kept warm under a lamp.
  box(rolls - 0.2, rolls + 0.2, top, top + 0.05, near - 0.06, far + 0.06, STEEL); for (const s of [-1, 1]) box(rolls + s * 0.19 - 0.01, rolls + s * 0.19 + 0.01, top, top + 0.42, far + 0.09, far + 0.07, STEEL); box(rolls - 0.21, rolls + 0.21, top + 0.42, top + 0.46, near - 0.1, far + 0.06, STEEL); box(rolls - 0.17, rolls + 0.17, top + 0.405, top + 0.42, near - 0.18, far + 0.14, c("#ffb95c"), PRINT); for (let i = 0; i < 6; i++) roll(b, at3(rolls - 0.12 + (i % 3) * 0.12, top + 0.05, near - 0.16 - Math.floor(i / 3) * 0.15), { paper: false });
  box(till + 0.24, till + 0.38, top, top + 0.012, near - 0.12, near - 0.3, BLACK); b.add(new THREE.BoxGeometry(0.22, 0.17, 0.014), BLACK, at3(till + 0.3, top + 0.12, far + 0.12).multiply(new THREE.Matrix4().makeRotationX(0.3)));
  for (let i = 0; i < 4; i++) { const h = 0.05 + (i % 2) * 0.12; paperCup(b, at3(till - 0.3 + i * 0.012, top + h * 0.6 + i * 0.012, far + 0.14 + (i % 2) * 0.012)); }
  // Behind it: the machine, cups on top of it to warm, a grinder, and bags of what goes in.
  const shelf = 1.02, m = clamp(till - 0.05, x0 + 0.55, x1 - 0.55); box(x0, x1, FLOOR, shelf, BACK, BACK + 0.42, c("#c9bfa8")); box(x0, x1, shelf - 0.03, shelf, BACK, BACK + 0.45, PLY);
  box(m - 0.4, m + 0.4, shelf + 0.05, shelf + 0.2, BACK + 0.04, BACK + 0.4, STEEL); box(m - 0.42, m + 0.42, shelf + 0.34, shelf + 0.52, BACK + 0.04, BACK + 0.4, TRIM); box(m - 0.42, m + 0.42, shelf + 0.52, shelf + 0.55, BACK + 0.03, BACK + 0.42, STEEL); box(m - 0.38, m + 0.38, shelf + 0.2, shelf + 0.34, BACK + 0.04, BACK + 0.16, DULL); for (const s of [-1, 1]) box(m + s * 0.4 - 0.02, m + s * 0.4 + 0.02, shelf, shelf + 0.36, BACK + 0.06, BACK + 0.38, STEEL);
  for (const s of [-0.2, 0.2]) { can(m + s, shelf + 0.28, BACK + 0.3, 0.045, 0.07, STEEL, 14); b.tube([[m + s, shelf + 0.3, BACK + 0.34, 0.013], [m + s, shelf + 0.28, BACK + 0.5, 0.017]], BLACK, { sides: 8 }); can(m + s, shelf + 0.2, BACK + 0.3, 0.028, 0.055, CREAM, 12); } b.tube([[m + 0.36, shelf + 0.42, BACK + 0.4, 0.008], [m + 0.38, shelf + 0.32, BACK + 0.45, 0.008], [m + 0.37, shelf + 0.17, BACK + 0.44, 0.006]], STEEL, { sides: 6 }); for (let i = 0; i < 8; i++) can(m - 0.33 + i * 0.095, shelf + 0.55, BACK + 0.2, 0.036, 0.055, i % 3 ? CREAM : TRIM, 12); b.add(new THREE.CircleGeometry(0.035, 16), CREAM, at3(m, shelf + 0.43, BACK + 0.406));
  const g = m - 0.58; if (g > x0 + 0.1) { box(g - 0.08, g + 0.08, shelf, shelf + 0.3, BACK + 0.08, BACK + 0.3, BLACK); b.tube([[g, shelf + 0.3, BACK + 0.19, 0.045], [g, shelf + 0.45, BACK + 0.19, 0.075]], c("#7a5236"), { sides: 12 }); }
  { const k = m + 0.6; if (k < x1 - 0.12) { b.add(new THREE.CylinderGeometry(0.06, 0.078, 0.17, 16), STEEL, at3(k, shelf + 0.085, BACK + 0.24)); b.tube([[k + 0.06, shelf + 0.15, BACK + 0.24, 0.01], [k + 0.115, shelf + 0.12, BACK + 0.24, 0.01], [k + 0.07, shelf + 0.03, BACK + 0.24, 0.01]], BLACK, { sides: 6 }); } }
  for (let x = x0 + 0.12; x < x1 - 0.1; x += 0.155) { const y = 2.08; if (Math.abs(x - till) < 0.56) continue; const colour = c(["#3f5a4c", "#8a4a34", "#d9b56a", "#2b3238"][Math.floor(chance(x * 3 + who) * 4)]); box(x - 0.055, x + 0.055, y, y + 0.2, BACK + 0.08, BACK + 0.17, colour); box(x - 0.035, x + 0.035, y + 0.06, y + 0.12, BACK + 0.17, BACK + 0.174, CREAM); } for (const [a, z] of [[x0, till - 0.6], [till + 0.6, x1]]) if (z - a > 0.2) box(a, z, 2.05, 2.08, BACK, BACK + 0.2, PLY);
  // What there is, in chalk, and no prices.
  { const u = Math.min(till, l - 0.8), half = Math.min(0.62, l / 2 - 0.2); box(u - half, u + half, 1.98, 2.66, BACK + 0.02, BACK + 0.05, PLY); back.quad(u - half + 0.04, u + half - 0.04, 2.02, 2.62, BACK + 0.054, BLACK); for (const [i, [text, ink]] of [["COFFEE", "#f3efe4"], ["TEA", "#a9d4c4"], ["BACON ROLL", "#f0c0a0"], ["LEMON CAKE", "#f0d68a"]].entries()) back.words([[text, ink]], u, 2.5 - i * 0.13, 0.075, half * 1.7, BACK + 0.06); }
  // Bulbs on long wires, some pictures, and a plant that somebody remembers.
  for (const [x, z] of lampsOf(shop, l)) { b.tube([[x, HIGH, z, 0.006], [x, 2.28, z, 0.006]], BLACK, { sides: 5 }); can(x, 2.2, z, 0.025, 0.08, BLACK, 10); b.add(new THREE.SphereGeometry(0.062, 14, 10), TUBE, at3(x, 2.15, z), PRINT); }
  for (const [f, s0] of [[left, 1.15], [right, 9 - 1.7]]) for (let i = 0; i < 3; i++) { const s = s0 + i * 0.46, y = 1.72 + (i % 2) * 0.12, h = 0.2 + 0.05 * (i % 2); if (small && i > 1) break; f.slab(s - 0.16, s + 0.16, y - h, y + h, 0.025, i % 2 ? BLACK : PLY, 0); f.quad(s - 0.135, s + 0.135, y - h + 0.025, y + h - 0.025, 0.03, CREAM); f.quad(s - 0.09, s + 0.09, y - h * 0.6, y + h * 0.2, 0.034, c(["#c9574a", "#3f7f86", "#e0b04a", "#5c8a4c"][(i + who) % 4])); f.quad(s - 0.04, s + 0.09, y - h * 0.1, y + h * 0.6, 0.038, c(["#24384c", "#d98a3a", "#7a4a8a", "#f0c0a0"][(i * 2 + who) % 4])); }
  { const x = Math.abs(door - x0) > Math.abs(door - x1) ? x0 + 0.2 : x1 - 0.2, z = small ? -2.3 : -2.35; b.tube([[x, FLOOR, z, 0.1], [x, FLOOR + 0.26, z, 0.135]], c("#b8653f"), { sides: 14 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.1 + 0.05 * (i % 3), y = FLOOR + 0.6 + 0.09 * (i % 4); b.tri([x, FLOOR + 0.25, z], [clamp(x + Math.cos(a) * r, x0, x1), y, z + Math.sin(a) * r], [clamp(x + Math.cos(a + 0.5) * r * 1.5, x0, x1), y - 0.05, z + Math.sin(a + 0.5) * r * 1.5], i % 2 ? LEAF : c("#467a3f")); } }
  if (shop.sign.says?.length) { const word = shop.sign.says.map(([text]) => [text, inkOn(trimOf(shop))]); left.words(word, 3.4, 0.62, 0.15, 1.6, 0.02); }
}
const tablesOf = (shop, l) => { const { door, x0, x1 } = planOf(shop, l); return [x0 + 0.95, x1 - 0.95].filter((x) => Math.abs(x - door) > 1.15).map((x) => [x, -1.72]); };
const lampsOf = (shop, l) => { const { windows, till, small } = planOf(shop, l); return [...(small ? [] : windows.map((x) => [x, -0.75])), [till - 0.42, -2.95], [till + 0.42, -2.95]]; };
function stool(b, x, z, high = 0.68) { b.add(new THREE.CylinderGeometry(0.155, 0.15, 0.035, 20), PLY, at3(x, FLOOR + high, z)); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; b.tube([[x + Math.cos(a) * 0.1, FLOOR + high - 0.02, z + Math.sin(a) * 0.1, 0.012], [x + Math.cos(a) * 0.17, FLOOR, z + Math.sin(a) * 0.17, 0.012]], BLACK, { sides: 6 }); } b.add(new THREE.TorusGeometry(0.145, 0.008, 5, 20).rotateX(Math.PI / 2), BLACK, at3(x, FLOOR + high * 0.4, z)); }

/** Somebody who has been there since it opened with the one cup. */
const READERS = [
  { manner: { tall: 0.98, build: 1.0 }, skin: "#7b4b34", hair: "#2b2523", coat: "#c98a4a", legs: "#3e4c58", collar: "#e9e2cf", head: { bun: true } },
  { manner: { tall: 1.04, build: 1.06 }, skin: "#dba586", hair: "#8d8a84", coat: "#56688a", legs: "#4a4f55", head: { beard: "#9a968e" } },
  { manner: { tall: 0.95, build: 0.95 }, skin: "#a8714e", hair: "#241d1a", coat: "#6f8f6a", legs: "#4a3f4a", head: { long: 0.07 } },
];

/** The room behind the front of `shop`, `l` metres wide, with the `who`th of those who work in one. */
export function cafe(shop, l, who) {
  const { x0, x1, till, small, by, door, w } = planOf(shop, l), { top, far, near } = COUNTER, from = (x) => clamp(x, x0 + 0.3, x1 - 0.3), m = clamp(till - 0.05, x0 + 0.55, x1 - 0.55), dome = till + (small ? 0.62 : 0.95), rolls = till + (small ? -0.72 : -1.0), place = by + (w / 2 - 0.06 > 0.6 ? -0.38 : 0) * (by < door ? 1 : -1), tables = small ? [] : tablesOf(shop, l);
  const [x, z] = tables[0] ?? [];
  return {
    walls: [x0, x1, HIGH, BACK], furnish: (b) => furnish(b, shop, l, who), warm: [1.03, 0.98, 0.9], lamps: lampsOf(shop, l).map(([x, z]) => [x, 1.9, z]),
    eye: [till, FLOOR + EYES, -1.5], home: [till, STANDS], handed: [till, top + 0.002, near - 0.2], apart: 0.13,
    way: [[door, 0.2], [door, -0.6]],
    kept: {
      coffee: { at: [m, 1.42, BACK + 0.34], from: [from(m), STANDS - 0.1], reach: [m + 0.2, 1.3, BACK + 0.44], behind: true, takes: 4, sound: "steam" },
      cuppa: { at: [from(m + 0.6), 1.24, BACK + 0.24], from: [from(m + 0.55), STANDS - 0.1], reach: [from(m + 0.6), 1.16, BACK + 0.36], behind: true, takes: 2.6 },
      roll: { at: [rolls, top + 0.2, near - 0.2], from: [from(rolls), STANDS], reach: [rolls, top + 0.12, far + 0.16], takes: 1.4 },
      cake: { at: [dome, top + 0.2, near - 0.26], from: [from(dome), STANDS], reach: [dome, top + 0.14, near - 0.34], takes: 1.4 },
    },
    goods: { coffee: (b) => paperCup(b), cuppa: (b) => cuppa(b), roll: (b) => roll(b), cake: (b) => cake(b) },
    seats: [{ words: "Sit in the window", at: [place, LEDGE + 0.25, -0.3], eye: [place, FLOOR + 1.36, -0.8], bearing: 180, pitch: -10, rests: [place - 0.02, LEDGE + 0.002, -0.3], along: [0.14, 0] }],
    folk: x === undefined ? [] : [{ name: "someone", look: staffOf({ ...READERS[who % READERS.length], short: false }), sit: { at: [x + 0.53, FLOOR + 0.545, z], yaw: -Math.PI / 2, tucks: 0.6, stand: [x + 0.12, z] }, has: "cuppa", rest: [x + 0.12, TABLE, z + 0.12], mate: [x - 0.1, TABLE, z] }],
    staff: staffOf(LOOKS[who % LOOKS.length], { dress: apron }), hum: true,
  };
}
