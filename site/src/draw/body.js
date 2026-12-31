// A person as joints: where every part of somebody is while they walk, stop, turn, dance, sit down and get up again. It
// knows nothing of drawing. Whatever moves here does so on a spring or along a curve, and nothing is switched on or off.
import { TAU, Spring, Steps, add, ahead, across, axes, bend, clamp, dot, frame, from, lerp, limb, mix, part, smooth, sub, turnTo, unit } from "./motion.js";

export const BONE = { pelvis: 0, chest: 1, head: 2, upper: [3, 6], fore: [4, 7], hand: [5, 8], thigh: [9, 13], shin: [10, 14], foot: [11, 15], toe: [12, 16], extra: 17 };
const ANKLE = 0.07, BALL = 0.125, HEEL = 0.055, SIDES = [-1, 1];

/** Lengths in metres for somebody `tall` times the usual height and `build` times as broad. */
export function proportions({ tall = 1, build = 1 } = {}) {
  const thigh = 0.43 * tall, shin = 0.415 * tall, hip = thigh + shin + ANKLE * tall - 0.004;
  return { tall, build, thigh, shin, leg: thigh + shin, hip, aside: 0.08 * tall * (0.6 + 0.4 * build), waist: 0.1 * tall, neck: 0.5 * tall, head: 0.1 * tall, shoulder: [0.18 * tall * (0.4 + 0.6 * build), 0.408 * tall], upper: 0.27 * tall, fore: 0.245 * tall, ankle: ANKLE * tall, ball: BALL * tall, heel: HEEL * tall };
}
/** Where each bone starts in somebody standing at the origin with their arms down, facing -z. The shape is built round these. */
export function restOf(p) {
  const at = [];
  at[BONE.pelvis] = [0, p.hip, 0]; at[BONE.chest] = [0, p.hip + p.waist, 0]; at[BONE.head] = [0, p.hip + p.neck, 0];
  for (const [i, s] of SIDES.entries()) {
    const [x, y] = [s * p.shoulder[0], p.hip + p.shoulder[1]], hx = s * p.aside;
    at[BONE.upper[i]] = [x, y, 0]; at[BONE.fore[i]] = [x, y - p.upper, 0]; at[BONE.hand[i]] = [x, y - p.upper - p.fore, 0];
    at[BONE.thigh[i]] = [hx, p.hip, 0]; at[BONE.shin[i]] = [hx, p.hip - p.thigh, 0]; at[BONE.foot[i]] = [hx, p.ankle, 0]; at[BONE.toe[i]] = [hx, 0, -p.ball];
  }
  return at;
}

/** How somebody moves when nothing is said about it. `speed` in metres a second and `cycle` in seconds go together. */
const MANNER = {
  speed: 1.25, cycle: 1.05, duty: 0.62, lift: 0.075, arms: 0.55, elbow: 0.2, lean: 0.03, stoop: 0, crouch: 0.012, bounce: 0.008, sway: 0.55, hips: 1, toe: 0.12, width: 1, push: 0.8, strike: 0.34,
  low: 0.06, limp: 0, weave: 0, curious: 1, brisk: 1, nod: 0, idle: 1,
};

