// What comes over a counter: wings and chips in a box, a burger in its paper, cans, crisps, chocolate, an ice lolly and a cup of tea.
// The same shapes stand on the counter, beside whoever is on a bench and in the hand. The names on them are nobody's.
import * as THREE from "three";
import { builder } from "./solids.js";
import { boards } from "./letters.js";

const c = (hex) => new THREE.Color(hex), v2 = (x, y) => new THREE.Vector2(x, y), move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const RED = c("#c8302a"), CARD = c("#f3efe4"), SHADE = c("#d9d3c4"), CRUST = c("#d9a45c"), CRISP = c("#c9762f"), DARK = c("#9a4f24"), CHIP = c("#f0c86a"), CHEESE = c("#f0b93a"), LEAF = c("#6f9f42"), MEAT = c("#5f3626"), TIN = c("#c9cdc6"), CHERRY = c("#a8234a"), CREAM = c("#f6e9c8"), HOLE = c("#5c6a70"), PETROL = c("#1d4654"), SUN = c("#e4572e"), PLUM = c("#23495a"), GOLD = c("#e0b04a"), COCOA = c("#5a3322"), TEA = c("#b9722f");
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
  const { r, h } = POP, turned = (profile, colour) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), 26), colour, at);
  turned([[0, 0.002], [r * 0.78, 0], [r * 0.95, 0.007], [r, 0.012]], TIN);
  turned([[r, 0.012], [r, 0.03]], CREAM); turned([[r, 0.03], [r, h - 0.016]], CHERRY);
  turned([[r, h - 0.016], [r * 0.86, h - 0.005], [r * 0.86, h], [r * 0.8, h], [r * 0.8, h - 0.004], [0, h - 0.004]], TIN);
  b.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.0008, 10).scale(1, 1, 1.3), HOLE, at.clone().multiply(move(0, h - 0.0034, r * 0.42)));
  round(b, at, "POMP", 0.03, r + 0.0006, 0.045, CREAM);
}
/** A word painted on both sides of a can `r` across, its feet `up` from the bottom. */
function round(b, at, text, size, r, up, colour) {
  const word = boards(text, size, { solid: 0.86, space: 0.11 }), put = new THREE.Vector3();
  for (const turn of [0, Math.PI]) for (const four of word.boards) b.quad(...four.map(([u, v]) => { const a = (u - word.width / 2) / r + turn; return put.set(Math.sin(a) * r, up + v, Math.cos(a) * r).applyMatrix4(at).toArray(); }), colour);
}
/** The can of lager from draw/lager.js as it is seen in passing, with no picture on it. */
export function lagerCan(b, at = new THREE.Matrix4()) {
  const r = 0.033, h = 0.168, turned = (profile, colour) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), 22), colour, at);
  turned([[0, 0.002], [r * 0.8, 0], [r, 0.012]], TIN); turned([[r, 0.012], [r, 0.066]], PETROL); turned([[r, 0.066], [r, h - 0.02]], CREAM); turned([[r, h - 0.02], [r * 0.86, h - 0.008], [r * 0.86, h - 0.004], [0, h - 0.004]], TIN);
  round(b, at, "PÓŁCIEŃ", 0.017, r + 0.0006, 0.04, CREAM);
  for (const turn of [0, Math.PI]) b.add(new THREE.CircleGeometry(0.0165, 16), SUN, at.clone().multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(move(0, 0.106, r + 0.0008)));
}

