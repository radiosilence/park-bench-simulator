// The inside of a shop that can be gone into: as much of it as is seen from the counter, with the street behind through a
// front that is open. Nothing of it is drawn until somebody goes in. Everything is in metres along the front from its left,
// up from the pavement and out from the wall, so that less than nothing is indoors.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { createPerson, cap, dressFace, drawFace, FACE_BONES } from "./people.js";
import { BONE } from "./body.js";
import { bird, menu } from "./takeaway.js";
import { burger, popCan, wing, wingsBox, wrapper } from "./fare.js";
import { face, frontsShape } from "./shopfronts.js";
import { PRINT } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p);
const FLOOR = 0.14, HIGH = 2.72, BACK = -4.5, COUNTER = { near: -2.4, far: -3.0, top: 1.16 }, STANDS = -3.42; // of the floor and ceiling, the far wall, the counter and whoever is behind it
/** Light from the tubes on the ceiling, in two tones like everything else. No sun gets in, and no dusk. */
const ROOM = /* glsl */ `
  lamp = vec4(vTint * (vBase < -5.5 ? 1.04 : mix(0.68, 1.02, smoothstep(-0.06, 0.1, dot(n, uTubes)))), 1.0);`;
/** Where each thing is kept, and where whoever serves it stands to reach it. */
const KEPT = { wings: { at: [3.35, 1.42, -2.72], from: [3.3, STANDS] }, burger: { at: [4.0, 1.42, -2.72], from: [3.85, STANDS] }, pop: { at: [0.95, 1.28, -3.9], from: [1.15, -3.42] } };
const HANDED = [2.52, COUNTER.top + 0.002, -2.62], HOME = [2.55, STANDS], TILL = 1.72;

/** Who is at work, one for each shop in turn. */
const LOOKS = [
  { manner: { tall: 1.04, build: 1.08 }, legs: "#3e4c58", skin: "#8b5a3d", hair: "#241d1a" },
  { manner: { tall: 0.95, build: 0.94 }, legs: "#4a4f63", skin: "#e0b090", hair: "#8a5a34", head: { bun: true } },
  { manner: { tall: 0.99, build: 1.12 }, legs: "#4d5a62", skin: "#a8714e", hair: "#b9b4a6" },
  { legs: "#33383d", skin: "#b9825c", hair: "#33291f", head: { bun: true } },
];
const staffOf = ({ manner, head, ...look }, apron, hat) => ({
  coat: "#e9e2cf", shoes: "#2b3238", skirt: 0.84, short: true, open: false, extra: FACE_BONES, ...look,
  manner: { speed: 1.35, cycle: 1.0, arms: 0.3, tall: 1, lean: 0.02, curious: 0.5, ...manner }, head: { ...head, moves: true, draw: cap(hat) },
  // An apron, tied behind.
  dress(s, p) {
    const H = p.hip, k = manner?.build ?? 1, r = (list) => list.map(([x, y, z, wide]) => [x, y, z, wide * k]);
    s.tube(BONE.chest, r([[0, H + 0.03, -0.016, 0.178], [0, H + 0.16, -0.016, 0.164], [0, H + 0.3, -0.017, 0.15]]), apron, { sides: 20, squash: 0.7 });
    s.tube(BONE.pelvis, r([[0, H - 0.34, -0.012, 0.212], [0, H - 0.1, -0.012, 0.204], [0, H + 0.05, -0.012, 0.184]]), apron, { sides: 20, squash: 0.74 });
    for (const q of [-1, 1]) s.tube(BONE.chest, [[q * 0.1, H + 0.28, -0.122 * k, 0.008], [q * 0.075, H + 0.42, -0.09 * k, 0.008], [q * 0.05, H + 0.48, 0.02, 0.008]], apron, { sides: 5 });
    s.box(BONE.chest, 0.055, H + 0.25, -0.131 * k, 0.06, 0.024, 0.006, "#f3efe4");
    dressFace(s, look);
  },
  things: () => ({ glad: 0 }),
  carry(b, dt, { smiles = 0.4 }, t) { t.glad += (smiles - t.glad) * Math.min(1, dt * 5); drawFace(b, t.glad); },
});
const trimOf = (shop) => shop.trim ?? shop.front;
/** Cream on a dark colour, and nearly black on a light one. */
const inkOn = (hex) => { const { r, g, b } = c(hex); return r * 0.3 + g * 0.6 + b * 0.1 > 0.5 ? "#26292c" : "#f3efe4"; };

