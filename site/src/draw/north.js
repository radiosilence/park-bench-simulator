// What stands along the northern half of the greens, from pipeline/north.mjs: things that are looked for by name, each
// drawn from photographs of it instead of from a table of windows.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { LAMPS } from "./vehicles.js";
import { face } from "./shopfronts.js";
import { boards } from "./letters.js";
import { apart, BARS, BLACK, c, chance, DARKER, DIM, kit, lit, MARKS, mass, mix, PALEST, PANE, SHADED, SPECKLE, STEEL, WHITE, WINDOW } from "./kit.js";
import { parade } from "./parade.js";
import { hospital } from "./hospital.js";
import { obelisk } from "./obelisk.js";
import { kerb } from "./kerb.js";
import { lawn } from "./lawn.js";

const RED = c("#bd4231"), BROWN = c("#855a3c"), BEIGE = c("#cdbf9c"), PLINTH = c("#4a4745");
/** One of the towers: 17 floors over a dark ground floor, white fins at the corners with the balconies beside them. */
function tower(b, ring, z, { h, cap, mast }) {
  const PLINTH_H = 2.75, STOREY = 2.68, FLOORS = 17, TOP = PLINTH_H + FLOORS * STOREY, level = (i) => PLINTH_H + i * STOREY;
  const find = (test) => ring.reduce((a, p) => (test(p) > test(a) ? p : a)), NE = find(([x, y]) => x + y), SW = find(([x, y]) => -x - y), SE = find(([x, y]) => x - y), NW = find(([x, y]) => y - x);
  const lit = (s, i) => WINDOW - 0.999 * chance(s + ring[0][0], i * 3.7 + ring[0][1]);
  const wall = (p, q) => face(b, [...p, ...q], () => z), pane = (f, s0, s1, h0, h1, d, i, edge = 0.09) => { f.quad(s0, s1, h0, h1, d, WHITE); f.quad(s0 + edge, s1 - edge, h0 + edge, h1 - edge, d + 0.03, PANE, lit(s0, i)); };

  // The long sides bow inwards, and are cut into straight pieces wherever what they are made of changes.
  for (const [p, q] of [[SE, NE], [NW, SW]]) {
    const l = apart(p, q), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], on = (s) => { const u = s / l, bow = -0.85 * (1 - (2 * u - 1) ** 2); return [mix(p[0], q[0], u) + n[0] * bow, mix(p[1], q[1], u) + n[1] * bow]; };
    const k = l / 20.4, cuts = [0, 0.45, 4.1, 8.45, 11.95, 16.3, 19.95, 20.4].map((s) => s * k);
    cuts.slice(1).forEach((s1, i) => {
      const f = wall(on(cuts[i]), on(s1)), w = f.l;
      if (i === 0 || i === 6) { f.quad(0, w, 0, h, 0.05, WHITE); f.quad(0, w, h, h, 0.05, WHITE); return; }
      f.quad(0, w, TOP, h, 0.12, WHITE); b.quad(f.at(0, TOP, -1.5), f.at(w, TOP, -1.5), f.at(w, TOP, 0.12), f.at(0, TOP, 0.12), SHADED);
      if (i === 1 || i === 5) {
        // A balcony on each floor, standing out from the bricks: solid beside the fin and railed beyond, with a glass door behind.
        const back = -1.35, fin = i === 1 ? 0 : w, inner = w - fin, dir = i === 1 ? 1 : -1, s = (a, e) => [fin + dir * a, fin + dir * e].sort((x, y) => x - y), side = (h0, h1, d0, d1, colour, code) => b.quad(f.at(inner, h0, d0), f.at(inner, h0, d1), f.at(inner, h1, d1), f.at(inner, h1, d0), colour, code);
        f.quad(0, w, PLINTH_H, TOP, back, BROWN, SPECKLE); side(PLINTH_H, TOP, back, -0.5, BROWN, SPECKLE); b.quad(f.at(fin, PLINTH_H, back), f.at(fin, PLINTH_H, 0), f.at(fin, TOP, 0), f.at(fin, TOP, back), SHADED);
        for (let j = 0; j < FLOORS; j++) {
          const y = level(j);
          f.quad(...s(0.3, 3), y + 0.1, y + 2.34, back + 0.04, WHITE); for (let e = 0; e < 4; e++) f.quad(...s(0.38 + e * 0.655, 0.95 + e * 0.655), y + 0.2, y + 2.24, back + 0.08, e % 3 ? PANE : DARKER, lit(e, j + i * 40));
          b.quad(f.at(0, y - 0.02, -0.5), f.at(w, y - 0.02, -0.5), f.at(w, y - 0.02, 0.08), f.at(0, y - 0.02, 0.08), SHADED); b.quad(f.at(0, y + 0.16, back), f.at(w, y + 0.16, back), f.at(w, y + 0.16, 0.08), f.at(0, y + 0.16, 0.08), SHADED);
          f.quad(0, w, y - 0.02, y + 0.34, 0.08, WHITE); f.quad(...s(0, 1.3), y + 0.3, y + 1.2, 0.08, WHITE); f.quad(...s(1.3, w), y + 0.34, y + 1.12, 0.05, WHITE, BARS); f.quad(...s(1.3, w), y + 1.12, y + 1.2, 0.06, WHITE); side(y - 0.02, y + 1.2, -0.5, 0.08, WHITE);
        }
      } else if (i === 3) {
        // The stairs are behind a white strip up the middle, with five lights halfway between each floor and the next.
        const top = TOP - 0.75;
        f.quad(0, w, top, TOP, -0.5, BROWN, SPECKLE); f.quad(0, w, PLINTH_H, top, -0.55, WHITE);
        for (let j = 0; j < FLOORS; j++) { const y = level(j) - 0.4, one = w / 5; for (let e = 0; e < 5; e++) f.quad(e * one + 0.1, (e + 1) * one - 0.1, Math.max(PLINTH_H + 0.1, y), y + 1.3, -0.52, PANE, lit(i, j)); }
        for (let e = 0; e <= 5; e++) f.quad((e * w) / 5 - 0.03, (e * w) / 5 + 0.03, PLINTH_H, top, -0.5, SHADED);
      } else {
        f.quad(0, w, PLINTH_H, TOP, -0.5, BROWN, SPECKLE);
        for (let j = 0; j < FLOORS; j++) { const y = level(j), m = w / 2 + (i === 2 ? 0.25 : -0.25); pane(f, m - 0.9, m + 0.9, y + 1.12, y + 2.12, -0.47, j + i * 20, 0.12); f.quad(m + 0.18, m + 0.26, y + 1.15, y + 2.1, -0.42, WHITE); }
      }
    });
    const f = wall(p, q);
    b.quad(f.at(0, PLINTH_H, -2), f.at(f.l, PLINTH_H, -2), f.at(f.l, PLINTH_H, 0), f.at(0, PLINTH_H, 0), SHADED);
    f.quad(0.4, f.l - 0.4, -0.5, PLINTH_H, -1.2, PLINTH);
    for (let e = 0; e < 11; e++) if (Math.abs(e - 5) > 1.4) { const m = (f.l * (e + 0.5)) / 11; pane(f, m - 0.45, m + 0.45, 1.25, 2.15, -1.17, e + 90); }
    f.slab(f.l / 2 - 3, f.l / 2 + 3, 2.35, 2.62, 0.3, RED, -1.2); f.quad(f.l / 2 - 2.6, f.l / 2 + 2.6, 0, 2.35, -1.16, RED);
    for (let e = 0; e < 6; e++) f.quad(f.l / 2 - 2.5 + e * 0.85, f.l / 2 - 1.75 + e * 0.85, 0.15, 2.2, -1.13, PANE, -1);
  }

  // The ends: two blank walls of red to a tower, each with a narrow strip of windows, and the stairs let in between them.
  for (const [p, q] of [[SW, SE], [NE, NW]]) {
    const l = apart(p, q), at = ring.map((r) => [((r[0] - p[0]) * (q[0] - p[0]) + (r[1] - p[1]) * (q[1] - p[1])) / l, r, ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / l]);
    const outer = at.filter(([s, , d]) => s > 5 && s < l - 5 && d > -2.6).sort((x, y) => x[0] - y[0]), [m0, m1] = [outer[0][1], outer.at(-1)[1]];
    for (const [a, e, turned] of [[p, m0, 0], [m1, q, 1]]) {
      const f = wall(a, e), w = f.l, s = (x, y) => (turned ? [w - y, w - x] : [x, y]);
      f.quad(...s(0, 1.5), 0, h, 0.04, WHITE); f.quad(0, w, h - 0.75, h, 0.07, WHITE); f.quad(...s(1.5, w), 0, PLINTH_H, -0.25, PLINTH);
      f.quad(...s(1.5, 5.6), PLINTH_H, h - 0.75, 0, RED); f.quad(...s(6.8, w), PLINTH_H, h - 0.75, 0, RED); f.quad(...s(5.6, 6.8), PLINTH_H, h - 0.75, -0.06, BEIGE);
      for (let j = 0; j < FLOORS; j++) { const y = level(j); pane(f, ...s(5.65, 6.75), y + 1.1, y + 2.1, -0.03, j + 200); f.quad(...s(5.6, 6.8), y + 1.0, y + 1.09, 0.03, WHITE); }
    }
    const f = wall(m0, m1), w = f.l, back = -3.4;
    for (const [s, way] of [[0, 1], [w, -1]]) b.quad(f.at(s, 0, back), f.at(s, 0, 0), f.at(s, h, 0), f.at(s, h, back), RED, 0, [((q[0] - p[0]) / l) * way, 0, (-(q[1] - p[1]) / l) * way]);
    f.quad(0, w, 0, h, back, c("#9b9a94")); f.quad(w * 0.32, w * 0.36, 0, h, back + 1.5, WHITE);
    for (let j = 0; j <= FLOORS; j++) { const y = level(j); f.quad(0, w, y - 0.12, y + 0.14, back + 1.4, WHITE); b.quad(f.at(0, y - 0.12, back), f.at(w, y - 0.12, back), f.at(w, y - 0.12, back + 1.4), f.at(0, y - 0.12, back + 1.4), SHADED); if (j < FLOORS) { f.quad(0, w, y + 0.14, y + 1.1, back + 1.35, STEEL, BARS); f.quad(0.3, w - 0.3, y + 1.1, y + 2.4, back + 0.05, DIM); } }
  }

  const flat = THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), []), up = [0, 1, 0];
  for (const t of flat) b.tri(...t.map((k) => [ring[k][0], z + h - 0.02, -ring[k][1]]), STEEL, 0, up, up, up);
  // The lifts and the tanks are in a drum on the roof, with a lip round it like a saucer's.
  const [cx, cy] = [(NE[0] + SW[0] + SE[0] + NW[0]) / 4, (NE[1] + SW[1] + SE[1] + NW[1]) / 4], long = [(NE[0] - SE[0] + NW[0] - SW[0]) / 2, (NE[1] - SE[1] + NW[1] - SW[1]) / 2], ll = Math.hypot(...long), [ux, uy] = long.map((v) => v / ll);
  const oval = (r, half, y) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2, s = Math.cos(a) * r + Math.sign(Math.cos(a) || 1) * half, t = Math.sin(a) * r; return [cx + ux * s - uy * t, z + y, -(cy + uy * s + ux * t)]; });
  const band = (lo, hi, colour, code) => { for (let i = 0; i < 24; i++) b.quad(lo[i + 1], lo[i], hi[i], hi[i + 1], colour, code); };
  band(oval(2.9, 4, h - 0.1), oval(2.9, 4, cap - 1.5), SHADED); band(oval(2.9, 4, cap - 1.5), oval(3.9, 4, cap - 1.1), WHITE); band(oval(3.9, 4, cap - 1.1), oval(3.9, 4, cap - 0.9), WHITE); band(oval(3.9, 4, cap - 0.9), oval(0.1, 4, cap - 0.9), STEEL);
  for (const y of [0, -0.4]) b.tube(oval(3.75, 4, cap + y).map((p) => [...p, 0.03]), STEEL, { sides: 3 });
  for (const p of oval(3.75, 4, cap - 0.9).slice(1)) b.tube([[...p, 0.03], [p[0], z + cap, p[2], 0.03]], STEEL, { sides: 3 });
  const stick = (x, y, lo, hi, r) => b.tube([[x, z + lo, -y, r], [x, z + hi, -y, r]], STEEL, { sides: 4 });
  if (mast === 1) { for (const [p, k] of [[SW, 0.94], [NW, 0.94]]) for (const e of [0, 0.7]) { const x = mix(cx, p[0], k) + ux * e, y = mix(cy, p[1], k) + uy * e; stick(x, y, h - 0.1, h + 2.6, 0.05); b.box(x, z + h + 1.6, -y, 0.24, 1.9, 0.24, WHITE); } stick(mix(cx, NW[0], 0.9), mix(cy, NW[1], 0.9), h, h + 4.4, 0.03); }
  if (mast === 2) { const x = cx + (SW[0] - cx) * 0.45, y = cy + (SW[1] - cy) * 0.45; stick(x, y, h, h + 9.4, 0.05); for (const [e, t, o] of [[4.4, 1.4, 0.5], [5.9, 1.1, -0.4], [7.2, 1.3, 0.3]]) { b.box(x + o * 0.4, z + h + e, -y, t, 0.06, 0.06, STEEL); stick(x + o * 0.4 + t / 2, y, h + e - 0.9, h + e + 0.9, 0.035); stick(x + o * 0.4 - t / 2, y, h + e - 0.9, h + e + 0.9, 0.035); } }
}

