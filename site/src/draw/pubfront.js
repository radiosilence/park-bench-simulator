// The Black Horse & Barrow, a white inn of 1897 with a gable, a turret and more windows than it knows what to do with. Its front along the
// pavement is in `bays`, which draw/shopfronts.js asks for by name, and everything over them stands on the wall from pipeline/south.mjs.
// Drawn from open photographs: nothing on it was measured, and the colours are those that it had under this name.
import * as THREE from "three";
import { face } from "./shopfronts.js";
import { INDOORS, PRINT, SHOWN } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex), LIT = -1;
const BLACK = c("#24272b"), STONE = c("#5d6266"), CAPS = c("#7b8185"), CREAM = c("#ece7d8"), GOLD = c("#d9b45c"), GLASS = c("#5f7480"), BRASS = c("#c9a04e"), INK = c("#1a1d20");
const DEEP = { back: 0.03, wall: 0.1, frame: 0.14, bar: 0.155, leaf: 0.09 }; // metres out from the wall
export const LEAF = { wide: 0.98, high: 2.36 }; // one of the two doors in the porch
/** The openings: how high each starts, where its arch springs from and how far that goes up. */
const HOLES = { porch: { sill: 0, spring: 2.95, rise: 0.8 }, window: { sill: 1, spring: 2.95, rise: 0.8 }, door: { sill: 0, spring: 2.95, rise: 0.8 }, yard: { sill: 0, spring: 2.7, rise: 1.1 } };
export const holeOf = ([kind, s, wide]) => HOLES[kind] && { s, wide, ...HOLES[kind] };
const over = ({ s, wide, spring, rise }, x) => spring + rise * Math.sqrt(Math.max(0, 1 - ((x - s) / (wide / 2)) ** 2));

/** A wall with arched holes in it, from `s0` to `s1` and `h0` to `h1`, `d` out from the building, and what goes round the inside of each hole back to `from`. */
export function pierced(quad4, holes, [s0, s1, h0, h1], d, colour, from = null, reveal = colour) {
  let s = s0;
  const wall = (a, z, lo, hi) => { if (z - a > 0.001 && hi - lo > 0.001) quad4([[a, lo, d], [z, lo, d], [z, hi, d], [a, hi, d]], colour); };
  for (const hole of holes.toSorted((p, q) => p.s - q.s)) {
    const a = hole.s - hole.wide / 2, n = 14;
    wall(s, a, h0, h1); wall(a, a + hole.wide, h0, hole.sill);
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [a + (hole.wide * i) / n, a + (hole.wide * (i + 1)) / n], [y0, y1] = [over(hole, x0), over(hole, x1)];
      if (y0 < h1 && y1 < h1) quad4([[x0, y0, d], [x1, y1, d], [x1, h1, d], [x0, h1, d]], colour);
      if (from !== null) quad4([[x0, y0, from], [x1, y1, from], [x1, y1, d], [x0, y0, d]], reveal);
    }
    if (from !== null) { for (const x of [a, a + hole.wide]) quad4([[x, hole.sill, from], [x, hole.sill, d], [x, hole.spring, d], [x, hole.spring, from]], reveal); if (hole.sill) quad4([[a, hole.sill, from], [a + hole.wide, hole.sill, from], [a + hole.wide, hole.sill, d], [a, hole.sill, d]], reveal); }
    s = a + hole.wide;
  }
  wall(s, s1, h0, h1);
}

/** The white bars of a window: three lights with a rail over them, and small panes in the arch. */
export function bars(quad4, hole, d, colour = CREAM, { rail = 2.42, lights = 3 } = {}) {
  const a = hole.s - hole.wide / 2, z = a + hole.wide, bar = (x, y0, y1, w = 0.028) => quad4([[x - w, y0, d], [x + w, y0, d], [x + w, y1, d], [x - w, y1, d]], colour), flat = (x0, x1, y, w = 0.028) => quad4([[x0, y - w, d], [x1, y - w, d], [x1, y + w, d], [x0, y + w, d]], colour);
  for (const x of [a + 0.03, z - 0.03]) bar(x, hole.sill, hole.spring, 0.035);
  flat(a, z, hole.sill + 0.04, 0.045); flat(a, z, rail, 0.045);
  for (let i = 1; i < lights; i++) bar(a + (hole.wide * (lights === 3 ? [0, 0.24, 0.76][i] : i / lights)), hole.sill, rail);
  for (let i = 1; i < 8; i++) { const x = a + (hole.wide * i) / 8; bar(x, rail, over(hole, x), 0.011); }
  for (const y of [2.68, 2.95, 3.24, 3.5]) { const half = y <= hole.spring ? hole.wide / 2 : (hole.wide / 2) * Math.sqrt(Math.max(0, 1 - ((y - hole.spring) / hole.rise) ** 2)); if (half > 0.1) flat(hole.s - half, hole.s + half, y, 0.011); }
  const n = 14; // the arch itself
  for (let i = 0; i < n; i++) { const [x0, x1] = [a + (hole.wide * i) / n, a + (hole.wide * (i + 1)) / n]; quad4([[x0, over(hole, x0) - 0.07, d], [x1, over(hole, x1) - 0.07, d], [x1, over(hole, x1), d], [x0, over(hole, x0), d]], colour); }
}

