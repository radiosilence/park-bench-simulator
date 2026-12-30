// The pigeons of one green, who are one crowd. They walk about, peck, squabble and doze, and every so often all of them go up
// at once, wheel over the road, settle along the top of one roof, stay a while and come back. Nobody is told why.
import { heightAt, SOLID } from "./world.js";
import { dice } from "./plan.js";
import { hipped } from "./roofs.js";

export const CROWD = 240;
const still = { wind: 0, gust: 0, to: 0, rain: 0, cold: 0 };
const G = 9.8, TAU = Math.PI * 2, SPACE = 0.17; // metres of roof to a bird
const SPILL = 5.5, CELL = 0.2, PATH = 3.5, RAIL = 0.24; // how far out onto the paving they get, how finely the ground is looked over, how wide a path may part one green from itself, and the room for one on the back of a bench
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

const inside = (x, y, p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
/** Whether a place is less than `d` metres from a line. */
const beside = (x, y, p, d) => { for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), u = ax + dx * t - x, v = ay + dy * t - y; if (u * u + v * v < d * d) return true; } return false; };
const toEdge = (x, y, p) => { let best = Infinity; for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return best; };

/**
 * Where a world's pigeons live: the green and the roof that `pigeons` in its data names by a point in each, and the road
 * they wheel over on the way. They line the ridge, the hips and the gutters. Null where there are none.
 */
export function findHaunt(world) {
  if (!world.pigeons) return null;
  const { green, roof } = world.pigeons, grass = world.areas.filter((a) => a.k === "grass").map((a) => a.p), home = grass.find((p) => inside(...green.at, p)), house = world.buildings.find((b) => b.hip && inside(...roof.at, b.p));
  if (!home || !house) return null;
  const lawns = grass.filter((p) => p === home || p.some((q) => toEdge(...q, home) < PATH) || home.some((q) => toEdge(...q, p) < PATH)), onGrass = (x, y) => lawns.some((p) => inside(x, y, p)), toGrass = (x, y) => Math.min(...lawns.map((p) => toEdge(x, y, p)));
  const [gx, gy] = green.at, [hx, hy] = roof.at;
  // They wheel over whichever carriageway passes nearest to halfway between the two.
  const mx = (gx + hx) / 2, my = (gy + hy) / 2;
  let road = null, near = Infinity;
  for (const p of world.routes ?? []) for (let i = 1; i + 1 < p.length; i++) { const d = Math.hypot(p[i][0] - mx, p[i][1] - my); if (d < near) { near = d; const dx = p[i + 1][0] - p[i - 1][0], dy = p[i + 1][1] - p[i - 1][1], l = Math.hypot(dx, dy); road = { x: p[i][0], y: p[i][1], along: [dx / l, dy / l] }; } }
  road ??= { x: mx, y: my, along: [0, 1] };
  const perches = hipped(house.hip, house.z - world.minH).lines.flatMap(({ a, b, out, low }) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.floor(l / SPACE);
    // The front of the gutters is better than the back of them, and the top is best.
    const worse = low ? 6 + (out[0] * (road.x - hx) + out[1] * (road.y - hy) < 0 ? 14 : 0) : 0;
    return Array.from({ length: Math.max(0, n - 1) }, (_, i) => { const k = (i + 1) / n; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k + 0.03, yaw: Math.atan2(out[0], out[1]), low, far: worse + Math.hypot(a[0] + (b[0] - a[0]) * k - road.x, a[1] + (b[1] - a[1]) * k - road.y) * 0.5 }; });
  }).sort((a, b) => a.far - b.far);
  // The green and the paving round it, but no road, nor anywhere somebody's feet or a trunk would be.
  const xs = lawns.flat().map((p) => p[0]), ys = lawns.flat().map((p) => p[1]), x0 = Math.min(...xs) - SPILL, y0 = Math.min(...ys) - SPILL, w = Math.ceil((Math.max(...xs) + SPILL - x0) / CELL), h = Math.ceil((Math.max(...ys) + SPILL - y0) / CELL);
  const lines = (world.lines ?? []).filter((l) => ["road", "service"].includes(l.k) && l.p.some(([x, y]) => Math.hypot(x - gx, y - gy) < 150));
  const standing = [...world.trees.map(([x, y]) => [x + 0.5, y + 0.5]), ...(world.bins ?? []).map((b) => [b.x, b.y]), ...(world.shrubs ?? []), ...(world.saplings ?? [])].filter(([x, y]) => Math.hypot(x - gx, y - gy) < 40);
  const ground = new Uint8Array(w * h);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const x = x0 + (c + 0.5) * CELL, y = y0 + (r + 0.5) * CELL, green = onGrass(x, y);
    if (!green && (!lawns.some((p) => beside(x, y, p, SPILL)) || lines.some((l) => beside(x, y, l.p, l.w / 2 + 0.5)))) continue;
    if (heightAt(world, x, y, SOLID) - heightAt(world, x, y) > 0.3 || standing.some(([u, v]) => Math.hypot(u - x, v - y) < 0.55) || world.seats.some((s) => Math.hypot(s.x - x, s.y - y) < 1.15)) continue;
    ground[r * w + c] = green ? 1 : 2;
  }
  // The backs of the benches there, which are the best seats for a bird as well.
  const rails = world.seats.flatMap((s, seat) => {
    if (!s.back || !(onGrass(s.x, s.y) || toGrass(s.x, s.y) < SPILL)) return [];
    const a = (s.f * Math.PI) / 180, z = heightAt(world, s.x, s.y) + 0.9, behind = s.make === "plank" ? 0.235 : 0.317;
    return Array.from({ length: 7 }, (_, i) => { const u = (i - 3) * RAIL; return { seat, x: s.x - Math.sin(a) * behind + Math.cos(a) * u, y: s.y - Math.cos(a) * behind - Math.sin(a) * u, z, yaw: a }; });
  });
  return { feed: green.feed, middle: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], rails, ground: { x0, y0, w, h, kind: ground }, perches, road, height: (x, y) => heightAt(world, x, y) };
}