/** A telephone box of 1935: eight rows of panes on each side, a word over them, and a roof like a sail held down at its corners. */
function telephone(b, { x, y, f }, z) {
  const PAINT = c("#c3202b"), DARK = c("#a51a25"), LIGHT = c("#cf3a40"), GILT = c("#d2a63c"), SHUT = c("#8e989b"), k = kit(b, x, y, z, f), H = 0.46;
  k.box(0, 0.05, 0, 0.94, 0.3, 0.94, DARK);
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(i * 0.395, 1.1, j * 0.395, 0.13, 2.0, 0.13, PAINT);
  k.box(0, 2.13, 0, 0.9, 0.28, 0.9, PAINT); for (const [h, w, t] of [[1.99, 0.94, 0.03], [2.03, 0.97, 0.02], [2.25, 0.95, 0.03], [2.285, 1, 0.045]]) k.box(0, h, 0, w, t, w, h > 2.2 ? LIGHT : PAINT);
  k.round((at, side) => {
    const q = (u0, u1, h0, h1, d, colour, base) => b.quad(at(u0, h0, d), at(u1, h0, d), at(u1, h1, d), at(u0, h1, d), colour, base);
    const bar = (u0, u1, h0, h1) => { for (const [d, turned] of [[0.425, 0], [0.395, 1]]) q(...(turned ? [u1, u0] : [u0, u1]), h0, h1, d, turned ? DARK : PAINT); };
    bar(-0.34, -0.285, 0.2, 1.98); bar(0.285, 0.34, 0.2, 1.98); bar(-0.29, 0.29, 0.2, 0.52); bar(-0.29, 0.29, 1.9, 1.98); q(-0.23, 0.23, 0.26, 0.46, 0.436, LIGHT); q(-0.215, 0.215, 0.275, 0.445, 0.442, PAINT);
    for (const u of [-0.17, 0.17]) bar(u - 0.011, u + 0.011, 0.5, 1.92);
    for (let i = 1; i < 8; i++) bar(-0.29, 0.29, 0.52 + i * 0.1725 - 0.011, 0.52 + i * 0.1725 + 0.011);
    // Not many of the panes are left.
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if (chance(side * 5 + j + 2, i + 1) < (side === 1 ? 0.7 : 0.14)) { const u = [-0.285, -0.16, 0.18][j], w = [0.115, 0.32, 0.105][j]; q(u, u + w, 0.53 + i * 0.1725, 0.68 + i * 0.1725, 0.41, SHUT); }
    q(-0.345, 0.345, 2.06, 2.2, 0.455, c("#ece7dc"), -1);
    const { boards: letters, width } = boards("TELEPHONE", 0.078, { solid: 0.62, space: 0.2, serif: 1 });
    for (const four of letters) b.quad(...four.map(([u, v]) => at(u - width / 2, 2.092 + v, 0.459)), c("#7a3a3c"));
    // The curved gable, with a plain gilt shape where the arms would be.
    const arc = (u) => 2.305 + 0.125 * (1 - (u / 0.5) ** 2), steps = 10;
    for (let i = 0; i < steps; i++) { const u0 = -0.5 + i / steps, u1 = u0 + 1 / steps; b.quad(at(u0, 2.3, 0.48), at(u1, 2.3, 0.48), at(u1, arc(u1), 0.48), at(u0, arc(u0), 0.48), PAINT); b.quad(at(u0, arc(u0) - 0.022, 0.515), at(u1, arc(u1) - 0.022, 0.515), at(u1, arc(u1), 0.515), at(u0, arc(u0), 0.515), LIGHT); b.quad(at(u0, arc(u0) - 0.022, 0.47), at(u1, arc(u1) - 0.022, 0.47), at(u1, arc(u1) - 0.022, 0.515), at(u0, arc(u0) - 0.022, 0.515), DARK); }
    q(-0.055, 0.055, 2.32, 2.338, 0.486, GILT); for (const [u, h] of [[-0.045, 0.045], [-0.022, 0.055], [0, 0.066], [0.022, 0.055], [0.045, 0.045]]) q(u - 0.0085, u + 0.0085, 2.342, 2.342 + h, 0.486, GILT);
    for (let i = 0; i < steps; i++) for (let j = 0; j < 5; j++) { const p = (s, t) => { const d = t * 0.515, u = s * d; return at(u, 2.305 + 0.25 - 0.125 * ((u / 0.5) ** 2 + (d / 0.515) ** 2), d); }, s0 = -1 + (2 * i) / steps, s1 = s0 + 2 / steps; b.quad(p(s0, (j + 1) / 5), p(s1, (j + 1) / 5), p(s1, j / 5), p(s0, j / 5), PAINT); }
  });
  k.box(0, 0.21, 0, 0.8, 0.02, 0.8, c("#6d6a64"));
  k.box(0, 1.35, 0.33, 0.5, 0.9, 0.08, c("#4a5054")); k.box(-0.12, 1.45, 0.26, 0.1, 0.24, 0.07, BLACK);
}

