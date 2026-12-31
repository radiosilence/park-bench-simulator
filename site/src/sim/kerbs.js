// The kerbs, and how high everything is beside them. The map gives the edge of the tarmac as rings with the road on their
// left; the scan is too coarse to have the step in it, so the road is laid smooth here and the footway a step above it.

export const STEP = 0.115, LIP = 0.012, STONE = 0.28; // metres: how high a kerb is, how high where it is dropped, and how broad
export const RAMP = 1.25, FLARE = 0.9, PITCH = 2; // metres that the footway takes to come down to a dropped kerb, that the kerb takes on either side of it, and between the points the road is laid through
const NEAR = 4, UNDER = 1.6, BLEND = 3.2; // metres from a kerb that are looked at closely, that the footway is carried on under the road for whoever reads the field, and over which it meets the scan
const smooth = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** Lays the roads of a world into its `field` and gives what is known of the kerbs, or null where there are none. */
export function layKerbs({ kerbs, field, w, h }) {
  if (!kerbs?.rings?.length) return null;
  const wide = Math.ceil(w / PITCH), tall = Math.ceil(h / PITCH), segs = [], drops = new Map();
  for (const ring of kerbs.rings) for (let i = 0, s = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, by - ay);
    if (l > 0) segs.push([ax, ay, (bx - ax) / l, (by - ay) / l, l, s]);
    s += l;
  }
  // Which stones are near each square, one square after another.
  const count = new Int32Array(wide * tall + 1), over = (each) => segs.forEach(([ax, ay, dx, dy, l], i) => {
    const bx = ax + dx * l, by = ay + dy * l, room = NEAR + PITCH * 0.71;
    for (let r = Math.max(0, Math.floor((Math.min(ay, by) - NEAR) / PITCH)); r <= Math.min(tall - 1, Math.floor((Math.max(ay, by) + NEAR) / PITCH)); r++) for (let c = Math.max(0, Math.floor((Math.min(ax, bx) - NEAR) / PITCH)); c <= Math.min(wide - 1, Math.floor((Math.max(ax, bx) + NEAR) / PITCH)); c++) {
      const x = (c + 0.5) * PITCH - ax, y = (r + 0.5) * PITCH - ay, t = Math.max(0, Math.min(l, x * dx + y * dy));
      if ((x - dx * t) ** 2 + (y - dy * t) ** 2 < room * room) each(r * wide + c, i);
    }
  });
  over((o) => { count[o + 1]++; });
  for (let o = 0; o < wide * tall; o++) count[o + 1] += count[o];
  const list = new Int32Array(count[wide * tall]), at = count.slice();
  over((o, i) => { list[at[o]++] = i; });
  // Each dropped kerb is known to all the squares of eight metres that it may reach into.
  for (const drop of kerbs.drops ?? []) for (let r = (drop.y >> 3) - 1; r <= (drop.y >> 3) + 1; r++) for (let c = (drop.x >> 3) - 1; c <= (drop.x >> 3) + 1; c++) drops.set(r * 4096 + c, [...(drops.get(r * 4096 + c) ?? []), drop]);

  const found = { d: 0, x: 0, y: 0, dx: 0, dy: 0, s: 0 };
  /** The kerb nearest to a place: `d` metres off, under nothing on the road, at `x`, `y`, going `dx`, `dy`, `s` metres round its ring. Null if it is further off than anybody has to know. The next call writes over it. */
  function near(x, y) {
    const c = Math.floor(x / PITCH), r = Math.floor(y / PITCH);
    if (c < 0 || r < 0 || c >= wide || r >= tall) return null;
    let best = Infinity, off = 0;
    for (let k = count[r * wide + c]; k < count[r * wide + c + 1]; k++) {
      const [ax, ay, dx, dy, l, s] = segs[list[k]], u = x - ax, v = y - ay, t = Math.max(0, Math.min(l, u * dx + v * dy)), d = Math.hypot(u - dx * t, v - dy * t), side = v * dx - u * dy;
      // Two stones meet at a corner, and there the one that is looked at more squarely says which side it is.
      if (d < best - 1e-7 || (d < best + 1e-7 && Math.abs(side) > off)) { best = d; off = Math.abs(side); found.d = side > 0 ? -d : d; found.x = ax + dx * t; found.y = ay + dy * t; found.dx = dx; found.dy = dy; found.s = s + t; }
    }
    return best < Infinity ? found : null;
  }

  // Which squares of the scan are road.
  const road = new Uint8Array(w * h);
  for (const [r, hits] of crossings(kerbs.rings, h)) { hits.sort((a, b) => a - b); for (let k = 0; k + 1 < hits.length; k += 2) for (let c = Math.max(0, Math.ceil(hits[k] - 0.5)); c < Math.min(w, hits[k + 1] - 0.5); c++) road[r * w + c] = 1; }
  // The road is laid through points `PITCH` apart, each the middle height of the tarmac round it.
  const across = wide + 1, laid = new Float32Array((wide + 1) * (tall + 1)).fill(NaN), REACH = 5;
  for (let r = 0; r <= tall; r++) for (let c = 0; c <= wide; c++) {
    let sum = 0, all = 0;
    const x = c * PITCH, y = r * PITCH, close = near(Math.min(x, w - 0.01), Math.min(y, h - 0.01));
    if (close ? close.d > REACH : !road[Math.min(h - 1, y) * w + Math.min(w - 1, x)]) continue;
    for (let v = Math.max(0, y - REACH); v < Math.min(h, y + REACH); v++) for (let u = Math.max(0, x - REACH); u < Math.min(w, x + REACH); u++) if (road[v * w + u]) { const m = Math.exp(-((u + 0.5 - x) ** 2 + (v + 0.5 - y) ** 2) / 4.5); sum += field[(v * w + u) * 4] * m; all += m; }
    if (all > 0) laid[r * across + c] = sum / all;
  }
  /** How high the tarmac is, or would be: flat between three of the points at a time, just as it is drawn. */
  function bed(x, y) {
    const u = Math.max(0, Math.min(wide - 1e-3, x / PITCH)), v = Math.max(0, Math.min(tall - 1e-3, y / PITCH)), c = Math.floor(u), r = Math.floor(v), fx = u - c, fy = v - r, o = r * across + c, a = laid[o], b = laid[o + across + 1], m = laid[fx > fy ? o + 1 : o + across];
    return fx > fy ? a + (m - a) * fx + (b - m) * fy : a + (m - a) * fy + (b - m) * fx;
  }
  /** From 0 to 1, how far down the kerb is at a place on it. */
  function dropped(x, y) {
    const about = drops.get((y >> 3) * 4096 + (x >> 3));
    if (!about) return 0;
    let most = 0;
    for (const one of about) {
      const u = x - one.x, v = y - one.y, along = Math.abs(u * one.dx + v * one.dy);
      if (Math.abs(v * one.dx - u * one.dy) < 1.6 && along < one.half + FLARE) most = Math.max(most, 1 - smooth((along - one.half) / FLARE));
    }
    return most;
  }

  // The scan beside a kerb is made to agree with it: a step up on the one side and the smooth road on the other.
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const n = near(c + 0.5, r + 0.5), o = (r * w + c) * 4;
    if (!n && !road[r * w + c]) continue;
    const level = bed(c + 0.5, r + 0.5), d = n ? n.d : -9;
    if (level !== level) continue;
    const to = d < -UNDER ? level : level + STEP + (field[o] - level - STEP) * smooth((d - 0.4) / BLEND), up = to - field[o];
    for (let k = 0; k < 4; k++) field[o + k] += up;
  }

  return {
    ...kerbs, segs, near, bed, dropped,
    /** How high the ground is, given how high it would be with the footway going on over the road; the same for whoever is not near a kerb. */
    height(x, y, paved) {
      const n = near(x, y);
      if (!n || n.d > NEAR) return paved;
      const level = bed(x, y);
      if (level !== level) return paved;
      if (n.d <= 0) return level;
      if (n.d > RAMP) return paved;
      const { d } = n, down = dropped(n.x, n.y), high = level + STEP - (STEP - LIP) * down;
      return high + (paved - high) * smooth((d - STONE) / (RAMP - STONE));
    },
    /** Metres from a place to the nearest kerb, under nothing on the road, and as good as infinite where there is none about. */
    close(x, y) { return near(x, y)?.d ?? (this.on(x, y) ? -Infinity : Infinity); },
    /** Whether a place is on the tarmac between the kerbs. */
    on(x, y) { const n = near(x, y); return n ? n.d < 0 : !!road[Math.max(0, Math.min(h - 1, Math.floor(y))) * w + Math.max(0, Math.min(w - 1, Math.floor(x)))]; },
  };
}

