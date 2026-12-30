import { heightAt } from "./world.js";
import { gap, roomFor } from "./solid.js";
import { PACES } from "./afternoon.js";
import { PACE } from "./things.js";

export const WIDE = 0.22, EYE = 1.6; // metres from the middle of somebody on foot to their shoulder, and up to their eyes
export const SPEED = { walk: 1.5, brisk: 2.5 }; // metres a second
const PULL = 9, STRIDE = 0.1, TRIES = 5; // metres a second a second, the furthest anybody goes without looking, and how often they step aside for one thing after another
const EDGE = 14, SOFT = 12; // metres from the end of the scan where nobody gets any further, and over which they come to want to go back

/**
 * Somebody on foot, in grid metres. `solids` is what stands still, from sim/solid.js. They slide along what they touch, and
 * are never in anything: a step with nowhere to put it is not taken. `z` is the ground under them, `far` how many metres
 * they have come, and `held` whether it is the edge of the place that keeps them.
 */
export function createWalker(world, solids, { x, y }) {
  const { w, h } = world, me = { x, y, z: heightAt(world, x, y), vx: 0, vy: 0, far: 0, stood: 0, held: false, get speed() { return Math.hypot(me.vx, me.vy); } };
  const free = (px, py, movers) => solids.near(px, py).every((s) => gap(s, px, py)[0] > WIDE - 0.02) && movers.every((s) => gap(s, px, py)[0] > WIDE - 0.02);
  /** One short step, and out of whatever it runs into. */
  function step(dt, movers) {
    let px = me.x + me.vx * dt, py = me.y + me.vy * dt, touched = false;
    const near = [...solids.near(px, py), ...movers];
    for (let i = 0; i < TRIES; i++) {
      let deepest = null, most = WIDE;
      for (const s of near) { const g = gap(s, px, py); if (g[0] < most) { most = g[0]; deepest = g; } }
      if (!deepest) break;
      const [d, u, v] = deepest, into = me.vx * u + me.vy * v;
      px += u * (WIDE - d); py += v * (WIDE - d);
      if (into < 0) { me.vx -= into * u; me.vy -= into * v; }
      touched = true;
    }
    if (touched && !free(px, py, movers) && free(me.x, me.y, [])) { me.vx = me.vy = 0; return; }
    me.far += Math.hypot(px - me.x, py - me.y);
    me.x = px; me.y = py;
  }
  return Object.assign(me, {
    /**
     * `dt` seconds of wanting to go `ahead` and to the `right`, each from -1 to 1, for somebody who looks `yaw` degrees clockwise
     * from north. `movers` are shapes that will be somewhere else the next time.
     */
    go(dt, { ahead = 0, right = 0, yaw = 0, brisk = false } = {}, movers = []) {
      const much = Math.min(1, Math.hypot(ahead, right)), a = (yaw * Math.PI) / 180 + Math.atan2(right, ahead), fast = much * (brisk ? SPEED.brisk : SPEED.walk);
      let u = Math.sin(a) * fast, v = Math.cos(a) * fast;
      // Towards the end of the place every step is a little shorter than the last.
      const room = (d, on) => (on > 0 ? on * Math.min(1, Math.max(0, (d - EDGE) / SOFT)) : on), before = [u, v];
      u = u > 0 ? room(w - me.x, u) : -room(me.x, -u); v = v > 0 ? room(h - me.y, v) : -room(me.y, -v);
      me.held = Math.hypot(before[0] - u, before[1] - v) > 0.6 * fast && fast > 0;
      for (let left = dt; left > 1e-6; ) {
        const quick = Math.max(0.3, Math.hypot(me.vx, me.vy), Math.hypot(u, v)), bit = Math.min(left, STRIDE / quick, 0.05), du = u - me.vx, dv = v - me.vy, l = Math.hypot(du, dv), k = l > PULL * bit ? (PULL * bit) / l : 1;
        me.vx += du * k; me.vy += dv * k;
        step(bit, movers);
        left -= bit;
      }
      me.z += (heightAt(world, me.x, me.y) - me.z) * (1 - Math.exp(-dt * 12));
      me.stood = me.speed < 0.2 ? me.stood + dt : 0;
      return me;
    },
    /** Puts them down somewhere else. */
    place(px, py) { Object.assign(me, { x: px, y: py, z: heightAt(world, px, py), vx: 0, vy: 0 }); return me; },
  });
}