/** Whether a place is under the roof they go to, or within `room` metres of the house. Nobody has business standing about there. */
export function underRoost(world, x, y, room = 8) {
  if (!world.pigeons) return false;
  const { p } = world.buildings.find((b) => b.hip && inside(...world.pigeons.roof.at, b.p));
  return inside(x, y, p) || toEdge(x, y, [...p, p[0]]) < room;
}

/** `calm` keeps them on foot: they change places only when `place` puts them there. */
export function createPigeons({ feed, middle, rails, ground, perches, road, height }, { seed = 1, count = CROWD, calm = false } = {}) {
  const rnd = dice(`pigeons ${seed}`), between = (a, b) => a + rnd() * (b - a);
  const events = [], cellsOf = [1, 2].map((kind) => [...ground.kind.keys()].filter((i) => ground.kind[i] === kind));
  const free = (x, y) => { const c = Math.floor((x - ground.x0) / CELL), r = Math.floor((y - ground.y0) / CELL); return c >= 0 && r >= 0 && c < ground.w && r < ground.h && ground.kind[r * ground.w + c] > 0; };
  const spot = (paved = rnd() < 0.5) => { const list = paved && cellsOf[1].length ? cellsOf[1] : cellsOf[0], i = list[Math.floor(rnd() * list.length)]; return [ground.x0 + ((i % ground.w) + rnd()) * CELL, ground.y0 + (Math.floor(i / ground.w) + rnd()) * CELL]; };
  // They keep to a few loose knots, which drift about the green and the paving.
  const knots = Array.from({ length: 5 }, (_, i) => { const [x, y] = spot(i % 2 === 0); return { x, y, paved: i % 2 === 0, to: spot(i % 2 === 0), wide: 1.2 + i * 0.5 }; });
  // Somebody puts seed down for them, in one place, and that knot stays by it.
  Object.assign(knots[0], { x: feed[0], y: feed[1], to: feed, wide: 0.75, feed: true });
  const near = (k) => { for (let i = 0; i < 14; i++) { const a = rnd() * TAU, r = k.wide * Math.sqrt(-1.1 * Math.log(1 - 0.98 * rnd())), x = k.x + Math.cos(a) * r, y = k.y + Math.sin(a) * r; if (free(x, y)) return [x, y]; } return spot(k.paved); };

  const birds = Array.from({ length: count }, (_, i) => ({
    i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, at: "green", does: "stands", left: 0, to: null, wait: 0, since: 0,
    // How it is drawn: wings, head, legs, tail, how low it sits and how hard it is braking.
    rail: null, beat: rnd() * TAU, open: 0, power: 0, nod: 0, turn: 0, step: 0, pace: 0, fan: 0, down: 0, brake: 0, aim: { nod: 0, turn: 0, fan: 0, down: 0 }, pecks: 0,
    knot: knots[Math.floor(rnd() ** 1.2 * knots.length)], size: between(0.93, 1.07), hz: between(6.2, 7.4), keen: between(0.85, 1.15), late: rnd(), off: [0, 0, 0], lag: 0, perch: null, mate: null,
  }));

  let where = "green", state = "down", left = 0, time = 0, guide = null, seen = new Set(), chips = 0, roosting = false, folk = [], food = [], sitter = null, air = still, gale = 0, wet = 0;
  // Long quiet spells and short ones, with nothing to tell which is coming.
  const quiet = () => (where === "green" ? 35 + 110 * -Math.log(1 - 0.97 * rnd()) : 14 + 38 * -Math.log(1 - 0.95 * rnd()));

  function perchFor(birds) {
    // Most of the best of the edge is taken, with gaps in it, and the last to come have to go along to the end.
    const list = perches.filter(() => rnd() < 0.86).slice(0, birds.length);
    birds.forEach((b, i) => { b.perch = list[i] ?? perches[i % perches.length]; });
  }
  const shuffled = () => { const list = [...birds]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  function rest(b) { Object.assign(b, { vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, open: 0, power: 0, brake: 0, pace: 0, does: "stands", left: between(0.2, 3), to: null, mate: null, rail: null }); }
  const satOn = (r) => sitter !== null && Math.hypot(sitter.x - r.x, sitter.y - r.y) < 1.7, taken = (r) => satOn(r) || birds.some((b) => b.rail === r) || folk.some((p) => Math.hypot(p.x - r.x, p.y - r.y) < 1.7);
  /** Puts all of them down in one place or the other, as if they had been there all the while. `by` is whoever sits on a bench. */
  function place(to = rnd() < 0.68 ? "green" : "roof", by = sitter) {
    sitter = by;
    where = to; state = "down"; guide = null; left = quiet() * between(0.35, 1);
    if (to === "roof") perchFor(shuffled());
    for (const b of birds) {
      rest(b);
      b.at = to;
      if (to === "roof") Object.assign(b, { x: b.perch.x, y: b.perch.y, z: b.perch.z, yaw: b.perch.yaw + (rnd() < 0.15 ? Math.PI : 0) + between(-0.5, 0.5) });
      else { const [x, y] = near(b.knot); Object.assign(b, { x, y, z: height(x, y), yaw: rnd() * TAU }); }
      if (rnd() < 0.2) Object.assign(b, { does: "dozes", left: between(5, 60), down: 1 });
      b.nod = b.turn = b.fan = 0;
    }
    if (to !== "green") return;
    for (const r of rails) if (rnd() < 0.45 && !taken(r)) { const b = birds[Math.floor(rnd() * count)]; if (!b.rail && b.does !== "dozes") Object.assign(b, { rail: r, x: r.x, y: r.y, z: r.z, yaw: r.yaw + (rnd() < 0.4 ? Math.PI : 0), left: between(4, 40) }); }
    settleApart(12);
  }

  // --- neighbours, by squares of the ground or the air
  const cells = new Map(), key = (x, y, s) => Math.floor(x / s) * 73856093 ^ Math.floor(y / s) * 19349663;
  function sort(size) { cells.clear(); for (const b of birds) { const k = key(b.x, b.y, size), list = cells.get(k); if (list) list.push(b); else cells.set(k, [b]); } }
  const around = (b, size, tell) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get(key(b.x + i * size, b.y + j * size, size)) ?? []) if (o !== b) tell(o); };
  function settleApart(rounds) {
    for (let r = 0; r < rounds; r++) {
      sort(0.4);
      for (const b of birds) if (!b.rail) around(b, 0.4, (o) => { if (o.rail) return; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 0.01, push = 0.3 - d; if (push > 0) { const x = b.x + (dx / d) * push * 0.5, y = b.y + (dy / d) * push * 0.5; if (free(x, y)) { b.x = x; b.y = y; b.z = height(x, y); } } });
    }
  }

  // --- going up
  /** Sends them up. The fright runs through them from (x, y), and `home` says they will think better of it and come back down. */
  function lift(x, y, { home = rnd() < 0.16 } = {}) {
    if (state !== "down") return false;
    const goes = home || roosting && where === "roof" ? where : where === "green" ? "roof" : "green", speed = between(11, 17);
    let last = 0;
    const mid = birds.reduce((m, b) => [m[0] + b.x / count, m[1] + b.y / count, m[2] + b.z / count], [0, 0, 0]);
    const spread = { long: between(8, 12), wide: between(4, 6), deep: between(1.8, 3), turn: rnd() * TAU };
    for (const b of birds) {
      b.wait = Math.hypot(b.x - x, b.y - y) / speed + between(0, 0.22) + (b.does === "dozes" ? between(0.1, 0.5) : 0) + (b.late > 0.97 ? between(0.8, 2.2) : 0);
      last = Math.max(last, b.late > 0.97 ? 0 : b.wait);
      b.at = "waits";
      // Its own place in the crowd: thick in the middle, thin at the ends.
      const a = rnd() * TAU, h = between(-1, 1), r = Math.cbrt(rnd()), w = Math.sqrt(1 - h * h) * r;
      const u = Math.cos(a) * w * spread.long, v = Math.sin(a) * w * spread.wide;
      b.off = [u * Math.cos(spread.turn) - v * Math.sin(spread.turn), u * Math.sin(spread.turn) + v * Math.cos(spread.turn), h * r * spread.deep];
      b.lag = 0.15 + 0.35 * (u / spread.long + 1) + between(0, 0.12);
    }
    const out = Math.atan2(road.x - mid[0], road.y - mid[1]) + between(-0.5, 0.5);
    guide = { x: mid[0], y: mid[1], z: mid[2], yaw: out, spin: 0, speed: 3, climb: 0, past: [], points: route(goes), goes, age: 0, homing: 0, stretch: 1, land: 0, mid: null };
    state = "up";
    events.push({ type: "lift", x, y, z: mid[2], long: last, from: where });
    return true;
  }
  /** The places they make for in turn: round and round over the road, never twice the same. */
  function route() {
    const way = rnd() < 0.5 ? 1 : -1, n = 7 + Math.floor(rnd() * 7), [ax, ay] = road.along, points = [];
    let a = rnd() * TAU, dir = way;
    for (let i = 0; i < n; i++) {
      a += dir * between(0.8, 1.25);
      if (rnd() < 0.13) dir = -dir;
      const u = Math.cos(a) * between(22, 40), v = Math.sin(a) * between(9, 17);
      points.push([road.x + ax * u + ay * v, road.y + ay * u - ax * v, between(14.5, 22 - 5 * gale)]);
    }
    return points;
  }
  const floor = () => height(road.x, road.y);
  function lead(dt) {
    const g = guide;
    g.age += dt;
    let goal = g.points[0];
    if (goal && Math.hypot(goal[0] - g.x, goal[1] - g.y) < 12) { g.points.shift(); goal = g.points[0]; }
    if (!goal) {
      // Down in a round over where they are going, until the last of them has left it.
      const [x, y] = g.goes === "roof" ? [perches[0].x, perches[0].y] : middle, a = Math.atan2(g.x - x, g.y - y) + 0.9;
      if (g.homing || Math.hypot(g.x - x, g.y - y) < 26) {
        if (!g.homing) release();
        g.homing += dt;
      }
      goal = [x + Math.sin(a) * 15, y + Math.cos(a) * 15, 17 - Math.min(3, g.homing * 0.5)];
    }
    const want = Math.atan2(goal[0] - g.x, goal[1] - g.y), off = turnTo(g.yaw, want);
    g.spin += (clamp(off * 1.3, -0.95, 0.95) - g.spin) * Math.min(1, dt * 1.9);
    g.yaw += g.spin * dt;
    g.speed += ((g.homing ? 10.5 : 13.5 - Math.abs(g.spin) * 1.5) - g.speed) * Math.min(1, dt * 0.75);
    g.climb += (clamp((floor() + goal[2] - g.z) * 0.6, -3, 4.2) - g.climb) * Math.min(1, dt * 1.6);
    g.stretch += (1.25 - 0.45 * Math.abs(g.spin) + 0.35 * Math.sin(g.age * 0.63) - g.stretch) * Math.min(1, dt * 0.9);
    // The wind carries all of them along, so a round is quick on one side of it and slow on the other.
    g.vx = Math.sin(g.yaw) * g.speed + Math.sin(air.to) * air.wind * 0.6; g.vy = Math.cos(g.yaw) * g.speed + Math.cos(air.to) * air.wind * 0.6; g.vz = g.climb;
    g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
    g.past.unshift([g.x, g.y, g.z, g.vx, g.vy, g.vz, dt]);
    if (g.past.length > 180) g.past.pop();
  }
  /** Where the crowd was `lag` seconds ago. */
  function before(lag) { let i = 0; const { past } = guide; for (; i < past.length - 1 && lag > past[i][6]; i++) lag -= past[i][6]; return past[i]; }
  /** Gives each of them a place to come down in, and when to leave the rest for it: most soon, some later, and a few after another turn. */
  function release() {
    const list = [...birds].sort((a, b) => a.lag - b.lag);
    if (guide.goes === "roof") perchFor(shuffled());
    for (const b of list) {
      b.land = b.lag * 2 + between(0, 2.6) + (b.late < 0.22 ? between(1.5, 5) : 0) + (b.late < 0.05 ? between(4, 9) : 0);
      const [x, y] = guide.goes === "roof" ? [b.perch.x, b.perch.y] : near(b.knot);
      b.goal = [x, y, guide.goes === "roof" ? b.perch.z : height(x, y)];
    }
  }

  function flies(b, dt) {
    b.since += dt;
    const g = guide, coming = b.goal && g.homing > b.land;
    let ax, ay, az, most;
    if (coming) {
      const dx = b.goal[0] - b.x, dy = b.goal[1] - b.y, flat = Math.hypot(dx, dy), dz = b.goal[2] + Math.min(5, flat * 0.3) + (flat > 1.2 ? 0.3 : 0) - b.z, d = Math.hypot(flat, dz);
      if (flat < 0.35 && Math.abs(b.goal[2] - b.z) < 0.4) return lands(b);
      const speed = clamp(0.9 + d * 0.8, 0.9, 11.5) / (d || 1);
      ax = (dx * speed - b.vx) * 3.2; ay = (dy * speed - b.vy) * 3.2; az = (dz * speed - b.vz) * 3.4;
      most = 17;
      b.brake += (smooth(7 - d, 0, 5) - b.brake) * Math.min(1, dt * 5);
    } else {
      const p = before(b.lag), l = Math.hypot(p[3], p[4]) || 1, fx = p[3] / l, fy = p[4] / l, along = (b.off[0] * fx + b.off[1] * fy) * (g.stretch - 1), pull = 1.15 * smooth(b.since, 0.4, 3);
      ax = p[3] + (p[0] + b.off[0] + fx * along - b.x) * pull - b.vx; ay = p[4] + (p[1] + b.off[1] + fy * along - b.y) * pull - b.vy; az = p[5] + (Math.max(p[2] + b.off[2], floor() + 5) - b.z) * pull - b.vz;
      const wander = b.i * 1.7 + time * b.keen;
      const loose = 1 + 1.4 * gale;
      ax += 0.8 * loose * Math.sin(wander * 1.3); ay += 0.8 * loose * Math.cos(wander * 1.1); az += 0.5 * loose * Math.sin(wander * 1.9);
      ax *= 2.6; ay *= 2.6; az *= 2.6;
      most = 9 + 7 * smooth(b.since, 0.5, 2.5);
      b.brake *= 1 - Math.min(1, dt * 3);
    }
    const room = coming ? smooth(Math.hypot(b.goal[0] - b.x, b.goal[1] - b.y), 0.6, 3) : 1;
    if (room > 0) around(b, 1.2, (o) => { if (o.at !== "air") return; const x = b.x - o.x, y = b.y - o.y, z = b.z - o.z, d = x * x + y * y + z * z; if (d < 0.8 && d > 1e-4) { const k = (0.8 - d) * (coming ? 5 : 11) * room / Math.sqrt(d); ax += x * k; ay += y * k; az += z * k; } });
    const a = Math.hypot(ax, ay, az), cut = a > most ? most / a : 1;
    b.vx += ax * cut * dt; b.vy += ay * cut * dt; b.vz += az * cut * dt;
    const fast = Math.hypot(b.vx, b.vy) || 1, v = clamp(fast, coming ? 0 : 7 * smooth(b.since, 0.6, 2.5), 17);
    b.vx *= v / fast; b.vy *= v / fast;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(b.z + b.vz * dt, height(b.x, b.y) + 0.05);
    // The body follows the way it is going, and leans into the turn by as much as the turn needs.
    if (v > 0.6) { const by = turnTo(b.yaw, Math.atan2(b.vx - Math.sin(air.to) * air.wind * 0.6, b.vy - Math.cos(air.to) * air.wind * 0.6)) * Math.min(1, dt * 7); b.yaw += by; b.lean = clamp(((by / Math.max(dt, 1e-3)) * v) / G, -3, 3); }
    b.roll += (Math.atan(b.lean ?? 0) - b.roll) * Math.min(1, dt * 6);
    b.pitch += (Math.atan2(b.vz, Math.max(2.5, v)) * 0.8 + b.brake * 0.75 - b.pitch) * Math.min(1, dt * 6);
    // Hard work going up and slowing down, and now and then a glide between.
    const works = clamp(0.42 + b.vz * 0.16 + (1 - smooth(b.since, 0.6, 2.4)) * 0.6 + b.brake * 0.7, 0, 1), glides = !coming && b.since > 3 && b.vz < 0.6 && Math.sin(time * 0.9 * b.keen + b.i * 2.4) > 0.72;
    b.power += ((glides || (coming && b.brake < 0.35 && b.vz < -1) ? 0.06 : works) - b.power) * Math.min(1, dt * 6);
    b.beat += dt * TAU * b.hz * (0.8 + 0.45 * works);
    b.open += (1 - b.open) * Math.min(1, dt * 16);
    b.fan += (Math.max(b.brake, 0.7 * (1 - smooth(b.since, 0, 0.8))) - b.fan) * Math.min(1, dt * 6);
    b.nod *= 1 - Math.min(1, dt * 6); b.turn *= 1 - Math.min(1, dt * 6); b.down *= 1 - Math.min(1, dt * 12); b.pace *= 1 - Math.min(1, dt * 8);
  }
  function lands(b) {
    b.at = guide.goes;
    b.rail = null; b.does = "lands"; b.left = between(0.5, 1.1); b.since = 0; b.to = null; b.mate = null;
    guide.land++;
    events.push({ type: "lands", x: b.x, y: b.y, z: b.z });
  }

  // --- on foot
  function decide(b) {
    const d = rnd(), roof = b.at === "roof", treat = !roof && food.find((f) => Math.hypot(f.x - b.x, f.y - b.y) < 4);
    b.to = b.mate = null;
    b.shy = false;
    b.windward = gale > 0.25 && rnd() < 0.5 + gale ? air.to + Math.PI + between(-0.3, 0.3) : null;
    if (b.rail) {
      Object.assign(b.aim, { nod: 0, turn: between(-0.9, 0.9), fan: 0, down: 0 });
      if (d < 0.12) flits(b, null); else Object.assign(b, d < 0.3 ? { does: "preens", left: between(1.5, 4) } : { does: "stands", left: between(1.5, 12) });
      return;
    }
    if (!roof && !treat && rails.length && rnd() < 0.02) { const r = rails[Math.floor(rnd() * rails.length)]; if (Math.hypot(r.x - b.x, r.y - b.y) < 9 && !taken(r)) return flits(b, r); }
    Object.assign(b.aim, { nod: 0, turn: between(-0.7, 0.7), fan: 0, down: 0 });
    if (roof) {
      if (d < 0.3) { b.does = "dozes"; b.left = between(6, 30); }
      else if (d < 0.5) { b.does = "preens"; b.left = between(1.5, 4); }
      else { b.does = "stands"; b.left = between(0.6, 4); b.aim.yaw = b.windward ?? b.perch.yaw + (rnd() < 0.15 ? Math.PI : 0) + between(-0.6, 0.6); }
    } else if (treat && d < 0.75) {
      // Whatever has been thrown is gone over by everybody near it.
      const far = Math.hypot(treat.x - b.x, treat.y - b.y), a = b.i * 2.4, x = treat.x + Math.cos(a) * 0.22, y = treat.y + Math.sin(a) * 0.22;
      if (far > 0.4 && free(x, y)) Object.assign(b, { does: "walks", to: [x, y], pacing: between(0.6, 0.9), left: 7 }); else Object.assign(b, { does: "pecks", left: 2 });
    } else if (d < (b.knot.feed ? 0.72 : 0.4)) { b.does = "pecks"; b.left = b.pecks = Math.ceil(between(1, 6)); }
    else if (d < 0.8) { b.does = "walks"; const [x, y] = rnd() < 0.72 ? [b.x + between(-1.2, 1.2), b.y + between(-1.2, 1.2)] : near(b.knot); b.to = free(x, y) ? [x, y] : near(b.knot); b.pacing = between(0.28, 0.5); b.left = 9; }
    else if (d < 0.9) { b.does = "stands"; b.left = between(0.6, 3); }
    else if (d < 0.925) { b.does = "dozes"; b.left = between(12, 60); }
    else {
      // A bow and a strut at somebody, or a row with them.
      let who = null, best = 1.6;
      around(b, 0.8, (o) => { const s = Math.hypot(o.x - b.x, o.y - b.y); if (o.at === "green" && !o.rail && !["dozes", "lands", "courts", "flits"].includes(o.does) && s < best) { best = s; who = o; } });
      if (!who) { b.does = "stands"; b.left = 1; return; }
      b.mate = who;
      if (d < 0.97) { b.does = "courts"; b.left = between(3, 9); } else { b.does = "squabbles"; b.left = between(0.7, 1.4); }
    }
  }
  /** Up onto the back of a bench, or down off it to somewhere near by. */
  function flits(b, rail) {
    let to = rail;
    for (let i = 0; i < 12 && !to; i++) { const a = rnd() * TAU, r = between(1.3, 3.2), x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r; if (free(x, y)) to = { x, y, z: height(x, y) }; }
    if (!to) { const [x, y] = near(b.knot); to = { x, y, z: height(x, y) }; }
    const far = Math.hypot(to.x - b.x, to.y - b.y);
    Object.assign(b, { does: "flits", rail, mate: null, since: 0, long: 0.45 + far / 4.5, left: 9, from: [b.x, b.y, b.z], goes: to, lift: 0 });
    Object.assign(b.aim, { nod: 0, turn: 0, fan: 0.7, down: 0 });
  }
  function goes(b, x, y, pace, dt) {
    const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
    b.yaw += clamp(turnTo(b.yaw, Math.atan2(dx, dy)), -5 * dt, 5 * dt);
    const v = Math.min(pace, d / Math.max(dt, 0.02)) * clamp(1.2 - Math.abs(turnTo(b.yaw, Math.atan2(dx, dy))), 0.1, 1), nx = b.x + Math.sin(b.yaw) * v * dt, ny = b.y + Math.cos(b.yaw) * v * dt;
    if (free(nx, ny)) { b.x = nx; b.y = ny; b.step += (v * dt * TAU) / 0.15; } else b.left = 0;
    b.pace += (clamp(v / 0.3, 0, 1) - b.pace) * Math.min(1, dt * 10);
    return d;
  }
  function stands(b, dt) {
    if (b.rail && b.does !== "flits" && satOn(b.rail)) flits(b, null);
    // Nobody is waited for, but they get out from under people's feet.
    if (b.at === "green" && b.does !== "hops" && b.does !== "flits") for (const p of folk) {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d > 1.5 || (b.does === "walks" && b.shy)) continue;
      if (b.rail) { flits(b, null); break; }
      if (d < 0.6) Object.assign(b, { does: "hops", since: 0, left: 1, yaw: Math.atan2(dx, dy) + between(-0.4, 0.4) });
      else { const a = Math.atan2(dx, dy) + between(-0.5, 0.5), to = [b.x + Math.sin(a) * 1.4, b.y + Math.cos(a) * 1.4]; if (free(...to)) Object.assign(b, { does: "walks", shy: true, to, pacing: between(0.8, 1.1), left: 3 }); }
      break;
    }
    b.left -= b.does === "pecks" ? 0 : dt;
    b.since += dt;
    const { aim } = b;
    let quick = 9, walking = false;
    if (b.does === "flits") {
      const k = clamp(b.since / b.long, 0, 1), e = smooth(k, 0, 1), { from: [x, y, z], goes: to } = b, way = Math.atan2(to.x - x, to.y - y);
      b.x = x + (to.x - x) * e; b.y = y + (to.y - y) * e; b.z = z + (to.z - z) * smooth(k, 0, 0.8) + 0.5 * k * (1 - k) * b.long;
      b.yaw += turnTo(b.yaw, k > 0.75 && b.rail ? b.rail.yaw + (b.i % 3 ? 0 : Math.PI) : way) * Math.min(1, dt * 8);
      b.open += (1 - b.open) * Math.min(1, dt * 20); b.power += (0.9 - b.power) * Math.min(1, dt * 14); b.beat += dt * TAU * b.hz * 1.15;
      b.brake += (smooth(k, 0.45, 0.9) - b.brake) * Math.min(1, dt * 10); b.pitch += (0.25 + 0.5 * b.brake - b.pitch) * Math.min(1, dt * 8);
      b.nod *= 1 - Math.min(1, dt * 8); b.turn *= 1 - Math.min(1, dt * 8); b.fan += (0.8 * b.brake - b.fan) * Math.min(1, dt * 8);
      if (k >= 1) Object.assign(b, { does: "lands", since: 0, left: between(0.5, 1) });
      return;
    }
    // Off its feet for whoever is after it.
    if (b.does === "hops") { b.open += (0.8 - b.open) * Math.min(1, dt * 20); b.power = 0.7; b.beat += dt * TAU * 8; const k = clamp(b.since / 0.45, 0, 1), x = b.x + Math.sin(b.yaw) * 1.5 * dt, y = b.y + Math.cos(b.yaw) * 1.5 * dt; if (free(x, y)) { b.x = x; b.y = y; } b.lift = 0.22 * 4 * k * (1 - k); if (k >= 1) { b.lift = 0; b.left = 0; } } else {
      b.lift = 0;
      b.open += (0 - b.open) * Math.min(1, dt * (b.does === "lands" ? 5 : 9));
      b.power += ((b.does === "lands" && b.since < 0.25 ? 0.7 : 0) - b.power) * Math.min(1, dt * 10);
      if (b.open > 0.05) b.beat += dt * TAU * 6;
    }
    if (b.does === "walks") { walking = true; if (goes(b, ...b.to, b.pacing, dt) < 0.06) b.left = 0; }
    else if (b.does === "pecks") {
      // Down with a jab and up again, with a look about between some of them.
      const k = b.left - Math.floor(b.left - 1e-6), was = b.left;
      b.left -= dt * 1.9 * b.keen;
      aim.nod = k > 0.25 && k < 0.75 ? -1.25 : -0.25;
      quick = 22;
      if (Math.ceil(was) !== Math.ceil(b.left) && rnd() < 0.6) { const x = b.x + Math.sin(b.yaw) * 0.05, y = b.y + Math.cos(b.yaw) * 0.05; if (free(x, y)) { b.x = x; b.y = y; b.step += 1.4; } b.yaw += between(-0.35, 0.35); }
    } else if (b.does === "dozes") { aim.down = 1; aim.nod = -0.12; aim.turn = 0; }
    else if (b.does === "preens") { aim.nod = -0.75 + 0.18 * Math.sin(b.since * 13); aim.turn = b.i % 2 ? 2 : -2; }
    else if (b.does === "courts" && b.mate) {
      // Puffed up and turning, and she walks off from it.
      const m = b.mate;
      aim.fan = 0.8; aim.down = 0.15; aim.nod = -0.55 + 0.5 * Math.sin(b.since * 4.2); aim.turn = 0;
      walking = true;
      if (goes(b, m.x - Math.sin(m.yaw) * 0.28, m.y - Math.cos(m.yaw) * 0.28, 0.52, dt) < 0.12) b.yaw += Math.sin(b.since * 2.1) * dt * 5;
      if (m.at !== "green") b.left = 0;
      else if (m.rail) b.left = 0;
      else if (!["walks", "courts", "dozes", "flits"].includes(m.does)) { const [x, y] = [m.x + Math.sin(b.yaw) * 1.3, m.y + Math.cos(b.yaw) * 1.3]; Object.assign(m, { does: "walks", to: free(x, y) ? [x, y] : near(m.knot), left: 5, pacing: 0.42 }); }
    } else if (b.does === "squabbles" && b.mate) {
      const m = b.mate, d = goes(b, m.x, m.y, 1.1, dt);
      walking = true;
      aim.nod = 0.1; aim.fan = 0.4;
      if (b.since > 0.1 && d < 0.26) { b.open = Math.max(b.open, 0.4); if (m.at === "green" && !m.rail && !["hops", "flits"].includes(m.does)) Object.assign(m, { does: "hops", since: 0, left: 1, yaw: Math.atan2(m.x - b.x, m.y - b.y) }); b.left = 0; }
    } else if (b.does === "lands") { aim.nod = 0; aim.down = b.since < 0.2 ? 0.7 : 0; aim.fan = b.since < 0.3 ? 0.7 : 0; }
    if (!walking) b.pace *= 1 - Math.min(1, dt * 9);
    // Everybody stands into a wind, and sits low in their feathers in the wet or the cold.
    if (b.at === "green" && !b.rail && b.windward != null && (b.does === "stands" || b.does === "dozes")) b.yaw += turnTo(b.yaw, b.windward) * Math.min(1, dt * 2);
    aim.down = Math.max(aim.down, walking ? 0.2 * wet : 0.65 * Math.max(wet, air.cold), 0.45 * gale * (0.5 + 0.5 * air.gust));
    if (b.at === "roof") {
      // The last few centimetres to the edge are shuffled.
      const { x, y, z, yaw } = b.perch, k = Math.min(1, dt * 4);
      b.x += (x - b.x) * k; b.y += (y - b.y) * k; b.z += (z - b.z) * Math.min(1, dt * 10);
      b.yaw += turnTo(b.yaw, aim.yaw ?? yaw) * Math.min(1, dt * 2.5);
    } else if (b.rail) { b.x = b.rail.x; b.y = b.rail.y; b.z = b.rail.z; }
    else b.z += (height(b.x, b.y) + (b.lift ?? 0) - b.z) * Math.min(1, dt * 22);
    b.nod += (aim.nod - b.nod) * Math.min(1, dt * quick); b.turn += (aim.turn - b.turn) * Math.min(1, dt * 7); b.fan += (aim.fan - b.fan) * Math.min(1, dt * 5); b.down += (aim.down - b.down) * Math.min(1, dt * 3);
    b.roll *= 1 - Math.min(1, dt * 9); b.pitch *= 1 - Math.min(1, dt * 7); b.brake *= 1 - Math.min(1, dt * 7);
    if (b.left <= 0) { b.since = 0; decide(b); }
  }

  /** Whatever else is in the street, which now and then sets them off and nearly always does not. */
  function hears({ dogs = [], buses = [] }) {
    const fresh = new Set(), by = (list, name, room, odds) => {
      list.forEach(({ id, x, y }, i) => { if (Math.hypot(x - middle[0], y - middle[1]) > room) return; const who = `${name}${id ?? i}`; fresh.add(who); if (!seen.has(who) && where === "green" && state === "down" && rnd() < odds) lift(x, y); });
    };
    by(dogs, "dog", 24, 0.3);
    by(buses, "bus", 17, 0.02);
    seen = fresh;
    if (food.length > chips && where === "green" && state === "down" && rnd() < 0.12) { const b = birds[Math.floor(rnd() * count)]; lift(b.x, b.y); }
    chips = food.length;
  }

  place();
  return {
    birds, events, place, lift,
    get where() { return where; }, get state() { return state; }, get guide() { return guide; }, get middle() { return middle; },
    /**
     * Lets `dt` seconds go by. `late` is whether it is time to roost, which they do on the roof, and `air` the weather, as
     * the other birds are told it in sim/flock.js.
     */
    step(dt, { late = false, air: now = still, ...street } = {}) {
      dt = Math.min(dt, 0.1);
      if (dt <= 0) return;
      time += dt;
      roosting = late;
      air = now;
      gale = clamp((air.wind - 1.5) / 5, 0, 1); wet = clamp((air.rain - 0.1) / 1.5, 0, 1);
      ({ folk = [], food = [], sitter = null } = street);
      for (const k of knots) { if (k.feed) continue; const dx = k.to[0] - k.x, dy = k.to[1] - k.y, d = Math.hypot(dx, dy); if (d < 0.4) k.to = spot(k.paved); else { k.x += (dx / d) * 0.05 * dt; k.y += (dy / d) * 0.05 * dt; } }
      if (state === "down" && !calm) {
        hears(street);
        if (state === "down" && (left -= dt * (late && where === "green" ? 4 : 1 - 0.6 * wet)) <= 0) {
          if (late && where === "roof") left = 60;
          else { const b = birds[Math.floor(rnd() * count)]; lift(b.x, b.y); }
        }
      }
      if (guide) lead(dt);
      sort(state === "down" ? 0.8 : 1.2);
      let down = 0;
      for (const b of birds) {
        if (b.at === "waits" && (b.wait -= dt) <= 0) {
          // A crouch, a clap and straight up, away from whatever it was and towards the open.
          const a = guide.yaw + between(-0.9, 0.9), v = between(1.2, 3);
          Object.assign(b, { at: "air", since: 0, goal: null, rail: null, vx: Math.sin(a) * v, vy: Math.cos(a) * v, vz: between(3.2, 4.8), beat: Math.PI / 2, open: 0.5, power: 1, mate: null, lift: 0 });
        }
        if (b.at === "air") flies(b, dt);
        else if (b.at === "waits") { b.down += ((b.wait < 0.12 ? 0.6 : 0) - b.down) * Math.min(1, dt * 20); b.nod *= 1 - Math.min(1, dt * 14); }
        else { stands(b, dt); down++; }
      }
      if (state === "up" && down === count) { state = "down"; where = guide.goes; guide = null; left = quiet(); }
    },
  };
}
