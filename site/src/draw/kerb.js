// The small things on the footways of the northern stretch: speed cameras, cabinets, the pillar box, a map on a post, and
// the painted bin by the flats. Each is found by its `k` in pipeline/north.mjs, and stands at x, y looking along `f`.
import { BLACK, c, chance, DIM, kit, PALEST, STEEL } from "./kit.js";

const YELLOW = c("#e3b62c"), RED = c("#b8303a"), DARK = c("#32383c");
const round = (b, x, y, z, rings, colour, sides = 14) => b.tube(rings.map(([h, r]) => [x, z + h, -y, r]), colour, { sides });

const DRAW = {
  camera(b, k) { k.box(0, 1.35, 0, 0.2, 2.9, 0.2, BLACK); k.box(0, 3.08, 0, 0.42, 0.62, 0.72, YELLOW); k.box(0, 3.42, 0.04, 0.5, 0.08, 0.84, YELLOW); k.box(0, 3.12, -0.37, 0.28, 0.34, 0.02, DARK); k.box(0.3, 2.92, -0.1, 0.24, 0.26, 0.3, YELLOW); },
  cabinet(b, k, { w, h, d, hex }) { const paint = c(hex); k.box(0, h / 2, 0, w, h, d, paint); k.box(0, h + 0.03, 0, w + 0.08, 0.07, d + 0.08, paint.clone().multiplyScalar(0.8)); k.box(0, 0.05, 0, w + 0.06, 0.12, d + 0.06, DIM); for (const s of w > 0.8 ? [-1, 1] : [0]) { k.box((s * w) / 4, h * 0.52, -d / 2 - 0.006, w / (w > 0.8 ? 2 : 1) - 0.08, h * 0.84, 0.012, paint.clone().multiplyScalar(1.1)); k.box((s * w) / 4 + 0.12, h * 0.55, -d / 2 - 0.02, 0.03, 0.12, 0.03, BLACK); } },
  pillar(b, k, { x, y }, z) { round(b, x, y, z, [[-0.1, 0.26], [0.16, 0.26]], BLACK); round(b, x, y, z, [[0.16, 0.235], [1.28, 0.235]], RED); round(b, x, y, z, [[1.28, 0.28], [1.36, 0.29], [1.42, 0.24], [1.5, 0.05]], RED); k.box(0, 1.14, -0.235, 0.3, 0.05, 0.03, BLACK); k.box(0, 0.9, -0.235, 0.17, 0.24, 0.02, PALEST); },
  map(b, k) { k.box(0, 1.1, 0, 0.62, 2.3, 0.12, DARK); k.box(0, 2.32, 0, 0.64, 0.18, 0.14, YELLOW); for (const s of [-1, 1]) { k.box(0, 1.35, s * 0.065, 0.5, 0.9, 0.012, c("#e6e4d6")); k.box(0.04, 1.42, s * 0.074, 0.3, 0.36, 0.012, c("#a9c08a")); k.box(-0.1, 1.2, s * 0.074, 0.2, 0.2, 0.014, c("#c9b06a")); } },
  // White with the black patches of a cow.
  cow(b, k) { const sides = [[0, -0.52, 1.25, 0], [0, 0.52, 1.25, 0], [-0.64, 0, 1.02, 1], [0.64, 0, 1.02, 1]]; k.box(0, 0.72, 0, 1.26, 1.08, 1.02, PALEST); k.box(0, 1.32, 0, 1.34, 0.12, 1.1, DARK); for (const u of [-0.5, 0.5]) for (const v of [-0.4, 0.4]) k.box(u, 0.09, v, 0.12, 0.18, 0.12, BLACK); sides.forEach(([x, d, wide, turned], n) => { for (let i = 0; i < 6; i++) { const u = (chance(i, n) - 0.5) * (wide - 0.42), h = 0.42 + chance(i, n + 5) * 0.62, w = 0.2 + chance(i, n + 9) * 0.24, t = 0.16 + chance(i, n + 13) * 0.22, at = (a) => (turned ? [x + Math.sign(x) * 0.004, h + Math.sin(a) * t * 0.5, u + Math.cos(a) * w * 0.6] : [u + Math.cos(a) * w * 0.6, h + Math.sin(a) * t * 0.5, d + Math.sign(d) * 0.004]); for (let j = 0; j < 9; j++) k.tri(turned ? [x + Math.sign(x) * 0.004, h, u] : [u, h, d + Math.sign(d) * 0.004], at((j / 9) * 6.283), at(((j + 1) / 9) * 6.283), DARK); } }); },
  wheelie(b, k) { k.box(0, 0.6, 0, 0.56, 0.9, 0.66, STEEL); k.box(0, 1.08, 0, 0.62, 0.08, 0.76, c("#7d878b")); },
  // Lights at the crossing, which stand at green: nothing in the game ever stops for them.
  lights(b, k) { k.box(0, 1.6, 0, 0.11, 3.3, 0.11, BLACK); k.box(0, 2.95, -0.1, 0.34, 0.98, 0.2, BLACK); k.box(0, 2.95, -0.02, 0.52, 1.16, 0.03, BLACK); [["#4a2626", 3.25], ["#4d4022", 2.95], ["#43d08a", 2.65]].forEach(([hex, h]) => { k.box(0, h, -0.205, 0.19, 0.19, 0.012, c(hex)); k.box(0, h + 0.12, -0.27, 0.24, 0.02, 0.16, BLACK); }); k.box(0.1, 1.15, 0.05, 0.2, 0.34, 0.16, YELLOW); k.box(0.17, 2.35, 0.1, 0.26, 0.42, 0.18, BLACK); },
  keep(b, k) { k.box(0, 0.5, 0, 0.36, 1.05, 0.24, PALEST); k.box(0, 0.52, -0.125, 0.3, 0.62, 0.012, YELLOW); k.box(0, 0.52, 0.125, 0.3, 0.62, 0.012, YELLOW); k.box(0, 0.06, 0, 0.42, 0.14, 0.3, BLACK); },
  drum(b, k, { x, y }, z) { round(b, x, y, z, [[0, 0.3], [0.86, 0.33], [0.9, 0.35], [0.94, 0.33]], c("#2f5140")); round(b, x, y, z, [[0.88, 0.32], [0.881, 0.01]], BLACK); },
  // Whoever comes out of the side road is asked to wait.
  yield(b, k) { k.box(0, 0.5, 0, 0.18, 1.3, 0.18, BLACK); k.box(0, 1.9, 0, 0.09, 3.6, 0.09, BLACK); const tri = (r, z, colour) => k.tri([-r * 0.87, 2.95 + r * 0.5, z], [r * 0.87, 2.95 + r * 0.5, z], [0, 2.95 - r, z], colour); tri(0.44, -0.06, RED); tri(0.29, -0.065, PALEST); tri(0.44, -0.055, STEEL); },
  cross(b, k) { const stone = c("#b9b19c"); k.box(0, 0.18, 0, 1.3, 0.36, 0.9, stone); k.box(0, 0.45, 0, 0.9, 0.24, 0.6, stone); k.box(0, 1.05, 0, 0.26, 1.1, 0.2, stone); k.box(0, 1.28, 0, 0.92, 0.28, 0.2, stone); },
};

export function kerb(b, list, ground) {
  for (const one of list) { const z = ground(one.x, one.y); DRAW[one.k](b, kit(b, one.x, one.y, z, one.f ?? 0), one, z); }
}
