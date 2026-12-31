import { bustle } from "./routes.js";
import { CRAWL, DRIVES, HOPS, planned as due, RIDES } from "./refuse.js";
import { createSignals } from "./signals.js";

const TICK = 1 / 12, CRUISE = 8.5, WAITS = 7, PATIENCE = 5; // seconds, metres a second, seconds at a stop, and the most that somebody still getting on adds to them
const SLOW = 4.5, SOON = 4, SHUTS = 2.2, QUEUE = 27, FLEET = 30; // the least a bus with time in hand drives at, seconds into its minute that it means to be at a stop, seconds from its doors shutting to its going, metres behind the flag that a second bus lets people off, and how many buses there are to draw
const HURRY = 3, JUMP = 1 / 3, LATE = 45, ROOMY = 250, SMALL = 350, BEFORE = 40, GRACE = 10, HITCH = 0.5, STOPS = 26; // times the real pace from which the clock is hurried, minutes in one step that are a jump, metres out of its place that a bus nobody sees is put right, metres between buses while the clock is hurried, how far off a bus is too small for anybody to miss, metres before a stop that a late bus is moved up to, minutes after its time that a bus may still be on the road, minutes gained that make a hurry and not a page that missed a few frames, and metres to whoever is before or behind that let either stop
const PULL = 1.7, BRAKE = 1.5, JERK = 3.2, LEAN = 2.2; // metres a second a second, how fast either may come on, and the pull to the side in a bend
const HARD = 9, NOSE = { bus: 5.3, car: 2.1 }, HALF = { bus: 1.27, car: 0.93 }, BERTH = 0.75, SHORT = 1.3, HORN = 2.6; // the most a brake can do, metres to the front and to the side of each, how much room somebody on foot gets beside and before one, and seconds until a driver says something
const PATIENT = 14, STAYS = 4; // seconds that a crossing is kept clear for somebody who is standing at it, and that somebody who has come over the road stands there before they are taken to want to go back
const HANGS = { car: 26, bus: 28 }, SHIFTS = { from: 24, to: 11 }, SPARE = 0.5, ROUND = 5, ONCOMING = { car: 60, bus: 115 }; // metres behind the middle of a lorry at work that either stops, over which it moves out before that and in again after it, that it leaves at the side, metres a second at which it goes by, and how far the other side has to be clear
const nose = (v) => (v.lorry ? v.run.size.nose : v.bus ? NOSE.bus : NOSE.car), half = (v) => (v.lorry ? v.run.size.half : v.bus ? HALF.bus : HALF.car);
const FRESH = { speed: 0, pull: 0, wait: 0, held: 0, off: 0, at: null, next: 0, signal: 0, kneels: false, opens: false, hold: false, blocked: false, kept: 0, ended: false, stray: false, skips: false, passes: false, rel: 0, out: 0 };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A point `u` along a list of points as a smooth curve: a uniform cubic B-spline, held at both ends. */
function along(points, u) {
  const n = points.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(u))), f = Math.max(0, Math.min(1, u - i)), at = (k) => points[Math.max(0, Math.min(n, k))];
  const w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
  return at(i).map((_, a) => w[0] * at(i - 1)[a] + w[1] * at(i)[a] + w[2] * at(i + 1)[a] + w[3] * at(i + 2)[a]);
}

/** Where two lanes run together, for every four metres of the second: how far along the first that is. `kind` is 1 there, 2 on the way to where they join or cross, and 0 elsewhere. */
function together(a, b) {
  const at = new Float32Array(b.length).fill(NaN), kind = new Uint8Array(b.length), side = new Float32Array(b.length), way = (p, i) => { const q = p[Math.max(0, i - 1)], r = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(r[0] - q[0], r[1] - q[1]); };
  const spot = b.map(([x, y], j) => {
    let near = Infinity, n = 0;
    const look = (i) => { const d = (a[i][0] - x) ** 2 + (a[i][1] - y) ** 2; if (d < near) { near = d; n = i; } };
    for (let i = 0; i < a.length; i += 5) look(i);
    for (let i = Math.max(0, n - 5), m = n; i <= Math.min(a.length - 1, m + 5); i++) look(i);
    const yaw = way(a, n), dx = x - a[n][0], dy = y - a[n][1], turn = way(b, j) - yaw;
    side[j] = dx * Math.cos(yaw) - dy * Math.sin(yaw);
    return { s: n * 4 + dx * Math.sin(yaw) + dy * Math.cos(yaw), d: Math.sqrt(near), same: Math.cos(turn) > 0.8 };
  });
  spot.forEach(({ s, d, same }, j) => { if (d < 2.4 && same) { at[j] = s; kind[j] = 1; } });
  const lead = (j, s, before, after) => { for (let k = -before; k <= after; k++) if (b[j + k] && !kind[j + k]) { at[j + k] = s + k * 4; kind[j + k] = 2; } };
  for (let j = 1; j < b.length; j++) {
    if (kind[j] === 1 && kind[j - 1] !== 1) lead(j, at[j], 7, 0);
    if (kind[j] !== 1 && kind[j - 1] === 1) lead(j - 1, at[j - 1], 0, 2);
    if (kind[j] !== 1 && kind[j - 1] !== 1 && spot[j].d < 5 && spot[j - 1].d < 5 && side[j] * side[j - 1] < 0) lead(j, spot[j].s, 7, 3);
  }
  return { at, kind };
}