/** The street cabinet beside it, painted over more than once, and the steel lid in the paving. */
function cabinet(b, { x, y, f }, z) {
  const k = kit(b, x, y, z, f), COAT = c("#3a4046"), LID = c("#2e3338");
  k.box(0, 0.06, 0, 0.84, 0.14, 0.46, LID); k.box(0, 0.66, 0, 0.8, 1.14, 0.42, COAT);
  const lid = (u, v, h) => [u * 0.45, h, v * 0.26];
  for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { k.quad(lid(...q, 1.2), lid(...p, 1.2), lid(...p, 1.26), lid(...q, 1.26), LID); k.tri(lid(...q, 1.26), lid(...p, 1.26), [0, 1.33, 0], LID); }
  k.box(0, 0.68, -0.212, 0.72, 1.0, 0.008, c("#41474e")); k.box(0, 0.68, -0.217, 0.006, 1.0, 0.004, LID); k.box(0.08, 0.72, -0.222, 0.03, 0.14, 0.02, STEEL);
  for (let i = 0; i < 4; i++) k.box(-0.2, 0.28 + i * 0.035, -0.219, 0.2, 0.012, 0.004, LID);
  for (const [u, h, w, t, hex] of [[-0.16, 0.85, 0.34, 0.36, "#4a5157"], [0.2, 0.58, 0.26, 0.42, "#454c53"], [0.12, 1.02, 0.36, 0.16, "#4d545a"]]) k.box(u, h, -0.2175, w, t, 0.004, c(hex));
}

