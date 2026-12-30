import test from "node:test";
import assert from "node:assert/strict";
import { lineOf } from "../site/src/regularwords.js";
import { loadPlace } from "./load.mjs";
import { TUNES } from "../site/src/music/tunes.js";
import { STREET } from "../site/src/music/street.js";
import { perform, beatOf, createTape } from "../site/src/music/tape.js";
import { distance, LOUDNESS } from "../site/src/speaker.js";
import { surroundings, reply } from "../site/src/sim/acoustics.js";
import { passing, createListener, PASSING, NEIGHBOURS, WANTS } from "../site/src/sim/taste.js";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound } from "../site/src/sim/round.js";
import { planDay } from "../site/src/sim/plan.js";
import { createFlock } from "../site/src/sim/flock.js";
import { BESIDE, PASSING as SAID, STARTS } from "../site/src/speakerwords.js";

const park = loadPlace("park"), catford = loadPlace("catford"), sum = (a) => a.reduce((x, y) => x + y, 0);

test("every tune is written from end to end, in its own key, where a small speaker can be heard", () => {
  assert.ok(TUNES.length >= 5);
  for (const tune of [...TUNES, ...STREET]) {
    const long = (beatOf(tune) * tune.steps) / 4, bars = [];
    let strange = 0, all = 0;
    for (let bar = 0; bar < tune.bars; bar++) {
      let n = 0;
      const note = (at, keys, seconds, level) => { for (const key of [keys].flat()) { n++; all++; strange += !tune.scale.includes(key % 12); assert.ok(key >= 24 && key <= 100 && seconds > 0 && level > 0 && level <= 1, `${tune.id} bar ${bar} key ${key}`); assert.ok(at >= bar * long - 1e-6 && at < (bar + 1) * long + 0.01, `${tune.id} bar ${bar}`); } };
      perform({ hit: () => n++, strike: (_, at, keys, s, level = 0.5) => note(at, keys, s, level), hold: (_, at, key, s, level = 0.5) => note(at, key, s, level), pad: (at, keys, s, level = 0.1) => note(at, keys, s, level), dip() {}, feed: (at, much, seconds) => assert.ok(much < 0.95 && seconds < 6) }, tune, bar, bar * long);
      bars.push(n);
    }
    assert.ok(bars.filter((n) => !n).length <= 2, `${tune.id} stops playing`);
    assert.ok(strange / all < 0.08, `${tune.id} borrows ${strange} notes of ${all}`);
    assert.ok(tune.bars * long > 90, `${tune.id} is over too soon`);
    assert.ok(STARTS[tune.mood]);
  }
  for (const mood of ["house", "dub", "low"]) assert.ok(TUNES.some((t) => t.mood === mood), mood);
});

test("the tape is asked for no more than any other player would be", () => {
  const tape = createTape();
  for (const f of ["open", "play", "pause", "next", "beats"]) assert.equal(typeof tape[f], "function", f);
  assert.equal(tape.playing, false);
  assert.equal(tape.beats(), null);
  const first = tape.title;
  tape.next();
  assert.notEqual(tape.title, first);
  for (let i = 1; i < TUNES.length; i++) tape.next();
  assert.equal(tape.title, first, "it goes round");
});

test("the speaker gets quieter and thinner the further off it is, and louder by the button", () => {
  const far = [0.6, 2, 6, 20, 60].map((m) => distance(m));
  for (const [i, m] of [2, 6, 20, 60].entries()) assert.ok(distance(m, 11).direct > far[i + 1].direct, "a big one carries");
  for (let i = 1; i < far.length; i++) { assert.ok(far[i].direct < far[i - 1].direct && far[i].top < far[i - 1].top && far[i].bottom > far[i - 1].bottom); assert.ok(far[i].place / far[i].direct > far[i - 1].place / far[i - 1].direct, "more of it comes off the trees"); }
  for (let i = 1; i < 4; i++) assert.ok(LOUDNESS[i].out > LOUDNESS[i - 1].out);
});

test("each place answers in its own way", () => {
  const kinds = {}, rate = 24000, energy = (ears, from) => sum(ears.map((e) => sum([...e.subarray(from * rate)].map((v) => v * v))));
  for (const world of [park, catford]) world.seats.forEach((s, i) => { if (world === catford && i % 3) return; const at = surroundings(world, s.x, s.y); (kinds[at.kind] ??= []).push(energy(reply(at, 0, rate), 0.05)); });
  assert.deepEqual(Object.keys(kinds).sort(), ["lake", "open", "shopfronts", "trees", "wall"]);
  const mean = (k) => sum(kinds[k]) / kinds[k].length;
  assert.ok(mean("shopfronts") > 1.8 * mean("open"), "shopfronts ring where grass does not");
  for (const k of Object.keys(kinds)) assert.ok(kinds[k].every(Number.isFinite));
});