export class Body {
  /** `ground(x, z)` is how high the ground is. `extra` is how many bones are kept for what they carry. */
  constructor(manner = {}, { ground = () => 0, extra = 0, seed = 1, calm = false } = {}) {
    const m = (this.manner = { ...MANNER, ...manner }), p = (this.p = proportions(m));
    this.ground = ground;
    this.calm = calm ? 0.35 : 1;
    this.rest = restOf(p);
    for (let i = 0; i < extra; i++) this.rest.push([0, 0, 0]);
    this.bones = new Float32Array(this.rest.length * 16);
    this.at = [0, 0, 0];
    this.steps = new Steps(SIDES.map((s, i) => ({ side: s * p.aside * 1.05, fore: 0, phase: i / 2, toe: s * m.toe })), ground);
    this.vx = new Spring(1.05 * m.brisk); this.vz = new Spring(1.05 * m.brisk);
    this.yaw = new Spring(0.95 * m.brisk);
    this.pace = new Spring(1.5);
    this.high = new Spring(4.5, 1, p.hip); this.low = new Spring(2.5, 0.8);
    this.aside = new Spring(2.4, 0.85); this.twist = new Spring(3, 0.8); this.drop = new Spring(3, 0.75);
    this.pitch = new Spring(1.5, 0.6, m.lean); this.wring = new Spring(2.2, 0.55); this.list = new Spring(2, 0.6);
    this.gaze = new Spring(1.9 * m.brisk, 0.85); this.chin = new Spring(2, 0.85); this.cock = new Spring(1.6, 0.7);
    this.arm = SIDES.map(() => ({ swing: new Spring(1.5, 0.42), flex: new Spring(1.8, 0.5, m.elbow), out: new Spring(1.6, 0.6, 0.07), hold: new Spring(1.7), at: null }));
    this.seated = 0;
    this.time = seed * 17.3;
    this.glance = { left: 0, yaw: 0, pitch: 0 };
    this.seed = seed;
    this.joints = { hips: [], knees: [], ankles: [], shoulders: [], elbows: [], hands: [], feet: [] };
  }
  random() { this.seed = (this.seed * 16807 + 11) % 2147483647; return this.seed / 2147483647; }
  /** Stands somebody at a place at once, facing `yaw`. */
  place(x, z, yaw = 0) {
    this.at = [x, this.ground(x, z), z];
    this.yaw.set(yaw); this.vx.set(0); this.vz.set(0); this.pace.set(0); this.gaze.set(yaw);
    this.steps.place(this.at, yaw);
    this.seated = 0;
    this.high.set(this.p.hip - this.manner.crouch * this.p.leg);
    return this;
  }
  /** Sits somebody down at once. */
  sitDown(sit) {
    this.place(...sit.stand, sit.yaw);
    this.seat = sit; this.seated = 2.3;
    return this;
  }
  get speed() { return Math.hypot(this.vx.x, this.vz.x); }
  /** Whether they have come to rest. */
  get still() { return this.speed < 0.05 && !this.steps.going; }

