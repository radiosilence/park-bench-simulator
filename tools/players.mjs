// Plays the park with simulated people, to see whether judging the sun is worth anything and whether each rule earns its place.
//   node tools/players.mjs [games per person]
import { loadPark } from "../test/load.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound, KINDS, THINGS, CHILL, chillOf } from "../site/src/sim/round.js";
import { bestRoute } from "../site/src/sim/route.js";

const games = +(process.argv[2] ?? 150), park = loadPark();
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (list) => list[Math.floor(rnd() * list.length)];

/** Minutes a thing started now would survive at one end, or at the kinder end throughout. */
function sunLeft(a, seat, end, t, both) {
  let chill = 0, n = 0;
  for (; t + n < a.sunset; n++) {
    chill += both ? Math.min(chillOf(a.at(seat, 0, t + n)), chillOf(a.at(seat, 1, t + n))) : chillOf(a.at(seat, end, t + n));
    if (chill >= CHILL) break;
  }
  return n;
}

/** `error` is how far out a guess at the remaining sun may be, as a share of it; null picks the nearest sunny seat and anything from the bag. */
function play(a, from, { error, shuffles }) {
  const round = createRound(a, { seat: from, end: 1 }), { state } = round;
  let tried = 0;
  while (state.phase !== "over") {
    const left = KINDS.filter((k) => state.bag[k]);
    if (!left.length) { round.goHome(); break; }
    const open = Array.from({ length: a.seats }, (_, s) => s).filter((s) => !state.used.has(s) && [0, 1].some((e) => chillOf(a.at(s, e, state.t)) === 0));
    if (!open.length) { round.goHome(); break; }
    let seat, kind;
    if (error === null) {
      seat = open.reduce((x, y) => (a.walk(state.seat, y) < a.walk(state.seat, x) ? y : x));
      kind = pick(left);
    } else {
      let best = -1;
      for (const s of open) {
        const walk = a.walk(state.seat, s), guess = sunLeft(a, s, 0, state.t + walk, true) * (1 + (rnd() * 2 - 1) * error);
        for (const k of left) {
          const need = THINGS[k].minutes, worth = (guess >= need ? need : 0) / (need + walk + 2);
          if (worth > best) [best, seat, kind] = [worth, s, k];
        }
      }
      if (best <= 0) { round.goHome(); break; }
    }
    if (seat !== state.seat) round.walkTo(seat);
    if (state.phase === "over") break;
    if (chillOf(round.light()) > 0) round.shuffle();
    if (kind === "doze" && sunLeft(a, seat, 1 - state.end, state.t) > sunLeft(a, seat, state.end, state.t) && error !== null) round.shuffle();
    round.takeOut(kind);
    tried++;
    while (state.out && state.phase !== "over") {
      if (shuffles && chillOf(round.light()) > chillOf(a.at(state.seat, 1 - state.end, state.t))) round.shuffle();
      round.pass(1);
    }
  }
  return { warm: state.warm, tried, finished: state.finished.length, stayed: state.stayed };
}

const people = {
  "nearest sun, anything": { error: null, shuffles: false },
  "same, but shuffles": { error: null, shuffles: true },
  "sun within 60%": { error: 0.6, shuffles: true },
  "sun within 20%": { error: 0.2, shuffles: true },
  "within 20%, no shuffle": { error: 0.2, shuffles: false },
};
const only = process.argv[3];
for (const [name, date] of Object.entries({ "21 March": { y: 2026, m: 3, d: 21 }, "21 June": { y: 2026, m: 6, d: 21 }, "1 October": { y: 2026, m: 10, d: 1 }, "30 December": { y: 2026, m: 12, d: 30 } })) {
  if (only && !name.includes(only)) continue;
  const a = createAfternoon(park, date), starts = Array.from({ length: 12 }, () => pick(Array.from({ length: a.seats }, (_, s) => s)));
  const ideal = starts.map((s) => bestRoute(a, s, { beam: 250 }).warm), mean = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  console.log(`\n${name}: best route found ${mean(ideal).toFixed(0)} warm minutes`);
  for (const [who, how] of Object.entries(people)) {
    const runs = Array.from({ length: games }, (_, i) => play(a, starts[i % starts.length], how));
    console.log(`  ${who.padEnd(24)} ${mean(runs.map((r) => r.warm)).toFixed(0).padStart(4)} warm   ${mean(runs.map((r) => r.finished)).toFixed(1)} of ${mean(runs.map((r) => r.tried)).toFixed(1)} finished`);
  }
}
