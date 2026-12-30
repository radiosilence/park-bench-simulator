import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt, SOLID } from "../site/src/sim/world.js";

const world = loadPlace("catford"), { kiosks, loops, pump, shape } = world.south;
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

test("the telephone boxes, the pump and the sculptures stand clear of the houses and of whoever is sitting", () => {
  for (const [x, y] of [...kiosks.map((k) => k.at), loops, pump, shape]) {
    assert.ok(!world.buildings.some(({ p }) => inside([x, y], p)), `${x}, ${y} is in a house`);
    for (const s of world.seats) assert.ok(Math.hypot(s.x - x, s.y - y) > 1.2, `seat ${s.id}`);
  }
});

test("the tower and the flats are as tall in the scan, which casts their shade, as they are drawn", () => {
  for (const [style, least] of [["strips", 39], ["panels", 27]]) {
    const tall = world.buildings.filter((b) => b.look?.style === style);
    assert.ok(tall.length > 0, style);
    for (const { p, h } of tall) {
      const [x, y] = [0, 1].map((k) => p.reduce((sum, q) => sum + q[k], 0) / p.length), high = heightAt(world, x, y, SOLID) - heightAt(world, x, y);
      assert.ok(h >= least && Math.abs(high - h) < 5, `${style}: ${high} against ${h}`);
    }
  }
});

test("a shop whose look is a guess says so, and so does its house", () => {
  const south = ({ wall: [, y] }) => y > 330 && y < 822;
  assert.ok(world.shops.filter(south).some((s) => s.guess) && world.shops.filter(south).some((s) => !s.guess));
  assert.ok(world.buildings.some((b) => b.look?.guess && b.p[0][1] < 822));
});
