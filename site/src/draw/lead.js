import { add, ahead, cross, dot, lerp, smooth, sub, unit } from "./motion.js";
import { cordParts, createHang, leadParts } from "../sim/hang.js";

// A lead as it is drawn: a cord through the points of sim/hang.js, and halfway between them so that it bends without corners.
const LINKS = 22, ALONG = LINKS * 2 + 1, THICK = 0.0095;
/** How many bones a lead takes: those of the cord, and then that of a collar with nobody in it. */
export const LEAD_BONES = ALONG + 1;

/** Builds one on the bones from `first` on. `worn` leaves out the collar, which is round a neck. */
export function dressLead(s, first, colour, { worn = false } = {}) {
  // The rings of the cord are apart only so that the corners know whose they are: each bone puts its own back.
  s.tube(([, , z]) => [first + Math.round(z * 1000), 1], Array.from({ length: ALONG }, (_, i) => [0, 0, i / 1000, THICK]), colour, { sides: 6, squash: 0.6 });
  if (worn) return;
  const ring = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 0.074, Math.sin(a) * 0.074, 0, 0.0145]; });
  s.tube(first + ALONG, ring, colour, { sides: 7 });
  s.disc(first + ALONG, 0, -0.1, 0, 0.02, 0.006, "#e6b04a", 12);
}

const grid = ([x, y, z]) => [x, -z, y], scene = ([x, y, z]) => [x, z, -y];
const SAGS = 1.08, OUT = 3, IN = 0.8; // how much longer than the way to the dog a lead on a reel is, and metres a second that it goes out and comes back in
/** The lead itself, `long` metres of it, or as much of that as a reel in the hand lets out if somebody wears it. `where` is { floor, kind, blocks } as sim/hang.js has them, once somebody says. */
export class Lead {
  constructor({ long = 1.5 } = {}) { this.long = this.out = long; this.where = {}; this.hang = null; this.held = null; this.dirty = true; }
  /** It is somewhere else from now on, lying behind whoever holds it. */
  place() { this.hang = null; }
  /** Has the hand with it at a place, and `other` hold the collar up if it does or the neck that it is round, `worn`; then lets `dt` seconds go by. */
  move(hand, yaw, dt, { other = null, worn = false, wind } = {}) {
    if (worn) this.reel(Math.hypot(...sub(other, hand)), dt);
    if (!this.hang) {
      const parts = worn ? cordParts(grid(hand), grid(other), this.out, { links: LINKS }) : leadParts(grid(hand), this.long, { links: LINKS, yaw });
      this.ring = parts.ring;
      this.links = parts.links;
      this.hang = createHang({ ...parts, ...this.where });
      this.hang.hold(0, grid(hand));
      for (let i = 0; i < 12; i++) this.hang.move(0.1);
      this.dirty = true;
    }
    const { hang, ring } = this, was = hang.asleep;
    hang.hold(0, grid(hand));
    hang.hold(ring ? ring[3] : LINKS, other && grid(other));
    hang.move(dt, wind);
    this.dirty ||= !(was && hang.asleep);
  }
  /** Lets out or takes in what there is between the hand and a neck `far` metres from it. */
  reel(far, dt) {
    const want = Math.min(this.long, Math.max(0.4, far * SAGS)), off = want - this.out;
    if (!this.hang) this.out = want;
    else if (Math.abs(off) < 0.03 && far <= this.out) return;
    else this.out = Math.min(this.long, Math.max(far, this.out + Math.min(OUT * dt, Math.max(-IN * dt, off))));
    if (this.hang) { for (const link of this.links) link[2] = (this.out / LINKS) * (link[3] ? 1.35 : 1); this.hang.wake(); }
  }
  /** Where the middle of the collar is, or nothing if there is no lead yet. */
  get at() { if (!this.ring || !this.hang) return null; const c = [0, 0, 0]; for (const i of this.ring) { const p = this.hang.point(i); for (let k = 0; k < 3; k++) c[k] += p[k] / this.ring.length; } return scene(c); }
  /** Puts the bones from `i` on of a body where it is. The cord begins in the hand itself. */
  draw(body, i, hand) {
    const { hang, ring } = this;
    if (!this.dirty && this.from && Math.hypot(...sub(hand, this.from)) < 1e-4) return;
    this.dirty = false; this.from = hand;
    const p = Array.from({ length: LINKS + 1 }, (_, k) => (k ? scene(hang.point(k)) : hand)), way = [];
    for (let k = 0; k <= LINKS; k++) {
      way.push(p[k]);
      if (k < LINKS) { const a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(LINKS, k + 2)]; way.push([0, 1, 2].map((q) => (9 * (b[q] + c[q]) - a[q] - d[q]) / 16)); }
    }
    // Each ring of it is turned as little as may be from the one before.
    let side = null;
    for (let k = 0; k < ALONG; k++) {
      const along = unit(sub(way[Math.min(ALONG - 1, k + 1)], way[Math.max(0, k - 1)]));
      side ??= Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      side = unit(add(side, along, -dot(side, along)));
      body.put(i + k, way[k], { x: side, y: cross(along, side), z: [0, 0, 0] });
    }
    if (!ring) return;
    // The tag is built below the ring, which is where the clasp is.
    const [clasp, , beside, far] = ring.map((k) => scene(hang.point(k))), y = unit(sub(far, clasp)), z = unit(cross(y, sub(beside, far)));
    body.put(i + ALONG, this.at, { x: cross(y, z), y, z });
  }
}

