import { bustle, running } from "./routes.js";

const TICK = 1 / 12, CRUISE = 8.5, WAITS = 7, PATIENCE = 5; // seconds, metres a second, seconds at a stop, and the most it adds to them
const PULL = 1.7, BRAKE = 1.5, JERK = 3.2, LEAN = 2.2; // metres a second a second, how fast either may come on, and the pull to the side in a bend
const HARD = 9, NOSE = { bus: 5.3, car: 2.1 }, HALF = { bus: 1.27, car: 0.93 }, BERTH = 0.75, SHORT = 1.3, HORN = 2.6; // the most a brake can do, metres to the front and to the side of each, how much room somebody on foot gets beside and before one, and seconds until a driver says something
const PATIENT = 14; // seconds that a crossing is kept clear for somebody who is standing at it
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A point `u` along a list of points as a smooth curve: a uniform cubic B-spline, held at both ends. */
function along(points, u) {
  const n = points.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(u))), f = Math.max(0, Math.min(1, u - i)), at = (k) => points[Math.max(0, Math.min(n, k))];
  const w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
  return at(i).map((_, a) => w[0] * at(i - 1)[a] + w[1] * at(i)[a] + w[2] * at(i + 1)[a] + w[3] * at(i + 2)[a]);
}

/**
 * Buses and cars, a queue on each lane, every one watching the one in front. The rules run twelve times a second; a
 * vehicle is always shown between its last two places, by the time that has gone since. It lives in real seconds, so
 * nothing that hurries the afternoon hurries the street. `routes` are points four metres apart, `height` the road's. Everybody
 * stops for whoever is on foot in the road, and at `crossings`, { a, b, wide } from kerb to kerb, for whoever waits there.
 * A lane's `traffic` is what is on it, in the order it goes in, and `fleet` everything it has by day.
 */
