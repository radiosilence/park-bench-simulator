import * as THREE from "three";
import { BONE, Body, proportions, restOf } from "./body.js";
import { Spring, Springs, TAU, add, ahead, across, axes, clamp, cross, from, lerp, mix, smooth, sub, unit } from "./motion.js";
import { joint, shade, skinned, skinner } from "./skin.js";
import { Bag, dressLead, Lead, LEAD_BONES, Tail, TRUNK } from "./lead.js";

// Everybody who is not the sitter, made of the same cut shapes over the same bones, and told apart by what they wear, what
// they carry and how they go about it. Nobody here is anybody.
const DARK = "#2f3b44", STEEL = "#59646b", SIDES = [-1, 1], X = BONE.extra;

/** The clothes and the head, on the bones of somebody with the lengths `p`. */
function clothe(s, look, p) {
  const { skin = "#d9a077", hair = "#5a4236", coat = "#3f7580", legs = "#4d5a62", shoes = "#6b4a3a", sole = "#efe2c4", skirt = 0.62, bare, head = {}, collar } = look, t = p.tall, w = 0.55 * p.build + 0.45, H = p.hip;
  const thighs = ([x, y]) => { const low = smooth(H + 0.06 * t - y, 0, 0.26 * t) * 0.92, side = clamp(0.5 + x / (0.1 * t), 0, 1); return [BONE.pelvis, 1 - low, BONE.thigh[0], low * (1 - side), BONE.thigh[1], low * side]; };
  for (const [i, side] of SIDES.entries()) {
    const x = side * p.aside, knee = H - p.thigh, [T, S, F, O] = [BONE.thigh[i], BONE.shin[i], BONE.foot[i], BONE.toe[i]];
    const down = (at) => (at[1] > H - 0.09 * t ? joint(BONE.pelvis, T, H, 0.09 * t)(at) : joint(T, S, knee, 0.055 * t)(at)), cloth = shade(legs, i ? 1 : 0.93);
    const long = [[H + 0.05, 0.072], [H - 0.06, 0.08], [H - 0.2, 0.077], [knee + 0.09, 0.068], [knee + 0.045, 0.066], [knee, 0.066], [knee - 0.045, 0.065], [knee - 0.09, 0.062], [knee - 0.2, 0.058], [p.ankle + 0.03, 0.055]];
    const ring = ([y, r]) => [x, y, 0, r * t * mix(1, w, 0.7)];
    s.tube(down, (bare ? long.slice(0, 5) : long).map(ring), cloth, { sides: 14 });
    if (bare) { s.tube(down, long.slice(3).map(([y, r]) => ring([y, r * 0.76])), shade(bare, i ? 1 : 0.93), { sides: 12 }); s.tube(S, [[x, 0.2 * t, 0, 0.044 * t], [x, 0.09 * t, 0, 0.041 * t]], "#e9e2cf", { sides: 12 }); }
    const split = ([, , z]) => { const k = smooth(-z, p.ball - 0.03 * t, p.ball + 0.03 * t); return [F, 1 - k, O, k]; }, at = (y, z, r) => [x, y * t, z * t, r * t];
    s.tube(split, [at(0.052, 0.068, 0.022), at(0.054, 0.045, 0.038), at(0.058, 0, 0.045), at(0.05, -0.06, 0.044), at(0.044, -0.11, 0.046), at(0.041, -0.15, 0.044), at(0.036, -0.19, 0.034), at(0.031, -0.212, 0.014)], shade(shoes, i ? 1 : 0.93), { sides: 12, squash: 0.84 });
    s.tube(F, [at(0.05, 0.005, 0.043), at(0.1, 0.005, 0.043)], shade(shoes, i ? 1 : 0.93), { sides: 12 });
    for (const [z, long] of [[-0.018, 0.17], [-0.12, 0.05], [-0.168, 0.07]]) s.box(z < -0.14 ? O : z < -0.1 ? split : F, x, 0.01 * t, z * t, 0.078 * t, 0.02 * t, long * t, sole);
  }
  // Up to the neck, which is wider than it is deep.
  const waist = joint(BONE.chest, BONE.pelvis, H + 0.1 * t, 0.1 * t), torso = [[-0.05, 0.168], [0.06, 0.16], [0.15, 0.152], [0.26, 0.16], [0.36, 0.162], [0.42, 0.146], [0.465, 0.104], [0.5, 0.062]].map(([y, r]) => [0, H + y * t, 0.004, r * t * w]);
  s.tube(waist, torso, coat, { sides: 22, squash: 0.72 });
  if (skirt < 0.85) { const hem = skirt * t, drop = H - hem; s.tube(thighs, [0.1, 0.03, -0.25 * drop, -0.5 * drop, -0.75 * drop, -drop].map((y, i) => [0, H + y, 0.004, (0.17 + 0.007 * i) * t * w]), coat, { sides: 22, squash: 0.76 }); }
  // The front edge of the coat, a collar, and a pocket either side.
  const front = (y) => -0.155 * 0.72 * t * w - 0.004;
  if (look.open !== false) { for (const [y0, y1] of [[H + 0.36 * t, H + 0.12 * t], [H + 0.12 * t, Math.max(skirt * t, H - 0.05 * t) + 0.01]]) s.tube(y0 > H + 0.2 * t ? waist : thighs, [[0.012, y0, front(y0), 0.006], [0.016, (y0 + y1) / 2, front(y1) - 0.004, 0.006], [0.016, y1, front(y1) - 0.006, 0.006]], shade(coat, 0.72), { sides: 5 }); }
  s.tube(BONE.chest, [[0, H + 0.455 * t, 0.005, 0.088 * t * w], [0, H + 0.51 * t, 0.012, 0.066 * t]], collar ?? shade(coat, 0.86), { sides: 16, squash: 0.85 });

  for (const [i, side] of SIDES.entries()) {
    const x = side * p.shoulder[0], y = H + p.shoulder[1], elbow = y - p.upper, wrist = elbow - p.fore, sleeve = shade(look.sleeve ?? coat, i ? 0.86 : 0.8), bends = ([, h]) => { const k = smooth(h, elbow - 0.05 * t, elbow + 0.05 * t); return h > y - 0.02 * t ? [BONE.upper[i], 0.75, BONE.chest, 0.25] : [BONE.upper[i], k, BONE.fore[i], 1 - k]; };
    const r = (k) => k * t * mix(1, w, 0.8), short = look.short;
    s.ball(([, h]) => (h > y ? [BONE.upper[i], 0.6, BONE.chest, 0.4] : [BONE.upper[i], 1]), x, y - 0.004, 0, r(0.054), r(0.05), r(0.055), sleeve);
    const arm = [[y - 0.01, 0.052], [y - 0.12 * t, 0.053], [elbow + 0.06 * t, 0.051], [elbow + 0.025 * t, 0.05], [elbow, 0.05], [elbow - 0.03 * t, 0.049], [elbow - 0.07 * t, 0.047], [wrist + 0.02 * t, 0.043]];
    s.tube(bends, (short ? arm.slice(0, 3) : arm).map(([h, k]) => [x, h, 0, r(k)]), sleeve, { sides: 12 });
    if (short) s.tube(bends, arm.slice(1).map(([h, k]) => [x, h, 0, r(k * 0.78)]), shade(skin, i ? 0.96 : 0.9), { sides: 10 });
    s.tube(joint(BONE.fore[i], BONE.hand[i], wrist, 0.02), [[x, wrist + 0.03, 0, 0.03 * t], [x, wrist - 0.01, 0, 0.029 * t]], skin, { sides: 9 });
    s.ball(BONE.hand[i], x, wrist - 0.045 * t, -0.004, 0.026 * t, 0.047 * t, 0.036 * t, look.gloves ?? skin);
    s.ball(BONE.hand[i], x - side * 0.012, wrist - 0.03 * t, -0.036 * t, 0.013 * t, 0.026 * t, 0.014 * t, look.gloves ?? skin, { turn: [0.5, 0, 0], fine: 8 });
  }

  // Head: a jaw, a nose to say which way it is going, and whatever is on top.
  const N = H + p.neck, B = BONE.head, u = (k) => k * t, b = (x, y, z, rx, ry, rz, colour, more) => s.ball(B, u(x), N + u(y), u(z), u(rx), u(ry), u(rz), colour, more);
  s.tube(joint(B, BONE.chest, N + u(0.05), u(0.05)), [[0, N - u(0.05), u(0.004), u(0.05)], [0, N + u(0.03), 0, u(0.047)], [0, N + u(0.1), 0, u(0.047)]], shade(skin, 0.88), { sides: 12 });
  b(0, 0.155, 0, 0.083, 0.106, 0.092, skin, { fine: 20 });
  b(0, 0.1, -0.03, 0.056, 0.05, 0.056, skin);
  b(0, 0.146, -0.094, 0.0155, 0.026, 0.024, skin, { fine: 10 });
  for (const k of SIDES) { b(k * 0.033, 0.172, -0.085, 0.0072, 0.0095, 0.005, DARK, { fine: 8 }); if (!head.moves) b(k * 0.034, 0.194, -0.084, 0.017, 0.0038, 0.005, shade(hair, 0.85), { fine: 8, turn: [0, 0, -k * 0.12] }); b(k * 0.084, 0.148, 0.004, 0.013, 0.026, 0.019, shade(skin, 0.94), { fine: 10 }); }
  if (!head.moves) b(0, 0.107, -0.0845, 0.018, 0.0032, 0.005, shade(skin, 0.68), { fine: 8 });
  if (head.beard) { b(0, 0.094, -0.036, 0.066, 0.058, 0.058, head.beard); b(0, 0.121, -0.083, 0.03, 0.009, 0.016, head.beard); }
  if (hair) {
    b(0, 0.192, 0.022, 0.091, 0.092, 0.09, hair, { fine: 20 });
    b(0, 0.14, 0.05, 0.077, 0.075, 0.052, hair);
    if (head.long) { b(0, 0.09, 0.052, 0.08, 0.05 + head.long, 0.05, hair); for (const k of SIDES) b(k * 0.066, 0.11, 0.022, 0.028, 0.055 + head.long * 0.6, 0.04, hair); }
    if (head.bun) b(0, 0.25, 0.07, 0.042, 0.042, 0.042, hair);
  }
  head.draw?.({ b, s, N, u, B });
}