/** The petrol station: the roof over the pumps, the walls round it and what is on them. */
function station(b, { canopy, says, pumps, columns, kerb, tall, totem, shop, wall, boards: list, marks, z }, ground) {
  const RED_ = c("#d3202c"), PALE = c("#f3f2ee"), GREY = c("#474e56"), COPE = c("#8f959a"), UNDER = c("#d9dbd9"), BLUE = c("#2350a8"), { p, lo, hi } = canopy, up = [0, 1, 0], ringed = p.map((q, i) => face(b, [...q, ...p[(i + 1) % 4]], () => z));
  // --- the roof: red over white all the way round, and the name at the end that drivers come to first.
  b.quad(...p.map(([x, y]) => [x, z + hi - 0.15, -y]), STEEL, 0, up); b.quad(...p.map(([x, y]) => [x, z + lo, -y]), UNDER, 0, [0, -1, 0]);
  for (const f of ringed) { f.quad(0, f.l, lo, hi, 0, PALE); f.quad(0, f.l, lo + 0.42, hi - 0.08, 0.03, RED_); }
  const road = ringed[3], l = road.l; // seen from the road, north is on the left
  road.quad(0, 0.55, lo, hi, 0.05, PALE); road.quad(l - 4.9, l, lo, hi, 0.05, PALE); road.words([[says, "#c8202c"]], l - 2.45, lo + 0.27, 0.6, 4, 0.09);
  { const f = ringed[2]; f.quad(f.l - 4.6, f.l, lo, hi, 0.05, PALE); f.words([[says, "#c8202c"]], f.l - 2.4, lo + 0.27, 0.6, 3.8, 0.09); } // and on the north end, at the corner by the road
  for (const f of ringed) for (let i = 1; i < 4; i++) { const [x, , y] = f.at((f.l * i) / 4, 0, -1.6); b.box(x, z + lo - 0.05, y, 0.3, 0.1, 0.3, PALE, -1); }
  const axis = Math.atan2(kerb[0][0] - kerb[1][0], kerb[0][1] - kerb[1][1]) * (180 / Math.PI);
  columns.forEach(([x, y]) => {
    // Seen from the road: a gate of red tube with the blue board at its foot, the pump, and then the column.
    const k = kit(b, x, y, z, axis - 90), SMOKE = c("#33383d");
    k.box(0, lo / 2, 0, 0.36, lo, 0.36, PALE); k.box(0, 1.5, 0, 0.42, 0.5, 0.42, RED_); k.box(0, 0.09, 0, 4.4, 0.18, 1.1, COPE);
    for (const s of [1, -1]) {
      const at = (u) => s * u;
      k.box(at(0.82), 0.95, 0, 0.78, 1.55, 0.5, PALE); k.box(at(0.82), 1.85, 0, 0.86, 0.34, 0.56, RED_); k.box(at(0.82), 1.42, -0.256, 0.5, 0.36, 0.02, SMOKE); k.box(at(0.82), 1.42, 0.256, 0.5, 0.36, 0.02, SMOKE);
      for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const u = at(0.55 + i * 0.18); k.box(u, 0.86, d * 0.29, 0.07, 0.3, 0.08, i % 2 ? SMOKE : c(["#3f8f4a", "#c8202c"][i / 2])); k.rod([u, 0.74, d * 0.3], [u + 0.02, 0.32, d * 0.36], 0.014, SMOKE, 4); }
      k.box(at(2.05), 1.15, 0, 0.2, 2.3, 0.62, RED_); k.box(at(1.72), 2.44, 0, 0.86, 0.34, 0.62, RED_); k.box(at(2.0), 2.3, 0, 0.3, 0.3, 0.62, RED_); k.box(at(1.72), 0.55, -0.33, 0.95, 0.72, 0.05, BLUE); k.box(at(1.72), 0.55, 0.33, 0.95, 0.72, 0.05, BLUE);
      for (const d of [-1, 1]) for (const [h, size] of [[2.36, 0.14], [0.5, 0.16]]) { const { boards: letters, width } = boards(pumps, size, { solid: 0.86, space: 0.11 }), fit = Math.min(1, 0.78 / width); for (const four of letters) k.quad(...four.map(([u, v]) => [at(1.72) + d * (u - width / 2) * fit, h + v * fit, d * (h > 1 ? 0.316 : 0.36)]), PALE, h > 1 ? -1 : 0); }
    }
  });
  // --- the ground at the way in: a drain across it, and the yellow lines of a place to stop.
  const flat = (x0, y0, x1, y1, w, colour, lift = 0.02) => { const l = Math.hypot(x1 - x0, y1 - y0), u = ((x1 - x0) / l) * w, v = ((y1 - y0) / l) * w, at = (x, y) => [x, ground(x, y) + lift, -y]; for (let i = 0, n = Math.ceil(l / 1.5); i < n; i++) { const [p0, p1] = [i / n, (i + 1) / n].map((t) => [mix(x0, x1, t), mix(y0, y1, t)]); b.quad(at(p0[0] - v, p0[1] + u), at(p0[0] + v, p0[1] - u), at(p1[0] + v, p1[1] - u), at(p1[0] - v, p1[1] + u), colour, 0, up); } };
  for (const [x0, y0, x1, y1, w, hex, lift] of marks) flat(x0, y0, x1, y1, w / 2, c(hex), lift);
  // --- the walls: a low one along the footway, and a tall one with boards along the top of it.
  const low = face(b, [...kerb[0], ...kerb[1]], () => z); low.slab(0, low.l, -0.4, 0.62, 0.12, GREY, -0.12); low.slab(-0.04, low.l + 0.04, 0.62, 0.7, 0.16, COPE, -0.16);
  { const [x, , y] = low.at(low.l + 0.35, 0, 0); b.box(x, z + 0.4, y, 0.16, 1.4, 0.16, PALE); }
  const high = face(b, [...tall[1], ...tall[0]], () => z), hl = high.l;
  high.slab(0, hl, -0.4, 2.05, 0.14, GREY, -0.14); for (let s = 3.2; s < hl; s += 3.2) high.slab(s - 0.2, s + 0.2, -0.4, 2.1, 0.22, GREY, 0.1);
  { const [x0, y0] = tall[1], end = face(b, [x0 - 0.02, y0 + 0.75, x0 - 0.12, y0 - 0.65], () => z); end.slab(0, end.l, -0.4, 2.1, 0.02, GREY, -0.4); end.words([["24", "#f3f2ee"]], end.l / 2, 1.42, 0.24, 1, 0.05); end.words([["HOURS", "#f3f2ee"]], end.l / 2, 1.18, 0.13, 1, 0.05); }
  [["#33363c", 3.1], ["#4fae5c", 0.7], ["#e8823a", 0.7], ["#2b2e33", 2.4], ["#c8302a", 1.9], ["#efe9da", 0.9], ["#c8302a", 1.2]].reduce((s, [hex, w], i) => { high.slab(s, s + w - 0.06, 2.12, 2.92, 0.02, c(hex), -0.06); if (i % 3 !== 1) for (let e = 0.25; e < w - 0.3; e += 0.34) high.quad(s + e, s + e + 0.13, 2.22, 2.72 + 0.1 * chance(e, i), 0.05, c(["#e9d9a4", "#c94c3c", "#8fb0c4", "#efe9da"][Math.floor(chance(i, e * 3) * 4)])); return s + w; }, 0.4);
  // --- the long wall of brick to the south, dark below, with everything there is to buy on boards by the road.
  const side = mass(b, wall.p, wall.z - 0, wall.h, c("#9c6e4c"), { code: SPECKLE, edge: c("#b9a488") }), north = side.sides.filter((f) => f.l > 9).sort((f, g) => g.at(f.l / 2, 0, 0)[2] * -1 - f.at(f.l / 2, 0, 0)[2] * -1)[0];
  for (const f of side.sides) { const a = f.at(0, 0, 0), e = f.at(f.l, 0, 0); if (Math.min(-a[2], -e[2]) > wall.p.reduce((s, q) => s + q[1], 0) / wall.p.length) f.quad(0, f.l, -0.5, 2.7, 0.03, GREY); }
  const ends = side.sides.map((f) => [f, f.at(f.l, 0, 0)]).filter(([f, a]) => -a[2] > 1064 && f.l > 9).sort((f, g) => f[1][0] - g[1][0])[0]?.[0] ?? north;
  list.forEach(([hex, word], i) => { const h = 4.35 - i * 0.74, e = ends.l; ends.slab(e - 5, e - 0.3, h - 0.66, h, 0.1, c(hex)); ends.words([[word, "#f3f2ee"]], e - 2.65, h - 0.48, 0.32, 3.9, 0.14); });
  for (const s of [9.4, 7.4]) ends.slab(ends.l - s - 1.7, ends.l - s, 1.5, 2.5, 0.09, c("#6fb4e0"));
  // --- the shop behind, and the box with the name on it up on a post by the road.
  mass(b, shop.p, shop.z, shop.h, GREY, { edge: c("#5a6169") });
  // By the road, a tall board with the prices, and everything else there is.
  const t = kit(b, ...totem, z, axis - 90); t.box(0, 2.95, 0, 0.3, 5.9, 1.5, PALE);
  [["#5fa84c", "LUNDIS"], ["#6b1f33", "FRET A MANGLER"], ["#c8302a", pumps], ["#2350a8", "UNLEADED"], ["#2350a8", "DIESEL"], ["#8d86c4", "POINTS"], ["#4b9e46", "SUBAWAY"], ["#7fb8e0", "CAR WASH"]].forEach(([hex, word], i) => { const h = 4.32 - i * 0.46, price = i === 3 || i === 4; for (const d of [-1, 1]) {
    t.box(d * 0.155, h, 0, 0.012, 0.42, 1.36, c(hex)); const { boards: letters, width } = boards(word, price ? 0.13 : 0.2, { solid: 0.86, space: 0.12 }), fit = Math.min(1, (price ? 0.6 : 1.2) / width), from = price ? -0.62 : (-width * fit) / 2;
    for (const four of letters) t.quad(...four.map(([u, v]) => [d * 0.165, h - (price ? 0.065 : 0.1) + v, -d * (from + u * fit)]), PALE, -1);
    if (price) { t.box(d * 0.163, h, -d * 0.35, 0.012, 0.32, 0.58, c("#1d2126")); const { boards: digits, width: wide } = boards(i === 3 ? "145.9" : "151.9", 0.2, { solid: 0.8, space: 0.14 }), k = Math.min(1, 0.5 / wide); for (const four of digits) t.quad(...four.map(([u, v]) => [d * 0.172, h - 0.1 + v, -d * (0.1 + u * k)]), c("#ff5a48"), -1); }
  } });
  for (const d of [-1, 1]) { const { boards: letters, width } = boards(says, 0.44, { solid: 0.86, space: 0.11 }); for (const four of letters) t.quad(...four.map(([u, v]) => [d * 0.165, 5.02 + v, d * (width / 2 - u)]), c("#c8202c"), -1); }
  // Signs about parking that nobody has read.
  for (const [q, u] of [[kerb[0], -1.4], [kerb[1], 0.6]]) { const s = kit(b, q[0] + 0.7, q[1] + u, z, axis - 90); s.rod([0, -0.2, 0], [0, 2.9, 0], 0.03, STEEL); s.box(0, 2.45, -0.04, 0.62, 0.86, 0.03, PALE); for (let i = 0; i < 5; i++) s.box(0, 2.7 - i * 0.13, -0.058, 0.46 - 0.08 * (i % 2), 0.03, 0.004, STEEL); s.box(0, 1.85, -0.04, 0.34, 0.26, 0.03, c("#e8c23a")); }
}

