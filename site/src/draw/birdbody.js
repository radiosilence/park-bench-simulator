// A bird as joints. The flock says where a bird is and what it is doing, twelve times a second; here is how a bird of its
// kind does that, in every frame. It knows nothing of drawing.
import { Spring, Steps, TAU, add, ahead, axes, bend, clamp, from, lerp, limb, mix, part, smooth, sub } from "./motion.js";

export const BONE = { body: 0, head: 1, jaw: 2, tail: [3, 4], folded: [5, 6], shoulder: [7, 10], wrist: [8, 11], tip: [9, 12], thigh: [13, 16], tarsus: [14, 17], toes: [15, 18], count: 19 };
const SIDES = [-1, 1], PECK = { lean: -0.66, nod: -1.2 };

/** How each kind goes about it: strides in metres, wingbeats in a second and how far they lift, and how quick the head is. */
const WAYS = {
  crow: { stride: 0.27, rock: 0.15, thrust: 1, hz: 3.9, beat: 0.72, glide: 0.2, quick: 4.5, tail: 0.6 },
  magpie: { stride: 0.17, rock: 0.09, thrust: 0.8, hz: 6.4, beat: 0.8, glide: 0.12, quick: 5.5, tail: 0.32 },
  robin: { stride: 0.07, rock: 0.05, thrust: 0, hz: 14, beat: 0.95, glide: -0.1, quick: 8, tail: 0.38 },
  pigeon: { stride: 0.16, rock: 0.07, thrust: 1.7, hz: 6.5, beat: 0.95, glide: 0.35, quick: 6, tail: 0.6 },
};
/** Down with a jab and back up more slowly, after drawing back a little. */
export const strike = (k) => (k < 0.2 ? -0.13 * Math.sin((k / 0.2) * Math.PI * 0.5) : k < 0.42 ? mix(-0.13, 1, ((k - 0.2) / 0.22) ** 2.2) : k < 0.56 ? 1 + 0.03 * Math.sin((k - 0.42) * 45) : 1 - smooth(k, 0.56, 1));
/** Euler turns about x, then y, then z, as axes inside other axes. */
function within(p, rx, ry, rz) {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)], to = (x, y, z) => [p.x[0] * x + p.y[0] * y + p.z[0] * z, p.x[1] * x + p.y[1] * y + p.z[1] * z, p.x[2] * x + p.y[2] * y + p.z[2] * z];
  return { x: to(c * e, a * f + b * d * e, b * f - a * d * e), y: to(-c * f, a * e - b * d * f, b * e + a * d * f), z: to(d, -b * c, a * c) };
}

export class BirdBody {
  /** `shape` is one of the SHAPES in plumage.js, and `ground(x, z)` how high the ground is. */
  constructor(shape, kind, { ground = () => 0, train = 1, seed = 1, calm = false } = {}) {
    const w = (this.way = WAYS[kind]);
    Object.assign(this, { shape, kind, ground, train, quiet: calm ? 0.5 : 1, bones: new Float32Array(BONE.count * 16), fresh: true, time: seed * 3.1, flap: seed, landed: true });
    const s = (hz, damping = 1) => new Spring(hz, damping);
    this.s = {
      lean: s(4, 0.72), roll: s(3.2, 0.7), turn: s(w.quick, 0.92), nod: s(w.quick, 0.85), tilt: s(4, 0.8), cock: s(4.5, 0.45), fan: s(4.5, 0.8), gape: s(9), down: s(5.5, 0.55), open: s(4.2), power: s(3.5), reach: s(5),
      tuck: s(2.6), loose: s(8), yaw: s(3.4, 0.9), go: s(4), vx: s(4), vz: s(4), droop: s(3), fluff: s(1.2), tip: s(2), buffet: s(2.5), shake: s(6), wag: s(3.4, 0.24), brake: s(3),
    };
    this.free = SIDES.map(() => ({ x: 0, y: 0, z: 0 }));
  }
  /** Forgets how it was moving, for a bird that has just turned up somewhere. */
  reset() { this.fresh = true; }

