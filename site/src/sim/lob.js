/**
 * What can be thrown at a bin once it is finished with. `r` is how far its middle stays from whatever it touches, `drag` how
 * hard the air holds it back per metre, `bounce` what is left of its speed after a knock, and `rolls` how far it goes on along
 * the ground, by how little of its speed it loses in a second.
 */
export const EMPTIES = {
  can: { r: 0.033, drag: 0.11, bounce: 0.42, rolls: 2.2 },
  butt: { r: 0.005, drag: 0.16, bounce: 0.2, rolls: 6 },
  peel: { r: 0.02, drag: 0.09, bounce: 0.06, rolls: 14 },
  paper: { r: 0.045, drag: 0.2, bounce: 0.3, rolls: 5 },
};
/** The bins: `size` is the inside of one from the middle to the wall, and `h` how high its rim is. */
export const BIN = { slats: { size: 0.235, h: 0.86 }, liner: { size: 0.24, h: 0.92 } };
export const WALL = 0.03;
const G = 9.81, STEP = 1 / 240, SOFT = { grass: [0.45, 1.8], path: [0.9, 1], paving: [1, 0.8], road: [1, 0.8], water: [0, 9] }; // how much of a bounce is left on it, and how much sooner it stops things

/** How far a place is from the inside wall of a bin, less than nothing within it, and the way out from there. */
function wall(bin, x, y) {
  const dx = x - bin.x, dy = y - bin.y, l = Math.hypot(dx, dy) || 1e-6;
  return { d: l - BIN[bin.k].size, out: [dx / l, dy / l] };
}

/**
 * One thing in the air, in grid metres with the height last, from the hand that let go of it to where it stops. `floor` gives the
 * ground's height at a place, `kind` what it is made of, `solid` how high anything stands there, and `wind` the air's own
 * speed. Call `move` with seconds; what happened on the way is in `events`: { type: "rim" | "side" | "ground" | "in" | "splash" | "rest", hard }.
 */
export function createLob({ k, at, v, bins = [], floor = () => 0, kind = () => "grass", solid = floor, wind = [0, 0], tops = [] }) {
  const { r, drag, bounce, rolls } = EMPTIES[k], near = bins.map((b) => ({ ...b, z: floor(b.x, b.y) }));
  const lob = { k, at: [...at], v: [...v], from: [...at], spin: 0, turn: 0, t: 0, still: false, in: null, rims: 0, touched: false, events: [] };
  const happen = (type, hard = 0) => lob.events.push({ type, hard });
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
    const { at, v } = lob, blown = [v[0] - wind[0], v[1] - wind[1], v[2]], fast = Math.hypot(...blown);
    v[2] -= G * STEP;
    for (let i = 0; i < 3; i++) v[i] -= blown[i] * fast * drag * STEP;
    const before = [...at];
    for (let i = 0; i < 3; i++) at[i] += v[i] * STEP;
    lob.t += STEP;
    lob.turn += lob.spin * STEP;
    for (const b of near) if (binned(b)) return;
    // Whatever it falls on: a table or the slats, if it came from above them, or the ground.
    let low = floor(at[0], at[1]), on = null;
    for (const top of tops) if (top.over(at[0], at[1]) && before[2] - r > top.z - 0.03) { low = top.z; on = top; }
    if (!on && solid(at[0], at[1]) - low > 0.6 && at[2] < solid(at[0], at[1])) { const hard = Math.hypot(v[0], v[1]); at[0] = before[0]; at[1] = before[1]; v[0] *= -0.25; v[1] *= -0.25; if (hard > 0.5) happen("side", hard); }
    if (at[2] - r > low) return;
    at[2] = low + r;
    const ground = on ? "paving" : kind(at[0], at[1]);
    if (ground === "water") { lob.still = lob.gone = true; return happen("splash", Math.hypot(...v)); }
    const [give, slow] = SOFT[ground] ?? SOFT.grass, hard = -v[2], along = Math.hypot(v[0], v[1]);
    lob.touched = true;
    if (hard > 0.5) { happen("ground", hard); v[2] = hard * bounce * give; v[0] *= 0.72; v[1] *= 0.72; lob.spin = along / Math.max(0.03, r) * 0.5; return; }
    v[2] = 0;
    const left = Math.max(0, along - rolls * slow * STEP);
    if (along) { v[0] *= left / along; v[1] *= left / along; }
    lob.spin = left / Math.max(0.02, r);
    if (left < 0.04) { lob.still = true; happen("rest"); }
  }
  let owed = 0;
  return Object.assign(lob, {
    move(dt) { for (owed += Math.min(dt, 0.1); owed >= STEP && !lob.still; owed -= STEP) { step(); if (lob.t > 9 && !lob.still) { lob.still = true; happen("rest"); } } },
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
export const REACH = 9; // metres somebody will get up and go for something they dropped

const FLICK = 0.55, PULL = 0.05, LOFT = 52, SIDEWAYS = 34; // heights of the picture a second, and of it, before a hand means it; degrees up; and the most a throw goes to one side of where the hand points
/**
 * What a hand meant by letting go. `pulled` is how far it is from where it took hold and `speed` how fast it was going, both in
 * heights of the picture with up and right positive. Pushed upwards it is a flick, and drawn back it is let fly the other
 * way; for anything less the thing goes back where it was. `yaw` is where the eyes look and the answer is in grid metres a second.
 */
export function meant({ pulled, speed, yaw }) {
  let power, aside;
  if (speed[1] > FLICK && speed[1] > Math.abs(speed[0]) * 0.7) { power = Math.min(1, (speed[1] - FLICK * 0.4) / 3.6); aside = speed[0] / speed[1]; }
  else if (-pulled[1] > PULL) { power = Math.min(1, -pulled[1] / 0.42); aside = pulled[0] / pulled[1]; }
  else return null;
  return thrown({ power, yaw: yaw + Math.max(-SIDEWAYS, Math.min(SIDEWAYS, (Math.atan(aside) * 180) / Math.PI * 0.6)) });
}
/** The speed something leaves the hand at, for how hard it is thrown, from 0 to 1. */
export function thrown({ power, yaw }) {
  const fast = 1.6 + 7 * power, up = (LOFT * Math.PI) / 180, a = (yaw * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(up) * fast, Math.cos(a) * Math.cos(up) * fast, Math.sin(up) * fast];
}