/** One of the two doors of the porch, `turn` 1 for the one that is hung on the left. It is drawn from `x0`, which is where its hinges are. */
export function leaf(quad4, x0, d, turn) {
  const { wide: W, high: H } = LEAF, q = (u0, u1, y0, y1, colour, o = 0, base) => { const [a, z] = turn > 0 ? [x0 + u0, x0 + u1] : [x0 - u1, x0 - u0]; quad4([[a, y0, d + o], [z, y0, d + o], [z, y1, d + o], [a, y1, d + o]], colour, base); };
  q(0, W, 0.02, H, BLACK);
  q(0.13, W - 0.13, 0.2, 0.86, c("#33383d"), 0.012); q(0.17, W - 0.17, 0.24, 0.82, c("#2a2e33"), 0.018);
  q(0.13, W - 0.13, 1.02, 2.2, CREAM, 0.012); q(0.17, W - 0.17, 1.06, 2.16, c("#c98f4a"), 0.018, INDOORS); q(0.17, W - 0.17, 1.06, 1.42, c("#8a5a38"), 0.022, INDOORS);
  q(W / 2 - 0.012, W / 2 + 0.012, 1.06, 2.16, CREAM, 0.026); q(0.17, W - 0.17, 1.6, 1.62, CREAM, 0.026);
  q(W - 0.11, W - 0.06, 0.95, 1.5, BRASS, 0.05); q(0.1, W - 0.1, 0.04, 0.17, BRASS, 0.014);
}

/** What is seen in a window from the pavement: the lights, the far wall, the bar and somebody's head. */
function within(quad4, hole, d, n) {
  const a = hole.s - hole.wide / 2, z = a + hole.wide, on = (x0, x1, y0, y1, colour, o, base = INDOORS) => quad4([[Math.max(a, x0), y0, d + o], [Math.min(z, x1), y0, d + o], [Math.min(z, x1), y1, d + o], [Math.max(a, x0), y1, d + o]], colour, base);
  const steps = 14; for (let i = 0; i < steps; i++) { const [x0, x1] = [a + (hole.wide * i) / steps, a + (hole.wide * (i + 1)) / steps]; quad4([[x0, 2.2, d], [x1, 2.2, d], [x1, over(hole, x1), d], [x0, over(hole, x0), d]], c("#a9683c"), INDOORS); }
  on(a, z, hole.sill, 2.2, c("#d29a52"), 0); on(a, z, hole.sill, 1.55, c("#7a4a30"), 0.004); on(a, z, 1.55, 1.6, c("#e6bf78"), 0.006);
  for (let i = 0; i < 9; i++) { const x = a + 0.12 + i * (hole.wide / 9); on(x, x + 0.07 + 0.03 * ((i * n) % 2), 1.6, 1.8 + 0.07 * ((i * 3 + n) % 3), c(["#8a3a24", "#4f6a3a", "#e9dcb0", "#5a2f1f"][(i + n) % 4]), 0.007); }
  for (const u of [0.3, 0.74]) { const x = a + hole.wide * u; on(x - 0.008, x + 0.008, 2.5, 3.3, INK, 0.01); for (const [r, h, colour] of [[0.15, 0.1, "#ffe2a0"], [0.1, 0.16, "#fff3cf"]]) on(x - r, x + r, 2.42 - h, 2.42 + h * 0.6, c(colour), 0.012, PRINT); }
  // Whoever has the table by the window, from behind the chairs.
  if (n % 2) { const x = a + hole.wide * 0.52, S = c("#3b2a26"); on(x - 0.24, x + 0.24, hole.sill, 1.32, S, 0.015); on(x - 0.1, x + 0.1, 1.34, 1.6, S, 0.015); on(x - 0.06, x + 0.06, 1.28, 1.36, S, 0.015); }
}

