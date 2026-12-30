// The four shops on the west side by the side road, and the flats over them: red brick, bands of white stone, and a shell
// in a hood over the middle window of each. The fronts of the shops are in pipeline/north.mjs, with the signs.
import { face } from "./shopfronts.js";
import { c, chance, lit, mass, mix, PANE, SHADED, SPECKLE, STEEL, WHITE } from "./kit.js";

const INK = c("#2b2e31"), EAVE = 10.1, RIDGE = 12.7;

/** Something round and flat on a wall, or the upper half of it. */
function disc(b, f, s, h, w, t, d, colour, half = false) {
  const n = 18, rim = (i) => { const a = (i / n) * Math.PI * (half ? 1 : 2); return f.at(s + (Math.cos(a) * w) / 2, h + (Math.sin(a) * t) / 2, d); };
  for (let i = 0; i < n; i++) b.tri(f.at(s, h, d), rim(i), rim(i + 1), colour);
}

function window(f, s, h0, h1, wide, d, { stone, blind, frame = WHITE }, own) {
  const s0 = s - wide / 2, s1 = s + wide / 2, m = h0 + (h1 - h0) * 0.52, t = 0.07;
  f.quad(s0, s1, h0, h1, d, frame);
  f.quad(s0 + t, s1 - t, h0 + t, m - t / 2, d + 0.03, PANE.clone().lerp(blind ? c(blind[0]) : PANE, 0.8), lit(s + own, h0));
  f.quad(s0 + t, s1 - t, m + t / 2, h1 - t, d + 0.03, PANE.clone().lerp(blind ? c(blind[1]) : PANE, 0.8), lit(s + own, h0));
  f.slab(s0 - 0.12, s1 + 0.12, h0 - 0.13, h0, d + 0.16, stone, d);
  for (const u of [s0 + 0.04, s1 - 0.04]) f.slab(u - 0.06, u + 0.06, h0 - 0.36, h0 - 0.13, d + 0.12, stone, d);
}

