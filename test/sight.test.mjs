import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { heightAt, SOLID } from "../site/src/sim/world.js";
import { roomFor, solidsOf } from "../site/src/sim/solid.js";
import { along, doorsOf, linesOf, onward } from "../site/src/sim/strollers.js";
import { behind, CLEAR, hides } from "../site/src/sim/sight.js";

const world = loadPlace("catford"), solids = solidsOf(world), lines = linesOf(world), long = lines.reduce((a, b) => (b.long > a.long ? b : a));
const eyeAt = (line, u) => { const { x, y } = along(line, u); return { x, y, z: heightAt(world, x, y) + 1.6 }; };

test("whoever is on the same pavement is in sight, and whoever is indoors at the far side of a building is not", () => {
  let open = 0, all = 0, hidden = 0, shops = 0;
  for (let u = 20; u < long.long - 40; u += 15) {
    const eye = eyeAt(long, u), { x, y } = along(long, u + 12);
    all++;
    if (!behind(world, eye, x, y)) open++;
    for (const { at: [bx, by] } of (world.buildings ?? []).map((b) => ({ at: b.p?.[0] ?? [0, 0] }))) {
      const far = Math.hypot(bx - eye.x, by - eye.y);
      if (far > 60 || far < 12) continue;
      const k = (far + 25) / far, tx = eye.x + (bx - eye.x) * k, ty = eye.y + (by - eye.y) * k;
      if (heightAt(world, eye.x + (bx - eye.x) * 1.15, eye.y + (by - eye.y) * 1.15, SOLID) < eye.z + 6) continue;
      shops++;
      if (behind(world, eye, tx, ty)) hidden++;
    }
  }
  assert.ok(open / all > 0.95, `${open} of ${all} places twelve metres on are in the open`);
  assert.ok(shops > 100 && hidden / shops > 0.85, `${hidden} of ${shops} places behind a tall building are out of sight`);
});

test("with nothing in the way, whoever is looked at is seen from further off than whoever is not", () => {
  for (const [far, looked, gone] of [[CLEAR.aside - 5, false, false], [CLEAR.aside + 5, false, true], [CLEAR.aside + 5, true, false], [CLEAR.ahead + 5, true, true]]) assert.equal(hides(world, { x: 738, y: 303, z: 900 }, 738 + far * 0.3, 303 + far * Math.sqrt(1 - 0.09), looked), gone, `${far} m off`);
  assert.equal(hides(world, { x: 738, y: 303, z: 900 }, 738, 303 + CLEAR.ahead + 50, true, { ahead: 350 }), false, "a bus is seen from further off");
});

test("somebody who comes out of a shop has a clear way from its door to the pavement", () => {
  const doors = doorsOf(world, lines, solids);
  assert.ok(doors.length > 20, `${doors.length} doors`);
  for (const { inside, step, line, u } of doors) {
    const { x, y } = along(line, u), n = Math.ceil(Math.hypot(x - step[0], y - step[1]) / 0.2);
    assert.ok(Math.hypot(inside[0] - step[0], inside[1] - step[1]) > 1.2, "the place inside is behind the glass");
    for (let k = 0; k <= n; k++) assert.ok(roomFor(solids, step[0] + ((x - step[0]) * k) / (n || 1), step[1] + ((y - step[1]) * k) / (n || 1), 0.22));
  }
});

test("whoever is leaving walks on along the pavement until they are out of sight", () => {
  let ways = 0, gone = 0;
  for (let u = 10; u < long.long; u += 40) {
    const eye = eyeAt(long, Math.max(0, u - 10)), { x, y } = along(long, u), way = onward(world, lines, [x, y], [eye.x, eye.y]);
    ways++;
    assert.ok(way.length > 1, `there is a way on from ${x}, ${y}`);
    for (const [a, b] of way) assert.ok(roomFor(solids, a, b, 0.2), `something stands at ${a}, ${b}`);
    if (way.some(([a, b]) => hides(world, eye, a, b, true))) gone++;
  }
  assert.ok(gone / ways > 0.8, `${gone} of ${ways} are out of sight before the end of it`);
});
