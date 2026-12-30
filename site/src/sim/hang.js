import { gap, solidsOf } from "./solid.js";
import { BENCHES, makeOf } from "./benches.js";
import { heightAt } from "./world.js";

/**
 * What hangs, trails and is dragged: points with weight, joined by links that keep their length, which fall, lie on the ground, rub along
 * it and go round whatever stands on it. Everything is in grid metres with the height last. It is worked out in steps of its own length, so
 * that it goes the same way at any number of frames a second, and costs nothing once it has come to rest.
 */
const STEP = 1 / 240, G = 9.81, ROUNDS = 10, MOST = 0.12; // seconds, metres a second a second, how often the links are set right in a step, and seconds that are made up for at most
const INNER = 0.03; // the share of the difference in speed between neighbours that a cord takes away in a step
const CALM = 0.4, STILL = 0.0012, NEARLY = 0.003; // seconds over which it is looked at, and the metres that nothing may have moved in them for it to be left alone: more once it has had a few seconds to come to rest
/** How hard it is to drag a thing over a kind of ground, as a share of its weight. */
export const GRIP = { grass: 0.75, bed: 0.85, path: 0.6, paving: 0.5, road: 0.55, water: 1.2 };

/**
 * `points` are { at, r, weight }, `r` being how thick it is there and `weight` in kilograms, and maybe `sail`, how the air takes it, and
 * `tame`, the share a second of its swinging that a grip on the first point takes away, and `limp`, the share a second of its way up that it
 * loses, since a cord is lifted and does not fly up when it is pulled tight. `links` are [a, b, long] for a cord, which keeps two
 * points that far apart, or [a, b, long, "least"] for one that only keeps them from coming closer. `floor(x, y)` is the height of the ground,
 * `kind(x, y)` what it is made of, and `blocks(x, y)` lists what stands near a place: { shape, low, high, foot }, with a shape
 * as in sim/solid.js that reaches from `low` to `high` above `foot`, or from the ground to the sky if they are not given.
 */
