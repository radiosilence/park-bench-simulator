import { heightAt, SOLID } from "./world.js";
import { sitterAt } from "./afternoon.js";
import { gap } from "./solid.js";

/**
 * What can be thrown at a bin once it is finished with. `r` is how far its middle stays from whatever it touches, `drag` how
 * hard the air pushes it per metre, `bounce` what is left of its speed after a knock, and `rolls` how hard the ground holds
 * it, by how much of its speed it loses in a second. `odd` is how far from true it comes off the ground, for want of a
 * better shape. What is `round` rolls about its own axis, and a `cone` in a ring as wide as it says, in metres. `far` is how
 * many metres the hardest throw takes it.
 */
export const EMPTIES = {
  can: { r: 0.033, drag: 0.11, bounce: 0.42, rolls: 2.6, odd: 0.7, far: 6.5 },
  butt: { r: 0.005, drag: 0.14, bounce: 0.2, rolls: 4.5, odd: 0.5, round: true, far: 5.7 },
  peel: { r: 0.01, drag: 0.09, bounce: 0.06, rolls: 14, odd: 0.2, far: 7 },
  cup: { r: 0.04, drag: 0.16, bounce: 0.34, rolls: 1.3, odd: 0.4, round: true, cone: 0.4, far: 5.3 },
  box: { r: 0.045, drag: 0.2, bounce: 0.2, rolls: 6, odd: 0.6, far: 4.6 },
  wrapper: { r: 0.03, drag: 0.17, bounce: 0.22, rolls: 4, odd: 0.7, far: 5.1 },
  packet: { r: 0.03, drag: 0.24, bounce: 0.12, rolls: 5, odd: 0.7, far: 4.2 },
  beaker: { r: 0.038, drag: 0.22, bounce: 0.38, rolls: 1.2, odd: 0.4, round: true, cone: 0.5, far: 4.8 },
  stick: { r: 0.005, drag: 0.1, bounce: 0.26, rolls: 6, odd: 0.6, far: 6.2 },
  tin: { r: 0.033, drag: 0.12, bounce: 0.44, rolls: 2.4, odd: 0.7, far: 6.2 },
};
/** What else is thrown, and is nobody's litter. */
const BALL = { r: 0.033, drag: 0.05, bounce: 0.62, rolls: 1.1, odd: 0, round: true };
/** The bins: `size` is the inside of one from the middle to the wall, and `h` how high its rim is. */
export const BIN = { slats: { size: 0.235, h: 0.86 }, liner: { size: 0.24, h: 0.92 } };
export const WALL = 0.03;
const G = 9.81, STEP = 1 / 240, SOFT = { grass: [0.45, 1.8], path: [0.9, 1], paving: [1, 0.8], road: [1, 0.8], water: [0, 9] }; // how much of a bounce is left on it, and how much sooner it stops things

/** How far a place is from the inside wall of a bin, less than nothing within it, and the way out from there. */
function wall(bin, x, y) {
  const dx = x - bin.x, dy = y - bin.y, l = Math.hypot(dx, dy) || 1e-6;
  return { d: l - BIN[bin.k].size, out: [dx / l, dy / l] };
}

/** Whether a wind along the ground is enough to set something going that lies there. */
export const stirred = (k, [u, v], ground) => EMPTIES[k].drag * (u * u + v * v) > EMPTIES[k].rolls * (SOFT[ground] ?? SOFT.grass)[1] * 1.2;
const SLOPE = 0.35; // metres either way that the ground's fall is taken over: the scan goes in steps of five centimetres

/**
 * One thing in the air, in grid metres with the height last, from the hand that let go of it to where it stops. `floor` gives the
 * ground's height at a place, `kind` what it is made of, `blocks` what stands there, as in sim/hang.js, `bins` those that it can go
 * into, or be stopped by, and `wind` the air's own speed. Without `bins` they are only in the way like everything else. Call `move` with seconds; what happened on the way is in `events`: { type: "rim" | "side" | "ground" | "in" | "splash" | "rest", hard }.
 */
