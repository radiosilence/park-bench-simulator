import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt, SOLID, CROWN } from "../site/src/sim/world.js";

const world = loadPlace("catford"), { towers, fuel, phone } = world.north;
const middle = (p) => [0, 1].map((k) => p.reduce((sum, q) => sum + q[k], 0) / p.length);

test("the three towers are as tall in the scan, which casts their shade, as they are drawn", () => {
  assert.equal(towers.at.length, 3);
  const [x, y] = middle(towers.ring);
  for (const { by: [u, v] } of towers.at) {
    const high = heightAt(world, x + u, y + v, SOLID) - heightAt(world, x + u, y + v);
    assert.ok(Math.abs(high - towers.h) < 4, `${high} against ${towers.h}`);
  }
});

test("nobody is sat inside the telephone box or a pump", () => {
  for (const s of world.seats) for (const [x, y] of [[phone.box.x, phone.box.y], ...fuel.columns]) assert.ok(Math.hypot(s.x - x, s.y - y) > 1, `seat ${s.id}`);
});

test("the trees by the northern greens stand in the scan at least as high as they are drawn", () => {
  const mine = world.trees.filter(([x, y, , , mapped]) => mapped && y > 1070 && y < 1290 && x > 925 && x < 985);
  assert.ok(mine.length > 10);
  const off = mine.filter(([x, y, top]) => { const at = heightAt(world, x + 0.5, y + 0.5, CROWN) - heightAt(world, x + 0.5, y + 0.5); return at < top - 3; });
  assert.deepEqual(off, []);
});