export function createHang({ points, links, floor = () => 0, kind = () => "paving", blocks = () => [] }) {
  const n = points.length, at = new Float64Array(n * 3), was = new Float64Array(n * 3), seen = new Float64Array(n * 3), away = points.map(({ weight }) => 1 / weight), holds = new Map(), touch = new Float64Array(n * 4);
  points.forEach(({ at: p }, i) => { at.set(p, i * 3); was.set(p, i * 3); });
  // A link is met by what stands about between its ends as well, or a cord would pass a thin post between two of its points.
  const cords = links.filter(([, , , how]) => how !== "least");
  let spare = 0, still = 0, left = 0, about = [], from = [Infinity, Infinity];
  const hang = { at, n, asleep: false, stretch: 0 };

  function rub(i, nx, ny, nz, deep, grip) {
    if (deep <= 0) return;
    const o = i * 3, k = i * 4;
    at[o] += nx * deep; at[o + 1] += ny * deep; at[o + 2] += nz * deep;
    touch[k] += nx * deep; touch[k + 1] += ny * deep; touch[k + 2] += nz * deep; touch[k + 3] = Math.max(touch[k + 3], grip);
  }
  /** Moves a point out of what it has got into, and says how far and which way that was. */
  function out(x, y, z, r, then) {
    const g = floor(x, y);
    if (z < g + r) then(0, 0, 1, g + r - z, GRIP[kind(x, y)] ?? 0.55);
    for (const { shape, wide, low = -1e9, high = 1e9, foot: stands = g } of about) {
      const top = stands + high, foot = stands + low;
      if (z > top + r || z < foot - r) continue;
      if (wide < 9 && (x - shape.x) ** 2 + (y - shape.y) ** 2 > (wide + r) ** 2) continue;
      const [d, u, v] = gap(shape, x, y);
      if (d >= r) continue;
      // Out by the nearest way: over the top, under the foot, or to the side.
      const up = top + r - z, down = z - foot + r, side = r - d;
      if (up < side && up < down) then(0, 0, 1, up, 0.5); else if (down < side) then(0, 0, -1, down, 0.4); else then(u, v, 0, side, 0.35);
    }
  }
  function step(wind, part) {
    // Once nobody moves it, its swinging dies away within a few swings, as that of any strap does.
    const slow = 0.6 + 5 * Math.min(1, (left += STEP) / 2);
    touch.fill(0);
    for (let i = 0; i < n; i++) {
      const o = i * 3, held = holds.get(i);
      if (held) { for (let k = 0; k < 3; k++) { was[o + k] = at[o + k]; at[o + k] = held.from[k] + (held.to[k] - held.from[k]) * part; } continue; }
      const tame = points[i].tame ?? 0;
      for (let k = 0; k < 3; k++) {
        const went = (at[o + k] - was[o + k]) / STEP, v = (k === 2 && went > 0 ? went * (1 - (points[i].limp ?? 0) * STEP) : went) + tame * (at[k] - was[k] - at[o + k] + was[o + k]), blown = wind[k] - v, push = blown * Math.abs(blown) * (points[i].sail ?? 0.02) - v * slow;
        was[o + k] = at[o + k];
        at[o + k] += (v + (push - (k === 2 ? G : 0)) * STEP) * STEP;
      }
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const [a, b, long, how] of links) {
        const p = a * 3, q = b * 3, dx = at[q] - at[p], dy = at[q + 1] - at[p + 1], dz = at[q + 2] - at[p + 2], l = Math.hypot(dx, dy, dz) || 1e-9;
        if (how === "least" && l >= long) continue;
        const wa = holds.has(a) ? 0 : away[a], wb = holds.has(b) ? 0 : away[b], sum = wa + wb;
        if (!sum) continue;
        const k = (l - long) / l / sum;
        at[p] += dx * k * wa; at[p + 1] += dy * k * wa; at[p + 2] += dz * k * wa;
        at[q] -= dx * k * wb; at[q + 1] -= dy * k * wb; at[q + 2] -= dz * k * wb;
      }
      for (let i = 0; i < n; i++) if (!holds.has(i)) out(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], points[i].r, (nx, ny, nz, deep, grip) => rub(i, nx, ny, nz, deep, grip));
      if (about.length) for (const [a, b] of cords) {
        const p = a * 3, q = b * 3;
        out((at[p] + at[q]) / 2, (at[p + 1] + at[q + 1]) / 2, (at[p + 2] + at[q + 2]) / 2, points[a].r, (nx, ny, nz, deep, grip) => { if (nz === 1) return; if (!holds.has(a)) rub(a, nx, ny, nz, deep, grip); if (!holds.has(b)) rub(b, nx, ny, nz, deep, grip); });
      }
    }
    // A cord is stiff in itself, so its swinging dies away: each point goes a little more the way its neighbours do.
    for (let j = 0; j < cords.length; j++) {
      const [a, b] = cords[j], p = a * 3, q = b * 3;
      if (holds.has(a) || holds.has(b)) continue;
      for (let k = 0; k < 3; k++) { const d = (at[p + k] - was[p + k] - at[q + k] + was[q + k]) * INNER; was[p + k] += d; was[q + k] -= d; }
    }
    // What rubs is held where it was, unless it is pulled harder than its weight on that ground holds it.
    for (let i = 0; i < n; i++) {
      const k = i * 4, o = i * 3, press = Math.hypot(touch[k], touch[k + 1], touch[k + 2]);
      if (!press || holds.has(i)) continue;
      const nx = touch[k] / press, ny = touch[k + 1] / press, nz = touch[k + 2] / press, dx = at[o] - was[o], dy = at[o + 1] - was[o + 1], dz = at[o + 2] - was[o + 2], into = dx * nx + dy * ny + dz * nz;
      const sx = dx - nx * into, sy = dy - ny * into, sz = dz - nz * into, slid = Math.hypot(sx, sy, sz), most = Math.min(press, G * STEP * STEP * 6) * touch[k + 3], keep = slid <= most * 1.3 ? 1 : most / slid;
      at[o] -= sx * keep; at[o + 1] -= sy * keep; at[o + 2] -= sz * keep;
      // It does not bounce.
      if (into > 0) { was[o] += nx * into; was[o + 1] += ny * into; was[o + 2] += nz * into; }
    }
  }
  /** Lays each cord out to its length from wherever it is held, so that a hard pull does not stretch it. */
  function taut() {
    hang.stretch = 0;
    for (const [a, b, long] of cords) {
      const p = a * 3, q = b * 3, dx = at[q] - at[p], dy = at[q + 1] - at[p + 1], dz = at[q + 2] - at[p + 2], l = Math.hypot(dx, dy, dz) || 1e-9, over = l / long - 1.01;
      if (over > 0 && !holds.has(b)) { const k = (l - long * 1.01) / l; for (const [j, d] of [[0, dx], [1, dy], [2, dz]]) { at[q + j] -= d * k; was[q + j] -= d * k; } }
      hang.stretch = Math.max(hang.stretch, Math.min(over + 0.01, 0.01));
    }
  }

  return Object.assign(hang, {
    /** Keeps a point at a place from now on, or lets go of it with null. It goes there over the time that `move` is next given. */
    hold(i, to) {
      if (!to) { if (holds.delete(i)) this.wake(); return; }
      const held = holds.get(i), o = i * 3;
      if (!held) { holds.set(i, { from: this.point(i), to: [...to] }); this.wake(); return; }
      if (Math.hypot(to[0] - held.to[0], to[1] - held.to[1], to[2] - held.to[2]) > (hang.asleep ? 1e-3 : 0)) this.wake();
      if (!hang.asleep) { if (Math.hypot(to[0] - held.to[0], to[1] - held.to[1], to[2] - held.to[2]) > 2e-3) left = 0; held.to.splice(0, 3, ...to); }
      // Somebody who has turned up elsewhere brings it with them.
      const d = [0, 1, 2].map((k) => to[k] - at[o + k]);
      if (Math.hypot(...d) > 2) for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) { at[j * 3 + k] += d[k]; was[j * 3 + k] = at[j * 3 + k]; held.from[k] = to[k]; }
    },
    wake() { hang.asleep = false; still = left = 0; },
    /** Knocks a point, in metres a second. */
    push(i, v) { for (let k = 0; k < 3; k++) was[i * 3 + k] -= v[k] * STEP; this.wake(); },
    /** Goes on by `dt` seconds. `wind` is the air's own speed near the ground, in metres a second. */
    move(dt, wind = [0, 0, 0]) {
      if (hang.asleep) { if (Math.hypot(...wind) < 3) return; this.wake(); }
      // What is held goes evenly from where it was to where it is, whatever share of a step the frames leave over.
      const whole = Math.min(MOST, spare + dt), steps = Math.floor(whole / STEP + 1e-6);
      if (!steps) { spare = whole; return; }
      spare = Math.max(0, whole - steps * STEP);
      let x = 0, y = 0, moved = 0;
      for (let i = 0; i < n; i++) { x += at[i * 3] / n; y += at[i * 3 + 1] / n; }
      if (Math.hypot(x - from[0], y - from[1]) > 0.25) { from = [x, y]; about = blocks(x, y).map((b) => ({ ...b, wide: b.shape.a ? Infinity : b.shape.r ?? Math.hypot(b.shape.w, b.shape.d) / 2 })); }
      for (let k = 1; k <= steps; k++) { step(wind, Math.min(1, (k * STEP) / whole)); taut(); }
      for (const held of holds.values()) { for (let k = 0; k < 3; k++) held.from[k] += (held.to[k] - held.from[k]) * Math.min(1, (steps * STEP) / whole); }
      if ((still += steps * STEP) < CALM) return;
      for (let i = 0; i < n * 3; i++) moved = Math.max(moved, Math.abs(at[i] - seen[i]));
      if (moved < (left > 4 ? NEARLY : STILL)) { hang.asleep = true; was.set(at); }
      seen.set(at);
      still = 0;
    },
    point: (i) => [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]],
  });
}

