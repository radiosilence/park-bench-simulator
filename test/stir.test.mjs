import { test } from "node:test";
import assert from "node:assert/strict";
import { createStir } from "../site/src/draw/stir.js";

const DT = 1 / 60, camera = (yaw = 0) => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { fov: 50, aspect: 1.6, matrixWorld: { elements: [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] } };
};
/** What is made of something that is at `at(t)` at the time t. */
function seen(at, reach) {
  const stir = createStir(), eye = camera();
  for (const t of [0, DT]) { stir.look(eye, DT); stir.spot("it", ...at(t), reach); }
  return stir.most;
}

test("what crosses the picture counts by how far the eye would turn after it", () => {
  assert.ok(Math.abs(seen((t) => [8 * t, 20, 0]) - 0.4) < 0.01);
  assert.ok(Math.abs(seen((t) => [8 * t, 80, 0]) - 0.1) < 0.01);
  assert.ok(seen((t) => [0, 20 - 8 * t, 0]) < 0.01, "straight at the eye");
  assert.ok(seen((t) => [8 * t, 20, 0], 5) > 0.5, "a long thing comes nearer than its middle");
});

test("nothing counts behind the eye, nor far away", () => {
  assert.equal(seen((t) => [8 * t, -20, 0]), 0);
  assert.equal(seen((t) => [8 * t, 200, 0]), 0);
});

test("a turn of the head counts, and somebody is noticed by a hand", () => {
  const stir = createStir(), eye = camera();
  stir.look(eye, DT); stir.look(eye, DT);
  assert.equal(stir.most, 0);
  stir.look(camera(0.1 * DT), DT);
  assert.ok(stir.most > 0.2);
  const bones = new Float32Array(32), mesh = { userData: { bones } };
  bones.set([0, 0, -3], 12); bones.set([0, 0.5, -3], 28);
  stir.look(eye, DT); stir.look(eye, DT); stir.mesh(mesh);
  bones[28] = 1 * DT; stir.look(eye, DT); stir.mesh(mesh);
  assert.ok(Math.abs(stir.most - 0.33) < 0.02);
});
