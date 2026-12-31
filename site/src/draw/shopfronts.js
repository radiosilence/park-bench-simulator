// The fronts of the shops, one by one, from pipeline/shops.mjs: a board of painted wood against the wall, what is behind
// the glass or the shutter that is down, and the sign. All of it is one piece with no pictures in it, so a name can be read from any bench.
import * as THREE from "three";
import { builder } from "./solids.js";
import { boards } from "./letters.js";
import { bird, menu, painter } from "./takeaway.js";
import { CLOTH, INDOORS, PRINT, SHOWN } from "./vehicles.js";
import { bays } from "./pubfront.js";
import { packed } from "../sim/hours.js";

const c = (hex) => new THREE.Color(hex), GLASS = c("#5f7480"), DIM = c("#46545e"), INK = c("#2b3238"), STEEL = c("#a9b0ae"), LIT = -1, WALLS = c("#b7a47c"), CEILING = c("#e2cf9f"), TUBE = c("#fff6dc"), FLOOR = c("#7d705c"), SHELF = c("#8d7a5e");
export const TOP = 3.7; // metres from the pavement to the ledge over the signs, which belongs to the wall
const SIGN = 0.72, STRIP = 0.34, DEEP = { wall: 0.03, wood: 0.06, glass: 0.085, goods: 0.115, bar: 0.145, pier: 0.165, sign: 0.185 };

/** How wide a row of words is when it is `size` tall, and the row drawn with its middle at `u` and its feet at `up`. */
const GAP = 0.45;
export function row(words, size, style = {}) {
  const cut = words.map(([text, colour, big = 1]) => ({ ...boards(text, size * big, { solid: 0.86, space: 0.11, ...style }), colour, big }));
  const gap = (style.tight ? 0.12 : GAP) * size;
  return { cut, gap, width: cut.reduce((w, k) => w + k.width, 0) + gap * (cut.length - 1) };
}

/** The fronts of some shops as one shape, with their lights on at the hours of each. */
export function frontsShape(shops, ground) {
  const b = builder();
  const turns = shops.map((shop) => { const first = b.corners; front(b, shop.open === "shutter" ? { ...shop, sign: shop.sign && { ...shop.sign, shut: 1 } } : shop, ground); return [first, b.corners, shop.hours]; });
  const shape = b.geometry(), base = shape.attributes.base.array;
  for (const [first, last, hours] of turns) if (hours?.shuts) for (let i = first; i < last; i++) if (base[i] < -0.5 && base[i] > SHOWN - 0.5) base[i] += packed(hours);
  return shape;
}

export function createShopfronts(world, material, casts, ground) {
  // One that can be gone into is by itself, since it opens.
  const mesh = new THREE.Mesh(frontsShape(world.shops.filter((shop) => !shop.room), ground), material);
  mesh.frustumCulled = false;
  return casts.add(mesh);
}

