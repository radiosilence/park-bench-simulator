// The sums behind whatever walks, flies or drives. They know nothing of drawing, so that they can be tested without it.
// Places are [x, y, z] as in the drawing: x east, y up, z south. `yaw` is clockwise from north, so that 0 faces -z.

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (x, a = 0, b = 1) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/** The short way round from one bearing to another. */
export const turnTo = (a, b) => ((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI;
export const part = (x) => x - Math.floor(x);

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], length = (a) => Math.sqrt(dot(a, a)), unit = (a) => { const l = length(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const ahead = (yaw) => [Math.sin(yaw), 0, -Math.cos(yaw)], across = (yaw) => [Math.cos(yaw), 0, Math.sin(yaw)];

/** Something on a spring: `hz` is how fast it answers and `damping` 1 for no overshoot, less for a wobble. Exact for any length of step. */
export class Spring {
  constructor(hz, damping = 1, x = 0) { Object.assign(this, { hz, damping, x, v: 0 }); }
  to(goal, dt) {
    const w = TAU * this.hz, z = this.damping, e = this.x - goal, fade = Math.exp(-z * w * dt);
    if (z >= 1) { const k = this.v + w * e; this.x = goal + (e + k * dt) * fade; this.v = (this.v - k * w * dt) * fade; return this.x; }
    const d = w * Math.sqrt(1 - z * z), c = Math.cos(d * dt), s = Math.sin(d * dt);
    this.x = goal + fade * (e * c + ((this.v + z * w * e) / d) * s);
    this.v = fade * (this.v * c - ((z * w * this.v + w * w * e) / d) * s);
    return this.x;
  }
  /** The same for a bearing, which goes the short way round. */
  bear(goal, dt) { return this.to(this.x + turnTo(this.x, goal), dt); }
  set(x) { this.x = x; this.v = 0; return x; }
}
/** Three springs, for a place. */
export class Springs {
  constructor(hz, damping, at = [0, 0, 0]) { this.each = at.map((x) => new Spring(hz, damping, x)); }
  to(goal, dt) { return this.each.map((s, i) => s.to(goal[i], dt)); }
  set(at) { this.each.forEach((s, i) => s.set(at[i])); return at; }
  get x() { return this.each.map((s) => s.x); }
}

/** A limb of two bones from `a` towards `b`, its joint out towards `pole`. Gives the joint, and the end as far as it reaches. */
export function bend(a, b, first, second, pole) {
  const way = length(sub(b, a)) > 1e-6 ? sub(b, a) : [0, -1e-6, 0], far = length(way), reach = clamp(far, Math.abs(first - second) + 1e-3, (first + second) * 0.9995), dir = [way[0] / far, way[1] / far, way[2] / far];
  const along = (first * first - second * second + reach * reach) / (2 * reach), out = Math.sqrt(Math.max(0, first * first - along * along)), side = unit(add(pole, dir, -dot(pole, dir)));
  return [add(add(a, dir, along), side, out), add(a, dir, reach)];
}

/** Writes the placing of one bone: from `start` towards `end`, which is down in the shape it was built in, and facing `front`. */
export function limb(out, i, start, end, front, long, wide = 1) {
  let y = sub(start, end);
  const l = length(y) || 1e-6;
  y = [y[0] / l, y[1] / l, y[2] / l];
  const x = unit(cross(front, y)), z = cross(x, y), k = l / long;
  frame(out, i, start, x, [y[0] * k, y[1] * k, y[2] * k], z, wide);
}
/** Writes the placing of one bone from its three axes. */
export function frame(out, i, at, x, y, z, wide = 1) {
  const o = i * 16;
  out[o] = x[0] * wide; out[o + 1] = x[1] * wide; out[o + 2] = x[2] * wide; out[o + 3] = 0;
  out[o + 4] = y[0]; out[o + 5] = y[1]; out[o + 6] = y[2]; out[o + 7] = 0;
  out[o + 8] = z[0] * wide; out[o + 9] = z[1] * wide; out[o + 10] = z[2] * wide; out[o + 11] = 0;
  out[o + 12] = at[0]; out[o + 13] = at[1]; out[o + 14] = at[2]; out[o + 15] = 1;
}
/** Axes turned by `yaw`, then tipped forward by `pitch`, then leant to the right by `roll`. */
export function axes(yaw, pitch = 0, roll = 0) {
  const f = ahead(yaw), r = across(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const up = [f[0] * sp, cp, f[2] * sp], front = [f[0] * cp, -sp, f[2] * cp];
  return { x: [r[0] * cr - up[0] * sr, -up[1] * sr, r[2] * cr - up[2] * sr], y: [up[0] * cr + r[0] * sr, up[1] * cr, up[2] * cr + r[2] * sr], z: [-front[0], -front[1], -front[2]], front };
}
/** A place given in somebody's own frame: right, up and forward. */
export const from = (at, { x, y, z }, r, u, f) => [at[0] + x[0] * r + y[0] * u - z[0] * f, at[1] + x[1] * r + y[1] * u - z[1] * f, at[2] + x[2] * r + y[2] * u - z[2] * f];

/**
 * Feet, of which any number may be on the ground, and one that is down stays exactly where it is. Whoever they carry
 * moves as it likes; a foot is lifted when its turn comes and put where it will be wanted halfway through its next stand.
 * `feet` are { side, fore, phase }: metres to the right and forward of the middle, and when in the stride it comes down.
 */
export class Steps {
  constructor(feet, ground) {
    this.ground = ground;
    this.phase = 0;
    this.count = 0; // strides taken
    this.feet = feet.map((f) => ({ ...f, x: 0, z: 0, yaw: 0, up: 0, down: true, k: 0, late: 0, from: null, stand: 0.5 }));
  }
  home(f, at, yaw, out = 1) { const r = across(yaw), a = ahead(yaw); return [at[0] + r[0] * f.side * out + a[0] * f.fore, at[2] + r[2] * f.side * out + a[2] * f.fore]; }
  /** Stands still at a place, with every foot down. */
  place(at, yaw) { for (const f of this.feet) { [f.x, f.z] = this.home(f, at, yaw); Object.assign(f, { yaw: yaw + (f.toe ?? 0), up: 0, y: this.ground(f.x, f.z), down: true, k: 0, stand: 0.5 }); } this.phase = 0.05; }
  /**
   * `at`, `yaw` and `v` are where the body is, the way it faces and how it moves. A stride takes `cycle` seconds, of which
   * each foot is down for `duty`. Somebody who stands still takes only the steps that put their feet back under them.
   */
  walk(dt, at, yaw, v, { cycle = 1, duty = 0.62, lift = 0.09, width = 1, spin = 0, slack = 0.09 } = {}) {
    const speed = Math.hypot(v[0], v[2]), lost = (f) => { const [x, z] = this.home(f, at, yaw, width); return Math.hypot(f.x - x, f.z - z) > slack || Math.abs(turnTo(f.yaw, yaw + (f.toe ?? 0))) > 0.5; };
    this.going = speed > 0.12 || this.feet.some((f) => !f.down || lost(f));
    if (this.going) { const next = this.phase + dt / cycle; if (next >= 1) this.count++; this.phase = part(next); }
    for (const f of this.feet) {
      const turn = part(this.phase + f.phase), k = (turn - duty) / (1 - duty);
      if (k < 0) { Object.assign(f, { down: true, k: 0, up: 0, stand: turn / duty }); continue; }
      if (f.down) {
        // Somebody at rest does not lift a foot that is already where it should be, nor anybody when its turn is nearly over.
        if (k > 0.5 || (speed <= 0.12 && !lost(f))) continue;
        Object.assign(f, { down: false, from: { x: f.x, z: f.z, yaw: f.yaw }, late: k, round: 0 });
      }
      f.k = (k - f.late) / (1 - f.late);
      f.stand = 1;
      const left = (1 - k) * (1 - duty) * cycle, on = left + (duty * cycle) / 2, bearing = yaw + spin * left, [hx, hz] = this.home(f, at, bearing, width), e = f.k * f.k * f.k * (f.k * (f.k * 6 - 15) + 10);
      f.x = mix(f.from.x, hx + v[0] * on, e);
      f.z = mix(f.from.z, hz + v[2] * on, e);
      // Having set out one way round it goes on that way, even if the other becomes the shorter.
      f.round += turnTo(f.from.yaw + f.round, bearing + (f.toe ?? 0));
      f.yaw = f.from.yaw + f.round * smooth(f.k);
      f.up = lift * Math.sin(Math.PI * f.k ** 0.8) ** 1.3;
    }
    for (const f of this.feet) f.y = this.ground(f.x, f.z);
  }
}