test("everybody has an opinion, in words, and nobody has one of a speaker they can hardly hear", () => {
  const moods = TUNES.map((t) => t.mood);
  for (const kind of Object.keys(PASSING)) for (const mood of [...moods, null]) for (let loud = 0; loud < 4; loud++) {
    const what = passing(kind, { mood, loud });
    if (loud < 2) assert.equal(what, null);
    if (what) assert.ok(SAID[kind][what], `${kind} ${what}`);
    if (what === "leaves") assert.equal(loud, 3);
  }
  for (const kind of Object.keys(WANTS)) assert.ok(SAID[kind].thanks);
  const listen = (who, mood, loud, seconds = 40) => { const l = createListener(who), out = []; for (let i = 0; i < seconds * 10; i++) { const w = l.step(0.1, { mood: typeof mood === "function" ? mood(i / 10) : mood, loud }); if (w) out.push(w); if (w === "leaves") break; } return out; };
  NEIGHBOURS.forEach((n, who) => {
    for (const mood of moods) for (const what of listen(who, mood, 3)) assert.ok((BESIDE[who] ?? lineOf(who, "beside"))[what], `${who} ${what}`);
    if (n.wants) assert.deepEqual(listen(who, (t) => (t < 12 ? "daft" : n.wants), 2).slice(0, 2), ["asks", "thanks"]);
  });
  const quiet = NEIGHBOURS.findIndex((n) => n.leaves);
  assert.deepEqual(listen(quiet, "jungle", 3), ["tuts", "leaves"]);
  assert.deepEqual(listen(quiet, "jungle", 1), []);
  assert.deepEqual(listen(quiet, "low", 3), ["nods"]);
  assert.deepEqual(listen(quiet, null, 3), ["nods"], "nobody tuts at what they cannot name");
});

test("a neighbour who moves away costs nothing", () => {
  const afternoon = createAfternoon(park, { y: 2026, m: 10, d: 1 }), plan = { ...planDay(afternoon, { name: "test", seat: 13, end: 1, bag: ["doze", "chapter"] }), naps: [], callers: [] };
  const go = (excuse) => { const r = createRound(afternoon, plan); assert.ok(r.takeOut("chapter")); r.state.company = { until: 1e9, who: 4 }; if (excuse) { assert.equal(r.excuse(), true); assert.equal(r.state.company, null); assert.equal(r.excuse(), false); } assert.equal(r.shuffle(), excuse); if (excuse) assert.ok(r.shuffle()); r.pass(20); return [r.state.out.done, r.state.t]; };
  const [done, t] = go(true), [kept, same] = go(false);
  assert.ok(done > 0);
  assert.deepEqual([done, t], [kept, same]);
});

test("birds have opinions of the music and think no worse of anybody for it", () => {
  const bench = { x: 0, y: 0, z: 0, yaw: 0, end: 1, back: true }, land = { height: () => 0, free: (x, y) => Math.hypot(x, y) > 0.6, perches: Array.from({ length: 14 }, (_, i) => ({ x: i * 2 - 14, y: 14 + ((i * 7) % 9), z: 5 + (i % 4) })) };
  const told = new Set();
  const trust = (music) => sum([1, 2, 3, 4, 5, 6].map((seed) => {
    const saved = {}, f = createFlock({ place: "park", saved, seed });
    f.settle(bench, land);
    for (let k = 0; k < 90 * 12; k++) { f.step(1 / 12, { minute: 900 + k * 0.0375, speaker: !!music, music: music && { ...music, nod: (k % 6) / 6 } }); if (k % 84 === 0 && f.food.length < 5) f.toss(k % 168 ? "peanut" : "crumb", Math.sin(k) * 0.5, 4.2, { x: 0.4, y: 0, z: 1 }); }
    for (const e of f.events) told.add(e.what ?? e.type);
    return sum(Object.values(saved.known).map((b) => b.t));
  }));
  const without = trust(null), dub = trust({ title: "a", mood: "dub", loud: 3 }), jungle = trust({ title: "b", mood: "jungle", loud: 3 });
  for (const t of [dub, jungle]) assert.ok(Math.abs(t / without - 1) < 0.25, `${without.toFixed(2)} without, ${dub.toFixed(2)} and ${jungle.toFixed(2)} with`);
  assert.ok(["nodding", "turned", "rival", "ontop"].some((w) => told.has(w)), [...told].join());
});