/** A face of a building to put things on: `quad` in metres along it from the left, up from the pavement and out from the wall. */
export function face(b, [ax, ay, bx, by], ground) {
  const l = Math.hypot(bx - ax, by - ay), [dx, dy] = [(bx - ax) / l, (by - ay) / l], z = ground((ax + bx) / 2 + dy * 0.6, (ay + by) / 2 - dx * 0.6), n = [dy, 0, dx];
  const at = (s, h, d) => [ax + dx * s + dy * d, z + h, -(ay + dy * s - dx * d)];
  const quad = (s0, s1, h0, h1, d, colour, base) => b.quad(at(s0, h0, d), at(s1, h0, d), at(s1, h1, d), at(s0, h1, d), colour, base, n);
  /** The same with sides to it, back to `from`. */
  const slab = (s0, s1, h0, h1, d, colour, from = DEEP.wall, base) => {
    quad(s0, s1, h0, h1, d, colour, base);
    b.quad(at(s0, h1, d), at(s1, h1, d), at(s1, h1, from), at(s0, h1, from), colour); b.quad(at(s0, h0, from), at(s1, h0, from), at(s1, h0, d), at(s0, h0, d), colour);
    b.quad(at(s0, h0, from), at(s0, h0, d), at(s0, h1, d), at(s0, h1, from), colour); b.quad(at(s1, h0, d), at(s1, h0, from), at(s1, h1, from), at(s1, h1, d), colour);
  };
  /** A row of words with its middle at `s`, made smaller if it is wider than `room`. */
  const words = (list, s, h, size, room, d, { slant = 0, serif = 0, lit = 0, tight = 0, shut = 1 } = {}) => {
    const wide = row(list, size, { serif, tight }).width, fit = Math.min(1, room / wide), { cut, gap, width } = row(list, size * fit, { serif, tight }), middle = h + (size * (1 - fit)) / 2;
    let x = s - width / 2;
    for (const { boards: letters, width: w, colour, big } of cut) {
      for (const four of letters) b.quad(...four.reverse().map(([u, v]) => at(x + u + slant * (v - (size * fit) / 2), middle + v - (big - 1) * size * fit * 0.5, d)), c(colour), lit ? PRINT : shut ? 0 : SHOWN, n);
      x += w + gap;
    }
  };
  /** A sign: its board, and one row of words or a second smaller one under it. */
  const sign = ({ on, says = [], sub, slant, serif, lit, tight, panel, bowls, rules, border, cock, badge, lamps = 0, shut = 0 }, s0, s1, h0, h1, d, deep = true) => {
    const h = h1 - h0, l0 = s1 - s0 - 0.12, m = (s0 + s1) / 2, room = (s1 - s0) * 0.9;
    const base = shut ? 0 : SHOWN; if (on) { if (deep) slab(s0, s1, h0, h1, d, c(on), undefined, base); else quad(s0, s1, h0, h1, d, c(on), base); if (lit > 1) quad(s0, s1, h0, h1, d + 0.006, c(on), PRINT); }
    if (panel) quad(s0 + 0.22, s1 - 0.22, h0 + h * 0.13, h1 - h * 0.13, d + 0.02, c(panel), base);
    const out = d + (panel ? 0.05 : 0.035);
    for (let i = 0; i < lamps; i++) { const s = s0 + ((i + 0.5) / lamps) * (s1 - s0); b.tube([[...at(s, h1 + 0.22, 0), 0.016], [...at(s, h1 + 0.3, 0.3), 0.016], [...at(s, h1 + 0.16, 0.5), 0.016]], INK, { sides: 5 }); b.tube([[...at(s, h1 + 0.2, 0.5), 0.05], [...at(s, h1 + 0.02, 0.48), 0.13]], INK, { sides: 9 }); }
    const put = (u, v, d1) => at(u, v, d1), left = cock || badge ? h * 1.15 : 0;
    if (cock) bird(b, put, n, s0 + (s1 - s0) * cock, h0 + h * 0.5, h * 0.92, out, lit ? PRINT : 0);
    if (badge) { const { disc } = painter(b, put, n), u = s0 + h * 0.75; disc(u, h0 + h / 2, h * 0.45, h * 0.45, c("#f3efe4"), out); disc(u, h0 + h / 2, h * 0.38, h * 0.38, INK, out + 0.012); disc(u, h0 + h / 2, h * 0.35, h * 0.35, c("#f3efe4"), out + 0.024); words([[badge, INK.getStyle()]], u, h0 + h * 0.28, h * 0.44, h * 0.5, out + 0.036); }
    if (cock && says.length > 1) says.forEach((one, i) => words([one], s0 + (s1 - s0) * (cock + 0.33), h0 + h * (0.53 - i * 0.4), h * 0.34, (s1 - s0) * 0.38, out, { slant, serif, lit, tight, shut }));
    else if (says.length) words(says, m + left / 2, h0 + h * (sub ? 0.42 : 0.26), h * (sub ? 0.42 : 0.48), room - left, out, { slant, serif, lit, tight, shut });
    // A steaming bowl at either end, on its saucer; or a rule over the words and one under them.
    if (bowls) for (const s of [s0 + h * 0.62, s1 - h * 0.62]) { const r = h * 0.34, y = h0 + h * 0.52, rim = Array.from({ length: 9 }, (_, i) => [s - r * Math.cos((i / 8) * Math.PI), y - r * 0.85 * Math.sin((i / 8) * Math.PI)]), paint = c(bowls); for (let i = 0; i < 4; i++) b.quad(at(...rim[i], out), at(...rim[i + 1], out), at(...rim[7 - i], out), at(...rim[8 - i], out), paint, lit ? LIT : 0, n); quad(s - r * 1.2, s + r * 1.2, y - r * 1.05, y - r * 0.9, out, paint, lit ? LIT : 0); for (const k of [-0.4, 0, 0.4]) quad(s + k * r - 0.012, s + k * r + 0.012, y + r * 0.2, y + r * 0.75, out, paint); }
    if (rules) for (const y of [0.4, 0.94]) quad(m - room * 0.42, m + room * 0.42, h0 + h * y - 0.014, h0 + h * y + 0.014, out, c(rules));
    if (border) for (const [u0, u1, v0, v1] of [[0.12, l0, 0.07, 0.095], [0.12, l0, h - 0.095, h - 0.07], [0.12, 0.145, 0.07, h - 0.07], [l0 - 0.025, l0, 0.07, h - 0.07]]) quad(s0 + u0, s0 + u1, h0 + v0, h0 + v1, out, c(border));
    if (sub && cock) words(sub, s1 - (s1 - s0) * 0.1, h0 + h * 0.13, h * 0.13, (s1 - s0) * 0.15, out, { shut }); else if (sub) words(sub, m, h0 + h * 0.13, h * 0.17, room, out, { shut });
  };
  /** Where a corner is: metres along, up and out. */
  const from = (x, y, up) => { const u = x - ax, v = -up - ay; return [u * dx + v * dy, y - z, u * dy - v * dx]; };
  /** Has the wind move what `make` puts there, as `loosely` of draw/solids.js does: `gives(along, up, out)` says it in the same directions. */
  const loosely = (gives, make) => b.loosely((...p) => { const [s, h, d, turn = 0] = gives(...from(...p)); return [dx * s + dy * d, h, -(dy * s - dx * d), ax * 0.37 + ay * 0.53 + turn]; }, make);
  return { l, at, quad, slab, words, sign, loosely };
}

