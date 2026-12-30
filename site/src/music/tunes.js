// The tunes, written out as what is played in each bar. Steps are sixteenths, keys are numbered as on a keyboard with 60
// in the middle, and `b` is whoever is playing: see tape.js for what it can be asked to do.

/** A row of drums as it looks: X loud, x middling, o quiet. */
const LOUD = { X: 1, x: 0.7, o: 0.38 };
const row = (b, name, steps, level = 1, how) => { for (let i = 0; i < steps.length; i++) if (LOUD[steps[i]]) b.hit(name, i, LOUD[steps[i]] * level, how); };
const line = (b, notes, play) => { for (const [step, key, long = 2] of notes) play(step, key, long); };
const within = (bar, ...spans) => spans.some(([a, z]) => bar >= a && bar < z);

// --- Half Shade: dub, in D minor. The bass has the tune; everybody else drops in, says one thing and leaves.
const DUB = { Dm: [62, 65, 69], Gm: [62, 67, 70], Am: [60, 64, 69], Bb: [62, 65, 70], C: [60, 64, 67] };
const DUB_BASS = {
  Dm: [[[0, 38, 3], [4, 38, 1.5], [6, 41, 2], [8, 45, 3], [12, 48, 1.5], [14, 45, 2]], [[0, 38, 4], [6, 43, 2], [8, 41, 1.8], [10, 38, 4]]],
  Gm: [[[0, 43, 3], [4, 43, 1.5], [6, 46, 2], [8, 50, 3], [12, 48, 1.5], [14, 46, 2]]], Am: [[[0, 45, 3], [6, 43, 2], [8, 41, 2], [10, 40, 1.8], [12, 40, 1.6], [14, 36, 2]]],
  Bb: [[[0, 46, 3], [4, 46, 1.5], [6, 45, 2], [8, 41, 3], [12, 43, 1.6], [14, 45, 1.8]]], C: [[[0, 48, 3], [4, 48, 1.5], [6, 46, 2], [8, 43, 3], [12, 40, 1.6], [14, 36, 2]]],
};
const DUB_AIR = [
  [[0, 69, 3], [4, 72, 2], [6, 74, 7]], [[2, 72, 2], [4, 69, 2], [6, 67, 2], [8, 69, 7]], [[0, 70, 3], [4, 69, 2], [6, 67, 7]], [[2, 64, 2], [4, 67, 2], [6, 69, 8]],
  [[0, 74, 3], [4, 77, 2], [6, 76, 2], [8, 74, 7]], [[2, 72, 2], [4, 74, 2], [6, 69, 8]], [[0, 70, 2], [2, 74, 2], [4, 72, 2], [6, 70, 2], [8, 67, 7]], [[0, 69, 2], [4, 67, 2], [6, 64, 9]],
];
const DUB_TURN = [[[0, 74, 5], [6, 72, 2], [8, 70, 6]], [[0, 72, 3], [4, 74, 2], [6, 76, 8]], [[0, 74, 10]], [[4, 69, 2], [6, 72, 2], [8, 74, 7]]];
function halfShade(b, bar) {
  const turn = within(bar, [20, 28], [44, 48]), chord = turn ? ["Bb", "C", "Dm", "Dm"][bar % 4] : ["Dm", "Dm", "Gm", "Am"][bar % 4], riffs = DUB_BASS[chord], bare = within(bar, [28, 32]), adrift = within(bar, [40, 42]), steppers = within(bar, [42, 54]);
  if (!adrift) line(b, riffs[bar % riffs.length], (s, k, l) => b.hold("dub", s, k, l, 0.62, { from: s === 14 && bar % 2 ? k - 2 : undefined }));
  if (bar > 0 && !adrift) {
    row(b, "thud", steppers ? "X...X...X...X..." : "....X.......X..o", 0.95);
    row(b, "rim", "....X.......X...", 0.42, { hall: 0.5, echo: bar % 8 === 5 ? 0.8 : 0 });
    if (bar % 8 === 7) row(b, "snare", ".............xox", 0.4, { hall: 0.6, echo: 0.4 });
    row(b, "hat", bar % 2 ? "x.o.x.oox.o.x.o." : "x.o.x.o.x.oox.o.", 0.3);
    if (steppers) row(b, "open", "..x...x...x...x.", 0.13);
  }
  if (!bare || bar % 2) for (const s of [2, 6, 10, 14]) if (!bare || s === 14) b.strike("chop", s, DUB[chord], 1.1, 0.19, { hall: 0.25, echo: s === 14 && (bar % 4 === 3 || bare || adrift || bar < 4) ? 0.95 : 0.06 });
  if (within(bar, [8, 28], [32, 40], [42, 54])) for (const s of [3, 7, 11, 15]) b.strike("organ", s, DUB[chord].slice(0, 2).map((k) => k - 12), 0.8, 0.085);
  if (within(bar, [12, 20], [32, 40])) line(b, DUB_AIR[(bar - 12) % 4 + (bar >= 36 || (bar >= 16 && bar < 20) ? 4 : 0)], (s, k, l) => b.hold("melodica", s, k, l, 0.16, { shake: 14, echo: 0.42, hall: 0.3 }));
  if (turn) line(b, DUB_TURN[bar % 4], (s, k, l) => b.hold("melodica", s, k, l, 0.14, { shake: 14, echo: 0.5, hall: 0.35 }));
  if (within(bar, [48, 54]) && bar % 2 === 0) line(b, DUB_AIR[(bar - 48) % 8], (s, k, l) => b.strike("string", s, k, l, 0.3, { echo: 0.5 }));
  if (bar === 40 || bar === 28) b.hit("crash", 0, 0.16, { echo: 0.4 });
}

