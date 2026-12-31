import { SUN, lightAt } from "./shade.js";
import { ALL, LASTED, FARES, STAPLES, RULES, SETTLE, CHILL, DAMP, DOG, WAITS, WARMS, HOLD, HELD, CLOUD, RAIN, DARK, LAMP, PEACE, STORY, CLUE, CLUES, CAN, SIP, heatOf, unitsIn, unitsOf, TWIG, NEAR_ENOUGH } from "./things.js";
import { twoWay, sideOf } from "./sides.js";
import { EMPTIES, nook } from "./lob.js";
import { planDay, catOn, dice, goodFrom, keeps } from "./plan.js";
import { OTHERS, SITTERS, about, regularOf } from "./regulars.js";

const EPS = 1e-9, MOST = 80; // things lying about, at most
const ONCE = { paper: "wrapper" }; // what is now lying where an older version left something that there is no more of
const LEAVES = { orange: "peel", coffee: "cup", wings: "box", burger: "wrapper", pop: "tin", crisps: "packet", choc: "wrapper", lolly: "stick", cuppa: "cup", roll: "wrapper", cake: "wrapper", pint: "beaker", half: "beaker", short: "beaker", soda: "beaker", nuts: "packet" }; // what is left of a thing when it is finished: outside, a glass is a plastic one
const OWN = 1.7; // metres around the sitter where the shadows are the sitter's own
const APART = 12; // minutes between one caller and the next, however late the next is

const num = (v, most = 48 * 60, least = 0) => Number.isFinite(v) && v >= least && v <= most, whole = (v, most = 1e4) => Number.isInteger(v) && num(v, most), list = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
/**
 * What `keep` gave, as far as it still makes sense, or nothing where it does not say when it was and where you sat. Of one
 * begun under other rules that is all there is, since it can only be begun again.
 */
export function checkedRound(kept) {
  const bench = (s) => whole(s, kept.seats - 1), end = (e) => e === 0 || e === 1, had = (f) => Object.hasOwn(ALL, f?.kind) && bench(f.seat) && num(f.t);
  if (!kept || !whole(kept.seats) || !num(kept.t) || !bench(kept.seat) || !end(kept.end)) return undefined;
  const side = kept.side === 0 || kept.side === 1 ? { side: kept.side } : {}; // older ones do not say
  const { t, seat, seats, out, can, twig, company } = kept, rules = whole(kept.rules) ? kept.rules : 1;
  if (rules !== RULES) return { rules, t, seat, seats, end: kept.end, ...side, out: null };
  const sat = list(kept.sits).filter((s) => bench(s.seat) && end(s.end) && num(s.t)).map((s) => ({ t: s.t, seat: s.seat, end: s.end })), stretches = (all) => list(all).filter((h) => num(h?.[0]) && num(h[1])).map(([a, b]) => [a, b]).slice(-50);
  const begun = (v, kind = v?.kind) => (Object.hasOwn(ALL, kind) && kind !== "lager" && num(v?.minutes, LASTED[kind] ?? ALL[kind].minutes) && num(v.done, v.minutes) ? { kind, minutes: Math.min(v.minutes, v.done + ALL[kind].minutes), done: v.done, solved: whole(v.solved, CLUES) ? v.solved : 0, ...(kind === "coffee" ? { got: num(v.got, 1e5) ? v.got : 0 } : null) } : null);
  return {
    rules, t, seat, seats, end: kept.end, ...side,
    litter: list(kept.litter).map((l) => (Object.hasOwn(ONCE, l.k) ? { ...l, k: ONCE[l.k] } : l)).filter((l) => Object.hasOwn(EMPTIES, l?.k) && num(l.x, 1e5) && num(l.y, 1e5) && num(l.up, 5)).map((l) => ({ k: l.k, x: l.x, y: l.y, up: l.up, turn: num(l.turn, 10, -10) ? l.turn : 0, ...(num(l.roll, 10) ? { roll: l.roll } : {}), ...(num(l.lodged, 4, -4) ? { lodged: l.lodged } : {}), on: bench(l.on) ? l.on : null })).slice(-MOST),
    out: begun(out), bag: Object.fromEntries(Object.keys(ALL).map((k) => [k, begun(kept.bag?.[k], k)]).filter(([, v]) => v)),
    finished: list(kept.finished).filter(had).map((f) => ({ kind: f.kind, seat: f.seat, t: f.t })).slice(-200),
    got: FARES.filter((k) => list(kept.got).includes(k) || out?.kind === k || !!begun(kept.bag?.[k], k)),
    ...Object.fromEntries(["well", "late", "here", "longest"].map((k) => [k, num(kept[k], 1e5) ? kept[k] : 0])),
    settled: num(kept.settled, SETTLE) ? kept.settled : 0, chill: num(kept.chill, CHILL * DOG) ? kept.chill : 0, cold: !!kept.cold, wet: !!kept.wet, water: num(kept.water, 1) ? kept.water : null, paper: !!kept.paper, remarked: !!kept.remarked, peace: num(kept.peace, PEACE) ? kept.peace : 0, cool: num(kept.cool, HOLD) ? kept.cool : HOLD,
    sits: sat,
    strip: list(kept.strip).filter((s) => s === "walk" || whole(s, LAMP)).slice(0, 48 * 60),
    tips: list(kept.tips).filter((s) => bench(s.seat) && num(s.until)).map((s) => ({ seat: s.seat, until: s.until, dry: !!s.dry, ...(s.lit ? { lit: true } : {}) })),
    can: can && num(can.left, CAN.ml) && num(can.heat, 1e4) ? { left: can.left, heat: can.heat } : null,
    twig: twig && num(twig.x, 1e5) && num(twig.y, 1e5) && num(twig.t) ? { x: twig.x, y: twig.y, t: twig.t, lit: !!twig.lit } : null,
    company: company && whole(company.who, OTHERS + SITTERS.length - 1) && num(company.until) ? { who: company.who, until: company.until, told: whole(company.told, STORY.parts) ? company.told : 0, next: num(company.next) ? company.next : company.until } : null,
    units: num(kept.units, 1e4) ? kept.units : 0, waiting: whole(kept.waiting, 40) ? kept.waiting : 0,
    // Older ones do not say how many there were to come: four, until there were some after dark as well, and as many as now since `since`
    // is kept. In between there is only whether anybody had been.
    dealt: whole(kept.dealt, 40) ? kept.dealt : !Object.hasOwn(kept, "late") ? 4 : Object.hasOwn(kept, "since") || num(kept.called, 1e5) || kept.refused || kept.shared || kept.fed ? null : kept.waiting,
    // Nor when the clock was last moved, but whether it ever was.
    since: num(kept.since) ? kept.since : kept.byHand ? t : (sat[0]?.t ?? t), had: stretches(kept.had),
    days: Object.fromEntries(Object.entries(kept.days ?? {}).filter(([day]) => /^\d+-\d+-\d+$/.test(day)).map(([day, all]) => [day, stretches(all)]).slice(-60)),
    called: num(kept.called, 1e5) ? kept.called : null, gone: num(kept.gone, 1e5) ? kept.gone : null, byHand: !!kept.byHand,
    ...Object.fromEntries(["cans", "rollups", "fed", "refused", "shared"].map((k) => [k, whole(kept[k]) ? kept[k] : 0])),
    stayed: !!kept.stayed, dog: !!kept.dog, longestAt: bench(kept.longestAt) ? kept.longestAt : null,
    met: list(kept.met).filter((m) => ["stranger", "dog", "cat"].includes(m.type) && whole(m.who, OTHERS + SITTERS.length - 1)).map(({ type, who }) => ({ type, who })).slice(0, 40),
  };
}

