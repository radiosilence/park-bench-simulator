// Where the kerbs are, and what is painted between them. The map has only the middles of the roads and how wide they are, so
// the kerbs are worked out from those: every corner is rounded the way kerbstones go round one. Crossings, stop lines and
// stops are where the open map and first-hand photographs have them.
const round = (v) => Math.round(v * 100) / 100;
const CELL = 0.5, CORNER = 4.5, TIGHT = 0.8, PAD = 12; // metres: how finely it is worked out, the radius of a corner, that of the tip of an island, and how far past the edge of the map
const MOST = 48; // square metres of tarmac that a rounded corner may add
const KERBED = 5; // metres: a way narrower than this goes over the footway, and has no kerbs of its own

const nearest = ([x, y], p) => { let best = [Infinity, 0, 0, 0, 0]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y); if (d < best[0]) best = [d, ax + dx * t, ay + dy * t, dx / l, dy / l]; } return best; };

/** Distances on a grid, each to the nearest of what has been put on it. */
function sheet(w, h) {
  const across = Math.ceil((w + PAD * 2) / CELL) + 1, up = Math.ceil((h + PAD * 2) / CELL) + 1, at = (i) => i * CELL - PAD;
  const fresh = (v) => new Float32Array(across * up).fill(v);
  /** Puts a line `half` wide on it, and everything within `room` of that knows how far off it is. */
  function put(to, [ax, ay], [bx, by], half, room) {
    const r = half + room, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, cell = (v, n) => Math.max(0, Math.min(n - 1, v));
    for (let j = cell(Math.floor((Math.min(ay, by) - r + PAD) / CELL), up); j <= cell(Math.ceil((Math.max(ay, by) + r + PAD) / CELL), up); j++) for (let i = cell(Math.floor((Math.min(ax, bx) - r + PAD) / CELL), across); i <= cell(Math.ceil((Math.max(ax, bx) + r + PAD) / CELL), across); i++) {
      const x = at(i), y = at(j), t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), d = Math.hypot(ax + dx * t - x, ay + dy * t - y) - half, o = j * across + i;
      if (d < to[o]) to[o] = d;
    }
  }
  /** The lines along which a field is `level`, with what is under it on their left. */
  function contours(field, level) {
    const next = new Map(); // by the edge of the grid that a line starts on: the edge it ends on, and where that is
    for (let j = 0; j + 1 < up; j++) for (let i = 0; i + 1 < across; i++) {
      const v = [field[j * across + i], field[j * across + i + 1], field[(j + 1) * across + i + 1], field[(j + 1) * across + i]].map((d) => d - level), under = v.map((d) => d < 0);
      if (under.every((u) => u === under[0])) continue;
      const corner = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], edges = [(j * across + i) * 2, (j * across + i + 1) * 2 + 1, ((j + 1) * across + i) * 2, (j * across + i) * 2 + 1];
      const cross = (p, q) => { const t = v[p] / (v[p] - v[q]); return [edges[p], at(corner[p][0] + (corner[q][0] - corner[p][0]) * t), at(corner[p][1] + (corner[q][1] - corner[p][1]) * t)]; };
      // Going round a cell against the clock, a line starts where the ground goes from under to over.
      const outs = [], ins = [];
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (under[k] && !under[m]) outs.push(cross(k, m)); else if (!under[k] && under[m]) ins.push(cross(k, m)); }
      const join = ([a], b) => next.set(a, b);
      if (outs.length === 1) join(outs[0], ins[0]);
      else { const mid = v.reduce((s, d) => s + d, 0) < 0, first = under[0]; outs.forEach((o, n) => join(o, ins[(mid === first ? n : n + 1) % 2])); }
    }
    const rings = [];
    while (next.size) {
      const [start] = next.keys(), ring = [];
      for (let k = start; next.has(k); ) { const [to, x, y] = next.get(k); next.delete(k); ring.push([x, y]); k = to; }
      rings.push(ring);
    }
    return rings;
  }
  return { across, up, at, fresh, put, contours };
}

