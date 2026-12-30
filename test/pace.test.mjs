import { test } from "node:test";
import assert from "node:assert/strict";
import { createPace, createBeat, QUICK, EASY, TWOS } from "../site/src/pace.js";

const run = (pace, seconds, dt) => { const out = []; for (let t = 0; t < seconds; t += dt) out.push(pace(dt)); return out; };

test("late frames are met with fewer pixels, a little at a time, and never too few", () => {
  const pace = createPace(), shares = [1, ...run(pace, 60, 1 / 30)];
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i] <= shares[i - 1] && shares[i - 1] - shares[i] < 0.031);
  assert.ok(shares[1 + 30 * 3] < 0.75, "a good deal within three seconds");
  assert.equal(shares.at(-1), 0.55);
});

test("a hiccup changes nothing, and the picture comes back once frames are on time", () => {
  const pace = createPace();
  for (let i = 0; i < 600; i++) assert.equal(pace(i % 60 < 3 ? 0.1 : 1 / 60), 1);
  run(pace, 5, 1 / 30);
  const low = pace(1 / 60);
  assert.ok(low < 0.95);
  const back = run(pace, 120, 1 / 60);
  assert.ok(back.every((x, i) => !i || (x >= back[i - 1] && x - back[i - 1] < 0.011)));
  assert.equal(back.at(-1), 1);
});

test("a share that was too much is left alone for a minute", () => {
  const pace = createPace(), late = (share) => (share > 0.8 ? 1 / 30 : 1 / 60);
  let share = 1, t = 0, changes = 0;
  const seen = [];
  while (t < 240) { const dt = late(share), next = pace(dt); if (next !== share) changes++; share = next; t += dt; seen.push([t, share, dt]); }
  const after = seen.filter(([at]) => at > 60);
  assert.ok(after.filter(([, , dt]) => dt > 0.02).length < after.length * 0.03, "seldom late again");
});

test("sitting still there is time for a finer picture, which is given up as soon as something hurries", () => {
  const pace = createPace(), slow = (share, due) => Math.max(due, share > 0.8 ? 1 / 30 : 1 / 60);
  let share = 1;
  for (let t = 0; t < 40; t += slow(share, 1 / QUICK)) share = pace(slow(share, 1 / QUICK), 1 / QUICK);
  assert.ok(share <= 0.8);
  const quick = share;
  for (let t = 0; t < 60; t += 1 / EASY) { const next = pace(slow(share, 1 / EASY), 1 / EASY); assert.ok(next >= share && next - share < 0.011); share = next; }
  assert.equal(share, 1);
  assert.equal(pace(1 / 60, 1 / QUICK), quick);
});

/** How many pictures a second there are on a screen that shows `hz`, once whatever hurried is over. */
function pictures(hz, stir) {
  const beat = createBeat();
  let n = 0, gone = 0;
  for (let i = 0; i < hz * 11; i++) { const dt = beat.next(1 / hz, stir); if (i < hz) continue; if (dt) n++; gone += dt; }
  assert.ok(Math.abs(gone - 10) < 0.1, "no time is lost");
  return n / 10;
}

test("as many pictures are drawn as there is to see move, and never more than a screen of 60 shows", () => {
  for (const hz of [60, 120]) {
    assert.ok(Math.abs(pictures(hz, 1) - QUICK) < 1);
    assert.ok(Math.abs(pictures(hz, 0.05) - EASY) < 1);
    assert.ok(Math.abs(pictures(hz, 0) - TWOS) < 1);
  }
  for (const hz of [75, 90, 144]) for (const stir of [0, 0.05, 1]) assert.ok(pictures(hz, stir) >= 0.75 * [TWOS, EASY, QUICK][[0, 0.05, 1].indexOf(stir)]);
});

test("a touch is answered with the next picture the screen can show", () => {
  const beat = createBeat();
  for (let i = 0; i < 120; i++) beat.next(1 / 60, 0);
  while (!beat.next(1 / 60, 0));
  assert.equal(beat.next(1 / 60, 0), 0);
  beat.wake();
  assert.ok(beat.next(1 / 60, 0) > 0);
});
