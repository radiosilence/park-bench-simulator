import { boards } from "./letters.js";
import { heightAt, CROWN, SOLID } from "../sim/world.js";

// How tall the capitals are in the picture, in pixels, and how far off a name is still given, in metres to a pixel, from
// the main road down to a footpath. The main road always has its name.
export const RANKS = [{ tall: 11.5, far: Infinity, space: 0.26 }, { tall: 10, far: 0.6, space: 0.22 }, { tall: 9.5, far: 0.34, space: 0.2 }, { tall: 9.5, far: 0.2, space: 0.2 }];
const PLACE = { tall: 10, far: 0.8, space: 0.2 };
const AGAIN = 430, ROOM = 13; // pixels before a road is named again, and between one name and the next
const BEND = 0.42, CURVE = 1.15; // radians from one letter to the next, and from the first to the last

const long = (p) => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return at; };
/** The point so many metres along a line. */
function along(p, at, s) {
  let i = 1;
  while (i < p.length - 1 && at[i] < s) i++;
  const k = (s - at[i - 1]) / (at[i] - at[i - 1] || 1);
  return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k];
}
const between = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const cache = new Map();
/** A name in letters one metre tall: [boards, middle, width] of each, from its own middle, and how long all of it is. */
export function lettering(name, space) {
  const key = `${name} ${space}`;
  if (!cache.has(key)) {
    const letters = [];
    let x = 0;
    for (const ch of name) { if (ch === " ") { x += 0.5; continue; } const one = boards(ch, 1); letters.push([one.boards, x + one.width / 2, one.width]); x += one.width + space; }
    cache.set(key, { letters, width: x - space });
  }
  return cache.get(key);
}

/**
 * Where the names go on the view from above, as [{ n, rank, size, letters: [[boards, width, x, y, angle], ...] }], in
 * metres on the ground. `view` says how the ground is seen: `at(x, y)` gives the place in the picture as { x, y, shown },
 * `yaw` is the bearing at the top, `eye` where it is seen from as [x, y, height], and `wide` and `tall` are the picture's.
 * `taken` lists the boxes in the picture that names keep off, [left, top, right, bottom], and `shaded(x, y)` says whether
 * a place is in the shade. `before` is what this gave last, to be left where it was if it can.
 */
