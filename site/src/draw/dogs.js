import { Spring, Steps, TAU, add, ahead, across, axes, bend, clamp, frame, from, lerp, limb, mix, smooth, sub, turnTo, unit } from "./motion.js";
import { shade, skinned, skinner } from "./skin.js";

const INK = "#2f3b44", SIDES = [-1, 1];
export const DOGS = [
  { coat: "#a8713f", ear: "#7a4f2e", s: 1.12, low: 1, snout: 1, speed: 1.5 },
  { coat: "#f3ead6", ear: "#e2d2b0", s: 0.74, low: 0.9, snout: 0.7, fluff: true, speed: 1.4, keen: 1.5 },
  { coat: "#8f5a3a", ear: "#5f3a26", s: 0.95, low: 0.55, snout: 1.2, long: 1.35, speed: 1.1, keen: 0.6 },
];
/** The fox is built as they are: longer, lighter on its feet, with its ears up and its tail out behind. */
export const FOX = { coat: "#b9622c", ear: "#3a2a26", sock: "#3a2a26", white: "#efe6d6", s: 0.88, low: 1.02, long: 1.14, snout: 1.22, speed: 1.5, keen: 0.3 };
const REAR = 0, CHEST = 1, HEAD = 2, JAW = 3, LEG = (i) => 4 + i * 3, EAR = 16, TAIL = 18, BONES = 21;

