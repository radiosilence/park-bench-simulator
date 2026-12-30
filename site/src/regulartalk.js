import { answeredRegular, greets, regularOf, sawRegular } from "./sim/regulars.js";
import { asks, comesBy, lineOf, seenDoing } from "./regularwords.js";

const CHAT = [9, 30, 55]; // seconds on the bench before each of the things they say there

/** When there is something to say about the regulars, and what they remember. `read` gives what was kept, as it is now, and `keep` keeps it. `christmas` is whether it is Christmas Day. */
export function createTalk(read, keep, christmas = false) {
  let waiting = [], beside = null;
  const seen = {}; // how often each had been seen before today's last visit
  const change = (how) => { const saved = read(); how(saved); keep(saved); };
  return {
    /** What somebody says who would like to sit down, or nothing if they are not a regular. */
    asks: (who) => regularOf(who) && asks(who, greets(read(), regularOf(who))),
    /** What they say to a yes or a no, which they remember. */
    answered(who, yes) { const id = regularOf(who); if (!id) return null; change((saved) => answeredRegular(saved, id, yes)); return lineOf(who, yes ? "sits" : "no"); },
    /**
     * Moves on by `dt` and gives a line, if there is one and `room()` for it. `events` are what they have begun, `who` is
     * the neighbour's number or null, `can` whether one is open, `crow` whether one is about, `rain` whether it is wet, and `sun` whether it is out.
     */
    step(dt, events, { who = null, can = false, crow = false, rain = false, sun = true } = {}, room = () => true) {
      for (const e of events) waiting.push({ ...e, left: e.first ? 12 : 5 });
      waiting = waiting.filter((e) => (e.left -= dt) > 0);
      const id = regularOf(who);
      if (beside?.id !== id) beside = id && { id, time: 0, chat: 0, can, told: new Set() };
      if (beside) beside.time += dt;
      if (!room()) return null;
      while (waiting.length) {
        const { id: one, what, first } = waiting.shift();
        if (first) { seen[one] = read()[one]?.s ?? 0; change((saved) => sawRegular(saved, one)); return comesBy(one, seen[one], christmas); }
        const words = seenDoing(one, what, seen[one] ?? 0, sun);
        if (words) return words;
      }
      if (!beside || beside.time < 4) return null;
      const all = lineOf(who, "beside"), once = (what, now) => now && !beside.told.has(what) && beside.told.add(what);
      if (once("can", can && !beside.can)) return all.can;
      beside.can = can;
      if (once("rain", rain)) return all.rain;
      if (once("crow", crow)) return all.crow;
      if (beside.time > CHAT[beside.chat]) return all.chat[beside.chat++];
      return null;
    },
  };
}