  /**
   * Lets `dt` seconds go by. `want` says what they are about, and may leave out any of it:
   * `to` [x, z] to go to, and past it if `through`; `speed`; `face` a bearing to keep; `look` a place to look at, or false
   * for nowhere; `sit` { at, yaw } where the hips go on a seat; `hands` [left, right], each a place or a function giving
   * one; `beat` { steps, much } to dance to; `cycle` for a stride of another length; `keep` a point of the stride to fall
   * in with; `lean`, `list`, `crouch`, `nod` and `tilt` on top of their own.
   */
  move(dt, want = {}) {
    const n = Math.ceil(Math.max(0, dt) * 40);
    for (let i = 0; i < n; i++) this.tick(dt / n, want);
    this.build(want);
  }
  tick(dt, want) {
    const { manner: m, p, at, steps, calm } = this;
    this.time += dt;
    // Where to, and how fast without running past it.
    let vx = 0, vz = 0, facing = want.face ?? null;
    const speed = want.speed ?? m.speed, settled = this.seated > 0;
    if (want.to && !settled) {
      const dx = want.to[0] - at[0], dz = want.to[1] - at[2], far = Math.hypot(dx, dz), bearing = Math.atan2(dx, -dz), s = want.through ? speed : Math.min(speed, Math.max(0, far - 0.015) * 1.9);
      if (far > 0.02) {
        if (facing === null && far > 0.16) facing = bearing;
        // Nobody sets off before they are facing the way they are going, unless they mean to go sideways.
        const willing = want.face === undefined || want.face === null ? smooth(Math.cos(turnTo(this.yaw.x, bearing)), 0.1, 0.9) : 1;
        const wander = m.weave * smooth(far, 0.5, 2) * Math.sin(this.time * 0.9) * calm, go = bearing + wander;
        vx = Math.sin(go) * s * willing; vz = -Math.cos(go) * s * willing;
        if (m.weave && want.face == null) facing = go;
      }
    }
    // A limp gives way on one foot.
    const uneven = 1 - m.limp * 0.45 * (0.5 + 0.5 * Math.cos(TAU * (steps.phase - 0.2)));
    this.vx.to(vx * uneven, dt); this.vz.to(vz * uneven, dt);
    const was = this.yaw.x;
    if (facing !== null) this.yaw.bear(facing, dt); else this.yaw.to(this.yaw.x, dt);
    const spin = clamp((this.yaw.x - was) / dt, -3.4, 3.4);
    this.yaw.x = was + spin * dt;
    at[0] += this.vx.x * dt; at[2] += this.vz.x * dt;
    at[1] = mix(at[1], this.ground(at[0], at[2]), 1 - Math.exp(-dt * 9));

    const moving = this.speed, stretch = clamp(moving / m.speed, 0.2, 1.6), cycle = want.cycle && moving > 0.3 ? want.cycle : m.cycle * clamp(stretch ** -0.45, 0.75, 1.6);
    const beat = want.beat, dancing = !!beat && moving < 0.2;
    if (want.keep !== undefined && moving > 0.3) steps.phase = part(steps.phase + turnToward(steps.phase, want.keep) * Math.min(1, dt * 2));
    if (!settled) {
      const turn = this.yaw.x, r = across(turn);
      // Somebody dancing steps from side to side, on the beat.
      if (m.ride) this.kick(dt, moving);
      else if (dancing) {
        const sideways = Math.sin(Math.PI * beat.steps) * 0.06 * beat.much;
        steps.phase = part(beat.steps / 2 + 0.1);
        steps.walk(1e-4, [at[0] + r[0] * sideways, 0, at[2] + r[2] * sideways], turn, [0, 0, 0], { cycle: 1, duty: 0.7, lift: 0.055 * beat.much, width: 1.5, slack: -1 });
      } else steps.walk(dt, at, turn, [this.vx.x, 0, this.vz.x], { cycle, duty: m.duty, lift: m.lift * mix(0.6, 1, clamp(stretch, 0, 1)), width: m.width, spin });
    }

    // The hips ride over whichever foot is down, drop on the side that has none, and turn with the foot in front.
    const go = this.pace.to(clamp(moving / Math.max(0.5, m.speed), 0, 1.25), dt), f = ahead(this.yaw.x), r = across(this.yaw.x), fore = steps.feet.map((k) => (k.x - at[0]) * f[0] + (k.z - at[2]) * f[2]);
    let side = 0, weight = 1e-3, reach = p.hip - m.crouch * p.leg;
    for (const k of steps.feet) {
      if (!k.down) continue;
      const w = Math.sin(Math.PI * clamp(k.stand, 0.06, 0.94));
      side += ((k.x - at[0]) * r[0] + (k.z - at[2]) * r[2]) * w; weight += w;
      const lie = this.pitchOf(k, go), a = this.ankle(k, lie), h = Math.hypot(a[0] - at[0] - r[0] * k.side * 0.8, a[2] - at[2] - r[2] * k.side * 0.8);
      reach = Math.min(reach, a[1] - at[1] + Math.sqrt(Math.max(0.05, (p.leg * 0.998) ** 2 - h * h)));
    }
    const idle = (1 - Math.min(1, go * 2)) * m.idle * calm, shift = Math.sin(this.time * 0.37) * smooth(Math.abs(Math.sin(this.time * 0.37)), 0.2, 0.7);
    this.high.to(reach, dt);
    this.aside.to((side / weight) * m.sway + 0.035 * idle * shift, dt);
    this.twist.to(((fore[1] - fore[0]) / p.leg) * -0.34 * m.hips, dt);
    this.drop.to(((steps.feet[0].down ? 0 : 1) - (steps.feet[1].down ? 0 : 1)) * 0.075 * m.hips * go + 0.05 * idle * shift, dt);
    const groove = beat ? beat.much * calm : 0, pulse = beat ? 0.5 - 0.5 * Math.cos(TAU * beat.steps) : 0;
    this.low.to((want.crouch ?? 0) + (dancing ? 0.055 * groove * pulse : 0), dt);
    this.wring.to(-this.twist.x * 1.15 * clamp(m.arms * 1.6, 0.3, 1.2) + (dancing ? 0.22 * groove * Math.sin(Math.PI * beat.steps) : 0), dt);
    this.list.to(-this.drop.x * 0.7 + (want.list ?? 0) + (dancing ? 0.09 * groove * Math.sin(Math.PI * beat.steps + 0.6) : 0) + m.weave * 0.16 * Math.sin(this.time * 0.9 + 0.8) * calm, dt);
    // Leaning into setting off and back from stopping.
    const push = (vx * uneven - this.vx.x) * f[0] + (vz * uneven - this.vz.x) * f[2], bow = this.seated > 0 && this.seated < 1.3 ? 0.62 * Math.sin(Math.PI * clamp(this.seated / 1.25, 0, 1)) ** 0.8 : 0;
    this.pitch.to(m.lean * mix(0.4, 1, Math.min(1, go)) + clamp(push * 0.16, -0.12, 0.16) + (want.lean ?? 0) + bow - 0.09 * smooth(this.seated, 1.1, 2) + (dancing ? 0.05 * groove * pulse : 0), dt);

    // The head. It looks where it is told, or about, and does not go round further than a neck does.
    const g = this.glance;
    if ((g.left -= dt) < 0) { const away = this.random() < 0.42 * m.curious; g.left = away ? 0.5 + this.random() * 1.3 : 0.8 + this.random() * 2.6; g.yaw = away ? (this.random() - 0.5) * 1.9 : (this.random() - 0.5) * 0.25; g.pitch = away ? (this.random() - 0.6) * 0.35 : 0.06; }
    let yaw = g.yaw, pitch = g.pitch;
    if (want.look) { const e = sub(want.look, this.eyes ?? add(at, [0, p.hip + 0.65, 0])); yaw = turnTo(this.yaw.x, Math.atan2(e[0], -e[2])); pitch = -Math.atan2(e[1], Math.hypot(e[0], e[2])); if (Math.abs(yaw) > 2.4) { yaw = g.yaw; pitch = g.pitch; } }
    if (want.look === false) yaw = pitch = 0;
    this.gaze.bear(this.yaw.x + clamp(yaw, -1.35, 1.35), dt);
    if (Math.abs(turnTo(this.yaw.x, this.gaze.x)) > 1.45) this.gaze.x = this.yaw.x + clamp(turnTo(this.yaw.x, this.gaze.x), -1.45, 1.45);
    this.chin.to(clamp(pitch, -0.7, 0.85) + m.nod + (want.nod ?? 0) + (dancing ? 0.13 * groove * pulse : 0), dt);
    this.cock.to((want.tilt ?? 0) + 0.05 * Math.sin(this.time * 0.53) * m.idle, dt);

    // Arms hang from the shoulders and are late for everything. Hands with something to do go and do it.
    for (const [i, a] of this.arm.entries()) {
      const own = clamp(fore[i] / 0.42, -1.2, 1.2) * Math.min(1, go * 1.4), other = beat && dancing ? Math.sin(Math.PI * beat.steps + (i ? 0 : Math.PI)) * groove : 0;
      a.swing.to(-own * m.arms - push * 0.1 + other * 0.35 + (dancing ? 0.35 * groove : 0), dt);
      a.flex.to(m.elbow + 0.5 * m.arms * clamp(0.35 - own, 0, 1) * Math.min(1, go) + (dancing ? groove * (1.35 + 0.35 * other) : 0), dt);
      a.out.to(0.09 * p.build + 0.03 * go + (dancing ? 0.3 * groove : 0) + (this.seated > 1 ? 0.1 : 0), dt);
      const hold = want.hands?.[i];
      a.hold.to(hold ? 1 : 0, dt);
      a.task = hold || (a.hold.x > 0.01 ? a.task : null);
    }
    // Down onto a seat, then the feet out one after the other; and the same backwards to get up.
    const near = want.sit && Math.hypot(at[0] - want.sit.stand[0], at[2] - want.sit.stand[1]) < 0.12 && Math.abs(turnTo(this.yaw.x, want.sit.yaw)) < 0.25 && ((this.speed < 0.22 && steps.feet.every((k) => k.down)) || this.seated > 0);
    if (want.sit && near) { this.seat = want.sit; this.seated = Math.min(2.3, this.seated + dt); }
    else if (this.seated > 0) this.seated = Math.max(0, this.seated - dt * 1.05);
  }

