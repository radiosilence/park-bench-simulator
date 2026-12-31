import { SOLID } from "./world.js";
import { kerbside } from "./kerbside.js";

/**
 * Everything that cannot be walked through, as one list made of the same data that the drawing is. A shape is
 *   { x, y, r }              something round,
 *   { x, y, f, w, d }        something square, `w` wide and `d` deep, looking `f` degrees clockwise from north,
 *   { a: [x, y], b, r }      a stretch of wall or railing, `r` from its middle to its face,
 * with `high` if a thing could go over the top of it, `hedge` if it is one and `barred` if it has bars with points,
 * and whatever is new joins by one of three ways:
 *   a thing in `street` or in `north.kerb` by its kind, or in what sim/lived.js finds, which has its size in FEET, or its parts, or `null` there if it can be stepped over;
 *   a railing, a wall, a bed, a bin, a bench, a tree or a building by being in the list of its kind;
 *   anything else by a shape of its own in the scene's list `solid`.
 * test/walk.test.mjs fails for a kind that is not in FEET and for a part of `north` or `south` that is not in PARTS.
 */
const post = (r) => () => ({ r }), slab = (w, d) => () => ({ w, d });
export const FEET = {
  pillar: post(0.27), bollard: post(0.1), camera: post(0.16), lamp: post(0.1), pole: post(0.2), palm: post(0.22), drum: post(0.32), yield: post(0.06),
  bin: slab(0.54, 0.54), stool: slab(0.36, 0.36), board: slab(0.62, 0.5), wheelie: slab(0.62, 0.74), frames: slab(1.1, 0.7), hire: slab(0.36, 1.7), car: slab(1.86, 4.2), stand: ({ bikes = [] }) => (bikes.length ? { w: 0.85, d: 1.7 } : { w: 0.12, d: 0.8 }),
  sign: post(0.05), hut: ({ wide = 1.6 }) => ({ w: wide + 0.09, d: 0.95 }), moped: slab(0.74, 1.6), turret: ({ r = 1.5 }) => ({ r }), pallet: ({ long }) => ({ w: long, d: 0.5 }), weeds: null, feather: ({ up = 0 }) => (up > 1 ? null : { r: 0.05 }),
  stall: ({ wide, deep }) => [{ at: [wide / 2, 0], to: [wide / 2, deep], r: 0.05 }, { at: [-wide / 2, deep - 0.05], r: 0.06 }, { at: [wide / 10, deep - 0.05], r: 0.06 }, ...[[-wide / 2 + 0.12, -wide * 0.12], [wide / 5, wide / 2 - 0.12]].map(([l, r]) => ({ at: [(l + r) / 2, deep - 1.05], w: r - l, d: 1.68 }))],
  cabinet: ({ wide = 1.1, deep = 0.42 }) => ({ w: wide + 0.06, d: deep + 0.06 }), map: slab(0.64, 0.16), cross: slab(1.3, 0.9), keep: slab(0.4, 0.4), cow: slab(1.34, 1.1), hoop: slab(0.1, 0.8), plate: slab(1.2, 0.1), kiosk: slab(0.92, 0.92),
  // What comes and goes, of sim/lived.js.
  menu: slab(0.62, 0.5), bags: post(0.55), crates: slab(0.66, 0.6), trolley: slab(0.56, 0.98), trays: slab(0.62, 0.46), agent: ({ up }) => (up ? null : { r: 0.05 }), umbrella: null, mattress: slab(1.5, 0.4), tree: null, glove: null, flowers: null, notice: null, stickers: null, pool: null,
  barrier: ({ short }) => ({ w: short ? 1.6 : 2, d: 0.16 }), cone: post(0.16), hole: null, spoil: slab(0.8, 0.9), skip: slab(1.7, 3.7), warning: slab(0.6, 0.4),
  scaffold: ({ wide }) => lifts(wide).flatMap((u) => [{ at: [u, 0.25], r: 0.04 }, { at: [u, 1.35], r: 0.04 }]),
};
/** Where the uprights of a scaffold stand along its front, two metres apart or a little more, and none before the middle, where the door is. */
export const lifts = (wide) => [-1, 1].flatMap((s) => (wide > 6.4 ? [s * (wide / 2), s * (wide / 2 - 2)] : [s * (wide / 2)]));
const CAR = { w: 1.86, d: 4.2 }, LEANS = 0.08, STEP = 0.3; // how thick a railing is taken to be, from its middle, and how high something is stepped over
/** The shapes a line of places makes, closed up into a ring if `round`. */
const line = (p, r = LEANS, round = false) => p.slice(round ? 0 : 1).map((q, i) => ({ a: round ? p.at(i - 1) : p[i], b: q, r }));
const span = ([ax, ay, bx, by], r = LEANS) => ({ a: [ax, ay], b: [bx, by], r }), spots = (list, r) => list.map(([x, y]) => ({ x, y, r }));
/** Something put together round a point, whose parts are { u, v } to the right of it and in front. */
const about = ({ x, y, f }, parts) => { const t = (f * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t), at = ([u, v]) => [x + c * u + s * v, y - s * u + c * v]; return parts.map(({ at: p, to, ...more }) => (to ? { a: at(p), b: at(to), ...more } : { x: at(p)[0], y: at(p)[1], f, ...more })); };

