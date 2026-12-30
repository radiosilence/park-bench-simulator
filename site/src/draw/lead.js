import { add, cross, dot, sub, unit } from "./motion.js";
import { cordParts, createHang, leadParts } from "../sim/hang.js";

// A lead as it is drawn: a cord through the points of sim/hang.js, and halfway between them so that it bends without corners.
const LINKS = 22, ALONG = LINKS * 2 + 1, THICK = 0.0075;
/** How many bones a lead takes: those of the cord, and then that of a collar with nobody in it. */
export const LEAD_BONES = ALONG + 1;

/** Builds one on the bones from `first` on. `worn` leaves out the collar, which is round a neck. */
export function dressLead(s, first, colour, { worn = false } = {}) {
  // The rings of the cord are apart only so that the corners know whose they are: each bone puts its own back.
  s.tube(([, , z]) => [first + Math.round(z * 1000), 1], Array.from({ length: ALONG }, (_, i) => [0, 0, i / 1000, THICK]), colour, { sides: 6, squash: 0.6 });
  if (worn) return;
  const ring = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 0.074, Math.sin(a) * 0.074, 0, 0.0115]; });
  s.tube(first + ALONG, ring, colour, { sides: 7 });
  s.disc(first + ALONG, 0, -0.1, 0, 0.02, 0.006, "#e6b04a", 12);
}

const grid = ([x, y, z]) => [x, -z, y], scene = ([x, y, z]) => [x, z, -y];
/** The lead itself, `long` metres of it. `where` is { floor, kind, blocks } as sim/hang.js has them, once somebody says. */
export class Lead {
  constructor({ long = 1.5 } = {}) { this.long = long; this.where = {}; this.hang = null; this.held = null; this.dirty = true; }
  /** It is somewhere else from now on, lying behind whoever holds it. */
  place() { this.hang = null; }
  /** Has the hand with it at a place, and `other` hold the collar up if it does or the neck that it is round, `worn`; then lets `dt` seconds go by. */
  move(hand, yaw, dt, { other = null, worn = false, wind } = {}) {
    if (!this.hang) {
      const parts = worn ? cordParts(grid(hand), grid(other), this.long, { links: LINKS }) : leadParts(grid(hand), this.long, { links: LINKS, yaw });
      this.ring = parts.ring;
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
