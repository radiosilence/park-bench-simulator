import test from "node:test";
import assert from "node:assert/strict";
import { createFox } from "../site/src/sim/fox.js";
import { dice } from "../site/src/sim/plan.js";

const seat = { x: 50, y: 50, f: 0 }, far = (a, b = seat) => Math.hypot(a.x - b.x, a.y - b.y);
/** A fox, and so many seconds of it, with everything that it did. */
const night = (seed, { seconds = 600, food = [], free = () => true, now = () => ({}) } = {}) => {
  const fox = createFox({ free, rnd: dice(`fox ${seed}`) }), did = [], path = [];
  fox.settle(seat);
  for (let t = 0; t < seconds; t += 1 / 30) { fox.step(1 / 30, { night: true, food, ...now(t, fox) }); did.push(...fox.events.splice(0)); if (fox.about) path.push({ x: fox.x, y: fox.y, doing: fox.doing }); }
  return { fox, did, path };
};

test("a fox comes at night, has a look from a way off and goes, and does not come by day", () => {
  for (let i = 0; i < 12; i++) {
    const { did, path } = night(i, { seconds: 330 });
    assert.deepEqual(did.slice(0, 3), ["comes", "looks", "goes"], `${did}`);
    assert.ok(far(path[0]) > 15 && Math.min(...path.map((p) => far(p))) > 4);
    for (let k = 1; k < path.length; k++) if (far(path[k], path[k - 1]) > 0.2) assert.ok(far(path[k]) > 15, "it goes everywhere on its feet");
    assert.deepEqual(night(i, { now: () => ({ night: false }) }).did, []);
  }
});

test("it takes what is thrown, no nearer than it cares to come, and leaves with the last of it", () => {
  for (let i = 0; i < 12; i++) {
    const food = [2.4, 4, 5, 6, 1].map((y, k) => ({ kind: "crumb", state: "ground", x: 50 + k * 0.3, y: 50 + y })), close = food.at(-1);
    const { did, path } = night(i, { seconds: 240, food });
    assert.ok(did.includes("takes") && did.indexOf("comes") === 0, `${did}`);
    assert.ok(food.length < 5 && food.includes(close), "what lies at somebody's feet stays there");
    assert.ok(Math.min(...path.map((p) => far(p))) > 1.4);
  }
});

test("it is off as soon as anything happens, and keeps out of what is in the way", () => {
  const { did } = night(3, { seconds: 400, now: (t, fox) => ({ stir: fox.doing === "looks" ? 1 : 0 }) });
  assert.ok(did.includes("bolts") && !did.includes("goes"));
  const free = (x, y) => !(Math.abs(x - 50) < 40 && Math.abs(y - 62) < 1);
  for (let i = 0; i < 8; i++) for (const p of night(i, { free }).path) if (p.doing !== "goes") assert.ok(free(p.x, p.y));
  assert.deepEqual(night(1, { free: () => false }).did, [], "and where there is no way to come, none does");
});