const seatsBy = new WeakMap();
/** What there is about a place for a thing to lie against, with its height, for `blocks`: the parts of a bench each by itself, and otherwise all of sim/solid.js. */
export function blocksOf(world, reach = 1.7) {
  const solids = solidsOf(world);
  if (!seatsBy.has(world)) seatsBy.set(world, world.seats.filter((s) => !s.of).map((s) => { const a = (s.f * Math.PI) / 180, sin = Math.sin(a), cos = Math.cos(a); return { x: s.x, y: s.y, parts: BENCHES[makeOf(s)].map(([u, v, w, d, low, high]) => ({ shape: { x: s.x + cos * u + sin * v, y: s.y - sin * u + cos * v, f: s.f, w, d }, foot: heightAt(world, s.x, s.y), low, high })) }; }));
  return (x, y) => {
    const all = new Set();
    for (const [u, v] of [[0, 0], [reach / 2, 0], [-reach / 2, 0], [0, reach / 2], [0, -reach / 2]]) for (const s of solids.near(x + u, y + v)) if (!s.bench && gap(s, x, y)[0] < reach) all.add(s);
    return [...all].map((shape) => ({ shape, high: shape.high })).concat(seatsBy.get(world).filter((s) => Math.hypot(s.x - x, s.y - y) < reach + 1.9).flatMap((s) => s.parts));
  };
}

