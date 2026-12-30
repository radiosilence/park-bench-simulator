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

test("the wing of the hospital, what stands round it and the obelisk are in the scan at the height they are drawn", () => {
  const { wing } = world.north.hospital, stone = world.north.obelisk, [ax, ay, bx, by] = wing.line, l = Math.hypot(bx - ax, by - ay), half = wing.wide / 2;
  const high = (x, y) => heightAt(world, x, y, SOLID) - heightAt(world, x, y);
  for (const u of [0.2, 0.5, 0.8]) { const h = high(ax + (bx - ax) * u - ((by - ay) / l) * half, ay + (by - ay) * u + ((bx - ax) / l) * half); assert.ok(h > wing.eave && h < wing.ridge + 3.5, `${h} at ${u}`); }
  for (const [p, h] of [[wing.annex, 6.7], [wing.clad, 3.7], [wing.pale, 7.9]]) { const at = high(...middle(p)); assert.ok(Math.abs(at - h) < 2.5, `${at} against ${h}`); }
  assert.ok(Math.abs(high(stone.x, stone.y) - 7.9) < 0.5);
});

test("nobody sits by the war memorial, and no dog is walked past it", () => {
  const { x, y } = world.north.obelisk, near = ([u, v], by) => Math.hypot(u - x, v - y) < by;
  assert.ok(world.seats.every((s) => !near([s.x, s.y], 15)));
  for (const r of world.routes) for (const p of r.p ?? r) if (Array.isArray(p)) assert.ok(!near(p, 5));
});