/** The air near the ground, in grid metres a second, for what hangs from people. Whoever moves them all says what it is. */
export const air = [0, 0, 0];
/** What of somebody a thing that hangs from them comes up against, as shapes that are where they are whenever it asks. */
const limbs = (body, parts) => { const round = parts.map(([, r]) => ({ x: 0, y: 0, r })); return () => { parts.forEach(([at], i) => { const p = at(body); round[i].x = p[0]; round[i].y = -p[2]; }); return round; }; };
export const LEGS = [0, 1].map((i) => [(b) => lerp(b.joints.knees[i], b.joints.hips[i], 0.2), 0.065]), TRUNK = [[(b) => (b.trunk ? b.chestAt(0, 0.05, 0) : b.at), 0.105]];

/** Has something hang from a point of somebody: parts as sim/hang.js takes them, over the ground that they are on. */
function hung(body, parts, against) {
  const where = limbs(body, against), near = where().map((shape) => ({ shape })), hang = createHang({ ...parts, floor: (x, y) => body.ground(x, -y), blocks: () => near });
  return { hang, where };
}
/**
 * A bag by its handles: `long` metres from the hand to what is in it, which is `r` metres from the bottom and the sides. It hangs from the hand
 * without stretching, swings, comes up against the legs, and stands on whatever is under it once the hand has gone low enough.
 */
export class Bag {
  constructor({ long = 0.33, r = 0.12, weight = 3, sail = 0.01, against = LEGS } = {}) { Object.assign(this, { long, r, weight, sail, against }); this.bag = null; }
  place() { this.bag = null; }
  /** Hangs it from `top` for `dt` seconds. Gives where the handles are and its axes. */
  move(body, top, yaw, dt) {
    if (!this.bag) {
      const at = grid(top), low = [at[0], at[1], at[2] - this.long];
      this.bag = hung(body, { points: [{ at, r: 0.006, weight: 1 }, { at: low, r: this.r, weight: this.weight, sail: this.sail, tame: 4 }], links: [[0, 1, this.long]] }, this.against);
    }
    const { hang, where } = this.bag;
    where();
    hang.hold(0, grid(top));
    hang.move(dt, air);
    // Slack handles leave it standing by itself.
    const at = scene(hang.point(1)), way = sub(top, at), far = Math.hypot(...way) || 1, stands = smooth(1 - far / this.long, 0.02, 0.25), y = unit(lerp(way.map((v) => v / far), [0, 1, 0], stands)), x = unit(cross(ahead(yaw), y));
    return { at: add(at, y, this.long), axes: { x, y, z: cross(x, y) } };
  }
}
/** The loose end of something tied on, `long` metres of it over three bones. It lies against the back, and flies as far as the air takes it. */
export class Tail {
  constructor({ long = 0.5, r = 0.018, weight = 0.02, sail = 0.8, against = TRUNK } = {}) { Object.assign(this, { long, r, weight, sail, against }); this.tail = null; }
  place() { this.tail = null; }
  /** Has it hang from `top`, and gives where its middle and its end are. */
  move(body, top, dt, to = null) {
    if (!this.tail) { const at = grid(top); this.tail = hung(body, cordParts(at, to ? grid(to) : [at[0], at[1], at[2] - this.long], this.long, { links: 6, r: this.r, limp: 0, weight: this.weight, sail: this.sail }), this.against); }
    const { hang, where } = this.tail;
    where();
    hang.hold(0, grid(top));
    hang.hold(6, to && grid(to));
    hang.move(dt, air);
    return [scene(hang.point(3)), scene(hang.point(6))];
  }
}
