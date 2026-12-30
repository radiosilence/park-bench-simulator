// The hospital along the west side of the road: the long front of yellow brick with its white gateway, the entrance under
// a wide gable of black timber, and the wing of red and yellow brick after the hospital road. It stays without a name.
// Where each stands is in pipeline/north.mjs; along a wall, places are metres from its left end, seen from outside.
import * as THREE from "three";
import { face } from "./shopfronts.js";
import { BLACK, c, chance, DIM, hedge, lit, mass, mix, PALEST, PANE, SHADED, SPECKLE, STEEL, WHITE } from "./kit.js";

const STOCK = c("#ae9a6e"), DULL = c("#8c7c5e"), RED = c("#8c6151"), DEEP = c("#775044"), ARCH = c("#a58d5f"), STONE = c("#cfc9b8"), COPING = c("#8f8a7c"), SLATE = c("#5d6063"), INK = c("#2a2d30"), TIMBER = c("#33343a"), GILT = c("#c9a55c"), LEAF = c("#505f3c"), BLUE = c("#6ba6d6"), SIGN = c("#c4322f");

/** A sash window of so many panes across, the lower half set back, with a curtain drawn in some of them. */
function sash(f, s, h0, h1, wide, { d = 0, across = 2, sill = WHITE, arch = ARCH } = {}) {
  const s0 = s - wide / 2, s1 = s + wide / 2, m = (h0 + h1) / 2, t = 0.07, own = s * 3.1 + h0;
  const glass = chance(own, 3) < 0.35 ? PANE.clone().lerp(PALEST, 0.55) : chance(own, 4) < 0.5 ? DIM : c("#7e9097");
  f.quad(s0, s1, h0, h1, d + 0.03, WHITE);
  for (const [a, e, out] of [[h0 + t, m - t / 2, 0.05], [m + t / 2, h1 - t, 0.05]]) for (let i = 0; i < across; i++) f.quad(mix(s0 + t, s1 - t, i / across) + (i ? 0.02 : 0), mix(s0 + t, s1 - t, (i + 1) / across) - (i < across - 1 ? 0.02 : 0), a, e, d + out, out && a > m ? glass : glass.clone().multiplyScalar(0.92), lit(s, h0));
  if (sill) f.slab(s0 - 0.14, s1 + 0.14, h0 - 0.13, h0, d + 0.14, sill, d);
  if (arch) f.quad(s0 - 0.12, s1 + 0.12, h1, h1 + 0.28, d + 0.02, arch, SPECKLE);
}

const pipe = (f, s, top, d = 0.12, from = 0) => { f.slab(s - 0.06, s + 0.06, from, top, d, INK, 0); f.slab(s - 0.16, s + 0.16, top - 0.1, top + 0.25, d + 0.08, INK, 0); };

/** Black railings on a low wall with a white coping, from `s0` to `s1` along a face and `d` out from it, and the hedge behind them. */
function railing(b, f, s0, s1, d, { wall = 0.62, top = 2.1, brick = DULL, coping = WHITE, tips = GILT, bush = 1.7, step = 0.26 } = {}) {
  f.slab(s0, s1, -0.4, wall, d, brick, d - 0.3, SPECKLE); f.slab(s0, s1, wall, wall + 0.17, d + 0.05, coping, d - 0.35);
  for (let s = s0 + step / 2; s < s1; s += step / 2) f.quad(s - 0.013, s + 0.013, wall + 0.17, top, d - 0.15, INK);
  for (const h of [wall + 0.3, top - 0.12]) f.slab(s0, s1, h - 0.03, h + 0.03, d - 0.12, INK, d - 0.18);
  for (let s = s0 + step / 2; s < s1; s += step) { const w = tips === INK ? 0.035 : 0.055; b.quad(f.at(s, top - 0.02, d - 0.14), f.at(s + w, top + 0.1, d - 0.14), f.at(s, top + 0.26, d - 0.14), f.at(s - w, top + 0.1, d - 0.14), tips); }
  if (bush) hedge(b, f, s0, s1, d - 0.45, d - 1.6, 0, bush, LEAF);
}

/** A square pier of brick with a cap of stone. */
function pier(b, x, y, z, h, brick, { wide = 0.75, cap = COPING, base = 0 } = {}) {
  b.box(x, z + h / 2 - 0.2, -y, wide, h + 0.4, wide, brick, SPECKLE); b.box(x, z + h + 0.09, -y, wide + 0.24, 0.18, wide + 0.24, cap); b.box(x, z + h + 0.24, -y, wide + 0.06, 0.14, wide + 0.06, cap);
  if (base) b.box(x, z + base / 2, -y, wide + 0.14, base, wide + 0.14, WHITE);
}

const stack = (b, [x, y, z], wide, deep, h0, h1, brick, pots, turn = 0) => {
  const f = face(b, [x - (Math.sin(turn) * wide) / 2, y - (Math.cos(turn) * wide) / 2, x + (Math.sin(turn) * wide) / 2, y + (Math.cos(turn) * wide) / 2], () => z);
  f.slab(0, f.l, h0, h1, deep / 2, brick, -deep / 2, SPECKLE); f.quad(f.l, 0, h0, h1, -deep / 2, brick, SPECKLE); f.slab(-0.1, f.l + 0.1, h1 - 0.35, h1 - 0.15, deep / 2 + 0.1, brick, -deep / 2 - 0.1);
  for (let i = 0; i < pots; i++) { const p = f.at(((i + 0.5) / pots) * f.l, h1, 0); b.tube([[...p, 0.14], [p[0], p[1] + 0.45, p[2], 0.11]], c("#a4523a"), { sides: 7 }); }
};