  /**
   * Lets `dt` seconds go by for a bird at `at`, [x, y, z] with y where its feet are, facing `yaw`. `scale` is its size. What
   * it is about is in `doing`: `air` and `lift`, how far it is off whatever it stands on; `hops` and `pecks`, counts of
   * each that go up by one from start to end; and the `pose` the flock wants.
   */
  move(dt, at, yaw, scale, { air = false, lift = 0, hops = 0, pecks = 0, pose = {}, still = false } = {}) {
    const { s, shape: S, way } = this, fresh = this.fresh || !this.at || Math.hypot(at[0] - this.at[0], at[1] - this.at[1], at[2] - this.at[2]) > 2;
    if (this.scale !== scale) { this.scale = scale; this.feet = Object.assign(new Steps(SIDES.map((k, i) => ({ side: k * S.hipAt[0] * 0.92 * scale, fore: -0.004 * scale, phase: i / 2, toe: k * 0.12 })), this.ground), { phase: 0.05 }); if (!fresh) this.feet.place(at, yaw); }
    const goals = {
      lean: (pose.lean ?? S.pitch) + (air ? 0 : pose.tip ?? 0), fluff: pose.fluff ?? 0, buffet: pose.buffet ?? 0, shake: pose.shake ?? 0, roll: pose.roll ?? 0, turn: pose.turn ?? 0, nod: pose.nod ?? 0, tilt: pose.tilt ?? 0, cock: pose.cock ?? 0, fan: pose.fan ?? 0, gape: pose.gape ?? 0, down: pose.down ?? 0,
      open: pose.air ? 1 : pose.droop ? 0.32 : 0, power: pose.power ?? 0, reach: pose.reach ?? 1, tuck: air ? pose.tuck ?? 0 : 0, droop: pose.droop ?? 0, brake: pose.land ?? 0,
    };
    const hop = part(hops), up = hop > 0 && hop < 1 && !air ? hop : 0, off = air || up > 0 || lift > 0.012;
    if (fresh) {
      for (const k in goals) s[k].set(goals[k]);
      for (const k of ["vx", "vz", "go", "loose", "wag"]) s[k].set(0);
      s.yaw.set(yaw);
      this.feet.place(at, yaw);
      s.loose.set(off ? 1 : 0);
      this.landed = !off;
      this.at = at;
      this.fresh = false;
    }
    dt = Math.min(dt, 0.1);
    this.time += dt;
    const was = this.at;
    this.at = at;
    if (dt > 0) {
      for (const k in goals) if (k !== "yaw") s[k].to(goals[k], dt);
      const round = s.yaw.x;
      s.yaw.bear(yaw, dt);
      // The head stays on whatever it was looking at while the body comes round underneath it.
      s.turn.x = clamp(s.turn.x - (s.yaw.x - round) * 0.7, -2.4, 2.4);
      s.vx.to(clamp((at[0] - was[0]) / dt, -9, 9), dt); s.vz.to(clamp((at[2] - was[2]) / dt, -9, 9), dt);
      const v = Math.hypot(s.vx.x, s.vz.x);
      s.go.to(off || still ? 0 : clamp(v / 0.3, 0, 1), dt);
      this.flap += dt * way.hz * (0.8 + 0.35 * s.power.x);
      s.wag.to(0, dt);
      const f = this.feet;
      if (!off) {
        if (!this.landed) {
          // The feet are put down where they are, and the legs take the weight.
          f.feet.forEach((k, i) => { const p = this.free[i]; Object.assign(k, { x: p.x, z: p.z, yaw: s.yaw.x + (k.toe ?? 0), down: true, k: 0, up: 0, stand: 0.5, y: at[1] }); });
          f.phase = 0.05;
          s.loose.set(0);
          s.down.v += (this.flew ? 0.34 : 0.16) * S.at * this.quiet * 5;
          s.wag.v += this.flew ? 7 : 2.5;
          this.landed = true;
        }
        const walk = v > 0.05, cycle = clamp((way.stride * (scale / S.size)) / Math.max(0.12, v), 0.2, 0.75);
        f.walk(dt, at, s.yaw.x, [s.vx.x, 0, s.vz.x], { cycle, duty: 0.58, lift: S.hipAt[1] * 0.24 * scale, slack: S.hipAt[1] * (walk ? 0.16 : 0.24) * scale });
        // Whatever it is standing on may be a rail or a boot, which the ground knows nothing about.
        for (const k of f.feet) k.y = at[1];
      } else { this.landed = false; this.flew = air; }
      s.loose.to(off ? 1 : 0, dt);
    }
    this.build(at, scale, up, pecks);
  }