  /** On a scooter: one foot stays on the board, and the other comes down ahead, stays put while the ground goes by, and swings through again. */
  kick(dt, speed) {
    const { steps, at, p } = this, yaw = this.yaw.x, f = ahead(yaw), r = across(yaw), rolls = smooth(speed, 0.1, 0.8);
    steps.phase = part(steps.phase + dt * rolls);
    steps.going = false;
    const turn = steps.phase, on = 0.24, reach = 0.2, near = reach - on * speed, swing = clamp((turn - on) / (1 - on), 0, 1), along = mix(0.02, turn < on ? reach - turn * speed : mix(near, reach, smooth(swing, 0.08, 0.96)), rolls), up = turn < on ? 0 : 0.1 * Math.sin(Math.PI * swing) ** 0.7 * rolls;
    for (const [i, k] of steps.feet.entries()) {
      const [side, fore, high] = i ? [0.02, 0.05, 0.1] : [-0.15, along * p.tall * 1.3, up];
      Object.assign(k, { x: at[0] + r[0] * side + f[0] * fore, z: at[2] + r[2] * side + f[2] * fore, yaw, up: high, y: at[1], down: true, stand: 0.4 });
    }
  }

  /** How far a foot is tipped, heel up being more: down on the heel, over it, and off the toes. */
  pitchOf(k, go) {
    const { push, strike } = this.manner, much = Math.min(1.1, go);
    if (k.down) return k.stand < 0.16 ? -strike * much * (1 - k.stand / 0.16) : push * much * Math.max(0, (k.stand - 0.55) / 0.45) ** 1.7;
    return push * much * (1 - smooth(k.k, 0, 0.62)) * 1.1 - strike * much * smooth(k.k, 0.6, 1);
  }
  /** Where the ankle is over a foot tipped by `pitch` about its ball or its heel. */
  ankle(k, pitch) {
    const { p } = this, f = ahead(k.yaw), s = Math.sin(Math.abs(pitch)), c = Math.cos(pitch), pivot = pitch > 0 ? p.ball : -p.heel;
    const [along, up] = pitch > 0 ? [pivot - pivot * c + p.ankle * s, pivot * s + p.ankle * c] : [pivot + p.heel * c - p.ankle * s, p.heel * s + p.ankle * c];
    return [k.x + f[0] * along, k.y + k.up + up, k.z + f[2] * along];
  }

