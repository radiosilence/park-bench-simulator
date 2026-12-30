// Plays whole afternoons with simulated people, to see whether judging the shade is what wins and what each rule is worth.
//   node tools/players.mjs [afternoons per date] [place]
import fs from "node:fs";
import { loadPlace, DATA } from "../test/load.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { bestRoute } from "../site/src/sim/route.js";
import { scout, scouts, ARMY, SCOUTED, ESCORT, LONG_WALK } from "../site/src/sim/flock.js";
import { madeSky } from "../site/src/sim/weather.js";
import { PACE, AHEAD, NEAR_ENOUGH, TWIG, SETTLE, CHILL } from "../site/src/sim/things.js";

const days = +(process.argv[2] ?? 3), only = process.argv[3];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SOAK = 18; // minutes lost to steady rain with nothing overhead
const IN_SIGHT = 14; // benches a person would weigh up before choosing
const mean = (list) => list.reduce((x, y) => x + y, 0) / list.length;

/**
 * `moves` is false for somebody who never leaves the first bench. `error` is how far out a guess at the remaining sun may
 * be, as a share of it; null goes to the nearest sunny bench. `uses` lists what else the player does: shuffle, can (one,
 * once cold with nowhere better to be), twig, share, dog, cat, paper (under them, on a wet bench), and drink (another can whenever there is none). `thing` is
 * kept out all afternoon. `crows` is how many of them are friends, who sit on benches that are good for a while.
 */
function play(a, plan, { moves = true, error = 0, uses = [], crows = 0, thing = null }) {
  const round = createRound(a, plan), { state } = round, does = (what) => uses.includes(what);
  let seconds = 5, planted = 0, judged = -Infinity, sheltered = false, known = 0; // `known` is how far ahead a twig has shown the shade
  const harm = (s, e, t) => a.harm(s, e, t);
  const guess = (s, t) => {
    const real = a.lasts(s, undefined, t, { limit: CHILL }), about = real * (1 + (rnd() * 2 - 1) * error);
    // What has been seen is certain, and the rest is judgement.
    return t + real <= known ? real : Math.max(known - t, about);
  };
  /** Somewhere enough drier to be worth the walk. The rain is minded for about as long as the square of how much of it lands on one. */
  function shelter() {
    const minds = (s, t, off = 0) => SOAK * Math.min(a.open(s, 0, t), a.open(s, 1, t)) ** 2 * (1 + (rnd() * 2 - 1) * off);
    const here = minds(state.seat, state.t), near = Array.from({ length: a.seats }, (_, s) => s).filter((s) => s !== state.seat && round.knows(s));
    const [best] = near.map((s) => ({ s, saves: here - minds(s, state.t, error ?? 1) - a.walk(state.seat, s) - SETTLE })).sort((x, y) => y.saves - x.saves);
    return best?.saves > 0 ? best.s : null;
  }
  function find() {
    if (a.rains(state.t) && Math.min(harm(state.seat, 0, state.t), harm(state.seat, 1, state.t)) > 0) { if (sheltered) return null; sheltered = true; return shelter(); }
    const open = Array.from({ length: a.seats }, (_, s) => s).filter((s) => s !== state.seat && round.knows(s) && Math.min(harm(s, 0, state.t), harm(s, 1, state.t)) < 0.3)
      .sort((x, y) => a.walk(state.seat, x) - a.walk(state.seat, y)).slice(0, IN_SIGHT);
    const scouted = scout(a, { seat: state.seat, t: state.t, used: new Set(), n: scouts(crows), roll: rnd }), pointed = open.filter((s) => scouted.includes(s));
    if (error === null) return (pointed.length ? pointed : open)[0];
    let best = null, most = 0;
    for (const s of open) {
      const walk = a.walk(state.seat, s), t = state.t + walk, told = state.tips.find((x) => x.seat === s);
      let lasts = guess(s, t);
      if (does("share") && told) lasts = told.until - t;
      if (does("cat") && round.cat(s)) lasts = Math.max(lasts, 60);
      if (pointed.includes(s)) lasts = Math.max(lasts, SCOUTED);
      // The share of the time that would count, with what it costs to get there and settle.
      const worth = (lasts - SETTLE) / (lasts + walk);
      if (worth > most) [most, best] = [worth, s];
    }
    return best;
  }
  while (state.phase !== "over") {
    if (state.caller) { round.answer(state.caller.type === "dog" ? does("dog") : does("share")); seconds += 5; continue; }
    if (thing && !state.out) round.takeOut(thing);
    if (does("drink")) round.open();
    if (does("drink") && rnd() < 0.05) round.swig();
    if (does("paper") && round.damp && (!state.out || state.out.kind !== "crossword") && !thing) round.takeOut("crossword");
    const here = harm(state.seat, state.end, state.t);
    if (does("shuffle") && here > harm(state.seat, 1 - state.end, state.t)) round.shuffle();
    // Nobody gets up at the first leaf: only once the shade has nearly got to them, and not twice in a minute.
    const mood = round.mood(), bitten = mood.is === "cold" || (mood.is === "chilly" && mood.left <= 1);
    if (bitten && state.t - judged >= 3) {
      judged = state.t;
      const next = moves ? find() : null;
      if (next !== null && next !== undefined && state.t + a.walk(state.seat, next) + SETTLE < a.sunset) {
        round.walkTo(next, { escort: crows >= ARMY && a.walk(state.seat, next) >= LONG_WALK ? ESCORT : 0 });
        seconds += 18;
        if (state.phase !== "over" && harm(state.seat, state.end, state.t) > 0.3) round.shuffle();
        continue;
      }
      // With nowhere to go there is always a can.
      if (does("can") && state.cool > 0) round.open();
    }
    // A twig is right when the guess at ten minutes is near enough; not every bench has an edge worth guessing at.
    if (does("twig") && state.t - planted >= TWIG && a.shines(state.seat, state.t)) {
      planted = state.t;
      if (rnd() < 0.6 && Math.abs((rnd() * 2 - 1) * error * TWIG) <= NEAR_ENOUGH) known = state.t + AHEAD;
    }
    seconds += round.pass(0.5) / PACE[state.out?.kind ?? (state.can?.left ? "lager" : "idle")];
  }
  return { spent: state.warm, benches: state.log.filter((e) => e.type === "sit").length, longest: state.longest, seconds };
}