/**
 * Buses and cars, a queue on each lane, every one watching whoever is in front. The rules run twelve times a second; a
 * vehicle is always shown between its last two places, by the time that has gone since. `routes` are points four metres apart, of which cars
 * have the first `roads`, round and round, and buses any; `height` is the road's. Everybody
 * stops for whoever is on foot in the road, and at `crossings`, { a, b, wide } from kerb to kerb, for whoever waits there. `signals` are the
 * sites of sim/signals.js, at whose lines they wait for the green. A lane's `traffic` is what is on it, and `fleet` every car it has by day.
 * `refuse` is createRounds of sim/deliveries.js, or createRefuse of sim/refuse.js for the lorry alone: it has that come in the morning, and a van now and then after it, which are on no lane's list. The rest go round them.
 */
export function createTraffic(routes, height, crossings = [], { roads = routes.length, signals: sites = [], refuse = null } = {}) {
  let born = 0;
  const lanes = routes.map((p, i) => {
    const length = (p.length - 1) * 4, traffic = [];
    if (i < roads) for (let s = 30 + i * 37, k = 0; s < length - 20; s += 95 + hash(i, k) * 90, k++) if (k % 3) traffic.push({ ...FRESH, id: born++, way: i, s, was: s, bus: false, paint: hash(i, k + 50) });
    // The scan's road is rough to the centimetre, so what drives on it takes the height of a few metres at a time.
    const line = p.map(([x, y]) => [x, y, height(x, y)]), level = line.map(([x, y], n) => [x, y, [-1, 0, 1].reduce((sum, k) => sum + (line[n + k] ?? line[n])[2], 0) / 3]);
    // How fast each point may be taken: slower where the road turns, over the eight metres either side.
    const head = (n) => { const [a, b] = [line[Math.max(0, n)], line[Math.min(line.length - 1, n + 2)]]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
    const calm = line.map((_, n) => { const d = head(n) - head(n - 2); return Math.max(2.5, Math.min(CRUISE, Math.sqrt((LEAN * 8) / Math.max(0.01, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))))))); });
    return { way: i, length, traffic, fleet: [...traffic], level, calm };
  });
  const shared = lanes.map((b, j) => lanes.slice(0, j).map((a) => together(a.level, b.level)));
  const on = (lane, s) => along(lane.level, s / 4);
  /** How far a vehicle keeps to the left of its lane, `s` metres along: a bus all the way at a stop of its own, over the twenty metres before it, and whoever goes round the lorry to the other side. */
  function aside(v, s) {
    if (v.lorry) return refuse.aside(v.run, s);
    let most = 0, out = 0;
    if (v.passes) { const x = -(v.rel + v.s - s - (1 - late / TICK) * (lorry.s - lorry.was)); out = v.out * (x < 0 ? ease((x + SHIFTS.from) / (SHIFTS.from - SHIFTS.to)) : 1 - ease((x - SHIFTS.to) / (SHIFTS.from - SHIFTS.to))); }
    if (v.calls) for (const c of [v.calls[v.next - 1], v.calls[v.next]]) if (c?.kerb) { const k = Math.max(0, 1 - Math.abs(s - c.s) / (s < c.s ? 26 : 22)); most = Math.max(most, c.kerb * Math.min(1, 1.25 * k * k * (3 - 2 * k))); }
    return most - out;
  }
  /** Where a vehicle's axle is at a point of its lane. */
  function kept(lane, v, s) {
    const p = on(lane, s), inward = aside(v, s);
    if (!inward) return p;
    const [ax, ay] = on(lane, s - 0.5), [bx, by] = on(lane, s + 0.5), l = Math.hypot(bx - ax, by - ay) || 1;
    return [p[0] - ((by - ay) / l) * inward, p[1] + ((bx - ax) / l) * inward, p[2]];
  }
  /** The most speed that still stops within `left` metres at an easy brake, dying away over the last of them. */
  const within = (left, ahead = 0) => Math.min(Math.max(0, left) * 0.7, Math.sqrt(ahead ** 2 + 2 * BRAKE * Math.max(0, left)));
  let foot = null, stood = 0, waits = 0, others = []; // whoever is on foot, how long they have been at a crossing with stripes and at one with lights, and everybody else who is crossing
  const heard = [];
  /** How far along a lane a place is, and how far to the left of it. */
  function whereOn(lane, x, y, reach = 30) {
    let near = Infinity, n = 0;
    lane.level.forEach(([u, v], i) => { const d = (u - x) ** 2 + (v - y) ** 2; if (d < near) { near = d; n = i; } });
    if (near > reach ** 2) return null;
    const [ax, ay] = lane.level[Math.max(0, n - 1)], [bx, by] = lane.level[Math.min(lane.level.length - 1, n + 1)], l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, [mx, my] = on(lane, n * 4);
    return { s: n * 4 + (x - mx) * dx + (y - my) * dy, left: (y - my) * dx - (x - mx) * dy };
  }
  const signals = createSignals(sites);
  /** The lines to stop at on each lane: `stops`, { s, site, stage }, at the lights, and `lines` before the crossings with stripes that are in use. */
  for (const lane of lanes) lane.lines = [];
  for (const lane of lanes) lane.stops = signals.sites.flatMap((site) => site.lines.flatMap(([x, y, f, stage]) => {
    const p = whereOn(lane, x, y, 6);
    if (!p || Math.abs(p.left) > 2) return [];
    const [ax, ay] = on(lane, p.s - 1), [bx, by] = on(lane, p.s + 1), turn = Math.atan2(bx - ax, by - ay) - (f * Math.PI) / 180;
    return Math.cos(turn) > 0.7 ? [{ s: p.s, site, stage }] : [];
  })).sort((a, b) => a.s - b.s);
  /** The seconds until a bus is at a line of a site that has the green, and until one is at a line that has not. */
  function coming(site) {
    const soon = [Infinity, Infinity];
    for (const lane of lanes) for (const stop of lane.stops) if (stop.site === site) for (const v of lane.traffic) if (v.bus && v.at === null) {
      const left = stop.s - v.s - NOSE.bus, t = left / Math.max(4, v.speed), k = site.now === stop.stage ? 0 : 1;
      if (left > -1 && left < 90 && !v.calls.some((c, i) => i >= v.next && c.s < stop.s)) soon[k] = Math.min(soon[k], t);
    }
    return soon;
  }
  /** The crossing somebody is on, or is standing at the end of. */
  function crossingAt(x, y) {
    return crossings.find(({ a, b, wide }) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, u = (x - a[0]) * dx + (y - a[1]) * dy, v = Math.abs((x - a[0]) * dy - (y - a[1]) * dx); return v < wide / 2 + 0.6 && u > -1.6 && u < l + 1.6; }) ?? null;
  }
  /** What a vehicle does about whoever is on foot: how fast it may go at most. */
  function heeds(lane, v) {
    const front = nose(v), side = half(v);
    let want = CRUISE;
    v.blocked = false;
    const at = foot && lane.foot;
    if (at) {
      const left = at.s - v.s - front, off = Math.abs(at.left - aside(v, at.s));
      if (left > -front && off < side + BERTH) { want = Math.min(want, left < SHORT + 0.15 ? 0 : within(left - SHORT)); v.blocked = left < 6; }
    }
    const stopAt = (s) => { const left = s - v.s - front; if (left > -0.6 && left > (v.speed ** 2) / (2 * BRAKE * 2.2) - 1) want = Math.min(want, left < 0.2 ? 0 : within(left)); };
    for (const s of lane.lines) stopAt(s);
    for (const { s, site, stage } of lane.stops) if (s > v.s && s < v.s + 60 && signals.light(site, stage) !== "green") stopAt(s);
    return want;
  }
  function look() {
    if (foot) for (const lane of lanes) { const p = whereOn(lane, foot.x, foot.y); lane.foot = p && Math.abs(p.left) < 6 ? p : null; }
    // Somebody who stands at the lights for a moment while the figure is red has pushed the button, and one who is still in the road is waited for. Whoever has just come over is taken to be going on, unless they stay.
    const at = foot && signals.at(foot.x, foot.y), over = ({ walk, u }) => u > 0.3 && u < walk.long - 0.3;
    waits = !at ? 0 : over(at) ? -STAYS : waits + TICK;
    for (const [way, asks] of [[at, waits > 0.8], ...others.map((o) => [signals.at(o.x, o.y), o.waits])]) if (way) {
      if (over(way)) signals.hold(way.site); else if (asks && signals.walk(way.site, way.walk).man === "red") signals.ask(way.site);
    }
    const own = foot && crossingAt(foot.x, foot.y), inRoad = lanes.some((lane) => lane.foot && Math.abs(lane.foot.left) < 1.6), used = new Set(others.map((o) => crossingAt(o.x, o.y)));
    stood = own ? stood + TICK : 0;
    if (own && stood > 0.8 && (inRoad || stood < PATIENT)) used.add(own);
    used.delete(null);
    for (const lane of lanes) lane.lines = [...used].flatMap(({ a, b, wide }) => { const p = whereOn(lane, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 2); return p ? [p.s - wide / 2 - 1.4] : []; });
  }
  /** How far `o` is in front of `v`, by the lane they share, or nothing if they do not meet. Whoever still has to join a lane counts by how far off that is, and not at all while it stands. */
  function ahead(v, o) {
    if (v.way === o.way) { const d = o.s - v.s; return !v.bus && d < 0 && !o.bus ? d + lanes[v.way].length : !v.bus && d < -99 ? d + lanes[v.way].length : d; }
    const [low, high] = v.way < o.way ? [v, o] : [o, v], { at, kind } = shared[high.way][low.way], u = high.s / 4, n = Math.floor(u), f = u - n;
    if (!kind[n] || !(n + 1 < kind.length) || !kind[n + 1] || Math.abs(at[n + 1] - at[n] - 4) > 3) return null;
    if ((kind[n] === 2 || kind[n + 1] === 2) && o.speed < 0.3) return null;
    const d = (at[n] + (at[n + 1] - at[n]) * f - low.s) * (low === v ? 1 : -1);
    return d === 0 ? low.way - high.way : d;
  }
  const all = [], room = (v, o) => (o.lorry ? (v.bus ? 13 : 10) + ((v.bus ? HANGS.bus : HANGS.car) - (v.bus ? 13 : 10)) * o.slow : (o.bus ? 8.2 : 5) + (v.bus || v.lorry ? 6 : 3));
  /** Whoever is next in front, as { o, gap }. */
  function next(v) {
    let o = null, gap = Infinity;
    for (const other of all) { if (other === v || (other.lorry && v.passes)) continue; const d = ahead(v, other); if (d !== null && d > 0 && d < 200 && d - room(v, other) < gap) { gap = d - room(v, other); o = other; } }
    return { o, gap };
  }
  /** The seconds a bus has until it means to be at its next stop, or nothing if it goes by no timetable. */
  const spare = (v, c) => (hurried || v.stray ? null : (v.journey.at + c.on - minute) * 60 + SOON);
  /** How fast a bus may go for its next stop, and what it does there. */
  function serve(v, want, front) {
    while (v.at === null && v.calls[v.next]?.s < v.s - 1) v.next++;
    const c = v.calls[v.next], left = c ? c.s - v.s : 1e9, last = v.calls[v.next - 1];
    if (c) {
      const time = spare(v, c);
      if (time !== null && left > 1) want = Math.min(want, Math.max(SLOW, time > 5 ? left / (time - 4) : CRUISE));
      if (left > -1 && left < 60) want = Math.min(want, left < 0.25 ? 0 : within(left) + 0.08);
      const second = left < QUEUE && front.o?.bus && front.gap < 2.5 && front.o.at === c.stop;
      if (v.at !== c.stop && left > -1 && (left < 0.25 || second) && v.speed < 0.1) Object.assign(v, { at: c.stop, wait: 0, held: 0, off: 0 });
      if (v.at === c.stop) {
        want = 0;
        v.wait += TICK;
        // It waits for its minute, and for whoever is still getting on, within reason, and shuts its doors before it goes.
        if (v.off || (v.wait > WAITS - SHUTS && !(time > SHUTS))) { if (!v.off && v.hold && v.held < PATIENCE) v.held += TICK; else v.off += TICK; }
        if (v.off > SHUTS) { v.next++; v.at = null; v.wait = v.held = v.off = 0; }
      }
    }
    const there = v.at !== null;
    v.kneels = there && v.wait > 0.3 && v.off < SHUTS - 1; v.opens = there && v.wait > 0.9 && v.off < SHUTS - 1.7;
    v.signal = there ? (v.off > SHUTS - 1.6 ? 1 : -1) : last && v.s - last.s < 9 ? 1 : left < 34 ? -1 : 0;
    return want;
  }
  // --- the lorry
  let lorry = null, lorries = 0;
  const gone = new Set(), ease = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
  /** Where a lane goes at a point of it. */
  const heading = (lane, s) => { const [ax, ay] = on(lane, s - 1), [bx, by] = on(lane, s + 1); return Math.atan2(bx - ax, by - ay); };
  /** Whether a vehicle `d` metres behind the lorry may set out round it: how far to the right it has to go, or nothing. */
  function round(v, d) {
    const lane = lanes[v.way], own = lanes[lorry.way], [x, y] = on(own, lorry.s), yaw = heading(own, lorry.s), e = Math.sin(yaw), n = Math.cos(yaw), to = v.s + d;
    // Its whole side has to be cleared, on a road that may bend.
    const [mx, my] = kept(own, lorry, lorry.s), lefts = [-10, -6, 0, 6, 10].map((u) => whereOn(lane, mx + e * u, my + n * u)?.left ?? 0), out = half(lorry) + SPARE + half(v) - Math.min(...lefts);
    if (lane.lines.some((s) => s > v.s && s < to + 26) || lane.stops.some(({ s, site, stage }) => s > v.s && s < to + 26 && signals.light(site, stage) !== "green")) return null;
    if (v.bus && v.calls[v.next]?.s < to + 24) return null;
    if (foot && lane.foot && Math.abs(lane.foot.s - to) < 28) return null;
    for (const o of all) {
      if (o === v || o === lorry) continue;
      const p = on(lanes[o.way], o.s), u = (p[0] - x) * e + (p[1] - y) * n, right = (p[0] - x) * n - (p[1] - y) * e;
      if (u < -d - 5 || u > (o.bus ? ONCOMING.bus : ONCOMING.car) || Math.abs(right) > 9) continue;
      if (Math.cos(heading(lanes[o.way], o.s) - yaw) < 0) { if (out + half(v) + 0.35 > right - half(o)) return null; }
      else if (u > 4 && u < 28 && o.speed < 2) return null;
    }
    return out;
  }
  /** What a vehicle does about it: when it goes round, and how fast it may. */
  function goesRound(v, want) {
    if (!lorry) { v.passes = false; return want; }
    if (v.passes) { if (v.rel < -SHIFTS.from - 3) v.passes = false; return Math.min(want, ROUND); }
    const d = lorry.slow > 0.9 ? ahead(v, lorry) : null, axle = v.bus ? 2.8 : 1.3;
    if (d === null || d < SHIFTS.from + axle || d > SHIFTS.from + axle + 11) return want;
    const out = round(v, d);
    if (out !== null) Object.assign(v, { passes: true, rel: d, out });
    return want;
  }
  /** Has it come when it is due, and be where it should be if nobody sees that it is not. */
  function sendLorry(jumped = false) {
    const run = refuse && minute !== null ? refuse.due(minute) : null;
    if (jumped) { lorry = null; gone.clear(); }
    if (lorry && (lorry.ended || (run?.id !== lorry.run.id && unseen(lorry.way, lorry.s)))) { gone.add(lorry.run.id); lorry = null; }
    if (!run || gone.has(run.id) || (lorry && lorry.run.id !== run.id)) return;
    const at = due(run, minute), put = () => Object.assign(lorry, { s: at.s, was: at.s, next: at.next, speed: 0, pull: 0, slow: at.next < run.calls.length ? 1 : 0, at: null, busy: false });
    if (lorry) { if (Math.abs(at.s - lorry.s) > LATE && at.next >= lorry.next && !lorry.busy && !all.some((v) => v.passes) && unseen(run.way, lorry.s) && unseen(run.way, at.s) && clear(run.way, at.s, HANGS.bus, lorry)) put(); return; }
    // One that found no room when it was due comes in where the road begins, and runs late.
    if (!jumped && !(unseen(run.way, at.s) && clear(run.way, at.s, HANGS.bus))) { if (at.next || !clear(run.way, 0, HANGS.bus)) return; Object.assign(at, { s: 0 }); }
    lorry = { ...FRESH, id: 9000 + lorries++, lorry: true, bus: false, way: run.way, run, next: 0, slow: 0 };
    put();
    if (at.next === 0) lorry.speed = DRIVES;
  }
  /** How fast it may go for the heaps it has to stop at. It stays while the two are `busy`, and while anybody goes round it. */
  function collects(want) {
    const { run } = lorry, call = run.calls[lorry.next], last = run.calls[lorry.next - 1], left = call ? call.s - lorry.s : Infinity, passed = all.some((v) => v.passes), behind = call && minute - run.add > call.at;
    lorry.slow = Math.max(0, Math.min(1, lorry.slow + (call && left < 70 ? TICK : -TICK) / 5));
    if (!call) return passed ? 0 : Math.min(want, DRIVES);
    if (last && lorry.at === null && !run.van) want = Math.min(want, call.s - last.s > RIDES || behind ? HOPS : CRAWL);
    if (left < 60) want = Math.min(want, left < 0.25 ? 0 : within(left) + 0.08);
    if (left < 0.4 && lorry.speed < 0.1 && lorry.at === null) Object.assign(lorry, { at: lorry.next, wait: 0 });
    if (lorry.at !== null) {
      lorry.wait += TICK;
      if ((hurried || minute - run.add >= call.leaves) && lorry.wait > 5 && !passed && !(lorry.busy && lorry.wait < (run.van ? 400 : 90))) { lorry.next++; lorry.at = null; }
      return 0;
    }
    return passed ? 0 : want;
  }
  function tick() {
    look();
    signals.tick(TICK, coming);
    all.length = 0;
    for (const lane of lanes) all.push(...lane.traffic);
    if (lorry) all.push(lorry);
    const moved = lorry?.s;
    for (const lane of lanes) for (const v of lorry?.way === lane.way ? [lorry, ...lane.traffic] : lane.traffic) {
      const front = next(v);
      let want = Math.min(CRUISE, front.o ? within(front.gap, front.o.speed) : CRUISE);
      for (let k = 0; k < 7; k++) { const n = Math.floor(v.s / 4) + k, limit = lane.calm[n]; if (limit < CRUISE) want = Math.min(want, Math.sqrt(limit ** 2 + 2 * BRAKE * Math.max(0, n * 4 - v.s))); }
      const heed = heeds(lane, v);
      want = Math.min(want, heed);
      // Whoever has been kept waiting by somebody in the road, and could be let past, mentions it.
      v.kept = v.blocked && v.speed < 0.3 && !lane.lines.length ? (v.kept ?? 0) + TICK : 0;
      if (v.kept > HORN) { v.kept = -4 - 5 * hash(v.s, 7); heard.push({ type: "horn", v }); }
      if (v.lorry) want = collects(want); else if (refuse) want = goesRound(v, want);
      if (v.bus) want = serve(v, want, front);
      const urgent = heed < v.speed - 0.4, pull = Math.max(urgent ? -HARD : -BRAKE * 2.5, Math.min(PULL, (want - v.speed) * (urgent ? 6 : 2.2))), most = urgent ? HARD : JERK * TICK * (pull < v.pull ? 2.5 : 1);
      v.pull += Math.max(-most, Math.min(most, pull - v.pull));
      v.speed = Math.max(0, v.speed + v.pull * TICK);
      if (v.speed === 0) v.pull = Math.max(0, v.pull);
      v.was = v.s;
      v.s += v.speed * TICK;
      if (v.s >= lane.length) { v.ended = true; if (!v.bus && !v.lorry) { v.s -= lane.length; v.was -= lane.length; } }
    }
    if (lorry) for (const v of all) if (v.passes) v.rel += lorry.s - moved - v.speed * TICK;
    for (const lane of lanes) turnOver(lane);
    if ((since += 1) % 6 === 0) dispatch();
  }
  let late = 0, minute = null, checked = 0, since = 0;
  const wants = (lane) => { const { cars } = bustle(timetable ? timetable.clock(minute) : minute); return Math.min(lane.fleet.length, Math.max(1, Math.round(lane.fleet.length * cars))); };
  const remove = (v) => { const { traffic } = lanes[v.way]; traffic.splice(traffic.indexOf(v), 1); if (v.bus) { been.add(v.journey.id); v.journey = v.calls = null; idle.push(v); } };
  /** At the end of its lane, far outside the map, a car that is no longer wanted at this hour stays away, one that is wanted again comes back, and a bus has gone. */
  function turnOver(lane) {
    const { traffic, length, fleet } = lane;
    for (const v of traffic.filter((o) => o.ended)) { v.ended = false; if (v.bus || (minute !== null && traffic.reduce((n, o) => n + !o.bus, 0) > wants(lane))) remove(v); }
    if (minute === null || !fleet.length) return;
    const cars = traffic.filter((o) => !o.bus);
    if (cars.length >= wants(lane) || cars.some((v) => v.s > length - 40)) return;
    const v = fleet.find((o) => !cars.includes(o));
    if (!clear(lane.way, 0, 40)) return;
    traffic.push(Object.assign(v, FRESH, { s: 0, was: 0, speed: CRUISE }));
  }

  // --- the buses
  const pool = Array.from({ length: FLEET }, (_, i) => ({ ...FRESH, id: born++, way: 0, bus: true, paint: hash(3, i), journey: null, calls: null })), idle = [...pool];
  // `been` are the journeys that are over, and `steady` the minute from which every bus sets out by the clock and serves all of its stops.
  const been = new Set();
  let timetable = null, ways = [], hurried = false, began = 0, sent = 0, steady = 0, hidden = () => false, told = null;
  /** Whether nobody is within `far` metres of a place on a lane. */
  const clear = (way, s, far, but = null) => { const v = { way, s, bus: true, speed: 0 }; return [...lanes.flatMap((lane) => lane.traffic), ...(lorry ? [lorry] : [])].every((o) => { if (o === but) return true; const d = ahead(v, { ...o, speed: 9 }); return d === null || Math.abs(d) > (o.lorry ? Math.max(far, HANGS.bus) : far); }); };
  const START = { s: 0, next: 0, at: null, wait: 0 };
  /**
   * Where each kind of journey is by the second, counted from the minute of its first stop: { from, to, leaves, s, going } over stretches between which it goes evenly.
   * A bus is at a stop from soon after its minute begins, for as long as it takes, and drives as fast as gets it to the next in time.
   */
  function plan(calls, length) {
    const out = [];
    let leaves = 0;
    calls.forEach((c, i) => {
      const last = calls[i - 1], due = c.on * 60 + SOON, arrives = last ? Math.max(Math.min(due, leaves + (c.s - last.s) / SLOW), leaves + (c.s - last.s) / (CRUISE - 0.7) + 4) : due;
      if (last) out.push([leaves, last.s, i, null]);
      out.push([arrives, c.s, i, c.stop]);
      leaves = Math.max(due, arrives) + WAITS;
    });
    const run = (d) => d / (CRUISE - 0.7) + 2, first = out[0], end = calls.at(-1);
    out.unshift([first[0] - run(first[1]), 0, 0, null]);
    out.push([leaves, end.s, calls.length, null], [leaves + run(length - end.s), length, calls.length, null]);
    return out;
  }
  /** Where a journey is by the timetable: { s, next, at, wait }, or nothing if it is not on the road. */
  function planned(journey) {
    const { points } = ways[journey.route], sec = (minute - journey.at) * 60, i = points.findIndex(([t]) => t > sec);
    if (i <= 0) return null;
    const [t0, s0, next, at] = points[i - 1], [t1, s1] = points[i];
    return { s: s0 + ((s1 - s0) * (sec - t0)) / (t1 - t0), next, at, wait: at === null ? 0 : sec - t0 };
  }
  function enter(journey, { s, next, at, wait }, speed) {
    const v = idle.pop();
    if (!v) return null;
    const { way, calls } = ways[journey.route];
    Object.assign(v, FRESH, { way, s, next, at, wait, speed: at === null ? Math.min(speed, within((calls[next]?.s ?? 1e9) - s)) : 0, journey, calls, route: journey.route });
    v.was = s - v.speed * TICK;
    lanes[v.way].traffic.push(v);
    return v;
  }
  const running = () => timetable.between(minute - ways.longest, minute + ways.lead).map((journey) => ({ journey, at: planned(journey) })).filter(({ at }) => at);
  const setsOut = ({ route, at }) => at + ways[route].points[0][0] / 60;
  const unseen = (way, s) => s < 30 || s > lanes[way].length - 30 || hidden(spot(lanes[way], s), SMALL);
  const spot = (lane, s) => { const [x, y, z] = on(lane, s); return { x, y, z }; };
  /** Puts every bus where the timetable has it, and whatever would be under one out of its way. */
  function place() {
    for (const lane of lanes) for (const v of lane.traffic.filter((o) => o.bus)) remove(v);
    been.clear();
    steady = minute;
    sendLorry(true);
    for (const { journey, at } of running().sort((a, b) => b.at.s - a.at.s)) {
      const { way } = ways[journey.route];
      // One that has another where it should be stands behind it.
      let s = at.s;
      while (s > 0 && [...lanes.flatMap((lane) => lane.traffic), ...(lorry ? [lorry] : [])].some((o) => { if (!o.bus && !o.lorry) return false; const d = ahead({ way, s, bus: true, speed: 9 }, { ...o, speed: 9 }); return d !== null && Math.abs(d) < (o.lorry ? HANGS.bus : 15); })) s -= 1;
      if (s > 0) enter(journey, s === at.s ? at : { ...at, s, at: null, wait: 0 }, s === at.s ? CRUISE * 0.8 : 0);
    }
    for (const lane of lanes) for (const v of lane.traffic.filter((o) => !o.bus)) {
      let turns = 0;
      while (!clear(lane.way, v.s, 16, v) && turns++ < 300) v.s = v.was = (v.s + lane.length - 7) % lane.length;
      if (turns >= 300) remove(v);
    }
  }
  /** Twice a second: has whatever is due set out, and puts right what has gone wrong where nobody sees it. */
  function dispatch() {
    if (!timetable || minute === null) return;
    sendLorry();
    if (hurried) {
      // A bus is left out sooner than made up, or run into the one before it.
      for (const journey of timetable.between(sent, minute + ways.lead)) { const { way } = ways[journey.route], sets = setsOut(journey); if (sets > sent && sets <= minute && clear(way, 0, ROOMY)) enter(journey, START, CRUISE); }
      sent = minute;
      return;
    }
    const due = new Map();
    for (const journey of timetable.between(minute - ways.longest - GRACE, minute + ways.lead)) if (!been.has(journey.id) && setsOut(journey) <= minute) { const { way, calls } = ways[journey.route]; due.set(journey.id, { journey, at: planned(journey) ?? { s: lanes[way].length, next: calls.length, at: null, wait: 0 } }); }
    for (const lane of lanes) for (const v of lane.traffic.filter((o) => o.bus)) {
      const one = due.get(v.journey.id);
      due.delete(v.journey.id);
      v.stray = !one && v.next < v.calls.length;
      if (v.stray) { if (unseen(v.way, v.s)) remove(v); continue; }
      if (!one || one.at.s - v.s <= LATE) { v.skips = false; continue; }
      // Unless the clock was hurried past them, it is moved up no further than the next stop it has to serve.
      const { at } = one, to = v.skips || at.next <= v.next ? at : { s: v.calls[v.next].s - BEFORE, next: v.next, at: null, wait: 0 };
      if (to.s - v.s > LATE && unseen(v.way, v.s) && unseen(v.way, to.s) && clear(v.way, to.s, STOPS, v)) Object.assign(v, to, { was: to.s, off: 0, speed: 0, pull: 0 });
    }
    // One that found no room when it was due comes in where the road begins, and runs late.
    for (const { journey, at } of due.values()) {
      const { way, calls } = ways[journey.route], whole = setsOut(journey) > steady || at.next === 0;
      if (at.next < calls.length && (!whole || at.next === 0) && unseen(way, at.s) && clear(way, at.s, STOPS)) enter(journey, at, CRUISE);
      else if (whole && clear(way, 0, STOPS)) enter(journey, START, CRUISE);
    }
  }
  return {
    lanes, on, pool,
    /** How far along a lane the place nearest to one is, and how far to the left of it. */
    along: (lane, x, y) => whereOn(lane, x, y, Infinity),
    /** Gives the street its buses: a timetable from sim/buses.js, and where they stop, from sim/stops.js. */
    serve(table, halts) {
      timetable = table;
      ways = table.routes.map(({ lane, calls }) => { const list = calls.map(([stop, on]) => ({ stop, on, ...halts[stop].at[lane] })); return { way: lane, calls: list, points: plan(list, lanes[lane].length) }; });
      ways.longest = Math.max(...ways.map(({ points }) => points.at(-1)[0])) / 60 + 1; ways.lead = Math.max(...ways.map(({ points }) => -points[0][0])) / 60 + 1;
      minute = null;
    },
    /**
     * Tells the street the time, in minutes after the midnight before the afternoon. A car too many for it goes at the end of its lane, or before that where `nobody(place, reach)` says that
     * it cannot be seen, or is further than `reach` metres off. When the time has jumped, as it has on a new page, the street is as it would be by then.
     */
    clock(t, nobody = () => false) {
      const jumped = told === null || minute === null || Math.abs(t - minute) > 60;
      hidden = nobody;
      if (jumped) { minute = t; late = 0; }
      told = t;
      if (!jumped && (checked += 1) % 30) return;
      for (const lane of lanes) {
        const list = lane.traffic.filter((v) => !v.bus), extra = list.length - wants(lane), stays = new Set(list.filter((_, i) => Math.floor(((i + 1) * (list.length - extra)) / list.length) > Math.floor((i * (list.length - extra)) / list.length)));
        let gone = 0;
        for (const v of list) if (gone < extra && (jumped ? !stays.has(v) : hidden(this.place(lane, v)))) { remove(v); gone++; }
      }
      if (jumped && timetable) { hurried = false; place(); }
    },
    signals,
    /** The lorry, while it is on the road: { way, s, speed, at, next, run, busy, slow }. */
    get lorry() { return lorry?.run.van ? null : lorry; },
    /** The van that is on the road, if one is, in the same way. */
    get van() { return lorry?.run.van ? lorry : null; },
    /** Tells the drivers who is on foot: { x, y }, or nobody. */
    see(who) { foot = who; if (!who) { stood = waits = 0; for (const lane of lanes) { lane.foot = null; lane.lines = []; } } },
    /** Tells them who else is at a crossing or on it: { x, y, waits }, with whether they are still waiting to go over. */
    meet(list) { others = list; },
    /** The crossing with stripes that a place is on or at the end of. */
    crossingAt,
    /** Whether the figure is green at the crossing that whoever is on foot is by. */
    get goes() { const way = foot && signals.at(foot.x, foot.y, 4); return !!way && signals.walk(way.site, way.walk).man === "green"; },
    /** Whether the road is being kept clear at a crossing that has no lights. */
    get clear() { return lanes.some((lane) => lane.lines.length); },
    /** What has been heard of them since it was last asked. */
    heard: () => heard.splice(0),
    /**
     * Every vehicle within `far` metres of a place, as shapes for sim/walk.js. One that is moving is as much longer in front as it
     * needs to stop, so that nobody steps out where it could not.
     */
    shapes(x, y, far = 30) {
      return lanes.flatMap((lane) => (lorry?.way === lane.way ? [...lane.traffic, lorry] : lane.traffic).flatMap((v) => {
        const p = this.place(lane, v);
        if (Math.hypot(p.x - x, p.y - y) > far) return [];
        const more = v.speed > 0.3 ? 0.4 + v.speed ** 2 / (2 * HARD * 0.8) : 0, long = nose(v) * 2, body = { x: p.x, y: p.y, f: (p.yaw * 180) / Math.PI, w: half(v) * 2, d: long };
        return more ? [body, { ...body, x: p.x + Math.sin(p.yaw) * (long + more) / 2, y: p.y + Math.cos(p.yaw) * (long + more) / 2, d: more }] : [body];
      }));
    },
    /**
     * Lets `seconds` go by. After a long gap, as when the page was hidden, the street carries on from where it was. Buses go by the clock while it keeps real time. While it
     * is hurried they drive as fast as they can, and once it is not, each goes to where it should be as soon as nobody sees it. If the clock has jumped, they jump with it.
     */
    advance(seconds) {
      if (told !== null && minute !== null && told !== minute) {
        const gone = (told - minute) * 60;
        if (timetable && (gone < -0.5 || (told - minute > JUMP && gone > 400 * seconds))) { minute = told; hurried = false; place(); }
        else if (seconds > 0) { const pace = gone / seconds; if (pace > HURRY) { if (!hurried) began = sent = minute; hurried = true; } else if (hurried) { hurried = false; if (minute - began > HITCH) { steady = minute; for (const v of pool) v.skips = true; } } }
        minute = told;
      }
      for (late += Math.min(0.5, Math.max(0, seconds)); late >= TICK; late -= TICK) tick();
    },
    /** Where a vehicle is shown: { x, y, z, yaw clockwise from north, slope, s along the lane, and how far its front wheels `steer` }. Its heading is that of its two axles. */
    place(lane, v) {
      const axle = v.lorry ? v.run.size.axle : v.bus ? 2.8 : 1.3, s = Math.max(axle, Math.min(lane.length - axle, v.was + (v.s - v.was) * (late / TICK))), [ax, ay, az] = kept(lane, v, s - axle), [bx, by, bz] = kept(lane, v, s + axle), [cx, cy] = kept(lane, v, Math.min(lane.length, s + axle + 1)), yaw = Math.atan2(bx - ax, by - ay), way = Math.atan2(cx - bx, cy - by) - yaw;
      return { s, x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2, yaw, slope: Math.atan2(bz - az, axle * 2), steer: Math.atan2(Math.sin(way), Math.cos(way)) };
    },
  };
}