  bone(i, start, x, y, z) {
    const o = i * 16, r = this.rest[i], b = this.bones;
    frame(b, i, start, x, y, z);
    this.shift(o, r, b);
  }
  shift(o, r, b) { for (let k = 0; k < 3; k++) b[o + 12 + k] -= b[o + k] * r[0] + b[o + 4 + k] * r[1] + b[o + 8 + k] * r[2]; }
  stretch(i, start, end, front, long) { limb(this.bones, i, start, end, front, long); this.shift(i * 16, this.rest[i], this.bones); }
  /** Places one of the bones kept for what is carried, by its axes. */
  put(i, at, a) { this.bone(BONE.extra + i, at, a.x, a.y, a.z); }
  /** A point in the chest's own frame: right, up and forward of the middle of the hips. */
  chestAt(r, u, f) { return from(this.waist, this.trunk, r, u - this.p.waist, f); }

  build(want) {
    const { p, at, steps, manner: m, joints: j } = this, yaw = this.yaw.x, r = across(yaw), go = this.pace.x, breath = Math.sin(this.time * 1.7) * 0.004;
    const q = smooth(this.seated, 0, 1.25), lap = smooth(this.seated, 0.9, 1.7);
    let hips = [at[0] + r[0] * this.aside.x, at[1] + this.high.x - this.low.x * p.leg - m.bounce * go * Math.cos(TAU * 2 * (steps.phase - m.low)) * this.calm, at[2] + r[2] * this.aside.x];
    if (q > 0) { const s = this.seat.at, k = smooth(this.seated, 0.05, 1.15), v = smooth(this.seated, 0.12, 1.25); hips = [mix(hips[0], s[0], k), mix(hips[1], s[1], v), mix(hips[2], s[2], k)]; }
    const turn = mix(1, 0.15, q), pelvis = axes(yaw + this.twist.x * turn, 0.04 + this.pitch.x * 0.3 - 0.28 * lap, this.drop.x * turn);
    this.bone(BONE.pelvis, hips, pelvis.x, pelvis.y, pelvis.z);
    this.hips = hips;
    // The chest leans and turns against the hips; the back above it may stoop.
    this.waist = from(hips, pelvis, 0, p.waist, 0);
    const trunk = (this.trunk = axes(yaw + this.wring.x + turnTo(yaw, this.gaze.x) * 0.16, this.pitch.x, this.list.x));
    this.bone(BONE.chest, this.waist, trunk.x, trunk.y, trunk.z);
    const neck = from(this.waist, trunk, 0, p.neck - p.waist + breath, 0.02 * p.tall + m.stoop * 0.09), head = axes(this.gaze.x, this.chin.x + m.stoop * 0.12, this.cock.x + this.list.x * 0.25);
    this.neck = neck; this.skull = head;
    this.eyes = from(neck, head, 0, p.head * 1.1, 0.08);
    this.bone(BONE.head, neck, head.x, head.y, head.z);

    // Legs, from the hips to feet that are already where they are.
    for (const [i, k] of steps.feet.entries()) {
      const s = SIDES[i], pitch0 = this.pitchOf(k, go), out = q > 0 ? smooth(this.seated, i ? 1.6 : 1.2, i ? 2.2 : 1.8) : 0;
      let ankle = this.ankle(k, pitch0), pitch = pitch0, faces = k.yaw;
      if (out > 0) {
        const f = ahead(this.seat.yaw), o = across(this.seat.yaw), far = p.leg * (this.seat.tucks ?? (i ? 0.9 : 0.94)), sit = this.seat.at, x = sit[0] + f[0] * far + o[0] * s * 0.12, z = sit[2] + f[2] * far + o[2] * s * 0.12;
        const spot = [x, this.ground(x, z) + p.ankle * 1.25, z];
        ankle = lerp(ankle, spot, out); ankle[1] += 0.07 * Math.sin(Math.PI * out);
        pitch = mix(pitch0, (this.seat.tucks ? -0.04 : -0.42) + 0.07 * Math.sin(this.time * 0.8 + i * 2) * this.calm, out); faces = k.yaw + turnTo(k.yaw, this.seat.yaw + s * 0.22) * out;
      }
      const hip = from(hips, pelvis, s * p.aside, 0, 0), toes = ahead(faces), pole = unit([toes[0] + r[0] * s * 0.12, 0.25 * q, toes[2] + r[2] * s * 0.12]), [knee] = bend(hip, ankle, p.thigh, p.shin, pole);
      const foot = axes(faces, pitch), ball = from(ankle, foot, 0, -p.ankle, p.ball), flat = pitch > 0 ? (k.down ? 0 : pitch * smooth(k.k, 0, 0.45)) : pitch, toe = axes(faces, flat);
      const front = unit(add(pole, [0, 0.35, 0]));
      this.stretch(BONE.thigh[i], hip, knee, front, p.thigh);
      this.stretch(BONE.shin[i], knee, ankle, front, p.shin);
      this.bone(BONE.foot[i], ankle, foot.x, foot.y, foot.z);
      this.bone(BONE.toe[i], ball, toe.x, toe.y, toe.z);
      j.hips[i] = hip; j.knees[i] = knee; j.ankles[i] = ankle; j.feet[i] = ball;
    }

    for (const [i, a] of this.arm.entries()) {
      const s = SIDES[i], shoulder = from(this.waist, trunk, s * p.shoulder[0], p.shoulder[1] - p.waist + breath, m.stoop * 0.05), w = smooth(a.hold.x);
      // Sat down, hands rest on the thighs; else they swing.
      const down = a.swing.x, out = a.out.x, flex = a.flex.x, elbow0 = from(shoulder, trunk, s * Math.sin(out) * p.upper, -Math.cos(down) * Math.cos(out) * p.upper, Math.sin(down) * p.upper);
      let hand = from(elbow0, trunk, s * Math.sin(out * 0.2) * p.fore - s * flex * 0.05, -Math.cos(down + flex) * p.fore, Math.sin(down + flex) * p.fore);
      if (lap > 0) { const rest = lerp(j.hips[i], j.knees[i], 0.66); hand = lerp(hand, [rest[0], rest[1] + 0.1 * p.tall, rest[2]], lap); }
      let pole = add([0, -0.35, 0], add(sub([0, 0, 0], trunk.front), trunk.x, s * 0.45));
      if (a.task) { const got = typeof a.task === "function" ? a.task(this, i) : a.task, spot = got.at ?? got; if (got.pole) a.pole = got.pole; hand = lerp(hand, spot, w); if (a.pole && w > 0) pole = lerp(pole, from([0, 0, 0], trunk, ...a.pole), w); a.at = hand; }
      const [elbow, end] = bend(shoulder, hand, p.upper, p.fore, pole), way = unit(sub(end, elbow)), front = add(trunk.front, trunk.y, 1.2 * dot(way, trunk.front));
      const over = unit(sub(elbow, shoulder));
      this.stretch(BONE.upper[i], shoulder, elbow, add(trunk.front, trunk.y, 1.2 * dot(over, trunk.front)), p.upper);
      this.stretch(BONE.fore[i], elbow, end, front, p.fore);
      this.stretch(BONE.hand[i], end, add(end, way, 0.1), front, 0.1);
      j.shoulders[i] = shoulder; j.elbows[i] = elbow; j.hands[i] = end;
    }
  }
}
/** The short way from one point of a stride to another. */
const turnToward = (a, b) => ((((b - a) % 1) + 1.5) % 1) - 0.5;