/** What stands in the way of each thing that is in the data by itself, or `null` for what is overhead or underfoot. */
export const PARTS = {
  towers: ({ ring, at }) => at.flatMap(({ by }) => line(ring.map(([x, y]) => [x + by[0], y + by[1]]), 0.05, true)),
  fuel: ({ columns, tall, totem, shop, wall, kerb }) => [...spots(columns, 0.3), ...spots(tall, 0.2), { x: totem[0], y: totem[1], r: 0.6 }, ...line(shop.p, 0.05, true), ...line(wall.p, 0.15, true), ...pumps(columns, kerb)],
  flats: ({ p }) => line(p, 0.05, true),
  phone: ({ box, cabinet }) => [{ ...box, w: 0.94, d: 0.94 }, { ...cabinet, w: 0.84, d: 0.46 }],
  shelters: (list) => list.flatMap((one) => about(one, [{ at: [-2.15, -0.68], to: [-0.75, -0.68], r: 0.06 }, { at: [-0.75, -0.7], to: [0.62, -0.7], r: 0.08 }, { at: [0.62, -0.68], to: [2.15, -0.68], r: 0.06 }, { at: [2.15, -0.68], to: [2.15, 0.43], r: 0.05 }, { at: [-2.13, -0.62], to: [-2.13, 0.62], r: 0.1 }])),
  parade: ({ sheds, wing, hall, fence, yard, bollards, stands }) => [...sheds, hall, wing.tall, wing].flatMap(({ p }) => line(p, 0.05, true)).concat(line(fence), line(yard), spots(bollards, 0.1), spots(stands, 0.3)),
  hospital: ({ front, timber, wing, guards, signs, posts }) => [
    ...line(front.p, 0.05, true), ...gated(front), ...[timber.road, timber.side, timber.back].map((l) => span(l)), ...["annex", "lodge", "link", "west", "clad", "pale"].flatMap((k) => (wing[k] ? line(wing[k], 0.05, true) : [])),
    ...deep(wing.line, wing.wide), ...timber.hoops.map(([x, y]) => ({ x, y, r: 0.12 })), span(timber.map, 0.1), ...guards.flatMap((p) => line(p)), ...signs.map(({ line: l }) => span(l, 0.06)), ...spots(posts, 0.1),
  ],
  obelisk: ({ x, y, size, pillars, wall, paving }) => [{ x, y, r: size * 3.05 }, ...pillars.map((p) => ({ x: p[0], y: p[1], r: 0.46 })), ...wall.flatMap((p) => line(p, 0.2)), ...paving.slabs.map(({ p: [x0, y0, x1, y1] }) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, f: 0, w: x1 - x0, d: y1 - y0 }))],
  lawn: ({ yews, stump, wall }) => [...yews.flatMap(({ line: l, deep: d }) => deep(l, d)), { x: stump[0], y: stump[1], r: stump[2] * 1.3 }, ...wall.flatMap((p) => line(p, 0.15))],
  kerb: (list) => list.flatMap(stood),
  road: null,
  kiosks: (list) => list.map(({ at: [x, y, f] }) => ({ x, y, f, w: 0.94, d: 0.94 })),
  loops: ([x, y, f]) => about({ x, y, f }, [{ at: [-1.2, 0], w: 1.7, d: 0.8 }, { at: [1.3, 0], w: 2.1, d: 0.8 }]),
  pump: ([x, y, f]) => [{ x, y, f, w: 0.95, d: 0.95 }],
  shape: ([x, y, f]) => [{ x, y, f, w: 1.1, d: 1.1 }],
  roofs: null, inn: null,
};
export function stood({ k, x, y, f = 0, ...more }) { const foot = FEET[k]?.(more); return Array.isArray(foot) ? about({ x, y, f }, foot) : foot ? [{ x, y, f, ...foot }] : []; }
/** The four walls of something that is given by its front, `d` metres deep, to the left of it. */
function deep([ax, ay, bx, by], d) { const l = Math.hypot(bx - ax, by - ay) || 1, u = (-(by - ay) / l) * d, v = ((bx - ax) / l) * d; return line([[ax, ay], [bx, by], [bx + u, by + v], [ax + u, ay + v]], 0.05, true); }
/** The railings before the hospital, which stop short of its gate. */
function gated({ line: [ax, ay, bx, by], rail = [], pier }) { const l = Math.hypot(bx - ax, by - ay), at = (s) => [ax + ((bx - ax) * s) / l, ay + ((by - ay) * s) / l]; return [...rail.map(([s, e]) => ({ a: at(s), b: at(e), r: 0.12 })), ...(pier ? [{ x: pier[0], y: pier[1], r: 0.35 }] : [])]; }
/** The pumps stand between the columns of each row. */
function pumps([a, b, c, d]) { return [[a, c], [b, d]].map(([p, q]) => ({ a: p, b: q, r: 0.35 })); }