/** Where rows of squares cross some rings, by the row. */
function crossings(rings, h) {
  const rows = new Map();
  for (const ring of rings) ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], [lo, hi] = ay < by ? [ay, by] : [by, ay];
    for (let r = Math.max(0, Math.ceil(lo - 0.5)); r < Math.min(h, hi - 0.5); r++) { if (!rows.has(r)) rows.set(r, []); rows.get(r).push(ax + ((r + 0.5 - ay) / (by - ay)) * (bx - ax)); }
  });
  return rows;
}

/** The same number between 0 and 1 for the same numbers. */
const chance = (...n) => { const s = Math.sin(n.reduce((a, v, i) => a + v * (12.9898 + i * 65.233), 0.5)) * 43758.5453; return s - Math.floor(s); };
const APART = { main: 27, side: 41 }, IN = 0.24; // metres from one drain to the next, and from the kerb to the middle of one

/** The grates that the gutters drain through, against the kerb and going along it, on the roads and not round the islands. */
export function gullies({ kerbs, lines, w: right, h: top }) {
  if (!kerbs) return [];
  const mains = lines.filter((l) => l.main && l.k === "road").flatMap(({ p, w }) => p.slice(1).map((q, i) => [p[i], q, w / 2 + 1])), out = [];
  const main = (x, y) => mains.some(([[ax, ay], [bx, by], room]) => { if (Math.min(ax, bx) - room > x || Math.max(ax, bx) + room < x || Math.min(ay, by) - room > y || Math.max(ay, by) + room < y) return false; const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < room; });
  let left = 0;
  for (const [ax, ay, dx, dy, l, s] of kerbs.segs) {
    if (s === 0) left = 9;
    for (; left < l; ) {
      const x = ax + dx * left, y = ay + dy * left;
      if (x < 3 || y < 3 || x > right - 3 || y > top - 3) { left += 5; continue; }
      if (kerbs.dropped(x, y) > 0) { left += 2.5; continue; }
      out.push({ x: x - dy * IN, y: y + dx * IN, dx, dy });
      left += main(x, y) ? APART.main : APART.side;
    }
    left -= l;
  }
  return out;
}