/** What is there whoever is served, from the floor up, in a room `l` metres wide. It is the same in every shop but for its colours, its name and how much of the right-hand end there is room for. */
function furnish(b, shop, l) {
  const f = face(b, [0, 0, l, 0], () => 0), put = (u, v, d) => [u, v, d], box = (x0, x1, y0, y1, z0, z1, colour, base) => b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, Math.abs(z1 - z0), colour, base);
  const TILE = c("#efe9da"), GROUT = c("#d8d0bf"), TRIM = c(trimOf(shop)), CREAM = c("#f3efe4"), STEEL = c("#b4bbb9"), DULL = c("#8d979a"), BLACK = c("#2b3238"), TUBE = c("#fffaf0"), L = 0.1, R = l - 0.03; // the wall next door leans in a little on the left
  const N = Math.round(l / 0.48), M = 9;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const x = L + (i / N) * (R - L), z = (j / M) * BACK, w = (R - L) / N, d = BACK / M; b.quad([x, FLOOR, z], [x + w, FLOOR, z], [x + w, FLOOR, z + d], [x, FLOOR, z + d], c((i + j) % 2 ? "#b39f84" : "#a08c72"), 0, [0, 1, 0]); }
  b.quad([L, HIGH, 0.05], [R, HIGH, 0.05], [R, HIGH, BACK], [L, HIGH, BACK], c("#e2dccd"), PRINT);
  for (const z of [-1.25, -3.3]) for (const x of [1.5, 4.2]) { box(x - 0.62, x + 0.62, HIGH - 0.05, HIGH - 0.005, z - 0.1, z + 0.1, c("#cfc8b8"), PRINT); box(x - 0.58, x + 0.58, HIGH - 0.075, HIGH - 0.05, z - 0.03, z + 0.03, TUBE, PRINT); }
  // Tiles as high as anybody splashes, with a red course through them, and paint over that.
  f.quad(L, R, FLOOR, HIGH, BACK, TILE); f.quad(L, R, 1.62, 1.74, BACK + 0.012, TRIM);
  for (let y = FLOOR + 0.18; y < 1.6; y += 0.18) f.quad(L, R, y, y + 0.012, BACK + 0.008, GROUT);
  for (let x = 0.2; x < R; x += 0.18) f.quad(x, x + 0.012, FLOOR, 1.62, BACK + 0.008, GROUT);
  for (const [x, n, k] of [[L, 1, 0.004], [R, -1, -0.004]]) {
    const wall = (z0, z1, y0, y1, colour, o = 0) => b.quad([x + k * o, y0, z0], [x + k * o, y0, z1], [x + k * o, y1, z1], [x + k * o, y1, z0], colour, 0, [n, 0, 0]);
    wall(0.05, BACK, FLOOR, HIGH, TILE.clone().multiplyScalar(0.97)); wall(0.05, BACK, 1.62, 1.74, TRIM, 2);
    for (let y = FLOOR + 0.18; y < 1.6; y += 0.18) wall(0.05, BACK, y, y + 0.012, GROUT, 1);
  }
  // The inner side of the front: under the windows, over them, and a ledge along the bottom of the glass.
  const { panes, sill } = shop, door = shop.door.pane, w = (l - 0.4) / panes, lining = c("#d9d2c2");
  box(L, R, 2.22, HIGH, -0.02, 0.05, lining); box(L, 0.2, FLOOR, 2.22, -0.02, 0.05, lining); box(l - 0.2, R, FLOOR, 2.22, -0.02, 0.05, lining); box(L, R, -0.2, FLOOR, 0, 0.12, c("#8d8a82"));
  for (let i = 0; i < panes; i++) if (i !== door) { box(0.2 + i * w, 0.2 + (i + 1) * w, FLOOR, sill, -0.02, 0.05, lining); box(0.2 + i * w, 0.2 + (i + 1) * w, sill, sill + 0.03, -0.24, 0.05, STEEL); }
  // The door, open: at right angles to the front, or flat against the window beside it where it would stand before whoever is served.
  { const x = 0.2 + door * w + 0.05, long = w - 0.1, flat = x > 1.8, rail = c(shop.front).lerp(c("#ffffff"), 0.16), leaf = (s0, s1, y0, y1, d0, d1, colour) => (flat ? box(x - s1, x - s0, y0, y1, -0.26 - d0, -0.26 - d1, colour) : box(x + d0, x + d1, y0, y1, -s1, -s0, colour));
    for (const [y0, y1] of [[FLOOR + 0.02, 0.36], [1.7, 1.79]]) leaf(0.02, long, y0, y1, 0, 0.05, rail); for (const s of [0.07, long - 0.05]) leaf(s - 0.05, s + 0.05, FLOOR + 0.02, 1.79, 0, 0.05, rail); leaf(long - 0.07, long - 0.02, 0.95, 1.3, 0.05, 0.08, STEEL); }

  // The counter, and a picture of what the place is for on the front of it.
  const { near, far, top } = COUNTER, [one, two, three] = shop.counter;
  const emblem = (s, h, high, room, d, on, base) => (shop.sign.cock ? bird(b, put, undefined, s, h, high, d, base) : f.words(shop.sign.says.map(([text]) => [text, inkOn(on)]), s, h - 0.1, 0.2, room, d, { slant: shop.sign.slant, lit: base ? 1 : 0 }));
  box(L, R, FLOOR, top - 0.05, near, far, CREAM); box(L, R, top - 0.05, top, near + 0.05, far - 0.04, TRIM); box(L, R, FLOOR, FLOOR + 0.12, near + 0.006, near - 0.05, BLACK); f.quad(L, R, top - 0.17, top - 0.1, near + 0.008, TRIM);
  f.quad(1.98, 3.02, 0.34, 0.95, near + 0.008, c(three));
  emblem(2.5, 0.65, 0.5, 0.92, near + 0.014, three, 0);
  for (const x of [1.15, 3.85]) menu(b, put, undefined, ["wings", "burger", "chips"], [x - 0.62, 0.4, 1.24, 0.5], near + 0.01);
  // The till, sauces, straws and napkins.
  box(1.56, TILL + 0.18, top, top + 0.07, -2.62, -2.92, BLACK); b.add(new THREE.BoxGeometry(0.32, 0.22, 0.02), BLACK, new THREE.Matrix4().makeTranslation(TILL, top + 0.2, -2.72).multiply(new THREE.Matrix4().makeRotationX(0.28))); box(TILL - 0.02, TILL + 0.02, top + 0.06, top + 0.14, -2.72, -2.76, BLACK);
  b.add(new THREE.BoxGeometry(0.075, 0.02, 0.14), BLACK, new THREE.Matrix4().makeTranslation(2.06, top + 0.03, -2.55).multiply(new THREE.Matrix4().makeRotationX(0.4))); b.add(new THREE.BoxGeometry(0.055, 0.004, 0.045), c("#8fc7b0"), new THREE.Matrix4().makeTranslation(2.06, top + 0.052, -2.585).multiply(new THREE.Matrix4().makeRotationX(0.4)), PRINT);
  for (const [i, colour] of ["#c8302a", "#e0a32e", "#6b3a26"].entries()) b.tube([[1.18 + i * 0.09, top, -2.66, 0.03], [1.18 + i * 0.09, top + 0.13, -2.66, 0.03], [1.18 + i * 0.09, top + 0.15, -2.66, 0.014], [1.18 + i * 0.09, top + 0.2, -2.66, 0.005]], c(colour), { sides: 12 });
  box(0.76, 0.94, top, top + 0.12, -2.58, -2.72, STEEL); box(0.785, 0.915, top + 0.03, top + 0.125, -2.575, -2.7, CREAM);
  // What has just come out, kept warm behind glass that is clean enough not to be seen.
  { const [x0, x1, z0, z1] = [3.02, 4.36, -2.5, -2.95], y = top; box(x0, x1, y, y + 0.09, z0, z1, STEEL); box(x0, x1, y + 0.62, y + 0.7, z0, z1, STEEL); for (const x of [x0 + 0.012, (x0 + x1) / 2, x1 - 0.012]) for (const z of [z0 - 0.012, z1 + 0.012]) box(x - 0.012, x + 0.012, y + 0.09, y + 0.62, z - 0.012, z + 0.012, DULL);
    box(x0 + 0.03, x1 - 0.03, y + 0.595, y + 0.62, -2.68, -2.76, c("#ffd98c"), PRINT); f.quad(x0 + 0.05, x1 - 0.05, y + 0.63, y + 0.69, z0 + 0.004, TRIM);
    for (const [s0, s1] of [[x0 + 0.04, 3.67], [3.71, x1 - 0.04]]) box(s0, s1, y + 0.095, y + 0.115, z0 - 0.04, z1 + 0.04, c("#6b6f70"));
    const v = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < 34; i++) wing(b, new THREE.Matrix4().makeTranslation(x0 + 0.13 + v(i) * 0.44, y + 0.13 + (i / 34) * 0.085, z0 - 0.1 - v(i + 50) * 0.26).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((v(i + 9) - 0.5) * 0.8, v(i + 20) * 6.28, (v(i + 31) - 0.5) * 0.7))).multiply(new THREE.Matrix4().makeScale(1.35, 1.35, 1.35)), i);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) burger(b, new THREE.Matrix4().makeTranslation(3.79 + i * 0.118, y + 0.115, z0 - 0.13 - j * 0.15)); }
  // Two fryers along the back, with their baskets up.
  box(1.75, R - 0.02, FLOOR, 1.02, BACK + 0.02, -3.98, STEEL); box(1.75, R - 0.02, 1.02, 1.06, BACK + 0.02, -3.95, DULL); box(1.75, R - 0.02, 1.06, 1.2, BACK + 0.02, BACK + 0.08, STEEL);
  for (const x of [2.15, 3.35, 3.85, 4.65]) { box(x - 0.2, x + 0.2, 1.06, 1.066, -4.36, -4.06, BLACK); box(x - 0.15, x + 0.15, 1.1, 1.24, -4.36, -4.14, DULL); box(x - 0.13, x + 0.13, 1.2, 1.262, -4.34, -4.16, c("#e6b85a")); b.tube([[x, 1.22, -4.14, 0.011], [x, 1.3, -3.95, 0.011]], BLACK, { sides: 6 }); box(x - 0.03, x + 0.03, 0.76, 0.82, -3.985, -3.97, TRIM); }
  if (R > 5.3) for (let i = 0; i < 7; i++) box(4.98 + (i % 2) * 0.006, 5.24, 1.06 + i * 0.056, 1.11 + i * 0.056, -4.3, -4.12, i % 3 ? CREAM : TRIM);
  // A fridge that lights up, with one thing in it.
  { const x0 = 0.36, x1 = 1.52, z = -3.92; box(x0, x1, FLOOR, 1.98, BACK + 0.02, z - 0.06, BLACK); f.quad(x0 + 0.06, x1 - 0.06, 0.34, 1.66, z - 0.055, c("#dcecee"), PRINT); f.quad(x0, x1, 1.7, 1.98, z - 0.05, c("#a8234a"), PRINT); f.words([["POMP", "#f6e9c8"]], (x0 + x1) / 2, 1.755, 0.17, 0.9, z - 0.04, { lit: 1 });
    for (const x of [x0 + 0.025, x1 - 0.025, (x0 + x1) / 2]) box(x - 0.025, x + 0.025, FLOOR + 0.1, 1.7, z - 0.055, z + 0.02, BLACK); for (let k = 0; k < 4; k++) { const y = 0.5 + k * 0.3; box(x0 + 0.05, x1 - 0.05, y - 0.02, y, z - 0.055, z + 0.005, STEEL); for (let i = 0; i < 12; i++) { const x = x0 + 0.105 + i * 0.0865; if (Math.abs(x - (x0 + x1) / 2) > 0.045 && !(k === 2 && i === 4)) b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.115, 12), c(i % 6 < 5 ? "#a8234a" : "#f6e9c8"), new THREE.Matrix4().makeTranslation(x, y + 0.058, z - 0.02)); } } }
  // What there is, over all of it, by name.
  for (const [x0, x1, on, words, food] of [[0.36, 1.62, three, "CAN OF POP", "cup"], [1.7, 3.32, two, "WINGS & CHIPS", "wings"], [3.4, 4.72, one, "BURGER", "burger"], [4.8, R - 0.12, three, "", ""]]) {
    if (x1 - x0 < 0.4) continue;
    f.slab(x0, x1, 2.04, 2.62, BACK + 0.12, c("#26292c"), BACK); f.quad(x0 + 0.03, x1 - 0.03, 2.07, 2.59, BACK + 0.13, c(on), PRINT);
    if (words) { menu(b, put, undefined, [food], [x0 + 0.06, 2.1, 0.46, 0.46], BACK + 0.14, { base: PRINT }); f.words([[words, inkOn(on)]], (x0 + 0.54 + x1 - 0.06) / 2, 2.26, 0.16, x1 - x0 - 0.66, BACK + 0.14, { lit: 1 }); } else emblem((x0 + x1) / 2, 2.33, 0.46, x1 - x0 - 0.16, BACK + 0.14, on, PRINT);
  }
}