const PACKET = { wide: 0.15, high: 0.2, deep: 0.032 };
/** A bag of crisps standing up with its middle over the origin and its name to the front. An open one has some showing at the top. */
export function crispBag(b, at = new THREE.Matrix4(), { on = "#2f7fa8", band = CREAM, open = false, plain = false } = {}) {
  const { wide: W, high: H, deep: D } = PACKET, FOIL = c(on), n = plain ? 4 : 8, m = plain ? 5 : 10, put = new THREE.Vector3();
  const skin = (u, v, s, out = 0) => put.set((u - 0.5) * W * (1 - 0.05 * Math.sin(Math.PI * v)), v * H, s * (D * (Math.max(0, 4 * u * (1 - u)) ** 0.6) * Math.max(open && v > 0.8 ? 0.62 : 0, 4 * v * (1 - v)) ** 0.55 + 0.0012 + out)).applyMatrix4(at).toArray();
  for (const s of [-1, 1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [u0, u1] = [i / n, (i + 1) / n], [v0, v1] = [j / m, (j + 1) / m], mid = (v0 + v1) / 2, four = [skin(u0, v0, s), skin(u1, v0, s), skin(u1, v1, s), skin(u0, v1, s)]; if (s < 0) four.reverse(); b.quad(...four, mid < 0.09 || (mid > 0.91 && !open) ? TIN : mid > 0.4 && mid < 0.72 ? c(band) : FOIL); }
  if (open) for (let i = 0; i < 7; i++) crisp(b, at.clone().multiply(move((i / 6 - 0.5) * 0.09, H - 0.012 + (i % 3) * 0.008, (i % 2 ? 1 : -1) * 0.006)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.2 + (i % 4) * 0.2, i * 1.3, i * 0.7))));
  if (plain) return;
  const word = boards("RUSTLE", 0.03, { solid: 0.86, space: 0.11 });
  for (const four of word.boards) b.quad(...four.map(([u, v]) => skin(0.5 + (u - word.width / 2) / W, 0.485 + v / H, 1, 0.0015)), FOIL);
}
/** One crisp, bent as they are, about its middle. */
export function crisp(b, at = new THREE.Matrix4()) {
  const g = new THREE.CircleGeometry(0.021, 14).scale(1, 0.8, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 7 * p.getX(i) ** 2);
  g.computeVertexNormals();
  b.add(g, CHIP, at); b.add(g.clone().rotateY(Math.PI), CRUST, at);
}
/** The bag with nothing in it, about its own middle. */
export function emptyPacket(b) { const g = new THREE.IcosahedronGeometry(0.034, 1).scale(1.25, 0.6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.2 * Math.abs(Math.sin(p.getX(i) * 311 + p.getZ(i) * 173)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); b.add(g, c("#2f7fa8")); b.box(0.004, 0.017, 0, 0.034, 0.004, 0.03, CREAM); b.box(-0.03, 0.002, 0.012, 0.018, 0.018, 0.012, TIN); }

const BAR = { long: 0.128, wide: 0.036, high: 0.011, many: 6 };
/** A bar of chocolate lying along x with its wrapper back as far as the third square. `left` is how many of its six squares there are. */
export function chocolate(b, at = new THREE.Matrix4(), { left = BAR.many, shut = false } = {}) {
  const { long: L, wide: W, high: H, many } = BAR, each = L / many, box = (x0, x1, y0, y1, w, colour) => b.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, w), colour, at.clone().multiply(move((x0 + x1) / 2, (y0 + y1) / 2, 0)));
  const to = shut ? L / 2 : 0;
  box(-L / 2 - 0.008, to, 0, H + 0.002, W + 0.003, PLUM); box(-L / 2 - 0.016, -L / 2 - 0.008, 0.004, 0.008, W + 0.006, GOLD); box(to - 0.012, to - 0.006, 0, H + 0.0024, W + 0.0036, GOLD);
  if (shut) box(L / 2, L / 2 + 0.008, 0.004, 0.008, W + 0.006, GOLD); else { box(0, 0.007, -0.001, H + 0.005, W + 0.009, GOLD); for (let i = many / 2; i < left; i++) { const x = -L / 2 + i * each; box(x + 0.0004, x + each - 0.0016, 0, H * 0.8, W, COCOA); box(x + 0.003, x + each - 0.004, H * 0.8, H, W - 0.007, COCOA.clone().multiplyScalar(1.18)); } }
  const word = boards("LULL", 0.017, { solid: 0.86, space: 0.13 }), put = new THREE.Vector3(), x = (-L / 2 + to) / 2 - 0.003;
  for (const four of word.boards) b.quad(...four.map(([u, v]) => put.set(x + (u - word.width / 2), H + 0.0026, 0.0085 - v).applyMatrix4(at).toArray()), GOLD);
}

/** An ice lolly standing on its stick at the origin, with as much of it `left` as there is, from 1 to 0. */
export function lolly(b, at = new THREE.Matrix4(), { left = 1, shut = false } = {}) {
  b.add(new THREE.BoxGeometry(0.0095, 0.082, 0.002), CRUST, at.clone().multiply(move(0, 0.041, 0)));
  const high = 0.082 * Math.max(0.02, left);
  if (left > 0.03) for (const [y0, y1, colour] of [[0, 0.036, "#f2b233"], [0.036, 0.06, "#ef7f3a"], [0.06, 0.082, "#d8434f"]]) if (y0 < high) { const top = Math.min(y1, high), last = top === high; b.add(new THREE.CylinderGeometry(last ? 0.0175 : 0.021, 0.021, top - y0, 18).scale(1, 1, 0.56), c(colour), at.clone().multiply(move(0, 0.05 + (y0 + top) / 2, 0))); if (last) b.add(new THREE.SphereGeometry(0.0175, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 0.56), c(colour), at.clone().multiply(move(0, 0.05 + top, 0))); }
  if (shut) b.add(new THREE.BoxGeometry(0.056, 0.098, 0.027), CREAM, at.clone().multiply(move(0, 0.09, 0)));
}

/** A paper cup of tea with no lid on it, standing on the origin, and how high the tea is in a full one. */
export const CUPPA = { lip: [0, 0.092, 0.036], full: 0.08 };
export function cuppa(b, at = new THREE.Matrix4(), brew = CUPPA.full) {
  const turned = (profile, colour) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), 26), colour, at);
  turned([[0, 0.002], [0.026, 0.002], [0.0265, 0], [0.0375, 0.09], [0.0388, 0.091], [0.0375, 0.0925], [0.036, 0.091], [0.0255, 0.004], [0, 0.004]], CARD);
  turned([[0.0302, 0.03], [0.0345, 0.062]], c("#3f7f86")); turned([[0.0308, 0.034], [0.0314, 0.038]], CREAM);
  if (brew) b.add(new THREE.CircleGeometry(0.0255 + 0.0105 * (brew / 0.09), 22).rotateX(-Math.PI / 2), TEA, at.clone().multiply(move(0, brew, 0)));
}