/** Lengths of one dog, in metres. */
function measure({ s, low, long = 1 }) {
  const hip = (0.3 * low + 0.05) * s;
  return { s, hip, back: 0.21 * long * s, fore: 0.19 * long * s, side: 0.066 * s, upper: hip * 0.5, lower: hip * 0.56, paw: 0.022 * s, neck: [0.135 * s, 0.15 * s] };
}
function shapeOf(d) {
  const m = measure(d), { s: k, hip, back, fore } = m, b = skinner(), COAT = shade(d.coat, 1), FAR = shade(d.coat, 0.88), EARS = shade(d.ear, 1), SOCK = shade(d.sock ?? d.coat, 1), WHITE = shade(d.white ?? d.coat, d.white ? 1 : 0.88), r = (x) => x * k;
  const rest = []; rest[REAR] = [0, hip, back]; rest[CHEST] = [0, hip, -fore];
  const neck = (rest[HEAD] = [0, hip + m.neck[0], -fore - m.neck[1]]);
  rest[JAW] = [0, neck[1] - r(0.022), neck[2] - r(0.045)];
  const spine = ([, y, z]) => { const c = smooth(-z, -back * 0.7, fore * 0.7), h = z < -fore ? smooth((y - hip) / m.neck[0], 0.35, 0.95) : 0; return [REAR, (1 - c) * (1 - h), CHEST, c * (1 - h), HEAD, h]; };
  b.tube(spine, [[0, hip + r(0.02), back + r(0.085), r(0.035)], [0, hip + r(0.015), back + r(0.05), r(0.08)], [0, hip + r(0.012), back * 0.6, r(0.098)], [0, hip + r(0.012), 0, r(0.096)], [0, hip, -fore * 0.7, r(0.11)], [0, hip + r(0.015), -fore - r(0.03), r(0.104)], [0, hip + r(0.075), -fore - r(0.08), r(d.sock ? 0.07 : 0.082)], [0, hip + r(0.14), -fore - r(0.112), r(d.sock ? 0.05 : 0.066)], [...neck.slice(0, 2), neck[2] + r(0.01), r(d.sock ? 0.04 : 0.05)]], COAT, { sides: 16 });
  for (let i = 0; i < 4; i++) {
    const front = i < 2, side = SIDES[i % 2], x = side * m.side, z = front ? -fore : back, colour = side > 0 ? COAT : FAR, [U, L, P] = [LEG(i), LEG(i) + 1, LEG(i) + 2], knee = hip - m.upper, foot = m.paw;
    rest[U] = [x, hip, z]; rest[L] = [x, knee, z]; rest[P] = [x, foot, z];
    const on = ([, y]) => { const w = smooth(y, knee - r(0.03), knee + r(0.03)); return y > hip - r(0.02) ? [front ? CHEST : REAR, 0.5, U, 0.5] : [U, w, L, 1 - w]; };
    if (d.sock) b.tube(on, [[x, hip + r(0.02), z, r(front ? 0.045 : 0.056)], [x, mix(hip, knee, 0.45), z, r(front ? 0.038 : 0.047)], [x, knee + r(0.005), z, r(0.028)]], colour, { sides: 10 }), b.tube(on, [[x, knee + r(0.03), z, r(0.026)], [x, knee - r(0.02), z, r(0.026)], [x, foot + r(0.02), z, r(0.02)], [x, foot, z, r(0.021)]], SOCK, { sides: 10 });
    else b.tube(on, [[x, hip + r(0.02), z, r(front ? 0.05 : 0.062)], [x, mix(hip, knee, 0.45), z, r(front ? 0.044 : 0.056)], [x, knee + r(0.02), z, r(0.036)], [x, knee - r(0.02), z, r(0.031)], [x, foot + r(0.02), z, r(0.025)], [x, foot, z, r(0.025)]], colour, { sides: 10 });
    b.ball(P, x, foot, z - r(0.02), r(0.03), r(0.022), r(0.042), d.sock ? SOCK : colour, { fine: 10 });
  }
  const [, y, z] = neck, ball = (bone, px, py, pz, rx, ry, rz, colour, more) => b.ball(bone, r(px), y + r(py), z + r(pz), r(rx), r(ry), r(rz), colour, more), long = d.snout;
  // A fox has a wedge for a face: wide at the cheeks, which are white, and next to nothing at the nose.
  const slim = d.sock ? 0.62 : 1;
  if (d.sock) { ball(HEAD, 0, 0.022, -0.02, 0.074, 0.062, 0.078, COAT, { fine: 18 }); for (const k2 of SIDES) ball(HEAD, k2 * 0.042, -0.012, -0.036, 0.036, 0.032, 0.046, WHITE, { fine: 10 }); }
  else ball(HEAD, 0, 0.02, -0.02, 0.08, 0.077, 0.085, COAT, { fine: 18 });
  b.tube(HEAD, [[0, y + r(0.01), z - r(0.05), r(d.sock ? 0.05 : 0.054)], [0, y - r(0.004), z - r(0.06 + 0.075 * long), r(0.038 * slim)], [0, y - r(0.006), z - r(0.075 + 0.1 * long), r(0.026 * slim)]], COAT, { sides: 12, squash: 0.82 });
  b.tube(JAW, [[0, y - r(0.026), z - r(0.045), r(0.032)], [0, y - r(0.026 + 0.006 * slim), z - r(0.055 + 0.075 * long), r(0.022 * slim)], [0, y - r(0.012 + 0.018 * slim), z - r(0.065 + 0.09 * long), r(0.012 * slim)]], WHITE, { sides: 10, squash: 0.6 });
  b.ball(HEAD, 0, y + r(0.002), z - r(0.085 + 0.1 * long), r(0.019 * slim), r(0.016 * slim), r(0.014), INK, { fine: 8 });
  for (const [i, k2] of SIDES.entries()) {
    ball(HEAD, k2 * 0.036, 0.046, -0.086, 0.0125, 0.014, 0.008, INK, { fine: 8 }); ball(HEAD, k2 * 0.033, 0.051, -0.0935, 0.004, 0.004, 0.003, "#ffffff", { fine: 6 });
    rest[EAR + i] = [r(k2 * 0.066), y + r(d.fluff ? 0.075 : 0.062), z + r(0.005)];
    if (d.sock) { b.tube(EAR + i, [[r(k2 * 0.046), y + r(0.05), z - r(0.004), r(0.04)], [r(k2 * 0.054), y + r(0.11), z, r(0.029)]], COAT, { sides: 8, squash: 0.55 }); b.tube(EAR + i, [[r(k2 * 0.054), y + r(0.108), z, r(0.0295)], [r(k2 * 0.062), y + r(0.178), z + r(0.004), r(0.004)]], EARS, { sides: 8, squash: 0.55 }); ball(EAR + i, k2 * 0.053, 0.098, -0.016, 0.017, 0.036, 0.008, WHITE, { fine: 8 }); continue; }
    ball(EAR + i, k2 * 0.08, d.fluff ? 0.085 : 0.012, 0.004, 0.02, d.fluff ? 0.04 : 0.062, 0.038, EARS, { fine: 10 });
  }
  if (d.fluff) for (let i = 0; i < 7; i++) ball(HEAD, 0.05 * Math.cos(i * 0.9), 0.075, -0.03 + 0.03 * Math.sin(i * 0.9), 0.035, 0.035, 0.035, COAT, { fine: 10 });
  // The tail is built straight up and waved by its three bones.
  const root = [0, hip + r(0.05), back + r(0.085)], piece = r(d.fluff ? 0.05 : d.sock ? 0.13 : 0.085);
  for (let i = 0; i < 3; i++) rest[TAIL + i] = [root[0], root[1] + piece * i, root[2]];
  const wide = (k) => (d.sock ? 0.03 + 0.04 * Math.sin(Math.PI * Math.min(1, k * 0.95 + 0.05)) ** 0.8 : mix(0.028, 0.011, k) * (d.fluff ? 1.5 : 1)), tail = ([, h]) => { const at = clamp((h - root[1]) / piece, 0, 2.999), i = Math.floor(at), w = i < 2 ? smooth(at - i, 0.6, 1) * 0.5 : 0, v = i > 0 ? (1 - smooth(at - i, 0, 0.4)) * 0.5 : 0; return [TAIL + i, 1 - w - v, TAIL + Math.min(2, i + 1), w, TAIL + Math.max(0, i - 1), v]; }, along = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => [root[0], root[1] + piece * 3 * ((from + i) / 8), root[2], r(wide((from + i) / 8))]);
  b.tube(tail, along(0, d.sock ? 6 : 8), COAT, { sides: 8 });
  if (d.sock) { b.tube(tail, along(6, 8), WHITE, { sides: 8 }); b.ball(CHEST, 0, hip + r(0.03), -fore - r(0.06), r(0.062), r(0.09), r(0.07), WHITE, { fine: 12 }); }
  return { geometry: b.geometry(), rest, m, piece };
}