  build(at, k, up, pecks) {
    const { s, shape: S, way, bones, time } = this, hip = S.hipAt, go = s.go.x, yaw = s.yaw.x, stride = this.feet.phase, peck = part(pecks), p = peck > 0 ? strike(peck) : 0;
    const beat = this.flap * TAU, power = s.power.x, open = clamp(s.open.x, 0, 1), rows = Math.sin(beat) * power * open;
    // Wind comes in lumps and a shake in a blur, and a bird that is cold or wet sits inside its own feathers.
    const lump = s.buffet.x * this.quiet, toss = lump * (Math.sin(time * 5.3) + 0.6 * Math.sin(time * 9.7 + 1)), pitch = lump * 0.12 * (Math.sin(time * 4.1 + 2) + Math.sin(time * 7.9)), blur = s.shake.x * Math.sin(time * TAU * 9) * this.quiet, fluff = clamp(s.fluff.x + 0.4 * s.shake.x, 0, 1.2);
    // A bird on foot leans over whichever leg it is on, and its tail goes the other way.
    const rock = way.rock * go * Math.sin(TAU * (stride + 0.05)) * this.quiet, lean = mix(s.lean.x, PECK.lean, Math.max(0, p)) - 0.12 * Math.min(0, p) + 0.02 * Math.sin(time * 1.9) * (1 - open) + pitch, down = (Math.max(0, s.down.x) + 0.12 * S.at * Math.max(0, p)) * k - 0.02 * S.at * k * go * Math.cos(TAU * 2 * stride);
    const root = axes(yaw), body = axes(yaw + rock * 0.5, -lean, s.roll.x + rock + 0.17 * toss + 0.3 * blur), hips = from(at, root, rock * hip[1] * 0.35 * k, hip[1] * k - Math.min(down, hip[1] * k * 0.55) - rows * 0.09 * S.at * k * this.quiet, -hip[2] * k);
    const trunk = from(hips, body, 0, (S.at - hip[1]) * k, hip[2] * k);
    this.set(BONE.body, trunk, body, k, [1 + 0.13 * fluff, 1 + 0.1 * fluff, 1 - 0.02 * fluff]);
    // The folded wing thins into the flank as the open one leaves it.
    const shut = 1 - smooth(open, 0.12, 0.5);
    for (const i of [0, 1]) this.set(BONE.folded[i], add(trunk, body.y, -0.004 * k * s.droop.x + 0.007 * k * fluff), within(body, 0, 0, SIDES[i] * (0.16 * s.droop.x + 0.1 * Math.abs(blur))), k, [mix(0.62, 1, shut), mix(0.8, 1, shut), mix(0.9, 1, shut)]);

    // The head keeps still while the body goes on without it, and then catches up all at once.
    const half = part(stride * 2), hold = 0.62, reachOn = clamp(way.stride * 0.5 * hold * 0.5, 0, 0.026) * way.thrust * go * k, thrust = reachOn * (half < hold ? 1 - (2 * half) / hold : smooth(half, hold, 1) * 2 - 1);
    const neck = add(add(from(trunk, body, S.neck[0] * k, S.neck[1] * k, -S.neck[2] * k), ahead(yaw), thrust + 0.12 * S.at * k * Math.max(0, p)), [0, 1, 0], (rows * 0.07 * this.quiet - 0.16 * Math.max(0, p) - 0.1 * fluff * (1 - open)) * S.at * k);
    const nod = s.nod.x + (PECK.nod - s.nod.x) * Math.max(0, p) - 0.6 * Math.min(0, p), head = axes(yaw + s.turn.x * (1 - 0.9 * Math.max(0, p)), -nod, s.tilt.x - 0.9 * blur);
    this.set(BONE.head, neck, head, k);
    const gape = clamp(s.gape.x + (peck > 0.2 && peck < 0.46 ? 0.5 : 0), 0, 1);
    this.set(BONE.jaw, from(neck, head, S.gape[0] * k, S.gape[1] * k, -S.gape[2] * k), within(head, -gape * 0.42, 0, 0), k);
    this.bill = { at: from(neck, head, S.tip[0] * k, S.tip[1] * k, -S.tip[2] * k), axes: head };
    this.skull = from(neck, head, 0, S.eye[1] * k, 0);

    const fan = s.fan.x * way.tail, cock = -s.cock.x - s.wag.x * 0.22 * this.quiet - 0.1 * rows - 0.3 * Math.max(0, p) * way.tail;
    for (const i of [0, 1]) this.set(BONE.tail[i], from(trunk, body, S.tail.root[0], S.tail.root[1] * k, -S.tail.root[2] * k), within(body, cock, -SIDES[i] * -fan, -rock * 0.8 - s.roll.x * 0.35), k, [1, 1, this.train]);

    // Wings: a stroke from the shoulder, the hand late and bent on the way up, and everything folded away when not wanted.
    const upstroke = Math.max(0, Math.cos(beat)) * power, late = Math.sin(beat - 1.05) * power, quiver = s.droop.x * Math.sin(time * TAU * 9) * 0.16;
    for (const [i, side] of SIDES.entries()) {
      const out = clamp(open * (s.reach.x - 0.3 * upstroke), 0, 1), q = 1 - out, seen = open > 0.03 ? smooth(open, 0.03, 0.2) : 0, raise = mix(-0.35, way.glide * (1 - power * 0.7) + 0.1 + Math.sin(beat) * power * way.beat, open) + quiver + SIDES[i] * 0.2 * toss * open, twist = 0.05 - 0.3 * Math.cos(beat) * power * open - 0.35 * s.brake.x * open;
      const shoulder = from(trunk, body, side * S.shoulder[0] * k, S.shoulder[1] * k, -S.shoulder[2] * k), near = within(body, -twist * 0.6, side * 0.4 * q, side * raise), span = mix(0.28, 1, smooth(out, 0, 0.85)) * S.open.inner;
      this.set(BONE.shoulder[i], shoulder, near, k * seen, [span / S.open.inner, 1, 1]);
      const wrist = add(shoulder, near.x, side * span * k), hang = side * (late * 0.5 * way.beat - upstroke * 0.35) * open;
      this.set(BONE.wrist[i], wrist, within(near, 0, -side * 0.8 * q, hang), k * seen);
      this.set(BONE.tip[i], wrist, within(near, 0.06 * late, -side * 1.45 * q, hang * 1.35), k * seen);
    }

    // Legs: to feet that stay where they were put, or that hang and reach out for the landing.
    const loose = clamp(s.loose.x, 0, 1), tuck = s.tuck.x, long = (hip[1] - S.foot.shank) * 1.1 * k, shank = S.foot.shank * 1.12 * k, back = sub([0, 0, 0], root.front);
    for (const [i, f] of this.feet.feet.entries()) {
      const top = from(hips, body, SIDES[i] * hip[0] * k, 0, 0), reach = up ? mix(-0.4, 0.4, smooth(up, 0.15, 0.95)) : mix(0.5 * s.brake.x, -0.95, tuck), fall = up ? 1 - 0.3 * Math.sin(Math.PI * up) : mix(1 - 0.12 * s.brake.x, 0.22, tuck);
      const free = from(top, up ? root : (tuck > 0.5 ? axes(yaw, -lean) : axes(yaw, -0.25 * s.brake.x - lean * tuck)), 0, -hip[1] * fall * k, reach * hip[1] * k), foot = lerp([f.x, f.y + f.up, f.z], free, loose), [heel, end] = bend(top, foot, long, shank, add(back, [0, 0.1, 0]));
      const got = loose > 0.02 ? end : foot, curl = Math.max(loose * mix(0.35, 1.25, tuck), f.down ? 0 : 0.8 * Math.sin(Math.PI * f.k) * (1 - loose));
      this.free[i] = { x: got[0], y: got[1], z: got[2] };
      limb(bones, BONE.thigh[i], top, heel, root.front, hip[1] - S.foot.shank, k);
      limb(bones, BONE.tarsus[i], heel, got, root.front, S.foot.shank, k);
      this.set(BONE.toes[i], got, axes(loose > 0.5 ? yaw : f.yaw, curl), k);
    }
  }
  set(i, at, a, k, [sx, sy, sz] = [1, 1, 1]) {
    const o = i * 16, b = this.bones;
    for (let j = 0; j < 3; j++) { b[o + j] = a.x[j] * k * sx; b[o + 4 + j] = a.y[j] * k * sy; b[o + 8 + j] = a.z[j] * k * sz; b[o + 12 + j] = at[j]; }
    b[o + 3] = b[o + 7] = b[o + 11] = 0; b[o + 15] = 1;
  }
}
