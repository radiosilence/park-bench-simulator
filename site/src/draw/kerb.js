// The small things on the footways of the northern stretch that are found nowhere else on the road: a map on a post, the
// painted bin by the flats, pale bollards. Each is found by its `k` in pipeline/north.mjs, and stands at x, y looking along
// `f`. What the whole road has, such as cabinets and cameras, is drawn by street.js.
import { BLACK, c, chance, kit, PALEST, STEEL } from "./kit.js";
import { KINDS, standing } from "./street.js";

const YELLOW = c("#e3b62c"), RED = c("#b8303a"), DARK = c("#32383c");
const round = (b, x, y, z, rings, colour, sides = 14) => b.tube(rings.map(([h, r]) => [x, z + h, -y, r]), colour, { sides });

const DRAW = {
  map(b, k) { k.box(0, 1.1, 0, 0.62, 2.3, 0.12, DARK); k.box(0, 2.32, 0, 0.64, 0.18, 0.14, YELLOW); for (const s of [-1, 1]) { k.box(0, 1.35, s * 0.065, 0.5, 0.9, 0.012, c("#e6e4d6")); k.box(0.04, 1.42, s * 0.074, 0.3, 0.36, 0.012, c("#a9c08a")); k.box(-0.1, 1.2, s * 0.074, 0.2, 0.2, 0.014, c("#c9b06a")); } },
  // White with the black patches of a cow.
  cow(b, k) { const sides = [[0, -0.52, 1.25, 0], [0, 0.52, 1.25, 0], [-0.64, 0, 1.02, 1], [0.64, 0, 1.02, 1]]; k.box(0, 0.72, 0, 1.26, 1.08, 1.02, PALEST); k.box(0, 1.32, 0, 1.34, 0.12, 1.1, DARK); for (const u of [-0.5, 0.5]) for (const v of [-0.4, 0.4]) k.box(u, 0.09, v, 0.12, 0.18, 0.12, BLACK); sides.forEach(([x, d, wide, turned], n) => { for (let i = 0; i < 6; i++) { const u = (chance(i, n) - 0.5) * (wide - 0.42), h = 0.42 + chance(i, n + 5) * 0.62, w = 0.2 + chance(i, n + 9) * 0.24, t = 0.16 + chance(i, n + 13) * 0.22, at = (a) => (turned ? [x + Math.sign(x) * 0.004, h + Math.sin(a) * t * 0.5, u + Math.cos(a) * w * 0.6] : [u + Math.cos(a) * w * 0.6, h + Math.sin(a) * t * 0.5, d + Math.sign(d) * 0.004]); for (let j = 0; j < 9; j++) k.tri(turned ? [x + Math.sign(x) * 0.004, h, u] : [u, h, d + Math.sign(d) * 0.004], at((j / 9) * 6.283), at(((j + 1) / 9) * 6.283), DARK); } }); },
  keep(b, k) { k.box(0, 0.5, 0, 0.36, 1.05, 0.24, PALEST); k.box(0, 0.52, -0.125, 0.3, 0.62, 0.012, YELLOW); k.box(0, 0.52, 0.125, 0.3, 0.62, 0.012, YELLOW); k.box(0, 0.06, 0, 0.42, 0.14, 0.3, BLACK); },
  drum(b, k, { x, y }, z) { round(b, x, y, z, [[0, 0.3], [0.86, 0.33], [0.9, 0.35], [0.94, 0.33]], c("#2f5140")); round(b, x, y, z, [[0.88, 0.32], [0.881, 0.01]], BLACK); },
  // Whoever comes out of the side road is asked to wait.
  yield(b, k) { k.box(0, 0.5, 0, 0.18, 1.3, 0.18, BLACK); k.box(0, 1.9, 0, 0.09, 3.6, 0.09, BLACK); const tri = (r, z, colour) => k.tri([-r * 0.87, 2.95 + r * 0.5, z], [r * 0.87, 2.95 + r * 0.5, z], [0, 2.95 - r, z], colour); tri(0.44, -0.06, RED); tri(0.29, -0.065, PALEST); tri(0.44, -0.055, STEEL); },
  cross(b, k) { const stone = c("#b9b19c"); k.box(0, 0.18, 0, 1.3, 0.36, 0.9, stone); k.box(0, 0.45, 0, 0.9, 0.24, 0.6, stone); k.box(0, 1.05, 0, 0.26, 1.1, 0.2, stone); k.box(0, 1.28, 0, 0.92, 0.28, 0.2, stone); },
};

export function kerb(b, list, ground) {
  for (const one of list) { const z = ground(one.x, one.y); if (DRAW[one.k]) DRAW[one.k](b, kit(b, one.x, one.y, z, one.f ?? 0), one, z); else KINDS[one.k](b, standing(one, z), one); }
}
