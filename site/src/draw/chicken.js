// The inside of a chicken shop, as far as it is seen from the counter.
import * as THREE from "three";
import { cap } from "./people.js";
import { BONE } from "./body.js";
import { bird, menu } from "./takeaway.js";
import { burger, popCan, wing, wingsBox, wrapper } from "./fare.js";
import { face } from "./shopfronts.js";
import { FLOOR, EYES, boxer, inkOn, lining, staffOf, trimOf } from "./shopkit.js";
import { PRINT } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex);
const HIGH = 2.72, BACK = -4.5, COUNTER = { near: -2.4, far: -3.0, top: 1.16 }, STANDS = -3.42, TILL = 1.72; // of the ceiling, the far wall, the counter, whoever is behind it, and the till
/** Who is at work, one for each shop in turn. */
const LOOKS = [
  { manner: { tall: 1.04, build: 1.08 }, legs: "#3e4c58", skin: "#8b5a3d", hair: "#241d1a" },
  { manner: { tall: 0.95, build: 0.94 }, legs: "#4a4f63", skin: "#e0b090", hair: "#8a5a34", head: { bun: true } },
  { manner: { tall: 0.99, build: 1.12 }, legs: "#4d5a62", skin: "#a8714e", hair: "#b9b4a6" },
  { legs: "#33383d", skin: "#b9825c", hair: "#33291f", head: { bun: true } },
];
/** An apron, tied behind. */
const apron = (colour) => (s, p, k) => {
  const H = p.hip, r = (list) => list.map(([x, y, z, wide]) => [x, y, z, wide * k]);
  s.tube(BONE.chest, r([[0, H + 0.03, -0.016, 0.178], [0, H + 0.16, -0.016, 0.164], [0, H + 0.3, -0.017, 0.15]]), colour, { sides: 20, squash: 0.7 });
  s.tube(BONE.pelvis, r([[0, H - 0.34, -0.012, 0.212], [0, H - 0.1, -0.012, 0.204], [0, H + 0.05, -0.012, 0.184]]), colour, { sides: 20, squash: 0.74 });
  for (const q of [-1, 1]) s.tube(BONE.chest, [[q * 0.1, H + 0.28, -0.122 * k, 0.008], [q * 0.075, H + 0.42, -0.09 * k, 0.008], [q * 0.05, H + 0.48, 0.02, 0.008]], colour, { sides: 5 });
  s.box(BONE.chest, 0.055, H + 0.25, -0.131 * k, 0.06, 0.024, 0.006, "#f3efe4");
};

