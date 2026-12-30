import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { crosses, wayTo } from "../site/src/sim/gates.js";
import { leaves } from "../site/src/sim/world.js";
import { GREENS, railing } from "../pipeline/greens.mjs";

const world = loadPlace("catford"), near = (g) => world.seats.filter((s) => Math.hypot(s.x - g.in[0], s.y - g.in[1]) < 16);
const over = (way, from) => way.some((q, i) => { const p = i ? way[i - 1] : from; return !world.gates.some((g) => [[g.in, g.out], [g.out, g.in]].some(([a, b]) => a === p && b === q)) && crosses(world, p, q); });

test("every way into a green says how it is known, and the data keeps the guesses apart", () => {
  const listed = GREENS.flatMap((g) => [...(g.ways ?? []), ...(g.bays ?? [])]);
  assert.equal(world.gates.length, listed.length);
  assert.equal(world.gates.filter((g) => g.guess).length, listed.filter((w) => w.why === "guess").length);
  for (const w of listed) assert.ok(["photo", "scan", "map", "guess"].includes(w.why));
  for (const g of world.gates) { assert.equal(g.leaves.length > 0, g.k === "gate"); assert.ok(g.k !== "gap" || !g.shut); }
  assert.ok(world.gates.some((g) => g.k === "gate" && !g.shut), "gates stand open");
});

test("nobody has to climb a railing to come to a bench and go again", () => {
  for (const g of world.gates.filter((g) => !g.shut)) {
    const benches = near(g).filter((s) => wayTo(world, g.in, [s.x, s.y], 20));
    for (const s of benches) for (const [from, to] of [[g.out, [s.x, s.y]], [[s.x, s.y], g.out]]) {
      const way = wayTo(world, from, to);
      assert.ok(way, `seat ${s.id}`);
      assert.ok(!over(way, from), `seat ${s.id} is reached over a railing`);
    }
  }
  const railed = world.seats.filter((s) => world.gates.some((g) => !g.shut && crosses(world, g.out, [s.x, s.y]) && !crosses(world, g.in, [s.x, s.y])));
  assert.ok(railed.length > 5, `${railed.length} benches stand behind a railing with a way through it`);
});

test("a gate that is shut is no way in, and one that is moved in the data takes the hole in the railing with it", () => {
  const ring = [[0, 0], [20, 0], [20, 10], [0, 10]], build = (ways) => { const { lines, gates } = railing(ring, ways); return { gates, fences: [...lines.map((p) => ({ p })), ...gates.flatMap(leaves)] }; };
  const inside = [10, 5], street = [10, -4], way = { side: "south", at: 0.5, kind: "gate", leaves: 1, open: 90, why: "guess" };
  assert.ok(wayTo(build([way]), street, inside));
  assert.equal(wayTo(build([{ ...way, open: 0 }]), street, inside), null);
  assert.equal(wayTo(build([]), street, inside), null);
  const hung = build([{ ...way, hinge: 1 }]), [{ p: [post, tip] }] = hung.gates.flatMap(leaves);
  assert.ok(Math.hypot(post[0] - tip[0], post[1] - tip[1]) < 1.7 && post[0] === hung.gates[0].p[1][0], "a gate hung from its other post opens from there");
  for (const [side, at] of [["south", 0.2], ["north", 0.5], ["east", 0.5], ["west", 0.5]]) {
    const world = build([{ ...way, side, at }]), found = wayTo(world, street, inside);
    assert.ok(found, side);
    assert.ok(found.some((q, i) => crosses({ fences: [{ p: world.gates[0].p }] }, i ? found[i - 1] : street, q)), `${side}: by the gate`);
  }
});