/** Every trunk as it is drawn: [x, y, how thick it is at the height of a knee]. One that would stand on somebody's feet was a wrong guess. */
export const stems = (world) => world.trees.filter(([x, y, , , mapped]) => world.seats.every((s) => Math.hypot(s.x - x - 0.5, s.y - y - 0.5) > (mapped ? 1.2 : 3.6)))
  .map(([x, y, height, , , kind]) => [x + 0.5, y + 0.5, kind === 7 || kind === 10 ? 0.67 : kind === 3 ? 0.36 : kind === 5 ? 0.2 : Math.max(0.13, Math.min(0.55, height / 40)) * (kind === 9 ? 1.6 : 1.3)]);

/** A bench, or a table with a bench on either side of it. */
const benches = (world) => world.seats.flatMap(({ x, y, f, kind }) => (kind === "table" ? about({ x, y, f }, [{ at: [0, 0.72], w: 1.8, d: 1.9, bench: true }]) : [{ x, y, f, w: 1.76, d: 0.56, bench: true }]));

/** All that stands still in a place, but for what the scan found and nobody has mapped. */
export function standing(world) {
  const { posts, parked, lamps } = world.town ? kerbside(world) : { posts: [], parked: [], lamps: [] };
  return [
    ...world.buildings.flatMap(({ p }) => line(p, 0.02, true)), ...world.fences.map(({ h = 1, rail = 0, ...more }) => ({ ...more, high: h + rail })).filter(({ high }) => high > STEP).flatMap(({ p, k, hedge, high }) => line(p).map((s) => ({ ...s, high, ...(hedge && { hedge: true }), ...((k === "rail" || k === "leaf") && { barred: k }) }))),
    ...stems(world).map(([x, y, r]) => ({ x, y, r })), ...benches(world), ...(world.bins ?? []).map(({ x, y }) => ({ x, y, r: 0.3, bin: true })),
    ...posts.map(({ x, y }) => ({ x, y, r: 0.11 })), ...lamps.map(({ x, y }) => ({ x, y, r: 0.1 })), ...parked.map(({ x, y, yaw }) => ({ x, y, f: (yaw * 180) / Math.PI, ...CAR })),
    ...(world.street ?? []).filter(({ k }) => k !== "car" && k !== "lamp").flatMap(stood), ...(world.today?.stays ?? []).flatMap(stood),
    ...(world.signals ?? []).flatMap(({ posts: p }) => p.map(({ x, y, asks }) => ({ x, y, r: asks.length ? 0.17 : 0.1 }))), ...(world.crossings ?? []).flatMap(({ beacons }) => spots(beacons, 0.1)),
    ...spots(world.stubs ?? [], 0.05), ...spots(world.shrubs ?? [], 0.4), ...spots(world.saplings ?? [], 0.12), ...(world.bushes ?? []).map(([x, y, r]) => ({ x, y, r })),
    ...["north", "south"].flatMap((k) => Object.entries(world[k] ?? {}).flatMap(([part, data]) => PARTS[part]?.(data) ?? [])),
    ...(world.solid ?? []), ...(world.water ?? []).flatMap((p) => line(p, 0.1, true)),
  ];
}

