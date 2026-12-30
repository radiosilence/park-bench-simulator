// What comes over a counter: wings and chips in a box, a burger in its paper and a can of pop. The same shapes stand on the
// counter, beside whoever is on a bench and in the hand. The names on them are nobody's.
import * as THREE from "three";
import { builder } from "./solids.js";
import { boards } from "./letters.js";

const c = (hex) => new THREE.Color(hex), v2 = (x, y) => new THREE.Vector2(x, y), move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const RED = c("#c8302a"), CARD = c("#f3efe4"), SHADE = c("#d9d3c4"), CRUST = c("#d9a45c"), CRISP = c("#c9762f"), DARK = c("#9a4f24"), CHIP = c("#f0c86a"), CHEESE = c("#f0b93a"), LEAF = c("#6f9f42"), MEAT = c("#5f3626"), TIN = c("#c9cdc6"), CHERRY = c("#a8234a"), CREAM = c("#f6e9c8"), HOLE = c("#5c6a70");
const BOX = { wide: 0.17, deep: 0.115, high: 0.05 }, POP = { r: 0.033, h: 0.116 };
/** The lid of the can of pop, from the middle of its foot. */
export const POP_LIP = [0, POP.h, POP.r * 0.86];

/** One piece of chicken with its thick end at the origin and the bone along +x. */
export function wing(b, at = new THREE.Matrix4(), k = 0) {
  b.add(new THREE.SphereGeometry(1, 10, 8), k % 2 ? DARK : CRISP, at.clone().multiply(new THREE.Matrix4().makeScale(0.024, 0.0165, 0.019)));
  b.add(new THREE.CylinderGeometry(0.0075, 0.014, 0.034, 9).rotateZ(-Math.PI / 2), k % 2 ? CRISP : DARK, at.clone().multiply(move(0.03, 0.001, 0)));
  b.add(new THREE.SphereGeometry(0.0085, 8, 6), CRUST, at.clone().multiply(move(0.049, 0.002, 0)));
}
const HEAP = [[-0.045, 0, 0.4], [0.0, 0.012, 2.5], [-0.05, -0.028, -1.2], [-0.015, 0.014, -0.6], [-0.03, -0.004, 2.5]], CHIPS = Array.from({ length: 16 }, (_, i) => { const v = (n) => { const s = Math.sin((i + 1) * n) * 43758.5; return s - Math.floor(s); }; return [0.05 + (v(12.9) - 0.5) * 0.035, 0.024 + (i / 16) * 0.024, (v(78.2) - 0.5) * 0.072, (v(37.7) - 0.5) * 1.5, (v(9.3) - 0.5) * 0.5]; });
/** The box, in parts: the card, and what is in it from the bottom up, so that it can be got through, or all of it `into` one builder. */
export function wingsBox({ shut = false, into = null } = {}) {
  const make = () => into ?? builder(), card = make(), { wide: W, deep: D, high: H } = BOX, t = 0.002;
  card.box(0, t / 2, 0, W, t, D, CARD);
  for (const s of [-1, 1]) { card.box(0, H / 2, (s * D) / 2, W, H, t, RED); card.box((s * W) / 2, H / 2, 0, t, H, D, RED); card.box(0, H * 0.72, s * (D / 2 + t * 0.6), W, H * 0.16, t * 0.4, CARD); }
  if (shut) { card.box(0, H + t, 0, W + t, t, D + t, CARD); card.box(0, H + t * 1.7, 0, W * 0.5, t * 0.5, D * 0.4, RED); return { card, bits: [] }; }
  // The lid stands open behind it.
  const lid = move(0, H, D / 2).multiply(new THREE.Matrix4().makeRotationX(0.32));
  card.add(new THREE.BoxGeometry(W, D, t), CARD, lid.clone().multiply(move(0, D / 2, 0)));
  card.add(new THREE.BoxGeometry(W * 0.62, D * 0.36, t * 0.5), RED, lid.clone().multiply(move(0, D * 0.52, -t * 0.8)));
  const chips = CHIPS.map(([x, y, z, yaw, tilt], i) => { const b = make(); b.add(new THREE.BoxGeometry(0.062, 0.0085, 0.0085), i % 3 ? CHIP : CRUST, move(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, tilt)))); return b; });
  const wings = HEAP.map(([x, z, yaw], i) => { const b = make(); wing(b, move(x, 0.024 + (i > 2 ? 0.02 : 0), z).multiply(new THREE.Matrix4().makeRotationY(yaw)), i); return b; });
  // Turn about, as anybody would.
  const bits = [];
  for (let i = 0; chips.length || wings.length; i++) { bits.push(chips.shift()); if (i % 3 === 0) bits.push(wings.shift()); }
  return { card, bits: bits.filter(Boolean) };
}

