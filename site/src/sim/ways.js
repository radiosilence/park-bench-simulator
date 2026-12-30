/** How far round it is from one bearing to another, the short way. */
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const CELL = 0.5, FAR = 23, N = Math.round((FAR * 2) / CELL) + 1;
/**
 * The ways on foot to a place in front of a seat, over whatever ground is clear: `free(x, y)` says so, and `clear` is how
 * much room somebody needs. The place is out of the way of `lane`, where people go by, and not behind any of the `others`,
 * the benches about, nor on the toes of whoever is at `taken`, and on the seat's side of any railing if there is room:
 * `parted(x, y)` says whether one is between. Gives the place and one
 * or two ways in, each a list of [x, y] from the place outward to where nobody on the seat would be looking.
 */
export function findWays(seat, free, { clear = 0, lane = null, others = [], taken = null, parted = () => false } = {}) {
  const a = (seat.f * Math.PI) / 180, local = (x, d) => [seat.x + Math.cos(a) * x + Math.sin(a) * d, seat.y - Math.sin(a) * x + Math.cos(a) * d];
  const about = others.filter((o) => o !== seat && o !== seat.of && Math.hypot(o.x - seat.x, o.y - seat.y) < FAR + 2), bench = (x, y) => about.some((o) => Math.hypot(o.x - x, o.y - y) < 1 + clear);
  const behind = (x, y) => about.some((o) => { const k = Math.min(1, Math.max(0, ((o.x - seat.x) * (x - seat.x) + (o.y - seat.y) * (y - seat.y)) / ((x - seat.x) ** 2 + (y - seat.y) ** 2))); return Math.hypot(seat.x + (x - seat.x) * k - o.x, seat.y + (y - seat.y) * k - o.y) < 1.1; });
  const open = (x, y) => !bench(x, y) && free(x, y) && (!clear || [0, 1, 2, 3, 4, 5].every((k) => free(x + Math.cos(k * 1.047) * clear, y + Math.sin(k * 1.047) * clear)));
  // Somewhere to stand: near, a little to one side, and with nothing between it and the seat.
  let place = null, best = Infinity;
  for (let d = 2.6; d < 9; d += 0.4) for (const x of [0.9, -0.9, 1.7, -1.7, 0, 2.6, -2.6]) {
    const score = Math.abs(d - 3.3) + Math.abs(Math.abs(x) - 1.1) * 0.5, p = local(x, d), cost = score + (lane && Math.abs(d - lane.d - x * lane.tilt) < 0.9 + clear ? 4 : 0);
    if (cost >= best || (taken && Math.hypot(p[0] - taken[0], p[1] - taken[1]) < 2.4 + clear) || !open(...p)) continue;
    const all = cost + (behind(...p) ? 6 : 0) + (parted(...p) ? 5 : 0);
    if (all < best) { best = all; place = p; }
  }
  if (!place) return null;
  const from = new Float32Array(N * N).fill(Infinity), back = new Int32Array(N * N).fill(-1), known = new Int8Array(N * N), found = new Set(), cx = place[0], cy = place[1], half = (N - 1) / 2, point = (i) => [cx + ((i % N) - half) * CELL, cy + (Math.floor(i / N) - half) * CELL], buckets = [[half * N + half]], ends = [];
  from[buckets[0][0]] = 0;
  const bare = (i) => (known[i] ||= ((p) => !bench(...p) && free(...p))(point(i)) ? 1 : -1) > 0, wide = clear ? [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N] : [0];
  for (let b = 0; b < buckets.length && found.size < 2; b++) for (const i of buckets[b] ?? []) {
    if (from[i] !== b) continue;
    const [x, y] = point(i), dx = x - seat.x, dy = y - seat.y, far = Math.hypot(dx, dy), off = Math.abs(turnTo(a, Math.atan2(dx, dy)));
    if ((far > 9 && off > 1.15) || far > 20) { const side = Math.sign(turnTo(a, Math.atan2(dx, dy))); ends.push([b + (off > 1.15 ? 0 : 60), i, side]); if (off > 1.15) found.add(side); }
    for (const [ox, oy, w] of [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]]) {
      const u = (i % N) + ox, v = Math.floor(i / N) + oy, j = v * N + u, next = b + w;
      if (u < 1 || v < 1 || u > N - 2 || v > N - 2 || from[j] <= next) continue;
      const q = point(j), px = q[0] - seat.x, py = q[1] - seat.y;
      // Not over the knees of whoever is sitting there.
      if (Math.hypot(px, py) < 1.7 || !wide.every((o) => bare(j + o))) continue;
      from[j] = next; back[j] = i; (buckets[next] ??= []).push(j);
    }
  }
  ends.sort((p, q) => p[0] - q[0]);
  const ways = [];
  for (const [, i, side] of ends) {
    if (ways.some((w) => w.side === side)) continue;
    const list = [];
    for (let j = i; j !== -1; j = back[j]) list.unshift(point(j));
    // Corners cut a little, where there is room to.
    ways.push({ side, points: list.map((p, k) => { const near = list.slice(Math.max(0, k - 2), k + 3), m = [near.reduce((s, q) => s + q[0], 0) / near.length, near.reduce((s, q) => s + q[1], 0) / near.length]; return k && k < list.length - 1 && open(...m) ? m : p; }) });
    if (ways.length === 2) break;
  }
  return ways.length ? { place, ways } : null;
}