/** How far a shape is from a point, and the way out of it from there: [metres, east, north]. */
export function gap(s, x, y) {
  if (s.a) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1))), u = x - s.a[0] - dx * t, v = y - s.a[1] - dy * t, l = Math.hypot(u, v), long = Math.hypot(dx, dy) || 1;
    return l > 1e-6 ? [l - s.r, u / l, v / l] : [-s.r, -dy / long, dx / long];
  }
  if (s.r !== undefined) { const u = x - s.x, v = y - s.y, l = Math.hypot(u, v); return l > 1e-6 ? [l - s.r, u / l, v / l] : [-s.r, 1, 0]; }
  const t = (s.f * Math.PI) / 180, sin = Math.sin(t), cos = Math.cos(t), u = (x - s.x) * cos - (y - s.y) * sin, v = (x - s.x) * sin + (y - s.y) * cos, p = Math.abs(u) - s.w / 2, q = Math.abs(v) - s.d / 2;
  const out = (i, j) => [i * cos + j * sin, -i * sin + j * cos];
  if (p <= 0 && q <= 0) return p > q ? [p, ...out(Math.sign(u) || 1, 0)] : [q, ...out(0, Math.sign(v) || 1)];
  const i = Math.max(0, p), j = Math.max(0, q), l = Math.hypot(i, j);
  return [l, ...out((Math.sign(u) * i) / l, (Math.sign(v) * j) / l)];
}

const CELL = 4, REACH = 1; // metres to a square of the index, and how far from a shape somebody asks after it
const SCRUB = 0.5, WALL = 1.6, WORN = 2.2; // how high what the scan found has to be to be drawn as a bush, how far beyond a mapped wall it is still that wall, and how near a bench people have worn a way through

