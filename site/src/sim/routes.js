// The buses that run the whole of the drawn road, and how busy the road and its footways are at any hour.

const h = (hour, minute = 0) => hour * 60 + minute;
/**
 * Where each goes northbound and southbound, and the first and last minute it passes The Catford Centre each way, from the timetables of TfL in December 2026.
 * The day's run ends after midnight, and so past 1440. The 47 never stops. The 75 and the 185 also call here, but turn off along Catford Road, which carries no buses in the game.
 */
export const ROUTES = [
  { number: "54", ends: ["WOOLWICH", "ELMERS END"], runs: [[h(5, 20), h(25, 32)], [h(4, 47), h(24, 47)]] },
  { number: "136", ends: ["ELEPHANT|& CASTLE", "GROVE PARK"], runs: [[h(5, 2), h(24, 29)], [h(5, 22), h(25, 24)]] },
  { number: "199", ends: ["CANADA|WATER", "CATFORD|GARAGE"], runs: [[h(4, 43), h(24, 23)], [h(5, 50), h(25, 35)]] },
  { number: "208", ends: ["LEWISHAM", "ORPINGTON"], runs: [[h(4, 38), h(24, 37)], [h(5, 8), h(24, 53)]] },
  { number: "47", ends: ["SHOREDITCH", "CATFORD|GARAGE"], runs: [[0, 1440], [0, 1440]] },
  { number: "N136", ends: ["OXFORD|CIRCUS", "CHISLEHURST"], runs: [[h(0, 43), h(4, 46)], [h(1, 30), h(5, 25)]] },
  { number: "N199", ends: ["TRAFALGAR|SQUARE", "ST MARY|CRAY"], runs: [[h(0, 43), h(4, 43)], [h(1, 19), h(5, 47)]] },
];
const wrap = (t) => ((t % 1440) + 1440) % 1440;
/** Which of ROUTES are running at a minute, `way` 0 for north and 1 for south. */
export function running(t, way) {
  const m = wrap(t);
  return ROUTES.flatMap(({ runs }, i) => { const [first, last] = runs[way % 2]; return (m >= first && m <= last) || m + 1440 <= last ? [i] : []; });
}

/** A value between the points of a list of [minute, value], round the clock. */
function between(list, t) {
  const m = wrap(t), i = list.findIndex(([at]) => at > m), [a, p] = list[(i < 0 ? list.length : i) - 1], [b, q] = i < 0 ? [1440, list[0][1]] : list[i];
  return p + ((q - p) * (m - a)) / (b - a);
}
const CARS = [[0, 0.32], [h(1), 0.18], [h(3), 0.1], [h(5), 0.18], [h(6), 0.5], [h(7), 1], [h(19), 1], [h(21), 0.75], [h(23), 0.5]];
const BUSES = [[0, 0.5], [h(1), 0.3], [h(5), 0.3], [h(6), 0.7], [h(7), 1], [h(20), 1], [h(22), 0.7]];
const WALKERS = [[0, 2.4], [h(1), 1], [h(5), 1], [h(6), 2.5], [h(8), 7], [h(15), 7], [h(15, 45), 8], [h(18, 30), 8], [h(20), 5.4], [h(22), 4], [h(23, 30), 3]];
const WAITING = [[0, 0.4], [h(1), 0.2], [h(5), 0.25], [h(7), 1], [h(20), 1], [h(23), 0.6]];
/** At a minute: the shares of a day's `cars` and `buses` that are on the road, how many `walkers` are about, and how readily somebody turns up at a stop, from 0 to 1. */
export const bustle = (t) => ({ cars: between(CARS, t), buses: between(BUSES, t), walkers: Math.round(between(WALKERS, t)), waiting: between(WAITING, t) });
