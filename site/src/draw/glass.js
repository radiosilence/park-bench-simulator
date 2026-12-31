// What a pub pours and what a cafe has under a glass dome: a pint, a half, a short, something soft, a packet of nuts, a bacon roll and a
// slice of cake. Each stands on the origin with as much of it `left` as there is, from 1 to 0. Nothing here can be seen through, so a glass is
// what is in it, with the rim, the foot and the light down its sides drawn over.
import * as THREE from "three";
import { chocolate, crispBag, cuppa } from "./fare.js";
import { paperCup } from "./coffee.js";
import { builder } from "./solids.js";

const c = (hex) => new THREE.Color(hex), move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), TAU = Math.PI * 2;
const PALE = c("#e6efec"), SHINE = c("#fbfdf8"), SOFT = c("#d3dcd8"), FROTH = c("#f6ecd2"), CARD = c("#f3efe4"), CRUST = c("#d9a45c"), BAKED = c("#b9763a"), CRUMB = c("#f3dfae"), BACON = c("#b8493c"), FAT = c("#f0c9b0"), LEMON = c("#efd24f"), ICE = c("#e3f0ee"), SAUCE = c("#7a2f1f");
/** Each glass: how tall it is and how wide at the foot and the rim, how high it is filled, and what with. */
const GLASSES = {
  pint: { h: 0.148, r0: 0.03, r1: 0.043, full: 0.138, on: "#c9762a", low: "#b0601f", froth: 0.013 },
  half: { h: 0.104, r0: 0.026, r1: 0.036, full: 0.096, on: "#c9762a", low: "#b0601f", froth: 0.011 },
  short: { h: 0.082, r0: 0.032, r1: 0.037, full: 0.034, on: "#c98a3a", low: "#b87a30", ice: 2 },
  soda: { h: 0.138, r0: 0.028, r1: 0.035, full: 0.118, on: "#5a2c1c", low: "#4a2318", ice: 3, slice: 1 },
};
/** The rim that a mouth goes to. */
export const lipOf = (kind) => (GLASSES[kind] ? [0, GLASSES[kind].h, GLASSES[kind].r1 * 0.94] : null);
/** How wide round the middle a glass is, for a hand, and how high it is held. */
export const gripOf = (kind) => { const { h, r0, r1 } = GLASSES[kind]; return { r: (r0 + r1) / 2 + 0.001, up: h * 0.5 }; };

/** A glass with something in it, or a plastic one if it is `soft`. */
export function poured(b, kind, at = new THREE.Matrix4(), { left = 1, soft = false } = {}) {
  const { h, r0, r1, full, on, low, froth = 0, ice = 0, slice } = GLASSES[kind], wide = (y) => r0 + (r1 - r0) * (y / h), foot = soft ? 0.004 : 0.009, top = foot + (full - foot) * left, rim = soft ? CARD : PALE;
  const turned = (profile, colour, n = 26) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), n), colour, at);
  const wall = 0.0022, clear = top + (left > 0.02 ? froth * Math.min(1, left * 4) : 0);
  turned([[0, 0], [r0, 0], [wide(foot), foot], [0, foot]], soft ? SOFT : PALE);
  if (left > 0.02) {
    turned([[0, foot], [wide(foot) - wall, foot], [wide(foot + (top - foot) * 0.4) - wall, foot + (top - foot) * 0.4]], c(low));
    turned([[wide(foot + (top - foot) * 0.4) - wall, foot + (top - foot) * 0.4], [wide(top) - wall, top], [0, top]], c(on));
    if (froth) turned([[wide(top) - wall, top], [wide(clear) - wall, clear], [0, clear]], FROTH);
  }
  // The lace that each mouthful leaves, and the empty part of the glass as a rim and the light on it.
  if (froth) for (const k of [0.3, 0.6, 0.85]) if (left < k - 0.06 && left > 0.02) { const y = foot + (full - foot) * k; turned([[wide(y) - wall, y], [wide(y + 0.003) - wall, y + 0.003]], FROTH, 14); }
  turned([[r1 - 0.0028, h - 0.002], [r1 - 0.0014, h], [r1, h - 0.002], [wide(h - 0.007), h - 0.007], [r1 - 0.0028, h - 0.002]], rim);
  for (const [a, much] of [[0.5, 0.2], [0.95, 0.07], [2.9, 0.12], [4.6, 0.09]]) {
    const y0 = foot, y1 = h - 0.004, p = (t, y) => new THREE.Vector3(Math.sin(t) * (wide(y) + 0.0004), y, Math.cos(t) * (wide(y) + 0.0004)).applyMatrix4(at).toArray();
    b.quad(p(a, y0), p(a + much, y0), p(a + much, y1), p(a, y1), soft ? CARD : SHINE);
  }
  for (let i = 0; i < ice; i++) if (left > 0.15) b.add(new THREE.BoxGeometry(0.019, 0.019, 0.019), ICE, at.clone().multiply(move(Math.cos(i * 2.3) * 0.013, top - 0.004 + (i % 2) * 0.006, Math.sin(i * 2.3) * 0.013)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.4 + i, i * 1.7, 0.3))));
  if (slice) b.add(new THREE.CylinderGeometry(0.019, 0.019, 0.004, 16).rotateX(Math.PI / 2), LEMON, at.clone().multiply(move(r1 * 0.8, h - 0.004, 0.004)));
}