// --- Everybody Budge Up: house, in C, with a piano. Two, five, one, six, round and round.
const HOUSE = [{ root: 38, keys: [65, 69, 72, 76] }, { root: 43, keys: [65, 69, 71, 76] }, { root: 36, keys: [64, 67, 71, 74] }, { root: 45, keys: [64, 67, 69, 72] }];
const HOUSE_AIR = [[[0, 76, 2], [3, 79, 2], [6, 81, 3], [10, 79, 2], [12, 76, 3]], [[2, 74, 2], [5, 76, 3], [10, 74, 2], [12, 71, 3]], [[0, 72, 2], [3, 74, 2], [6, 76, 5], [12, 79, 3]], [[0, 76, 4], [6, 72, 3], [10, 69, 5]]];
const HOUSE_REPLY = [[[8, 84, 1.5], [10, 81, 1.5], [12, 79, 3]], [[8, 83, 1.5], [10, 81, 1.5], [12, 79, 3]], [[8, 79, 1.5], [10, 76, 1.5], [12, 74, 3]], [[4, 76, 2], [7, 79, 2], [10, 81, 5]]];
function budgeUp(b, bar) {
  const { root, keys } = HOUSE[bar % 4], calm = within(bar, [40, 48]), drums = !calm && bar < 78, full = within(bar, [16, 40], [48, 72]), last = bar % 8 === 7;
  if (drums) {
    row(b, "kick", last && bar > 8 ? "X...X...X...X.x." : "X...X...X...X...", 0.95);
    for (const s of [0, 4, 8, 12]) b.dip(s, 0.62, 0.26);
    if (bar >= 4) row(b, "open", "..X...X...X...X.", 0.22);
    if (bar >= 8) row(b, "clap", last ? "....X..o....X.o." : "....X.......X...", 0.42, { hall: 0.35 });
  }
  if (calm) { row(b, "clap", bar === 47 ? "x...x...x.x.xxxx" : bar === 46 ? "x...x...x...x..." : "....x.......x...", 0.3, { hall: 0.6 }); if (bar === 47) for (let s = 8; s < 16; s += 0.5) b.hit("snare", s, 0.08 + 0.02 * (s - 8), { hall: 0.3 }); }
  row(b, "shaker", "xoXoxoXoxoXoxoXo", bar < 78 ? 0.2 : 0.12);
  if (within(bar, [8, 40], [48, 80])) for (const [s, r, l] of bar % 2 ? [[3, 1, 0.5], [6, 1.34, 0.42], [7, 1.34, 0.3], [11, 1, 0.5], [14, 0.8, 0.4]] : [[3, 1.34, 0.42], [6, 1, 0.5], [10, 1.34, 0.36], [13, 1, 0.4], [14, 1, 0.5]]) b.hit("conga", s, l * 0.5, { rate: r, hall: 0.2 });
  if (bar >= 4 && !calm && bar < 76) line(b, bar % 4 === 3 ? [[2, root, 1.6], [5, root, 0.8], [6, root, 1.6], [8, root - 2, 1.6], [10, root - 5, 2], [14, root - 9, 1.8]] : [[2, root, 1.6], [5, root + 12, 0.8], [6, root, 1.6], [10, root, 1.4], [11, root + 7, 0.8], [14, root + 12, 1.4]], (s, k, l) => b.hold("round", s, k, l, 0.5, { pumped: true }));
  // The piano is behind a door at first, and the door opens.
  const open = bar < 8 ? 0 : bar < 16 ? 500 * 2 ** ((bar - 8) / 2.6) : calm ? 420 * 2 ** ((bar - 40) / 2.2) : 0, hits = bar % 2 ? [0, 3, 7, 10] : [0, 3, 6, 10, 14];
  if (bar >= 8 && bar < 78) for (const s of hits) b.strike("piano", s, keys, s === 0 ? 2.6 : 1.7, 0.2, { cut: open || undefined, pumped: true, hall: 0.22, echo: s === hits.at(-1) ? 0.14 : 0 });
  if (within(bar, [40, 80])) b.pad(0, keys.slice(0, 3).map((k) => k - 12), 16, 0.045, { cut: calm ? 500 : 900, to: calm ? 1400 : 1200, pumped: true, hall: 0.4 });
  if (within(bar, [24, 40], [56, 72])) line(b, HOUSE_AIR[bar % 4], (s, k, l) => b.strike("organ", s, [k, k - 12], l, 0.15, { hall: 0.3, echo: 0.16 }));
  if (within(bar, [32, 40], [64, 72])) line(b, HOUSE_REPLY[bar % 4], (s, k, l) => b.strike("bell", s, k, l, 0.13, { hall: 0.4, echo: 0.2 }));
  if (full && bar % 16 === 0) b.hit("crash", 0, 0.2, { hall: 0.3 });
}