const LIMP = 40;
/** A cord `long` metres from end to end, laid out from one place towards another. */
export function cordParts(a, b, long, { links = 22, r = 0.006, weight = 0.004, sail = 0.02, limp = LIMP } = {}) {
  const each = long / links, far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, k = Math.min(1, far / long);
  const points = Array.from({ length: links + 1 }, (_, i) => ({ at: a.map((v, j) => v + ((b[j] - v) / far) * i * each * k), r, weight, sail, limp }));
  const joins = points.slice(1).map((_, i) => [i, i + 1, each]);
  for (let i = 0; i + 2 <= links; i++) joins.push([i, i + 2, each * 1.35, "least"]);
  return { points, links: joins };
}

/** A lead with a collar at the end of it that is on nobody: `long` metres from the hand, whose points come first, and then those round the collar. */
export const COLLAR = { round: 6, r: 0.074 };
export function leadParts([x, y, z], long, { links = 22, yaw = 0 } = {}) {
  const each = long / links, { round, r } = COLLAR, s = Math.sin(yaw), c = Math.cos(yaw), points = [], joins = [], ring = links + 1;
  const place = (d) => { const down = Math.min(d, 0.7), on = d - down; return [x - s * on, y - c * on, z - down]; };
  for (let i = 0; i <= links; i++) { points.push({ at: place(i * each), r: 0.006, weight: i === links ? 0.02 : 0.004, limp: i === links ? 0 : LIMP }); if (i) joins.push([i - 1, i, each]); }
  // A strap does not fold flat on itself.
  for (let i = 0; i + 2 <= links; i++) joins.push([i, i + 2, each * 1.35, "least"]);
  // The clasp is a point of the ring, and the ring holds its shape by every pair of its points.
  const end = place(long), at = (i) => { const a = (i / round) * Math.PI * 2; return [end[0] - s * r * (1 - Math.cos(a)) + c * r * Math.sin(a), end[1] - c * r * (1 - Math.cos(a)) - s * r * Math.sin(a), end[2]]; };
  for (let i = 1; i < round; i++) points.push({ at: at(i), r: 0.011, weight: i === 3 ? 0.03 : 0.012 });
  const of = (i) => (i ? ring + i - 1 : links);
  for (let i = 0; i < round; i++) for (let j = i + 1; j < round; j++) joins.push([of(i), of(j), 2 * r * Math.sin((Math.PI * (j - i)) / round)]);
  return { points, links: joins, ring: Array.from({ length: round }, (_, i) => of(i)) };
}
