import { test } from "node:test";
import assert from "node:assert/strict";
import { createPace } from "../site/src/pace.js";

const run = (pace, seconds, dt) => { const out = []; for (let t = 0; t < seconds; t += dt) out.push(pace(dt)); return out; };

test("late frames are met with fewer pixels, a little at a time, and never too few", () => {
  const pace = createPace(), shares = [1, ...run(pace, 60, 1 / 30)];
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i] <= shares[i - 1] && shares[i - 1] - shares[i] < 0.031);
  assert.ok(shares[1 + 30 * 3] < 1, "within three seconds");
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