// --- Thirteen Crows: jungle, in A minor. One drummer, cut up and put back in the wrong order.
const BREAK = [
  { tight: "X.....x...x.....", snare: "....X..o....X.o.", hat: "x.x.x.xox.x.x.x." }, { tight: "x..x......x..o..", snare: "....X..o.o....X.", hat: "x.xox.x.x.x.xox." },
];
const CROWS = [{ root: 45, keys: [57, 60, 64, 71] }, { root: 41, keys: [57, 60, 64, 67] }, { root: 38, keys: [53, 57, 60, 64] }, { root: 40, keys: [55, 59, 62, 67] }];
const CROW_BASS = [(r) => [[0, r, 5], [6, r, 1.5], [10, r + 7, 2], [13, r + (r === 41 ? 4 : 3), 2.6]], (r) => [[0, r, 3], [4, r + 12, 1.4], [7, r, 5], [14, r - (r === 41 ? 1 : 2), 1.8]]];
const CROW_AIR = [[[0, 76, 6], [8, 74, 3], [12, 72, 4]], [[0, 71, 10]], [[0, 72, 6], [8, 69, 3], [12, 72, 4]], [[0, 67, 10]], [[0, 69, 6], [8, 72, 3], [12, 74, 4]], [[0, 76, 10]], [[0, 74, 4], [6, 71, 4], [12, 67, 4]], [[0, 69, 4], [6, 71, 9]]];
function thirteenCrows(b, bar) {
  const { root, keys } = CROWS[(bar >> 1) % 4], calm = within(bar, [56, 64]), drums = bar >= 8 && !calm && bar < 100, last = bar % 8 === 7;
  if (drums) for (const half of [0, 8]) {
    // Any half of either bar will do, except that the first beat is always where it was.
    const from = half === 0 && bar % 4 === 0 ? 0 : [0, 8][Math.floor(b.rnd() * 2)], tape = BREAK[Math.floor(b.rnd() * 2)];
    for (const [name, level, how] of [["tight", 0.95, {}], ["snare", 0.55, { hall: 0.16 }], ["hat", 0.34, {}]]) row({ hit: (n, s, l, h) => b.hit(n, s + half, l, h) }, name, tape[name].slice(from, from + 8), level, how);
    if (last && half) for (let s = 12; s < 16; s += 0.5) b.hit("snare", s, 0.12 + 0.09 * (s - 12), { rate: 1 + (s - 12) * 0.06 });
  }
  if (bar >= 4 && bar < 104) row(b, "ride", "x...x...x...x...", calm || bar < 8 ? 0.12 : 0.17);
  if (bar >= 16 && !calm && bar < 100) line(b, CROW_BASS[bar % 2](root), (s, k, l) => b.hold("sub", s, k, l, 0.62, { from: s ? undefined : k + 2 }));
  if (bar % 2 === 0) b.pad(0, keys, 32, 0.075, { cut: bar < 8 ? 380 : 620, to: bar < 8 || calm ? 1500 : 1000, hall: 0.6 });
  if (within(bar, [0, 16], [40, 72])) for (const [i, s] of [0, 3, 6, 10, 13].entries()) b.strike("tine", s, keys[(i + bar) % 4] + 12, 3, 0.15, { echo: 0.35, hall: 0.3 });
  if (within(bar, [24, 40], [72, 96])) line(b, CROW_AIR[bar % 8], (s, k, l) => b.hold("flute", s, k, l, 0.15, { shake: 12, echo: 0.3, hall: 0.5 }));
  if (within(bar, [32, 40], [80, 96])) for (const s of [2, 5, 10]) b.strike("piano", s, keys.map((k) => k + 12).slice(0, 3), 1, 0.09, { echo: 0.3, hall: 0.3 });
  if (bar === 8 || bar === 16 || bar === 64) b.hit("crash", 0, 0.24, { hall: 0.4 });
}

