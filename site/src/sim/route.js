import { THINGS, KINDS, CHILL, chillOf } from "./round.js";

/**
 * For every seat, thing and minute, the first minute at or after it when the thing can be started there and finished.
 * A sitter may shuffle freely, so each minute counts at the kinder end; a dozer is stuck with the end they chose.
 */
function chances(afternoon) {
  const { start, minutes: span, seats, at } = afternoon, table = [];
  for (let s = 0; s < seats; s++) {
    const ends = [0, 1].map((e) => Array.from({ length: span }, (_, m) => chillOf(at(s, e, start + m))));
    const best = ends[0].map((c, m) => Math.min(c, ends[1][m]));
    const sums = (list) => list.reduce((a, c) => (a.push(a.at(-1) + c), a), [0]);
    const runs = { best: sums(best), 0: sums(ends[0]), 1: sums(ends[1]) };
    table.push(KINDS.map((kind) => {
      const need = THINGS[kind].minutes, first = new Int16Array(span + 1).fill(-1), side = new Int8Array(span + 1);
      for (let m = span - need; m >= 0; m--) {
        const fine = (key) => runs[key][m + need] - runs[key][m] < CHILL;
        const good = kind === "doze" ? (fine(0) ? 0 : fine(1) ? 1 : -1) : fine("best") ? 2 : -1;
        if (good >= 0) { first[m] = m; side[m] = good; } else { first[m] = first[m + 1]; side[m] = side[m + 1]; }
      }
      return { first, side };
    }));
  }
  return table;
}

/** A very good afternoon, by a beam search over routes. It is a strong answer and not a proof of the best one. */
export function bestRoute(afternoon, from, { beam = 900 } = {}) {
  const table = chances(afternoon), { start, seats } = afternoon, lengths = KINDS.map((k) => THINGS[k].minutes);
  let front = [{ m: 0, seat: from, warm: 0, bag: KINDS.map(() => 1), used: [], steps: null }], best = front[0];
  while (front.length) {
    const next = new Map();
    for (const here of front) for (let s = 0; s < seats; s++) {
      if (here.used.includes(s)) continue;
      const arrive = here.m + afternoon.walk(here.seat, s);
      if (arrive >= afternoon.minutes) continue;
      for (let k = 0; k < KINDS.length; k++) {
        if (!here.bag[k]) continue;
        const begin = table[s][k].first[arrive];
        if (begin < 0) continue;
        const m = begin + lengths[k], warm = here.warm + lengths[k], bag = here.bag.slice();
        bag[k]--;
        const key = `${s}|${m}|${bag}`;
        if (next.get(key)?.warm >= warm) continue;
        next.set(key, { m, seat: s, warm, bag, used: [...here.used, s], steps: { before: here.steps, seat: s, kind: KINDS[k], start: start + begin, end: start + m, side: table[s][k].side[arrive] } });
      }
    }
    // Rank by how little of the afternoon has been wasted so far, then by how much has been banked.
    front = [...next.values()].sort((a, b) => a.m - a.warm - (b.m - b.warm) || b.warm - a.warm).slice(0, beam);
    for (const f of front) if (f.warm > best.warm || (f.warm === best.warm && f.m < best.m)) best = f;
  }
  const steps = [];
  for (let s = best.steps; s; s = s.before) steps.unshift({ seat: s.seat, kind: s.kind, start: s.start, end: s.end, side: s.side });
  return { warm: best.warm, steps };
}