const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/**
 * The inside of `shop`, which has a `room` and somebody at work in it, the `who`th of them. `shut` is its front as it is from
 * outside. It is fitted out the first time that somebody goes in.
 */
export function createCounter(shop, who, { plate, material, ground, shut, calm = false }) {
  const [ax, ay, bx, by] = shop.wall, full = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / full, dy = (by - ay) / full, z = face(builder(), shop.wall, ground).at(0, 0, 0)[1];
  const stairs = shop.entry?.wide ?? 0, l = full - stairs; // the way up to the flats is beside the shop
  const group = new THREE.Group(), out = v3(dy, 0, dx), way = new THREE.Matrix4().makeBasis(v3(dx, 0, -dy), v3(0, 1, 0), out).setPosition(ax + dx * stairs, z, -(ay + dy * stairs)), tubes = out.clone().multiplyScalar(0.62).addScaledVector(v3(dx, 0, -dy), 0.3).add(v3(0, 0.72, 0)).normalize();
  const indoors = solidMaterial({ ...plate, uTubes: { value: tubes } }, { marks: ROOM, settles: false, head: "uniform vec3 uTubes;" });
  group.applyMatrix4(way);
  const put = (shape, paint = indoors) => { const m = new THREE.Mesh(shape, paint); m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; }, add = (build) => { const b = builder(); build(b); return put(b.geometry()); };
  // Shops are drawn deeper than some of the buildings that they are in. What a neighbour has in here is put just behind the walls of the room before they are drawn.
  const shell = add((b) => { const L = 0.05, R = l + 0.02, U = HIGH + 0.05, D = FLOOR - 0.05, B = BACK - 0.05; for (const four of [[[L, D, B], [R, D, B], [R, U, B], [L, U, B]], [[L, D, 0], [L, D, B], [L, U, B], [L, U, 0]], [[R, D, 0], [R, D, B], [R, U, B], [R, U, 0]], [[L, D, 0], [R, D, 0], [R, D, B], [L, D, B]], [[L, U, 0], [R, U, 0], [R, U, B], [L, U, B]]]) b.quad(...four, c(shop.front), 0, [0, 1, 0]); });
  shell.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide });
  shell.renderOrder = 1;
  const first = add((b) => b.box(0, 0, 0, 0.01, 0.01, 0.01, c(shop.front))); // something for the shaders to be made ready with
  let goods = {}, staff = null;
  function fitOut() {
    group.remove(first);
    add((b) => furnish(b, shop, l));
    put(frontsShape([{ ...shop, wall: [0, 0, full, 0], open: "through" }], () => 0), material).position.x = -stairs;
    goods = { wings: add((b) => { wingsBox({ into: b }); }), burger: add((b) => { wrapper(b); burger(b, new THREE.Matrix4().makeTranslation(0, 0.002, 0)); }), pop: add((b) => popCan(b)) };
    goods.wings.rotation.y = Math.PI;
    staff = createPerson(staffOf(LOOKS[who % LOOKS.length], trimOf(shop), shop.counter[0]), { material: indoors, casts: { add: (m) => { m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; } }, ground: () => FLOOR, seed: 23 + who, calm });
    staff.show();
  }
  group.visible = false;
  const asked = [], home = { to: HOME, face: Math.PI };
  let job = null, greets = 0; // seconds left of a wider smile
  const back = way.clone().invert(), world = ([x, y, d]) => v3(x, y, d).applyMatrix4(way);
  function reset() { asked.length = 0; job = null; for (const m of Object.values(goods)) m.visible = false; greets = 6; staff.place(...HOME, Math.PI); staff.move(1 / 30, home); }
  return {
    group, shop,
    /** Where the eyes of whoever is being served are, and the way to the counter as a bearing in degrees. */
    eye: world([2.5, FLOOR + 1.6, -0.98]), faces: (Math.atan2(-out.x, out.z) * 180) / Math.PI,
    /** Where a thing is kept, in the world. */
    at: (kind) => world(KEPT[kind].at),
    get busy() { return !!job || asked.length > 0; },
    show(on) { if (group.visible === on) return; group.visible = on; shut.visible = !on; if (!on) return; if (!staff) fitOut(); reset(); },
    /** Asks for something, and calls `then` as it is put on the counter. */
    ask(kind, then) { asked.push({ kind, then, t: 0, stage: "to" }); },
    /** `eye` is where whoever is being served has their eyes. */
    move(dt, eye) {
      if (!group.visible) return;
      job ??= asked.shift() ?? null;
      const look = v3().copy(eye).applyMatrix4(back).toArray();
      greets = Math.max(0, greets - dt);
      home.smiles = greets > 0 || job?.stage === "give" ? 1 : 0.4;
      if (!job) return staff.move(dt, { ...home, look });
      const { kind, stage } = job, kept = KEPT[kind], thing = goods[kind], { hands } = staff.body.joints, close = ([x, d], by) => Math.hypot(staff.at[0] - x, staff.at[2] - d) < by;
      job.t += dt;
      const next = (stage) => { job.stage = stage; job.t = 0; };
      const reach = ([x, y, d]) => [-1, 1].map((s) => ({ at: [x + s * 0.09 * (staff.at[2] < d ? -1 : 1), y + 0.02, d], pole: [s * 0.7, -0.6, 0.1] }));
      const low = kind === "pop" ? [1.0, 1.3, -3.75] : [kept.at[0], 1.32, -2.95];
      if (stage === "to") { staff.move(dt, { to: kept.from, look: kept.at }); if (close(kept.from, 0.12) || job.t > 3) next("take"); }
      else if (stage === "take") { staff.move(dt, { to: kept.from, face: kind === "pop" ? 0 : Math.PI, look: kept.at, hands: job.t < 0.75 ? reach(low) : reach([staff.at[0], 1.2, staff.at[2] + (kind === "pop" ? -0.3 : 0.32)]) }); if (job.t > 0.6) thing.visible = true; if (job.t > 0.95) next("back"); }
      else if (stage === "back") { staff.move(dt, { ...home, face: null, speed: 1.3, hands: [-1, 1].map((s) => () => { const { front, x } = staff.body.trunk; return { at: [staff.at[0] + front[0] * 0.32 + x[0] * s * 0.09, 1.2, staff.at[2] + front[2] * 0.32 + x[2] * s * 0.09], pole: [s * 0.7, -0.6, 0.1] }; }) }); if (close(HOME, 0.1) || job.t > 3) next("give"); }
      else { const put = job.t < 0.7; staff.move(dt, { ...home, look: put ? HANDED : look, ...(put && { hands: reach([HANDED[0], HANDED[1] + 0.06, HANDED[2] - 0.12]) }) }); if (!put && job.then) { job.then(); job.then = null; } }
      if (thing.visible) {
        const [p, q] = hands, held = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2 + 0.03];
        if (stage !== "give") thing.position.fromArray(held);
        else if (job.t < 0.7) thing.position.lerp(v3(...HANDED), ease(job.t / 0.7));
        else {
          // It stands there long enough to be seen, and then goes in the bag.
          const k = ease((job.t - 1.5) / 0.55);
          thing.position.set(HANDED[0], HANDED[1] + 0.1 * Math.sin(Math.PI * k) - 0.75 * k * k, HANDED[2] + 1.35 * k);
          if (k >= 1) { thing.visible = false; job = null; }
        }
      }
    },
  };
}