// --- Twenty Minutes Left: for a low sun, in D. Nobody is in a hurry, and it is nearly over.
const LOW = [{ root: 43, keys: [59, 62, 66, 69] }, { root: 45, keys: [61, 64, 66, 71] }, { root: 42, keys: [57, 61, 64, 71] }, { root: 47, keys: [57, 62, 66, 73] }, { root: 43, keys: [59, 62, 66, 69] }, { root: 45, keys: [57, 61, 64, 71] }, { root: 38, keys: [57, 61, 64, 66] }, { root: 38, keys: [57, 62, 64, 69] }];
const LOW_AIR = [[[0, 74, 3], [4, 78, 2], [6, 81, 7]], [[2, 78, 2], [4, 76, 3], [8, 73, 7]], [[0, 76, 3], [4, 73, 2], [6, 69, 8]], [[2, 69, 2], [4, 71, 2], [6, 73, 9]], [[0, 78, 3], [4, 74, 2], [6, 71, 5], [12, 74, 3]], [[0, 76, 5], [6, 78, 2], [8, 76, 7]], [[0, 74, 2], [3, 69, 2], [6, 66, 8]], [[4, 69, 3], [8, 74, 8]]];
const LOW_UNDER = [[[8, 66, 6]], [[8, 64, 6]], [[8, 61, 6]], [[8, 66, 7]], [[8, 66, 6]], [[8, 73, 6]], [[8, 61, 7]], [[8, 66, 8]]];
function twentyMinutes(b, bar) {
  const { root, keys } = LOW[bar % 8], beat = within(bar, [8, 32], [36, 52]), end = bar >= 52;
  b.strike("tine", 0, keys, end ? 15 : 7, 0.23, { hall: 0.35 });
  if (!end) b.strike("tine", bar % 2 ? 9 : 10, keys.slice(1), 5, 0.15, { hall: 0.35, echo: 0.1 });
  if (bar >= 4) line(b, end ? [[0, root, 12]] : bar % 2 ? [[0, root, 5], [6, root + 7 > 52 ? root - 5 : root + 7, 3], [10, root, 3], [14, LOW[(bar + 1) % 8].root + (bar % 4 === 1 ? -1 : 2), 1.8]] : [[0, root, 6], [7, root, 2], [10, root + 7 > 52 ? root - 5 : root + 7, 4]], (s, k, l) => b.hold("upright", s, k, l, 0.5));
  if (beat) {
    row(b, "thud", bar % 2 ? "X......o.x......" : "X.........x.....", 0.7);
    row(b, "brush", "....x.......x...", 0.5, { hall: 0.3 });
    row(b, "rim", bar % 4 === 3 ? "............x..o" : "............x...", 0.16, { hall: 0.4 });
    row(b, "shaker", "o.x.o.x.o.x.o.x.", 0.17);
    if (bar >= 16) for (const [s, r, l] of bar % 2 ? [[6, 1.2, 0.3], [7, 1.2, 0.2], [14, 0.9, 0.3]] : [[3, 1.2, 0.2], [10, 0.9, 0.3], [11, 0.9, 0.2]]) b.hit("conga", s, l * 0.6, { rate: r, hall: 0.3 });
  }
  // A guitar walks through whatever chord is there.
  if (bar < 52) for (const [i, s] of [2, 5, 8, 11, 14].entries()) b.strike("string", s, keys[[0, 2, 1, 3, 2][i]] + (within(bar, [24, 32]) && i === 3 ? 12 : 0), 4, bar < 4 ? 0.2 : 0.15, { hall: 0.25 });
  if (within(bar, [8, 16], [40, 48])) line(b, LOW_AIR[bar % 8], (s, k, l) => b.strike("string", s, k, l + 1, 0.42, { hall: 0.35, echo: 0.2 }));
  if (within(bar, [16, 24], [44, 52])) line(b, LOW_AIR[bar % 8], (s, k, l) => b.hold("flute", s, k, l, 0.17, { shake: 16, hall: 0.45, echo: 0.16 }));
  if (within(bar, [20, 24], [40, 52])) line(b, LOW_UNDER[bar % 8], (s, k, l) => b.hold("flute", s, k, l, 0.09, { shake: 10, hall: 0.5 }));
  if (within(bar, [24, 52])) b.pad(0, keys.filter((k) => k < 70), 16, 0.032, { cut: 500, to: 1100, hall: 0.5 });
  if (bar % 8 === 7 || end) b.strike("bell", 12, keys[3] + 12, 6, 0.07, { hall: 0.6, echo: 0.3 });
}