/** Five storeys of brown brick with white windows, the widest of them over white boards. */
function flats(b, { p, z, h, stair }) {
  const brick = c("#805a45"), dark = c("#6a4a3b"), { sides } = mass(b, p, z, h, brick, { code: SPECKLE, edge: WHITE, top: c("#7a6f66") }), window = (f, s, up, wide, high) => { f.quad(s - wide / 2, s + wide / 2, up, up + high, 0.04, WHITE); const n = wide > 1.6 ? 3 : 2, w = (wide - 0.1) / n; for (let i = 0; i < n; i++) f.quad(s - wide / 2 + 0.05 + i * w + 0.04, s - wide / 2 + 0.05 + (i + 1) * w - 0.04, up + 0.1, up + high - 0.1, 0.07, PANE, WINDOW - 0.999 * chance(s, up + p[0][1])); };
  const [nw, ne, , inner] = stair.p, lofty = mass(b, stair.p, z, stair.h, dark, { code: SPECKLE, edge: c("#4d4a47"), top: c("#5d5650"), low: 0 }), on = (f, q) => { const m = f.at(f.l / 2, 0, 0); return Math.hypot(m[0] - q[0], -m[2] - q[1]) < 1.2; }, half = (q, r) => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
  for (const f of sides) {
    if (f.l < 5.5) continue;
    const [, , y] = f.at(f.l / 2, 0, 0), south = f.at(0, 0, 1)[2] - f.at(0, 0, 0)[2] > 0.8 && f.l < 9; // the end by the pumps has none
    if ((south && -y < 1100) || on(f, half(nw, ne)) || on(f, half(nw, inner))) continue;
    const bays = Math.max(1, Math.round((f.l - 3.6) / 2.25)), first = f.l > 12;
    for (let j = 0; j < 5; j++) { const up = 1.1 + j * 2.7; for (let i = 0; i <= bays; i++) { const s = 1.8 + ((f.l - 3.6) * i) / bays, wide = first && (i === 0 || i === bays); window(f, s, up, wide ? 1.95 : 1.3, 1.3); if (wide) f.slab(s - 1.05, s + 1.05, up - 0.78, up - 0.04, 0.42, WHITE, 0); } }
  }
  // The tower with the stair in it: a tall strip of glass in white bars with the landings behind, and a blue door under it.
  for (const f of lofty.sides) {
    if (on(f, half(nw, ne))) for (const [s, up] of [[f.l * 0.3, 9.6], [f.l * 0.3, 4.2], [f.l * 0.62, 12.2]]) { f.quad(s - 0.3, s + 0.3, up, up + 0.75, 0.04, WHITE); f.quad(s - 0.23, s + 0.23, up + 0.07, up + 0.68, 0.06, DIM, lit(s, up)); }
    if (!on(f, half(nw, inner))) continue;
    const right = f.l - 2.1, left = right - 2.5, cream = c("#b7a07c");
    f.quad(right, f.l, 0, stair.h - 1, 0.03, cream, SPECKLE); f.quad(left - 0.1, right + 0.06, 2.7, 13.7, 0.05, WHITE);
    for (let j = 0; j < 12; j++) for (let i = 0, cut = [0, ...(j % 2 ? [0.42, 0.6] : [0.3, 0.74]), 1].map((v, k) => (k % 3 ? v + (chance(j, k) - 0.5) * 0.12 : v)); i < 3; i++) { const up = 2.8 + j * 0.905, w = 2.44 * (cut[i + 1] - cut[i]), s = left + 2.44 * cut[i], landing = j % 3 === 2 && i !== 1; f.quad(s + 0.04, s + w - 0.02, up + 0.04, up + 0.85, 0.08, landing ? c("#cfc6ad") : (i + j) % 4 ? DIM : PANE, WINDOW - 0.5 - 0.49 * chance(1, j >> 1)); }
    f.slab(left - 0.4, right + 0.7, 2.4, 2.66, 1.3, c("#c9c3b0"), 0); f.quad(left - 0.1, right + 0.3, 0, 2.4, 0.04, WHITE); f.quad(left + 0.2, left + 1.5, 0, 2.2, 0.06, c("#2d4a86")); f.quad(left + 1.7, right + 0.1, 0, 2.2, 0.06, DIM, lit(1, 1));
    for (const s of [left - 1.1, left - 0.4]) for (const h1 of [0.55, 1]) b.tube([[...f.at(s, h1, 0.4), 0.025], [...f.at(s, h1, 2.6), 0.025]], c("#3b5d9b"), { sides: 5 });
    for (const d of [0.4, 1.5, 2.6]) for (const s of [left - 1.1, left - 0.4]) b.tube([[...f.at(s, 0, d), 0.025], [...f.at(s, 1, d), 0.025]], c("#3b5d9b"), { sides: 5 });
  }
  for (const [x, y] of [[984.5, 1099.6], [985.8, 1108]]) b.box(x, z + h + 0.9, -y, 0.9, 1.9, 1.7, c("#a98a5e"));
}

