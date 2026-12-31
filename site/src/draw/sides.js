import * as THREE from "three";
import { builder } from "./solids.js";
import { face } from "./shopfronts.js";
import { solidMaterial } from "./plate.js";
import { BLACK, c, chance, DARKER, lit, MARKS, PALEST, PANE, SHADED, STEEL, WHITE } from "./kit.js";
import { ROOMS_GLSL } from "./windows.js";

const PIPE = c("#3a4247"), SILL = c("#cfc6b2"), BRICKED = c("#8a7464"), GRATE = c("#6d675c"), LAMP = c("#e9dcb0");

/** What is on a wall, each by its name in `scene.sides`: metres along the wall, and up it. */
const ON = {
  /** Two panes one over the other in a white frame, or one with a bar down the middle. */
  sash(f, s, h, own) { pane(f, s, h, 0.95, 1.5, own); f.quad(s - 0.42, s + 0.42, h + 0.72, h + 0.79, 0.07, WHITE); },
  plain(f, s, h, own) { pane(f, s, h, 1.3, 1.25, own); f.quad(s + 0.1, s + 0.17, h + 0.06, h + 1.19, 0.07, WHITE); },
  /** The window of a bathroom, which nobody can see through. */
  small(f, s, h, own) { pane(f, s, h + 0.55, 0.6, 0.85, own, PALEST); },
  /** A window that has been filled in, with its sill left. */
  bricked(f, s, h) { f.quad(s - 0.5, s + 0.5, h, h + 1.5, 0.015, BRICKED); f.slab(s - 0.6, s + 0.6, h - 0.12, h, 0.1, SILL, 0); },
  door(f, s, h, own, colour = "#46525e") { f.quad(s - 0.56, s + 0.56, -0.3, 2.2, 0.03, SHADED); f.quad(s - 0.46, s + 0.46, -0.3, 2.1, 0.05, c(colour)); f.quad(s + 0.32, s + 0.38, 0.95, 1.12, 0.07, STEEL); f.slab(s - 0.7, s + 0.7, -0.3, 0.06, 0.32, GRATE, 0); },
  shutter(f, s) { f.quad(s - 1.7, s + 1.7, -0.3, 3.1, 0.03, SHADED); for (let k = 0; k < 10; k++) f.quad(s - 1.55, s + 1.55, k * 0.295, k * 0.295 + 0.25, 0.05, STEEL); f.slab(s - 1.75, s + 1.75, 2.95, 3.25, 0.28, DARKER, 0); },
  light(f, s, h) { f.slab(s - 0.15, s + 0.15, h, h + 0.17, 0.12, LAMP, 0, -1); },
  meter(f, s, h) { f.slab(s - 0.28, s + 0.28, h, h + 0.65, 0.14, SHADED, 0); f.quad(s - 0.23, s + 0.23, h + 0.05, h + 0.6, 0.15, PALEST); },
  vent(f, s, h) { f.quad(s - 0.17, s + 0.17, h, h + 0.17, 0.03, GRATE); for (const k of [0.04, 0.1]) f.quad(s - 0.14, s + 0.14, h + k, h + k + 0.025, 0.04, BLACK); },
  brick(f, s, h) { f.quad(s - 0.11, s + 0.11, h, h + 0.075, 0.02, BLACK); },
  pipe(f, s, h, own, to) { f.slab(s - 0.05, s + 0.05, h - 0.2, to, 0.12, PIPE, 0.03); f.slab(s - 0.16, s + 0.16, to - 0.05, to + 0.25, 0.2, PIPE, 0); for (let k = h + 1.4; k < to - 0.5; k += 1.9) f.slab(s - 0.09, s + 0.09, k, k + 0.07, 0.13, PIPE, 0); },
  dish(f, s, h) { f.slab(s - 0.02, s + 0.02, h - 0.3, h, 0.26, BLACK, 0); const n = 10, at = (i) => { const a = (i / n) * Math.PI * 2; return f.at(s + Math.cos(a) * 0.3 + 0.06 * Math.sin(a), h + Math.sin(a) * 0.3, 0.3 - 0.1 * Math.cos(a)); }; for (let i = 0; i < n; i++) f.b.tri(f.at(s, h, 0.24), at(i), at(i + 1), SHADED); },
  unit(f, s, h) { f.slab(s - 0.42, s + 0.42, h, h + 0.6, 0.36, SHADED, 0.06); const n = 10, at = (i, r) => { const a = (i / n) * Math.PI * 2; return f.at(s - 0.1 + Math.cos(a) * r, h + 0.3 + Math.sin(a) * r, 0.37); }; for (let i = 0; i < n; i++) f.b.tri(f.at(s - 0.1, h + 0.3, 0.37), at(i, 0.23), at(i + 1, 0.23), DARKER); f.slab(s - 0.4, s + 0.4, h - 0.06, h, 0.4, BLACK, 0); },
  alarm(f, s, h) { f.slab(s - 0.16, s + 0.16, h, h + 0.32, 0.1, c("#d9b43a"), 0); },
};
function pane(f, s, h, wide, tall, own, glass = PANE) {
  f.quad(s - wide / 2 - 0.05, s + wide / 2 + 0.05, h - 0.02, h + tall + 0.05, 0.03, WHITE);
  f.quad(s - wide / 2 + 0.03, s + wide / 2 - 0.03, h + 0.06, h + tall - 0.03, 0.05, glass, lit(own, s + h));
  f.slab(s - wide / 2 - 0.14, s + wide / 2 + 0.14, h - 0.13, h - 0.02, 0.14, SILL, 0);
}

/** The sides and backs of buildings that would be bare, from `scene.sides`. */
export function createSides(world, plate) {
  const b = builder();
  for (const { wall, z, band, on } of world.sides) {
    const f = { ...face(b, wall, () => z - world.minH), b }, own = chance(wall[0], wall[1]);
    if (band) f.slab(band[0], band[1], band[2], band[2] + 0.14, 0.05, SILL, 0);
    for (const [k, s, h, more] of on) ON[k](f, s, h, own, more);
  }
  const mesh = new THREE.Mesh(b.geometry(), solidMaterial(plate, { marks: MARKS, head: ROOMS_GLSL }));
  mesh.frustumCulled = false;
  return mesh;
}