const careful = ["shuffle", "can", "twig", "share", "dog", "cat", "paper"], without = (what) => careful.filter((c) => c !== what), judge = { error: 0.3, uses: careful };
const people = {
  "never moves": { moves: false },
  "never moves, one can": { moves: false, uses: ["can"] },
  "never moves, can after can": { moves: false, uses: ["drink"] },
  "nearest sun": { error: null },
  "the same, using every rule": { error: null, uses: careful },
  "the same, after the crows": { error: null, uses: careful, crows: ARMY },
  "judges within 60%": { error: 0.6, uses: careful },
  "judges within 30%": judge,
  "judges within 15%": { error: 0.15, uses: careful },
  "judges perfectly": { uses: careful },
  "  30%, sun alone": { error: 0.3 },
  ...Object.fromEntries(careful.map((c) => [`  30% without ${c}`, { error: 0.3, uses: without(c) }])),
  "  30%, can after can": { error: 0.3, uses: [...careful, "drink"] },
  "  30%, a chapter all day": { ...judge, thing: "chapter" },
  "  30%, asleep all day": { ...judge, thing: "doze" },
  "  30%, a crow army": { ...judge, crows: ARMY },
};
const seasons = { March: [2027, 3, 14], June: [2027, 6, 14], October: [2027, 10, 1], December: [2026, 12, 28] };
const skies = { clear: null, broken: "broken", grey: "grey", wet: "rain", mist: "mist", damp: "damp" };
const several = ["never moves", "never moves, one can", "nearest sun", "the same, using every rule", "judges within 60%", "judges within 30%", "judges perfectly"]; // those worth following from sky to sky
const row = (name, cells, more = "") => console.log(`${name.padEnd(28)}${cells.map((v) => (typeof v === "string" ? v : v.toFixed(0)).padStart(10)).join("")}${more}`);

/** Everybody's afternoons in one place under one sky: for each season, what the best route has and what each of `who` made of it. */
function sit(world, place, sky, who) {
  return Object.values(seasons).map(([y, m, d]) => {
    const cells = Object.fromEntries(who.map((p) => [p, []])), best = [];
    for (let i = 0; i < days; i++) {
      const date = { y, m, d: d + i * 3 }, a = createAfternoon(world, date, { sky: sky && { sky: madeSky(date, sky) } }), plan = planDay(a, { name: place, avoid: world.avoid });
      best.push(bestRoute(a, plan.seat).warm);
      for (const p of who) for (let g = 0; g < 12; g++) cells[p].push(play(a, plan, people[p]));
    }
    return { best: mean(best), cells };
  });
}

for (const place of fs.readdirSync(DATA).filter((p) => fs.existsSync(`${DATA}/${p}/ground.gz`) && (!only || p === only))) {
  const world = loadPlace(place), clear = sit(world, place, null, Object.keys(people)), ideal = clear.map((s) => s.best), spent = (list) => mean(list.map((r) => r.spent));
  console.log(`\n${place}: minutes well spent under a clear sky, by season`);
  row("", Object.keys(seasons), "      mean   benches   longest   minutes of play");
  row("best route found", [...ideal, mean(ideal)]);
  for (const who in people) {
    const all = clear.flatMap((s) => s.cells[who]), of = (key) => mean(all.map((r) => r[key]));
    row(who, [...clear.map((s) => spent(s.cells[who])), of("spent")], `${of("benches").toFixed(1).padStart(10)}${of("longest").toFixed(0).padStart(10)}${(of("seconds") / 60).toFixed(1).padStart(18)}`);
  }
  // The same dates and benches under other skies: the mean of the four seasons, and then the worst of the wet ones apart.
  const under = Object.entries(skies).map(([, sky]) => (sky ? sit(world, place, sky, several) : clear)), wet = under[Object.keys(skies).indexOf("wet")];
  console.log(`\n${place}: the same by sky, over all seasons, and in the rain by season`);
  row("", [...Object.keys(skies), "", ...Object.keys(seasons)]);
  row("best route found", [...under.map((s) => mean(s.map((x) => x.best))), "wet:", ...wet.map((x) => x.best)]);
  for (const who of several) row(who, [...under.map((s) => mean(s.map((x) => spent(x.cells[who])))), "wet:", ...wet.map((x) => spent(x.cells[who]))]);
  row("benches, within 30%", under.map((s) => mean(s.flatMap((x) => x.cells["judges within 30%"].map((r) => r.benches))).toFixed(1)));
}