const shapes = new WeakMap(); // by material

/** A dog, which walks, trots, sits, lies down, wags and sings. */
export function createDog(who, { material, casts, ground, seed = 1, calm = false }) {
  const d = who === "fox" ? FOX : DOGS[who], known = shapes.get(material) ?? new Map();
  shapes.set(material, known);
  if (!known.has(who)) known.set(who, shapeOf(d));
  const { geometry, rest, m, piece } = known.get(who), bones = new Float32Array(BONES * 16), mesh = casts.add(skinned(geometry, material, bones));
  mesh.visible = false;
  const steps = new Steps([0, 1, 2, 3].map((i) => ({ side: SIDES[i % 2] * m.side, fore: i < 2 ? m.fore : -m.back, phase: 0 })), ground), quiet = calm ? 0.4 : 1;
  const at = [0, 0, 0], vx = new Spring(1.3), vz = new Spring(1.3), yaw = new Spring(1.5, 0.9), high = new Spring(5, 0.8), sitting = new Spring(0.9, 0.95), lying = new Spring(0.8, 1), gaze = new Spring(2.4, 0.8), chin = new Spring(2.4, 0.7), tilt = new Spring(1.8, 0.6), ear = new Spring(3, 0.25), swing = new Spring(2.5, 0.3), wag = new Spring(1.2), rate = new Spring(1), howl = new Spring(1.8, 0.8), rise = new Spring(1.4, 0.9);
  let time = seed * 7.7, beat = 0, collar = [0, 0, 0], glance = { left: 0, yaw: 0, tilt: 0 }, random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const bone = (i, start, a) => { frame(bones, i, start, a.x, a.y, a.z); settle(i); }, settle = (i) => { const o = i * 16, r = rest[i]; for (let k = 0; k < 3; k++) bones[o + 12 + k] -= bones[o + k] * r[0] + bones[o + 4 + k] * r[1] + bones[o + 8 + k] * r[2]; };

  function tick(dt, want) {
    time += dt;
    let x = 0, z = 0, facing = want.face ?? null;
    const speed = want.speed ?? d.speed, down = sitting.x + lying.x > 0.12;
    if (want.to && !down) {
      const dx = want.to[0] - at[0], dz = want.to[1] - at[2], far = Math.hypot(dx, dz), s = want.through ? speed : Math.min(speed, Math.max(0, far - 0.02) * 2.4);
      if (far > 0.03) { const bearing = Math.atan2(dx, -dz); if (far > 0.1) facing = bearing; const k = smooth(Math.cos(turnTo(yaw.x, bearing)), 0, 0.8); x = Math.sin(bearing) * s * k; z = -Math.cos(bearing) * s * k; }
    }
    vx.to(x, dt); vz.to(z, dt);
    const was = yaw.x;
    if (facing !== null && lying.x < 0.3) yaw.bear(facing, dt); else yaw.to(yaw.x, dt);
    const v = Math.hypot(vx.x, vz.x), trot = smooth(v / d.speed, 0.45, 0.8), spin = (yaw.x - was) / dt;
    at[0] += vx.x * dt; at[2] += vz.x * dt; at[1] = mix(at[1], ground(at[0], at[2]), 1 - Math.exp(-dt * 10));
    // Walking, the feet of one side follow each other; trotting, they go in pairs from corner to corner.
    for (const [i, f] of steps.feet.entries()) f.phase = [mix(0.25, 0.5, trot), mix(0.75, 0, trot), 0, 0.5][i];
    const cycle = clamp((m.hip * mix(1.6, 2.3, trot)) / Math.max(0.3, v), 0.3, 1.1);
    steps.walk(dt, at, yaw.x, [vx.x, 0, vz.x], { cycle, duty: mix(0.66, 0.5, trot), lift: m.hip * 0.2, spin: clamp(spin, -4, 4), slack: m.hip * 0.35 });
    // It will not sit until all its feet have arrived.
    const ready = v < 0.06 && !steps.going;
    sitting.to((want.sit && !want.lie && (ready || sitting.x > 0.1)) ? 1 : 0, dt);
    lying.to(want.lie && (ready || lying.x > 0.1) && Math.abs(turnTo(yaw.x, want.face ?? yaw.x)) < 0.4 ? 1 : 0, dt);
    rise.to((want.over ?? 0) * lying.x, dt);
    high.to(-0.02 * m.s * Math.cos(TAU * 2 * (steps.phase - 0.05)) * trot * quiet, dt);
    if ((glance.left -= dt) < 0) glance = { left: 0.7 + random() * 2, yaw: random() < 0.4 ? (random() - 0.5) * 1.6 : 0, tilt: random() < 0.35 ? (random() < 0.5 ? -0.4 : 0.4) : 0 };
    let look = yaw.x + glance.yaw, nod = 0.1;
    if (want.look) { const e = sub(want.look, collar), g = turnTo(yaw.x, Math.atan2(e[0], -e[2])); if (Math.abs(g) < 2.3) { look = yaw.x + clamp(g, -1.3, 1.3); nod = -Math.atan2(e[1], Math.hypot(e[0], e[2])); } }
    const before = gaze.x;
    gaze.bear(look, dt); chin.to(clamp(nod, -0.9, 0.7) + 0.32 * lying.x + (want.sniff ? 0.9 : 0), dt); howl.to(want.sing ? 1 : 0, dt);
    tilt.to(want.look ? glance.tilt : 0, dt);
    ear.to(clamp(-high.v * 1.6 + 0.12 * v, -0.6, 0.6), dt); swing.to(clamp((gaze.x - before) / dt, -5, 5) * 0.1, dt);
    const keen = (want.keen ?? 0.5) * (d.keen ?? 1);
    wag.to(0.12 + 0.62 * Math.min(1, keen), dt); beat += dt * rate.to(1.2 + 2.6 * Math.min(1.2, keen), dt);
  }
  function build(want) {
    const f = ahead(yaw.x), r = across(yaw.x), sit = clamp(sitting.x, 0, 1.05), lie = clamp(lying.x, 0, 1.03), floor = at[1] + rise.x, breath = 0.004 * Math.sin(time * 2.6);
    // Sitting, the hips go down behind the front feet and the back slopes up; lying, everything does.
    const pitch = 0.88 * sit * (1 - lie), low = m.s * 0.105, rear = floor + mix(mix(m.hip, low + 0.02 * m.s, sit), low, lie) + high.x + breath, lean = 0.04 * (steps.feet[0].k ? 1 : 0), span = m.back + m.fore;
    const shift = (1 - Math.cos(pitch)) * span * 0.75, hips = [at[0] - f[0] * (m.back - shift), rear, at[2] - f[2] * (m.back - shift)], back = axes(yaw.x, -pitch, 0), chest = add(add(hips, back.front, span), [0, lie * 0.01 + high.x * 0.4, 0]), bust = axes(yaw.x, -pitch * 0.75 - lean, 0);
    bone(REAR, hips, axes(yaw.x, -pitch * 1.05, 0.05 * Math.sin(TAU * steps.phase) * Math.min(1, Math.hypot(vx.x, vz.x))));
    bone(CHEST, chest, bust);
    const nod = chin.x - 0.95 * howl.x, stand = axes(yaw.x + turnTo(yaw.x, gaze.x) * 0.35, -0.1 * sit + 0.95 * lie * 0.4), neck = from(chest, stand, 0, m.neck[0] * mix(1, 0.32, lie), m.neck[1] * mix(1, 1.45, lie)), head = axes(gaze.x, nod, tilt.x * (1 - lie));
    bone(HEAD, neck, head);
    collar = from(chest, stand, 0, m.neck[0] * 0.55, m.neck[1] * 0.75);
    bone(JAW, from(neck, head, 0, -0.022 * m.s, 0.045 * m.s), axes(gaze.x, nod + 0.45 * howl.x + 0.1 * Math.max(0, Math.sin(time * 9)) * (want.keen > 0.8 ? 1 : 0), tilt.x));
    for (const [i, s] of SIDES.entries()) { const a = axes(gaze.x, nod - ear.x, tilt.x + s * (ear.x * 0.5) + swing.x); bone(EAR + i, from(neck, head, s * 0.066 * m.s, (d.fluff ? 0.075 : 0.062) * m.s, -0.005 * m.s), a); }
    for (const [i, k] of steps.feet.entries()) {
      const front = i < 2, s = SIDES[i % 2], base = front ? chest : hips, hang = front ? bust : back, top = add(from(base, hang, 0, 0, 0), r, s * m.side), stretched = front ? 0.2 : 0.02, out = [at[0] + f[0] * (front ? m.fore + stretched * m.s : -m.back * 0.55) + r[0] * s * m.side * (front ? 1.1 : 1.9), 0, at[2] + f[2] * (front ? m.fore + stretched * m.s : -m.back * 0.55) + r[2] * s * m.side * (front ? 1.1 : 1.9)];
      out[1] = floor + m.paw;
      const paw = lerp([k.x, k.y + k.up + m.paw, k.z], out, lie);
      if (!front) { const tuck = sit * (1 - lie); paw[0] += r[0] * s * 0.035 * m.s * tuck; paw[2] += r[2] * s * 0.035 * m.s * tuck; }
      const pole = front ? [-f[0], 0.15, -f[2]] : [-f[0] * (1 - 1.7 * sit), 0.35 * sit, -f[2] * (1 - 1.7 * sit)], [knee, end] = bend(top, paw, m.upper, m.lower, add(pole, r, s * (0.1 + 0.9 * lie))), fronts = add(f, [0, 1, 0], 0.4);
      limb(bones, LEG(i), top, knee, fronts, m.upper); settle(LEG(i));
      limb(bones, LEG(i) + 1, knee, k.down || lie > 0.5 ? paw : end, fronts, m.lower); settle(LEG(i) + 1);
      bone(LEG(i) + 2, k.down || lie > 0.5 ? paw : end, axes(yaw.x, k.down ? 0 : 0.7 * Math.sin(Math.PI * k.k)));
    }
    // A tail is late for its own root, more so towards the tip.
    let point = from(hips, back, 0, 0.05 * m.s, -0.085 * m.s), curl = want.beat ? 0.55 * Math.sin(want.beat.steps * Math.PI) : null;
    for (let i = 0; i < 3; i++) { const side = (curl ?? Math.sin(beat * TAU - i * 0.75)) * wag.x * (0.7 + 0.35 * i) * quiet, a = axes(yaw.x, d.sock ? -1.75 + 0.1 * i : -pitch * 0.4 - 0.9 + 0.3 * i + 0.65 * lie, side); a.y = unit(a.y); bone(TAIL + i, point, a); point = add(point, a.y, piece); }
  }
  return {
    mesh, at, who, look: d,
    get still() { return !steps.going && Math.hypot(vx.x, vz.x) < 0.06; },
    get down() { return lying.x; },
    collar: () => collar,
    show(on = true) { mesh.visible = on; },
    place(px, pz, facing) { at[0] = px; at[2] = pz; at[1] = ground(px, pz); yaw.set(facing); gaze.set(facing); vx.set(0); vz.set(0); steps.place(at, facing); sitting.set(0); lying.set(0); build({}); return this; },
    /** `want` may have `to`, `through`, `speed`, `face`, `look`, `sit`, `lie` and `over` (how high it lies), `keen`, `sing`, `sniff` and a `beat`. */
    move(dt, want = {}) { const n = Math.max(1, Math.ceil(dt * 40)); for (let i = 0; i < n; i++) tick(dt / n, want); build(want); },
  };
}