/** The long front. `gate` is where the middle of the gateway is along it. */
function front(b, { p, line, h, gate, stacks, rail, pier: post }, ground) {
  const z = ground(line[2] + 2, line[3]), f = face(b, line, () => z), l = f.l, half = 9.3, hole = 2.1;
  mass(b, p, z, h, STOCK, { code: SPECKLE, top: c("#6c6a63"), skip: ([ax, ay, bx, by]) => Math.abs(ax - line[0]) < 6 && Math.abs(bx - line[0]) < 9 && by - ay > 20 });
  f.quad(0, gate - hole, -1, h, 0, STOCK, SPECKLE); f.quad(gate + hole, l, -1, h, 0, STOCK, SPECKLE); f.quad(gate - hole, gate + hole, 4, h, 0, STOCK, SPECKLE);
  f.slab(-0.08, l + 0.08, h - 0.05, h + 0.14, 0.14, COPING, -0.4);
  const at = []; for (let s = 1.9; s < gate - half - 0.8; s += 3) at.push([s, 1]); for (let s = gate - half + 0.9; s < gate + half; s += 2.4) at.push([s, 0]); for (let s = gate + half + 1.9; s < l - 1; s += 3.05) at.push([s, 1]);
  at.forEach(([s, low], i) => {
    if (low) sash(f, s, 0.95, 3.45, 1.35, { across: i % 3 ? 2 : 1 });
    sash(f, s, 5.25, 6.95, 1.2); sash(f, s, 8.65, 10.05, 1.2);
  });
  for (const s of [3.3, 9.5, 15.6, gate - 5.8, gate - 1, gate + 3.9, gate + 12.5, l - 6.4]) pipe(f, s, h - 0.75, 0.12, Math.abs(s - gate) < half ? 6 : 0);
  for (const [s, wide, pots] of stacks) { const [x, up, y] = f.at(s, 0, -3.2); stack(b, [x, -y, up], wide, 0.7, h - 0.4, h + 1.5, c("#7d6a50"), pots, Math.atan2(line[2] - line[0], line[3] - line[1])); }

  gateway(b, f, gate, hole);
  for (const [s0, s1, bush = 1.7] of rail) railing(b, f, s0, s1, 3.4, { bush });
  // A gate nobody uses, between two posts, where there is no wall.
  { const [s0, s1] = [rail[0][1], rail[1][0]], d = 3.25; for (const s of [s0 + 0.04, s1 - 0.04]) { f.slab(s - 0.05, s + 0.05, -0.2, 2.25, d + 0.05, INK, d - 0.05); b.add(new THREE.SphereGeometry(0.075, 8, 6), GILT, new THREE.Matrix4().makeTranslation(...f.at(s, 2.32, d))); } for (const h of [0.12, 0.62, 1.95]) f.slab(s0, s1, h - 0.03, h + 0.03, d + 0.03, INK, d - 0.03); for (let s = s0 + 0.18; s < s1 - 0.1; s += 0.15) { f.quad(s - 0.013, s + 0.013, 0.1, 1.98, d, INK); b.quad(f.at(s, 1.96, d), f.at(s + 0.045, 2.08, d), f.at(s, 2.24, d), f.at(s - 0.045, 2.08, d), GILT); } }
  { const [x, y] = post, g = ground(x + 1, y); pier(b, x, y, g, 2.05, DULL, { wide: 1.15 }); const k = face(b, [x - 0.55, y - 0.6, x + 0.6, y - 0.6], () => g), e = face(b, [x + 0.6, y - 0.55, x + 0.6, y + 0.55], () => g); for (const [side, r] of [[k, 0], [e, 0.1]]) { side.slab(0.08, 1.07, 0.95 - r, 1.95 - r, 0.05, WHITE, 0); side.quad(0.08, 1.07, 0.95 - r, 1.36 - r, 0.06, SIGN); side.words([["GOODS", "#3a3f44"]], 0.575, 1.68 - r, 0.13, 0.8, 0.07); side.words([["ENTRANCE", "#3a3f44"]], 0.575, 1.47 - r, 0.13, 0.86, 0.07); side.words([["NO PEDESTRIAN", WHITE]], 0.575, 1.2 - r, 0.09, 0.86, 0.075); side.words([["ACCESS", WHITE]], 0.575, 1.04 - r, 0.09, 0.8, 0.075); } }
}