/** What has been done to the tarmac over the years: places dug up and filled in, seams, cracks and iron lids, as rectangles that go along the road. */
export function wear({ kerbs, lines, w: right, h: top }) {
  if (!kerbs) return [];
  const out = [], room = (x, y) => { if (x < 3 || y < 3 || x > right - 3 || y > top - 3) return -1; const n = kerbs.near(x, y); return n ? -n.d : kerbs.on(x, y) ? 9 : -1; };
  lines.forEach(({ k, p, w }, which) => {
    if (k !== "road") return;
    for (let i = 1, s = 0, next = 3, n = 0; i < p.length; i++) {
      const [ax, ay] = p[i - 1], l = Math.hypot(p[i][0] - ax, p[i][1] - ay), dx = (p[i][0] - ax) / l, dy = (p[i][1] - ay) / l;
      // The road was laid in widths, so there is a seam between them. One in three has opened.
      if (l > 6 && chance(which, i, 5) > 0.35) { const off = (chance(which, 9) - 0.5) * w * 0.3, long = Math.min(l, 40), at = l / 2, end = (t) => room(ax + dx * (at + t) + dy * off, ay + dy * (at + t) - dx * off) > 0; if (end(-long / 2) && end(long / 2)) out.push({ k: "seam", x: ax + dx * at + dy * off, y: ay + dy * at - dx * off, dx, dy, wide: 0.3, long: long - 1, seed: chance(which, i) }); }
      for (; next < s + l; next += 5 + chance(which, n, 1) * 9) {
        const t = next - s, pick = chance(which, n, 2), seed = chance(which, n++, 3), off = (chance(which, n, 4) - 0.5) * (w - 2.2);
        const [kind, wide, long] = pick < 0.4 ? ["patch", 0.6 + seed * 1.7, 1.2 + chance(n, which) * 4.5] : pick < 0.62 ? ["crack", 1.3 + seed, 2.5 + seed * 3] : pick < 0.8 ? ["lid", 0.62, 0.62] : pick < 0.92 ? ["hatch", 0.62, 0.78] : ["patch", w * 0.9, 0.55 + seed * 0.4];
        const x = ax + dx * t + dy * (wide > w * 0.8 ? 0 : off), y = ay + dy * t - dx * (wide > w * 0.8 ? 0 : off), fits = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => room(x + dy * a * (wide / 2) + dx * b * (long / 2), y - dx * a * (wide / 2) + dy * b * (long / 2)) > 0.25);
        if (fits && out.every((o) => Math.abs(o.x - x) > 9 || o.k === "seam" || Math.hypot(o.x - x, o.y - y) > (o.long + long) / 2 + 0.3)) out.push({ k: kind, x, y, dx, dy, wide, long, seed });
      }
      s += l;
    }
  });
  return out;
}