/** A bus shelter as it is from behind: a case with a poster at the north end, a ribbed panel, glass, and a red rail to perch on. */
function shelter(b, { x, y, f }, z) {
  const k = kit(b, x, y, z, f), GREY = c("#a9b0b3"), RIB = c("#bfc4c5"), RED_ = c("#c8303a"), DARK = c("#2b3034"), L = 2.15, D = 0.68, H = 2.3;
  for (const u of [-L, -0.75, 0.62, L]) k.box(u, H / 2, D, 0.09, H, 0.09, GREY);
  for (const u of [-L, L]) k.box(u, H / 2, -D * 0.55, 0.07, H, 0.07, GREY);
  // --- the back, from the south: open glass under and over a rail, the panel, and glass again by the poster.
  for (const [u0, u1] of [[0.62, L], [-L, -0.75]]) { const m = (u0 + u1) / 2, w = u1 - u0; for (const h of [0.2, 1.02, H - 0.06]) k.box(m, h, D, w, 0.075, 0.06, GREY); k.rod([u0 + 0.1, 1.9, D - 0.01], [u0 + 0.5, 1.3, D - 0.01], 0.004, WHITE, 3); }
  k.box(L, 1.02, 0.12, 0.06, 0.075, 1.1, GREY); k.box(L, 0.2, 0.12, 0.06, 0.075, 1.1, GREY);
  k.box(-0.07, 1.2, D + 0.02, 1.32, 2.12, 0.1, RIB);
  for (let i = 0; i < 12; i++) for (const d of [-1, 1]) k.box(-0.07, 0.24 + i * 0.075, D + 0.02 + d * 0.052, 1.3, 0.012, 0.006, GREY);
  // --- the case for posters, across the end, with nothing to sell in it.
  k.box(-L + 0.02, 1.16, 0.0, 0.18, 2.16, 1.24, DARK);
  for (const d of [-1, 1]) { const at = (v, h) => [-L + 0.02 + d * 0.094, h, v]; k.quad(at(-0.52, 0.34), at(0.52, 0.34), at(0.52, 2.04), at(-0.52, 2.04), c("#7c2f38"), -1); const out = (v, h) => [-L + 0.02 + d * 0.098, h, v]; k.quad(out(-0.52, 0.34), out(0.52, 0.34), out(0.52, 0.95), out(-0.52, 1.2), c("#c9913f"), -1); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, e = ((i + 1) / 14) * 6.283; k.tri(out(0.1, 1.5), out(0.1 + Math.cos(a) * 0.24, 1.5 + Math.sin(a) * 0.24), out(0.1 + Math.cos(e) * 0.24, 1.5 + Math.sin(e) * 0.24), c("#ecd9a8")); } }
  // --- the roof: a tube along the back, a thin sheet, and a red end with rounded corners.
  k.rod([-L - 0.45, H + 0.06, D + 0.12], [L + 0.45, H + 0.06, D + 0.12], 0.085, c("#868e92"), 10);
  k.box(0, H + 0.1, -0.25, 2 * L + 0.7, 0.05, 2 * D + 0.5, c("#959da0")); k.box(0, H + 0.06, -0.25, 2 * L + 0.5, 0.03, 2 * D + 0.36, WHITE, -1);
  for (const s of [-1, 1]) {
    const u = s * (L + 0.42), rim = Array.from({ length: 17 }, (_, i) => { const t = -1 + i / 8; return [t, 0.15 * Math.sqrt(Math.max(0, 1 - t ** 4))]; }), at = ([t, h], v = 1) => [u, H + 0.06 + h * v, -0.16 + t * 0.92];
    for (let i = 0; i < 16; i++) { k.quad(at(rim[i], -1), at(rim[i + 1], -1), at(rim[i + 1]), at(rim[i]), RED_, -1); k.quad(at(rim[i]), at(rim[i + 1]), [u - s * 0.3, H + 0.1, at(rim[i + 1])[2]], [u - s * 0.3, H + 0.1, at(rim[i])[2]], RED_); }
    const { boards: letters, width } = boards("BUS STOP", 0.13, { solid: 0.7, space: 0.12 }); for (const four of letters) k.quad(...four.map(([a, h]) => [u + s * 0.006, H + h, -0.16 - s * (a - width / 2)]), PALEST, -1);
  }
  k.rod([0.75, 0.62, D - 0.3], [L - 0.15, 0.62, D - 0.3], 0.05, RED_, 8); k.rod([-1.9, 0.62, D - 0.3], [-0.8, 0.62, D - 0.3], 0.05, RED_, 8);
  for (const u of [0.9, 1.9, -1.7, -1]) k.rod([u, 0.6, D - 0.3], [u, 0.5, D], 0.02, GREY, 5);
  // --- the flag, on a post of its own by the kerb.
  k.rod([1.2, -0.2, -2.2], [1.2, 3.1, -2.2], 0.045, STEEL, 8); k.box(1.2, 2.85, -2.2, 0.06, 0.5, 0.56, RED_); k.box(1.2, 1.6, -2.2, 0.05, 0.75, 0.3, PALEST);
  for (const s of [-1, 1]) { k.box(1.2 + s * 0.033, 2.85, -2.2, 0.004, 0.17, 0.5, PALEST); const { boards: letters, width } = boards("BUS", 0.11, { solid: 0.8, space: 0.12 }); for (const four of letters) k.quad(...four.map(([a, h]) => [1.2 + s * 0.037, 2.795 + h, -2.2 - s * (a - width / 2)]), c("#2b3a5c")); }
}