export function layNames(world, view, { taken = [], shaded = () => false, before = [], most = 24 } = {}) {
  const { roads = [], places = [] } = world.names ?? {}, { at, yaw, eye } = view, a = (yaw * Math.PI) / 180, laid = [], spots = [];
  const kept = new Map();
  for (const one of before) kept.set(one.n, [...(kept.get(one.n) ?? []), one]);
  /** Whether something tall stands between the eye and letters so tall on the ground, down to their near edge. */
  const hidden = (x, y, size) => {
    const foot = heightAt(world, x, y) + 0.5, away = Math.hypot(eye[0] - x, eye[1] - y), u = (eye[0] - x) / away, v = (eye[1] - y) / away, rise = (eye[2] - foot) / away;
    for (let d = size * 0.6; d < 45 / rise; d += 2.5) {
      const px = x + u * d, py = y + v * d;
      if (px < 1 || py < 1 || px > world.w - 2 || py > world.h - 2) return false;
      if (Math.max(heightAt(world, px, py, SOLID), heightAt(world, px, py, CROWN)) > foot + (d - size * 0.6) * rise) return true;
    }
    return false;
  };
  /** How many metres there are to a pixel at a place, across the picture. */
  const metres = (x, y) => { const p = at(x, y), q = at(x + Math.cos(a), y - Math.sin(a)); return 1 / Math.hypot(q.x - p.x, q.y - p.y); };
  /** How many metres tall capitals are to look `tall` when they stand across a line of this bearing. The ground is seen aslant, which is made up for in part so that they are not too wide. */
  const sized = (x, y, bearing, tall) => { const p = at(x, y), q = at(x + Math.cos(bearing), y - Math.sin(bearing)); return tall * Math.sqrt(metres(x, y) / Math.hypot(q.x - p.x, q.y - p.y)); };
  /** What it costs to have a name over these places, of which so many may be out of sight; more than anything if it may not be there. */
  const cost = (points, tall, name, size = 0, unseen = 1) => {
    let sum = 0;
    for (const [x, y] of points) {
      const p = at(x, y);
      if (!p.shown) return Infinity;
      for (const [l, t, r, b] of taken) if (p.x > l - tall * 0.7 && p.x < r + tall * 0.7 && p.y > t - tall * 0.7 && p.y < b + tall * 0.7) return Infinity;
      for (const s of spots) { const gap = s.n === name ? AGAIN : ROOM + (s.tall + tall) / 2; if (Math.abs(s.x - p.x) < gap && Math.hypot(s.x - p.x, s.y - p.y) < gap) return Infinity; }
      if (size && hidden(x, y, size)) sum += 1 / points.length;
    }
    return sum > unseen ? Infinity : sum;
  };
  /** A name in part sun and part shade hides the edge between them, so it is better in one or the other, and best in the sun. */
  const dark = (points) => { const k = points.filter(([x, y]) => shaded(x, y)).length / points.length; return k * (1 - k) * 2.4 + k * 0.25; };
  const put = (n, rank, tall, size, letters, points) => { laid.push({ n, rank, size, letters }); for (const [x, y] of points) spots.push({ n, tall, ...at(x, y) }); };
  const best = (tries) => tries.filter((t) => t.cost < Infinity).sort((p, q) => p.cost - q.cost).slice(0, 5).map((t) => ({ ...t, cost: t.cost + dark(t.points) })).sort((p, q) => p.cost - q.cost)[0];

  const every = [...roads.map((r) => ({ ...r, style: RANKS[r.rank] })), ...places.map((p) => ({ ...p, rank: 0.5, style: PLACE }))].sort((p, q) => p.rank - q.rank);
  for (const { n, p: lines, at: spot, wide, rank, style: { tall, far, space } } of every) {
    if (laid.length >= most) break;
    if (spot) {
      if (!at(...spot).shown || metres(...spot) > far) continue;
      // A long name is on two lines, broken where they come out most alike.
      const size = sized(...spot, a + Math.PI / 2, tall), gaps = [...n].flatMap((ch, i) => (ch === " " ? [i] : [])), cut = n.length > 15 && gaps.sort((p, q) => Math.abs(p - n.length / 2) - Math.abs(q - n.length / 2))[0], rows = (cut ? [n.slice(0, cut), n.slice(cut + 1)] : [n]).map((row) => lettering(row, wide ? space + 0.25 : space));
      const place = (x, y, u, v) => [x + (Math.cos(a) * u + Math.sin(a) * v) * size, y + (Math.cos(a) * v - Math.sin(a) * u) * size], down = (i) => ((rows.length - 1) / 2 - i) * 1.75;
      const tries = [0, -2.2, 2.2, -4, 4, -6.5].map((v) => {
        const points = rows.flatMap(({ width }, i) => Array.from({ length: 7 }, (_, k) => place(...spot, (width / 2) * (k / 3 - 1), v + down(i))));
        // Its own roof or trees do not hide the name of a place, which is written over them.
        return { v, points, cost: cost(points, tall, n) + Math.abs(v) * 0.04 };
      }), one = best(tries);
      if (one) put(n, rank, tall, size, rows.flatMap(({ letters, width }, i) => letters.map(([b, mid, w]) => [b, w, ...place(...spot, mid - width / 2, one.v + down(i)), -a])), one.points);
      continue;
    }
    const { letters, width } = lettering(n, space), old = kept.get(n) ?? [];
    for (let times = 0; times < (rank ? 1 : 4); times++) {
      const tries = [];
      for (const line of lines) {
        const marks = long(line), whole = marks.at(-1);
        for (let s = 5, step = 0; s < whole; s += step) {
          const mid = along(line, marks, s), next = along(line, marks, Math.min(whole, s + 5)), scale = metres(...mid);
          step = Math.max(5, Math.min(60, scale * 16));
          if (!at(...mid).shown || scale > far) continue;
          const size = sized(...mid, Math.atan2(next[0] - mid[0], next[1] - mid[1]), tall), half = (width * size) / 2;
          if (s < half + size / 2 || s > whole - half - size / 2) continue;
          const points = Array.from({ length: 9 }, (_, i) => along(line, marks, s + half * (i / 4 - 1)));
          const [q, r] = [points[0], points[8]], bearing = Math.atan2(r[0] - q[0], r[1] - q[1]), [from, to] = [at(...q), at(...r)], aside = (to.x - from.x) / (Math.hypot(to.x - from.x, to.y - from.y) || 1), stood = old.find((o) => Math.hypot(o.mid[0] - points[4][0], o.mid[1] - points[4][1]) < step);
          // It reads from left to right, and up the picture where the road goes straight up it; it is not turned over for a hair's breadth.
          const back = Math.abs(aside) < 0.12 ? (stood ? Math.cos(stood.bearing - bearing) < 0 : to.y > from.y) : aside < 0;
          const is = cost(points, tall, n, size, rank ? 0 : 0.4);
          if (is < Infinity) { const c = at(...points[4]); tries.push({ line, marks, s, size, half, back, points, bearing, cost: is + Math.hypot(c.x - view.wide / 2, c.y - view.tall / 2) / (view.wide + view.tall) * 0.5 - (stood ? 0.3 : 0) }); }
        }
      }
      const one = tries.length ? straight(tries, letters) : null;
      if (!one) break;
      put(n, rank, tall, one.size, one.set, one.points);
      Object.assign(laid.at(-1), { mid: one.points[4], bearing: one.back ? one.bearing + Math.PI : one.bearing });
    }
  }
  /** The best of the places where the road does not bend too sharply for the letters to follow it. */
  function straight(tries, letters) {
    const able = [];
    for (const t of tries.sort((p, q) => p.cost - q.cost)) {
      const { size, half } = t;
      const set = letters.map(([b, mid, w]) => {
        const m = (mid * size - half) * (t.back ? -1 : 1), reach = Math.max(w * size * 0.5, size * 0.45), [p, q] = [along(t.line, t.marks, t.s + m - reach), along(t.line, t.marks, t.s + m + reach)], s = t.back ? -1 : 1;
        return [b, w, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2((q[1] - p[1]) * s, (q[0] - p[0]) * s)];
      });
      const turns = set.slice(1).map((l, i) => between(set[i][4], l[4]));
      if (turns.some((k) => Math.abs(k) > BEND) || Math.abs(turns.reduce((s, k) => s + k, 0)) > CURVE) continue;
      able.push({ ...t, set, cost: t.cost + dark(t.points) + Math.max(0, ...turns.map(Math.abs)) * 0.5 });
      if (able.length === 5) break;
    }
    return able.sort((p, q) => p.cost - q.cost)[0];
  }
  return laid;
}