/** A front of brick with round-headed openings: `arches` are [metres from the left, width, height, whether it is a door]. */
function arches(shop, { l, at, quad }, b, wood) {
  const T = shop.top ?? TOP, light = wood.clone().multiplyScalar(1.16);
  quad(0, l, -0.3, T, DEEP.wood, wood);
  for (let h = 0.3; h < T; h += 0.3) quad(0, l, h, h + 0.02, DEEP.wood + 0.015, wood.clone().multiplyScalar(0.86));
  const { area, disc } = painter(b, at);
  for (const [s, wide, high, way] of shop.arches) for (const [m, colour, d, base] of [[0.16, light, 0.03, 0], [0.06, INK, 0.045, 0], [0, way ? DIM : GLASS, 0.06, LIT]]) { const r0 = wide / 2 + m, foot = way ? 0 : 0.75 - m, spring = high - wide / 2; area([[s - r0, foot], [s + r0, foot], [s + r0, spring], [s - r0, spring]], colour, DEEP.wood + d); if (base) painter(b, at, undefined, base).disc(s, spring, r0, r0, colour, DEEP.wood + d, 0, 1); else disc(s, spring, r0, r0, colour, DEEP.wood + d, 0, 1); }
}

/** What somebody has painted right across a shutter: ribbons, and a cat that has got in among them. */
function mural(b, at, [s0, s1, high], [line, white, fur, ...ribbons]) {
  const l = s1 - s0, n = 28, D = DEEP.goods + 0.012, clamp = (h) => Math.max(0.04, Math.min(high, h));
  const strip = (lo, hi, d, colour, from = 0, to = 1) => { for (let i = Math.round(from * n); i < Math.round(to * n); i++) { const [u, v] = [i / n, (i + 1) / n], p = [u, v].map((t) => [s0 + 0.06 + t * (l - 0.12), clamp(lo(t)), clamp(hi(t))]); if (p[0][2] - p[0][1] + p[1][2] - p[1][1] > 0.01) b.quad(at(p[0][0], p[0][1], d), at(p[1][0], p[1][1], d), at(p[1][0], p[1][2], d), at(p[0][0], p[0][2], d), colour); } };
  const blob = (x, y, rx, ry, d, colour, sides = 16) => { for (let i = 0; i < sides / 2; i++) { const e = (k) => { const a = (k / sides) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }, [p, q, r, s] = [e(-i), e(-i - 1), e(i + 1), e(i)]; b.quad(at(...p, d), at(...s, d), at(...r, d), at(...q, d), colour); } };
  ribbons.forEach((colour, k) => {
    const mid = (t) => high * (0.1 + (0.86 * (k + 0.5)) / ribbons.length) + 0.34 * Math.sin(t * 8.5 + k * 1.9) + 0.13 * Math.sin(t * 19 + k), wide = (t) => 0.27 + 0.11 * Math.sin(t * 6.3 + k * 2.4), d = D + k * 0.014;
    strip((t) => mid(t) - wide(t) - 0.07, (t) => mid(t) + wide(t) + 0.045, d, line);
    strip((t) => mid(t) - wide(t), (t) => mid(t) + wide(t), d + 0.005, colour);
    strip((t) => mid(t) + wide(t) * 0.45, (t) => mid(t) + wide(t) * 0.7, d + 0.009, white, 0.08 + 0.1 * k, 0.5 + 0.1 * k);
  });
  const x = s0 + l * 0.34, y = high * 0.52, d = D + ribbons.length * 0.014, r = 0.56, ear = (s, m, colour, up) => b.quad(at(x + s * r * 0.98, y + r * 0.25, up), at(x + s * r * 0.98, y + r * 0.25, up), at(x + s * r * (0.8 + m), y + r * (1.25 + m), up), at(x + s * r * 0.12, y + r * 0.8, up), colour);
  for (const [grow, colour, up] of [[0.09, line, 0], [0, fur, 0.006]]) { blob(x, y, r * 1.12 + grow, r * 0.92 + grow, d + up, colour); for (const s of [-1, 1]) ear(s, grow, colour, d + up); }
  for (const s of [-1, 1]) { blob(x + s * 0.23, y + 0.08, 0.13, 0.1, d + 0.012, white, 10); blob(x + s * 0.23, y + 0.08, 0.035, 0.09, d + 0.017, line, 8); for (const k of [-1, 0, 1]) b.quad(at(x + s * 0.3, y - 0.16 + k * 0.02, d + 0.013), at(x + s * 0.85, y - 0.15 + k * 0.1, d + 0.013), at(x + s * 0.85, y - 0.128 + k * 0.1, d + 0.013), at(x + s * 0.3, y - 0.135 + k * 0.02, d + 0.013), white); }
  blob(x, y - 0.1, 0.06, 0.04, d + 0.012, line, 8);
}