// --- Waltz for Two and a Sofa: in C, until it is in D for no reason. The ducks have the third verse.
const SOFA = { C: [48, 43, [60, 64, 67]], F: [41, 48, [60, 65, 69]], G: [43, 38, [59, 65, 67]], A: [45, 40, [60, 64, 69]], E: [40, 47, [59, 62, 68]], D: [38, 45, [60, 66, 69]] };
const VERSE = "CCGGGGCCCCFFCGCC", MIDDLE = "AAEEAADG";
const SOFA_AIR = [[[0, 76, 7], [8, 79, 4]], [[0, 84, 9]], [[0, 83, 4], [4, 81, 4], [8, 79, 4]], [[0, 77, 10]], [[0, 74, 7], [8, 77, 4]], [[0, 83, 9]], [[0, 81, 4], [4, 79, 4], [8, 77, 4]], [[0, 76, 10]], [[0, 76, 7], [8, 79, 4]], [[0, 84, 7], [8, 84, 3]], [[0, 86, 4], [4, 84, 4], [8, 81, 4]], [[0, 81, 10]], [[0, 79, 4], [4, 76, 4], [8, 79, 4]], [[0, 77, 4], [4, 74, 4], [8, 71, 4]], [[0, 72, 4], [4, 76, 4], [8, 79, 4]], [[0, 84, 4]]];
const SOFA_MIDDLE = [[[0, 81, 4], [4, 81, 4], [8, 84, 4]], [[0, 88, 10]], [[0, 86, 4], [4, 83, 4], [8, 80, 4]], [[0, 76, 10]], [[0, 81, 4], [4, 84, 4], [8, 81, 4]], [[0, 76, 7], [8, 72, 4]], [[0, 74, 4], [4, 78, 4], [8, 81, 4]], [[0, 79, 7], [8, 77, 4]]];
function sofaWaltz(b, bar) {
  // Four bars to clear the throat, then verse, verse, middle, ducks, middle, and a last verse up a tone.
  const at = bar - 4, part = at < 0 ? null : at < 16 ? ["whistle", at] : at < 32 ? ["both", at - 16] : at < 40 ? ["middle", at - 32] : at < 56 ? ["ducks", at - 40] : at < 64 ? ["middle", at - 56] : at < 80 ? ["whistle", at - 64] : at < 96 ? ["all", at - 80] : ["end", at - 96], [who, k] = part ?? ["wait", 0], up = at >= 80 ? 2 : 0;
  const [oom, pah, chord] = SOFA[who === "wait" ? "C" : who === "end" ? "C" : who === "middle" ? MIDDLE[k] : VERSE[k]], over = who === "end" && k > 0;
  if (over) { if (k === 1) b.hold("quack", 4, 67, 2.4, 0.22, { hall: 0.3 }); return; }
  b.hold("tuba", 0, (bar % 2 ? pah : oom) + up, 3.2, 0.5);
  for (const s of [4, 8]) b.strike("squeeze", s, chord.map((n) => n + up), 1.6, 0.16, { hall: 0.12 });
  row(b, "thud", "X...........", 0.5);
  row(b, "brush", "....x...x...", 0.4);
  if (bar % 4 === 3) row(b, "block", "....x.x.x...", 0.3, { hall: 0.2 });
  if (who === "wait") return bar === 3 ? b.hold("whistle", 8, 79, 3, 0.1, { from: 72 }) : undefined;
  const air = who === "middle" ? SOFA_MIDDLE[k] : who === "end" ? [[0, 84, 6]] : SOFA_AIR[k];
  if (who !== "ducks") line(b, air, (s, n, l) => b.hold("whistle", s, n + up, l * 0.94, 0.15, { shake: 22, hall: 0.3 }));
  if (who === "both" || who === "all") line(b, air, (s, n, l) => b.strike("bell", s, n + up, l, 0.13, { hall: 0.3 }));
  if (who === "ducks") line(b, air, (s, n, l) => b.hold("quack", s, n - 12, Math.min(l * 0.8, 2.6), 0.24, { hall: 0.25 }));
  if (who === "all") line(b, air, (s, n, l) => b.strike("squeeze", s, n - 12 + up, l * 0.9, 0.12, { hall: 0.2 }));
  if (who !== "ducks" && (bar - 4) % 16 === 15) b.hold("quack", 4, 67 + up, 2.2, 0.24, { hall: 0.3 }); // on the one beat with nothing in it
}