/** What is there whoever is served, from the floor up. It is the same in every chicken shop but for its colours, its name and how much of the right-hand end there is room for. */
function furnish(b, shop, l) {
  const f = face(b, [0, 0, l, 0], () => 0), put = (u, v, d) => [u, v, d], box = boxer(b);
  const TILE = c("#efe9da"), GROUT = c("#d8d0bf"), TRIM = c(trimOf(shop)), CREAM = c("#f3efe4"), STEEL = c("#b4bbb9"), DULL = c("#8d979a"), BLACK = c("#2b3238"), TUBE = c("#fffaf0"), L = 0.1, R = l - 0.03; // the wall next door leans in a little on the left
  const N = Math.round(l / 0.48), M = 9;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const x = L + (i / N) * (R - L), z = (j / M) * BACK, w = (R - L) / N, d = BACK / M; b.quad([x, FLOOR, z], [x + w, FLOOR, z], [x + w, FLOOR, z + d], [x, FLOOR, z + d], c((i + j) % 2 ? "#b39f84" : "#a08c72"), 0, [0, 1, 0]); }
  b.quad([L, HIGH, 0.05], [R, HIGH, 0.05], [R, HIGH, BACK], [L, HIGH, BACK], c("#e2dccd"), PRINT);
  for (const z of [-1.25, -3.3]) for (const x of [1.5, 4.2]) { box(x - 0.62, x + 0.62, HIGH - 0.05, HIGH - 0.005, z - 0.1, z + 0.1, c("#cfc8b8"), PRINT); box(x - 0.58, x + 0.58, HIGH - 0.075, HIGH - 0.05, z - 0.03, z + 0.03, TUBE, PRINT); }
  // Tiles as high as anybody splashes, with a red course through them, and paint over that.
  f.quad(L, R, FLOOR, HIGH, BACK, TILE); f.quad(L, R, 1.62, 1.74, BACK + 0.012, TRIM);
  for (let y = FLOOR + 0.18; y < 1.6; y += 0.18) f.quad(L, R, y, y + 0.012, BACK + 0.008, GROUT);
  for (let x = 0.2; x < R; x += 0.18) f.quad(x, x + 0.012, FLOOR, 1.62, BACK + 0.008, GROUT);
  for (const [x, n, k] of [[L, 1, 0.004], [R, -1, -0.004]]) {
    const wall = (z0, z1, y0, y1, colour, o = 0) => b.quad([x + k * o, y0, z0], [x + k * o, y0, z1], [x + k * o, y1, z1], [x + k * o, y1, z0], colour, 0, [n, 0, 0]);
    wall(0.05, BACK, FLOOR, HIGH, TILE.clone().multiplyScalar(0.97)); wall(0.05, BACK, 1.62, 1.74, TRIM, 2);
    for (let y = FLOOR + 0.18; y < 1.6; y += 0.18) wall(0.05, BACK, y, y + 0.012, GROUT, 1);
  }
  lining(b, shop, l, L, R, HIGH);

  // The counter, and a picture of what the place is for on the front of it.
  const { near, far, top } = COUNTER, [one, two, three] = shop.counter;
  const emblem = (s, h, high, room, d, on, base) => (shop.sign.cock ? bird(b, put, undefined, s, h, high, d, base) : f.words(shop.sign.says.map(([text]) => [text, inkOn(on)]), s, h - 0.1, 0.2, room, d, { slant: shop.sign.slant, lit: base ? 1 : 0 }));
  box(L, R, FLOOR, top - 0.05, near, far, CREAM); box(L, R, top - 0.05, top, near + 0.05, far - 0.04, TRIM); box(L, R, FLOOR, FLOOR + 0.12, near + 0.006, near - 0.05, BLACK); f.quad(L, R, top - 0.17, top - 0.1, near + 0.008, TRIM);
  f.quad(1.98, 3.02, 0.34, 0.95, near + 0.008, c(three));
  emblem(2.5, 0.65, 0.5, 0.92, near + 0.014, three, 0);
  for (const x of [1.15, 3.85]) menu(b, put, undefined, ["wings", "burger", "chips"], [x - 0.62, 0.4, 1.24, 0.5], near + 0.01);
  // The till, sauces, straws and napkins.
  box(1.56, TILL + 0.18, top, top + 0.07, -2.62, -2.92, BLACK); b.add(new THREE.BoxGeometry(0.32, 0.22, 0.02), BLACK, new THREE.Matrix4().makeTranslation(TILL, top + 0.2, -2.72).multiply(new THREE.Matrix4().makeRotationX(0.28))); box(TILL - 0.02, TILL + 0.02, top + 0.06, top + 0.14, -2.72, -2.76, BLACK);
  b.add(new THREE.BoxGeometry(0.075, 0.02, 0.14), BLACK, new THREE.Matrix4().makeTranslation(2.06, top + 0.03, -2.55).multiply(new THREE.Matrix4().makeRotationX(0.4))); b.add(new THREE.BoxGeometry(0.055, 0.004, 0.045), c("#8fc7b0"), new THREE.Matrix4().makeTranslation(2.06, top + 0.052, -2.585).multiply(new THREE.Matrix4().makeRotationX(0.4)), PRINT);
  for (const [i, colour] of ["#c8302a", "#e0a32e", "#6b3a26"].entries()) b.tube([[1.18 + i * 0.09, top, -2.66, 0.03], [1.18 + i * 0.09, top + 0.13, -2.66, 0.03], [1.18 + i * 0.09, top + 0.15, -2.66, 0.014], [1.18 + i * 0.09, top + 0.2, -2.66, 0.005]], c(colour), { sides: 12 });
  box(0.76, 0.94, top, top + 0.12, -2.58, -2.72, STEEL); box(0.785, 0.915, top + 0.03, top + 0.125, -2.575, -2.7, CREAM);
  // What has just come out, kept warm behind glass that is clean enough not to be seen.
  { const [x0, x1, z0, z1] = [3.02, 4.36, -2.5, -2.95], y = top; box(x0, x1, y, y + 0.09, z0, z1, STEEL); box(x0, x1, y + 0.62, y + 0.7, z0, z1, STEEL); for (const x of [x0 + 0.012, (x0 + x1) / 2, x1 - 0.012]) for (const z of [z0 - 0.012, z1 + 0.012]) box(x - 0.012, x + 0.012, y + 0.09, y + 0.62, z - 0.012, z + 0.012, DULL);
    box(x0 + 0.03, x1 - 0.03, y + 0.595, y + 0.62, -2.68, -2.76, c("#ffd98c"), PRINT); f.quad(x0 + 0.05, x1 - 0.05, y + 0.63, y + 0.69, z0 + 0.004, TRIM);
    for (const [s0, s1] of [[x0 + 0.04, 3.67], [3.71, x1 - 0.04]]) box(s0, s1, y + 0.095, y + 0.115, z0 - 0.04, z1 + 0.04, c("#6b6f70"));
    const v = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < 34; i++) wing(b, new THREE.Matrix4().makeTranslation(x0 + 0.13 + v(i) * 0.44, y + 0.13 + (i / 34) * 0.085, z0 - 0.1 - v(i + 50) * 0.26).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((v(i + 9) - 0.5) * 0.8, v(i + 20) * 6.28, (v(i + 31) - 0.5) * 0.7))).multiply(new THREE.Matrix4().makeScale(1.35, 1.35, 1.35)), i);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) burger(b, new THREE.Matrix4().makeTranslation(3.79 + i * 0.118, y + 0.115, z0 - 0.13 - j * 0.15)); }
  // Two fryers along the back, with their baskets up.
  box(1.75, R - 0.02, FLOOR, 1.02, BACK + 0.02, -3.98, STEEL); box(1.75, R - 0.02, 1.02, 1.06, BACK + 0.02, -3.95, DULL); box(1.75, R - 0.02, 1.06, 1.2, BACK + 0.02, BACK + 0.08, STEEL);
  for (const x of [2.15, 3.35, 3.85, 4.65]) { box(x - 0.2, x + 0.2, 1.06, 1.066, -4.36, -4.06, BLACK); box(x - 0.15, x + 0.15, 1.1, 1.24, -4.36, -4.14, DULL); box(x - 0.13, x + 0.13, 1.2, 1.262, -4.34, -4.16, c("#e6b85a")); b.tube([[x, 1.22, -4.14, 0.011], [x, 1.3, -3.95, 0.011]], BLACK, { sides: 6 }); box(x - 0.03, x + 0.03, 0.76, 0.82, -3.985, -3.97, TRIM); }
  if (R > 5.3) for (let i = 0; i < 7; i++) box(4.98 + (i % 2) * 0.006, 5.24, 1.06 + i * 0.056, 1.11 + i * 0.056, -4.3, -4.12, i % 3 ? CREAM : TRIM);
  // A fridge that lights up, with one thing in it.
  { const x0 = 0.36, x1 = 1.52, z = -3.92; box(x0, x1, FLOOR, 1.98, BACK + 0.02, z - 0.06, BLACK); f.quad(x0 + 0.06, x1 - 0.06, 0.34, 1.66, z - 0.055, c("#dcecee"), PRINT); f.quad(x0, x1, 1.7, 1.98, z - 0.05, c("#a8234a"), PRINT); f.words([["POMP", "#f6e9c8"]], (x0 + x1) / 2, 1.755, 0.17, 0.9, z - 0.04, { lit: 1 });
    for (const x of [x0 + 0.025, x1 - 0.025, (x0 + x1) / 2]) box(x - 0.025, x + 0.025, FLOOR + 0.1, 1.7, z - 0.055, z + 0.02, BLACK); for (let k = 0; k < 4; k++) { const y = 0.5 + k * 0.3; box(x0 + 0.05, x1 - 0.05, y - 0.02, y, z - 0.055, z + 0.005, STEEL); for (let i = 0; i < 12; i++) { const x = x0 + 0.105 + i * 0.0865; if (Math.abs(x - (x0 + x1) / 2) > 0.045 && !(k === 2 && i === 4)) b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.115, 12), c(i % 6 < 5 ? "#a8234a" : "#f6e9c8"), new THREE.Matrix4().makeTranslation(x, y + 0.058, z - 0.02)); } } }
  // What there is, over all of it, by name.
  for (const [x0, x1, on, words, food] of [[0.36, 1.62, three, "CAN OF POP", "cup"], [1.7, 3.32, two, "WINGS & CHIPS", "wings"], [3.4, 4.72, one, "BURGER", "burger"], [4.8, R - 0.12, three, "", ""]]) {
    if (x1 - x0 < 0.4) continue;
    f.slab(x0, x1, 2.04, 2.62, BACK + 0.12, c("#26292c"), BACK); f.quad(x0 + 0.03, x1 - 0.03, 2.07, 2.59, BACK + 0.13, c(on), PRINT);
    if (words) { menu(b, put, undefined, [food], [x0 + 0.06, 2.1, 0.46, 0.46], BACK + 0.14, { base: PRINT }); f.words([[words, inkOn(on)]], (x0 + 0.54 + x1 - 0.06) / 2, 2.26, 0.16, x1 - x0 - 0.66, BACK + 0.14, { lit: 1 }); } else emblem((x0 + x1) / 2, 2.33, 0.46, x1 - x0 - 0.16, BACK + 0.14, on, PRINT);
  }
}

