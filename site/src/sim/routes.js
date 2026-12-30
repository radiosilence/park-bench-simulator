// How busy the road and its footways are at any hour.

const h = (hour, minute = 0) => hour * 60 + minute;
const wrap = (t) => ((t % 1440) + 1440) % 1440;

/** A value between the points of a list of [minute, value], round the clock. */
function between(list, t) {
  const m = wrap(t), i = list.findIndex(([at]) => at > m), [a, p] = list[(i < 0 ? list.length : i) - 1], [b, q] = i < 0 ? [1440, list[0][1]] : list[i];
  return p + ((q - p) * (m - a)) / (b - a);
}
const CARS = [[0, 0.32], [h(1), 0.18], [h(3), 0.1], [h(5), 0.18], [h(6), 0.5], [h(7), 1], [h(19), 1], [h(21), 0.75], [h(23), 0.5]];
const WALKERS = [[0, 2.4], [h(1), 1], [h(5), 1], [h(6), 2.5], [h(8), 7], [h(15), 7], [h(15, 45), 8], [h(18, 30), 8], [h(20), 5.4], [h(22), 4], [h(23, 30), 3]];
const WAITING = [[0, 0.4], [h(1), 0.2], [h(5), 0.25], [h(7), 1], [h(20), 1], [h(23), 0.6]];
/** At a minute: the share of a day's `cars` that are on the road, how many `walkers` are about, and how readily somebody turns up at a stop, from 0 to 1. */
export const bustle = (t) => ({ cars: between(CARS, t), walkers: Math.round(between(WALKERS, t)), waiting: between(WAITING, t) });