/** Where somebody stands who has just got up from a seat: before it on their own side, or as near to that as there is room. `movers` count too. */
export function upFrom(solids, seat, end = 1, movers = []) {
  const f = (seat.f * Math.PI) / 180, s = Math.sin(f), c = Math.cos(f);
  for (const ahead of [0.75, 0.95, 1.2, 1.5, 1.9]) for (const along of [0.42 * end, 0, -0.42 * end, 0.9 * end, -0.9 * end]) {
    const x = seat.x + s * ahead + c * along, y = seat.y + c * ahead - s * along;
    if (roomFor(solids, x, y, WIDE) && movers.every((m) => gap(m, x, y)[0] >= WIDE)) return { x, y };
  }
  for (let r = 0.8; r < 4; r += 0.2) for (let a = 0; a < 6.28; a += 0.3) { const x = seat.x + Math.sin(f + a) * r, y = seat.y + Math.cos(f + a) * r; if (roomFor(solids, x, y, WIDE)) return { x, y }; }
  return { x: seat.x, y: seat.y };
}

/**
 * Minutes of the afternoon that go by in `dt` seconds on foot. A walk takes as long as it would to a bench that is picked from
 * above, however quickly it is gone through. Whoever has `stood` for a few seconds is back at the pace of a bench.
 */
export function minutesOn(metres, stood, dt) { const k = Math.min(1, Math.max(0, (stood - 3) / 4)); return metres / PACES + dt * PACE.idle * k * k * (3 - 2 * k); }

const NEAR = 1.7, SIDEWAYS = 100; // metres from the middle of a bench at which somebody can sit down on it, and how far aside of the eyes it may be
/** The seat that somebody at a place and looking `yaw` degrees could sit down on, as { seat, side }, or nothing. */
export function seatBy(world, { x, y }, yaw, { sideOf, twoWay }) {
  let best = null;
  world.seats.forEach((own, i) => {
    if (Math.hypot(own.x - x, own.y - y) > NEAR + 1.6) return;
    for (const side of twoWay(own) ? [0, 1] : [0]) {
      const seat = sideOf(own, side), dx = seat.x - x, dy = seat.y - y, d = Math.hypot(dx, dy), off = Math.abs((((((Math.atan2(dx, dy) * 180) / Math.PI - yaw) % 360) + 540) % 360) - 180), front = dx * Math.sin((seat.f * Math.PI) / 180) + dy * Math.cos((seat.f * Math.PI) / 180) < 0.1;
      if (d < NEAR && (d < 0.9 || off < SIDEWAYS) && (!best || d + (front ? 0 : 0.8) < best.cost)) best = { seat: i, side, cost: d + (front ? 0 : 0.8) };
    }
  });
  return best;
}

const REACH = 2.4; // metres from a door that somebody may be to go in by it: across half the pavement
/** The door that somebody at a place and looking `yaw` degrees is in front of, from the scene's list `doors` of { x, y, f, does }, each looking `f` degrees out of its building. */
export function doorBy({ doors = [] }, { x, y }, yaw) {
  const way = (yaw * Math.PI) / 180;
  return doors.filter((d) => { const a = (d.f * Math.PI) / 180, far = Math.hypot(d.x - x, d.y - y), out = (x - d.x) * Math.sin(a) + (y - d.y) * Math.cos(a); return far < REACH && out > 0 && Math.sin(way) * Math.sin(a) + Math.cos(way) * Math.cos(a) < -0.3; }).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0] ?? null;
}