/** Two storeys over a shop. `at` is where the windows are, as shares of the front, and `hood` which of them has the shells. */
function storeys(b, f, { brick, stone: hex, blind, frame }, { at = [0.2, 0.5, 0.8], hood = 1, own = 0, ends = 1 } = {}) {
  const wall = c(brick), stone = c(hex), dark = stone.clone().multiplyScalar(0.84), l = f.l, look = { stone, blind, frame: frame ? c(frame) : WHITE };
  f.quad(0, l, 3.5, EAVE, 0, wall, SPECKLE);
  f.slab(0, l, 4.62, 4.72, 0.09, stone, 0);
  f.slab(0, l, 6.6, 7.0, 0.09, stone, 0); f.slab(0, l, 6.98, 7.08, 0.17, stone, 0);
  f.slab(0, l, 7.9, 7.98, 0.09, stone, 0);
  f.slab(0, l, 9.48, 9.98, 0.08, stone, 0); f.slab(-0.05, l + 0.05, 9.98, EAVE + 0.06, 0.3, INK, 0);
  at.forEach((u, i) => {
    const s = u * l, mid = i === hood, d = mid ? 0.08 : 0, wide = Math.min(1.12, l * 0.42) * (mid ? 1.04 : 0.94);
    if (mid) {
      // The middle stands a little forward, and the bands go up over it.
      const half = Math.min(1.15, l * 0.4);
      f.slab(s - half, s + half, 4.1, 6.6, d, wall, 0, SPECKLE); f.slab(s - half, s + half, 7.1, 9.5, d, wall, 0, SPECKLE);
      const n = 14, rise = (k) => { const t = Math.abs((k / n) * 2 - 1); return 7.05 + 0.66 * Math.sqrt(Math.max(0, 1 - (t * 1.18) ** 2)) + (t > 0.8 ? 0.03 : 0); }, on = (k) => s - half + (2 * half * k) / n;
      for (let k = 0; k < n; k++) {
        b.quad(f.at(on(k), 6.6, d + 0.1), f.at(on(k + 1), 6.6, d + 0.1), f.at(on(k + 1), rise(k + 1), d + 0.1), f.at(on(k), rise(k), d + 0.1), stone);
        b.quad(f.at(on(k), rise(k), d + 0.22), f.at(on(k + 1), rise(k + 1), d + 0.22), f.at(on(k + 1), rise(k + 1) + 0.09, d + 0.22), f.at(on(k), rise(k) + 0.09, d + 0.22), stone);
        b.quad(f.at(on(k), rise(k), d + 0.1), f.at(on(k + 1), rise(k + 1), d + 0.1), f.at(on(k + 1), rise(k + 1), d + 0.22), f.at(on(k), rise(k), d + 0.22), dark);
      }
      f.slab(s - 0.1, s + 0.1, 7.1, 7.86, d + 0.26, stone, d);
      f.slab(s - half, s + half, 9.48, 10.42, d + 0.1, stone, 0); f.slab(s - half - 0.06, s + half + 0.06, 10.42, 10.52, d + 0.2, dark, 0);
      for (const [up, r] of [[6.6, 0.52], [9.46, 0.44]]) {
        disc(b, f, s, up, r * 2 + 0.12, r * 2 + 0.12, d + 0.13, stone, true);
        for (let k = 0; k < 11; k++) { const a = (q) => { const t = ((k + q) / 11) * Math.PI; return f.at(s + Math.cos(t) * r, up + Math.sin(t) * r, d + 0.16); }; b.tri(f.at(s, up + 0.03, d + 0.16), a(0.14), a(0.86), dark); }
      }
    }
    window(f, s, 4.86, 6.56, wide, d + 0.02, look, own); window(f, s, 8.1, 9.44, wide * 0.92, d + 0.02, look, own + 3);
  });
  // The walls between the houses come through as piers, each on a scroll of stone.
  if (ends) for (const s of [0, l]) {
    const s0 = s ? l - 0.2 : 0, s1 = s ? l : 0.2;
    f.slab(s0, s1, 4.4, 9.48, 0.13, wall, 0, SPECKLE); f.slab(s0 - 0.02, s1 + 0.02, 6.6, 7.08, 0.24, stone, 0); f.slab(s0, s1, 9.48, 9.98, 0.2, stone, 0);
    f.slab(s0 - 0.02, s1 + 0.02, 4.18, 4.5, 0.42, stone, 0); f.slab(s0, s1, 3.86, 4.2, 0.32, dark, 0); f.slab(s0, s1, 3.62, 3.9, 0.22, stone, 0);
  }
}

/** Two clouds of paint on the shutter, and what somebody had to say. */
function mural(b, f) {
  const d = 0.128, spots = (list, hex, more) => { for (const [s, h, w] of list) disc(b, f, s, h, w + more, w * 0.86 + more, d + (more ? 0 : 0.004), c(hex)); };
  const blue = [[1.2, 1.5, 1.0], [1.9, 1.75, 1.0], [2.5, 1.45, 0.9], [1.6, 1.05, 1.1], [2.3, 0.95, 0.8]], gold = [[3.5, 1.55, 0.9], [4.2, 1.75, 0.9], [4.8, 1.45, 0.85], [3.9, 1.1, 1.0], [4.6, 1.0, 0.8]];
  spots(blue, "#23323f", 0.14); spots(gold, "#3b2f26", 0.14); spots(blue, "#4a8fc8", 0); spots(gold, "#e0a63a", 0);
  f.words([["COO", "#f1eee6"]], 1.85, 1.02, 0.72, 1.7, d + 0.012, { slant: 0.18 }); f.words([["CRUMBS", "#7a3528"]], 4.15, 1.12, 0.5, 1.7, d + 0.012, { slant: -0.12 });
  for (let i = 0; i < 9; i++) { const s = 0.8 + i * 0.56, up = 0.2 + 0.3 * chance(i, 3); b.quad(f.at(s, up, d), f.at(s + 0.05, up, d), f.at(s + 0.32, up + 0.34, d), f.at(s + 0.27, up + 0.34, d), c("#e9e2dc")); }
}