/** The way in: a square arch for carts under a pediment, a door on either side of it, and a wing with one tall window at each end. */
function gateway(b, f, m, hole) {
  const out = 3, brick = STOCK.clone().multiplyScalar(0.95), g = (u0, u1, h0, h1, d, colour, base) => f.quad(m + u0, m + u1, h0, h1, d, colour, base), slab = (u0, u1, h0, h1, d, colour, from, base) => f.slab(m + Math.min(u0, u1), m + Math.max(u0, u1), h0, h1, d, colour, from, base), at = (u, h, d) => f.at(m + u, h, d);
  // The passage goes right through, cream boards down both sides, and there is a yard at the far end.
  const deep = -11, cream = c("#d8d0b8"), rib = cream.clone().multiplyScalar(0.86);
  for (const k of [-1, 1]) {
    for (let d = deep, i = 0; d < out - 0.8; d += 0.28, i++) b.quad(at(k * hole, -0.3, d), at(k * hole, -0.3, d + 0.28), at(k * hole, 3.9, d + 0.28), at(k * hole, 3.9, d), i % 2 ? cream : rib);
    for (let d = deep + 0.6; d < 1; d += 1.5) b.quad(at(k * (hole - 0.03), 1.25, d), at(k * (hole - 0.03), 1.25, d + 1.4), at(k * (hole - 0.03), 2.25, d + 1.4), at(k * (hole - 0.03), 2.25, d), c("#7f8d90"), lit(d, k));
  }
  b.quad(at(-hole, 3.9, deep), at(hole, 3.9, deep), at(hole, 3.9, out), at(-hole, 3.9, out), c("#85837b"));
  for (const d of [-7, -3.4, 0]) f.slab(m - hole, m + hole, 3.6, 3.9, d + 0.2, c("#a5a298"), d - 0.2);
  g(-hole, hole, -0.3, 3.9, deep, c("#cbd3d6")); g(-hole, hole, -0.3, 3.1, deep + 0.05, c("#a8926a"), SPECKLE); g(-1.2, -0.3, 1.2, 2.6, deep + 0.08, DIM); g(0.5, 1.4, 1.2, 2.6, deep + 0.08, DIM);

  for (const k of [-1, 1]) {
    const q = (u0, u1, ...rest) => slab(k * u0, k * u1, ...rest), flat = (u0, u1, ...rest) => g(Math.min(k * u0, k * u1), Math.max(k * u0, k * u1), ...rest);
    // The pier by the arch, the door beyond it with a panel over, two pilasters, and the wing.
    q(hole, 2.95, -0.3, 4.1, out, brick, out - 0.7, SPECKLE); q(hole - 0.05, 3.05, -0.3, 0.75, out + 0.12, WHITE, out - 0.6);
    q(2.95, 5.45, -0.3, 4.1, out - 0.05, PALEST, out - 0.5);
    flat(3.2, 5.2, -0.2, 2.75, out - 0.02, c("#a9a698")); flat(3.4, 4.9, -0.2, 2.6, out + 0.005, c("#77766e")); flat(3.45, 4, 0, 2.3, out + 0.01, c("#c9cdca")); q(3.15, 5.25, 2.75, 2.9, out + 0.1, WHITE, out - 0.1); flat(3.25, 5.15, 2.95, 3.85, out + 0.01, SHADED); flat(3.3, 5.1, 3, 3.8, out + 0.02, PALEST);
    b.tri(at(k * 4.2 - 0.42, 3.08, out + 0.05), at(k * 4.2 + 0.42, 3.08, out + 0.05), at(k * 4.2, 3.75, out + 0.05), SIGN); b.tri(at(k * 4.2 - 0.29, 3.15, out + 0.06), at(k * 4.2 + 0.29, 3.15, out + 0.06), at(k * 4.2, 3.61, out + 0.06), PALEST); f.words([["12'0", "#2a2d30"]], m + k * 4.2, 3.2, 0.14, 0.4, out + 0.075);
    for (const u of [5.75, 6.45]) { q(u - 0.27, u + 0.27, -0.3, 4.1, out + 0.16, WHITE, out - 0.2); q(u - 0.34, u + 0.34, 3.75, 3.92, out + 0.24, PALEST, out); q(u - 0.32, u + 0.32, 0.72, 0.86, out + 0.24, PALEST, out); q(u - 0.32, u + 0.32, -0.3, 0.72, out + 0.22, SHADED, out); }
    q(6.75, 9.3, -0.3, 4.1, out - 0.05, brick, 0, SPECKLE); q(6.75, 9.35, -0.3, 0.55, out + 0.05, WHITE, out - 0.1);
    q(7.05, 9.05, 0.95, 3.7, out + 0.04, WHITE, out - 0.1); for (const u of [7.6, 8.5]) for (const [h0, h1] of [[1.1, 2.3], [2.38, 3.55]]) flat(u - 0.38, u + 0.38, h0, h1, out + 0.06, c("#7e9097"), lit(u * k, h0)); q(8, 8.1, 0.95, 3.7, out + 0.12, WHITE, out);
  }
  // What it all holds up: a white band with mouldings, then a parapet of brick, and the pediment over the arch.
  slab(-9.4, 9.4, 4.02, 4.7, out + 0.06, PALEST, 0); slab(-9.5, 9.5, 4.7, 4.86, out + 0.24, WHITE, 0); slab(-9.65, 9.65, 4.86, 5.02, out + 0.42, PALEST, 0); slab(-9.4, 9.4, 4.32, 4.37, out + 0.1, SHADED, out);
  slab(-9.3, 9.3, 5.02, 5.95, out - 0.05, brick, 0, SPECKLE); slab(-9.42, 9.42, 5.95, 6.13, out + 0.1, WHITE, -0.1);
  for (const k of [-1, 1]) { slab(k * 5.4, k * 6.8, 4.02, 4.86, out + 0.2, PALEST, 0); slab(k * 5.35, k * 6.85, 4.86, 5.05, out + 0.52, WHITE, 0); }
  slab(-3.1, 3.1, 4.02, 4.75, out + 0.2, PALEST, 0); slab(-3.3, 3.3, 4.75, 4.98, out + 0.5, WHITE, 0);
  b.tri(at(-3, 4.98, out + 0.3), at(3, 4.98, out + 0.3), at(0, 6.35, out + 0.3), c("#9aa19c"));
  for (const k of [-1, 1]) { b.quad(at(k * 2.5, 5.02, out + 0.32), at(k * 0.5, 5.04, out + 0.32), at(k * 0.45, 5.72, out + 0.32), at(k * 1.2, 5.5, out + 0.32), c("#4f9168")); b.quad(at(k * 1.7, 5.08, out + 0.33), at(k * 0.75, 5.08, out + 0.33), at(k * 0.6, 5.5, out + 0.33), at(k * 1.1, 5.35, out + 0.33), c("#b9c0bd")); b.quad(at(k * 3.45, 4.98, out + 0.52), at(0, 6.4, out + 0.52), at(0, 6.64, out + 0.52), at(k * 3.45, 5.18, out + 0.52), PALEST); b.quad(at(k * 3.45, 5.18, out + 0.52), at(0, 6.64, out + 0.52), at(0, 6.64, 0.4), at(k * 3.45, 5.18, 0.4), WHITE); }
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, e = ((k + 1) / 14) * 6.283; b.tri(at(0, 5.5, out + 0.34), at(Math.cos(a) * 0.36, 5.5 + Math.sin(a) * 0.4, out + 0.34), at(Math.cos(e) * 0.36, 5.5 + Math.sin(e) * 0.4, out + 0.34), SIGN); }
  b.quad(at(-9.3, 5.9, 0), at(9.3, 5.9, 0), at(9.3, 5.9, out), at(-9.3, 5.9, out), c("#7b7a72"));
  slab(2.35, 2.75, 2.15, 2.6, out + 0.05, PALEST, out); f.words([["3", "#24272a"]], m + 2.55, 2.23, 0.28, 0.3, out + 0.07); slab(2.2, 2.8, 2.75, 3.3, out + 0.05, c("#e0b93c"), out); slab(2.98, 5.1, 2.4, 2.72, out + 0.16, c("#5e6468"), out); f.words([["ADMIN ZONE", WHITE]], m + 4.05, 2.48, 0.17, 1.8, out + 0.18);
  slab(-2.85, -2.2, 2.05, 2.7, out + 0.05, PALEST, out); b.tri(at(-2.8, 2.12, out + 0.06), at(-2.25, 2.12, out + 0.06), at(-2.525, 2.62, out + 0.06), SIGN); b.tri(at(-2.7, 2.17, out + 0.07), at(-2.35, 2.17, out + 0.07), at(-2.525, 2.5, out + 0.07), PALEST);
}

