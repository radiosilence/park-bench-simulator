import { SETTLE, CHILL, HOLD, PEACE } from "./things.js";

const EPS = 1e-6;

/**
 * A very good afternoon, worked out backwards from sunset: for every bench and minute, the most that can still be had by
 * sitting down there then. A sitter may shuffle and turn round freely, so each minute counts at the kinder end, a wet
 * bench has the crossword's newspaper put on it, and the can is opened
 * once, on one bench, as the shade first bites. A can carried on to the next bench is left out, so this is a strong answer
 * and not a proof of the best one.
 */
export function bestRoute(afternoon, from) {
  const { start, minutes: span, seats } = afternoon, all = Array.from({ length: seats }, (_, s) => s);
  const kinder = (harm) => all.map((s) => Float64Array.from({ length: span }, (_, m) => afternoon.kinder(harm, s, start + m)));
  const chill = kinder(afternoon.harm), warming = kinder(afternoon.spoils), open = kinder(afternoon.open), walks = all.map((s) => all.map((to) => afternoon.walk(s, to))), mist = afternoon.kind === "mist", rains = Array.from({ length: span }, (_, m) => afternoon.rains(start + m));
  /** Sits down at a minute and calls `each` with the half minutes counted by the end of every one after it. */
  function sit(s, begin, can, each) {
    let harmed = 0, cold = false, well = 0, left = can ? HOLD : 0, heat = 0, opened = null, soaked = 0;
    for (let m = begin; m < span; m++) {
      const harm = rains[m] && soaked >= PEACE ? 0 : chill[s][m];
      if (opened === null && left && harm && harmed + harm >= CHILL - EPS) opened = m;
      for (let half = 0; half < 2; half++) {
        const held = harm > 0 && opened !== null && left > EPS && heat < CHILL - EPS;
        if (m - begin >= SETTLE && (held || !cold)) well++;
        if (held) { left -= 0.5; cold = false; } else {
          harmed = harm ? Math.min(CHILL, harmed + harm / 2) : Math.max(0, harmed - 0.5);
          cold = cold ? harmed > CHILL - 1 + EPS : harmed >= CHILL - EPS;
        }
        if (rains[m] && chill[s][m] && (held || cold)) soaked += (held ? 0.25 : 0.5) / open[s][m] ** 2;
        if (opened !== null) heat += warming[s][m] / 2;
      }
      each(m + 1, well, opened);
    }
  }
  // Each of these is kept twice: once the can has been opened, and with it still in the bag.
  const both = (make) => [0, 1].map(() => all.map(make)), most = both(() => new Int16Array(span + 1)), stay = both(() => new Array(span + 1).fill(null));
  const onward = both(() => new Int16Array(span + 1)), whither = both(() => new Int16Array(span + 1).fill(-1));
  for (let m = span - 1; m >= 0; m--) for (const can of [0, 1]) {
    for (const s of all) for (const to of all) {
      const there = m + walks[s][to];
      if (to !== s && there < span && (!mist || afternoon.sees(s, to, start + m)) && most[can][to][there] > onward[can][s][m]) { onward[can][s][m] = most[can][to][there]; whither[can][s][m] = to; }
    }
    for (const s of all) sit(s, m, can, (end, well, opened) => {
      const after = opened === null ? can : 0, total = well + onward[after][s][end];
      if (total > most[can][s][m]) { most[can][s][m] = total; stay[can][s][m] = { end, after, opened }; }
    });
  }
  const steps = [];
  for (let s = from, m = 0, can = 1; stay[can][s][m];) {
    const { end, after, opened } = stay[can][s][m], to = whither[after][s][end];
    steps.push({ seat: s, start: start + m, end: start + end, can: opened === null ? null : start + opened });
    if (to < 0) break;
    [s, m, can] = [to, end + walks[s][to], after];
  }
  return { warm: Math.floor(most[1][from][0] / 2), steps };
}