export function parade(b, { z, fronts, corner, end, units, ridge, chimneys, dishes, sheds, wing, hall, fence, yard, bollards, stands, board }, ground) {
  const wall = (p, q) => face(b, [...p, ...q], () => z), [splay, side] = [wall(corner[1], corner[2]), wall(corner[0], corner[1])], faces = fronts.map(([p, q]) => wall(p, q)), last = faces.at(-1);
  faces.forEach((f, i) => { storeys(b, f, units[i], { own: i * 9 }); f.quad(0, f.l, -0.8, 3.6, 0, c("#6a4a3e")); });
  storeys(b, splay, units[0], { at: [0.5], hood: -1, ends: 0, own: 40 }); splay.quad(0, splay.l, -0.8, 3.6, 0, c("#6a4a3e"));
  // --- the wall to the side road: narrow windows, and two boards on brick that was painted red for them.
  {
    const f = side, red = c("#a5434a"), cream = c("#eadfb8"), stone = c(units[0].stone);
    f.quad(0, f.l, -0.8, EAVE, 0, c("#82503c"), SPECKLE); f.slab(-0.05, f.l + 0.05, 9.98, EAVE + 0.06, 0.3, INK, 0);
    for (const [s, h0, h1] of [[f.l * 0.37, 4.9, 6.5], [f.l * 0.37, 8, 9.4]]) { window(f, s, h0, h1, 0.86, 0.02, { stone }, 60); f.slab(s - 0.6, s + 0.6, h1, h1 + 0.3, 0.06, stone, 0); }
    for (const [s0, s1, h0, h1, word] of [[0.5, 2.35, 4.7, 8.6, "HOME"], [4.5, 7.1, 5.4, 9.9, "HOME"]]) {
      f.quad(s0 - 0.35, s1 + 0.3, h0 - 0.3, Math.min(9.9, h1 + 0.4), 0.02, red); f.slab(s0, s1, h0, h1 - 0.1, 0.09, cream, 0);
      const m = (s0 + s1) / 2, w = s1 - s0; f.words([[word, "#5d5a55"]], m, h1 - 0.85, 0.34, w * 0.8, 0.12); f.words([["CARE", "#5d5a55"]], m, h1 - 1.35, 0.34, w * 0.8, 0.12);
      // Two people, no more than shapes, one with a hand on the other's shoulder.
      for (const [u, tall, hex] of [[0.62, 1.7, "#7fa3ad"], [0.36, 1.45, "#c58a5c"]]) { const x = s0 + w * u; f.quad(x - w * 0.12, x + w * 0.12, h0 + 0.55, h0 + tall, 0.115 + u * 0.01, c(hex)); disc(b, f, x, h0 + tall + w * 0.09, w * 0.17, w * 0.2, 0.12 + u * 0.01, c("#8a6048")); }
      for (const [k, hex] of [[0, "#d9a441"], [1, "#8fa648"], [2, "#c94c3c"]]) b.quad(f.at(s0 + 0.05, h0 + 0.12 + k * 0.13, 0.13), f.at(s1 - 0.05, h0 + 0.32 + k * 0.08, 0.13), f.at(s1 - 0.05, h0 + 0.38 + k * 0.08, 0.13), f.at(s0 + 0.05, h0 + 0.24 + k * 0.13, 0.13), c(hex));
      f.slab(s0 - 0.15, s1 + 0.1, h0 - 0.42, h0 - 0.32, 0.34, WHITE, 0.26); for (const u of [s0 + 0.2, s1 - 0.2]) f.slab(u - 0.02, u + 0.02, h0 - 0.4, h0 - 0.36, 0.3, STEEL, 0);
    }
  }
  // --- the end by the lane, and the back.
  { const f = wall(fronts.at(-1)[1], end); f.quad(0, f.l, -0.8, EAVE, 0, c("#6d4a3a"), SPECKLE); f.slab(-0.05, f.l + 0.05, 9.98, EAVE + 0.06, 0.3, INK, 0); const g = wall(end, corner[0]); g.quad(0, g.l, -0.8, EAVE, 0, c("#7a5442"), SPECKLE); }

  // --- the roof, hipped at both ends, with the walls between the houses standing out of it.
  const up = ([x, y], h, out = 0) => [x + out, z + h, -y], [r0, r1] = ridge, on = (t) => up([mix(r0[0], r1[0], t), mix(r0[1], r1[1], t)], RIDGE), eaves = [...fronts.map(([p]) => p), fronts.at(-1)[1]], share = (y) => Math.min(1, Math.max(0, (y - r0[1]) / (r1[1] - r0[1])));
  fronts.forEach(([p, q], i) => {
    const tiles = c(units[i].tiles), [t0, t1] = [i ? share(p[1]) : 0, i < fronts.length - 1 ? share(q[1]) : 1], [a, e] = [up(p, EAVE, 0.25), up(q, EAVE, 0.25)];
    b.quad(a, e, on(t1), on(t0), tiles);
    if (units[i].skylights) for (let k = 0; k < 3; k++) { const at = (u, v) => a.map((_, n) => mix(mix(a[n], e[n], u), mix(on(t0)[n], on(t1)[n], u), v) + (n === 1 ? 0.06 : 0)), u = 0.2 + k * 0.24; b.quad(at(u, 0.62), at(u + 0.13, 0.62), at(u + 0.13, 0.78), at(u, 0.78), c("#dfe6ea")); }
    if (i) { const s = [on(t0), a], w = 0.16, t = 0.26, stone = c("#55504b"); for (const [d, n] of [[w, 1], [-w, -1]]) b.quad([s[1][0], s[1][1] - 0.1, s[1][2] + d], [s[0][0], s[0][1], s[0][2] + d], [s[0][0], s[0][1] + t, s[0][2] + d], [s[1][0], s[1][1] + t, s[1][2] + d], stone); b.quad([s[1][0], s[1][1] + t, s[1][2] + w], [s[1][0], s[1][1] + t, s[1][2] - w], [s[0][0], s[0][1] + t, s[0][2] - w], [s[0][0], s[0][1] + t, s[0][2] + w], stone); b.quad([s[1][0], s[1][1] - 0.1, s[1][2] + w], [s[1][0], s[1][1] - 0.1, s[1][2] - w], [s[1][0], s[1][1] + t, s[1][2] - w], [s[1][0], s[1][1] + t, s[1][2] + w], stone); }
  });
  { const moss = c(units[0].tiles), far = c(units.at(-1).tiles), w0 = up(corner[0], EAVE), w1 = up(end, EAVE); b.tri(up(corner[1], EAVE), up(corner[2], EAVE), on(0), moss); b.tri(w0, up(corner[1], EAVE), on(0), moss); b.tri(up(eaves.at(-1), EAVE), w1, on(1), far); b.quad(w1, w0, on(0), on(1), c("#5f5d57")); }
  for (const [x, y, wide, top, pots] of chimneys) {
    b.box(x, z + top - 2, -y, 0.62, 4, wide, c("#5e4437")); b.box(x, z + top - 0.1, -y, 0.78, 0.2, wide + 0.16, c("#4d3a30"));
    for (let k = 0; k < pots; k++) { const v = -y + ((k + 0.5) / pots - 0.5) * wide; b.tube([[x, z + top, v, 0.13], [x, z + top + 0.42, v, 0.1]], c(pots === 1 ? "#b8573c" : "#6d4c3c"), { sides: 7 }); }
  }

  // --- what has been put on the walls since.
  for (const [i, s, h, r] of dishes) {
    const f = faces[i]; b.tube([[...f.at(s, h, 0), 0.025], [...f.at(s, h, 0.45), 0.025]], INK, { sides: 4 });
    const dip = (k) => { const a = (k / 14) * 6.283; return f.at(s + Math.cos(a) * r + 0.15, h + Math.sin(a) * r, 0.5 + Math.cos(a) * 0.18 - Math.sin(a) * 0.14); }; for (let k = 0; k < 14; k++) b.tri(f.at(s, h, 0.42), dip(k), dip(k + 1), c("#7b8184"));
  }
  for (const [i, s] of [[1, 6.28], [2, 0.12]]) faces[i].slab(s - 0.05, s + 0.05, 0, 9.9, 0.22, INK, 0.1);
  mural(b, last);
  // The one over the front has a panel of stone with teeth to it, where a name was meant to go.
  { const f = faces[1], stone = c(units[1].stone), m = f.l * 0.55; f.slab(m - 1.9, m + 1.9, 3.72, 4.42, 0.12, stone, 0); f.slab(m - 2, m + 2, 4.42, 4.54, 0.24, stone, 0); for (let k = 0; k < 30; k++) f.quad(m - 1.75 + k * 0.118, m - 1.69 + k * 0.118, 4.3, 4.42, 0.14, SHADED); }

  // --- behind: a low white shed along the side road that has seen better days, and the back rooms.
  for (const { p, h, hex } of sheds) mass(b, p, z, h, c(hex), { code: hex === "#d9d8d2" ? 0 : SPECKLE, top: c("#6f716f") });
  {
    const g = face(b, board, () => z), l = g.l;
    g.quad(0, l, 2.05, 2.95, 0.02, c("#e4e3dd")); for (let k = 0; k < 34; k++) { const s = chance(k, 1) * (l - 0.8), h = 2.05 + chance(k, 2) * 0.7; g.quad(s, s + 0.15 + chance(k, 3) * 0.6, h, Math.min(2.95, h + 0.1 + chance(k, 4) * 0.4), 0.03, c(k % 3 ? "#b9b6ad" : "#8f8b82")); }
    for (let k = 0; k < 4; k++) { const s0 = l - 1.9 * (k + 1), s1 = s0 + 1.75; g.quad(s0, s1, 0, 2, 0.03, c("#e6e8e8")); for (let r = 1; r < 12; r++) g.quad(s0, s1, r / 6, r / 6 + 0.02, 0.045, c("#c3c8c9")); }
    g.slab(-0.05, l + 0.05, 2.95, 3.08, 0.12, c("#cfc79a"), 0); g.slab(0.2, 4.6, 2.1, 3.3, 0.5, c("#dbe6ea"), 0.4); g.words([["RECRUITMENT OFFICE", "#4a6f86"]], 2.4, 2.72, 0.3, 4, 0.54); b.quad(g.at(0.25, 2.14, 0.53), g.at(4.55, 2.14, 0.53), g.at(4.55, 2.3, 0.53), g.at(0.25, 2.56, 0.53), c("#8fc1cf"));
  }
  // --- by the door of the grocer's, two stands for papers with nothing in them, and posts along the kerb.
  for (const [x, y] of stands) { const at = face(b, [x + 0.05, y - 0.55, x + 0.1, y + 0.55], () => ground(x, y)); at.slab(0, at.l, 0, 0.95, 0.35, c("#3a3e41"), -0.35); b.quad(at.at(0, 0.95, 0.35), at.at(at.l, 0.95, 0.35), at.at(at.l, 1.25, -0.35), at.at(0, 1.25, -0.35), c("#50565a")); at.quad(0, at.l, 0.95, 1.25, -0.35, c("#2e3235")); at.quad(0.1, at.l - 0.1, 0.35, 0.8, 0.37, c("#565d61")); }
  for (const [x, y] of bollards) { const g = ground(x, y); b.tube([[x, g - 0.2, -y, 0.085], [x, g + 0.82, -y, 0.075]], INK, { sides: 8 }); b.tube([[x, g + 0.82, -y, 0.079], [x, g + 0.93, -y, 0.079]], WHITE, { sides: 8 }); b.tube([[x, g + 0.93, -y, 0.075], [x, g + 1.04, -y, 0.07], [x, g + 1.08, -y, 0.01]], INK, { sides: 8 }); }

  // --- the block with the flue that stands over the roofs from a long way off: brown brick, and a pale storey on top.
  {
    const { p, h, tall, flue, z: low } = wing, brick = c("#9b7f5e"), { sides } = mass(b, p, low, h - 4, brick, { code: SPECKLE });
    mass(b, p, low, h, c("#d3d9da"), { low: h - 4 }); mass(b, tall.p, low, tall.h, brick, { code: SPECKLE });
    for (const f of sides) { if (f.l < 12) continue; for (let s = 2; s < f.l - 1; s += 3.2) f.quad(s, s + 0.9, h - 8, h - 6.4, 0.05, c("#6f7d85")); for (const up1 of [11.6, 15.3, 19, 22.7]) for (let s = 1.5; s < f.l - 5; s += 7.6) f.quad(s, s + 5.4, h - up1, h - up1 + 1.7, 0.05, c("#6f7d85")); }
    for (const f of tall.p.map((q, i) => face(b, [...q, ...tall.p[(i + 1) % tall.p.length]], () => low))) if (f.l > 5) for (let k = 0; k < 6; k++) f.quad(f.l * 0.42, f.l * 0.42 + 0.9, tall.h - 5.4 - k * 3.7, tall.h - 3.7 - k * 3.7, 0.05, c("#6f7d85"));
    b.box(flue[0], low + (tall.h + flue[2]) / 2, -flue[1], 2.3, flue[2] - tall.h + 0.4, 2.3, c("#4a4240")); for (const s of [-0.6, 0.6]) b.box(flue[0] + s, low + flue[2] + 0.5, -flue[1] + s, 0.9, 0.9, 0.9, c("#3b3533"));
  }
  // --- nearer, a hall with a dark gable, a blue hoarding, and a wall of yellow brick.
  {
    const { p, h } = hall, dark = c("#3e3b3a"), [q0, q1, q2, q3] = p, top = (q, r) => [(q[0] + r[0]) / 2, z + h + 2.4, -(q[1] + r[1]) / 2], at = ([x, y], e = 0) => [x, z + h + e, -y], [m0, m1] = [top(q0, q3), top(q1, q2)];
    mass(b, p, z, h, c("#6b5f52"), { code: SPECKLE });
    b.quad(at(q0), at(q1), m1, m0, c("#6a675a")); b.quad(at(q2), at(q3), m0, m1, c("#5d5b50")); b.tri(at(q1), at(q2), m1, dark); b.tri(at(q3), at(q0), m0, dark);
    const f = face(b, [...fence[0], ...fence[1]], () => z), g = face(b, [...yard[0], ...yard[1]], () => z), blue = c("#2f62b0");
    f.slab(0, f.l, 0, 2.3, 0, blue, -0.1); for (let s = 0.2; s < f.l; s += 0.42) f.quad(s, s + 0.06, 0, 2.3, 0.02, c("#2a579d"));
    g.slab(0, g.l, 0, 1.9, 0.1, c("#a58c61"), -0.15, SPECKLE); g.slab(-0.05, g.l + 0.05, 1.9, 2.02, 0.16, c("#7c6a4d"), -0.2); g.slab(0, g.l, 2.06, 2.3, -0.4, blue, -0.6);
  }
}