/**
 * `mood` is what the park goes by when it makes up its mind, `scale` the notes that belong, from C as 0, and `trim` brings them all to
 * the same loudness.
 */
export const TUNES = [
  { id: "shade", title: "Half Shade", mood: "dub", bpm: 74, swing: 0.565, bars: 56, steps: 16, scale: [2, 4, 5, 7, 9, 10, 0], echo: 0.75, wet: 0.5, trim: 0.56, play: halfShade },
  { id: "budge", title: "Everybody Budge Up", mood: "house", bpm: 121, swing: 0.53, bars: 80, steps: 16, scale: [0, 2, 4, 5, 7, 9, 11], echo: 0.75, wet: 0.35, trim: 0.48, play: budgeUp },
  { id: "low", title: "Twenty Minutes Left", mood: "low", bpm: 82, swing: 0.55, bars: 56, steps: 16, scale: [2, 4, 6, 7, 9, 11, 1], echo: 0.75, wet: 0.45, trim: 0.59, play: twentyMinutes },
  { id: "crows", title: "Thirteen Crows", mood: "jungle", bpm: 164, swing: 0.5, bars: 104, steps: 16, scale: [9, 11, 0, 2, 4, 5, 7], echo: 1.5, wet: 0.45, trim: 0.5, play: thirteenCrows },
  { id: "sofa", title: "Waltz for Two and a Sofa", mood: "daft", bpm: 168, swing: 0.5, bars: 104, steps: 12, scale: [0, 2, 4, 5, 7, 9, 11], echo: 1, wet: 0.3, trim: 0.95, play: sofaWaltz },
];
