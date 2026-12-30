import { heightAt, CROWN, SOLID } from "../sim/world.js";

// How tall the capitals are in the picture, in pixels, and how far off a name is still given, in metres to a pixel, from
// the main road down to a footpath. The main road always has its name.
export const RANKS = [{ tall: 11.5, far: Infinity, space: 0.09 }, { tall: 10.5, far: 0.6, space: 0.05 }, { tall: 9.8, far: 0.34, space: 0.04 }, { tall: 9.8, far: 0.2, space: 0.04 }];
const PLACE = { tall: 10.5, far: 0.8, space: 0.05 };
const ROOM = 13; // pixels between one name and the next
const USUAL = 0.27, CLOSER = 0.22; // metres to a pixel from the ordinary height, and how much of coming closer goes into the size of the letters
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
/** About how wide each letter is, in heights of a capital, for whoever has no page to measure the real ones on. */
export const roughly = (name, space) => {
  let x = 0;
  const letters = [...name].map((ch) => { const w = ch === " " ? 0.34 : /[A-Zmw]/.test(ch) ? 0.92 : /[ijlt'/.]/.test(ch) ? 0.4 : 0.72, one = [ch, x + w / 2, w]; x += w + space; return one; });
  return { letters, width: x - space };
};

/** Where each letter of a road's name is in the picture, as [letter, x, y, angle]: along the road, evenly, however it is seen. */
function follow({ letters, width, tall, line, mid, back }, at) {
  const seen = line.map(([x, y]) => { const p = at(x, y); return [p.x, p.y]; });
  if (back) seen.reverse();
  const marks = long(seen), middle = marks[back ? line.length - 1 - mid : mid];
  const set = letters.map(([ch, m, w]) => {
    const s = middle + (m - width / 2) * tall, reach = Math.max(w * 0.5, 0.5) * tall, p = along(seen, marks, s - reach), q = along(seen, marks, s + reach);
    return [ch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])];
  });
  return Object.assign(set, { fits: middle > (width / 2) * tall && marks.at(-1) - middle > (width / 2) * tall });
}

/** Where every letter of a name is in the picture, whether it goes along a road or stands on the lines that a place's has. */
export function placed(one, at) {
  if (!one.rows) return follow(one, at);
  const { rows, spot, down, tall } = one, p = at(...spot);
  return rows.flatMap(({ letters, width }, i) => letters.map(([ch, m]) => [ch, p.x + (m - width / 2) * tall, p.y + down + (i - (rows.length - 1) / 2) * 1.75 * tall, 0]));
}

/**
 * Which names go on the view from above. A road's is [{ n, rank, tall, letters, width, line, mid, back }], to go along its
 * `line` on the ground, and a place's has `rows` of letters and `down`, the pixels they are below its `spot`.
 * `view` says how the ground is seen: `at(x, y)` gives the place in the picture as { x, y, shown }, `yaw` is the bearing at
 * the top, `eye` where it is seen from as [x, y, height], and `wide` and `tall` are the picture's. `taken` lists the boxes
 * in the picture that names keep off, [left, top, right, bottom]. `before` is what this gave last, to be left where it was
 * if it can, and `letter(name, space)` measures one.
 */
export function layNames(world, view, { taken = [], before = [], most = 24, letter = roughly } = {}) {
  const { roads = [], places = [] } = world.names ?? {}, { at, yaw, eye } = view, a = (yaw * Math.PI) / 180, laid = [], spots = [], kept = new Map(before.map((one) => [one.n, one]));
  /** Whether something tall stands between the eye and a place on the ground. */
  const hidden = (x, y) => {
    const foot = heightAt(world, x, y) + 0.5, away = Math.hypot(eye[0] - x, eye[1] - y), u = (eye[0] - x) / away, v = (eye[1] - y) / away, rise = (eye[2] - foot) / away;
    for (let d = 1; d < 45 / rise; d += 2.5) {
      const px = x + u * d, py = y + v * d;
      if (px < 1 || py < 1 || px > world.w - 2 || py > world.h - 2) return false;
      if (Math.max(heightAt(world, px, py, SOLID), heightAt(world, px, py, CROWN)) > foot + d * rise) return true;
    }
    return false;
  };
  /** How many metres there are to a pixel at a place, across the picture or along a bearing. */
  const metres = (x, y, bearing = a + Math.PI / 2) => { const p = at(x, y), q = at(x + Math.sin(bearing), y + Math.cos(bearing)); return 1 / Math.hypot(q.x - p.x, q.y - p.y); };
  const grown = (scale) => Math.min(1.3, Math.max(0.92, (USUAL / scale) ** CLOSER));
  /** Whether a name so tall may lie over these points of the picture. */
  const clear = (points, tall) => points.every((p) => p.shown !== false && p.x > tall && p.y > tall && p.x < view.wide - tall && p.y < view.tall - tall
    && !taken.some(([l, t, r, b]) => p.x > l - tall * 0.9 && p.x < r + tall * 0.9 && p.y > t - tall * 0.9 && p.y < b + tall * 0.9) && !spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < ROOM + (s.tall + tall) / 2));
  const put = (one, points) => { laid.push(one); for (const { x, y } of points) spots.push({ x, y, tall: one.tall }); };
  const spread = (from, to, tall) => { const n = Math.max(2, Math.ceil((to - from) / tall)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };

  const every = [...roads.map((r) => ({ ...r, style: RANKS[r.rank] })), ...places.map((p) => ({ ...p, rank: 0.5, style: PLACE }))].sort((p, q) => p.rank - q.rank);
  for (const { n, p: lines, at: spot, wide, rank, style } of every) {
    if (laid.length >= most) break;
    if (laid.some((one) => one.n === n)) continue;
    if (spot) {
      const p = at(...spot), scale = metres(...spot);
      if (!p.shown || scale > style.far) continue;
      // A long name is on two lines, broken where they come out most alike.
      const tall = style.tall * grown(scale), gaps = [...n].flatMap((ch, i) => (ch === " " ? [i] : [])), cut = n.length > 15 && gaps.sort((p, q) => Math.abs(p - n.length / 2) - Math.abs(q - n.length / 2))[0], rows = (cut ? [n.slice(0, cut), n.slice(cut + 1)] : [n]).map((row) => letter(row, wide ? style.space + 0.2 : style.space));
      for (const v of [0, 2.2, -2.2, 4, -4, 6.5]) {
        const points = rows.flatMap(({ width }, i) => spread((-width / 2) * tall, (width / 2) * tall, tall).map((x) => ({ x: p.x + x, y: p.y + (v + (i - (rows.length - 1) / 2) * 1.75) * tall })));
        if (!clear(points, tall)) continue;
        put({ n, rank, tall, rows, spot, down: v * tall }, points);
        break;
      }
      continue;
    }
    const { letters, width } = letter(n, style.space), stood = kept.get(n), tries = [];
    for (const line of lines) {
      const marks = long(line), whole = marks.at(-1);
      for (let s = 5, step = 0; s < whole; s += step) {
        const mid = along(line, marks, s), next = along(line, marks, Math.min(whole, s + 5)), scale = metres(...mid);
        step = Math.max(5, Math.min(60, scale * 16));
        if (!at(...mid).shown || scale > style.far) continue;
        const tall = style.tall * grown(scale), half = (width * tall * metres(...mid, Math.atan2(next[0] - mid[0], next[1] - mid[1]))) / 2;
        if (s < half * 1.1 || s > whole - half * 1.1) continue;
        // A little more of the road than the name takes, since the far half of it is seen from further off.
        const over = Array.from({ length: 25 }, (_, i) => along(line, marks, Math.min(whole, Math.max(0, s + half * (i / 8 - 1.5))))), [q, r] = [at(...over[4]), at(...over[20])], aside = (r.x - q.x) / (Math.hypot(r.x - q.x, r.y - q.y) || 1), same = stood && Math.hypot(stood.line[12][0] - mid[0], stood.line[12][1] - mid[1]) < step;
        // It reads from left to right, and up the picture where the road goes straight up it; it is not turned over for a hair's breadth.
        const back = Math.abs(aside) < 0.12 ? (same ? stood.back : r.y > q.y) : aside < 0, one = { n, rank, tall, letters, width, line: over, mid: 12, back }, set = follow(one, at), points = set.map(([, x, y]) => ({ x, y }));
        if (!set.fits || !clear(points, tall)) continue;
        const turns = set.slice(1).map((l, i) => Math.abs(between(set[i][3], l[3])));
        if (turns.some((k) => k > BEND) || Math.abs(between(set[0][3], set.at(-1)[3])) > CURVE) continue;
        const unseen = [4, 8, 12, 16, 20].filter((i) => hidden(...over[i])).length / 5, c = at(...mid);
        if (unseen > (rank ? 0.2 : 0.4)) continue;
        tries.push({ one, points, cost: unseen + (Math.hypot(c.x - view.wide / 2, c.y - view.tall / 2) / (view.wide + view.tall)) * 0.5 + Math.max(0, ...turns) * 0.5 - (same ? 0.3 : 0) });
      }
    }
    const best = tries.sort((p, q) => p.cost - q.cost)[0];
    if (best) put(best.one, best.points);
  }
  return laid;
}
