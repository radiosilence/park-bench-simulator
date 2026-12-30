// What lies between the photographs: the parts of the high street that nobody has a picture of, made in the manner of what
// stands next to them. All of it is a guess and is marked as one in the data. It is laid down after everything else, and
// gives way to whatever is there.

const round = (v) => Math.round(v * 100) / 100;
/** A number from 0 to 1 that belongs to a place, so that the same data comes out every time. */
const chance = (a, b = 0, k = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/** The middle of the high street from its northern end to beyond the cat, and how far from it somebody on foot can see that something is missing. */
const ROAD = [[995.9, 1309.6], [988.5, 1291.7], [970.1, 1186.9], [958.3, 1114.4], [950.2, 1071.2], [947, 1013], [944.2, 935], [943.2, 909.2], [940.9, 816.4], [929.8, 719.5], [913.5, 671.6], [870.1, 589.7], [820.2, 490.7], [778.7, 409.7], [756.2, 313.2], [744.6, 246.9]], SEEN = 95;
/** How far a point is from the middle of the road. */
const off = ([x, y]) => Math.min(...ROAD.slice(1).map(([bx, by], i) => { const [ax, ay] = ROAD[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

/** Crowns that the scan has without a tree under them: `least` squares of them make a tree, and `low` metres is still a bush. */
const CROWN = { least: 9, low: 4, seats: 45 };

/**
 * Puts a trunk under every crown that has none, or its twigs would hang in the air. What is too small to be a tree is taken
 * out, but not near a bench, where the shade has been looked at.
 */
function trunks({ scene, w, h, above, under }) {
  const at = (x, y) => (h - 1 - y) * w + x, wide = (t) => Math.max(2.5, t[3] * 1.35 + 0.7), covered = new Uint8Array(w * h), before = scene.trees.length;
  const cover = (t) => { const r = wide(t); for (let y = Math.max(0, Math.floor(t[1] - r)); y <= Math.min(h - 1, t[1] + r); y++) for (let x = Math.max(0, Math.floor(t[0] - r)); x <= Math.min(w - 1, t[0] + r); x++) if (Math.hypot(t[0] - x, t[1] - y) < r) covered[at(x, y)] = 1; };
  scene.trees.forEach(cover);
  const bare = (x, y) => x >= 0 && y >= 0 && x < w && y < h && under[at(x, y)] && !covered[at(x, y)] && off([x, y]) < SEEN, seen = new Uint8Array(w * h);
  let gone = 0;
  scene.trees[0][5] ??= 0; // leaves that belong to no tree further out go by the first one
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (seen[at(c, r)] || !bare(c, r)) continue;
    const patch = [], next = [[c, r]];
    seen[at(c, r)] = 1;
    while (next.length) { const [x, y] = next.pop(); patch.push([x, y]); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (bare(x + u, y + v) && !seen[at(x + u, y + v)]) { seen[at(x + u, y + v)] = 1; next.push([x + u, y + v]); } }
    for (let left = patch; ;) {
      left = left.filter(([x, y]) => !covered[at(x, y)]);
      // The middle of the thickest part, and not its highest leaf, which may be out at the edge.
      const [best] = left.map(([x, y]) => [left.filter(([u, v]) => Math.hypot(u - x, v - y) < 3).length + above[at(x, y)] / 50, x, y]).sort((a, b) => b[0] - a[0]), top = best ? Math.max(...left.filter(([u, v]) => Math.hypot(u - best[1], v - best[2]) < 3).map(([u, v]) => above[at(u, v)])) / 10 : 0;
      if (left.length >= CROWN.least && top >= CROWN.low) { const t = [best[1], best[2], round(top), round(Math.max(1.6, Math.min(5.5, top * 0.32))), 0, 0]; scene.trees.push(t); cover(t); continue; }
      for (const [x, y] of left) if (scene.seats.every((s) => Math.hypot(s.x - x, s.y - y) > CROWN.seats)) { above[at(x, y)] = under[at(x, y)] = 0; gone++; }
      break;
    }
  }
  return { trunks: scene.trees.length - before, gone };
}

/** Adds all of it to a cut of the map. */
export function between(cut) {
  return trunks(cut);
}
