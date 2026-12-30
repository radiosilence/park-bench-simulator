import { SUN, lightAt } from "./shade.js";
import { THINGS, CHILL, DOG, CLUE, CLUES, CAN, unitsIn, EARLY, TWIG, NEAR_ENOUGH } from "./things.js";
import { planDay, catOn, dice } from "./plan.js";
import { OTHERS, SITTERS } from "./regulars.js";

const EPS = 1e-9;
const OWN = 1.7; // metres around the sitter where the shadows are the sitter's own
const APART = 12; // minutes between one caller and the next, however late the next is

const num = (v, most = 24 * 60, least = 0) => Number.isFinite(v) && v >= least && v <= most, whole = (v, most = 1e4) => Number.isInteger(v) && num(v, most), list = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
/** What `keep` gave, as far as it still makes sense, or nothing where it does not say when it was and where you sat. */
export function checkedRound(kept) {
  const bench = (s) => whole(s, kept.seats - 1), end = (e) => e === 0 || e === 1, thing = (f) => Object.hasOwn(THINGS, f?.kind), had = (f) => thing(f) && bench(f.seat) && num(f.t);
  if (!kept || !whole(kept.seats) || !num(kept.t) || !bench(kept.seat) || !end(kept.end)) return undefined;
  const { t, seat, seats, out, can, twig, company } = kept, once = (all) => all.filter((f, i) => all.findIndex((g) => g.kind === f.kind) === i);
  return {
    t, seat, seats, end: kept.end,
    out: thing(out) && num(out.minutes, 100) && num(out.done, out.minutes) ? { kind: out.kind, minutes: out.minutes, done: out.done, chill: num(out.chill, 100) ? out.chill : 0, solved: whole(out.solved, CLUES) ? out.solved : 0, earns: !!out.earns } : null,
    bag: Object.fromEntries(Object.keys(THINGS).filter((k) => whole(kept.bag?.[k], 1)).map((k) => [k, kept.bag[k]])),
    used: list(kept.used).filter(bench),
    finished: once(list(kept.finished).filter(had)).map((f) => ({ kind: f.kind, seat: f.seat, t: f.t })),
    packed: once(list(kept.packed).filter((f) => had(f) && whole(f.minutes, THINGS[f.kind].minutes * EARLY))).map((f) => ({ kind: f.kind, seat: f.seat, t: f.t, minutes: f.minutes })),
    spoiled: once(list(kept.spoiled).filter(had)).map((f) => ({ kind: f.kind, seat: f.seat, t: f.t })),
    sits: list(kept.sits).filter((s) => bench(s.seat) && end(s.end) && num(s.t)).map((s) => ({ t: s.t, seat: s.seat, end: s.end })),
    strip: list(kept.strip).filter((s) => s === "walk" || whole(s, 2)).slice(0, 24 * 60),
    tips: list(kept.tips).filter((s) => bench(s.seat) && num(s.until)).map((s) => ({ seat: s.seat, until: s.until })),
    can: can && num(can.left, CAN.ml) && num(can.heat, 1e4) ? { left: can.left, heat: can.heat } : null,
    twig: twig && num(twig.x, 1e5) && num(twig.y, 1e5) && num(twig.t) ? { x: twig.x, y: twig.y, t: twig.t, lit: !!twig.lit } : null,
    company: company && whole(company.who, OTHERS + SITTERS.length - 1) && num(company.until) ? { who: company.who, until: company.until } : null,
    ahead: whole(kept.ahead, 3) ? kept.ahead : 0, units: num(kept.units, 1e4) ? kept.units : 0, waiting: whole(kept.waiting, 4) ? kept.waiting : 0,
    called: num(kept.called, 1e5) ? kept.called : null, gone: num(kept.gone, 1e5) ? kept.gone : null, byHand: !!kept.byHand,
    ...Object.fromEntries(["cans", "rollups", "fed", "refused", "shared"].map((k) => [k, whole(kept[k]) ? kept[k] : 0])),
    sandwich: kept.sandwich !== false, stayed: !!kept.stayed, dog: !!kept.dog,
  };
}