// --- what goes on heads
export const flatCap = (colour) => ({ b }) => { b(0, 0.238, 0.004, 0.1, 0.04, 0.108, colour); b(0, 0.222, -0.088, 0.066, 0.011, 0.045, shade(colour, 0.85)); };
export const cap = (colour) => ({ b }) => { b(0, 0.222, 0.008, 0.094, 0.066, 0.098, colour); b(0, 0.212, -0.098, 0.062, 0.009, 0.058, shade(colour, 0.85)); };
export const bobble = (colour, pom) => ({ b, s, N, u, B }) => { s.tube(B, [[0, N + u(0.185), u(0.006), u(0.098)], [0, N + u(0.215), u(0.006), u(0.099)]], shade(colour, 0.84), { sides: 18 }); b(0, 0.222, 0.008, 0.094, 0.085, 0.096, colour); b(0, 0.315, 0.012, 0.034, 0.034, 0.034, pom); };
const band = (colour) => ({ s, N, u, B }) => s.tube(B, [[0, N + u(0.198), u(0.004), u(0.0935)], [0, N + u(0.224), u(0.006), u(0.0915)]], colour, { sides: 18 });
export const felt = (colour, ribbon) => ({ b, s, N, u, B }) => { b(0, 0.225, 0.004, 0.142, 0.012, 0.15, colour); s.tube(B, [[0, N + u(0.226), u(0.006), u(0.099)], [0, N + u(0.3), u(0.012), u(0.082)], [0, N + u(0.318), u(0.012), u(0.05)]], colour, { sides: 18 }); s.tube(B, [[0, N + u(0.232), u(0.006), u(0.1)], [0, N + u(0.256), u(0.007), u(0.0965)]], ribbon, { sides: 18 }); };

