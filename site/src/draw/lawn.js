// The lawns on the east side of the road, in front of the towers: paths of old slabs, hedges clipped square, the rim of
// the round flower bed, a stump, and a low brick wall along the footway.
import { face } from "./shopfronts.js";
import { c, chance, FOLIAGE, hedge, mix, SPECKLE } from "./kit.js";

const INK = c("#2a2d30"), YEW = c("#354230"), SLAB = c("#aaa694"), MOSS = c("#8a8f70"), BRICK = c("#6b5145");

/** Slabs of all sizes along a line, `wide` metres across, sunk in the grass and gone green. */
function path(b, { p, wide }, ground) {
  const up = [0, 1, 0];
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], at = (s, d) => { const x = ax + u[0] * s + u[1] * d, y = ay + u[1] * s - u[0] * d; return [x, ground(x, y) + 0.03, -y]; };
    for (let s = -0.2, row = 0; s < l; row++) { const e = Math.min(l + 0.2, s + 0.34 + 0.3 * chance(row, i)), cut = [-wide / 2, wide * (0.2 * chance(row, i + 3) - 0.26), wide * (0.2 * chance(row, i + 5) + 0.08), wide / 2]; for (let k = 0; k < 3; k++) { const w = () => (chance(s, k + row) - 0.5) * 0.1; b.quad(at(s + 0.02, cut[k] + 0.02 + w()), at(e - 0.02, cut[k] + 0.02 - w()), at(e - 0.02, cut[k + 1] - 0.02 + w()), at(s + 0.02, cut[k + 1] - 0.02), SLAB.clone().lerp(MOSS, chance(row, k + 7) * 0.9), 0, up); } s = e; }
  }
}

/** A low railing of black bars along a line, and what grows behind it: clumps of every height and green. */
function border(b, { line, deep }, ground) {
  const f = face(b, line, ground), GREENS = ["#4a5a35", "#5d6b3a", "#39462f", "#7a7440"];
  for (let s = 0.15; s < f.l; s += 0.15) f.quad(s - 0.011, s + 0.011, 0.05, 1.05, 0, INK); for (const h of [0.12, 0.95]) f.slab(0, f.l, h - 0.025, h + 0.025, 0.03, INK, -0.03);
  for (let s = 0; s < f.l; s += 2.4) f.slab(s - 0.035, s + 0.035, 0, 1.12, 0.035, INK, -0.035);
  for (let s = 0.6, i = 0; s < f.l - 0.8; i++) { const w = 0.8 + 1.3 * chance(i, 3); if (chance(i, 8) < 0.72) hedge(b, f, s, Math.min(f.l, s + w), -0.5 - chance(i, 1) * 0.7, -deep + chance(i, 2) * 0.6, 0, 0.7 + 0.85 * chance(i, 5), c(GREENS[i % 4])); s += w + 0.25 + chance(i, 6) * 1.2; }
}

export function lawn(b, { paths, yews, rim, stump, wall, borders, lavender }, ground) {
  for (const one of borders) border(b, one, ground);
  { const f = face(b, lavender, ground); for (let s = 0, i = 0; s < f.l; s += 1.05, i++) hedge(b, f, s, s + 1.2, 0.35 * chance(i, 1), -0.9 - 0.4 * chance(i, 2), 0, 0.42 + 0.25 * chance(i, 3), c(i % 2 ? "#85886e" : "#777d68")); }
  for (const one of paths) path(b, one, ground);
  for (const { line, deep, h } of yews) { const f = face(b, line, ground); hedge(b, f, 0, f.l, 0, -deep, -0.2, h, YEW); }
  { const { x, y, r, from, to } = rim, n = 14; for (let i = 0; i < n; i++) { const on = (t) => { const a = (mix(from, to, t) * Math.PI) / 180; return [x + Math.sin(a) * r, y + Math.cos(a) * r]; }, f = face(b, [...on((i + 1) / n), ...on(i / n)], ground); f.quad(0, f.l, -0.1, 0.5, 0, YEW, FOLIAGE); f.quad(f.l, 0, -0.1, 0.5, -0.45, YEW, FOLIAGE); b.quad(f.at(0, 0.5, 0), f.at(f.l, 0.5, 0), f.at(f.l, 0.5, -0.45), f.at(0, 0.5, -0.45), YEW); } }
  { const [x, y, r] = stump, g = ground(x, y), bark = c("#6d6152"); b.tube([[x, g - 0.2, -y, r * 1.7], [x, g + 0.08, -y, r * 1.3], [x, g + 0.35, -y, r]], bark, { sides: 11 }); b.tube([[x, g + 0.35, -y, r], [x, g + 0.351, -y, 0.01]], c("#a5977c"), { sides: 11 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; b.tube([[x + Math.cos(a) * r, g + 0.12, -y + Math.sin(a) * r, 0.1], [x + Math.cos(a) * r * 2.4, g - 0.04, -y + Math.sin(a) * r * 2.4, 0.04]], bark, { sides: 5 }); } }
  for (const line of wall) for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 6); for (let j = 0; j < n; j++) { const on = (t) => p.map((v, k) => mix(v, q[k], t)), f = face(b, [...on((j + 1) / n), ...on(j / n)], ground); f.quad(0, f.l, -0.3, 0.46, 0.12, BRICK, SPECKLE); f.quad(f.l, 0, -0.3, 0.46, -0.12, BRICK, SPECKLE); f.slab(0, f.l, 0.46, 0.54, 0.14, c("#7d6a5c"), -0.14); } }
}