/** What is painted on the road: red along the kerbs, and slanting bars between two lines up the middle. */
function paint(b, { p }, ground) {
  const RED_ = c("#a8464a"), CHALK = c("#dcdcd6"), lengths = p.slice(1).map((q, i) => apart(p[i], q)), whole = lengths.reduce((s, l) => s + l, 0), up = [0, 1, 0];
  const on = (s, off) => { let i = 0; while (i < lengths.length - 1 && s > lengths[i]) s -= lengths[i++]; const [ax, ay] = p[i], [bx, by] = p[i + 1], l = lengths[i], x = ax + ((bx - ax) * s + (by - ay) * off) / l, y = ay + ((by - ay) * s - (bx - ax) * off) / l; return [x, ground(x, y) + 0.014, -y]; };
  const strip = (s0, s1, o0, o1, w, colour) => b.quad(on(s0, o0 - w / 2), on(s0, o0 + w / 2), on(s1, o1 + w / 2), on(s1, o1 - w / 2), colour, 0, up), y = (s) => -on(s, 0)[2];
  for (let s = 12; s < whole - 16; s += 2) {
    const at = y(s), i = Math.max(1, p.findIndex(([, y]) => y > at)), w = mix(p[i - 1][2], p[i][2], (at - p[i - 1][1]) / (p[i][1] - p[i - 1][1]));
    if (at > 1144 && at < 1182) continue; // the crossing has its own
    for (const side of [-1, 1]) for (const o of [0.3, 0.52]) strip(s, s + 2, side * (w / 2 - o), side * (w / 2 - o), 0.09, RED_);
    if (at < 1144) strip(s, s + 2, w / 2 - 2.6, w / 2 - 2.6, 0.13, CHALK);
    if (at > 1182 || (at < 1144 && at > 1108)) { for (const side of [-1, 1]) if (Math.floor(s / 2) % 3) strip(s, s + 2, side * 1.25, side * 1.25, 0.1, CHALK); if (Math.floor(s / 2) % 2) strip(s, s + 3.2, -1.15, 1.15, 0.13, CHALK); if (at > 1182) strip(s, s + 2, -4.4, -4.4, 0.13, CHALK); }
    else if (Math.floor(s / 2) % 3 === 0) strip(s, s + 2, -1, -1, 0.11, CHALK);
  }
}