export function createLob({ k, at, v, bins = null, floor = () => 0, kind = () => "grass", wind = [0, 0], blocks = () => [] }) {
  const { r, drag, bounce, rolls, odd, round, cone } = k === "ball" ? BALL : EMPTIES[k];
  const lob = { k, at: [...at], v: [...v], from: [...at], spin: 0, turn: 0, wind, t: 0, still: false, way: 0, in: null, rims: 0, touched: false, events: [] };
  const happen = (type, hard = 0) => lob.events.push({ type, hard });
  const hand = Math.sin(at[0] * 13 + at[1] * 7) < 0 ? -1 : 1; // which way round a cone goes
  let about = null, seed = 1 + Math.floor(Math.abs(at[0] * 7919 + at[1] * 104729 + v[0] * 1299709) % 2147483000);
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const veer = (a) => { const { v } = lob, c = Math.cos(a), s = Math.sin(a), u = v[0]; v[0] = u * c - v[1] * s; v[1] = u * s + v[1] * c; };
  /** Takes the part of the speed that goes into a surface away, and gives some of it back. */
  function knock(n, keep, grip = 0.86) {
    const { v } = lob, into = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
    if (into >= 0) return 0;
    for (let i = 0; i < 3; i++) v[i] = (v[i] - into * n[i]) * grip - into * keep * n[i];
    return -into;
  }
  function binned(b) {
    const { at } = lob, { h } = BIN[b.k], { d, out } = wall(b, at[0], at[1]), z = at[2] - b.z;
    if (d > r + WALL || z > h + r) return false;
    if (d < 0 && z < h - 0.12) { lob.in = b; lob.still = true; happen("in", Math.hypot(...lob.v)); return true; }
    // The nearest part of the wall, which stands from the ground to the rim.
    const p = Math.min(WALL, Math.max(0, d)), q = Math.min(h, z), a = d - p, c = z - q, l = Math.hypot(a, c);
    if (l >= r) return false;
    const n = l > 1e-6 ? [(out[0] * a) / l, (out[1] * a) / l, c / l] : [out[0], out[1], 0], hard = knock(n, bounce, 0.92);
    for (let i = 0; i < 3; i++) at[i] += n[i] * (r - l);
    if (hard > 0.25) { if (z > h - 0.06) { lob.rims++; happen("rim", hard); } else if (d >= 0) happen("side", hard); lob.spin = -lob.spin * 0.6 + hard; }
    return false;
  }
  function step() {
    const { at, v, wind } = lob, blown = [v[0] - wind[0], v[1] - wind[1], v[2]], fast = Math.hypot(...blown);
    v[2] -= G * STEP;
    for (let i = 0; i < 3; i++) v[i] -= blown[i] * fast * drag * STEP;
    const before = [...at];
    for (let i = 0; i < 3; i++) at[i] += v[i] * STEP;
    lob.t += STEP;
    lob.turn += lob.spin * STEP;
    if (!about || Math.hypot(at[0] - about.x, at[1] - about.y) > 0.4) about = {
      x: at[0], y: at[1], list: blocks(at[0], at[1]).filter(({ shape }) => !shape.bin || !bins),
      bins: (bins ?? []).filter((b) => Math.hypot(b.x - at[0], b.y - at[1]) < 1.5).map((b) => ({ ...b, z: floor(b.x, b.y) })),
    };
    for (const b of about.bins) if (binned(b)) return;
    // Whatever it falls on, if it came from above it, or else the ground; and whatever it meets on the way it goes round.
    const g = floor(at[0], at[1]);
    let low = g;
    for (const { shape, low: from = -1e9, high = 1e9, foot = g } of about.list) {
      if (at[2] - r > foot + high || at[2] + r < foot + from) continue;
      const [d, u, w] = gap(shape, at[0], at[1]);
      if (d >= r) continue;
      const up = foot + high + r - at[2], down = at[2] + r - foot - from, side = r - d;
      if (up < side && up < down) { low = Math.max(low, foot + high); continue; }
      const hard = knock(down < side ? [0, 0, -1] : [u, w, 0], bounce, 0.92);
      if (down < side) at[2] -= down; else { at[0] += u * side; at[1] += w * side; }
      if (hard > 0.5) { happen("side", hard); veer((chance() - 0.5) * odd); }
    }
    if (at[2] - r > low) return;
    at[2] = low + r;
    const on = low > g, ground = on ? "paving" : kind(at[0], at[1]);
    if (ground === "water") { lob.still = lob.gone = true; return happen("splash", Math.hypot(...v)); }
    const [give, slow] = SOFT[ground] ?? SOFT.grass, hard = -v[2];
    lob.touched = true;
    if (hard > 0.5) { happen("ground", hard); v[2] = hard * bounce * give; v[0] *= 0.72; v[1] *= 0.72; veer((chance() - 0.5) * 2 * odd); lob.spin = Math.hypot(v[0], v[1]) / Math.max(0.03, r) * (round ? -1 : 0.5); return; }
    v[2] = 0;
    // Along the ground it goes down whatever slope there is, and is held back by what it lies on.
    const fall = on ? [0, 0] : [floor(at[0] - SLOPE, at[1]) - floor(at[0] + SLOPE, at[1]), floor(at[0], at[1] - SLOPE) - floor(at[0], at[1] + SLOPE)].map((d) => (d / SLOPE / 2) * G);
    v[0] += fall[0] * STEP; v[1] += fall[1] * STEP;
    const along = Math.hypot(v[0], v[1]), left = Math.max(0, along - rolls * slow * STEP);
    if (along) { v[0] *= left / along; v[1] *= left / along; }
    if (cone) veer((left / cone) * STEP * hand);
    lob.spin = (left / Math.max(0.02, r)) * (round ? -1 : 1);
    if (round && left > 0.05) { const to = -Math.atan2(v[0], v[1]), off = Math.atan2(Math.sin(to - lob.way), Math.cos(to - lob.way)); lob.way += off * Math.min(1, STEP * 14); }
    if (left < 0.04 && Math.hypot(fall[0], fall[1]) + drag * Math.hypot(...wind) ** 2 < rolls * slow) { lob.still = true; happen("rest"); }
  }
  let owed = 0, since = 0, was = [...at];
  /** One that the wind has against something stays there, however hard it is pushed. */
  function lodge() { if ((since += STEP) < 0.5) return; since = 0; if (Math.hypot(...lob.at.map((u, i) => u - was[i])) < 0.004) { lob.still = lob.lodged = true; happen("rest"); } was = [...lob.at]; }
  return Object.assign(lob, {
    /** Whether it rolls about its own axis, and does not lie down flat. */
    get rolls() { return !!round; },
    move(dt) { for (owed += Math.min(dt, 0.1); owed >= STEP && !lob.still; owed -= STEP) { step(); if (!lob.still) lodge(); if (lob.t > 25 && !lob.still) { lob.still = true; happen("rest"); } } },
  });
}

