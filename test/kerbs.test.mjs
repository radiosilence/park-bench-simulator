import { test } from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { gullies, LIP, STEP, wear } from "../site/src/sim/kerbs.js";
import { kerbside } from "../site/src/sim/kerbside.js";
import { heightAt } from "../site/src/sim/world.js";

const town = loadPlace("catford"), park = loadPlace("park"), { kerbs } = town;
const inside = (x, y, room = 3) => x > room && y > room && x < town.w - room && y < town.h - room;
/** Points on the kerbs some metres apart, with the way the kerb goes. */
function* along(apart) { for (const [x, y, dx, dy, l] of kerbs.segs) for (let t = apart / 2; t < l; t += apart) if (inside(x + dx * t, y + dy * t)) yield [x + dx * t, y + dy * t, dx, dy]; }
const stones = [...along(0.5)];

test("a park has no kerbs, and nothing is asked of them there", () => {
  assert.equal(park.kerbs, null);
  assert.deepEqual([gullies(park), wear(park)], [[], []]);
});

test("the road is on the left of every kerb, and the footway on its right", () => {
  const wrong = stones.filter(([x, y, dx, dy]) => !kerbs.on(x - dy * 0.1, y + dx * 0.1) || kerbs.on(x + dy * 0.1, y - dx * 0.1));
  assert.ok(stones.length > 5000);
  assert.ok(wrong.length < stones.length * 0.002, `${wrong.length} of ${stones.length}, first at ${wrong[0]}`);
});

test("feet and wheels meet a step at a kerb, and next to none where it is dropped", () => {
  const steps = { up: [], down: [] };
  for (const [x, y, dx, dy] of stones) {
    const down = kerbs.dropped(x, y), step = heightAt(town, x + dy * 0.05, y - dx * 0.05) - heightAt(town, x - dy * 0.05, y + dx * 0.05);
    if (down === 0) steps.up.push(step); else if (down === 1) steps.down.push(step);
  }
  const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1], near = (l, to) => l.filter((s) => Math.abs(s - to) < 0.03).length / l.length;
  assert.ok(Math.abs(middle(steps.up) - STEP) < 0.01 && Math.abs(middle(steps.down) - LIP) < 0.01);
  assert.ok(near(steps.up, STEP) > 0.99 && near(steps.down, LIP) > 0.99, `${near(steps.up, STEP)} ${near(steps.down, LIP)}`);
});

test("the ground has no other step beside a kerb", () => {
  let all = 0;
  const steep = [];
  for (const [x, y, dx, dy] of stones) for (const side of [-1, 1]) {
    if (kerbs.dropped(x, y) > 0) continue;
    let last = null;
    for (let d = 0.1; d < 1.2; d += 0.1) {
      const px = x + dy * d * side, py = y - dx * d * side;
      if (!inside(px, py) || kerbs.on(px, py) !== side < 0) break;
      const z = heightAt(town, px, py), step = last === null ? 0 : Math.abs(z - last);
      all++; last = z;
      if (step > 0.07) steep.push(`${step.toFixed(3)} m at ${px.toFixed(1)}, ${py.toFixed(1)}`);
    }
  }
  assert.ok(steep.length < all * 0.0005, `${steep.length} of ${all}, first ${steep[0]}`); // the foot of a bank here and there
});

test("nothing that stands still stands in the road", () => {
  const found = [], look = (what, x, y) => { if (inside(x, y) && kerbs.close(x, y) < 0.05) found.push(`${what} at ${x.toFixed(1)}, ${y.toFixed(1)}`); };
  const { posts, lamps } = kerbside(town);
  for (const o of posts) look("post", o.x, o.y);
  for (const o of lamps) look("lamp", o.x, o.y);
  for (const o of town.street) if (o.k !== "car") look(o.k, o.x, o.y);
  for (const key of ["bins", "saplings", "bushes", "seats"]) for (const o of town[key] ?? []) look(key, o.x ?? o[0], o.y ?? o[1]);
  for (const [x, y] of town.trees) look("tree", x + 0.5, y + 0.5);
  assert.deepEqual(found, []);
});

test("grates lie in the gutter and what is mended lies on the tarmac", () => {
  const grates = gullies(town);
  assert.ok(grates.length > 300);
  for (const { x, y } of grates) { const d = kerbs.close(x, y); assert.ok(d < 0.02 && d > -0.4, `${d} at ${x}, ${y}`); }
  for (const { k, x, y } of wear(town)) assert.ok(kerbs.on(x, y), `${k} at ${x}, ${y}`);
});

test("what is painted on the road is on the road", () => {
  const off = kerbs.paint.flatMap(({ p }) => (p ?? []).filter(([x, y]) => inside(x, y) && kerbs.close(x, y) > 0.05).map(([x, y]) => `at ${x}, ${y}`));
  assert.deepEqual(off, []);
});

test("whatever drives keeps its wheels off the kerbs", () => {
  const over = [];
  for (const [what, list, half] of [["car", town.routes, 0.85], ["bus", town.buses.lines, 1]]) for (const p of list) for (let i = 1; i < p.length; i++) {
    const [[ax, ay], [bx, by]] = [p[i - 1], p[i]], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5);
    for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; if (inside(x, y, 5) && kerbs.close(x, y) > -half) over.push(`${what} at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
  }
  assert.deepEqual(over, []);
});
