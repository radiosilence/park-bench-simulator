import { answeredRegular, greets, regularOf, sawRegular } from "./sim/regulars.js";
import { asks, comesBy, lineOf, seenDoing } from "./regularwords.js";

const CHAT = [9, 30, 55]; // seconds on the bench before each of the things they say there

/** When there is something to say about the regulars, and what they remember. `saved` is kept from one day to the next, by `keep`. */
export function createTalk(saved, keep = () => {}) {
  let waiting = [], beside = null;
  const seen = {}; // how often each had been seen before today's last visit
  return {
    /** What somebody says who would like to sit down, or nothing if they are not a regular. */
    asks: (who) => regularOf(who) && asks(who, greets(saved, regularOf(who))),
    /** What they say to a yes or a no, which they remember. */
    answered(who, yes) { const id = regularOf(who); if (!id) return null; answeredRegular(saved, id, yes); keep(saved); return lineOf(who, yes ? "sits" : "no"); },
    /**
     * Moves on by `dt` and gives a line, if there is one and `room()` for it. `events` are what they have begun, `who` is
     * the neighbour's number or null, `can` whether one is open, and `crow` whether one is about.
     */
    step(dt, events, { who = null, can = false, crow = false } = {}, room = () => true) {
      for (const e of events) waiting.push({ ...e, left: e.first ? 12 : 5 });
      waiting = waiting.filter((e) => (e.left -= dt) > 0);
      const id = regularOf(who);
      if (beside?.id !== id) beside = id && { id, time: 0, chat: 0, can, told: new Set() };
      if (beside) beside.time += dt;
      if (!room()) return null;
      while (waiting.length) {
        const { id: one, what, first } = waiting.shift();
        if (first) { seen[one] = saved[one]?.s ?? 0; sawRegular(saved, one); keep(saved); return comesBy(one, seen[one]); }
        const words = seenDoing(one, what, seen[one] ?? 0);
        if (words) return words;
      }
      if (!beside || beside.time < 4) return null;
      const all = lineOf(who, "beside"), once = (what, now) => now && !beside.told.has(what) && beside.told.add(what);
      if (once("can", can && !beside.can)) return all.can;
      beside.can = can;
      if (once("crow", crow)) return all.crow;
      if (beside.time > CHAT[beside.chat]) return all.chat[beside.chat++];
      return null;
    },
  };
}
