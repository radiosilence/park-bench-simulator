// What the big speaker outside the cafe plays: two dubs of its own, written out as in tunes.js. The echo is an instrument
// here and somebody has a hand on it, so `turns` are the bars in which it is worked, for whoever is seen doing it.
import { row, line, within } from "./rows.js";

// --- N171: in E minor. A horn has the tune, and the night bus is due.
const LATE = { Em: [64, 67, 71], Am: [64, 69, 72], C: [64, 67, 72], D: [62, 66, 69] };
const LATE_BASS = {
  Em: [[[0, 28, 3], [4, 28, 1.5], [6, 31, 1.6], [8, 35, 2.5], [11, 33, 1.5], [13, 31, 2.5]], [[2, 28, 1.6], [4, 31, 1.6], [6, 33, 3], [10, 31, 1.6], [12, 28, 3.4]]],
  Am: [[[0, 33, 3], [4, 33, 1.5], [6, 36, 1.6], [8, 40, 2.5], [11, 38, 1.5], [13, 36, 2.5]]],
  C: [[[0, 36, 3], [4, 36, 1.5], [6, 35, 1.6], [8, 31, 3], [12, 33, 1.6], [14, 35, 1.8]]],
  D: [[[0, 38, 3], [4, 38, 1.4], [6, 35, 2.4], [10, 33, 1.5], [12, 31, 1.6], [14, 30, 1.8]]],
};
const LATE_AIR = [
  [[2, 59, 2], [4, 62, 2], [6, 64, 6]], [[4, 64, 2], [6, 62, 2], [8, 59, 6]], [[2, 60, 2], [4, 64, 2], [6, 69, 4], [10, 67, 2], [12, 64, 3]], [[4, 62, 2], [6, 59, 2], [8, 64, 7]],
  [[2, 67, 2], [4, 69, 2], [6, 71, 6]], [[2, 69, 2], [4, 67, 2], [6, 66, 2], [8, 62, 6]], [[0, 64, 3], [4, 67, 2], [6, 64, 2], [8, 62, 2], [10, 59, 5]], [[6, 62, 2], [8, 64, 7]],
];
function nightBus(b, bar) {
  const turn = within(bar, [16, 20], [44, 48]), chord = (turn ? ["C", "D", "Em", "Em"] : ["Em", "Em", "Am", "Em"])[bar % 4], keys = LATE[chord], riffs = LATE_BASS[chord];
  const intro = bar < 4, bare = within(bar, [20, 28], [52, 56]), adrift = within(bar, [28, 32], [62, 64]), march = within(bar, [48, 60]), end = bar >= 60;
  if (!adrift && bar > 1) line(b, riffs[bar % riffs.length], (s, k, l) => b.hold("dub", s, k, l, 0.72, { from: s === 0 && bar % 8 === 4 ? k + 5 : undefined }));
  if (bar === 0) row(b, "snare", "........x.x.xXxX", 0.42, { hall: 0.5, echo: 0.3 });
  else if (!adrift) {
    row(b, "thud", march ? "X...X...X...X..." : "....X.......X...", 0.98);
    row(b, "rim", "....X.......X...", 0.44, { hall: 0.45, echo: bar % 4 === 1 ? 0.75 : 0 });
    if (bar % 8 === 7) row(b, "snare", bar % 16 === 7 ? "..........x.xox." : "............xxXX", 0.36, { hall: 0.6, echo: 0.45 });
  }
  if (bar) { row(b, "hat", bar % 2 ? "x.x.o.xox.x.o.xo" : "x.x.o.x.x.xoo.x.", adrift ? 0.2 : 0.3, adrift ? { echo: 0.25 } : {}); row(b, "shaker", "x.o.x.o.x.o.x.o.", 0.14); }
  if (bar % 4 === 3 && !intro) row(b, "open", "..............x.", 0.14, { echo: 0.4 });
  if (bar >= 8) for (const [s, r, l] of bar % 2 ? [[3, 1.15, 0.24], [6, 0.86, 0.3], [7, 0.86, 0.18]] : [[10, 1.15, 0.22], [13, 0.86, 0.26], [15, 1.15, 0.16]]) b.hit("conga", s, l * 0.62, { rate: r, hall: 0.35 });
  // The off-beat, which is dropped into the echo and left there when there is room for it.
  if (bare || end) { if (bar % 2 === 0) b.strike("chop", 2, keys, 1.2, 0.2, { echo: 0.95, hall: 0.4 }); } else for (const s of [2, 6, 10, 14]) b.strike("chop", s, keys, 1.1, intro || adrift ? 0.13 : 0.17, { hall: 0.25, echo: adrift ? 0.6 : s === 14 && bar % 4 === 3 ? 0.9 : 0 });
  if (!intro && !bare && !adrift) for (const s of [2, 3, 6, 7, 10, 11, 14, 15]) b.strike("organ", s, keys.map((k) => k - 12), 0.8, s % 2 ? 0.045 : 0.07, { cut: 1500 });
  if (within(bar, [8, 20], [32, 48])) line(b, LATE_AIR[bar % 8], (s, k, l) => b.hold("tuba", s, k, l * 0.95, 0.3, { shake: 9, hall: 0.4, echo: s >= 6 && bar % 4 === 3 ? 0.7 : 0.14, from: s === 2 ? k - 1 : undefined }));
  if (within(bar, [40, 48])) line(b, LATE_AIR[bar % 8], (s, k, l) => b.hold("tuba", s, { 59: 55, 60: 57, 62: 59, 64: 60, 66: 62, 67: 64, 69: 66, 71: 67 }[k], l * 0.95, 0.15, { shake: 7, hall: 0.45 }));
  // All that is left of the tune in the dub of it is its first three notes.
  if ((bare || end) && bar % 4 === 1) line(b, LATE_AIR[bar % 8 === 1 ? 0 : 4], (s, k, l) => b.hold("tuba", s, k, l * 0.7, 0.26, { hall: 0.5, echo: 0.9 }));
  if (within(bar, [32, 40], [48, 52]) && bar % 2) line(b, [[8, 76, 2], [10, 79, 2], [12, 78, 1.6], [14, 76, 3]], (s, k, l) => b.hold("flute", s, k, Math.min(l, 16 - s), 0.1, { shake: 14, hall: 0.55, echo: 0.3 }));
  if ([3, 27, 31, 55].includes(bar)) b.hold("whistle", 8, 64, 6, 0.09, { from: 88, echo: 0.8, hall: 0.4 });
  if ([28, 62].includes(bar)) b.hit("crash", 0, 0.3, { echo: 0.6, hall: 0.6 });
  if (bar === 21 || bar === 25 || bar === 53) b.feed(4, 0.86, 12);
  if (bar === 30 || bar === 62) b.feed(0, 0.93, 20, 0.35);
}