const dayName = ({ y, m, d }) => `${y}-${m}-${d}`;
/** Stretches of the day in order, with those that touch made into one. */
const joined = (all) => all.toSorted((p, q) => p[0] - q[0]).reduce((out, [a, b]) => { const last = out.at(-1); if (last && a <= last[1]) out[out.length - 1] = [last[0], Math.max(last[1], b)]; else out.push([a, b]); return out; }, []);
/** Whether a round went through a minute of the day with somebody in it, and not by the hands of the clock being moved over it. */
export const satThrough = ({ since, t, had }, minute) => [...had, [since, t]].some(([a, b]) => a < minute && b >= minute);
/** The same of the sunset for one kept by a version that did not write down whether it had settled: not on a walk that was still being shown, which is when that came. */
export const satDown = (kept, sunset) => { const { sits, strip, t } = kept; return satThrough(kept, sunset) && !(sits.at(-1)?.t === t && t - (strip.length - 1 - strip.findLastIndex((s) => s !== "walk")) < sunset); };

/**
 * One afternoon played on the benches. What it is worth is the minutes spent settled and comfortable, whatever was done
 * with them. A sitter in the shade is cold after a while and warms up again in the sun; a cold can keeps the shade off for
 * so many minutes of the afternoon. Under cloud nobody is cold, and in the rain it is the ones with nothing overhead who
 * are. The sun goes down and nobody has to: after that it is the cold of the night that there is something to be had
 * against, in a lit window, company, a dog, tea or music, and the minutes go into a count of their own. It is over when
 * somebody goes home, or at dawn. It knows nothing of drawing or of real time: a caller moves the clock with `pass`
 * and makes the player's decisions with the other calls, each of which returns whether it was allowed. `kept` is one that
 * was broken off, to go on with; one that no longer fits the afternoon is left aside. `byHand` says that the time it begins
 * at was chosen by the player.
 */
