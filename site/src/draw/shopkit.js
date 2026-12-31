// What the insides of the shops have in common: the floor they are laid out on, whoever works there, and the inner side of the front.
// Everything is in metres along the front from its left, up from the pavement and out from the wall, so that less than nothing is indoors.
import * as THREE from "three";
import { dressFace, drawFace, FACE_BONES } from "./people.js";

const c = (hex) => new THREE.Color(hex);
export const FLOOR = 0.14, EYES = 1.6; // of the floor, and of whoever is served over it
export const boxer = (b) => (x0, x1, y0, y1, z0, z1, colour, base) => b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, Math.abs(z1 - z0), colour, base);
export const trimOf = (shop) => shop.trim ?? shop.front;
/** Cream on a dark colour, and nearly black on a light one. */
export const inkOn = (hex) => { const { r, g, b } = c(hex); return r * 0.3 + g * 0.6 + b * 0.1 > 0.5 ? "#26292c" : "#f3efe4"; };

/** Somebody at work. `dress` puts on what they wear for it, and `draw` what they have on their head. */
export const staffOf = ({ manner, head, ...look }, { dress, draw } = {}) => ({
  coat: "#e9e2cf", shoes: "#2b3238", skirt: 0.84, short: true, open: false, extra: FACE_BONES, ...look,
  manner: { speed: 1.35, cycle: 1.0, arms: 0.3, tall: 1, lean: 0.02, curious: 0.5, ...manner }, head: { ...head, moves: true, draw: draw ?? head?.draw },
  dress(s, p) { dress?.(s, p, manner?.build ?? 1); dressFace(s, look); },
  things: () => ({ glad: 0 }),
  carry(b, dt, { smiles = 0.4 }, t) { t.glad += (smiles - t.glad) * Math.min(1, dt * 5); drawFace(b, t.glad); },
});

/** The inner side of a front `l` metres wide, from `L` to `R`: under the windows, over them up to `high`, a ledge along the bottom of the glass, and the door standing open. */
export function lining(b, shop, l, L, R, high, flat = null) {
  const box = boxer(b), STEEL = c("#b4bbb9"), { panes, sill } = shop, door = shop.door.pane, w = (l - 0.4) / panes, on = c("#d9d2c2"), part = (x0, x1, ...more) => { x0 = Math.max(L, x0); x1 = Math.min(R, x1); if (x1 - x0 > 0.01) box(x0, x1, ...more); };
  part(L, R, 2.22, high, -0.02, 0.05, on); part(0, 0.2, FLOOR, 2.22, -0.02, 0.05, on); part(l - 0.2, l, FLOOR, 2.22, -0.02, 0.05, on); part(L, R, -0.2, FLOOR, 0, 0.12, c("#8d8a82"));
  for (let i = 0; i < panes; i++) if (i !== door) { part(0.2 + i * w, 0.2 + (i + 1) * w, FLOOR, sill, -0.02, 0.05, on); part(0.2 + i * w, 0.2 + (i + 1) * w, sill, sill + 0.03, -0.24, 0.05, STEEL); }
  // The door is at right angles to the front, or flat against the window beside it where it would stand before whoever is served.
  const x = 0.2 + door * w + 0.05, long = w - 0.1, rail = c(shop.front).lerp(c("#ffffff"), 0.16), leaf = (s0, s1, y0, y1, d0, d1, colour) => (flat ?? x > 1.8 ? box(x - s1, x - s0, y0, y1, -0.26 - d0, -0.26 - d1, colour) : box(x + d0, x + d1, y0, y1, -s1, -s0, colour));
  for (const [y0, y1] of [[FLOOR + 0.02, 0.36], [1.7, 1.79]]) leaf(0.02, long, y0, y1, 0, 0.05, rail);
  for (const s of [0.07, long - 0.05]) leaf(s - 0.05, s + 0.05, FLOOR + 0.02, 1.79, 0, 0.05, rail);
  leaf(long - 0.07, long - 0.02, 0.95, 1.3, 0.05, 0.08, STEEL);
}
