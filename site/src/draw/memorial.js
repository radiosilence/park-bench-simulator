// The war memorial on the lawn across the road from the telephone box: an obelisk of pale stone on three round steps, two
// pillars where the path to it leaves the footway, and a low wall of dark brick on either side of them. Nothing is written on it.
import { face } from "./shopfronts.js";
import { c, chance, kit, SPECKLE } from "./kit.js";

const STONE = c("#c9c3b1"), LIGHT = c("#d6d1c1"), JOINT = c("#a29c8b"), BRONZE = c("#6f9c86"), POPPY = c("#b92832");

/** A square block that may lean in as it goes up. */
const block = (k, w0, w1, h0, h1, colour, x = 0, z = 0) => {
  const [a, e] = [w0 / 2, w1 / 2], at = (w, h) => [[x - w, h, z - w], [x + w, h, z - w], [x + w, h, z + w], [x - w, h, z + w]], low = at(a, h0), high = at(e, h1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(low[j], low[i], high[i], high[j], i % 2 ? colour : colour.clone().multiplyScalar(1.03)); }
  k.quad(high[3], high[2], high[1], high[0], colour);
};

export function memorial(b, { x, y, f, size, pillars, wall, paving }, ground) {
  const z = ground(x, y), k = kit(b, x, y, z, f, size);
  for (let i = 0; i < 3; i++) b.tube([[x, z - 0.3, -y, size * (3.05 - i * 0.42)], [x, z + size * 0.17 * (i + 1), -y, size * (3.05 - i * 0.42)], [x, z + size * 0.17 * (i + 1) + 0.001, -y, 0.01]], i % 2 ? STONE : LIGHT, { sides: 40 });
  block(k, 2.55, 2.5, 0.5, 0.82, LIGHT); block(k, 2.3, 2.26, 0.82, 2.75, STONE); block(k, 2.45, 2.62, 2.75, 2.88, LIGHT); block(k, 2.66, 2.66, 2.88, 3.02, LIGHT); block(k, 2.6, 2.3, 3.02, 3.16, STONE);
  // Rough corners to the base, and a plain panel on each face between them.
  k.round((at) => {
    const q = (u0, u1, h0, h1, d, colour) => b.quad(at(u0, h0, d), at(u1, h0, d), at(u1, h1, d), at(u0, h1, d), colour);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = i % 2 ? 0.42 : 0.52, u = s * 1.14; q(Math.min(u, u - s * w), Math.max(u, u - s * w), 0.86 + i * 0.31, 1.14 + i * 0.31, 1.175 + chance(i, s) * 0.02, i % 2 ? LIGHT : STONE.clone().multiplyScalar(0.93)); }
    q(-0.56, 0.56, 0.95, 2.1, 1.16, JOINT); q(-0.53, 0.53, 0.98, 2.07, 1.17, LIGHT); q(-0.53, 0.53, 1.5, 1.51, 1.175, JOINT);
    b.tri(at(-0.72, 2.9, 1.36), at(0.72, 2.9, 1.36), at(0, 3.32, 1.3), LIGHT); q(-0.3, 0.3, 2.3, 2.74, 1.18, LIGHT); q(-0.2, 0.2, 2.36, 2.68, 1.2, STONE);
  });
  block(k, 2.1, 1.72, 3.16, 3.62, STONE);
  const foot = 3.62, head = 8.55, wide = (h) => 1.72 - ((h - foot) / (head - foot)) * 0.52;
  for (let i = 0; i < 9; i++) { const h0 = foot + (i * (head - foot)) / 9, h1 = h0 + (head - foot) / 9; block(k, wide(h0), wide(h1), h0 + 0.02, h1, i % 2 ? STONE : LIGHT); block(k, wide(h0) - 0.012, wide(h0) - 0.012, h0, h0 + 0.02, JOINT); }
  block(k, 1.2, 1.18, 8.55, 8.95, STONE); block(k, 1.1, 1.06, 8.95, 9.2, LIGHT); block(k, 1.06, 0.12, 9.2, 9.42, LIGHT);
  k.round((at) => { for (let i = 0; i < 9; i++) b.quad(at(-0.5 + i * 0.115, 8.6, 0.6), at(-0.45 + i * 0.115, 8.6, 0.6), at(-0.45 + i * 0.115, 8.9, 0.597), at(-0.5 + i * 0.115, 8.9, 0.597), JOINT); });
  // Wreaths laid along the front and one side of the steps.
  for (const [u, d, turn] of [[-0.95, -1.5, 0], [-0.48, -1.5, 0], [0, -1.52, 0], [0.5, -1.5, 0], [0.97, -1.5, 0], [-1.5, -0.6, 1], [-1.5, 0, 1]]) { const ring = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 6.283, r = 0.2, s = Math.cos(a) * r, h = 0.76 + Math.sin(a) * r; return [...k.at(turn ? [u + Math.sin(a) * 0.05, h, d + s] : [u + s, h, d + Math.sin(a) * 0.05]), 0.055]; }); b.tube(ring, POPPY.clone().multiplyScalar(0.9 + chance(u, d) * 0.2), { sides: 5 }); }

  for (const [px, py] of pillars) { const g = ground(px, py), p = kit(b, px, py, g, f); block(p, 0.92, 0.88, -0.3, 0.55, STONE); block(p, 0.88, 0.72, 0.55, 0.68, LIGHT); block(p, 0.7, 0.5, 0.68, 2.25, LIGHT); block(p, 0.62, 0.62, 2.25, 2.62, LIGHT); block(p, 0.56, 0.3, 2.62, 2.78, BRONZE); block(p, 0.28, 0.24, 2.78, 2.95, BRONZE); p.round((at) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, e = ((i + 1) / 10) * 6.283; b.tri(at(0, 2.42, 0.32), at(Math.cos(a) * 0.17, 2.42 + Math.sin(a) * 0.17, 0.32), at(Math.cos(e) * 0.17, 2.42 + Math.sin(e) * 0.17, 0.32), BRONZE); } }); }
  for (const line of wall) for (let i = 0; i + 1 < line.length; i++) { const g = face(b, [...line[i], ...line[i + 1]], ground), n = Math.ceil(g.l / 6); for (let j = 0; j < n; j++) { const on = (u) => line[i].map((v, a) => v + (line[i + 1][a] - v) * u), w = face(b, [...on((j + 1) / n), ...on(j / n)], ground); w.slab(0, w.l, -0.3, 0.42, 0.12, c("#5d4a42"), -0.12, SPECKLE); w.slab(0, w.l, 0.42, 0.5, 0.15, c("#6d5a50"), -0.15); w.quad(w.l, 0, -0.3, 0.42, -0.12, c("#5d4a42"), SPECKLE); } }
  for (const { p, h } of paving.slabs) { const [x0, y0, x1, y1] = p, g = ground((x0 + x1) / 2, (y0 + y1) / 2); b.box((x0 + x1) / 2, g + h / 2, -(y0 + y1) / 2, x1 - x0, h, y1 - y0, c("#aaa9a2")); }
}