const LAYERS = [[CRUST, [[0, 0.004], [0.042, 0.004], [0.047, 0.012], [0.046, 0.019], [0, 0.019]]], [MEAT, [[0, 0.019], [0.049, 0.019], [0.05, 0.03], [0, 0.03]]], [CHEESE, [[0, 0.03], [0.053, 0.0285], [0.052, 0.034], [0, 0.034]]], [LEAF, [[0, 0.034], [0.055, 0.034], [0.053, 0.0395], [0, 0.0395]]], [CRUST, [[0, 0.0395], [0.048, 0.0395], [0.0485, 0.05], [0.04, 0.063], [0.022, 0.071], [0, 0.0735]]]];
/** Some of a burger, from one way round to another, with what is in it to be seen where it has been cut or bitten. */
export function burger(b, at = new THREE.Matrix4(), from = 0, round = Math.PI * 2) {
  for (const [colour, profile] of LAYERS) {
    b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), Math.max(4, Math.round(round * 5)), from, round), colour, at);
    if (round < 6) for (const a of [from, from + round]) b.add(new THREE.ShapeGeometry(new THREE.Shape(profile.map(([x, y]) => v2(x, y)))).rotateY(a - Math.PI / 2), colour, at);
  }
}
export function wrapper(b, at = new THREE.Matrix4()) { b.add(new THREE.BoxGeometry(0.17, 0.002, 0.17), CARD, at.clone().multiply(move(0, 0.001, 0))); for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.17, 0.0024, 0.012), RED, at.clone().multiply(move(0, 0.0012, s * 0.066))); }
/** The paper once there is nothing in it, about its own middle. */
export function crumpled(b) { b.add(new THREE.IcosahedronGeometry(0.028, 0).scale(1.1, 0.85, 1), CARD); b.add(new THREE.IcosahedronGeometry(0.0255, 0).rotateY(0.7).rotateX(0.5).scale(1.15, 0.95, 1.02), SHADE); b.add(new THREE.BoxGeometry(0.03, 0.03, 0.03).rotateX(0.8).rotateZ(0.6), RED); }

/** A can of Pomp, cherryade, standing on the origin. */
export function popCan(b, at = new THREE.Matrix4()) {
  const { r, h } = POP, turned = (profile, colour) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), 26), colour, at), put = new THREE.Vector3();
  turned([[0, 0.002], [r * 0.78, 0], [r * 0.95, 0.007], [r, 0.012]], TIN);
  turned([[r, 0.012], [r, 0.03]], CREAM); turned([[r, 0.03], [r, h - 0.016]], CHERRY);
  turned([[r, h - 0.016], [r * 0.86, h - 0.005], [r * 0.86, h], [r * 0.8, h], [r * 0.8, h - 0.004], [0, h - 0.004]], TIN);
  b.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.0008, 10).scale(1, 1, 1.3), HOLE, at.clone().multiply(move(0, h - 0.0034, r * 0.42)));
  const word = boards("POMP", 0.03, { solid: 0.86, space: 0.11 });
  for (const turn of [0, Math.PI]) for (const four of word.boards) b.quad(...four.map(([u, v]) => { const a = (u - word.width / 2) / r + turn; return put.set(Math.sin(a) * (r + 0.0006), 0.045 + v, Math.cos(a) * (r + 0.0006)).applyMatrix4(at).toArray(); }), CREAM);
}