/** The squares of the scan that are drawn as hedge or bush: solid, and no building. */
function bushes(world) {
  const { w, h, field, buildings } = world, built = new Uint8Array(w * h), room = WALL;
  const mark = (x0, x1, y0, y1, on) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, x1); x++) if (!built[y * w + x] && on(x + 0.5, y + 0.5)) built[y * w + x] = 1; };
  for (const { p } of buildings) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), walls = line(p, 0, true), left = Math.min(...xs), right = Math.max(...xs), low = Math.min(...ys), high = Math.max(...ys);
    if (!world.town) { mark(left - 1, right + 1, low - 1, high + 1, () => true); continue; }
    for (const s of walls) mark(Math.max(left - 1, Math.min(s.a[0], s.b[0]) - room - 1), Math.min(right + 1, Math.max(s.a[0], s.b[0]) + room), Math.max(low - 1, Math.min(s.a[1], s.b[1]) - room - 1), Math.min(high + 1, Math.max(s.a[1], s.b[1]) + room), (x, y) => gap(s, x, y)[0] < room);
    // Inside is between each pair of places where a row of squares meets the walls.
    for (let y = Math.max(0, Math.floor(low)); y <= Math.min(h - 1, high); y++) {
      const m = y + 0.5, meets = walls.filter(({ a, b }) => a[1] > m !== b[1] > m).map(({ a, b }) => ((b[0] - a[0]) * (m - a[1])) / (b[1] - a[1]) + a[0]).sort((u, v) => u - v);
      for (let i = 0; i + 1 < meets.length; i += 2) mark(meets[i], meets[i + 1], y, y, (x) => x > meets[i] && x < meets[i + 1]);
    }
  }
  for (const { x, y } of world.seats) for (let r = Math.floor(y - WORN); r <= y + WORN; r++) for (let c = Math.floor(x - WORN); c <= x + WORN; c++) if (Math.hypot(c + 0.5 - x, r + 0.5 - y) < WORN) built[r * w + c] = 1;
  return (x, y) => x >= 0 && y >= 0 && x < w && y < h && !built[y * w + x] && field[(y * w + x) * 4 + SOLID] - field[(y * w + x) * 4] > SCRUB;
}

const made = new WeakMap();
/** The list of a place, made the first time it is wanted. */
export function solidsOf(world) { if (!made.has(world)) made.set(world, createSolids(world)); return made.get(world); }
/** The list as it is asked after, a few metres at a time. */
export function createSolids(world) {
  const grid = new Map(), bush = bushes(world);
  for (const s of standing(world)) {
    const wide = REACH + (s.r ?? Math.hypot(s.w, s.d) / 2), xs = s.a ? [s.a[0], s.b[0]] : [s.x], ys = s.a ? [s.a[1], s.b[1]] : [s.y];
    for (let c = Math.floor((Math.min(...xs) - wide) / CELL); c <= Math.floor((Math.max(...xs) + wide) / CELL); c++) for (let r = Math.floor((Math.min(...ys) - wide) / CELL); r <= Math.floor((Math.max(...ys) + wide) / CELL); r++) {
      if (s.a && gap(s, (c + 0.5) * CELL, (r + 0.5) * CELL)[0] > CELL * 0.71 + REACH) continue;
      const k = c * 4096 + r;
      if (grid.has(k)) grid.get(k).push(s); else grid.set(k, [s]);
    }
  }
  const NONE = [];
  return {
    bush,
    /** Every shape that is within a metre of a point, and maybe a few more. */
    near(x, y) {
      const list = grid.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) ?? NONE, c = Math.floor(x), r = Math.floor(y);
      let all = list;
      for (let v = r - 1; v <= r + 1; v++) for (let u = c - 1; u <= c + 1; u++) if (bush(u, v)) { if (all === list) all = list.slice(); all.push({ x: u + 0.5, y: v + 0.5, r: 0.5 }); }
      return all;
    },
  };
}

/** How many metres it is from a place to whatever stands nearest, up to the metre that is looked at. */
export const clearance = (solids, x, y) => solids.near(x, y).reduce((least, s) => Math.min(least, gap(s, x, y)[0]), REACH);
/** Whether somebody `wide` from their middle to their shoulder has room at a place. */
export const roomFor = (solids, x, y, wide) => solids.near(x, y).every((s) => gap(s, x, y)[0] >= wide);
