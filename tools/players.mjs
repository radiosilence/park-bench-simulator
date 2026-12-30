// Plays whole afternoons with simulated people, to see whether judging the shade is what wins and what each rule is worth.
//   node tools/players.mjs [afternoons per date] [place]
import fs from "node:fs";
import { loadPlace, DATA } from "../test/load.mjs";
import { createAfternoon, SUN } from "../site/src/sim/afternoon.js";
import { createRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { bestRoute } from "../site/src/sim/route.js";
import { scout, scouts, ARMY, SCOUTED, ESCORT, LONG_WALK } from "../site/src/sim/flock.js";
import { THINGS, PACE, CLUES, AHEAD, NEAR_ENOUGH, TWIG } from "../site/src/sim/things.js";

const days = +(process.argv[2] ?? 6), only = process.argv[3];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (list) => list[Math.floor(rnd() * list.length)];
const IN_SIGHT = 14; // benches a person would weigh up before choosing
const mean = (list) => list.reduce((x, y) => x + y, 0) / list.length;

/**
 * `error` is how far out a guess at the remaining sun may be, as a share of it; null goes to the nearest sunny bench and
 * takes anything from the bag. `uses` lists what else the player does: shuffle, pack (put away when it turns cold),
 * twig, clues, share, dog, cat. `crows` is how many of them are friends, who sit on benches that are good for a while.
 */
function play(a, plan, { error, uses = [], crows = 0 }) {
  const round = createRound(a, plan), { state } = round, does = (what) => uses.includes(what);
  let tried = 0, seconds = 5, planted = 0;
  const cold = (k) => !!THINGS[k].cold, harm = (k, s, e, t) => (cold(k) ? a.warming : a.chill)(a.at(s, e, t));
  const guess = (seat, end, t, kind, ahead) => {
    const real = a.lasts(seat, end, t, { limit: 3, cold: cold(kind) }), about = real * (1 + (rnd() * 2 - 1) * error);
    // A look ahead settles the next half hour and leaves the rest to judgement.
    return ahead ? (real < AHEAD ? real : Math.max(AHEAD, about)) : about;
  };
  while (state.phase !== "over") {
    const left = Object.keys(state.bag).filter((k) => state.bag[k] && !round.warm(k));
    if (!left.length) { round.goHome(); break; }
    const kinds = (s, t) => left.filter((k) => Math.min(harm(k, s, 0, t), harm(k, s, 1, t)) < 0.3);
    const open = Array.from({ length: a.seats }, (_, s) => s).filter((s) => !state.used.has(s) && kinds(s, state.t).length)
      .sort((x, y) => a.walk(state.seat, x) - a.walk(state.seat, y)).slice(0, IN_SIGHT);
    if (!open.length) { round.goHome(); break; }
    const scouted = scout(a, { seat: state.seat, t: state.t, used: state.used, n: scouts(crows), roll: rnd }), pointed = open.filter((s) => scouted.includes(s));
    let seat, kind;
    if (error === null) {
      seat = (pointed.length ? pointed : open).reduce((x, y) => (a.walk(state.seat, y) < a.walk(state.seat, x) ? y : x));
      kind = pick(kinds(seat, state.t));
    } else {
      const ahead = does("twig") && state.ahead > 0 && round.lookAhead();
      let best = -1;
      for (const s of open) {
        const walk = a.walk(state.seat, s), t = state.t + walk, told = state.tips.find((x) => x.seat === s);
        for (const k of kinds(s, state.t)) {
          let lasts = guess(s, undefined, t, k, ahead);
          if (!cold(k) && does("share") && told) lasts = told.until - t;
          if (!cold(k) && does("cat") && round.cat(s)) lasts = Math.max(lasts, 60);
          if (!cold(k) && pointed.includes(s)) lasts = Math.max(lasts, SCOUTED);
          const need = THINGS[k].minutes, worth = (lasts >= need + (error > 0.4 ? 0 : 2) ? need : lasts > 12 ? (Math.min(need, lasts) - 6) * 0.35 : 0) / (need + walk + 2);
          if (worth > best) [best, seat, kind] = [worth, s, k];
        }
      }
      if (best <= 0) { round.goHome(); break; }
    }
    seconds += 14;
    if (seat !== state.seat) { round.walkTo(seat, { escort: crows >= ARMY && a.walk(state.seat, seat) >= LONG_WALK ? ESCORT : 0 }); seconds += 4; }
    if (state.phase === "over") break;
    if (harm(kind, seat, state.end, state.t) > 0.3) round.shuffle();
    if (kind === "doze" && does("shuffle") && a.lasts(seat, 1 - state.end, state.t) > a.lasts(seat, state.end, state.t)) round.shuffle();
    if (!round.takeOut(kind)) { round.goHome(); break; }
    tried++;
    if (kind === "crossword" && does("clues")) for (let i = 0; i < CLUES; i++) if (rnd() < 0.6) round.solve();
    planted = state.t;
    while (state.out && state.phase !== "over") {
      if (state.caller) { round.answer(state.caller.type === "dog" ? does("dog") && a.chill(round.light()) > 0 : does("share")); seconds += 5; }
      const { out } = state;
      if (!out) break;
      const other = harm(kind, seat, 1 - state.end, state.t), here = harm(kind, seat, state.end, state.t);
      if (does("shuffle") && here > other) round.shuffle();
      if (does("pack") && here > 0.3 && harm(kind, seat, state.end, state.t) > 0.3 && out.chill > round.limit() * 0.6 && out.minutes - out.done > 2) { round.packUp(); break; }
      // A twig is right when the guess at ten minutes is near enough; not every bench has an edge worth guessing at.
      if (does("twig") && kind !== "doze" && state.t - planted >= TWIG) {
        planted = state.t;
        if (rnd() < 0.6 && Math.abs((rnd() * 2 - 1) * error * TWIG) <= NEAR_ENOUGH) state.ahead = Math.min(3, state.ahead + 1);
      }
      seconds += round.pass(0.5) / PACE[kind];
    }
  }
  return { spent: state.warm, tried, finished: state.finished.length, stayed: state.stayed, seconds };
}

const careful = ["shuffle", "pack", "twig", "clues", "share", "dog", "cat"], without = (what) => careful.filter((c) => c !== what);
const people = {
  "nearest sun, anything": { error: null },
  "the same, using every rule": { error: null, uses: careful },
  "the same, after the crows": { error: null, uses: careful, crows: ARMY },
  "judges within 60%": { error: 0.6, uses: careful },
  "judges within 30%": { error: 0.3, uses: careful },
  "judges within 15%": { error: 0.15, uses: careful },
  "  30%, one crow for a friend": { error: 0.3, uses: careful, crows: 1 },
  "  30%, a crow army": { error: 0.3, uses: careful, crows: ARMY },
  "  30%, sun alone": { error: 0.3, uses: [] },
  ...Object.fromEntries(careful.map((c) => [`  30% without ${c}`, { error: 0.3, uses: without(c) }])),
};
const seasons = { March: [2027, 3, 14], June: [2027, 6, 14], October: [2027, 10, 1], December: [2026, 12, 28] };
for (const place of fs.readdirSync(DATA).filter((p) => fs.existsSync(`${DATA}/${p}/ground.gz`) && (!only || p === only))) {
  const world = loadPlace(place), table = Object.fromEntries(Object.keys(people).map((p) => [p, []])), ideal = [], length = [];
  for (const [y, m, d] of Object.values(seasons)) {
    const cells = Object.fromEntries(Object.keys(people).map((p) => [p, []])), best = [];
    for (let i = 0; i < days; i++) {
      const a = createAfternoon(world, { y, m, d: d + i }), plan = planDay(a, { name: place });
      best.push(bestRoute(a, plan.seat, { beam: 200, bag: plan.bag }).warm);
      for (const [who, how] of Object.entries(people)) for (let g = 0; g < 12; g++) cells[who].push(play(a, plan, how));
    }
    ideal.push(mean(best));
    for (const who in people) table[who].push(cells[who]);
    length.push(mean(cells["judges within 30%"].map((r) => r.seconds)) / 60);
  }
  console.log(`\n${place}: minutes well spent, by season`);
  console.log(`${"".padEnd(28)}${Object.keys(seasons).map((s) => s.padStart(10)).join("")}      mean  finished`);
  console.log(`${"best route found".padEnd(28)}${ideal.map((v) => v.toFixed(0).padStart(10)).join("")}${mean(ideal).toFixed(0).padStart(10)}`);
  for (const [who, cells] of Object.entries(table)) {
    const all = cells.flat();
    console.log(`${who.padEnd(28)}${cells.map((c) => mean(c.map((r) => r.spent)).toFixed(0).padStart(10)).join("")}${mean(all.map((r) => r.spent)).toFixed(0).padStart(10)}   ${mean(all.map((r) => r.finished)).toFixed(1)} of ${mean(all.map((r) => r.tried)).toFixed(1)}`);
  }
  console.log(`${"minutes of play in a round".padEnd(28)}${length.map((v) => v.toFixed(1).padStart(10)).join("")}`);
}