export function createNorth(world, plate, casts, ground) {
  const { towers, fuel, flats: block, phone, shelters, road } = world.north, group = new THREE.Group(), material = solidMaterial(plate, { marks: MARKS }), at = (thing) => [thing, ground(thing.x, thing.y)];
  const far = builder();
  for (const { by, z, mast } of towers.at) tower(far, towers.ring.map(([x, y]) => [x + by[0], y + by[1]]), z - world.minH, { ...towers, mast });
  const low = (o) => ({ ...o, z: o.z - world.minH });
  station(far, { ...low(fuel), shop: low(fuel.shop), wall: low(fuel.wall) }, ground);
  flats(far, low(block));
  { const { parade: row } = world.north; parade(far, { ...low(row), wing: low(row.wing) }, ground); }
  hospital(far, world.north.hospital, ground);
  obelisk(far, world.north.obelisk, ground);
  kerb(far, world.north.kerb, ground);
  lawn(far, world.north.lawn, ground);
  group.add(new THREE.Mesh(far.geometry(), material));

  // What somebody on a bench could put a hand on takes the shade of the railings and of the bench.
  const near = builder();
  for (const one of shelters) shelter(near, ...at(one));
  telephone(near, ...at(phone.box));
  cabinet(near, ...at(phone.cabinet));
  { const [{ x, y, f }, z] = at(phone.plate), k = kit(near, x, y, z, f); k.box(0, 0.02, 0, 0.98, 0.05, 0.94, BLACK); k.box(0, 0.05, 0, 0.86, 0.012, 0.82, c("#4b545b")); }
  group.add(casts.add(new THREE.Mesh(near.geometry(), solidMaterial(plate, { near: true, settles: true, marks: LAMPS }))));
  const chalk = builder(), flat = solidMaterial(plate);
  Object.assign(flat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  paint(chalk, road, ground);
  group.add(new THREE.Mesh(chalk.geometry(), flat));
  for (const mesh of group.children) mesh.frustumCulled = false;
  return group;
}
