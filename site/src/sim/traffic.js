const TICK = 1 / 12, CRUISE = 8.5, WAITS = 7, PATIENCE = 5; // seconds, metres a second, seconds at a stop, and the most it adds to them
const PULL = 1.7, BRAKE = 1.5, JERK = 3.2, LEAN = 2.2; // metres a second a second, how fast either may come on, and the pull to the side in a bend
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
 * nothing that hurries the afternoon hurries the street. `routes` are points four metres apart, `height` the road's.
 */
export function createTraffic(routes, height) {
  const lanes = routes.map((p, i) => {
    const length = (p.length - 1) * 4, traffic = [];
    for (let s = 30 + i * 37, k = 0; s < length - 20; s += 95 + hash(i, k) * 90, k++) traffic.push({ s, was: s, bus: k % 3 === 0, speed: 0, pull: 0, wait: 0, done: false, paint: hash(i, k + 50), signal: 0, kneels: false, opens: false, hold: false, held: 0 });
    // The scan's road is rough to the centimetre, so what drives on it takes the height of a few metres at a time.
    const line = p.map(([x, y]) => [x, y, height(x, y)]), level = line.map(([x, y], n) => [x, y, [-1, 0, 1].reduce((sum, k) => sum + (line[n + k] ?? line[n])[2], 0) / 3]);
    // How fast each point may be taken: slower where the road turns, over the eight metres either side.
    const head = (n) => { const [a, b] = [line[Math.max(0, n)], line[Math.min(line.length - 1, n + 2)]]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
    const calm = line.map((_, n) => { const d = head(n) - head(n - 2); return Math.max(2.5, Math.min(CRUISE, Math.sqrt((LEAN * 8) / Math.max(0.01, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))))))); });
    return { length, traffic, stop: null, kerb: 0, level, calm };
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
  function tick() {
    for (const lane of lanes) lane.traffic.forEach((v, i) => {
      const { traffic, length } = lane, next = traffic[(i + 1) % traffic.length], gap = ((next.s - v.s + length) % length) - (next.bus ? 8.2 : 5) - (v.bus ? 6 : 3);
      let want = Math.min(CRUISE, traffic.length > 1 ? within(gap, next.speed) : CRUISE);
      for (let k = 0; k < 7; k++) { const n = Math.floor(v.s / 4) + k, limit = lane.calm[n]; if (limit < CRUISE) want = Math.min(want, Math.sqrt(limit ** 2 + 2 * BRAKE * Math.max(0, n * 4 - v.s))); }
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
      const pull = Math.max(-BRAKE * 2.5, Math.min(PULL, (want - v.speed) * 2.2)), most = JERK * TICK * (pull < v.pull ? 2.5 : 1);
      v.pull += Math.max(-most, Math.min(most, pull - v.pull));
      v.speed = Math.max(0, v.speed + v.pull * TICK);
      if (v.speed === 0) v.pull = Math.max(0, v.pull);
      v.was = v.s;
      v.s += v.speed * TICK;
      if (v.s >= length) { v.s -= length; v.was -= length; v.done = false; }
    });
  }
  let late = 0;
  return {
    lanes, on,
    /** Lets `seconds` go by. After a long gap, as when the page was hidden, the street carries on from where it was. */
    advance(seconds) { for (late += Math.min(0.5, Math.max(0, seconds)); late >= TICK; late -= TICK) tick(); },
    /** Where a vehicle is shown: { x, y, z, yaw clockwise from north, slope, s along the lane, and how far its front wheels `steer` }. Its heading is that of its two axles. */
    place(lane, v) {
      const axle = v.bus ? 2.8 : 1.3, s = Math.max(axle, Math.min(lane.length - axle, v.was + (v.s - v.was) * (late / TICK))), [ax, ay, az] = kept(lane, v, s - axle), [bx, by, bz] = kept(lane, v, s + axle), [cx, cy] = kept(lane, v, Math.min(lane.length, s + axle + 1)), yaw = Math.atan2(bx - ax, by - ay), way = Math.atan2(cx - bx, cy - by) - yaw;
      return { s, x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2, yaw, slope: Math.atan2(bz - az, axle * 2), steer: Math.atan2(Math.sin(way), Math.cos(way)) };
    },
  };
}