/**
 * One afternoon played on the benches. It knows nothing of drawing or of real time: a caller moves the clock with `pass`
 * and makes the player's decisions with the other calls, each of which returns whether it was allowed. `kept` is one that
 * was broken off, to go on with; one that no longer fits the afternoon is left aside. `byHand` says that the time it begins
 * at was chosen by the player.
 */
export function createRound(afternoon, plan = planDay(afternoon), kept = null, { byHand = false } = {}) {
  const { world, day } = afternoon, rnd = dice(`round ${plan.seed}`);
  const state = {
    t: afternoon.start, gone: 0, byHand, seat: plan.seat, end: plan.end, phase: "sitting", out: null, over: null,
    bag: Object.fromEntries(plan.bag.map((k) => [k, 1])), sandwich: true, used: new Set(), warm: 0,
    finished: [], packed: [], spoiled: [], log: [], strip: [], stayed: false,
    twig: null, ahead: 0, reckoned: [], // the twig in the ground, the looks ahead it has earned, and how each twig did
    caller: null, called: null, company: null, dog: false, tips: [], fed: 0, refused: 0, shared: 0, // `called` is how many minutes had gone when somebody last asked
    can: null, cans: 0, units: 0, rollups: 0, // the open can and what is left in it, and what has been had so far
    smoking: false, // a lit rollup, which keeps strangers off the bench
    // `gone` is how many minutes have been spent. It is what the clock says less what it said at the start, until somebody moves its hands.
  };
  const callers = plan.callers.slice();
  const note = (type, more = {}) => state.log.push({ type, t: state.t, seat: state.seat, end: state.end, ...more });
  const light = (t = state.t) => afternoon.at(state.seat, state.end, t);
  const cat = (seat = state.seat, t = state.t) => catOn(plan, seat, t);
  const lit = (x, y, t) => lightAt(world, x, y, day.at(t), 0.05) === SUN;
  const resumed = !!kept && kept.seats === afternoon.seats && kept.t >= afternoon.sunrise && kept.t < afternoon.sunset;
  if (resumed) {
    const { seats, sits, used, bag, waiting, ...rest } = kept, sum = (all, minutes) => all.reduce((n, f) => n + minutes(f), 0);
    Object.assign(state, structuredClone(rest), { used: new Set(used), log: sits.map((s) => ({ type: "sit", ...s })), warm: sum(rest.finished, (f) => THINGS[f.kind].minutes) + sum(rest.packed, (f) => f.minutes) });
    for (const kind of plan.bag) state.bag[kind] = bag[kind] ?? 1;
    callers.splice(0, callers.length - waiting);
    state.gone ??= Math.max(0, state.t - afternoon.start);
    state.byHand ||= byHand;
  }
  if (!state.log.length) note("sit");
  const makeRoom = () => { const c = cat(); if (c && c.end === state.end) state.end = 1 - c.end; };
  makeRoom();

  /** Minutes that putting away what is out would keep. */
  const keeps = () => (state.out?.earns ? Math.floor(state.out.done * EARLY) : 0);
  function putAway(why) {
    const { kind, earns } = state.out, minutes = keeps();
    state.warm += minutes;
    if (earns) state.packed.push({ kind, seat: state.seat, t: state.t, minutes });
    note("packed", { kind, minutes, why });
    state.out = null;
  }
  function finish(why) {
    if (state.out) putAway(why);
    state.over = why;
    state.phase = "over";
    note("over", { why });
  }
  /** Something true about a bench within reach that this player has not used. */
  function tip() {
    const good = [];
    for (let s = 0; s < afternoon.seats; s++) {
      const walk = afternoon.walk(state.seat, s), t = Math.ceil(state.t) + walk + 10;
      if (s === state.seat || state.used.has(s) || walk > 9 || t >= afternoon.sunset) continue;
      good.push([afternoon.lasts(s, undefined, t) + 10, s, t]);
    }
    if (!good.length) return null;
    good.sort((a, b) => b[0] - a[0]);
    const [, seat, t] = good[Math.floor(rnd() * Math.min(5, good.length))];
    return { seat, until: t + afternoon.lasts(seat, undefined, t) };
  }
  /** Checks the twig: it is right when the light on it changes about ten minutes after it went in. */
  function watch() {
    const { twig } = state;
    if (!twig) return;
    const after = state.t - twig.t, changed = lit(twig.x, twig.y, state.t) !== twig.lit;
    if (!changed && after < TWIG + NEAR_ENOUGH) return;
    const right = changed && Math.abs(after - TWIG) <= NEAR_ENOUGH;
    if (right) state.ahead = Math.min(3, state.ahead + 1);
    state.reckoned.push({ after: changed ? after : null, right });
    note("reckoned", { after: changed ? after : null, right });
    state.twig = null;
  }

  const round = {
    state, afternoon, plan, light, cat, resumed, keeps,
    /** All that is needed to go on from here another time. Whoever is standing there asking will come back and ask again. */
    keep() {
      if (state.phase !== "sitting") return null;
      const { phase, over, caller, warm, reckoned, smoking, used, log, ...rest } = state;
      return { ...rest, called: caller ? null : state.called, seats: afternoon.seats, used: [...used], sits: log.filter((e) => e.type === "sit").map(({ t, seat, end }) => ({ t, seat, end })), waiting: callers.length + (caller ? 1 : 0) };
    },
    /** Harm the thing that is out can take. A dog on your feet is no use to a can. */
    limit: () => (state.dog && !THINGS[state.out?.kind]?.cold ? CHILL * DOG : CHILL),
    /** Whether a cold thing has sat in the bag too long to be worth opening. */
    warm: (kind) => state.gone > (THINGS[kind].keeps ?? Infinity),

    /** Whether a thing would earn its minutes here and now: each does once, and a bench is good for one of them. */
    earns: (kind) => !!state.bag[kind] && !state.used.has(state.seat) && !round.warm(kind),

    /** Takes something out of the bag. Food and drink may always come out, and otherwise only what would earn. */
    takeOut(kind) {
      const earns = round.earns(kind);
      if (state.phase !== "sitting" || state.out || state.caller || (!earns && !THINGS[kind].endless)) return false;
      if (kind === "lager") { round.open(); if (!earns) return true; }
      if (earns) { state.bag[kind]--; state.used.add(state.seat); }
      state.out = { kind, minutes: THINGS[kind].minutes, done: 0, chill: 0, solved: 0, earns };
      if (kind === "doze") state.twig = null;
      note("out", { kind });
      return true;
    },

    /** Puts away what is out before it is finished or spoiled, and keeps half the minutes. */
    packUp() {
      if (state.phase !== "sitting" || !state.out) return false;
      putAway("early");
      return true;
    },

    /** Slides to the other end of the bench, unless somebody is on it. Nobody does it asleep. */
    shuffle() {
      if (state.phase !== "sitting" || state.out?.kind === "doze" || state.company || cat()) return false;
      state.end = 1 - state.end;
      note("shuffle");
      return true;
    },

    /** Walks to another seat, packing up whatever is out. An `escort` saves that many minutes of it. */
    walkTo(next, { escort = 0 } = {}) {
      if (state.phase !== "sitting" || next === state.seat) return false;
      if (state.out) putAway("left");
      if (!state.can?.left) state.can = null;
      const minutes = Math.max(1, afternoon.walk(state.seat, next) - escort);
      note("leave", { to: next });
      for (let i = 0; i < minutes; i++) state.strip.push("walk");
      Object.assign(state, { t: state.t + minutes, gone: state.gone + minutes, seat: next, twig: null, caller: null, company: null, dog: false });
      makeRoom();
      note("sit");
      if (state.t >= afternoon.sunset) finish("sunset");
      return true;
    },

    /**
     * Moves the hands of the clock, either way, to any minute the sun is up. No time is spent: whatever is out stays as
     * far along as it was, whoever is beside you has as long to stay, and whoever was coming is as far off. A twig is a
     * guess about ten minutes that will now not happen, so it comes out.
     */
    setClock(to) {
      if (state.phase !== "sitting" || !Number.isFinite(to)) return false;
      const t = Math.min(afternoon.sunset - 1, Math.max(afternoon.sunrise, Math.floor(to)));
      if (state.company) state.company.until += t - state.t;
      Object.assign(state, { t, byHand: true, twig: null });
      // A cat that is there at that hour has the bench as it has it at any other.
      if (cat()) state.company = null;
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

    /** Spends an earned look at the shade to come. */
    lookAhead() {
      if (!state.ahead || state.phase !== "sitting") return false;
      state.ahead--;
      note("ahead");
      return true;
    },

    /** A clue solved is a few minutes less crossword. */
    solve() {
      if (state.out?.kind !== "crossword" || state.out.solved >= CLUES) return false;
      state.out.solved++;
      state.out.minutes = Math.max(state.out.done + 0.5, state.out.minutes - CLUE);
      note("solved");
      return true;
    },

    /** Stands a can beside the sitter, whatever else is out, unless there is one with something in it. */
    open() {
      if (state.phase !== "sitting" || state.can?.left) return false;
      state.can = { left: CAN.ml, heat: round.warm("lager") ? CHILL : 0 };
      note("opened");
      return true;
    },

    /** A pull at the can, opening one if need be. It is counted, and changes nothing else. */
    swig() {
      if (state.phase !== "sitting") return null;
      round.open();
      const { can } = state;
      if (can.left === CAN.ml) state.cans++;
      const ml = Math.min(CAN.swig, can.left);
      can.left -= ml;
      state.units += unitsIn(ml);
      note("swig");
      return can;
    },
    /** Another rollup made. */
    roll() { state.rollups++; note("rolled"); },

    /** Whoever is beside you goes to sit somewhere else, sooner than they meant to. It costs nobody anything, and the other end is free again. */
    excuse() {
      if (!state.company) return false;
      state.company = null;
      note("excused");
      return true;
    },

    /** Yes or no to whoever is standing there. */
    answer(yes) {
      const { caller } = state;
      if (!caller) return null;
      state.caller = null;
      note("answer", { who: caller.type, yes });
      if (!yes) { state.refused++; return { caller }; }
      if (caller.type === "dog") { state.sandwich = false; state.dog = true; state.fed++; return { caller }; }
      state.shared++;
      state.company = { until: state.t + caller.stays, who: caller.who };
      const told = tip();
      if (told) state.tips.push(told);
      return { caller, tip: told };
    },

    /**
     * Lets time go by on the bench, stopping early when something happens. Returns the minutes that passed. With `peeking`
     * a dozer has one eye open: the shade still counts and the sleep does not.
     */
    pass(minutes, { peeking = false } = {}) {
      let left = minutes;
      while (left > EPS && state.phase === "sitting" && !state.caller) {
        const step = Math.min(left, Math.floor(state.t * 2 + 1 + 1e-6) / 2 - state.t), now = light();
        if (Math.floor(state.gone + 1e-6) >= state.strip.length) state.strip.push(now);
        state.t += step;
        state.gone += step;
        left -= step;
        const before = state.log.length;
        watch();
        if (state.company && state.t >= state.company.until) { note("alone", { company: state.company.who }); state.company = null; }
        if (state.can?.left) state.can.heat += step * afternoon.warming(now);
        if (state.out) {
          const { out } = state, free = !out.earns;
          if (!peeking) out.done += step;
          out.chill += step * (THINGS[out.kind].cold ? afternoon.warming : afternoon.chill)(now);
          if (out.chill >= round.limit() - EPS) {
            if (!free) state.spoiled.push({ kind: out.kind, seat: state.seat, t: state.t });
            note("spoiled", { kind: out.kind, free });
            state.out = null;
          } else if (out.done >= out.minutes - EPS) {
            if (!free) { state.warm += THINGS[out.kind].minutes; state.finished.push({ kind: out.kind, seat: state.seat, t: state.t }); }
            note("finished", { kind: out.kind, free });
            state.out = null;
          } else if (out.kind !== "doze" && callers.length && state.gone >= Math.max(callers[0].t - afternoon.start, (state.called ?? -APART) + APART) - EPS && !state.company && !cat()) {
            const caller = callers.shift();
            state.called = state.gone;
            // A dog is only interested in a sandwich.
            if (caller.type === "stranger" && state.smoking) note("putoff", { who: caller.who });
            else if (caller.type !== "dog" || state.sandwich) { state.caller = caller; note("caller", { who: caller.type }); }
          }
        }
        if (state.t >= afternoon.sunset - EPS) finish("sunset");
        if (state.log.length > before) break;
      }
      // Being on the last lit bench when its sun goes is worth remembering.
      if (state.seat === afternoon.last.seat && state.t >= afternoon.last.t) state.stayed = true;
      return minutes - left;
    },
  };
  return round;
}