/** As few points as keep a line within `close` metres of what it was. */
function thin(p, close) {
  const keep = new Uint8Array(p.length), jobs = [[0, p.length - 1]];
  keep[0] = keep[p.length - 1] = 1;
  while (jobs.length) {
    const [a, b] = jobs.pop();
    let far = close, at = -1;
    for (let i = a + 1; i < b; i++) { const d = nearest(p[i], [p[a], p[b]])[0]; if (d > far) [far, at] = [d, i]; }
    if (at > 0) { keep[at] = 1; jobs.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const thinRing = (p, close) => { const half = p.length >> 1; return [...thin(p.slice(0, half + 1), close).slice(0, -1), ...thin([...p.slice(half), p[0]], close).slice(0, -1)]; };

/** Pieces of the grid that hang together, of the cells that `in_` says. */
function pieces({ across, up }, in_) {
  const of = new Int32Array(across * up).fill(-1), sizes = [], stack = [];
  for (let o = 0; o < of.length; o++) {
    if (of[o] >= 0 || !in_(o)) continue;
    const n = sizes.push(0) - 1;
    of[o] = n; stack.push(o);
    while (stack.length) { const q = stack.pop(), c = q % across; sizes[n]++; for (const r of [c && q - 1, c < across - 1 && q + 1, q - across, q + across]) if (r > 0 && r < of.length && of[r] < 0 && in_(r)) { of[r] = n; stack.push(r); } }
  }
  return { of, sizes };
}

/** Takes the small steps out of a field of distances, which leaves whatever is straight where it was. */
function smooth({ across, up }, field) {
  const heavy = [0.06, 0.24, 0.4, 0.24, 0.06], was = new Float32Array(field.length);
  for (const step of [1, across, 1, across]) {
    was.set(field);
    for (let j = 2; j < up - 2; j++) for (let i = 2; i < across - 2; i++) { const o = j * across + i; if (Math.abs(was[o]) < 4) field[o] = heavy.reduce((s, m, k) => s + m * Math.max(-5, Math.min(5, was[o + (k - 2) * step])), 0); }
  }
}

const OUTSIDE = 1e3;
/** How far every place is from the edge of the tarmac, which is under nothing, with its corners rounded. */
function tarmac(grid, roads, islands, fixed) {
  const rough = grid.fresh(OUTSIDE), n = rough.length;
  for (const { p, w } of roads) for (let i = 1; i < p.length; i++) grid.put(rough, p[i - 1], p[i], w / 2, CORNER + 3);
  const rim = (field, v) => { for (let j = 0; j < grid.up; j++) for (const i of [0, grid.across - 1]) field[j * grid.across + i] = Math.max(field[j * grid.across + i], v); for (let i = 0; i < grid.across; i++) for (const j of [0, grid.up - 1]) field[j * grid.across + i] = Math.max(field[j * grid.across + i], v); };
  rim(rough, CORNER * 3); // every line goes round to where it began
  const rounded = (r) => { const off = grid.fresh(OUTSIDE), out = new Float32Array(n); for (const ring of grid.contours(rough, r)) ring.forEach((a, i) => grid.put(off, a, ring[(i + 1) % ring.length], 0, r + 3)); for (let o = 0; o < n; o++) out[o] = rough[o] >= r ? off[o] + r : r - Math.min(off[o], r + 3); return out; };
  const wide = rounded(CORNER), tight = rounded(TIGHT);
  // A corner may be cut off, but neither an island nor the whole of a wedge between two roads.
  const land = pieces(grid, (o) => rough[o] >= 0), left = new Set(), cut = pieces(grid, (o) => wide[o] < 0 && tight[o] >= 0), gone = new Set();
  for (let o = 0; o < n; o++) if (wide[o] >= 0 && land.of[o] >= 0) left.add(land.of[o]);
  for (let o = 0; o < n; o++) if (cut.of[o] >= 0 && !left.has(land.of[o])) gone.add(cut.of[o]);
  const taken = (o) => cut.of[o] >= 0 && !gone.has(cut.of[o]) && cut.sizes[cut.of[o]] * CELL * CELL < MOST, edge = new Float32Array(n);
  for (let o = 0; o < n; o++) edge[o] = taken(o) || [o - 1, o + 1, o - grid.across, o + grid.across].some((q) => q >= 0 && q < n && taken(q)) ? wide[o] : tight[o];
  smooth(grid, edge);
  // Holes too small to be anything are tarmac, and the small islands of the crossings are put back in.
  const holes = pieces(grid, (o) => edge[o] >= 0);
  for (let o = 0; o < n; o++) if (holes.of[o] >= 0 && holes.sizes[holes.of[o]] * CELL * CELL < 5) edge[o] = -0.2;
  // What stands still is on the footway, so the kerb goes round it.
  const inside = ([x, y]) => { const i = Math.round((x + PAD) / CELL), j = Math.round((y + PAD) / CELL); return i >= 0 && j >= 0 && i < grid.across && j < grid.up && edge[j * grid.across + i] < 0.3; }, lands = grid.fresh(OUTSIDE);
  for (const p of fixed) for (let i = 1; i < p.length; i++) { const n = Math.ceil(length([p[i - 1], p[i]]) / CELL), at = (k) => [0, 1].map((c) => p[i - 1][c] + ((p[i][c] - p[i - 1][c]) * k) / n); for (let k = 0; k < n; k++) if (inside(at(k)) || inside(at(k + 1))) grid.put(lands, at(k), at(k + 1), 0.95, 4); }
  for (let o = 0; o < n; o++) edge[o] = Math.max(edge[o], -lands[o]);
  smooth(grid, edge);
  const isles = grid.fresh(OUTSIDE);
  for (const { p, w } of islands) for (let i = 1; i < p.length; i++) grid.put(isles, p[i - 1], p[i], w / 2, 4);
  for (let o = 0; o < n; o++) edge[o] = Math.max(edge[o], -isles[o]);
  rim(edge, CELL);
  return edge;
}

const length = (p) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
/** The ways with kerbs to them. A few metres that the map has as one lane of a road with two are as wide as the rest of it. */
export const roadsOf = (scene) => scene.lines.filter((l) => l.k === "road" || (l.k === "service" && l.w >= KERBED) || l.kerbed).map((l) => (l.k === "road" && !l.main && l.w < 5 && length(l.p) < 10 ? { ...l, w: 5.6 } : l));

/** Islands that the map has only as a gap between two crossings: two by the green, one to each side of the way across, and one to the south. */
const ISLANDS = [{ p: [[947.3, 1007.75], [947.45, 1009.85]], w: 1.1 }, { p: [[947, 1000.35], [947.15, 1002.25]], w: 1.1 }, { p: [[733.8, 287.2], [735.4, 290.3]], w: 1.1 }];
/** Where people cross at lights, from one kerb to the other. */
const CROSSINGS = [
  [942.5, 1005, 946.6, 1005], [947.6, 1005, 952, 1005], [959.2, 1162.2, 965, 1161.1], [969.2, 1166.5, 975.1, 1165.4], [982.5, 1301.3, 988.5, 1300.3], [992.3, 1305.3, 997.8, 1304.3], [1023.4, 1454.6, 1033.3, 1448.1], [854.6, 576.6, 860.3, 573.8], [866.7, 579.4, 872.2, 576.6],
  [780.4, 429.1, 787.8, 426.8], [788.6, 420.9, 793, 419.7], [798.3, 420.8, 802.9, 423.8], [795.6, 417.2, 795.3, 409.3], [727.3, 294.7, 733.6, 289.5], [735.4, 288.1, 739.5, 285], [746.6, 291.9, 753.8, 290.7], [757.5, 293.9, 762, 293.3], [735.7, 264.2, 730.6, 255.9],
  [731.1, 202.4, 737.7, 200.9], [741.1, 203.4, 744.8, 202.6], [746.9, 202.1, 753.8, 211.2], [746.9, 202.1, 751.4, 193.1],
];
const ZEBRA = [928, 730, 936.8, 728.7];
/** The lines to stop at: the middle of a lane and the way it goes, clockwise from north. */
const STOPS = [
  [945.1, 1001.7, 3], [949.3, 1008.5, 183], [962, 1159.2, 8], [971.9, 1168.6, 188], [985.2, 1297.4, 7], [995.5, 1309, 188], [1022.8, 1449.1, 32], [1033.5, 1453.1, 213], [856.2, 571.8, 25], [870, 581.3, 203], [777.4, 402.9, 15], [784, 424, 24], [791.9, 423.5, 195], [798.3, 428.9, 163],
  [761.8, 329, 193], [758.1, 297.5, 179], [749.9, 287.6, 7], [725.3, 288.6, 56], [739.6, 290.5, 212], [728.3, 271.1, 227], [733.8, 198.4, 11], [752.6, 197.6, 256], [736.7, 257.5, 303], [753.2, 204.9, 300],
];
/** Where the flag of a bus stop is on the kerb, and the way the buses go. */
const FLAGS = [
  [726.9, 172.9, 10], [837, 536.8, 25], [931.5, 766.8, 6], [942.4, 1044, 3], [968.3, 1217.8, 10], [996.8, 1380.8, 10], [1001, 1326.6, 189], [976.9, 1185.7, 188], [950.5, 977.6, 183], [905.3, 645.3, 208], [752.6, 262.8, 191], [732, 116.4, 178], [732.5, 146.2, 184], [763, 360.7, 15], [774.4, 366.2, 195], [677.3, 261.1, 267], [699.5, 262.1, 267],
];
const BOX = { ahead: 1, behind: 27, wide: 2.7 }, ZIGZAG = 9; // metres of a stop's box, and of the zigzags on either side of a zebra

const going = (f) => [Math.sin((f * Math.PI) / 180), Math.cos((f * Math.PI) / 180)];
/** The part of a line from `from` to `to` metres along it. */
function stretch(p, from, to) {
  const out = [];
  for (let i = 1, s = 0; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), lo = Math.max(0, from - s), hi = Math.min(l, to - s), at = (t) => [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l];
    if (hi > lo) { if (!out.length) out.push(at(lo)); out.push(at(hi)); }
    s += l;
  }
  return out;
}

/** The kerbs of a place, where they are dropped, and what is painted between them, from its roads, its paint and the lines that people walk along. */
export function kerbs(scene, walks) {
  // What cuts through between two main roads, for the buses, has kerbs like them, narrow as it is.
  const trunks = scene.lines.filter((l) => l.main && l.k === "road"), joins = ([x, y]) => trunks.some((l) => nearest([x, y], l.p)[0] < l.w / 2);
  for (const l of scene.lines) if (l.k === "service" && l.one && joins(l.p[0]) && joins(l.p.at(-1))) l.kerbed = 1;
  // The tarmac is as wide as what drives on it, which cuts a corner here and there.
  const lanes = [...(scene.routes ?? []).map((p) => ({ p, w: 2.6 })), ...(scene.buses?.lines ?? []).map((p) => ({ p, w: 3.4 }))];
  const grid = sheet(scene.w, scene.h), roads = roadsOf(scene), edge = tarmac(grid, [...roads, ...lanes], ISLANDS, [...[...(scene.rails ?? []), ...(scene.walls ?? []), ...(scene.beds ?? [])].map((o) => o.p), ...scene.seats.map(({ x, y }) => [[x - 1, y], [x + 1, y]])]), mains = roads.filter((l) => l.main), rings = grid.contours(edge, 0).map((r) => thinRing(r, 0.015)).filter((r) => r.length > 2);
  const off = (x, y) => { const u = Math.max(0, Math.min(grid.across - 1.01, (x + PAD) / CELL)), v = Math.max(0, Math.min(grid.up - 1.01, (y + PAD) / CELL)), i = Math.floor(u), j = Math.floor(v), o = j * grid.across + i, a = edge[o] + (edge[o + 1] - edge[o]) * (u - i), b = edge[o + grid.across] + (edge[o + grid.across + 1] - edge[o + grid.across]) * (u - i); return a + (b - a) * (v - j); };
  /** How far a place is from the edge of the main roads, and from everything of another list. */
  const boxes = mains.map((l) => ({ ...l, x0: Math.min(...l.p.map((q) => q[0])) - 20, x1: Math.max(...l.p.map((q) => q[0])) + 20, y0: Math.min(...l.p.map((q) => q[1])) - 20, y1: Math.max(...l.p.map((q) => q[1])) + 20 }));
  const main = (x, y) => boxes.reduce((s, l) => (x > l.x0 && x < l.x1 && y > l.y0 && y < l.y1 ? Math.min(s, nearest([x, y], l.p)[0] - l.w / 2) : s), 20);
  /** The point of a kerb nearest to a place, with the kerb's own direction there, the road on its left. */
  const onKerb = (x, y) => { let best = null; for (const r of rings) for (let i = 0; i < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length]; if (Math.min(ax, bx) > x + 6 || Math.max(ax, bx) < x - 6 || Math.min(ay, by) > y + 6 || Math.max(ay, by) < y - 6) continue; const [d, u, v, dx, dy] = nearest([x, y], [r[i], r[(i + 1) % r.length]]); if (!best || d < best.d) best = { d, x: u, y: v, dx, dy }; } return best; };
  const paint = [], put = (p, w, more = {}) => { if (p.length > 1) paint.push({ p: p.map((q) => q.map(round)), w, ...more }); }, drops = [], drop = (at, half, kind) => { if (at && at.d < 4 && drops.every((o) => Math.hypot(o.x - at.x, o.y - at.y) > half * 0.8)) drops.push({ x: round(at.x), y: round(at.y), dx: Math.round(at.dx * 1e3) / 1e3, dy: Math.round(at.dy * 1e3) / 1e3, half, ...(kind && { kind }) }); };
  const crossed = [...CROSSINGS, ZEBRA].map(([ax, ay, bx, by]) => [[ax, ay], [bx, by]]), across = (x, y, room) => crossed.some((p) => nearest([x, y], p)[0] < room);
  const shift = ([[ax, ay], [bx, by]], d) => { const l = Math.hypot(bx - ax, by - ay), u = (-(by - ay) / l) * d, v = ((bx - ax) / l) * d; return [[ax + u, ay + v], [bx + u, by + v]]; };

  const cut = (p, ok, least = 3) => { const l = length(p), out = []; let from = -1; for (let s = 0; s <= l; s += 0.5) { const [q] = stretch(p, s, s + 0.1), fine = q && ok(...q); if (fine && from < 0) from = s; if ((!fine || s + 0.5 > l) && from >= 0) { if (s - from > least) out.push(stretch(p, from, s)); from = -1; } } return out; };

  // Two red lines along every kerb of the main roads and round the corners, but not beside a crossing.
  const zigzagged = (x, y) => nearest([x, y], [[ZEBRA[0], ZEBRA[1]], [ZEBRA[2], ZEBRA[3]]])[0] < ZIGZAG + 3 || (y > 990.5 && y < 1018 && x > 935 && x < 960);
  for (const at of [0.27, 0.49]) for (const ring of grid.contours(edge, -at)) {
    if (length(ring) < 30) continue; // round an island there is none
    const closed = [...ring, ring[0]], keep = closed.map(([x, y]) => main(x, y) < 4.6 && !across(x, y, 2) && !zigzagged(x, y)), start = keep.indexOf(false), n = ring.length;
    let run = [];
    const done = () => { if (length(run) > 1.5) put(thin(run, 0.015), 0.085, { on: "red" }); run = []; };
    for (let i = 0; i <= n; i++) { const k = (Math.max(0, start) + i) % n; if (keep[k]) run.push(ring[k]); else done(); }
    done();
  }

  // Where a side road comes out, two broken lines across the half of it that comes out, and dashes up the middle of its last few metres.
  const lines = roads.filter((l) => !l.main);
  for (const l of lines) for (const last of [true, false]) {
    const p = last ? [...l.p].reverse() : l.p, joins = main(...p[0]) < 0.5, enters = l.one && !last;
    if (!joins || length(p) < 8) continue;
    let s = 0; while (s < 16 && main(...(stretch(p, s, s + 0.1)[0] ?? p.at(-1))) < 0.3) s += 0.1;
    const mouth = stretch(p, s, s + 1); // from the edge of the main road, going away from it
    if (s >= 16 || mouth.length < 2) continue;
    const [[x, y]] = mouth, [u, v] = [mouth.at(-1)[0] - x, mouth.at(-1)[1] - y], lit = STOPS.some(([a, b]) => Math.hypot(a - x, b - y) < 9);
    if (!l.one && l.w >= KERBED) for (const q of cut(stretch(p, s + 1.2, s + 19), (x, y) => off(x, y) < -0.6)) put(q, 0.1, { dash: [2, 1] });
    if (enters || lit) continue;
    // Whoever comes out keeps to the left, which is to the right of the way back in.
    const bar = (deep) => { const out = []; for (let d = l.one ? -9 : 0.15; d < 9; d += 0.25) { const at = (t) => [x + v * d + u * t, y - u * d + v * t]; let t = -4; while (t < 9 && main(...at(t)) < deep) t += 0.05; const q = at(t); if (t < 9 && off(...q) < -0.3) out.push(q); else if (out.length) break; } return out; };
    for (const deep of [0.25, 0.65]) put(thin(bar(deep), 0.03), 0.2, { dash: [0.6, 0.3] });
  }
  // Dashes up the middle of what has two ways to it, and between the lanes of what has one.
  const joined = (list) => { const left = list.map((l) => ({ ...l, p: [...l.p] })); for (let again = true; again; ) { again = false; for (let i = 0; i < left.length && !again; i++) for (let j = 0; j < left.length && !again; j++) if (i !== j && left[i].one === left[j].one) { const a = left[i].p.at(-1), b = left[j].p[0]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) { left[i].p.push(...left[j].p.slice(1)); left.splice(j, 1); again = true; } } } return left; };
  const forks = (x, y, l) => lines.concat(mains).some((o) => o.main === l.main && (o.one ?? 0) !== (l.one ?? 0) && nearest([x, y], o.p)[0] < o.w / 2 + 0.6);
  for (const l of joined(mains.filter((o) => !o.painted && o.w > 5))) for (const p of cut(l.p, (x, y) => !across(x, y, 3.2) && !forks(x, y, l) && off(x, y) < -1.5)) if (!l.one || length(p) > 12) put(p, 0.1, { dash: l.one ? [2, 4] : [4, 2] });
  for (const l of lines) if (!l.one && l.w > 7) for (const p of cut(l.p, (x, y) => main(x, y) > 19)) put(p, 0.1, { dash: [2, 4] });

  // The lanes of the wide part to the north: buses keep to the kerb on both sides, and there is a strip up the middle with bars across it.
  const wide = mains.filter((l) => l.w >= 12 && l.p.every(([, y]) => y > 1100 && y < 1292)).map((l) => [...l.p].sort((a, b) => a[1] - b[1])), spine = joined(wide.sort((a, b) => a[0][1] - b[0][1]).map((p) => ({ p })));
  const beside = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + ((b[1] - a[1]) / l) * d, q[1] - ((b[0] - a[0]) / l) * d]; });
  const kerbwards = (p, side, d) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = ((b[1] - a[1]) / l) * side, v = (-(b[0] - a[0]) / l) * side; let t = 0; while (t < 14 && off(x + u * t, y + v * t) < -1) t += 0.05; return [x + u * (t + 1 - d), y + v * (t + 1 - d)]; });
  for (const { p } of spine) {
    const s0 = p[0][1] < 1150 ? 4 : 9, middle = stretch(p, s0, length(p) - (p[0][1] < 1150 ? 8 : 5)), fine = Array.from({ length: Math.floor(length(middle) / 4) + 1 }, (_, i) => stretch(middle, i * 4, i * 4 + 0.1)[0]).filter(Boolean);
    for (const d of [-0.85, 0.85]) put(beside(middle, d), 0.1);
    for (let s = 1; s + 2 < length(middle); s += 6) { const [a, b] = [stretch(middle, s, s + 2), stretch(middle, s + 1.7, s + 2)]; put([beside(a, -0.85)[0], beside(b, 0.85).at(-1)], 0.15); }
    const lanes = (side, y0, y1) => { const q = kerbwards(fine.filter(([, y]) => y > y0 && y < y1), side, 3.4); put(thin(q, 0.03), 0.25); };
    if (p[0][1] < 1150) { lanes(1, 1104, 1136); } else { lanes(1, 1190, 1290); lanes(-1, 1196, 1290); }
  }
  for (const [x, y, f] of FLAGS) {
    const [u, v] = going(f), side = (s, d) => { const at = onKerb(x + u * s, y + v * s); return at && [at.x - at.dy * d, at.y + at.dx * d]; }, dash = [0.9, 0.5];
    // It ends at a side road, if there is one before it is as long as it should be.
    let from = 0; while (from > -BOX.behind && main(...(side(from - 0.5, 0) ?? [0, 0])) < 0.35 && !zigzagged(...side(from - 0.5, 0))) from -= 0.5;
    const outer = Array.from({ length: 15 }, (_, i) => side(from + (i * (BOX.ahead - from)) / 14, BOX.wide));
    if (from > -6) throw new Error(`No kerb for the stop at ${x}, ${y}`);
    put(outer, 0.1, { on: "yellow", dash });
    for (const s of [from, BOX.ahead]) put([side(s, 0.65), side(s, BOX.wide)], 0.1, { on: "yellow" });
    for (const s of from < -22 ? [-6, -19] : [from / 2]) { const [px, py] = side(s, 1.25); paint.push({ says: "BUS STOP", x: round(px), y: round(py), f: (f + 270) % 360, wide: 5.2, long: 0.75, on: "yellow" }); }
  }

  // Studs on both sides of the way across at the lights, and a zebra where there are none.
  for (const p of crossed.slice(0, -1)) for (const d of [-1.5, 1.5]) for (const q of cut(shift(p, d), (x, y) => off(x, y) < -0.45, 1)) put(q, 0.11, { studs: 0.5 });
  const zebra = crossed.at(-1), [[zx, zy], [wx, wy]] = zebra, zl = Math.hypot(wx - zx, wy - zy), way = [-(wy - zy) / zl, (wx - zx) / zl]; // up the road from it
  put(zebra, 3, { dash: [0.55, 0.55] });
  for (const d of [-2.6, 2.6]) { put(shift(zebra, d), 0.2, { dash: [0.5, 0.5] }); for (const t of [0.06, 0.5, 0.94]) put(Array.from({ length: 9 }, (_, i) => { const s = Math.sign(d) * (3.4 + (i * ZIGZAG) / 8), c = t + ((i % 2 ? 1 : -1) * 0.22) / zl; return [zx + (wx - zx) * c + way[0] * s, zy + (wy - zy) * c + way[1] * s]; }), 0.1); }
  for (const [ax, ay, bx, by] of [...CROSSINGS, ZEBRA]) for (const [x, y] of [[ax, ay], [bx, by]]) if (!(Math.abs(y - 1005) < 0.1 && x > 944 && x < 950)) drop(onKerb(x, y), 1.2, "red");
  // A line to stop at goes from the kerb on the left to the middle of the road, or right over it where all of it goes one way.
  for (const [sx, sy, f] of STOPS) {
    const [u, v] = going(f), [x, y] = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5].map((t) => [sx + v * t, sy - u * t]).find((q) => off(...q) < -1) ?? [sx, sy], all = roads.map((l) => [nearest([x, y], l.p), l]).sort((a, b) => a[0][0] - a[1].w / 2 - (b[0][0] - b[1].w / 2)), [[, px, py, dx, dy], road] = all[0];
    const side = (px_, py_) => Math.sign((px_ - px) * dy - (py_ - py) * dx), here = side(x, y), reach = (s) => { let t = 0; for (const most = road.one ? road.w / 2 + 1.6 : 9; t < most; t += 0.05) { const q = [x + v * t * s, y - u * t * s]; if (off(...q) > -0.62 || (s > 0 && !road.one && here && side(...q) !== here)) break; } return [x + v * (t - 0.05) * s, y - u * (t - 0.05) * s]; };
    const bar = [reach(-1), reach(1)];
    if (length(bar) > 1) put(bar, 0.25);
  }

  // Whatever the lists have a little way out in the road goes back over the kerb.
  let moved = 0;
  const back = (x, y, room, put) => { const at = off(x, y) < room && onKerb(x, y); if (at) { put(round(at.x + at.dy * (room + 0.15)), round(at.y - at.dx * (room + 0.15))); moved++; } };
  for (const o of [...(scene.street ?? []), ...(scene.bins ?? [])]) if (o.k !== "car") back(o.x, o.y, 0.45, (x, y) => Object.assign(o, { x, y }));
  for (const list of [scene.saplings, scene.lamps, scene.bushes]) for (const o of list ?? []) back(o[0], o[1], 0.45, (x, y) => { [o[0], o[1]] = [x, y]; });
  for (const o of scene.trees) back(o[0] + 0.5, o[1] + 0.5, 0.45, (x, y) => { [o[0], o[1]] = [round(x - 0.5), round(y - 0.5)]; });
  scene.kerbs = { rings: rings.map((r) => r.map((q) => q.map(round))), drops, paint };
  if (walks) scene.strolls = walks();

  // The kerb comes down where people cross a side road, and where something drives over the footway.
  for (const p of scene.strolls ?? []) for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]].map(([x, y]) => off(x, y));
    if (a < 0 === b < 0) continue;
    const t = a / (a - b), x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
    if (main(x, y) > 0.6) drop(onKerb(x, y), 1, "buff");
  }
  for (const l of scene.lines) if (l.k === "service" && !roads.some((r) => r.p === l.p)) for (let i = 1; i < l.p.length; i++) {
    const [p, q] = [l.p[i - 1], l.p[i]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.25), at = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (let k = 1; k <= n; k++) if (off(...at(k - 1)) < 0 !== off(...at(k)) < 0) drop(onKerb(...at(k)), round(l.w / 2 + 0.2));
  }
  // Nothing grows where people cross.
  scene.saplings = scene.saplings?.filter(([x, y]) => !drops.some((o) => Math.hypot(o.x - x, o.y - y) < o.half + 1));
  return { rings: rings.length, points: rings.reduce((s, r) => s + r.length, 0), drops: drops.length, paint: paint.length, moved };
}