export function createRound(afternoon, plan = planDay(afternoon), kept = null, { byHand = false } = {}) {
  const { world, day } = afternoon, rnd = dice(`round ${plan.seed}`);
  const state = {
    t: afternoon.start, gone: 0, byHand, seat: plan.seat, end: plan.end, side: plan.side, phase: "sitting", out: null, over: null,
    // What has been finished with and is lying about, on a bench if it says which, and the best throw of the afternoon.
    litter: [],
    got: [], // what has been had over a counter, and so is in the bag
    bag: {}, finished: [], log: [], strip: [], stayed: false, // `bag` has whatever is half done, as far as it has got
    // Minutes counted: before sunset, which is what an afternoon is worth, and after it; on this bench, and on the bench that has had the most.
    well: 0, late: 0, here: 0, longest: 0, longestAt: null,
    met: [], // everybody who has shared the bench
    get warm() { return Math.floor(state.well + 1e-6); },
    get after() { return Math.floor(state.late + 1e-6); },
    since: afternoon.start, had: [], days: {}, // when the clock was last moved, and the stretches of the day sat through before that, which do not count again, with those of other days by their dates
    settled: 0, chill: 0, cold: false, cool: HOLD, // how long on this bench, the shade or rain felt there, and how much of it a can will still keep off
    wet: false, peace: 0, // whether it was rain that was felt last, and for how long somebody soaked has put up with it
    water: null, paper: false, remarked: false, // how wet the bench still is under the sitter, once they have felt it, whether there is newspaper in between, and whether a wet one has come up yet
    twig: null, reckoned: [], // the twig in the ground, and how each one did
    caller: null, called: null, company: null, dog: false, tips: [], fed: 0, refused: 0, shared: 0, // `called` is how many minutes had gone when somebody last asked
    can: null, cans: 0, units: 0, rollups: 0, // the open can and what is left in it, and what has been had so far
    smoking: false, // a lit rollup, which keeps strangers off the bench
    afoot: null, // where somebody has got to who is up and about, as { x, y }, with `seat` still the bench that they left
    // `gone` is how many minutes have been spent. It is what the clock says less what it said at the start, until somebody moves its hands.
  };
  let onward = 0; // minutes of a walk that were still to go when it got light
  let rested = null; // minutes since settling here or waking up, once any have gone by
  let music = false; // whether there is something on that is worth nodding to
  const callers = plan.callers.slice(), from = () => state.afoot ?? state.seat;
  const note = (type, more = {}) => state.log.push({ type, t: state.t, seat: state.seat, end: state.end, ...more });
  const light = (t = state.t) => afternoon.at(state.seat, state.end, t, state.side);
  /** What it is like here: `sun`, `leaves`, `shade`, `cloud`, `dark`, `rain` or `dry`. */
  const feel = () => afternoon.feel(state.seat, state.end, state.t, state.side);
  /** Harm done by a minute here. Whoever has been soaked for long enough has stopped minding. */
  const weathers = (is = feel()) => (is === "rain" && state.peace >= PEACE - EPS ? 0 : afternoon.harm(state.seat, state.end, state.t, state.side));
  /** The same, with what the night does. */
  const harm = (is = feel()) => weathers(is) + (warmth() ? 0 : afternoon.nip(state.t));
  /** What there is against the cold of the night: `company`, a `dog`, a hot `cup`, `music`, or a lit `window`; nothing by day. */
  const warmth = () => (!afternoon.dark(state.t) ? null : state.company ? "company" : state.dog ? "dog" : ["tea", "coffee", "cuppa"].includes(state.out?.kind) ? "cup" : music ? "music" : afternoon.front(state.seat, state.end, state.t, state.side) ? "window" : null);
  /** Harm the bench itself does, while it is wet and there is nothing between it and the sitter. */
  const chills = (water = state.water) => (water > DAMP.felt && !state.paper ? DAMP.chills * water : 0);
  /** Minutes until the shade, the rain or the bench is felt, if it goes on as it is; a bench dries in the meantime. */
  function lasts(rate = harm()) {
    if (!chills()) return rate ? Math.ceil((limit() - state.chill) / rate - EPS) : Infinity;
    for (let m = 0.5, chill = state.chill, { water } = state; ; m += 0.5, water -= 0.5 / DAMP.dries) { const all = rate + chills(water); if (!all) return Infinity; if ((chill += all / 2) >= limit() - EPS) return Math.ceil(m); }
  }
  const cat = (seat = state.seat, t = state.t) => catOn(plan, seat, t);
  /** Those you have sat with before who are on other benches at the moment. Whoever has shared yours today has gone home. */
  const sitters = (t = state.t) => (plan.sitters ?? []).filter((one) => t >= one.from && t < one.to && one.seat !== state.seat && !state.met.some((m) => m.type === "stranger" && m.who === one.who));
  const sitter = (seat, t = state.t) => sitters(t).find((one) => one.seat === seat) ?? null;
  const lit = (x, y, t) => lightAt(world, x, y, day.at(t), 0.05) === SUN;
  const resumed = !!kept && kept.rules === RULES && kept.seats <= afternoon.seats && kept.t >= afternoon.sunrise && kept.t < afternoon.dawn;
  if (resumed) {
    const { rules, seats, sits, waiting, dealt, ...rest } = kept;
    Object.assign(state, { side: afternoon.sides[kept.seat] }, structuredClone(rest), { log: sits.map((s) => ({ type: "sit", ...s })) });
    state.gone ??= Math.max(0, state.t - afternoon.start);
    // As many are gone as had been, however many there were to come when it was kept. Nobody has been whose time has not come.
    callers.splice(0, Math.max(0, Math.min((dealt ?? callers.length) - waiting, callers.filter((c) => c.t - afternoon.start <= state.gone + EPS).length)));
    state.byHand ||= byHand;
  }
  if (!state.log.length) note("sit");
  const makeRoom = (c = cat()) => { if (c && c.end === state.end) state.end = 1 - c.end; };
  makeRoom();

  /** Puts away what is out, as far as it has got, to be gone on with whenever it comes out again. */
  function putAway(why) {
    const { out } = state;
    state.bag[out.kind] = out;
    state.out = null;
    note("packed", { kind: out.kind, why });
  }
  /** A new one of anything. A coffee has the minute it was got, since it cools whether or not anybody drinks it. */
  const fetched = (kind) => ({ kind, minutes: ALL[kind].minutes, done: 0, solved: 0, ...(kind === "coffee" ? { got: state.gone } : null) });
  /** Gets on with something by so many minutes, counts what was drunk of it, and says whether that was the last of it. */
  function goes(thing, minutes) {
    const was = thing.done;
    thing.done = Math.min(thing.minutes, was + minutes);
    state.units += (unitsOf(thing.kind) * (thing.done - was)) / ALL[thing.kind].minutes;
    return thing.done >= thing.minutes - EPS;
  }
  /** Something seen through to the end, wherever it was. What is left of it indoors is somebody else's to clear away. */
  function complete(thing) {
    state.finished.push({ kind: thing.kind, seat: state.seat, t: state.t });
    if (LEAVES[thing.kind] && !state.afoot) leave(LEAVES[thing.kind]);
    note("finished", { kind: thing.kind });
    if (state.out === thing) state.out = null; else delete state.bag[thing.kind];
  }
  /** Stands something finished with on the bench beside the sitter. */
  function leave(k) { state.litter.push({ k, ...nook(sideOf(world.seats[state.seat], state.side), state.litter), turn: Math.round(rnd() * 628) / 100, on: state.seat }); if (state.litter.length > MOST) state.litter.shift(); }
  /** An empty can keeps the place of a full one until another is wanted there. */
  const clearCan = () => { if (state.can && !state.can.left) { leave("can"); state.can = null; } };
  /** Whether the can beside the sitter has something in it, and the sun has not been at it. */
  const fresh = () => !!state.can?.left && state.can.heat < WARMS - EPS;
  /** The stretches of this day that have been sat through, up to now. */
  const through = () => (state.t > state.since ? joined([...state.had, [state.since, state.t]]) : state.had);
  /** Harm the shade can do before it is felt. */
  const limit = () => (state.dog ? CHILL * DOG : CHILL);
  /** Whether the can is what is keeping the shade off, in this light. */
  const held = (rate = harm()) => rate > 0 && state.cool > EPS && fresh();
  /** Sits down somewhere after so many minutes on the way, of which those after dawn are the next day's. Anywhere but the bench that was left is begun afresh. */
  function sit(next, side, walk, end = state.end) {
    const was = state.t, minutes = Math.min(walk, afternoon.dawn - was), t = was + minutes, there = sitter(next, t), same = next === state.seat;
    onward = walk - minutes;
    if (!same) { clearCan(); note("leave", { to: next }); }
    for (let i = 0; i < minutes; i++) state.strip.push("walk");
    Object.assign(state, { t, gone: state.gone + minutes, afoot: null, seat: next, side: twoWay(world.seats[next]) && side ? 1 : 0, end, settled: 0, here: 0, chill: 0, cold: false, wet: false, peace: 0, water: null, paper: false, twig: null, caller: null, company: null, dog: false });
    makeRoom(cat() ?? there);
    note("sit");
    // Whoever is on it already makes room without being asked.
    if (there) { state.met.push({ type: "stranger", who: there.who }); state.shared++; state.company = { until: Math.max(there.to, state.t + STORY.every * 2), who: there.who, told: 0, next: state.t + STORY.every }; note("joined", { who: there.who }); }
    passes(was);
    return true;
  }
  /** Time that goes by on foot. It is worth nothing and costs nothing else, and gets the cold out of the bones. */
  function strolls(step) {
    if (Math.floor(state.gone + 1e-6) >= state.strip.length) state.strip.push("walk");
    const was = state.t;
    state.t += step;
    state.gone += step;
    state.chill = Math.max(0, state.chill - step);
    if (state.chill <= limit() - 1 + EPS) state.cold = false;
    watch();
    if (state.company && state.t >= state.company.until) { const { who, told } = state.company; state.company = null; note("alone", { company: who, told }); }
    passes(was);
  }
  /** The sun goes down on whatever anybody is doing, and that is all it does. It is when it comes up again that the day is another one. */
  function passes(was) {
    if (was < afternoon.sunset - EPS && state.t >= afternoon.sunset - EPS) note("sunset");
    if (state.t >= afternoon.dawn - EPS) finish("dawn");
  }
  function finish(why) {
    if (state.out && why !== "dawn") putAway(why);
    state.over = why;
    state.phase = "over";
    note("over", { why });
  }
  /**
   * Something true about another bench within reach: one that keeps its sun or, if it is raining, its dry, or the last to be lit. On a day with neither there is nothing to say.
   * After dark it is the one near here where the lights are the last to go out.
   */
  function tip() {
    if (afternoon.dark(state.t)) {
      const till = (s) => Math.min(afternoon.litTill(s), afternoon.dawn), here = Math.max(state.t + 40, till(state.seat) + 1);
      const late = world.seats.map((_, seat) => ({ seat, until: till(seat), dry: false, lit: true })).filter((one) => one.until > here && one.seat !== state.seat && afternoon.walk(state.seat, one.seat) <= 9).sort((a, b) => b.until - a.until || afternoon.walk(state.seat, a.seat) - afternoon.walk(state.seat, b.seat));
      return late[0] ?? null;
    }
    const dry = afternoon.rains(state.t), t = Math.ceil(state.t), { last } = afternoon;
    const good = goodFrom(afternoon, state.seat, t, { told: true }).map(([walk, seat]) => ({ seat, until: t + walk + keeps(afternoon, seat, t + walk, { clear: !dry }), dry })).sort((a, b) => b.until - a.until);
    if (good.length) return good[Math.floor(rnd() * Math.min(5, good.length))];
    return !dry && afternoon.sunny && last.seat !== state.seat && last.t > t + afternoon.walk(state.seat, last.seat) ? { seat: last.seat, until: last.t, dry } : null;
  }
  /** Checks the twig: it is right when the light on it changes about ten minutes after it went in. */
  function watch() {
    const { twig } = state;
    if (!twig) return;
    const after = state.t - twig.t, changed = lit(twig.x, twig.y, state.t) !== twig.lit;
    if (!changed && after < TWIG + NEAR_ENOUGH) return;
    const right = changed && Math.abs(after - TWIG) <= NEAR_ENOUGH;
    state.reckoned.push({ after: changed ? after : null, right });
    note("reckoned", { after: changed ? after : null, right });
    state.twig = null;
  }

  const round = {
    state, afternoon, plan: { ...plan, callers }, light, feel, warmth, cat, sitter, sitters, resumed, fresh,
    /** All that is needed to go on from here another time. Whoever is standing there asking will come back and ask again, and whoever is up and about begins from the bench they left. */
    keep() {
      if (state.phase !== "sitting") return null;
      const { phase, over, caller, warm, after, reckoned, smoking, afoot, log, ...rest } = state;
      return { ...rest, called: caller ? null : state.called, rules: RULES, seats: afternoon.seats, sits: log.filter((e) => e.type === "sit").map(({ t, seat, end }) => ({ t, seat, end })), waiting: callers.length + (caller ? 1 : 0), dealt: plan.callers.length };
    },
    /** The same for the bench on another day, or under another sky, from a minute that was chosen. What has been sat through is remembered for each day. */
    moved(date, t) {
      const days = { ...state.days, [dayName(afternoon.date)]: through() };
      return structuredClone({ ...round.keep(), t, since: t, had: days[dayName(date)] ?? [], days, tips: [], byHand: true });
    },
    /** What there is to go on with when the next day begins at a minute: the bench as it is, everything on it and whoever is there, and a count that begins again. Whoever was on the way there when it did has the rest of the walk behind them. */
    tomorrow(begins) {
      const { seat, end, side, litter, out, bag, got, can, chill, cold, settled, water, paper, company, dog } = state, t = begins + onward, on = t - state.t;
      return structuredClone({
        rules: RULES, seats: afternoon.seats, t, seat, end, side, litter, out, bag: Object.fromEntries(Object.entries(bag).map(([k, v]) => [k, k === "coffee" ? { ...v, got: 0 } : v])), got, can, chill, cold, water, paper, dog, byHand: true, cool: HOLD, gone: onward, settled,
        ...(out?.kind === "coffee" ? { out: { ...out, got: 0 } } : null), company: company && { ...company, until: Math.max(t, company.until + on), next: Math.max(t, company.next + on) },
        finished: [], strip: Array(Math.ceil(onward)).fill("walk"), tips: [], met: [], sits: [{ t, seat, end }], waiting: 0, dealt: 0,
      });
    },
    /** The minute until which the time has been sat through once already, by somebody who was ahead of the clock and came back, or null. */
    get had() {
      return joined(state.had).find(([a, b]) => a <= state.t && b >= state.t)?.[1] ?? null;
    },
    /** Whether there is music on that is good, and near enough to nod to. */
    set music(on) { music = !!on; },
    /** Whether the bench is wet and there is nothing between it and whoever is on it. */
    get damp() { return chills() > 0; },
    /** How it is to sit here now, whether that is to do with rain, and the minutes until it changes if the weather and the light do not. */
    mood() {
      const rate = harm() + chills(), can = held(rate), by = (state.cold ? state.wet : afternoon.rains(state.t)) ? { wet: true } : !harm() && chills() ? { damp: true } : {}, chilly = can ? Infinity : lasts();
      if (state.cold && !can) return { is: "cold", left: 0, ...by };
      if (state.settled < SETTLE - EPS) return { is: "settling", left: Math.ceil(SETTLE - state.settled - EPS), chilly, ...by };
      if (can) return { is: "held", left: Math.ceil(state.cool - EPS), ...by };
      return chilly < Infinity ? { is: "chilly", left: chilly, ...by } : { is: "fine", left: Infinity, ...by };
    },

    /** Takes something out of the bag, and puts away whatever was out. It goes on from where it was left; a can is stood beside you. */
    takeOut(kind) {
      if (state.phase !== "sitting" || state.afoot || state.out?.kind === kind || !round.has(kind)) return false;
      if (kind === "lager") return round.open();
      if (state.out) putAway("swapped");
      state.out = state.bag[kind] ?? fetched(kind);
      delete state.bag[kind];
      state.water ??= afternoon.damp(state.seat, state.t);
      if (kind === "crossword" && chills()) { state.paper = true; note("paper"); }
      if (kind === "doze") state.twig = null;
      note("out", { kind });
      return true;
    },

    /** Whether a thing is in the bag. What is had over a counter has to be fetched once. */
    has: (kind) => !FARES.includes(kind) || state.got.includes(kind),
    /** Something handed over a counter, which goes in the bag. It can be asked for as often as wanted, and is a full one every time. */
    fetch(kind) {
      if (state.phase !== "sitting" || !state.afoot || ![...FARES, ...STAPLES].includes(kind)) return false;
      if (!round.has(kind)) state.got.push(kind);
      delete state.bag[kind];
      if (kind === "coffee") state.bag.coffee = fetched("coffee");
      note("fetched", { kind });
      return true;
    },

    /** Puts away what is out, to go on with later. */
    packUp() {
      if (state.phase !== "sitting" || !state.out) return false;
      putAway("early");
      return true;
    },

    /** Slides to the other end of the bench, unless somebody is on it. Nobody does it asleep. */
    shuffle() {
      if (state.phase !== "sitting" || state.afoot || state.out?.kind === "doze" || state.company || cat()) return false;
      state.end = 1 - state.end;
      note("shuffle");
      return true;
    },

    /** Turns to face the other way, where there is no back in the way. The end of the bench stays the same. */
    turn() {
      if (state.phase !== "sitting" || state.afoot || !twoWay(world.seats[state.seat])) return false;
      state.side = 1 - state.side;
      note("turned");
      return true;
    },

    /** Whether a bench can be gone to: mist hides those far off, unless somebody has told you of one. */
    knows: (seat) => afternoon.sees(from(), seat, state.t) || state.tips.some((tip) => tip.seat === seat),

    /**
     * Walks to another seat, packing up whatever is out, and sits down on the side given or on the one with the view. An
     * `escort` saves that many minutes of it. From somewhere on foot it may be back to the same seat.
     */
    walkTo(next, { escort = 0, side = afternoon.sides[next] } = {}) {
      if (state.phase !== "sitting" || (next === state.seat && !state.afoot) || !round.knows(next)) return false;
      if (state.out) putAway("left");
      return sit(next, side, Math.max(1, afternoon.walk(from(), next) - escort));
    },

    /** Gets up and stands at a place beside the bench. Whatever was out goes back in the bag, and a dog goes about its business. */
    getUp({ x, y }) {
      if (state.phase !== "sitting" || state.afoot) return false;
      if (state.out) putAway("left");
      clearCan();
      Object.assign(state, { afoot: { x, y }, dog: false });
      return true;
    },
    /** Sits down on a seat that has been walked up to, at one end of it unless somebody is there. Back where they were, whoever it is goes on as they were. */
    sitDown(next, { side = afternoon.sides[next], end = state.end } = {}) {
      if (state.phase !== "sitting" || !state.afoot) return false;
      if (next !== state.seat) return sit(next, side, 0, end);
      state.afoot = null;
      state.side = twoWay(world.seats[next]) && side ? 1 : 0;
      if (!state.company) state.end = end;
      makeRoom();
      return true;
    },

    /**
     * Moves the hands of the clock, either way, to any minute until the next sunrise. No time is spent: whatever is out stays as
     * far along as it was, whoever is beside you has as long to stay, and whoever was coming is as far off. A twig is a
     * guess about ten minutes that will now not happen, so it comes out. What has been sat through does not count again.
     */
    setClock(to, { now = false } = {}) {
      if (state.phase !== "sitting" || !Number.isFinite(to)) return false;
      const t = Math.min(afternoon.dawn - 1, Math.max(afternoon.sunrise, now ? to : Math.floor(to)));
      for (const one of [state.company, state.caller]) if (one) one.until += t - state.t;
      if (state.company) state.company.next += t - state.t;
      Object.assign(state, { t, twig: null, since: t, had: through(), ...(!now && { byHand: true }) });
      // A cat that is there at that hour has the bench as it has it at any other.
      if (cat()) state.company = state.caller = null;
      makeRoom();
      note("clock");
      return true;
    },

    goHome() { if (state.phase !== "over") finish("home"); },

    /** Plants a twig where the edge of the shade should be in ten minutes. Says why not, or nothing when it is in. */
    plant(x, y) {
      if (state.phase !== "sitting" || state.out?.kind === "doze") return "asleep";
      if (state.twig) return "one";
      if (Math.hypot(x - world.seats[state.seat].x, y - world.seats[state.seat].y) < OWN) return "own";
      state.twig = { x, y, t: state.t, lit: lit(x, y, state.t) };
      note("twig");
      return null;
    },

    /** A clue solved is a few minutes less crossword. */
    solve() {
      if (state.out?.kind !== "crossword" || state.out.solved >= CLUES) return false;
      state.out.solved++;
      state.out.minutes = Math.max(state.out.done + 0.5, state.out.minutes - CLUE);
      note("solved");
      return true;
    },

    /** Stands a cold can beside the sitter, whatever else is out, unless there is one there already. */
    open() {
      if (state.phase !== "sitting" || fresh()) return false;
      clearCan();
      state.can = { left: CAN.ml, heat: 0 };
      note("opened");
      return true;
    },

    /** A pull at the can, cold or not, opening one if need be. It is counted, and changes nothing else. */
    swig() {
      if (state.phase !== "sitting") return null;
      if (!state.can?.left) round.open();
      const { can } = state;
      if (can.left === CAN.ml) state.cans++;
      const ml = Math.min(CAN.swig, can.left);
      can.left -= ml;
      state.units += unitsIn(ml);
      note("swig");
      return can;
    },
    /** How hot the coffee is, wherever it is, from 1 down to 0; nothing if there is none begun. */
    heat(temp) { const cup = state.out?.kind === "coffee" ? state.out : state.bag.coffee; return cup ? heatOf(state.gone - cup.got, temp) : null; },
    /** A sip of the coffee, out on the bench or straight from the bag, beginning one if need be. */
    sip() {
      if (state.phase !== "sitting") return null;
      const cup = state.out?.kind === "coffee" ? state.out : (state.bag.coffee ??= fetched("coffee")), last = goes(cup, SIP);
      note("sip");
      if (last) complete(cup);
      return cup;
    },
    /** A mouthful of something from a counter, at the counter, at a table there or on a bench. Returns what there is of it, or nothing if there is none to be had. */
    sup(kind) {
      if (kind === "coffee") return round.sip();
      if (state.phase !== "sitting" || !FARES.includes(kind) || !ALL[kind].goes || !round.has(kind)) return null;
      const thing = state.out?.kind === kind ? state.out : (state.bag[kind] ??= fetched(kind)), last = goes(thing, ALL[kind].minutes / ALL[kind].goes);
      note("sup", { kind });
      if (last) complete(thing);
      return thing;
    },
    /** What there is to throw from here, the last left first: an empty can at hand, then those beside it. */
    spare() {
      const { litter, can, seat } = state;
      return [...(can && !can.left ? [{ k: "can", from: "hand" }] : []), ...litter.filter((l) => l.on === seat).map((l) => ({ k: l.k, from: l })).reverse()];
    },
    /** Lets go of one of those. */
    letFly({ from }) {
      const i = state.litter.indexOf(from);
      if (state.phase !== "sitting" || (from !== "hand" && i < 0)) return false;
      if (from === "hand") state.can = null; else state.litter.splice(i, 1);
      return true;
    },
    /** Puts one that was brought along down beside whoever has just sat down with it. */
    beside({ from }) { const i = state.litter.indexOf(from); if (i >= 0) leave(state.litter.splice(i, 1)[0].k); },
    /** Something thrown has come to rest at a place, `up` metres above the ground, and stays there. */
    lies(l) { state.litter.push({ ...l, on: null }); if (state.litter.length > MOST) state.litter.shift(); },
    /** What is left of a rollup. */
    stub() { leave("butt"); },
    /** Another rollup made. */
    roll() { state.rollups++; note("rolled"); },

    /** Whoever is beside you goes to sit somewhere else, sooner than they meant to. It costs nobody anything, and the other end is free again. */
    excuse() {
      if (!state.company) return false;
      state.company = null;
      note("excused");
      return true;
    },

    /** Room made for whoever is standing there, or something for the dog. Nothing done in time is a no. */
    answer(yes) {
      const { caller } = state;
      if (!caller) return null;
      state.caller = null;
      note("answer", { who: caller.type, yes, caller });
      if (!yes) { state.refused++; return { caller }; }
      state.met.push({ type: caller.type, who: caller.who ?? 0 });
      if (caller.type === "dog") { state.dog = true; state.fed++; return { caller }; }
      state.shared++;
      // On a day with no sun to follow they stay till they have finished what they were saying.
      state.company = { until: state.t + (!afternoon.sunny || afternoon.dark(state.t) ? STORY.stays : caller.stays), who: caller.who, told: 0, next: state.t + STORY.every };
      const told = tip();
      if (told) state.tips.push(told);
      return { caller, tip: told };
    },

    /**
     * Lets time go by on the bench, or on foot, stopping early when something happens. Returns the minutes that passed. With `peeking`
     * a dozer has one eye open, and the sleep gets no further.
     */
    pass(minutes, { peeking = false, away = false } = {}) {
      let left = minutes;
      while (left > EPS && state.phase === "sitting") {
        const step = Math.min(left, Math.floor(state.t * 2 + 1 + 1e-6) / 2 - state.t);
        if (state.afoot) { const noted = state.log.length; strolls(step); left -= step; if (state.log.length > noted) break; continue; }
        const is = feel(), rain = is === "rain" && weathers(is) > 0;
        state.water = Math.min(state.water ?? 1, afternoon.damp(state.seat, state.t));
        const seat = chills(), rate = harm(is) + seat, can = held(rate), spoils = afternoon.spoils(state.seat, state.end, state.t, state.side);
        if (Math.floor(state.gone + 1e-6) >= state.strip.length) state.strip.push(can ? HELD : is === "cloud" || is === "dry" ? CLOUD : is === "rain" ? RAIN : is !== "dark" ? light() : afternoon.lamplit(state.seat, state.end, state.t, state.side) ? LAMP : DARK);
        const was = state.t, night = afternoon.dark(was);
        state.t += step;
        state.gone += step;
        left -= step;
        const before = state.log.length, comfortable = can || !state.cold;
        watch();
        if (state.caller?.type === "stranger" && state.smoking) { note("putoff", { caller: state.caller }); state.caller = null; } else if (state.t >= state.caller?.until) round.answer(false);
        if (state.company && state.t >= state.company.until) { const { who, told } = state.company; state.company = null; note("alone", { company: who, told }); }
        // Nobody tells a story to somebody asleep, and the last part is only for a day when they can stay for it.
        if (state.company && state.out?.kind !== "doze" && state.t >= state.company.next && state.company.told < STORY.parts) {
          const { company } = state;
          if (company.told < STORY.parts - 1 || company.until >= state.t + 3) { note("story", { who: company.who, part: company.told, last: company.told === STORY.parts - 1 }); company.told++; }
          company.next = state.t + STORY.every;
        }
        rested = state.settled < SETTLE - EPS || state.out?.kind === "doze" ? 0 : (rested ?? 1) + step; // somebody gone back to has been settled for longer than that
        if (state.settled < SETTLE - EPS) { if ((state.settled = Math.min(SETTLE, state.settled + step)) >= SETTLE - EPS) { note("settled"); if (cat()) state.met.push({ type: "cat", who: 0 }); } }
        else if (comfortable && !round.had) { state[night ? "late" : "well"] += step; if ((state.here += step) > state.longest) { state.longest = state.here; state.longestAt = state.seat; } }
        if (can) { if ((state.cool = Math.max(0, state.cool - step)) <= EPS) note("spent"); } else if (rate) state.wet = rain;
        if (!can) state.chill = rate ? Math.min(limit(), state.chill + step * rate) : Math.max(0, state.chill - step);
        if (state.can?.left && fresh()) { state.can.heat += step * spoils; if (!fresh()) note("soup"); }
        // Cold comes at the limit, and goes a minute short of it, so that one leaf in the wind does not do both. It wakes a
        // dozer, who may lie down in it again: nothing in the bag needs the sun.
        if (!state.cold && !can && state.chill >= limit() - EPS) {
          state.cold = true;
          note("cold", { kind: state.out?.kind, wet: state.wet, damp: rate === seat, night: night && !state.wet && rate !== seat });
          if (state.out?.kind === "doze") { state.bag.doze = state.out; state.out = null; }
        } else if (state.cold && (can || state.chill <= limit() - 1 + EPS)) { state.cold = false; note("warm", { wet: state.wet, is: feel(), by: warmth() }); }
        // Getting wet with a cold can in hand or a wet bench underneath goes half way towards not minding it, and half the
        // rain is minded for a quarter of the time.
        if (rain && (can || state.cold)) state.peace = Math.min(PEACE, state.peace + (step * (can ? 0.5 : 1) * (seat ? 0.5 : 1)) / afternoon.open(state.seat, state.end, state.t - step, state.side) ** 2);
        if (seat && !state.remarked && (!rain || state.settled >= 3)) { state.remarked = true; note("damp", { why: afternoon.wetted(state.t) }); }
        state.water = Math.max(0, state.water - step / DAMP.dries);
        const { out } = state;
        if (out && !peeking && goes(out, step)) complete(out);
        else if (!away && rested >= 1 - EPS && out?.kind !== "doze" && callers.length && state.gone >= Math.max(callers[0].t - afternoon.start, (state.called ?? -APART) + APART) - EPS && !state.company && !state.caller && !cat()) {
          // The clock may have been moved to an hour that one of the regulars is at home by.
          const caller = callers.shift(), known = caller.type === "stranger" && regularOf(caller.who), home = known && !about(afternoon.date, state.t).includes(known);
          if (!home) state.called = state.gone;
          if (home) { /* Nobody comes, and nobody is told of it. */ } else if (caller.type === "stranger" && state.smoking) note("putoff", { who: caller.who });
          else if (caller.type !== "dog" || !state.dog) { state.caller = { ...caller, until: state.t + WAITS }; note("caller", { who: caller.type }); }
        }
        passes(was);
        if (state.log.length > before) break;
      }
      // Being on the last lit bench when its sun goes is worth remembering.
      if (state.seat === afternoon.last.seat && state.t >= afternoon.last.t && state.t <= afternoon.sunset && afternoon.shines(state.seat, afternoon.last.t)) state.stayed = true;
      return minutes - left;
    },
  };
  return round;
}