/** The entrance under the timber gable, and three gables like it, smaller, along the hospital road. */
function timber(b, { road, deep, side, back, hoops, map }, ground) {
  const z = ground(road[0] + 2, road[1] + 5), f = face(b, road, () => z), l = f.l, m = l / 2, eave = 3.35, top = 7.2, brick = STOCK, wall = -1.7, tiles = c("#5a5a57");
  const beam = (g, s0, h0, s1, h1, w, d, t = 0.16) => { const dx = s1 - s0, dh = h1 - h0, n = Math.hypot(dx, dh), [u, v] = [(-dh / n) * (w / 2), (dx / n) * (w / 2)], q = (d0) => [g.at(s0 - u, h0 - v, d0), g.at(s1 - u, h1 - v, d0), g.at(s1 + u, h1 + v, d0), g.at(s0 + u, h0 + v, d0)], [a, e] = [q(d), q(d - t)]; b.quad(...a, TIMBER); b.quad(a[0], a[1], e[1], e[0], TIMBER); b.quad(a[3], a[2], e[2], e[3], TIMBER); };
  /** A roof of two slopes with its end to the front of a face, the truss in that end, and how far back it goes. */
  const gable = (g, s0, s1, h, peak, back, d = 0.35, open = wall) => {
    const mid = (s0 + s1) / 2, wide = s1 - s0, rise = peak - h, on = (u) => h + rise * (1 - Math.abs(u - mid) / (wide / 2));
    for (const [e, k] of [[s0, -1], [s1, 1]]) { b.quad(g.at(e + k * 0.4, h - (0.4 * rise) / (wide / 2), d), g.at(mid, peak, d), g.at(mid, peak, back), g.at(e + k * 0.4, h - (0.4 * rise) / (wide / 2), back), tiles); b.quad(g.at(e + k * 0.36, h - 0.1 - (0.4 * rise) / (wide / 2), d - 0.02), g.at(mid, peak - 0.1, d - 0.02), g.at(mid, peak - 0.1, open), g.at(e + k * 0.36, h - 0.1 - (0.4 * rise) / (wide / 2), open), c("#45444a")); beam(g, e + k * 0.42, h - 0.12 - (0.4 * rise) / (wide / 2), mid, peak - 0.1, 0.34, d); }
    beam(g, s0 - 0.3, h - 0.02, s1 + 0.3, h - 0.02, 0.3, d - 0.05, 0.3); beam(g, mid, h, mid, peak - 0.2, 0.2, d - 0.06);
    for (const k of [-1, 1]) { const u = mid + k * wide * 0.235; beam(g, u, h, u, on(u) - 0.2, 0.2, d - 0.06); beam(g, mid + k * 0.15, h + 0.12, u, on(u) - 0.45, 0.16, d - 0.1); }
    b.tri(g.at(s0, h, open), g.at(s1, h, open), g.at(mid, peak - 0.12, open), brick, SPECKLE);
  };
  const plinth = (g, s0, s1, d) => { g.quad(s0, s1, -0.3, eave, d, brick, SPECKLE); g.quad(s0, s1, -0.3, 1.02, d + 0.03, RED, SPECKLE); g.quad(s0, s1, 1.02, 1.16, d + 0.035, c("#3f4247")); };
  const panes = (g, s0, s1, h0, h1, d, n, rows = 3) => { g.quad(s0 - 0.12, s1 + 0.12, h1 + 0.08, h1 + 0.32, d + 0.02, RED, SPECKLE); g.quad(s0, s1, h0, h1, d + 0.03, WHITE); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) g.quad(mix(s0, s1, i / n) + 0.06, mix(s0, s1, (i + 1) / n) - 0.05, mix(h0, h1, j / rows) + 0.05, mix(h0, h1, (j + 1) / rows) - 0.05, d + 0.05, (i + j) % 3 ? DIM : c("#7e9097"), lit(s0 + i, j)); };
  // The front to the road.
  plinth(f, 0.4, l - 0.4, wall); gable(f, 0, l, eave, top, -deep);
  for (const s of [0.5, 5.7, 11.1, l - 0.9]) { f.slab(s - 0.42, s + 0.42, -0.3, 2.95, 0.42, RED, -0.42, SPECKLE); f.quad(s + 0.42, s - 0.42, -0.3, 2.95, -0.42, RED, SPECKLE); f.slab(s - 0.52, s + 0.52, 2.95, 3.15, 0.52, COPING, -0.52); }
  panes(f, 2.7, 4.6, 0.02, 2.55, wall, 2, 1); f.slab(2.5, 4.8, 2.66, 2.9, wall + 0.1, c("#3c3f44"), wall); f.words([["ENTRANCE", WHITE]], 3.65, 2.71, 0.14, 1.8, wall + 0.12); panes(f, 7.4, 9.1, 0.35, 2.65, wall, 2); panes(f, 12, 15.6, 0.35, 2.75, wall, 4);
  for (const [s, on] of [[2.1, SIGN], [6.7, SIGN], [16.1, SIGN]]) { f.slab(s - 0.22, s + 0.22, 1.25, 1.85, wall + 0.05, WHITE, wall); f.quad(s - 0.14, s + 0.14, 1.5, 1.78, wall + 0.06, on); f.quad(s - 0.09, s + 0.09, 1.55, 1.73, wall + 0.065, WHITE); }
  f.slab(l - 1.15, l - 0.7, 2.05, 2.5, 0.47, PALEST, 0.42); f.words([["4", "#24272a"]], l - 0.92, 2.13, 0.28, 0.3, 0.49); f.slab(l - 1.22, l - 0.62, 1.2, 1.9, 0.46, c("#9a86b8"), 0.42);
  // The ramp, with its white rails.
  f.slab(2.5, 6.4, -0.2, 0.16, wall + 1.35, COPING, wall); b.quad(f.at(6.4, 0.16, wall + 1.35), f.at(10.6, 0.01, wall + 1.35), f.at(10.6, 0.01, wall), f.at(6.4, 0.16, wall), COPING);
  { const rail = (s0, h0, s1, h1, d) => { b.tube([[...f.at(s0, h0, d), 0.025], [...f.at(s1, h1, d), 0.025]], PALEST, { sides: 5 }); for (const s of [s0, (s0 + s1) / 2, s1]) b.tube([[...f.at(s, 0, d), 0.025], [...f.at(s, mix(h0, h1, (s - s0) / (s1 - s0)), d), 0.025]], PALEST, { sides: 5 }); }; for (const h of [0.6, 1.05]) { rail(2, h, 3.5, h + 0.1, wall + 1.45); rail(5.4, h + 0.1, 10.7, h - 0.02, wall + 1.45); } }
  // Along the hospital road.
  { const g = face(b, side, () => z), n = 3, w = g.l / n; plinth(g, 1.6, g.l, wall); for (let i = 0; i < n; i++) { const s0 = i * w + 0.5, s1 = (i + 1) * w - 0.5; gable(g, s0, s1, eave - 0.1, 5.6 - i * 0.3, -8, 0.2); for (const s of [s0 + 0.6, s1 - 0.5]) if (i || s > 3) g.slab(s - 0.4, s + 0.4, -0.3, 3, 0.1, RED, -0.7, SPECKLE); panes(g, s0 + 1.9, s0 + 4, 0.05, 2.5, wall, 3, 2); panes(g, s0 + 4.8, s1 - 1.1, 0.35, 2.5, wall, 2); } }
  { const g = face(b, back, () => z); g.quad(0, g.l, -0.3, eave, 0, brick, SPECKLE); }
  // Hoops for bicycles, a map on two posts.
  for (const [x, y, turn] of hoops) { const g = ground(x, y), a = (turn * Math.PI) / 180, on = (u, h) => [x + Math.sin(a) * u, g + h, -(y + Math.cos(a) * u)]; b.tube([[-0.42, -0.1], [-0.42, 0.72], [-0.3, 0.86], [0.3, 0.86], [0.42, 0.72], [0.42, -0.1]].map(([u, h]) => [...on(u, h), 0.036]), INK, { sides: 6 }); for (const u of [-0.42, 0.42]) b.tube([[...on(u, 0.5), 0.041], [...on(u, 0.62), 0.041]], PALEST, { sides: 6 }); b.tube([[...on(-0.42, 0.3), 0.025], [...on(0.42, 0.3), 0.025]], INK, { sides: 5 }); }
  { const g = face(b, map, ground), w = g.l; for (const s of [0.1, w - 0.1]) b.tube([[...g.at(s, -0.1, 0), 0.04], [...g.at(s, 2.35, 0), 0.04]], DIM, { sides: 6 }); g.slab(0, w, 1.15, 2.35, 0.09, PALEST, 0.03); g.quad(0.08, w - 0.08, 1.45, 2.28, 0.1, c("#e4eadf")); g.quad(0, w, 1.15, 1.4, 0.1, WHITE); for (const h of [1.3, 1.2]) g.quad(0.16, w - 0.16, h, h + 0.045, 0.11, DIM); [["#8fb573", 0.5, 1.8], ["#e2c04c", 0.85, 1.95], ["#c96a5a", 1.05, 1.75], ["#9a86b8", 0.72, 1.62], ["#7fb0cf", 1.25, 2.02]].forEach(([hex, u, h], i) => g.quad(u - 0.13 - (i % 2) * 0.05, u + 0.12, h - 0.07, h + 0.08, 0.11, c(hex))); g.quad(w, 0, 1.15, 2.35, 0.02, STEEL); }
}