/** The part of a front with glass in it, from `s0` to `s1` along the wall and up to `head`, with the sign from `name` to `T`. */
export function openingOf(shop, l) {
  const edge = 0.2, T = shop.top ?? TOP, name = shop.sign ? T - (shop.sign.tall ?? SIGN) : T;
  return { edge, T, name, head: name - (shop.strip ? shop.strip.tall ?? STRIP : 0), s0: edge + (shop.entry?.wide ?? 0), s1: l - edge };
}

/** One front. `open` is how it is: glass, a shutter that is down, brick arches, a door in a wall, `bays` of its own from draw/pubfront.js, or `through` for glass that is seen out of. */
export function front(b, shop, ground) {
  const { l, at, quad, slab, sign, words, loosely } = face(b, shop.wall, ground), { open, piers, awning } = shop;
  if (shop.bays) return bays(b, shop, { l, at, quad, slab, words }, { through: open === "through", T: shop.top ?? TOP });
  if (open) {
    const { entry } = shop, { edge, T, s0, s1, name, head } = openingOf(shop, l), wood = c(shop.front), dark = wood.clone().multiplyScalar(0.78), light = wood.clone().lerp(c("#ffffff"), 0.16);
    if (open === "arches") arches(shop, { l, at, quad, slab, words }, b, wood, dark); else quad(0.02, l - 0.02, open === "through" ? head - 0.1 : -0.3, T, DEEP.wood, wood);
    if (open !== "arches") for (const s of [0.02, l - 0.02 - edge]) slab(s, s + edge, -0.3, name, DEEP.pier, piers ? c(piers) : wood);
    if (shop.sign) sign(shop.sign, 0.02, l - 0.02, name, T - 0.02, DEEP.sign + 0.03);
    if (shop.strip) { sign(shop.strip, 0.02, l - 0.02, head, name, DEEP.sign); if (shop.strip.food) menu(b, at, undefined, shop.strip.food, [0.15, head + 0.03, l - 0.3, name - head - 0.06], DEEP.sign + 0.03, { base: PRINT }); }
    if (entry) {
      // The way up to the flats.
      const board = c(entry.on), groove = board.clone().multiplyScalar(0.8), leaf = c(entry.door), panel = leaf.clone().multiplyScalar(0.86), e0 = edge, e1 = entry.wide + 0.02, m = (e0 + e1) / 2, half = 0.42;
      quad(e0, e1, -0.3, head, DEEP.glass, board); for (let h = 0.18; h < head; h += 0.19) quad(e0, e1, h, h + 0.014, DEEP.glass + 0.016, groove);
      slab(m - half - 0.07, m + half + 0.07, 0, 2.17, DEEP.goods, groove); quad(m - half, m + half, 0.03, 2.1, DEEP.bar, leaf);
      for (const [lo, hi] of [[0.2, 0.75], [0.88, 1.48], [1.6, 1.95]]) for (const s of [-1, 1]) quad(m + s * 0.2 - 0.14, m + s * 0.2 + 0.14, lo, hi, DEEP.bar + 0.02, panel);
      slab(e1, e1 + 0.09, -0.3, head, DEEP.pier, wood);
    }
    if (open === "shutter") {
      // Down for the afternoon, as some of them always are.
      const metal = c(shop.metal), line = metal.clone().multiplyScalar(0.86), rows = Math.round(head / 0.17);
      quad(s0, s1, 0, head, DEEP.glass, metal);
      for (let i = 1; i < rows; i++) quad(s0, s1, (i / rows) * head - 0.03, (i / rows) * head + 0.015, DEEP.goods, line);
      slab(s0, s1, head - 0.24, head, DEEP.bar + 0.04, metal.clone().lerp(INK, 0.25));
      quad(l / 2 - 0.12, l / 2 + 0.12, 0.62, 0.7, DEEP.bar, INK);
      if (shop.mural) mural(b, at, [s0, s1, head - 0.26], shop.mural.map(c));
    }
    if (open === "through") {
      const { panes, sill, door: { pane: door } } = shop, w = (s1 - s0) / panes, bar = 0.055, transom = Math.min(2.35, head - 0.5);
      for (let i = 0; i <= panes; i++) slab(s0 + i * w - bar, s0 + i * w + bar, 0, head, DEEP.bar - 0.012, light);
      slab(s0, s1, transom - bar, transom + bar, DEEP.bar, light); slab(s0, s1, head - 0.12, head, DEEP.bar, light);
      for (let i = 0; i < panes; i++) if (i !== door) slab(s0 + i * w + bar, s0 + (i + 1) * w - bar, -0.3, sill, DEEP.glass, dark);
    }
    if (open === "glass") {
      const { panes, sill = 0.5, goods, blinds, tints } = shop, door = shop.door?.pane ?? shop.door, w = (s1 - s0) / panes, bar = 0.055, top = head - 0.1, transom = Math.min(2.35, top - 0.4);
      for (let i = 0; i < panes; i++) {
        const p0 = s0 + i * w + bar, p1 = s0 + (i + 1) * w - bar, way = i === door, low = way ? 0.1 : sill;
        const pane = blinds && !way ? c(blinds) : tints ? c(tints[(i * 5 + 1) % tints.length]) : way ? DIM : GLASS, open = !blinds && !tints;
        quad(p0, p1, low, transom - bar, DEEP.glass, open ? WALLS : pane, open ? INDOORS : LIT);
        quad(p0, p1, transom + bar, top, DEEP.glass, tints ? c(tints[(i * 3 + 2) % tints.length]) : open ? CEILING : GLASS, open ? INDOORS : LIT);
        if (open) {
          // The lights are on inside: a tube on the ceiling, the far wall getting darker towards the floor, and whatever stands against it.
          quad(p0 + (p1 - p0) * 0.12, p1 - (p1 - p0) * 0.2, transom + bar + 0.1, transom + bar + 0.16, DEEP.glass + 0.006, TUBE, INDOORS); quad(p0, p1, low, low + (transom - low) * 0.36, DEEP.glass + 0.004, FLOOR, INDOORS);
          const a = (((shop.wall[0] * 7 + i * 3.1) % 1) + 1) % 1; quad(p0 + (p1 - p0) * (0.1 + a * 0.3), p0 + (p1 - p0) * (0.42 + a * 0.4), low, transom - 0.32 - a * 0.5, DEEP.glass + 0.007, SHELF, INDOORS);
        }
        // A broad streak of the sky in each.
        if (open) b.quad(at(p0 + (p1 - p0) * 0.12, transom - bar, DEEP.goods - 0.012), at(p0 + (p1 - p0) * 0.42, transom - bar, DEEP.goods - 0.012), at(p0 + (p1 - p0) * 0.2, low + (transom - low) * 0.42, DEEP.goods - 0.012), at(p0, low + (transom - low) * 0.42, DEEP.goods - 0.012), GLASS.clone().lerp(c("#dfe9ea"), 0.3), LIT);
        if (way) {
          slab(p0, p0 + 0.09, 0, transom, DEEP.bar, light); slab(p1 - 0.09, p1, 0, transom, DEEP.bar, light);
          quad(p0, p1, 0, 0.24, DEEP.bar, light); quad(p1 - 0.2, p1 - 0.15, 0.85, 1.35, DEEP.bar + 0.05, STEEL);
        }
        if (shop.counter) {
          // The menus over the counter, lit from inside, with a picture under each price, and the counter below them.
          const many = Math.max(1, Math.round((p1 - p0) / 0.8)), each = (p1 - p0 - 0.06) / many, h1 = transom - bar - 0.08, h0 = h1 - 0.58;
          for (let k = 0; k < many; k++) { const x = p0 + 0.03 + k * each, on = c(shop.counter[(i + k) % shop.counter.length]); quad(x + 0.02, x + each - 0.02, h0, h1, DEEP.glass + 0.014, on, PRINT); menu(b, at, undefined, [["burger", "wings", "chips", "cup", "pizza"][(i * 2 + k) % 5]], [x + 0.03, h0 + 0.2, each * 0.6, 0.36], DEEP.glass + 0.024, { base: PRINT }); for (let q = 0; q < 4; q++) quad(x + each * 0.66, x + each * 0.92, h0 + 0.24 + q * 0.08, h0 + 0.27 + q * 0.08, DEEP.glass + 0.03, on.r > 0.6 && on.g > 0.5 ? c("#a83028") : c("#f3efe4"), PRINT); quad(x + 0.06, x + each - 0.06, h0 + 0.05, h0 + 0.13, DEEP.glass + 0.03, c("#f0c23a"), PRINT); }
          if (!way) { quad(p0, p1, low, low + 0.5, DEEP.glass + 0.014, c("#c9cdc8"), PRINT); quad(p0, p1, low + 0.42, low + 0.5, DEEP.glass + 0.024, c("#b23a30"), PRINT); }
        } else if (goods && !way) {
          // Whatever they sell, in rows behind the glass.
          const many = Math.max(2, Math.round((p1 - p0) / 0.26)), each = (p1 - p0 - 0.1) / many, shelves = shop.shelves ?? 1, apart = (transom - low - 0.1) / shelves;
          for (let j = 0; j < shelves; j++) for (let k = 0; k < many; k++) { const r = (n) => { const v = Math.sin((shop.wall[1] + i * 7.3 + k + j * 3.7) * n) * 43758.5; return v - Math.floor(v); }, x = p0 + 0.05 + k * each; quad(x, x + each * (0.6 + r(3) * 0.32), low + 0.03 + j * apart, low + j * apart + (shelves > 1 ? apart * (0.5 + r(5) * 0.35) : 0.16 + r(5) * 0.3), DEEP.goods, c(goods[Math.floor(r(9) * goods.length)]), open ? INDOORS : 0); }
        }
      }
      for (let i = 0; i <= panes; i++) quad(s0 + i * w - bar, s0 + i * w + bar, 0, head, DEEP.bar - 0.012, light);
      quad(s0, s1, transom - bar, transom + bar, DEEP.bar, light);
      if (sill > 0.25) for (let i = 0; i < panes; i++) if (i !== door) quad(s0 + i * w + bar + 0.1, s0 + (i + 1) * w - bar - 0.1, 0.12, sill - 0.12, DEEP.glass, dark);
      if (shop.brick) for (let i = 0; i < panes; i++) if (i !== door) { const p0 = s0 + i * w + bar, p1 = p0 + w - 2 * bar; quad(p0, p1, 0, sill - 0.04, DEEP.goods, wood); for (let h = 0.1, k = 0; h < sill - 0.05; h += 0.1, k++) { quad(p0, p1, h, h + 0.014, DEEP.goods + 0.012, INK); for (let q = p0 + (k % 2 ? 0.12 : 0.24); q < p1; q += 0.24) quad(q, q + 0.012, h - 0.086, h, DEEP.goods + 0.012, INK); } }
    }
    if (open === "wall") {
      const m = l * shop.door, wide = 0.55, timber = c(shop.timber ?? "#4a4f52");
      slab(m - wide - 0.08, m + wide + 0.08, 0, 2.42, DEEP.goods, light); quad(m - wide, m + wide, 0, 2.32, DEEP.bar, timber);
      quad(m - wide + 0.14, m + wide - 0.14, 1.05, 2.12, DEEP.bar + 0.025, DIM, LIT); quad(m + wide - 0.16, m + wide - 0.11, 0.85, 1.2, DEEP.bar + 0.05, STEEL);
    }
    if (awning) {
      const cloth = c(awning.on), hi = name - 0.02, lo = hi - 0.42, reach = awning.reach ?? 1.15, from = DEEP.sign + 0.04, drop = awning.over ? 0.52 : 0.34, wide = [0.12, l - 0.12];
      // The cloth is held along the wall, round the frame and at both ends: it fills between them, and what hangs over the edge swings.
      const folds = Math.max(2, Math.round((wide[1] - wide[0]) / 0.5)), fold = (i) => wide[0] + ((wide[1] - wide[0]) * i) / folds, out = (k) => from + (reach - from) * k, up = (k) => hi + (lo - hi) * k;
      loosely((s, h, d) => { const k = Math.max(0, Math.min(1, (d - from) / (reach - from))), side = Math.min(1, (s - wide[0]) / 0.5, (wide[1] - s) / 0.5); return [0, 0.22 * k * (1 - k) * Math.max(0, side), 0, s * 0.22]; }, () => { for (let i = 0; i < folds; i++) for (const k of [0, 0.5]) b.quad(at(fold(i), up(k + 0.5), out(k + 0.5)), at(fold(i + 1), up(k + 0.5), out(k + 0.5)), at(fold(i + 1), up(k), out(k)), at(fold(i), up(k), out(k)), cloth, CLOTH); });
      loosely((s, h) => { const low = Math.max(0, (lo - h) / drop); return [0, 0.075 * low, 0.12 * low, s * 0.38]; }, () => {
        for (let i = 0; i < folds; i++) quad(fold(i), fold(i + 1), lo - drop, lo, reach, cloth.clone().multiplyScalar(0.93), CLOTH);
        if (awning.says) words(awning.says, l / 2, lo - drop + 0.1, awning.size ?? 0.16, l * 0.9, reach + 0.035);
        if (awning.over) words(awning.over, l / 2, lo - drop + 0.33, (awning.size ?? 0.16) * 0.9, l * 0.92, reach + 0.035, { slant: 0.2 });
      });
      for (const s of wide) b.quad(at(s, lo, reach), at(s, hi, from), at(s, lo, from), at(s, lo, from), cloth, CLOTH);
    }
    // A box on a bracket, to be read from along the road.
    if (shop.hang) loosely((s, h, d) => [0.022 * d, 0, 0], () => { const { u, up, wide = 0.9, high = 0.8, on, says, lit } = shop.hang, s = l * u; for (const q of [-1, 1]) { const f0 = face(b, [...[0.25, 0.25 + wide].map((d) => at(s + q * 0.1, 0, d)).flatMap(([x, , y]) => [x, -y])], () => at(0, 0, 0)[1]), g0 = q > 0 ? f0 : face(b, [...[0.25 + wide, 0.25].map((d) => at(s - 0.1, 0, d)).flatMap(([x, , y]) => [x, -y])], () => at(0, 0, 0)[1]); g0.sign({ on, says: says.slice(0, 1), sub: says.slice(1), lit }, 0, wide, up - high / 2, up + high / 2, 0, false); } for (const [d, e] of [[0.25 + wide, 0]]) quad(s - 0.1, s + 0.1, up - high / 2, up + high / 2, d + e, c(on)); b.quad(at(s - 0.1, up - high / 2, 0.25), at(s + 0.1, up - high / 2, 0.25), at(s + 0.1, up - high / 2, 0.25 + wide), at(s - 0.1, up - high / 2, 0.25 + wide), c(on)); });
  } else if (shop.sign) sign(shop.sign, 0.1, l - 0.1, TOP - SIGN, TOP, DEEP.sign);
  for (const board of shop.boards ?? []) {
    const f = board.wall ? face(b, board.wall, ground) : { l, at, quad, slab, sign }, { u, up, wide, high, out = up > TOP - SIGN ? 0.25 : 0.175 } = board, s0 = f.l * u - wide / 2, h0 = up - high / 2;
    if (board.glass) { f.slab(s0, s0 + wide, h0, h0 + high, out, c(board.on)); f.quad(s0 + 0.08, s0 + wide / 2 - 0.03, h0 + 0.08, h0 + high - 0.08, out + 0.025, GLASS, LIT); f.quad(s0 + wide / 2 + 0.03, s0 + wide - 0.08, h0 + 0.08, h0 + high - 0.08, out + 0.025, GLASS, LIT); } else f.sign(board.lit ? { ...board, lit: 2 } : board, s0, s0 + wide, h0, h0 + high, out);
    if (board.food) menu(b, f.at, undefined, board.food, [s0 + 0.04, h0 + 0.04, wide - 0.08, high * (board.says ? 0.62 : 1) - 0.08], out + 0.03, { across: board.across, base: board.lit ? PRINT : 0 });
  }
}