/** A packet of nuts, standing up. */
export const nutsBag = (b, at = new THREE.Matrix4(), { open = false } = {}) => crispBag(b, at.clone().multiply(new THREE.Matrix4().makeScale(0.66, 0.66, 0.8)), { on: "#a8372c", band: "#f0c23a", plain: true, open });
/** A few of them, as they lie in a hand. */
export function nut(b, at = new THREE.Matrix4()) { for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry(0.0072, 8, 6).scale(1.35, 0.9, 0.9), i % 2 ? CRUST : BAKED, at.clone().multiply(move((i % 2) * 0.012 - 0.006, Math.floor(i / 2) * 0.009, (i % 3) * 0.004)).multiply(new THREE.Matrix4().makeRotationZ(i))); }

/** A soft white roll with bacon in it, on its paper, bitten in from the right. */
export function roll(b, at = new THREE.Matrix4(), { left = 1, paper = true } = {}) {
  if (paper) { b.add(new THREE.BoxGeometry(0.17, 0.002, 0.15), CARD, at.clone().multiply(move(0, 0.001, 0))); b.add(new THREE.BoxGeometry(0.03, 0.0022, 0.15), c("#dfe6df"), at.clone().multiply(move(-0.05, 0.0012, 0))); }
  if (left < 0.04) return;
  const n = 14, r = 0.052, to = -r + 2 * r * left, half = (x) => Math.sqrt(Math.max(0, r * r - x * x));
  // Slices across it, so that it can stop anywhere.
  for (const [y0, y1, grow, colour] of [[0.004, 0.022, 0, CRUMB], [0.0215, 0.0265, 0.005, BACON], [0.0265, 0.0285, 0.003, FAT], [0.0285, 0.032, 0.002, SAUCE], [0.032, 0.054, 0, CRUST]]) for (let i = 0; i < n; i++) {
    const x0 = -r + (2 * r * i) / n, x1 = Math.min(to, x0 + (2 * r) / n); if (x1 <= x0) break;
    const mid = (x0 + x1) / 2, w = half(mid) + grow, dome = colour === CRUST ? 0.45 + 0.55 * (half(mid) / r) : 1;
    b.add(new THREE.BoxGeometry(x1 - x0, (y1 - y0) * dome, w * 2), colour, at.clone().multiply(move(mid, y0 + ((y1 - y0) * dome) / 2, 0)));
    if (colour === CRUST) b.add(new THREE.BoxGeometry(x1 - x0, 0.004, w * 1.4), BAKED, at.clone().multiply(move(mid, y0 + (y1 - y0) * dome, 0)));
  }
}

/** A slice of lemon cake on a napkin, eaten from the thin end. */
export function cake(b, at = new THREE.Matrix4(), { left = 1, paper = true } = {}) {
  if (paper) b.add(new THREE.BoxGeometry(0.13, 0.002, 0.13).rotateY(0.5), CARD, at.clone().multiply(move(0, 0.001, 0)));
  if (left < 0.04) return;
  const x1 = 0.055, x0 = x1 - 0.11 * left, wide = (x) => 0.012 + ((x + 0.055) / 0.11) * 0.028, put = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(at).toArray();
  for (const [y0, y1, colour] of [[0.003, 0.021, CRUMB], [0.021, 0.026, LEMON], [0.026, 0.044, CRUMB], [0.044, 0.051, CARD]]) {
    for (const s of [-1, 1]) b.quad(put(x0, y0, s * wide(x0)), put(x1, y0, s * wide(x1)), put(x1, y1, s * wide(x1)), put(x0, y1, s * wide(x0)), colour);
    for (const x of [x0, x1]) b.quad(put(x, y0, -wide(x)), put(x, y0, wide(x)), put(x, y1, wide(x)), put(x, y1, -wide(x)), x === x1 ? BAKED : colour);
    b.quad(put(x0, y1, -wide(x0)), put(x1, y1, -wide(x1)), put(x1, y1, wide(x1)), put(x0, y1, wide(x0)), colour);
  }
}

/** What goes along to a bench from there, as it is at one end or the other of being had. The glasses are plastic ones by then, and what is eaten is on its paper, or in the hand without. */
export const SERVED = ["pint", "half", "short", "soda", "nuts", "roll", "cake"];
const taken = new Map(), TILTED = new THREE.Matrix4().makeTranslation(0, 0.004, -0.008).multiply(new THREE.Matrix4().makeRotationX(0.5));
export function takenOut(kind, left, held = false) {
  const n = Math.ceil(left * 8 - 1e-6) / 8, key = `${kind} ${kind === "nuts" ? 0 : n} ${held}`;
  if (!taken.has(key)) {
    const b = builder();
    if (GLASSES[kind]) poured(b, kind, new THREE.Matrix4(), { left: n, soft: true });
    else if (kind === "nuts") { if (held) nut(b, move(0, 0.042, 0)); else nutsBag(b, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.16, 0.3, 0)), { open: true }); }
    else (kind === "roll" ? roll : cake)(b, held ? TILTED : new THREE.Matrix4(), { left: held ? Math.max(0.2, n) : n, paper: !held });
    taken.set(key, b.geometry());
  }
  return taken.get(key);
}

/** Anything from the pub or the cafe as it stands in front of somebody. */
export function serving(b, kind, { left = 1, at = new THREE.Matrix4() } = {}) {
  if (GLASSES[kind]) poured(b, kind, at, { left });
  else if (kind === "nuts") nutsBag(b, at, { open: left < 1 });
  else if (kind === "crisps") crispBag(b, at, { open: left < 1 });
  else if (kind === "roll") roll(b, at, { left });
  else if (kind === "cake") cake(b, at, { left });
  else if (kind === "coffee") paperCup(b, at);
  else if (kind === "cuppa") cuppa(b, at, 0.08 * left);
  else if (kind === "choc") chocolate(b, at);
}