/** The front as it is from outside. One that is seen out of has nothing in the openings that are `clear` of the room behind it, and no doors. */
export function bays(b, shop, { l, at, quad, slab, words }, { through = false, T, clear = 14.3 } = {}) {
  const n = [at(0, 0, 1)[0] - at(0, 0, 0)[0], 0, at(0, 0, 1)[2] - at(0, 0, 0)[2]], quad4 = (four, colour, base) => b.quad(...four.map((p) => at(...p)), colour, base, n);
  const name = T - 0.92, holes = shop.bays.map(holeOf).filter(Boolean), of = (kind) => shop.bays.filter((bay) => bay[0] === kind).map(holeOf), open = (hole) => through && hole.s < clear;
  pierced(quad4, holes, [0, l, -0.3, name + 0.05], DEEP.wall, BLACK, DEEP.back - 0.1, c("#33383d"));
  // A plinth of dark stone, panels under the windows, and columns between the bays.
  slab(0, l, -0.3, 0.16, DEEP.wall + 0.05, STONE.clone().multiplyScalar(0.8), DEEP.wall); for (const { s, wide } of [...of("porch"), ...of("door"), ...of("yard")]) quad(s - wide / 2, s + wide / 2, -0.3, 0.165, DEEP.wall + 0.055, through ? BLACK : c("#6d6a62"));
  for (const { s, wide } of of("window")) { quad(s - wide / 2, s + wide / 2, 0.3, 0.88, DEEP.wall + 0.012, c("#30353a")); slab(s - wide / 2 - 0.08, s + wide / 2 + 0.08, 0.94, 1.01, DEEP.wall + 0.1, STONE, DEEP.wall); }
  const edges = holes.map(({ s, wide }) => [s - wide / 2, s + wide / 2]), gaps = [[0, edges[0][0]], ...edges.slice(1).map(([a], i) => [edges[i][1], a]), [edges.at(-1)[1], l]];
  for (const [a, z] of gaps) if (z - a > 0.3) {
    const s = (a + z) / 2, wide = Math.min(0.3, (z - a) * 0.6), column = (y0, y1, r, colour) => b.add(new THREE.CylinderGeometry(r, r * 1.04, y1 - y0, 12, 1, true), colour, new THREE.Matrix4().makeTranslation(...at(s, (y0 + y1) / 2, DEEP.wall + 0.06)));
    slab(s - wide * 0.7, s + wide * 0.7, -0.3, 0.55, DEEP.wall + 0.26, STONE, DEEP.wall); column(0.55, name - 0.42, wide * 0.42, STONE); column(0.55, 0.66, wide * 0.52, CAPS); column(name - 0.5, name - 0.4, wide * 0.54, CAPS);
    slab(s - wide * 0.66, s + wide * 0.66, name - 0.42, name - 0.06, DEEP.wall + 0.24, CAPS, DEEP.wall); slab(s - wide * 0.8, s + wide * 0.8, name - 0.1, name, DEEP.wall + 0.3, STONE, DEEP.wall);
  }
  of("window").forEach((hole, i) => { if (!open(hole)) within(quad4, hole, DEEP.back, i + 1); bars(quad4, hole, DEEP.back + 0.045); if (!open(hole)) { const a = hole.s - hole.wide / 2; quad4([[a + 0.5, 2.36, DEEP.back + 0.03], [a + 0.9, 2.36, DEEP.back + 0.03], [a + 0.5, 1.05, DEEP.back + 0.03], [a + 0.14, 1.05, DEEP.back + 0.03]], GLASS.clone().lerp(c("#dfe9ea"), 0.3), LIT); } });
  for (const hole of [...of("porch"), ...of("door")]) {
    // A fanlight with a lyre in it, over a pair of doors or one that is kept locked.
    const { s, wide } = hole, a = s - wide / 2, z = a + wide, H = LEAF.high, D = DEEP.back, pair = wide > 2, half = pair ? LEAF.wide : 0.5, n = 14;
    if (!open(hole)) for (let i = 0; i < n; i++) { const [x0, x1] = [a + (wide * i) / n, a + (wide * (i + 1)) / n]; quad4([[x0, H, D], [x1, H, D], [x1, over(hole, x1), D], [x0, over(hole, x0), D]], c("#c98f4a"), INDOORS); }
    for (const [x0, x1] of [[a, s - half], [s + half, z]]) { quad(x0, x1, 0, H, D + 0.03, BLACK); quad(x0 + 0.07, x1 - 0.07, 0.24, 0.9, D + 0.042, c("#33383d")); if (x1 - x0 > 0.25) { quad(x0 + 0.07, x1 - 0.07, 1.06, H - 0.16, D + 0.042, CREAM); quad(x0 + 0.1, x1 - 0.1, 1.09, H - 0.19, D + 0.05, c("#c98f4a"), INDOORS); } }
    quad(a, z, H, H + 0.12, D + 0.05, CREAM);
    const lyre = (u, v) => [s + u * Math.min(1, wide / 2.4), H + 0.16 + v, D + 0.05], wire = (points, w = 0.02) => { for (let i = 0; i + 1 < points.length; i++) { const [p, q] = [points[i], points[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, [ox, oy] = [(-dy / len) * w, (dx / len) * w]; quad4([[p[0] - ox, p[1] - oy, D + 0.05], [q[0] - ox, q[1] - oy, D + 0.05], [q[0] + ox, q[1] + oy, D + 0.05], [p[0] + ox, p[1] + oy, D + 0.05]], CREAM); } };
    for (const m of [-1, 1]) { wire([[0.06, 0.04], [0.3, 0.1], [0.42, 0.34], [0.32, 0.62], [0.4, 0.86], [0.5, 0.82]].map(([u, v]) => lyre(m * u, v))); wire([[0.45, 0.02], [0.68, 0.24], [0.86, 0.3], [0.98, 0.16]].map(([u, v]) => lyre(m * u, v)), 0.014); wire([lyre(m * 0.09, 0.1), lyre(m * 0.09, 0.72)], 0.009); }
    wire([lyre(-0.32, 0.7), lyre(0.32, 0.7)], 0.014); wire([lyre(0, 0.05), lyre(0, 0.95)], 0.009);
    for (let i = 0; i < n; i++) { const [x0, x1] = [a + (wide * i) / n, a + (wide * (i + 1)) / n]; quad4([[x0, over(hole, x0) - 0.07, D + 0.05], [x1, over(hole, x1) - 0.07, D + 0.05], [x1, over(hole, x1), D + 0.05], [x0, over(hole, x0), D + 0.05]], CREAM); }
    if (pair) { if (!open(hole)) for (const m of [1, -1]) leaf(quad4, s - m * half, DEEP.leaf - 0.03, m); } else { quad(s - half, s + half, 0, H, D + 0.03, BLACK); quad(s - half + 0.13, s + half - 0.13, 0.22, 0.95, D + 0.045, c("#33383d")); quad(s - half + 0.13, s + half - 0.13, 1.1, 2.2, D + 0.045, c("#33383d")); quad(s + half - 0.1, s + half - 0.05, 0.95, 1.2, D + 0.06, BRASS); }
  }
  for (const hole of of("yard")) {
    // The way through to the yard, with its gate across.
    const { s, wide } = hole, a = s - wide / 2, n = 14; for (let i = 0; i < n; i++) { const [x0, x1] = [a + (wide * i) / n, a + (wide * (i + 1)) / n]; quad4([[x0, -0.3, DEEP.back - 0.02], [x1, -0.3, DEEP.back - 0.02], [x1, over(hole, x1), DEEP.back - 0.02], [x0, over(hole, x0), DEEP.back - 0.02]], c("#2d3033")); }
    quad(a, a + wide, -0.3, 1.9, DEEP.back + 0.01, c("#2f5a45")); for (let i = 0; i < 12; i++) quad(a + 0.08 + (i * (wide - 0.1)) / 12, a + 0.095 + (i * (wide - 0.1)) / 12, -0.2, 1.86, DEEP.back + 0.02, c("#264a39")); quad(s - 0.012, s + 0.012, -0.3, 1.9, DEEP.back + 0.024, INK); for (const y of [0.35, 1.5]) quad(a, a + wide, y, y + 0.1, DEEP.back + 0.022, c("#264a39"));
  }
  for (const [, s, wide] of shop.bays.filter(([kind]) => kind === "plaque")) for (const [r, colour, d] of [[wide * 0.42, STONE, 0.02], [wide * 0.34, c("#33383d"), 0.03], [wide * 0.12, CAPS, 0.04]]) { const p = (k) => [s + Math.cos(k) * r, 1.95 + Math.sin(k) * r * 1.15, DEEP.wall + d]; for (let i = 0; i < 9; i++) { const [u, v] = [(i / 9) * Math.PI, ((i + 1) / 9) * Math.PI]; quad4([p(-u), p(-v), p(v), p(u)], colour); } }
  // The board, a cornice over it, and lamps to read it by.
  slab(0, l, name, T - 0.1, DEEP.wall + 0.16, c(shop.sign.on), DEEP.wall, SHOWN); slab(-0.05, l + 0.05, T - 0.1, T, DEEP.wall + 0.34, BLACK, DEEP.wall); quad(0, l, name + 0.05, name + 0.075, DEEP.wall + 0.17, GOLD); quad(0, l, T - 0.17, T - 0.145, DEEP.wall + 0.17, GOLD);
  if (shop.sign.says) {
    words(shop.sign.says, 8.3, name + 0.24, 0.42, 9, DEEP.wall + 0.19, { serif: shop.sign.serif, shut: 0 });
    for (const [text, s] of [["ALES AND STOUTS", 1.9], ["LOG FIRE  DARTS  YARD", 16.9]]) words([[text, "#d9b45c"]], s, name + 0.32, 0.17, 3.1, DEEP.wall + 0.19, { serif: 1, shut: 0 });
    for (const s of [2.1, 5.75, 9.35, 12.7, 17.8]) { b.tube([[...at(s, T + 0.06, 0.2), 0.02], [...at(s, T + 0.2, 0.6), 0.02], [...at(s, T + 0.04, 0.82), 0.02]], INK, { sides: 5 }); b.tube([[...at(s, T + 0.08, 0.82), 0.05], [...at(s, T - 0.08, 0.78), 0.13]], INK, { sides: 9 }); }
    // A lantern on a bracket either side of the porch.
    for (const s of [0.36, 3.86]) { b.tube([[...at(s, 3.3, DEEP.wall), 0.018], [...at(s, 3.42, 0.42), 0.018], [...at(s, 3.3, 0.5), 0.018]], INK, { sides: 5 }); b.add(new THREE.CylinderGeometry(0.13, 0.08, 0.3, 6), c("#ffdf9a"), new THREE.Matrix4().makeTranslation(...at(s, 3.1, 0.5)), PRINT); b.add(new THREE.CylinderGeometry(0.03, 0.17, 0.12, 6), INK, new THREE.Matrix4().makeTranslation(...at(s, 3.31, 0.5))); b.add(new THREE.CylinderGeometry(0.09, 0.05, 0.04, 6), INK, new THREE.Matrix4().makeTranslation(...at(s, 2.93, 0.5))); }
    // Baskets with what is still out in them.
    for (const s of [7.55, 11.15, 16.4]) { const [x, y, z] = at(s, 2.78, 0.44); b.tube([[...at(s, 3.2, DEEP.wall), 0.014], [...at(s, 3.24, 0.44), 0.014]], INK, { sides: 4 }); b.add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c("#6a4c36"), new THREE.Matrix4().makeTranslation(x, y, z)); for (let i = 0; i < 15; i++) { const k = i * 2.4, r = 0.07 + 0.15 * ((i * 7) % 5) / 5; b.add(new THREE.IcosahedronGeometry(0.075 + 0.03 * (i % 3), 0), c(["#4f7a45", "#3f6538", "#5c8a4c", "#b8456a", "#e9dcd0"][i % 5]), new THREE.Matrix4().makeTranslation(x + Math.cos(k) * r, y + 0.05 + 0.05 * (i % 3) - r * 0.35, z + Math.sin(k) * r)); } }
  }
}

const WHITE = c("#eceae4"), SHADE = c("#d9d8d3"), TRIM = c("#9aa1a7"), DARK = c("#6f767c"), PANE = c("#7d8f98"), TILES = c("#7d4b3a"), BRICK = c("#9a5136"), LEAD = c("#4a5058"), POT = c("#a5503c");
/** What stands over the board: two floors, the gable, the turret and the roof behind them. `z` is the height of the pavement. */
export function inn(b, { wall, z }) {
  const f = face(b, wall, () => z), { l, at, slab } = f, n = [at(0, 0, 1)[0] - at(0, 0, 0)[0], 0, at(0, 0, 1)[2] - at(0, 0, 0)[2]];
  const MAIN = 18.3, FLOORS = [5, 8.4, 11.1], TOP = 12, LOW = 9.7, W = 0.06;
  const build = (at) => {
    const quad4 = (four, colour, base) => b.quad(...four.map((p) => at(...p)), colour, base, n);
    /** A shape with a flat foot, from its foot up, as pairs of a half-width and a height. */
    const shape = (s, half, d, colour, base) => { for (let i = 0; i + 1 < half.length; i++) { const [[w0, y0], [w1, y1]] = [half[i], half[i + 1]]; quad4([[s - w0, y0, d], [s + w0, y0, d], [s + w1, y1, d], [s - w1, y1, d]], colour, base); } };
    /** An arch that turns up to a point in the middle, as they all do here. */
    const ogee = (w, foot, spring, rise) => [[w, foot], ...Array.from({ length: 9 }, (_, i) => { const k = i / 8, u = 1 - k; return [w * u, spring + rise * (0.74 * Math.sqrt(1 - u * u) + 0.26 * k ** 5)]; })];
    /** Panes with white bars, `lights` across and small ones over a rail. */
    const sash = (s, w, y0, y1, lights, d, { small = true, pane = PANE, base = LIT } = {}) => {
      quad4([[s - w, y0, d], [s + w, y0, d], [s + w, y1, d], [s - w, y1, d]], WHITE);
      const each = (2 * w - 0.06) / lights, rail = y0 + (y1 - y0) * 0.62;
      for (let i = 0; i < lights; i++) { const a = s - w + 0.03 + i * each + 0.03, e = a + each - 0.06; for (const [lo, hi] of small ? [[y0 + 0.07, rail - 0.03], [rail + 0.03, y1 - 0.07]] : [[y0 + 0.07, (y0 + y1) / 2 - 0.025], [(y0 + y1) / 2 + 0.025, y1 - 0.07]]) quad4([[a, lo, d + 0.012], [e, lo, d + 0.012], [e, hi, d + 0.012], [a, hi, d + 0.012]], pane, base); if (small) { quad4([[(a + e) / 2 - 0.012, rail, d + 0.02], [(a + e) / 2 + 0.012, rail, d + 0.02], [(a + e) / 2 + 0.012, y1 - 0.05, d + 0.02], [(a + e) / 2 - 0.012, y1 - 0.05, d + 0.02]], WHITE); quad4([[a, (rail + y1) / 2 - 0.012, d + 0.02], [e, (rail + y1) / 2 - 0.012, d + 0.02], [e, (rail + y1) / 2 + 0.012, d + 0.02], [a, (rail + y1) / 2 + 0.012, d + 0.02]], WHITE); } }
    };
    return {
      quad4, shape, sash,
      /** A balcony let into the wall under a wide arch. The room behind it is let for the evening. */
      loggia(s, w, lit) { shape(s, ogee(w + 0.16, 5.35, 6.75, 0.95), W + 0.05, TRIM); shape(s, ogee(w, 5.35, 6.75, 0.8), W + 0.07, c("#59616a")); sash(s, w * 0.8, 5.45, 7.05, 3, W + 0.09, lit ? { pane: c("#e0a860"), base: SHOWN } : {}); shape(s, [[0.13, 7.35], [0.17, 7.95], [0.24, 8.05]], W + 0.1, TRIM); for (const m of [-1, 1]) { slabOf(at, s + m * (w + 0.14) - 0.13, s + m * (w + 0.14) + 0.13, 5.1, 6.72, 0.22, WHITE); slabOf(at, s + m * (w + 0.14) - 0.18, s + m * (w + 0.14) + 0.18, 6.66, 6.86, 0.28, TRIM); } },
      narrow(s, w, y0, y1, lit) { shape(s, ogee(w + 0.2, y1 - 0.02, y1 + 0.03, 0.72), W + 0.05, TRIM); shape(s, ogee(w + 0.1, y1 - 0.02, y1 + 0.02, 0.52), W + 0.065, WHITE); sash(s, w, y0, y1, 1, W + 0.05, lit ? { small: false, pane: c("#e8c070"), base: SHOWN } : { small: false }); slabOf(at, s - w - 0.12, s + w + 0.12, y0 - 0.12, y0, 0.16, TRIM); },
      shell(s, w, y0, y1, lit) { sash(s, w, y0, y1, 2, W + 0.05, lit ? { pane: c("#e8c070"), base: SHOWN } : {}); shape(s, [[w + 0.14, y1], [w + 0.14, y1 + 0.18], [w * 0.92, y1 + 0.42], [w * 0.5, y1 + 0.6], [0, y1 + 0.66]], W + 0.05, TRIM); shape(s, [[w + 0.02, y1 + 0.05], [w, y1 + 0.18], [w * 0.8, y1 + 0.36], [w * 0.42, y1 + 0.5], [0, y1 + 0.55]], W + 0.065, WHITE); for (let i = 1; i < 6; i++) { const k = (i / 6) * Math.PI, p = (r) => [s + Math.cos(k) * r * w, y1 + 0.08 + Math.sin(k) * r * 0.42, W + 0.08]; quad4([p(0.2), [p(0.2)[0] + 0.02, p(0.2)[1], W + 0.08], [p(0.92)[0] + 0.02, p(0.92)[1], W + 0.08], p(0.92)], TRIM); } slabOf(at, s - w - 0.1, s + w + 0.1, y0 - 0.12, y0, 0.16, TRIM); },
      course(s0, s1, y, h = 0.14, out = 0.16) { slabOf(at, s0, s1, y, y + h, out, TRIM); },
    };
  };
  const slabOf = (at, s0, s1, h0, h1, d, colour, from = 0.03) => { const q = (a, e, g, h) => b.quad(at(...a), at(...e), at(...g), at(...h), colour); b.quad(at(s0, h0, d), at(s1, h0, d), at(s1, h1, d), at(s0, h1, d), colour, 0, n); q([s0, h1, d], [s1, h1, d], [s1, h1, from], [s0, h1, from]); q([s0, h0, from], [s1, h0, from], [s1, h0, d], [s0, h0, d]); q([s0, h0, from], [s0, h0, d], [s0, h1, d], [s0, h1, from]); q([s1, h0, d], [s1, h0, from], [s1, h1, from], [s1, h1, d]); };
  const k = build(at), box = (s0, s1, d0, d1, y0, y1, colour) => slabOf(at, s0, s1, y0, y1, d0, colour, d1);
  // The top floor goes up out of the block that the rest of it is.
  box(0, MAIN, 0.05, -9, LOW - 0.1, TOP, WHITE); b.quad(at(0, LOW, -9), at(0, TOP, -9), at(MAIN, TOP, -9), at(MAIN, LOW, -9), SHADE);
  for (const [s, i] of [[2.15, 0], [5.7, 1], [9.25, 2]]) { k.loggia(s, 1.35, i === 1); k.shell(s, 0.82, 8.85, 10.5, i === 2); }
  for (const [s, i] of [[12.35, 0], [14.6, 1]]) { k.narrow(s, 0.42, 5.55, 7.35, 0); k.narrow(s, 0.42, 8.8, 10.35, i === 1); }
  k.narrow(19.35, 0.4, 5.55, 7.35, 0);
  for (const y of [FLOORS[1] - 0.05, FLOORS[2] + 0.15]) k.course(0, MAIN, y); k.course(-0.06, MAIN + 0.06, TOP - 0.12, 0.2, 0.26); k.course(MAIN, l, FLOORS[1] - 0.05); k.course(MAIN, l, LOW - 0.12, 0.2, 0.22);
  for (const s of [0.14, 3.93, 7.48, 11.05, 13.5, 15.55]) { slab(s - 0.13, s + 0.13, FLOORS[1] - 0.05, TOP - 0.1, 0.16, WHITE); slab(s - 0.18, s + 0.18, TOP - 0.55, TOP - 0.1, 0.22, SHADE); if (s > 11) slab(s - 0.13, s + 0.13, FLOORS[0], FLOORS[1], 0.16, WHITE); if (s < 1 || s > 9) { slab(s - 0.16, s + 0.16, TOP, TOP + 0.55, 0.2, WHITE, -0.3); b.add(new THREE.ConeGeometry(0.2, 0.4, 4).rotateY(Math.PI / 4), TRIM, new THREE.Matrix4().makeTranslation(...at(s, TOP + 0.75, -0.05))); } }
  // The gable: shoulders in curves and steps, a panel with the year in it, and a broken pediment on top.
  {
    const s = 5.7, steps = [[2.95, TOP], [2.85, TOP + 0.35], [2.5, TOP + 0.55], [2.2, TOP + 0.62], [2.12, TOP + 1.2], [1.75, TOP + 1.42], [1.5, TOP + 1.5], [1.46, TOP + 2.35]], out = 0.1, edge = [...steps.map(([w, y]) => [s + w, y]), ...steps.toReversed().map(([w, y]) => [s - w, y])];
    k.shape(s, steps, out, WHITE); for (let i = 0; i + 1 < edge.length; i++) { const [[x0, y0], [x1, y1]] = [edge[i], edge[i + 1]]; b.quad(at(x0, y0, out + 0.08), at(x0, y0, -0.35), at(x1, y1, -0.35), at(x1, y1, out + 0.08), TRIM); const [dx, dy] = [x1 - x0, y1 - y0], len = Math.hypot(dx, dy) || 1, [ox, oy] = [(dy / len) * -0.1, (dx / len) * 0.1]; k.quad4([[x0, y0, out + 0.08], [x1, y1, out + 0.08], [x1 + ox, y1 - Math.abs(oy) - 0.02, out + 0.08], [x0 + ox, y0 - Math.abs(oy) - 0.02, out + 0.08]], TRIM); }
    b.quad(...steps.slice(-1).flatMap(([w]) => [at(s + w, TOP, -0.35), at(s - w, TOP, -0.35), at(s - w, TOP + 2.35, -0.35), at(s + w, TOP + 2.35, -0.35)]), SHADE);
    slabOf(at, s - 1.62, s + 1.62, TOP + 2.35, TOP + 2.5, 0.28, TRIM, -0.4); k.shape(s, [[1.2, TOP + 2.5], [1.16, TOP + 3.5]], out, WHITE); slabOf(at, s - 1.18, s + 1.18, TOP + 2.5, TOP + 3.5, 0.09, SHADE, -0.35); slabOf(at, s - 1.34, s + 1.34, TOP + 3.5, TOP + 3.66, 0.26, TRIM, -0.4);
    for (const m of [-1, 1]) { k.shape(s + m * 0.42, [[0.2, TOP + 2.7], [0.2, TOP + 3.3]], out + 0.02, TRIM); k.shape(s + m * 0.42, [[0.14, TOP + 2.76], [0.14, TOP + 3.24]], out + 0.03, WHITE); const horn = [[1.28, 0], [1.2, 0.3], [0.9, 0.55], [0.5, 0.66], [0.22, 0.72], [0.34, 0.5], [0.2, 0.36], [0.3, 0]].map(([u, v]) => [s + m * u, TOP + 3.66 + v]); for (let i = 1; i + 1 < horn.length; i++) k.quad4([[...horn[0], out + 0.1], [...horn[i], out + 0.1], [...horn[i + 1], out + 0.1], [...horn[i + 1], out + 0.1]], TRIM); b.add(new THREE.CylinderGeometry(0.09, 0.15, 0.5, 8), WHITE, new THREE.Matrix4().makeTranslation(...at(s + m * 1.42, TOP + 2.75, -0.05))); b.add(new THREE.SphereGeometry(0.13, 8, 6), TRIM, new THREE.Matrix4().makeTranslation(...at(s + m * 1.42, TOP + 3.08, -0.05))); }
    k.shape(s, [[0.86, TOP + 0.2], [0.86, TOP + 1.75], [0.7, TOP + 2.02], [0, TOP + 2.16]], out + 0.04, TRIM); k.shape(s, [[0.72, TOP + 0.3], [0.72, TOP + 1.7], [0.55, TOP + 1.9], [0, TOP + 1.98]], out + 0.055, WHITE);
    f.words([["1897", TRIM.getStyle()]], s, TOP + 0.95, 0.36, 1.2, out + 0.085, { serif: 1 });
  }
  // The roof behind it all, in tiles, and two stacks of brick.
  { const e = [[0.4, -0.6], [MAIN - 0.3, -0.6], [MAIN - 0.3, -8.6], [0.4, -8.6]], up = TOP + 2.5, r0 = [2.6, up, -4.6], r1 = [MAIN - 4, up, -4.6], p = e.map(([s, d]) => [s, TOP - 0.05, d]); const q = (...four) => b.quad(...four.map((v) => at(...v)), TILES); q(p[0], p[1], r1, r0); q(p[2], p[3], r0, r1); q(p[3], p[0], r0, r0); q(p[1], p[2], r1, r1); for (let h = 0.2; h < 1; h += 0.2) { const y = p[0][1] + (up - p[0][1]) * h + 0.02, d = -0.6 - 4 * h + 0.03; b.quad(at(0.4 + 2.2 * h, y, d), at(MAIN - 0.3 - 3.7 * h, y, d), at(MAIN - 0.3 - 3.7 * h, y + 0.05, d - 0.05), at(0.4 + 2.2 * h, y + 0.05, d - 0.05), TILES.clone().multiplyScalar(0.84)); } }
  for (const s of [1.1, 10.6]) { box(s - 0.42, s + 0.42, -2.6, -4.2, TOP, TOP + 3.5, BRICK); for (const y of [2.75, 3.3]) box(s - 0.52, s + 0.52, -2.5, -4.3, TOP + y, TOP + y + 0.18, BRICK.clone().multiplyScalar(0.86)); for (const d of [-2.95, -3.4, -3.85]) b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.5, 8), POT, new THREE.Matrix4().makeTranslation(...at(s, TOP + 3.75, d))); }
  // The turret, which has a window on every side that anybody can see.
  {
    const s = 16.95, d = -0.55, r = 1.42, put = (r0, r1, y0, y1, colour, sides = 8) => b.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1).rotateY(Math.PI / 8), colour, new THREE.Matrix4().makeTranslation(...at(s, (y0 + y1) / 2, d)));
    put(r, r, FLOORS[0], TOP + 0.9, WHITE); for (const y of [FLOORS[1] - 0.05, FLOORS[2] + 0.15, TOP]) put(r + 0.09, r + 0.09, y, y + 0.14, TRIM); put(r + 0.22, r + 0.22, TOP + 0.9, TOP + 1.08, TRIM);
    put(1.62, 0.62, TOP + 1.08, TOP + 3.75, TILES); for (let i = 1; i < 7; i++) { const u = i / 7, at1 = 1.62 - u; put(at1 + 0.015, at1 - 0.005, TOP + 1.08 + 2.67 * u, TOP + 1.12 + 2.67 * u, TILES.clone().multiplyScalar(0.82)); }
    put(0.82, 0.86, TOP + 3.75, TOP + 3.95, LEAD); put(0.46, 0.46, TOP + 3.95, TOP + 4.75, c("#e6d9a8")); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, [x, y, z1] = at(s, TOP + 4.35, d); b.box(x + Math.cos(a) * 0.49, y, z1 + Math.sin(a) * 0.49, 0.1, 0.82, 0.1, LEAD); }
    put(0.74, 0.74, TOP + 4.75, TOP + 4.88, LEAD); put(0.66, 0.4, TOP + 4.88, TOP + 5.25, LEAD); put(0.4, 0.07, TOP + 5.25, TOP + 5.5, LEAD); put(0.04, 0.03, TOP + 5.5, TOP + 6.9, LEAD, 5);
    const front = d + r * Math.cos(Math.PI / 8) + 0.02, own = build((u, y, o) => at(u, y, o - W + front)); own.narrow(s, 0.36, 5.55, 7.35, 0); own.narrow(s, 0.36, 8.8, 10.35, 0); own.shape(s, [[0.34, TOP + 0.28], [0.42, TOP + 0.5], [0.3, TOP + 0.76]], W + 0.03, TRIM);
  }
  // Round the bend over the way into the yard it is a floor lower, with a small gable of its own that still has the old name on it.
  {
    const y1 = wall[3] - 3.7, g = face(b, [wall[2], wall[3], wall[2] - 0.3, y1], () => z), o = build(g.at), s = 1.7;
    o.loggia(s, 0.95, 0); o.narrow(3.25, 0.24, 5.6, 7.2, 0); o.course(0, g.l, FLOORS[1] - 0.05); o.course(0, g.l, LOW - 0.12, 0.2, 0.22);
    o.shape(s, [[1.5, LOW + 0.05], [1.44, LOW + 0.35], [1.1, LOW + 0.55], [0.98, LOW + 1.05], [0.9, LOW + 1.1]], 0.1, WHITE); slabOf(g.at, s - 1, s + 1, LOW + 1.08, LOW + 1.2, 0.24, TRIM, -0.3); o.shape(s, [[0.95, LOW + 1.2], [0.84, LOW + 1.52], [0.5, LOW + 1.76], [0, LOW + 1.84]], 0.14, TRIM); o.shape(s, [[0.4, LOW + 0.3], [0.4, LOW + 0.9]], 0.12, TRIM); o.shape(s, [[0.32, LOW + 0.37], [0.32, LOW + 0.83]], 0.13, WHITE);
    slabOf(g.at, s - 0.9, s + 0.9, LOW + 0.05, LOW + 1.08, 0.08, SHADE, -0.3);
    g.words([["THE BLACK HORSE", "#33383d"]], s, 9.12, 0.2, 2.6, 0.09, { serif: 1 }); g.words([["& BARROW", "#33383d"]], s, 8.78, 0.2, 1.7, 0.09, { serif: 1 });
  }
}