/** A mouth that can smile and brows that go up with it, on five bones, for a look whose head `moves`. */
export const FACE_BONES = 5;
export function dressFace(s, { skin, hair }) {
  s.cord([X, X + 1, X + 2], 0.0042, shade(skin, 0.55), { sides: 6 });
  for (const [i, k] of SIDES.entries()) s.ball(X + 3 + i, 0, 0, 0, 0.017, 0.0038, 0.005, shade(hair, 0.85), { fine: 8, turn: [0, 0, -k * 0.12] });
}
/** Puts the face on: `glad` is from 0, at rest, to 1. */
export function drawFace(b, glad) {
  // A cord is as long behind its bones as it is wide, unless they have no depth.
  const at = (x, y, f) => from(b.neck, b.skull, x, y, f), flat = { x: b.skull.x, y: b.skull.y, z: [0, 0, 0] };
  for (const [i, k] of SIDES.entries()) { b.put(i * 2, at(k * mix(0.021, 0.029, glad), mix(0.1085, 0.115, glad), mix(0.0855, 0.0835, glad)), flat); b.put(3 + i, at(k * 0.034, mix(0.195, 0.2, glad), 0.084), b.skull); }
  b.put(1, at(0, mix(0.1045, 0.088, glad), mix(0.09, 0.0965, glad)), flat);
}

const PLAIN = 15, ROUND = 4; // metres off, beyond which nobody could count the sides of a sleeve, and how far anything of theirs is from them
const shapes = new WeakMap(); // by material, since that is made and thrown away with each afternoon

/**
 * Somebody who can be drawn and moved. `look` is what they wear, their `manner`, how many bones their things need
 * (`extra`), and two functions: `dress` builds the things and `carry` moves them.
 */