/** Where the empties stand beside a sitter, from the middle of the bench: along it, ahead of it and above the ground. */
const NOOKS = { bench: [[0.17, 0.085, 0, -0.085, -0.17], [-0.03, -0.12], 0.47], table: [[-0.3, -0.21, -0.12, -0.03, 0.06, 0.15, 0.24, 0.33], [0.93, 0.84], 0.76] };
/** The next clear place for an empty on a bench or table, in rows, and on the ground before it when there is no more room on it. */
export function nook(seat, litter) {
  const [across, deep, up] = NOOKS[seat.kind === "table" ? "table" : "bench"], f = (seat.f * Math.PI) / 180;
  const place = (along, ahead, up) => ({ x: seat.x + Math.cos(f) * along + Math.sin(f) * ahead, y: seat.y - Math.sin(f) * along + Math.cos(f) * ahead, up });
  const clear = (p) => litter.every((l) => Math.hypot(l.x - p.x, l.y - p.y) > 0.05);
  for (const ahead of deep) for (const along of across) { const p = place(along, ahead, up); if (clear(p)) return p; }
  for (let row = 0; ; row++) for (const along of across) { const p = place(along, 0.36 + row * 0.085, 0); if (clear(p) || row > 20) return p; }
}

const ROUND = 112, TALL = 1.6; // degrees that a head turns; and how high what stands in the way has to be
/**
 * The nearest bin that somebody can hope to hit with a `k` from a place where they face `yaw` degrees from north, or nothing. One
 * that is only a guess at where a bin might be does not count: these are thrown at because they are there.
 */
