import { SUN, DAPPLE } from "./shade.js";

/**
 * What the bag holds: one of each, and the minutes it takes. Together they need more sun than an afternoon has, so
 * something always goes home uneaten; tools/players.mjs shows what the balance does to good and bad judges of shade.
 */
export const THINGS = {
  orange: { minutes: 12 },
  tea: { minutes: 20 },
  crossword: { minutes: 35 },
  chapter: { minutes: 50 },
  doze: { minutes: 75 },
};
export const KINDS = Object.keys(THINGS);
export const CHILL = 3; // minutes of full shade that spoil a thing; dappled shade counts half

/** Minutes of harm done by one minute in this light. */
export const chillOf = (light) => (light === SUN ? 0 : light === DAPPLE ? 0.5 : 1);

/**
 * One afternoon played on the benches. It knows nothing of drawing or of real time: a caller moves the clock with `pass`
 * and makes the player's decisions with the other calls, each of which returns whether it was allowed.
 */
export function createRound(afternoon, { seat, end = 1 }) {
  const state = {
    t: afternoon.start, seat, end, phase: "sitting", out: null, over: null,
    bag: Object.fromEntries(KINDS.map((k) => [k, 1])), used: new Set(), warm: 0, finished: [], spoiled: [], log: [], strip: [], stayed: false,
  };
  const note = (type, more = {}) => state.log.push({ type, t: state.t, seat: state.seat, end: state.end, ...more });
  const light = (t = state.t) => afternoon.at(state.seat, state.end, t);
  note("sit");

  function finish(why) {
    if (state.out) spoil("left");
    state.over = why;
    state.phase = "over";
    note("over", { why });
  }
  function spoil(why) {
    state.spoiled.push({ kind: state.out.kind, seat: state.seat, t: state.t, why });
    note("spoiled", { kind: state.out.kind, why });
    state.out = null;
  }

  const round = {
    state, afternoon, light,

    /** Takes something out of the bag. A bench is good for one thing. */
    takeOut(kind) {
      if (state.phase !== "sitting" || state.out || !state.bag[kind] || state.used.has(state.seat)) return false;
      state.bag[kind]--;
      state.used.add(state.seat);
      state.out = { kind, minutes: THINGS[kind].minutes, done: 0, chill: 0 };
      note("out", { kind });
      return true;
    },

    /** Slides to the other end of the bench, which nobody can do asleep. */
    shuffle() {
      if (state.phase !== "sitting" || state.out?.kind === "doze") return false;
      state.end = 1 - state.end;
      note("shuffle");
      return true;
    },

    /** Walks to another seat, leaving unfinished whatever is out. */
    walkTo(next) {
      if (state.phase !== "sitting" || next === state.seat) return false;
      if (state.out) spoil("left");
      const minutes = afternoon.walk(state.seat, next);
      note("leave", { to: next });
      for (let i = 0; i < minutes; i++) state.strip.push("walk");
      state.t += minutes;
      state.seat = next;
      note("sit");
      if (state.t >= afternoon.sunset) finish("sunset");
      return true;
    },

    goHome() { if (state.phase !== "over") finish("home"); },

    /** Lets time go by on the bench, stopping early when something happens. Returns the minutes that passed. */
    pass(minutes) {
      let left = minutes;
      while (left > 1e-9 && state.phase === "sitting") {
        const step = Math.min(left, Math.floor(state.t + 1 + 1e-9) - state.t), now = light();
        if (Math.floor(state.t + 1e-9) - afternoon.start >= state.strip.length) state.strip.push(now);
        state.t += step;
        left -= step;
        if (state.out) {
          const { out } = state;
          out.done += step;
          out.chill += step * chillOf(now);
          if (out.chill >= CHILL - 1e-9) { spoil("shade"); break; }
          if (out.done >= out.minutes - 1e-9) {
            state.warm += out.minutes;
            state.finished.push({ kind: out.kind, seat: state.seat, t: state.t });
            state.out = null;
            note("finished", { kind: out.kind });
            break;
          }
        }
        if (state.t >= afternoon.sunset - 1e-9) finish("sunset");
      }
      // Being on the last lit bench when its sun goes is worth remembering.
      if (state.seat === afternoon.last.seat && state.t >= afternoon.last.t) state.stayed = true;
      return minutes - left;
    },
  };
  return round;
}