export function createPerson(look, { material, casts, ground, seed = 1, calm = false }) {
  const body = new Body(look.manner, { ground, extra: look.extra ?? 0, seed, calm }), known = shapes.get(material) ?? new Map();
  shapes.set(material, known);
  if (!known.has(look)) known.set(look, [false, true].map((plain) => { const s = skinner({ plain }), p = proportions(body.manner); clothe(s, look, p); look.dress?.(s, p, restOf(p)); return s.geometry(); }));
  const forms = known.get(look), mesh = casts.add(skinned(forms[0], material, body.bones)), things = look.things?.(body) ?? {};
  // The bones say where the mesh is, so nothing else could tell whether it can be seen. `casts.look` keeps this up for everybody it has.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), ROUND);
  Object.assign(mesh.userData, { forms, look(eye) { const [x, y, z] = body.at; mesh.boundingSphere.center.set(x, y + 1, z); return forms[mesh.boundingSphere.center.distanceTo(eye) > PLAIN ? 1 : 0]; } });
  mesh.visible = false;
  /** What they have with them comes along when they turn up somewhere. */
  const comes = () => { things.place?.(body); for (const one of Object.values(things)) for (const thing of [one].flat()) if (thing instanceof Lead || thing instanceof Bag || thing instanceof Tail) thing.place(); };
  return {
    body, mesh, look, things,
    get at() { return body.at; },
    show(on = true) { mesh.visible = on; },
    place(x, z, yaw) { body.place(x, z, yaw); comes(); return this; },
    sitDown(sit) { body.sitDown(sit); comes(); return this; },
    /** Moves them on by `dt` seconds, about whatever `want` says, and their things with them. */
    move(dt, want = {}) {
      if (!body.trunk) body.build(want);
      const mine = look.want?.(body, want, things);
      body.move(dt, mine ? { ...want, ...mine } : want);
      look.carry?.(body, dt, want, things);
    },
  };
}

