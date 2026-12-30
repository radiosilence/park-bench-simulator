import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { chances, thrower } from "./lobs.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound } from "../site/src/sim/round.js";
import { binFor, EMPTIES, SHELTER } from "../site/src/sim/lob.js";
import { createFlock } from "../site/src/sim/flock.js";
import { CAST } from "../site/src/sim/cast.js";
import * as E from "../site/src/emptywords.js";
import { STRANGERS } from "../site/src/words.js";

const catford = loadPlace("catford"), all = chances(catford), near = all.filter((c) => c.far < 2.8), far = all.filter((c) => c.far > 3.2), some = (list, n) => list.filter((_, i) => i % Math.ceil(list.length / n) === 0);

test("a bin is thrown at from both ends of a bench, and only one that is known to be there", () => {
  assert.ok(near.length > 4 && far.length > 2, `${near.length} and ${far.length}`);
  for (const { bin, i, far } of all) { assert.ok(!bin.guess && far < EMPTIES.can.far, `bench ${i}`); }
  assert.ok(all.some((c) => all.some((o) => o.i === c.i && o.end !== c.end)), "whichever end");
  assert.equal(binFor({ ...catford, bins: catford.bins.map((b) => ({ ...b, guess: 1 })) }, near[0].seat, near[0].end), null);
  assert.equal(chances(loadPlace("park")).length, 0, "the park's are guesses");
});

test("whoever looks at the bin and lets go in time hits it, from either end and with either hand", () => {
  for (const c of [...some(near, 5), ...some(far, 3)]) for (const side of [-1, 1]) {
    const holds = thrower(catford, c, { side }).holds(0.03);
    assert.ok(holds, `bench ${c.i} from ${c.end} with ${side}`);
    assert.ok(holds[1] - holds[0] > 0.05 && holds[1] - holds[0] < 0.4, `${holds}`);
  }
});

test("a far bin forgives less than a near one, and a wind has to be allowed for", () => {
  const width = (c, how) => { const h = thrower(catford, c, how).holds(0.03); return h ? h[1] - h[0] + 0.03 : 0; }, a = near.toSorted((p, q) => p.far - q.far)[0], z = far.toSorted((p, q) => q.far - p.far)[0];
  assert.ok(width(a, { off: 4 }) > 0 && !width(z, { off: 4 }), "a few degrees out is enough to miss a far one");
  assert.ok(width(a, { wind: [0.8 * SHELTER, 0] }) > 0, "a breeze is neither here nor there close to");
  const shoot = thrower(catford, z), across = thrower(catford, z, { wind: [3 * SHELTER, 0] }), held = shoot.holds()[0], [p, q] = [shoot.go(held * 0.8), across.go(held * 0.8)];
  assert.ok(q.at[0] - p.at[0] > 0.1 && q.at[0] - p.at[0] < 2, `${q.at[0] - p.at[0]}`);
});

test("one that is hardly held is dropped in front of the bench, and stays where it lands", () => {
  const c = near[0];
  for (const k of Object.keys(EMPTIES)) {
    const lob = thrower(catford, c, { k }).go(0), d = Math.hypot(lob.at[0] - c.seat.x, lob.at[1] - c.seat.y);
    assert.ok(!lob.in && lob.touched && d < 2, `${k} ${d}`);
  }
  const afternoon = createAfternoon(catford, { y: 2026, m: 10, d: 1 }), round = createRound(afternoon);
  round.open(); round.state.can.left = 0;
  round.stub();
  const [first, second] = round.spare();
  assert.deepEqual([first.k, second.k], ["can", "butt"]);
  assert.ok(round.letFly(first) && !round.state.can);
  assert.ok(round.letFly(second) && !round.letFly(second) && !round.spare().length);
  round.lies({ k: "can", x: 5, y: 6, up: 0, turn: 0 });
  const again = createRound(afternoon, undefined, JSON.parse(JSON.stringify(round.keep())));
  assert.deepEqual(again.state.litter, round.state.litter);
  assert.ok(!again.spare().length, "nobody gets up for it");
});

test("a coffee leaves its cup and a rollup its end, where they can be thrown from", () => {
  const round = createRound(createAfternoon(catford, { y: 2026, m: 10, d: 1 }));
  for (let i = 0; i < 40 && !round.spare().length; i++) round.sip();
  assert.equal(round.spare()[0]?.k, "cup");
  round.stub();
  assert.equal(round.spare()[0].k, "butt");
});

test("a crow may go and look at a miss, and leaves it there", () => {
  const bench = { x: 0, y: 0, z: 0, yaw: 0, end: 1, back: true }, land = { height: () => 0, free: (x, y) => Math.hypot(x, y) > 0.6, perches: Array.from({ length: 14 }, (_, i) => ({ x: i * 2 - 14, y: 14 + (i * 7) % 9, z: 5 + (i % 4) })) };
  let looked = 0;
  for (let seed = 1; seed < 7; seed++) {
    const f = createFlock({ place: "park", saved: { known: Object.fromEntries(CAST.filter((c) => c.kind === "crow" && c.place === "park").slice(0, 3).map((c) => [c.id, { t: 0.7, n: 9, g: 0 }])) }, seed });
    f.settle(bench, land);
    for (let i = 0; i < 90 * 12; i++) { f.step(1 / 12, { minute: 900 + i * 0.0375 }); if (i % 240 === 239) f.curious({ x: 2.4, y: 3.4 }, "can"); }
    for (const e of f.events) if (e.type === "looked") { looked++; assert.equal(e.what, "can"); }
    assert.equal(f.food.length, 0);
  }
  assert.ok(looked > 2, `${looked}`);
});

test("everybody who sits down has something to say either way, and nobody tells you off", () => {
  assert.equal(E.BESIDE.length, STRANGERS.length);
  for (const { in: hit, out } of E.BESIDE) for (const line of [hit, out]) assert.ok(line.length > 8 && line.length < 120 && !/litter|shame|should|pick (it|that) up/i.test(line), line);
  assert.ok(Object.keys(EMPTIES).every((k) => E.NAMES[k] && E.TAKE[k]));
});