/** The wing beyond: three storeys of yellow brick laced with red, a gable with a chimney on it at either end, and part of it behind scaffolding. */
function wing(b, { line, wide, eave, ridge, annex, sheds, upper, lodge, link, west, clad, pale, fence, scaffold }, ground) {
  const z = ground(line[0] + 4, line[1] + 12), f = face(b, line, () => z), l = f.l, at = (s, d) => { const [x, , y] = f.at(s, 0, d); return [x, -y]; }, corners = [at(0, 0), at(l, 0), at(l, -wide), at(0, -wide)];
  const bands = (g, s0, s1, d) => { for (const [h, t, out] of [[3.95, 0.5, 0.05], [4.4, 0.14, 0.16], [7.35, 0.42, 0.05], [7.7, 0.14, 0.16], [eave - 0.6, 0.45, 0.05], [eave - 0.2, 0.22, 0.2]]) g.slab(s0 - out, s1 + out, h - t / 2, h + t / 2, d + out, h > eave - 0.4 ? DEEP : RED, d); };
  const lace = (g, s, w, d, floors = [[0.95, 3.2], [5, 6.9], [8.2, 9.9]]) => { g.quad(s - w / 2 - 0.34, s + w / 2 + 0.34, -0.3, eave - 0.5, d + 0.02, RED, SPECKLE); for (const [h0, h1] of floors) sash(g, s, h0, h1, w, { d: d + 0.02, across: 1, sill: DEEP, arch: null }); };
  // The front, with a length of it standing forward under a pediment.
  const bay = [13, 26.5], step = 1.4;
  f.quad(0, l, -0.6, eave, 0, STOCK, SPECKLE); f.slab(bay[0], bay[1], -0.6, eave, step, STOCK, 0, SPECKLE);
  for (const [s0, s1, d, list] of [[0, bay[0], 0, [2.2, 5.2, 6.5, 8.8, 11.3]], [bay[0], bay[1], step, [14.6, 16, 18.6, 21, 23.4, 24.8]], [bay[1], l, 0, [28.4, 31, 32.4, 34.8, 37.4]]]) { for (const s of [s0 + 0.35, s1 - 0.35]) f.quad(s - 0.35, s + 0.35, -0.6, eave, d + 0.015, RED, SPECKLE); for (const s of list) lace(f, s, 0.98, d); bands(f, s0, s1, d); }
  for (const [s, d] of [[3.7, 0], [10.1, 0], [bay[0] + 3, step], [bay[1] + 3.2, 0]]) pipe(f, s, eave - 0.4, d + 0.12);
  // Roof and gables.
  { const e = (s, h, d) => f.at(s, h, d), mid = -wide / 2; b.quad(e(0.3, eave, 0.25), e(l - 0.3, eave, 0.25), e(l - 0.3, ridge, mid), e(0.3, ridge, mid), SLATE); b.quad(e(l - 0.3, eave, -wide - 0.25), e(0.3, eave, -wide - 0.25), e(0.3, ridge, mid), e(l - 0.3, ridge, mid), SLATE.clone().multiplyScalar(0.9)); }
  const back = face(b, [...corners[2], ...corners[3]], () => z); back.quad(0, back.l, -0.6, eave, 0, DULL, SPECKLE); for (let s = 3; s < back.l - 2; s += 3.4) for (const [h0, h1] of [[5, 6.9], [8.2, 9.9]]) sash(back, s, h0, h1, 1, { across: 1 });
  for (const [p, q, south] of [[corners[3], corners[0], 1], [corners[1], corners[2], 0]]) {
    const g = face(b, [...p, ...q], () => z), m = g.l / 2, k = 0.5;
    g.quad(0, g.l, -0.6, eave, 0, STOCK, SPECKLE); g.quad(0, 0.8, -0.6, eave, 0.015, RED, SPECKLE); g.quad(g.l - 0.8, g.l, -0.6, eave, 0.015, RED, SPECKLE);
    // The gable stands up past the slates, with a shoulder at each side, and its chimney grows out of the point.
    b.tri(g.at(-0.1, eave, 0.02), g.at(g.l + 0.1, eave, 0.02), g.at(m, ridge + k, 0.02), STOCK, SPECKLE);
    for (const e of [-1, 1]) { const s = m + e * (g.l / 2); g.slab(s - 0.5, s + 0.5, eave - 0.5, eave + 0.75, 0.22, RED, -0.5, SPECKLE); b.quad(g.at(s, eave + 0.55, 0.12), g.at(m, ridge + k + 0.25, 0.12), g.at(m, ridge + k - 0.2, 0.12), g.at(s, eave + 0.1, 0.12), DEEP); b.quad(g.at(s, eave + 0.55, 0.12), g.at(m, ridge + k + 0.25, 0.12), g.at(m, ridge + k + 0.25, -0.5), g.at(s, eave + 0.55, -0.5), COPING); }
    g.slab(m - 1.35, m + 1.35, ridge - 0.7, ridge + 1.1, 0.16, RED, -0.8, SPECKLE); g.slab(m - 0.95, m + 0.95, ridge + 1, ridge + 2.9, 0.12, RED, -0.75, SPECKLE); g.quad(m + 0.95, m - 0.95, ridge, ridge + 2.9, -0.75, RED, SPECKLE); g.slab(m - 1.1, m + 1.1, ridge + 2.75, ridge + 3.05, 0.25, DEEP, -0.9);
    // A half-moon window under the point.
    for (const [r, colour, d] of [[1.12, RED, 0.04], [0.82, WHITE, 0.06], [0.72, DIM, 0.075]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI, e = ((i + 1) / 12) * Math.PI, y = eave + 0.55; b.tri(g.at(m, y, d), g.at(m + Math.cos(a) * r, y + Math.sin(a) * r, d), g.at(m + Math.cos(e) * r, y + Math.sin(e) * r, d), colour); }
    g.slab(m - 0.04, m + 0.04, eave + 0.55, eave + 1.3, 0.09, WHITE, 0.07);
    for (const [s, w, h0, h1] of [[m - 3.2, 0.75, 8.2, 9.7], [m - 1.4, 0.7, 8.75, 9.6], [m + 0.9, 1.25, 8, 10.1], [m + 3.9, 0.8, 8.2, 9.9]]) { g.quad(s - w / 2 - 0.25, s + w / 2 + 0.25, h0 - 0.4, h1 + 0.35, 0.02, RED, SPECKLE); sash(g, s, h0, h1, w, { d: 0.02, across: 1, sill: DEEP, arch: null }); }
    if (!south) for (const s of [2.2, m, g.l - 2.4]) for (const [h0, h1] of [[4.95, 6.9], [1, 3.1]]) { g.quad(s - 0.85, s + 0.85, h0 - 0.4, h1 + 0.35, 0.02, RED, SPECKLE); sash(g, s, h0, h1, 1.05, { d: 0.02, across: 1, sill: DEEP, arch: null }); }
    else lace(g, g.l - 1.7, 0.95, 0, [[1, 3], [5, 6.9]]);
    bands(g, 0, g.l, 0);
  }
  const turn = Math.atan2(line[2] - line[0], line[3] - line[1]), brown = c("#94795a");
  for (const [s, d, w, h] of [[6.8, -3.4, 2.4, 2.4], [15.2, -3.4, 2.6, 1.8], [30, -3.4, 2.4, 2.1]]) { const [x, y] = at(s, d); stack(b, [x, y, z], w, 0.95, eave, ridge + h, brown, 0, turn); }
  // The turret of scales with a white lantern on it, and the pediment next to it.
  { const [x, y] = at(17.4, -0.2), up = (r) => r.map(([h, w]) => [x, z + eave + h, -y, w]); b.tube(up([[-0.4, 1.35], [0.5, 1.35], [1.8, 1.3], [2.8, 1.05], [3.5, 0.62]]), c("#4c4744"), { sides: 12 }); b.tube(up([[3.4, 0.72], [3.55, 0.72], [3.6, 0.55], [4.5, 0.55], [4.55, 0.74], [4.7, 0.74]]), WHITE, { sides: 10 }); b.tube(up([[4.7, 0.6], [5.05, 0.42], [5.3, 0.1], [5.9, 0.02]]), c("#a7b0ad"), { sides: 10 }); }
  { const m = 21.6, w = 2.6, d = step + 0.02; f.quad(m - w, m + w, eave, eave + 1.5, d, RED, SPECKLE); f.slab(m - w, m - w + 0.45, eave, eave + 1.6, d + 0.12, STONE, 0); f.slab(m + w - 0.45, m + w, eave, eave + 1.6, d + 0.12, STONE, 0); sash(f, m, eave + 0.15, eave + 1.4, 1.1, { d, across: 1, arch: null }); f.slab(m - w - 0.15, m + w + 0.15, eave + 1.5, eave + 1.72, d + 0.25, STONE, 0); b.tri(f.at(m - w, eave + 1.72, d + 0.1), f.at(m + w, eave + 1.72, d + 0.1), f.at(m, eave + 2.95, d + 0.1), STONE); for (const s of [m - w, m, m + w]) { const [x, h, y] = f.at(s, eave + (s === m ? 2.9 : 1.7), d - 0.1); b.tube([[x, h, y, 0.1], [x, h + 0.2, y, 0.08], [x, h + 0.35, y, 0.17], [x, h + 0.55, y, 0.12], [x, h + 0.7, y, 0.02]], STONE, { sides: 7 }); } }

  // The two storeys in front of the south gable, with a bay below, and what stands behind the wing.
  { const { sides } = mass(b, annex, z, 6.7, STOCK, { code: SPECKLE, edge: DULL }); for (const g of sides) { if (g.l < 3) continue; g.quad(0, g.l, 3.3, 3.75, 0.03, RED, SPECKLE); g.slab(-0.05, g.l + 0.05, 3.75, 3.9, 0.12, DEEP, 0); for (let n = Math.max(1, Math.round(g.l / 3)), i = 0; i < n; i++) { const s = ((i + 0.5) / n) * g.l; g.quad(s - 0.9, s + 0.9, -0.3, 3.3, 0.02, RED, SPECKLE); sash(g, s, 0.75, 3, 0.85, { d: 0.02, across: 1, arch: null }); if (i % 2 === 0) sash(g, s, 4.6, 6, 1, { across: 2, arch: null }); } pipe(g, 0.35, 6); } }
  // A bay of three sides looks over the hospital's road, red below and yellow above.
  { const g = face(b, [...annex[1], ...annex[2]], () => z), u = [[0.1, 0], [1, 1], [3.5, 1], [4.4, 0]], spot = ([s, d]) => { const [x, , y] = g.at(s, 0, d); return [x, -y]; };
    for (let i = 0; i < 3; i++) { const e = face(b, [...spot(u[i]), ...spot(u[i + 1])], () => z), m = e.l / 2; e.quad(0, e.l, -0.5, 3.6, 0, RED, SPECKLE); e.quad(0, e.l, 3.6, 4.75, 0, STOCK, SPECKLE); for (const s of [0, e.l]) e.quad(Math.max(0, s - 0.22), Math.min(e.l, s + 0.22), 3.6, 4.75, 0.012, RED, SPECKLE); for (const [h0, h1, d] of [[0.45, 0.6, 0.08], [3.4, 3.58, 0.14], [4.7, 4.86, 0.1]]) e.slab(-0.04, e.l + 0.04, h0, h1, d, DEEP, 0); for (const s of i === 1 ? [m - 0.6, m + 0.6] : [m]) sash(e, s, 0.7, 3.1, 0.78, { across: 1, arch: null }); }
    b.quad(...u.map((q) => g.at(q[0], 4.75, q[1])), DEEP); }
  // Grey sheds along the road behind it, and a storey of pale boards with small windows above them.
  { const steel = c("#8f979b"), { sides } = mass(b, sheds, z, 3.6, steel, { edge: c("#5f676b") }); for (const g of sides) if (g.l > 9) { g.quad(g.l - 4.6, g.l - 0.2, 0, 3.4, 0.03, c("#4d575c")); g.quad(g.l - 1.5, g.l - 0.5, 0, 2.3, 0.05, DIM, lit(2, 3)); g.slab(g.l - 2.6, g.l - 0.4, 2.5, 3, 0.09, c("#c2242c"), 0); for (let s = 1.1; s < g.l - 5; s += 1.7) g.quad(s, s + 0.7, 2.1, 2.4, 0.04, c("#d2b24a")); for (let s = 0.9; s < g.l - 4.8; s += 0.9) g.quad(s, s + 0.03, 0, 3.4, 0.02, c("#7d858a")); } }
  { const { sides } = mass(b, upper, z, 7.4, c("#b7bfc4"), { edge: c("#5f676b"), top: c("#6d757a") }); for (const g of sides) if (g.l > 9) { g.quad(0, g.l, 3, 4.6, 0.02, STOCK, SPECKLE); for (let s = 1; s < g.l - 0.6; s += 1.55) g.quad(s, s + 0.55, 5.3, 6.6, 0.04, DIM, lit(s, 2)); } }
  mass(b, lodge, z, 4.1, c("#7a6554"), { code: SPECKLE, edge: DULL }); for (let s = 1.5; s < 18; s += 3.2) { const g = face(b, [...lodge[1], ...lodge[2]], () => z); sash(g, s, 1.2, 2.5, 1.1, { arch: null }); }
  mass(b, link, z, 7.9, DULL, { code: SPECKLE }); { const { sides } = mass(b, west, z, 12.6, STOCK, { code: SPECKLE, top: SLATE }); for (const g of sides) if (g.l > 6) for (let s = 2; s < g.l - 1; s += 3.3) for (const h of [1, 4.9, 8.6]) sash(g, s, h, h + 1.9, 1.1); }
  {
    const grey = c("#a4a9ab"), g0 = ground(clad[0][0] + 3, clad[0][1]), { sides } = mass(b, clad, g0, 3.7, grey, { edge: c("#6d7376") });
    for (const g of sides) { for (let s = 1.25; s < g.l; s += 1.25) g.quad(s, s + 0.03, 0, 3.4, 0.02, c("#80868a")); if (g.l > 9) { g.quad(5.6, 8, 0.4, 3, 0.03, c("#c2242c")); g.quad(6.7, 7.8, 0.4, 2.6, 0.05, c("#7f8488"), lit(6, 1)); g.slab(5.5, 8.1, 3, 3.25, 0.5, c("#6d7376"), 0); g.quad(8.6, 9.7, 1.4, 2.4, 0.04, PANE, lit(8, 1)); } }
    const h = 7.9, g1 = ground(pale[0][0] + 4, pale[0][1] + 8), long = mass(b, pale, g1, h, c("#dcdcd2"), { edge: c("#8d9294"), top: c("#7d8386") });
    for (const g of long.sides) if (g.l > 20) for (let s = 1.6, i = 0; s < g.l - 1; s += 2.35, i++) { g.quad(s - 0.5, s + 0.5, 4.7, 6.2, 0.03, WHITE); g.quad(s - 0.43, s + 0.43, 4.77, 5.4, 0.05, i % 3 ? DIM : c("#a9c3d3"), lit(s, 1)); g.quad(s - 0.43, s + 0.43, 5.46, 6.13, 0.05, DIM, lit(s, 1)); g.quad(s - 0.55, s + 0.55, 1.1, 2.7, 0.04, DIM, lit(s, 2)); }
  }
  // Railings on a low wall with red piers in front of the wing, and a wall under a thick hedge after them.
  for (const [s0, s1] of fence.rails) railing(b, f, s0, s1, fence.d, { wall: 0.55, top: 2.05, brick: RED, coping: COPING, tips: INK, bush: 1.45, step: 0.42 });
  for (const s of fence.piers) { const [x, y] = at(s, fence.d - 0.15); pier(b, x, y, ground(x, y), 2.25, RED); }
  { const g = face(b, fence.hedge, ground), dark = c("#6b5a4c"); g.slab(0, g.l, -0.3, 1.05, 0, dark, -0.35, SPECKLE); for (let s = 0; s < g.l; s += 5.6) g.slab(s, s + 0.7, -0.3, 1.85, 0.08, dark, -0.45, SPECKLE); for (let s = 0.7; s < g.l; s += 5.6) hedge(b, g, s, Math.min(g.l, s + 4.9), 0.2, -0.9, 0.8, 1.75, LEAF); }
  // Scaffolding over the northern end: poles, boards and braces.
  {
    const [s0, s1] = scaffold, zinc = c("#a9afb1"), planks = c("#8d7a5c"), rod = (p, q, r = 0.035) => b.tube([[...f.at(...p), r], [...f.at(...q), r]], zinc, { sides: 4 });
    for (let s = s0; s <= s1 + 0.01; s += 2.1) { for (const d of [0.35, 1.5]) rod([s, 0, d], [s, eave + 2.2, d]); for (const h of [2.2, 4.4, 7.6, 10.6]) rod([s, h, 0.2], [s, h, 1.75]); }
    for (const h of [4.4, 7.6, 10.6]) { f.slab(s0 - 0.3, s1 + 0.3, h, h + 0.06, 1.5, planks, 0.35); f.slab(s0 - 0.3, s1 + 0.3, h, h + 0.24, 1.54, planks, 1.5); for (const u of [0.55, 1.05]) rod([s0 - 0.3, h + u, 1.5], [s1 + 0.3, h + u, 1.5], 0.028); }
    for (let s = s0, i = 0; s < s1 - 0.1; s += 4.2, i++) for (const [h0, h1] of [[0, 4.4], [4.4, 7.6], [7.6, 10.6]]) rod([s + (i % 2 ? 2.1 : 0), h0, 1.55], [s + (i % 2 ? 0 : 2.1), h1, 1.55]);
  }
}

/** Blue railings along the kerb of the hospital road. */
function guard(b, line, ground) {
  for (let i = 0; i + 1 < line.length; i++) {
    const f = face(b, [...line[i], ...line[i + 1]], ground), n = Math.max(1, Math.round(f.l / 2));
    for (let k = 0; k <= n; k++) f.slab((k / n) * f.l - 0.03, (k / n) * f.l + 0.03, -0.1, 1.08, 0.03, BLUE, -0.03);
    for (const h of [0.14, 1.02]) f.slab(0, f.l, h - 0.03, h + 0.03, 0.025, BLUE, -0.025);
    for (let s = 0.12; s < f.l; s += 0.12) f.quad(s - 0.011, s + 0.011, 0.14, 1.02, 0, BLUE);
  }
}

export function hospital(b, { front: long, timber: gable, wing: old, guards, signs, posts }, ground) {
  front(b, long, ground); timber(b, gable, ground); wing(b, old, ground);
  for (const line of guards) guard(b, line, ground);
  for (const { line, h, says, one } of signs) {
    const f = face(b, line, ground), [low, high] = h; for (const s of [0.06, f.l - 0.06]) b.tube([[...f.at(s, -0.1, 0), 0.045], [...f.at(s, high + 0.05, 0), 0.045]], INK, { sides: 7 });
    f.quad(f.l, 0, low, high, -0.03, STEEL); says.forEach(({ on, words, share: [a, e] }) => { f.slab(0, f.l, mix(low, high, a), mix(low, high, e), 0.05, c(on), -0.03); words.forEach(([word, colour, size], i) => f.words([[word, colour]], f.l / 2, mix(low, high, mix(a, e, (words.length - i - 0.5) / words.length)) - size / 2, size, f.l * 0.88, 0.07)); });
  }
  for (const [x, y] of posts) { const g = ground(x, y); b.tube([[x, g - 0.2, -y, 0.085], [x, g + 0.75, -y, 0.075]], BLACK, { sides: 8 }); b.tube([[x, g + 0.75, -y, 0.079], [x, g + 0.88, -y, 0.079]], WHITE, { sides: 8 }); b.tube([[x, g + 0.88, -y, 0.075], [x, g + 1.02, -y, 0.07], [x, g + 1.06, -y, 0.01]], BLACK, { sides: 8 }); }
}