// --- Bring Your Own Chair: in F, for people who are not in any hurry.
const CHAIR = { F: [60, 65, 69], Dm: [62, 65, 69], Bb: [62, 65, 70], C: [60, 64, 67], Am: [60, 64, 69], Gm: [62, 67, 70] };
const CHAIR_BASS = {
  F: [[0, 29, 2], [3, 33, 1.5], [6, 36, 2], [8, 38, 1.6], [10, 36, 2], [13, 33, 1.5]], Dm: [[0, 38, 3], [4, 38, 1.4], [6, 36, 1.6], [8, 33, 2.5], [12, 29, 1.6], [14, 33, 1.6]],
  Bb: [[0, 34, 2], [3, 38, 1.5], [6, 41, 2], [8, 38, 1.6], [10, 34, 3], [14, 33, 1.6]], C: [[0, 36, 3], [4, 36, 1.4], [6, 40, 1.8], [8, 43, 2], [11, 40, 1.5], [13, 36, 1.5], [15, 34, 0.9]],
  Am: [[0, 33, 3], [6, 36, 2], [8, 40, 3], [12, 36, 1.6], [14, 33, 1.6]], Gm: [[0, 31, 3], [6, 34, 2], [8, 38, 3], [12, 34, 1.6], [14, 31, 1.6]],
};
const CHAIR_AIR = [
  [[0, 69, 3], [4, 72, 2], [6, 77, 5], [12, 76, 2], [14, 74, 2]], [[0, 74, 6], [8, 69, 6]], [[0, 70, 3], [4, 74, 2], [6, 77, 4], [10, 74, 2], [12, 72, 3]], [[0, 72, 8], [10, 67, 2], [12, 69, 2], [14, 70, 2]],
  [[0, 72, 4], [6, 69, 2], [8, 65, 6]], [[2, 65, 2], [4, 69, 2], [6, 74, 6], [12, 72, 3]], [[0, 70, 3], [4, 69, 2], [6, 67, 2], [8, 65, 3], [12, 67, 3]], [[0, 67, 4], [6, 64, 2], [8, 65, 2], [10, 67, 5]],
];
const CHAIR_BRIDGE = [[[0, 74, 3], [4, 77, 2], [6, 79, 6]], [[0, 76, 6], [8, 72, 6]], [[0, 74, 3], [4, 72, 2], [6, 70, 6]], [[0, 72, 4], [6, 70, 2], [8, 69, 2], [10, 67, 4]]];
function ownChair(b, bar) {
  const bridge = within(bar, [20, 28], [48, 52]), chord = (bridge ? ["Bb", "Am", "Gm", "C"] : ["F", "Dm", "Bb", "C"])[bar % 4], keys = CHAIR[chord], bare = within(bar, [28, 36], [56, 60]), adrift = within(bar, [36, 38], [60, 62]), air = bridge ? CHAIR_BRIDGE[bar % 4] : CHAIR_AIR[bar % 8], last = bar === 61;
  if (bar && !adrift) line(b, CHAIR_BASS[chord], (s, k, l) => b.hold("dub", s, k, l, 0.7));
  if (bar && !adrift && !bare) line(b, CHAIR_BASS[chord], (s, k) => b.strike("string", s, k + 12, 0.9, 0.17, { cut: 900 }));
  if (!bar) row(b, "conga", "........x.xx.xxx", 0.4, { hall: 0.4 });
  else if (!adrift) {
    row(b, "thud", "....X.......X..o", 0.95);
    row(b, "rim", "....X.......X...", 0.4, { hall: 0.4, echo: bare && bar % 2 ? 0.8 : 0 });
    row(b, "brush", "....x.......x...", 0.42, { hall: 0.25 });
    if (bar % 8 === 7) row(b, "snare", "...........xx.xX", 0.32, { hall: 0.5, echo: 0.35 });
  }
  if (bar) { row(b, "hat", "x.o.x.oox.o.x.oo", 0.27, adrift ? { echo: 0.3 } : {}); if (!bare) row(b, "block", bar % 2 ? "...x......x....." : "......x.........", 0.1, { hall: 0.5 }); }
  if (bare) { if (bar % 2) b.strike("piano", 6, keys, 1.4, 0.19, { echo: 0.95, hall: 0.35 }); } else for (const s of [2, 6, 10, 14]) { b.strike("piano", s, keys, 1, 0.13, { hall: 0.2, echo: adrift ? 0.65 : 0 }); b.strike("chop", s, keys.map((k) => k + 12), 0.8, 0.07, { hall: 0.3, echo: adrift ? 0.5 : 0 }); }
  if (within(bar, [12, 28], [38, 56])) for (const s of [2, 3, 6, 7, 10, 11, 14, 15]) b.strike("organ", s, keys.map((k) => k - 12), 0.7, s % 2 ? 0.04 : 0.065, { cut: 1300 });
  if (within(bar, [4, 28], [38, 56])) line(b, air, (s, k, l) => b.strike("tine", s, k, l, 0.27, { hall: 0.35, echo: bar % 4 === 3 && s >= 8 ? 0.6 : 0.1 }));
  if (within(bar, [20, 28], [44, 56])) line(b, air, (s, k, l) => b.hold("flute", s, k, l * 0.95, 0.11, { shake: 15, hall: 0.5, echo: 0.12 }));
  if (bare && bar % 4 === 0) line(b, CHAIR_AIR[0].slice(0, 3), (s, k, l) => b.strike("tine", s, k, l, 0.27, { hall: 0.5, echo: 0.95 }));
  if ([35, 59].includes(bar)) b.hold("whistle", 8, 65, 7, 0.08, { from: 81, echo: 0.8, hall: 0.4 });
  if ([36, 60].includes(bar)) b.hit("crash", 0, 0.26, { echo: 0.5, hall: 0.6 });
  if (bar === 29 || bar === 33 || bar === 57) b.feed(6, 0.86, 10);
  if (bar === 36 || last) b.feed(0, 0.92, 18, last ? 0.35 : 0);
}

export const STREET = [
  { id: "n171", title: "N171", mood: "dub", bpm: 70, swing: 0.56, bars: 64, steps: 16, scale: [4, 6, 7, 9, 11, 0, 2], echo: 0.75, wet: 0.5, trim: 0.5, turns: [3, 20, 21, 25, 27, 28, 30, 31, 52, 53, 55, 62], play: nightBus },
  { id: "chair", title: "Bring Your Own Chair", mood: "dub", bpm: 74, swing: 0.57, bars: 62, steps: 16, scale: [5, 7, 9, 10, 0, 2, 4], echo: 0.75, wet: 0.45, trim: 0.52, turns: [28, 29, 31, 33, 35, 36, 37, 56, 57, 59, 60, 61], play: ownChair },
];