/** The room behind the front of `shop`, `l` metres wide without the way up to the flats, with the `who`th of those who work in one. */
export const chickenShop = (shop, l, who) => ({
  walls: [0.08, l - 0.01, HIGH, BACK],
  eye: [2.5, FLOOR + EYES, -0.98], home: [2.55, STANDS], handed: [2.52, COUNTER.top + 0.002, -2.62],
  // Where each thing is kept, where whoever serves it stands to reach it, and where the hands go. What is behind them they turn round for.
  kept: { wings: { at: [3.35, 1.42, -2.72], from: [3.3, STANDS], reach: [3.35, 1.32, -2.95] }, burger: { at: [4.0, 1.42, -2.72], from: [3.85, STANDS], reach: [4.0, 1.32, -2.95] }, pop: { at: [0.95, 1.28, -3.9], from: [1.15, STANDS], reach: [1.0, 1.3, -3.75], behind: true } },
  goods: { wings: (b) => { wingsBox({ into: b }); }, burger: (b) => { wrapper(b); burger(b, new THREE.Matrix4().makeTranslation(0, 0.002, 0)); }, pop: (b) => popCan(b) }, turned: { wings: Math.PI },
  furnish: (b) => furnish(b, shop, l),
  staff: staffOf(LOOKS[who % LOOKS.length], { dress: apron(trimOf(shop)), draw: cap(shop.counter[0]) }),
});