export function createTraffic(routes, height, crossings = []) {
  const lanes = routes.map((p, i) => {
    const length = (p.length - 1) * 4, traffic = [];
    for (let s = 30 + i * 37, k = 0; s < length - 20; s += 95 + hash(i, k) * 90, k++) traffic.push({ id: k, way: i, route: ((k / 3) * 2 + i) % 5, s, was: s, bus: k % 3 === 0, speed: 0, pull: 0, wait: 0, done: false, paint: hash(i, k + 50), signal: 0, kneels: false, opens: false, hold: false, held: 0 });
    // The scan's road is rough to the centimetre, so what drives on it takes the height of a few metres at a time.
    const line = p.map(([x, y]) => [x, y, height(x, y)]), level = line.map(([x, y], n) => [x, y, [-1, 0, 1].reduce((sum, k) => sum + (line[n + k] ?? line[n])[2], 0) / 3]);
    // How fast each point may be taken: slower where the road turns, over the eight metres either side.
    const head = (n) => { const [a, b] = [line[Math.max(0, n)], line[Math.min(line.length - 1, n + 2)]]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
    const calm = line.map((_, n) => { const d = head(n) - head(n - 2); return Math.max(2.5, Math.min(CRUISE, Math.sqrt((LEAN * 8) / Math.max(0.01, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))))))); });
    return { length, traffic, fleet: [...traffic], stop: null, kerb: 0, level, calm };
  });
  const on = (lane, s) => along(lane.level, s / 4);
  /** How far a bus has pulled in to the left, `s` metres along: all the way at the stop, over the twenty metres before it. */
  const aside = (lane, v, s) => { if (!v.bus || lane.stop === null || !lane.kerb) return 0; const k = Math.max(0, 1 - Math.abs(s - lane.stop) / (s < lane.stop ? 26 : 22)); return lane.kerb * Math.min(1, 1.25 * k * k * (3 - 2 * k)); };
  /** Where a vehicle's axle is at a point of its lane. */
  function kept(lane, v, s) {
    const p = on(lane, s), inward = aside(lane, v, s);
    if (!inward) return p;
    const [ax, ay] = on(lane, s - 0.5), [bx, by] = on(lane, s + 0.5), l = Math.hypot(bx - ax, by - ay) || 1;
    return [p[0] - ((by - ay) / l) * inward, p[1] + ((bx - ax) / l) * inward, p[2]];
  }
  /** The most speed that still stops within `left` metres at an easy brake, dying away over the last of them. */
  const within = (left, ahead = 0) => Math.min(Math.max(0, left) * 0.7, Math.sqrt(ahead ** 2 + 2 * BRAKE * Math.max(0, left)));
  let foot = null, stood = 0;
  const heard = [];
  /** How far along a lane a place is, and how far to the left of it. */
  function whereOn(lane, x, y) {
    let near = Infinity, n = 0;
    lane.level.forEach(([u, v], i) => { const d = (u - x) ** 2 + (v - y) ** 2; if (d < near) { near = d; n = i; } });
    if (near > 900) return null;
    const [ax, ay] = lane.level[Math.max(0, n - 1)], [bx, by] = lane.level[Math.min(lane.level.length - 1, n + 1)], l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, [mx, my] = on(lane, n * 4);
    return { s: n * 4 + (x - mx) * dx + (y - my) * dy, left: (y - my) * dx - (x - mx) * dy };
  }
  /** The crossing somebody is on, or is standing at the end of. */
  function crossingAt(x, y) {
    return crossings.find(({ a, b, wide }) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, u = (x - a[0]) * dx + (y - a[1]) * dy, v = Math.abs((x - a[0]) * dy - (y - a[1]) * dx); return v < wide / 2 + 0.6 && u > -1.6 && u < l + 1.6; }) ?? null;
  }
  /** What a vehicle does about whoever is on foot: how fast it may go at most. */
  function heeds(lane, v) {
    const { bus } = v, nose = bus ? NOSE.bus : NOSE.car, half = bus ? HALF.bus : HALF.car;
    let want = CRUISE;
    v.blocked = false;
    const at = foot && lane.foot;
    if (at) {
      const left = at.s - v.s - nose, off = Math.abs(at.left - aside(lane, v, at.s));
      if (left > -nose && off < half + BERTH) { want = Math.min(want, left < SHORT + 0.15 ? 0 : within(left - SHORT)); v.blocked = left < 6; }
    }
    if (lane.line !== undefined) { const left = lane.line - v.s - nose; if (left > -0.6 && left > (v.speed ** 2) / (2 * BRAKE * 2.2) - 1) want = Math.min(want, left < 0.2 ? 0 : within(left)); }
    return want;
  }
  function look() {
    if (!foot) return;
    for (const lane of lanes) { const p = whereOn(lane, foot.x, foot.y); lane.foot = p && Math.abs(p.left) < 6 ? p : null; }
    const at = crossingAt(foot.x, foot.y), inRoad = lanes.some((lane) => lane.foot && Math.abs(lane.foot.left) < 1.6);
    stood = at ? stood + TICK : 0;
    const clear = at && stood > 0.8 && (inRoad || stood < PATIENT);
    for (const lane of lanes) { const p = clear ? whereOn(lane, (at.a[0] + at.b[0]) / 2, (at.a[1] + at.b[1]) / 2) : null; lane.line = p ? p.s - at.wide / 2 - 1.4 : undefined; }
  }
  function tick() {
    look();
    for (const lane of lanes) lane.traffic.forEach((v, i) => {
      const { traffic, length } = lane, next = traffic[(i + 1) % traffic.length], gap = ((next.s - v.s + length) % length) - (next.bus ? 8.2 : 5) - (v.bus ? 6 : 3);
      let want = Math.min(CRUISE, traffic.length > 1 ? within(gap, next.speed) : CRUISE);
      for (let k = 0; k < 7; k++) { const n = Math.floor(v.s / 4) + k, limit = lane.calm[n]; if (limit < CRUISE) want = Math.min(want, Math.sqrt(limit ** 2 + 2 * BRAKE * Math.max(0, n * 4 - v.s))); }
      const heed = heeds(lane, v);
      want = Math.min(want, heed);
      // Whoever has been kept waiting by somebody in the road, and could be let past, mentions it.
      v.kept = v.blocked && v.speed < 0.3 && lane.line === undefined ? (v.kept ?? 0) + TICK : 0;
      if (v.kept > HORN) { v.kept = -4 - 5 * hash(v.s, 7); heard.push({ type: "horn", v }); }
      if (v.bus && lane.stop !== null && !v.done) {
        const left = lane.stop - v.s;
        if (left > -1 && left < 60) want = Math.min(want, left < 0.25 ? 0 : within(left) + 0.08);
        if (left > -1 && left < 0.25 && v.speed < 0.1) {
          // It waits for whoever is still getting on, within reason, and shuts its doors before it goes.
          if (v.hold && v.wait > WAITS - 2.2 && v.held < PATIENCE) v.held += TICK; else v.wait += TICK;
          if (v.wait > WAITS) { v.done = true; v.wait = v.held = 0; }
        }
      }
      if (v.bus) {
        const left = lane.stop === null ? 1e9 : lane.stop - v.s;
        v.kneels = v.wait > 0.3 && v.wait < WAITS - 1; v.opens = v.wait > 0.9 && v.wait < WAITS - 1.7;
        v.signal = !v.done && left < 34 && left > -1 && v.wait < WAITS - 1.6 ? -1 : v.wait >= WAITS - 1.6 || (v.done && left > -9 && left < 1) ? 1 : 0;
      }
      const urgent = heed < v.speed - 0.4, pull = Math.max(urgent ? -HARD : -BRAKE * 2.5, Math.min(PULL, (want - v.speed) * (urgent ? 6 : 2.2))), most = urgent ? HARD : JERK * TICK * (pull < v.pull ? 2.5 : 1);
      v.pull += Math.max(-most, Math.min(most, pull - v.pull));
      v.speed = Math.max(0, v.speed + v.pull * TICK);
      if (v.speed === 0) v.pull = Math.max(0, v.pull);
      v.was = v.s;
      v.s += v.speed * TICK;
      if (v.s >= length) { v.s -= length; v.was -= length; v.done = false; v.ended = true; }
    });
    lanes.forEach(turnOver);
  }
  let late = 0, minute = null, checked = 0;
  const wants = (lane, bus) => { const all = lane.fleet.reduce((n, v) => n + (v.bus === bus), 0), { cars, buses } = bustle(minute); return Math.min(all, Math.max(1, Math.round(all * (bus ? buses : cars)))); };
  const count = (lane, bus) => lane.traffic.reduce((n, v) => n + (v.bus === bus), 0);
  /** Gives a bus that is setting out a route that runs at this hour: the one it had, while there are only the day's. */
  function assign(lane, v) {
    if (!v.bus) return;
    const now = running(minute, v.way);
    if (!now.includes(v.route) || now.some((i) => i > 4)) v.route = now[(lane.sent = (lane.sent ?? v.way) + 1) % now.length];
  }
  /** At the end of its lane, far outside the map, whatever is no longer wanted at this hour stays away, and whatever is wanted again comes back. */
  function turnOver(lane) {
    if (minute === null) return;
    for (const v of lane.traffic.filter((o) => o.ended)) {
      v.ended = false;
      if (count(lane, v.bus) > wants(lane, v.bus)) lane.traffic.splice(lane.traffic.indexOf(v), 1); else assign(lane, v);
    }
    const { traffic, length } = lane;
    if (traffic.length === lane.fleet.length || traffic.some((v) => v.s < 40 || v.s > length - 40)) return;
    const v = lane.fleet.find((o) => !traffic.includes(o) && count(lane, o.bus) < wants(lane, o.bus));
    if (!v) return;
    Object.assign(v, { s: 0, was: 0, speed: CRUISE, pull: 0, wait: 0, held: 0, done: false, signal: 0, kneels: false, opens: false, hold: false, blocked: false, kept: 0 });
    assign(lane, v);
    // In front of the one that has come the least far, so that each still has the next one on the road after it.
    let first = 0;
    traffic.forEach((o, i) => { if (o.s < traffic[first].s) first = i; });
    traffic.splice(first, 0, v);
  }
  return {
    lanes, on,
    /**
     * Tells the street the time, in minutes of the day. Whatever is too many for it goes at the end of its lane, or before that where `hidden(v)` says that
     * nobody can see it. When the time has jumped, as it has on a new page, the street is as it would be by then.
     */
    clock(t, hidden = () => false) {
      const jumped = minute === null || Math.abs(t - minute) > 60;
      minute = t;
      if (!jumped && (checked += 1) % 30) return;
      for (const lane of lanes) {
        for (const bus of [true, false]) {
          const extra = count(lane, bus) - wants(lane, bus), list = lane.traffic.filter((v) => v.bus === bus), stays = new Set(list.filter((_, i) => Math.floor(((i + 1) * (list.length - extra)) / list.length) > Math.floor((i * (list.length - extra)) / list.length)));
          let gone = 0;
          for (const v of list) if (gone < extra && (jumped ? !stays.has(v) : hidden(this.place(lane, v)))) { lane.traffic.splice(lane.traffic.indexOf(v), 1); gone++; }
        }
        if (jumped) for (const v of lane.traffic) assign(lane, v);
      }
    },
    /** Tells the drivers who is on foot: { x, y }, or nobody. */
    see(who) { foot = who; if (!who) { stood = 0; for (const lane of lanes) { lane.foot = null; lane.line = undefined; } } },
    /** Whether the road is being kept clear at a crossing. */
    get clear() { return lanes.some((lane) => lane.line !== undefined); },
    /** What has been heard of them since it was last asked. */
    heard: () => heard.splice(0),
    /**
     * Every vehicle within `far` metres of a place, as shapes for sim/walk.js. One that is moving is as much longer in front as it
     * needs to stop, so that nobody steps out where it could not.
     */
    shapes(x, y, far = 30) {
      return lanes.flatMap((lane) => lane.traffic.flatMap((v) => {
        const p = this.place(lane, v);
        if (Math.hypot(p.x - x, p.y - y) > far) return [];
        const kind = v.bus ? "bus" : "car", more = v.speed > 0.3 ? 0.4 + v.speed ** 2 / (2 * HARD * 0.8) : 0, long = NOSE[kind] * 2, body = { x: p.x, y: p.y, f: (p.yaw * 180) / Math.PI, w: HALF[kind] * 2, d: long };
        return more ? [body, { ...body, x: p.x + Math.sin(p.yaw) * (long + more) / 2, y: p.y + Math.cos(p.yaw) * (long + more) / 2, d: more }] : [body];
      }));
    },
    /** Lets `seconds` go by. After a long gap, as when the page was hidden, the street carries on from where it was. */
    advance(seconds) { for (late += Math.min(0.5, Math.max(0, seconds)); late >= TICK; late -= TICK) tick(); },
    /** Where a vehicle is shown: { x, y, z, yaw clockwise from north, slope, s along the lane, and how far its front wheels `steer` }. Its heading is that of its two axles. */
    place(lane, v) {
      const axle = v.bus ? 2.8 : 1.3, s = Math.max(axle, Math.min(lane.length - axle, v.was + (v.s - v.was) * (late / TICK))), [ax, ay, az] = kept(lane, v, s - axle), [bx, by, bz] = kept(lane, v, s + axle), [cx, cy] = kept(lane, v, Math.min(lane.length, s + axle + 1)), yaw = Math.atan2(bx - ax, by - ay), way = Math.atan2(cx - bx, cy - by) - yaw;
      return { s, x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2, yaw, slope: Math.atan2(bz - az, axle * 2), steer: Math.atan2(Math.sin(way), Math.cos(way)) };
    },
  };
}

/**
 * Where people cross, from the studs that are painted on the road: rows of small squares less than five metres apart are one
 * crossing, however many islands it has. Each is { a, b, wide }, from kerb to kerb.
 */
export function crossingsOf({ paint = [] }) {
  const groups = [];
  for (const { p, dash } of paint) if (dash?.[0] <= 0.2 && p.length === 2) {
    const group = groups.find((g) => g.some(([q]) => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) < 14));
    if (group) group.push(p); else groups.push([p]);
  }
  return groups.map((rows) => {
    const all = rows.flat(), [[ax, ay], [bx, by]] = rows[0], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, u = all.map(([x, y]) => (x - ax) * dx + (y - ay) * dy), v = all.map(([x, y]) => (y - ay) * dx - (x - ax) * dy), mid = (Math.min(...v) + Math.max(...v)) / 2;
    const at = (s) => [ax + dx * s - dy * mid, ay + dy * s + dx * mid];
    return { a: at(Math.min(...u)), b: at(Math.max(...u)), wide: Math.max(...v) - Math.min(...v) };
  });
}