// --- things that hang, roll and trail
/** Places the three bones of a cord. */
export function string(body, i, a, m, z) {
  const way = unit(sub(z, a)), x = unit(cross(way, Math.abs(way[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), all = { x, y: cross(x, way), z: [0, 0, 0] };
  body.put(i, a, all); body.put(i + 1, m, all); body.put(i + 2, z, all);
}
const spokes = (s, bone, x, r, wide, colour, rim = DARK) => { s.disc(bone, x, 0, 0, r, wide, rim, 20); s.disc(bone, x, 0, 0, r * 0.72, wide * 1.25, colour, 16); for (let k = 0; k < 3; k++) s.on(bone, (q) => q.add(new THREE.BoxGeometry(wide * 1.5, r * 1.36, r * 0.12).rotateX((k * Math.PI) / 3), shade(rim, 1.2), new THREE.Matrix4().makeTranslation(x, 0, 0))); };
/** How far round a wheel is after `far` metres. */
const roll = (far, r) => axes(0, far / r);
const turned = (yaw, far, r) => { const a = roll(far, r), b = axes(yaw), to = (v) => [b.x[0] * v[0] - b.front[0] * v[2], v[1], b.x[2] * v[0] - b.front[2] * v[2]]; return { x: to(a.x), y: to(a.y), z: to(a.z) }; };
export const both = (fn) => [fn(-1), fn(1)];

const PLANT = (s, bone, leaves, y, z) => {
  s.tube(bone, [[0, y - 0.1, z, 0.085], [0, y + 0.1, z, 0.115], [0, y + 0.105, z, 0.1]], "#b8653f", { sides: 16 });
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = 0.2 + 0.055 * (i % 3), up = 0.3 + 0.07 * (i % 4), dir = [Math.cos(a), Math.sin(a)], side = [Math.sin(a) * 0.045, -Math.cos(a) * 0.045], green = i % 2 ? "#4f8a45" : "#6fa04c", root = [0, y + 0.08, z], tip = [dir[0] * r * 1.3, y + 0.1 + up, z + dir[1] * r * 1.3], m = [dir[0] * r * 0.5, y + 0.1 + up * 0.68, z + dir[1] * r * 0.5];
    s.on(([, h]) => { const k = smooth(h, y + 0.1, y + 0.5); return [bone, 1 - k, leaves, k]; }, (q) => { q.tri(root, [m[0] + side[0], m[1], m[2] + side[1]], tip, shade(green, 1)); q.tri(root, tip, [m[0] - side[0], m[1], m[2] - side[1]], shade(green, 0.86)); });
  }
};
/** Puts something down beside the feet of whoever has sat down, and picks it up again. */
export const setDown = (body) => smooth(body.seated, 0.35, 1.1);

/** Who may go by. */
export const FIGURES = {
  coat: {
    manner: { speed: 1.25, cycle: 1.05, arms: 0.42, lean: 0.03 }, coat: "#c2553f", legs: "#3e4c58", hair: "#3b322e", skirt: 0.46, extra: 3,
    dress(s, p) { const N = p.hip + p.neck; s.tube(BONE.chest, [[0, N - 0.045, -0.004, 0.092], [0, N + 0.005, 0.006, 0.088], [0, N + 0.04, 0.01, 0.07]], "#e6b04a", { sides: 16, squash: 0.92 }); s.cord([X, X + 1, X + 2], 0.02, "#e6b04a", { sides: 8, squash: 2.6 }); },
    things: () => ({ tail: new Tail({ long: 0.5 }) }),
    carry(b, dt, want, { tail }) { const top = b.chestAt(0.05, b.p.neck - 0.02, -0.085); string(b, 0, top, ...tail.move(b, top, dt)); },
  },
  stick: {
    manner: { speed: 0.6, cycle: 1.3, duty: 0.7, tall: 0.94, lean: 0.2, stoop: 0.9, crouch: 0.035, arms: 0.2, hips: 0.6, lift: 0.035, push: 0.35, strike: 0.12, sway: 0.85, brisk: 0.7, limp: 0.35, curious: 1.3 }, coat: "#8a7a55", legs: "#59646b", hair: "#e8e4d8", skirt: 0.6, head: { draw: flatCap("#5f7360") }, extra: 1,
    dress(s) { s.tube(X, [[0, 0, 0, 0.012], [0, 0.8, 0, 0.013]], "#6b4a3a", { sides: 7 }); s.tube(X, [[0, 0.8, 0.05, 0.016], [0, 0.822, 0.02, 0.018], [0, 0.818, -0.05, 0.016]], "#4d3529", { sides: 8 }); },
    /** The stick goes with the far foot, and stays put as long as that does. */
    want(b, want) { return { hands: [want.hands?.[0], () => { const top = stickAt(b); return { at: top.hand, pole: [0.6, -0.7, -0.3] }; }] }; },
    carry(b) { const { tip, hand } = stickAt(b), y = unit(sub(hand, tip)), x = unit(cross(ahead(b.yaw.x), y)); b.put(0, tip, { x, y, z: cross(x, y) }); },
  },
  jogger: { manner: { speed: 2.7, cycle: 0.72, duty: 0.36, lift: 0.17, push: 1.15, strike: 0.12, arms: 0.8, elbow: 1.35, lean: 0.13, bounce: 0.03, low: 0.19, sway: 0.3, hips: 1.3, crouch: 0.05, brisk: 1.2, curious: 0.4 }, coat: "#e0863a", legs: "#2f4b63", bare: "#a8714e", skin: "#a8714e", hair: "#2f2622", shoes: "#e9e2cf", sole: "#c2553f", skirt: 0.86, short: true, open: false, head: { draw: band("#e6b04a") } },
  pram: {
    manner: { speed: 1.05, cycle: 1.05, arms: 0, lean: 0.08 }, coat: "#6f8f5a", legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", head: { long: 0.05 }, extra: 4,
    dress(s) {
      const F = "#2f7f86";
      for (const k of SIDES) { s.tube(X, [[k * 0.19, 0.99, 0.5, 0.014], [k * 0.22, 0.62, 0.12, 0.014], [k * 0.23, 0.17, -0.3, 0.014]], STEEL, { sides: 7 }); s.tube(X, [[k * 0.23, 0.17, 0.27, 0.014], [k * 0.22, 0.55, -0.12, 0.014]], STEEL, { sides: 7 }); }
      s.tube(X, [[-0.2, 0.99, 0.5, 0.017], [0.2, 0.99, 0.5, 0.017]], DARK, { sides: 7 });
      s.tube(X + 1, [[0, 0.52, 0.27, 0.05], [0, 0.55, 0.24, 0.16], [0, 0.56, 0, 0.2], [0, 0.57, -0.28, 0.18], [0, 0.6, -0.37, 0.06]], F, { sides: 16, squash: 0.75 });
      s.on(X + 1, (q) => q.add(new THREE.SphereGeometry(0.21, 18, 10, 0, TAU, 0, Math.PI / 2).scale(1, 1.35, 1).rotateX(0.35), shade("#256269", 1), new THREE.Matrix4().makeTranslation(0, 0.64, -0.17)));
      s.tube(X + 1, [[0, 0.71, 0.22, 0.1], [0, 0.69, -0.2, 0.12]], "#f3e7cb", { sides: 14, squash: 0.5 });
      s.ball(X + 1, 0, 0.77, -0.13, 0.065, 0.07, 0.065, "#d9a077"); s.ball(X + 1, 0, 0.8, -0.125, 0.068, 0.05, 0.066, "#e6b04a");
      for (const [bone] of [[X + 2], [X + 3]]) for (const k of SIDES) spokes(s, bone, k * 0.24, 0.135, 0.03, "#f3e7cb");
    },
    things: () => ({ yaw: new Spring(1.4), rock: new Spring(1.6, 0.2), far: 0 }),
    want: (b, want, t) => ({ hands: both((k) => ({ at: ahead1(b, t, k * 0.15, 0.99, -0.5), pole: [k * 0.5, -0.8, -0.4] })) }),
    carry(b, dt, want, t) {
      t.yaw.bear(b.yaw.x, dt); t.far += b.speed * dt;
      const a = axes(t.yaw.x), jog = 0.012 * Math.sin(t.far * 21) * Math.min(1, b.speed) * b.calm, rock = t.rock.to(want.beat ? 0.1 * Math.sin(Math.PI * want.beat.steps) * b.calm : clamp((b.vx.v * a.front[0] + b.vz.v * a.front[2]) * -0.05, -0.1, 0.1), dt);
      b.put(0, ahead1(b, t, 0, 0, 0), a);
      const hinge = [0, 0.4, 0], r = axes(t.yaw.x, rock + jog), at = ahead1(b, t, 0, 0.4, 0);
      b.put(1, from(at, r, -hinge[0], -hinge[1], 0), r);
      b.put(2, ahead1(b, t, 0, 0.135, 0.3), turned(t.yaw.x, t.far, 0.135)); b.put(3, ahead1(b, t, 0, 0.135, -0.27), turned(t.yaw.x, t.far, 0.135));
    },
  },
  plank: {
    manner: { speed: 1.05, cycle: 1.05, arms: 0.4, lean: -0.02, crouch: 0.03, bounce: 0.014, sway: 0.7, curious: 0.5 }, coat: "#d9c8a0", legs: "#3e5a78", hair: "#8a5a34", skirt: 0.8, open: false, extra: 3,
    dress(s) { s.on(([, , z]) => { const k = Math.min(1, Math.abs(z) / 1.42) ** 2; return [X, 1 - k, z < 0 ? X + 1 : X + 2, k]; }, (q) => { for (let i = 0; i < 8; i++) q.box(0, 0, -1.42 + (i + 0.5) * 0.355, 0.2, 0.045, 0.355, shade("#c9935a", i % 2 ? 1 : 0.985)); }); },
    things: () => ({ yaw: new Spring(1.1, 0.55), pitch: new Spring(1.1, 0.35), whip: new Spring(2.4, 0.12) }),
    want: (b) => ({ hands: [null, { at: b.trunk ? b.chestAt(0.24, b.p.neck + 0.03, 0.24) : b.at, pole: [0.5, -0.8, 0.1] }] }),
    carry(b, dt, want, t) {
      t.yaw.bear(b.yaw.x, dt);
      const a = axes(t.yaw.x, t.pitch.to(0.07 + b.pitch.x * 0.4, dt), b.list.x * 0.5), at = b.chestAt(0.2, b.p.neck + 0.035, 0.02), was = t.high ?? at[1], y = t.whip.to(clamp((was - at[1]) / dt, -1, 1) * 0.16 * b.calm, dt);
      t.high = at[1];
      b.put(0, at, a); b.put(1, add(at, [0, y, 0]), a); b.put(2, add(at, [0, y, 0]), a);
    },
  },
  scooter: {
    manner: { ride: true, tall: 0.68, build: 0.95, speed: 2.1, cycle: 1, lean: 0.14, arms: 0, crouch: 0.06, brisk: 0.9, curious: 1.4, bounce: 0 }, coat: "#e6b04a", legs: "#2f7f86", hair: "#c27a3c", shoes: "#c2553f", skirt: 0.8, head: { draw: bobble("#c2553f", "#efe2c4") }, extra: 3,
    dress(s) {
      s.box(X, 0, 0.09, 0.02, 0.11, 0.022, 0.5, "#c9c2ae"); s.tube(X, [[0, 0.09, -0.22, 0.018], [0, 0.16, -0.33, 0.018], [0, 0.72, -0.25, 0.015]], STEEL, { sides: 8 }); s.tube(X, [[-0.17, 0.72, -0.25, 0.015], [0.17, 0.72, -0.25, 0.015]], "#c2553f", { sides: 8 });
      spokes(s, X + 1, 0, 0.065, 0.035, "#e9dcb8"); spokes(s, X + 2, 0, 0.065, 0.035, "#e9dcb8");
    },
    things: () => ({ far: 0, lean: new Spring(1.6, 0.6) }),
    want: (b) => { const a = axes(b.yaw.x); return { hands: both((k) => ({ at: from(b.at, a, k * 0.14, 0.72, 0.25), pole: [k * 0.7, -0.6, -0.2] })) }; },
    carry(b, dt, want, t) { t.far += b.speed * dt; const a = axes(b.yaw.x, 0, t.lean.to(clamp(b.yaw.v * 0.1, -0.2, 0.2), dt)); b.put(0, b.at, a); b.put(1, from(b.at, a, 0, 0.065, 0.34), turned(b.yaw.x, t.far, 0.065)); b.put(2, from(b.at, a, 0, 0.065, -0.3), turned(b.yaw.x, t.far, 0.065)); },
  },
  dogwalker: { manner: { speed: 1.2, cycle: 1.0, arms: 0.5, lean: 0.02 }, coat: "#3e5a78", legs: "#7a6a4f", hair: "#b9b4a6", skirt: 0.62, head: { draw: bobble("#6f8f5a", "#efe2c4") }, dog: 0, extra: LEAD_BONES,
    dress(s) { dressLead(s, X, "#c2553f", { worn: true }); },
    things: () => ({ lead: new Lead({ long: 2 }) }),
    want: (b, want, t) => ({ hands: [want.hands?.[0], t.dog ? () => { const pull = sub(t.dog.collar(), b.chestAt(0.2, 0, 0.1)), far = Math.hypot(...pull); return { at: add(b.chestAt(0.24, 0.02, 0.2), pull, (0.1 * clamp(far - 1, 0, 1)) / far), pole: [0.6, -0.7, -0.4] }; } : null] }),
    carry(b, dt, want, { dog, lead }) { if (!dog) return; const hand = add(b.joints.hands[1], [0, -0.05, 0]); lead.move(hand, b.yaw.x, dt, { other: dog.collar(), worn: true }); lead.draw(b, 0, hand); },
  },
  trolley: {
    manner: { speed: 0.85, cycle: 1.1, tall: 0.92, build: 1.1, arms: 0.35, lean: 0.1, stoop: 0.3, hips: 1.2, sway: 0.75, curious: 1.2 }, coat: "#7d5a78", legs: "#4a4f63", hair: "#d8d2c4", skirt: 0.45, head: { bun: true, draw: felt("#5f7360", "#e6b04a") }, extra: 2,
    dress(s) {
      s.tube(X, [[0, 0.1, 0.02, 0.014], [0, 0.98, 0.02, 0.014]], STEEL, { sides: 7 }); s.tube(X, [[-0.12, 0.98, 0.02, 0.017], [0.12, 0.98, 0.02, 0.017]], DARK, { sides: 7 });
      s.box(X, 0, 0.44, -0.12, 0.36, 0.62, 0.24, "#b8453a"); s.box(X, 0, 0.77, -0.12, 0.38, 0.06, 0.26, "#8f3630");
      for (const y of [0.24, 0.42, 0.6]) s.box(X, 0, y, -0.12, 0.366, 0.03, 0.246, "#e9dcb8");
      for (const x of [-0.11, 0.03, 0.12]) s.box(X, x, 0.44, -0.12, 0.022, 0.61, 0.247, "#2f4b63");
      for (const k of SIDES) spokes(s, X + 1, k * 0.2, 0.1, 0.035, "#e9dcb8");
    },
    things: () => ({ at: null, far: 0, yaw: 0, place() { this.at = null; } }),
    want: (b) => ({ hands: [null, () => ({ at: b.seated > 0.4 ? b.chestAt(0.42, 0.1, 0.28) : b.chestAt(0.27, -0.16, -0.26), pole: [0.3, -0.8, -0.6] })] }),
    /** It is pulled, so it goes where the hand has been. */
    carry(b, dt, want, t) {
      const top = add(b.joints.hands[1], [0, -0.03, 0]), g = b.ground(top[0], top[2]), long = 0.98, high = Math.min(long * 0.985, top[1] - g - 0.1), reach = Math.sqrt(long * long - high * high);
      t.at ??= add(top, b.trunk.front, -reach);
      let d = [t.at[0] - top[0], 0, t.at[2] - top[2]];
      const l = Math.hypot(d[0], d[2]) || 1e-6, was = t.at;
      t.at = [top[0] + (d[0] / l) * reach, 0, top[2] + (d[2] / l) * reach];
      t.far += (t.at[0] - was[0]) * -d[0] / l + (t.at[2] - was[2]) * -d[2] / l;
      const foot = [t.at[0], b.ground(t.at[0], t.at[2]) + 0.1, t.at[2]], y = unit(sub(top, foot)), way = [-d[0] / l, 0, -d[2] / l], x = unit(cross(way, y));
      b.put(0, add(foot, y, -0.1), { x, y, z: cross(x, y) });
      b.put(1, foot, turned(Math.atan2(way[0], -way[2]), t.far, 0.1));
    },
  },
  plant: {
    manner: { speed: 0.95, cycle: 1.05, arms: 0, lean: -0.06, crouch: 0.03, sway: 0.75, curious: 0.7 }, coat: "#4f7f8a", legs: "#6a5640", hair: "#3b322e", extra: 2,
    dress(s) { PLANT(s, X, X + 1, 0, 0); },
    things: () => ({ shake: new Springs(1.5, 0.16), set: false }),
    want: (b, w, t) => ({ hands: both((k) => ({ at: b.trunk ? from(potAt(b), b.trunk, k * 0.1, 0, -0.03) : b.at, pole: [k * 0.7, -0.7, -0.3] })), tilt: 0.12 }),
    carry(b, dt, want, t) { const at = potAt(b), top = add(at, [0, 0.4, 0]); if (!t.set) { t.shake.set(top); t.set = true; } const s = t.shake.to(top, dt), a = axes(b.yaw.x, b.pitch.x * 0.3, b.list.x * 0.6), d = sub(s, top); b.put(0, at, a); b.put(1, add(at, d, 1.4), a); },
  },
  bags: {
    manner: { speed: 1.0, cycle: 1.05, arms: 0.09, build: 1.12, sway: 0.7, crouch: 0.02, bounce: 0.012 }, coat: "#b2455e", legs: "#3e4c58", hair: "#c27a3c", head: { long: 0.06 }, extra: 2,
    dress(s) { for (const [i, c] of ["#6f9a5a", "#e6b04a"].entries()) { for (const z of [-0.07, 0.07]) s.tube(X + i, [[0, 0, 0, 0.007], [0, -0.13, z, 0.007]], STEEL, { sides: 5 }); s.tube(X + i, [[0, -0.12, 0, 0.13], [0, -0.2, 0, 0.142], [0, -0.38, 0, 0.15], [0, -0.44, 0, 0.13], [0, -0.45, 0, 0.02]], c, { sides: 14, squash: 1 }); s.box(X + i, (i ? 1 : -1) * 0.02, -0.29, 0, 0.3, 0.07, 0.12, shade(c, 0.82)); } },
    things: () => ({ swing: [new Bag({ weight: 4 }), new Bag({ weight: 2.5 })] }),
    carry(b, dt, want, t) { const down = setDown(b); for (const i of [0, 1]) { const top = lerp(add(b.joints.hands[i], [0, -0.04, 0]), restBeside(b, i, 0.45), down); top[1] += 0.12 * Math.sin(Math.PI * down); const { at, axes } = t.swing[i].move(b, top, b.yaw.x + (i ? 0.12 : -0.12), dt); b.put(i, at, axes); } },
  },
  post: {
    manner: { speed: 1.35, cycle: 0.98, arms: 0.7, lean: 0.05, limp: 0.12 }, coat: "#cf4a38", legs: "#4a5560", bare: "#d9a077", hair: "#8a5a34", skirt: 0.8, extra: 1, head: { draw: cap("#33485c") },
    dress(s, p) { s.tube(BONE.chest, [[0.1, p.hip + 0.44, -0.075, 0.016], [0.03, p.hip + 0.3, -0.125, 0.016], [-0.11, p.hip + 0.12, -0.12, 0.016], [-0.17, p.hip + 0.03, -0.02, 0.016]], "#3e4c58", { sides: 6 }); s.tube(BONE.chest, [[0.1, p.hip + 0.44, 0.08, 0.016], [0, p.hip + 0.3, 0.125, 0.016], [-0.17, p.hip + 0.05, 0.05, 0.016]], "#3e4c58", { sides: 6 }); s.box(X, -0.03, -0.16, 0, 0.14, 0.3, 0.4, "#33485c"); s.box(X, -0.105, -0.12, 0, 0.012, 0.2, 0.4, "#263747"); for (const [z, h] of [[-0.09, 0.05], [0.02, 0.08], [0.1, 0.04]]) s.box(X, -0.03, -0.01 + h / 2, z, 0.05, 0.06 + h, 0.1, z ? "#f3e7cb" : "#e9dcb8"); },
    things: () => ({ swing: new Bag({ long: 0.23, r: 0.08, weight: 5, against: TRUNK }) }),
    carry(b, dt, want, t) { const lap = setDown(b), top = lerp(b.chestAt(-0.19, 0.06, 0), from(b.hips, b.trunk, -0.24, 0.27, 0.08), lap), { at, axes } = t.swing.move(b, top, b.yaw.x, dt); b.put(0, at, axes); },
  },
};
/** Where the foot of the stick is, and the hand on top of it. */
function stickAt(b) {
  const f = b.steps.feet[0], yaw = f.yaw, r = across(yaw), a = ahead(yaw), tip = [f.x + r[0] * 0.37 + a[0] * 0.16, 0, f.z + r[2] * 0.37 + a[2] * 0.16];
  tip[1] = b.ground(tip[0], tip[2]) + f.up * 1.4;
  const wish = b.seated > 0.3 ? add(b.seat.at, add(b.trunk.front, b.trunk.x, 0.5), 0.36) : b.trunk ? b.chestAt(0.3, 0, 0.26) : add(tip, [0, 0.8, 0]);
  return { tip, hand: add(tip, unit(sub([wish[0], Math.max(wish[1], tip[1] + 0.6), wish[2]], tip)), 0.82) };
}
const potAt = (b) => { const lap = smooth(b.seated, 0.5, 1.3), up = from(b.waist, b.trunk, 0, 0.1, 0.3); return lerp(up, from(b.hips, b.trunk, 0, 0.2, 0.3), lap); };
const ahead1 = (b, t, r, u, f) => from(b.at, axes(t.yaw.x), r, u, 0.92 + f);
export const restBeside = (b, i, high) => { const f = ahead(b.yaw.x), r = across(b.yaw.x), s = i ? 0.42 : -0.42, x = b.at[0] + r[0] * s * 0.9 + f[0] * 0.02, z = b.at[2] + r[2] * s * 0.9 + f[2] * 0.02; return [x, b.ground(x, z) + high, z]; };

/** Who passes by. The sofa is in carriers.js, since it takes two. */
export const PASSERS = [...Object.keys(FIGURES).slice(0, 9), "sofa", "bags", "post"];
/** The callers in words.js, in the same order. */
export const CALLERS = ["bags", "post", "plant", "jogger", "coat", "trolley"];