export function binNear(world, from, yaw, k = "can") {
  const blocked = ({ x, y }) => [0.25, 0.4, 0.55, 0.7, 0.85].some((k) => { const u = from.x + (x - from.x) * k, v = from.y + (y - from.y) * k; return heightAt(world, u, v, SOLID) - heightAt(world, u, v) > TALL; });
  return (world.bins ?? []).filter((b) => !b.guess).map((b) => ({ bin: b, far: Math.hypot(b.x - from.x, b.y - from.y), aside: turned((Math.atan2(b.x - from.x, b.y - from.y) * 180) / Math.PI - yaw) }))
    .filter((b) => b.far < EMPTIES[k].far && Math.abs(b.aside) < ROUND && !blocked(b.bin)).sort((a, b) => a.far - b.far)[0] ?? null;
}
/** The same for somebody on a bench. */
export const binFor = (world, seat, end, k) => binNear(world, sitterAt(seat, end), seat.f, k);
const turned = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

const STOOP = 1.5, AHEAD = 55; // metres that somebody on foot reaches for a thing, and degrees aside of where they look
/** Which of the `litter` somebody on foot could pick up, who looks `yaw` degrees from north: the one most nearly before them. */
export function emptyBy(litter, { x, y }, yaw) {
  let best = null, least = Infinity;
  for (const l of litter) {
    const far = Math.hypot(l.x - x, l.y - y), aside = Math.abs(turned((Math.atan2(l.x - x, l.y - y) * 180) / Math.PI - yaw)), cost = far + aside / 60;
    if (far < STOOP && (aside < AHEAD || far < 0.4) && cost < least) { best = l; least = cost; }
  }
  return best;
}

/** Where the throwing hand is, as [to the side, up, ahead] of the middle of the chest: held out, drawn right back, and letting go. */
export const HAND = { ready: [0.15, 0.92, 0.42], back: [0.24, 1.1, 0.06], loose: [0.12, 1.2, 0.48] };
/** One of those in the sitter's own frame, on `side` and with the chest turned `yaw` degrees clockwise. */
export function handAt([aside, up, ahead], side, yaw) {
  const a = (yaw * Math.PI) / 180, x = aside * side;
  return [ahead * Math.sin(a) + x * Math.cos(a), up, 0.3 - ahead * Math.cos(a) + x * Math.sin(a)];
}

export const SHELTER = 0.5; // how much of the wind there is between a bench and a bin
export const HOLD = { least: 0.12, full: 2.4 }; // seconds held before it is meant, and then to the hardest throw
const LOFT = (52 * Math.PI) / 180;
/** How hard a throw is, from 0 to 1, that has been held for so many seconds. */
export const powerOf = (held) => Math.min(1, Math.max(0, (held - HOLD.least) / HOLD.full));
/**
 * The speed something leaves the hand at, in grid metres a second. It goes where the eyes look, `yaw` from north, and not
 * alongside it: the hand is to one side of the eyes, so it is turned to cross their line `far` metres out.
 */
export function thrown({ power, hand, eye, yaw, far }) {
  const look = (yaw * Math.PI) / 180, a = Math.atan2(eye[0] + Math.sin(look) * far - hand[0], eye[1] + Math.cos(look) * far - hand[1]), fast = 1.2 + 10.8 * power;
  return [Math.sin(a) * Math.cos(LOFT) * fast, Math.cos(a) * Math.cos(LOFT) * fast, Math.sin(LOFT) * fast];
}
