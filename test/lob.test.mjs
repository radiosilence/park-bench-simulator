import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { chances, thrower } from "./lobs.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { createRound } from "../site/src/sim/round.js";
import { binFor, binNear, createLob, emptyBy, handAt, powerOf, stirred, thrown, EMPTIES, HAND, HOLD, SHELTER } from "../site/src/sim/lob.js";
import { blocksOf } from "../site/src/sim/hang.js";
import { gap } from "../site/src/sim/solid.js";
import { heightAt } from "../site/src/sim/world.js";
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
  assert.ok(Object.keys(EMPTIES).every((k) => E.NAMES[k] && E.TAKE[k] && E.PICK[k]));
});

/** Something let go of on open ground, or thrown along it, until it lies still. */
function roll(k, v, { fps = 60, floor = () => 0, wind = [0, 0], kind = () => "paving", blocks, at = [0, 0, floor(0, 0) + EMPTIES[k].r] } = {}) {
  const lob = createLob({ k, at, v, wind, floor, kind, blocks }); let way = 0, from = lob.at.slice();
  for (let i = 0; i < 30 * fps && !lob.still; i++) { lob.move(1 / fps); way += Math.hypot(lob.at[0] - from[0], lob.at[1] - from[1]); from = lob.at.slice(); }
  assert.ok(lob.still, `${k} comes to rest`);
  return { x: lob.at[0], y: lob.at[1], z: lob.at[2], way, lob };
}

test("each goes along the ground by its shape, further down a slope, and to the same place at any number of frames", () => {
  const far = (k) => roll(k, [0, 2, 0]), [cup, can, butt, peel] = ["cup", "can", "butt", "peel"].map(far);
  assert.ok(cup.way > can.way && can.way > butt.way && butt.way > peel.way, [cup, can, butt, peel].map((e) => e.way.toFixed(2)).join());
  assert.ok(Math.hypot(cup.x, cup.y) < cup.way * 0.8 && Math.abs(can.x) < 0.01, "a cup goes round in a ring, and a can straight on");
  const hill = (x, y) => -y * 0.08;
  assert.ok(roll("can", [0, 2, 0], { floor: hill }).way > roll("can", [0, -2, 0], { floor: hill }).way * 1.3);
  assert.equal(roll("can", [0, 0, 0], { floor: hill }).way, 0, "a crushed can does not set off by itself");
  for (const k of Object.keys(EMPTIES)) { const ends = [20, 30, 60, 144].map((fps) => roll(k, [1, 3, 2], { fps })); for (const e of ends) assert.ok(Math.hypot(e.x - ends[0].x, e.y - ends[0].y) < 0.002, k); }
});

test("a wind shifts what is light, and only a strong one what is not, as far as something in its way", () => {
  assert.ok(!stirred("cup", [0, 1.5], "paving") && stirred("cup", [0, 4], "paving") && !stirred("can", [0, 4], "paving") && stirred("can", [0, 6], "paving") && !stirred("peel", [0, 6], "grass"));
  const wall = [{ shape: { a: [-9, 3], b: [9, 3], r: 0.1 } }], { y, lob } = roll("cup", [0, 0, 0], { wind: [0, 4], blocks: () => wall });
  assert.ok(lob.lodged && Math.abs(y - (3 - 0.1 - EMPTIES.cup.r)) < 0.01, `it lies against the wall: ${y}`);
});

test("a cup that the wind has set going does not roll through a bin", () => {
  const { r } = EMPTIES.cup, wide = { slats: 0.235, liner: 0.24 };
  let met = 0;
  for (const b of catford.bins.filter((b) => !b.guess)) for (const how of [{}, { bins: catford.bins }]) for (const [e, n] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const x = b.x - e * 1.4, y = b.y - n * 1.4, floor = (x, y) => heightAt(catford, x, y), lob = createLob({ k: "cup", at: [x, y, floor(x, y) + r], v: [0, 0, 0], wind: [e * 9, n * 9], floor, kind: () => "paving", blocks: blocksOf(catford), ...how });
    let least = Infinity;
    for (let i = 0; i < 400 && !lob.still; i++) { lob.move(1 / 60); if (lob.at[2] - floor(b.x, b.y) < 0.5) least = Math.min(least, Math.hypot(lob.at[0] - b.x, lob.at[1] - b.y)); }
    assert.ok(least > wide[b.k], `it came ${least} m from the middle of the bin at ${b.x}, ${b.y}`);
    if (least < 0.36) met++;
  }
  assert.ok(met > 8, `${met} of them came up against one`);
});

for (const place of ["catford", "park"]) test(`${place}: whatever is thrown from a bench ends on the ground or on something, and in nothing`, () => {
  const world = loadPlace(place), blocks = blocksOf(world), floor = (x, y) => heightAt(world, x, y);
  for (let i = 0; i < world.seats.length; i += 5) for (const [n, k] of Object.keys(EMPTIES).entries()) {
    const s = world.seats[i], a = (s.f * Math.PI) / 180 + (n - 1.5) * 1.1, fast = 2 + ((i * 7 + n * 3) % 5), from = [s.x + Math.sin(a) * 0.75, s.y + Math.cos(a) * 0.75];
    const { lob } = roll(k, [Math.sin(a) * fast, Math.cos(a) * fast, 3], { at: [...from, floor(...from) + 1.2], floor, blocks, kind: () => "paving" }), [x, y, z] = lob.at, g = floor(x, y), { r } = EMPTIES[k];
    assert.ok(z - r > g - 0.002, `bench ${i}, ${k}: ${z - r - g} under the ground`);
    let held = z - r < g + 0.002;
    for (const { shape, low = -1e9, high = 1e9, foot = g } of blocks(x, y)) {
      const [d] = gap(shape, x, y), top = foot + high;
      if (d < r && Math.abs(z - r - top) < 0.004) held = true;
      if (!shape.bin) assert.ok(d > r - 0.004 || z - r > top - 0.004 || z + r < foot + low + 0.004, `bench ${i}, ${k}: ${(r - d).toFixed(3)} into something`);
    }
    assert.ok(held, `bench ${i}, ${k} hangs in the air`);
  }
});

test("whoever gets up leaves what is empty on the bench, can pick up what is before them, and puts it down where they sit", () => {
  const round = createRound(createAfternoon(catford, { y: 2026, m: 10, d: 1 })), { state } = round, own = catford.seats[state.seat];
  round.open(); state.can.left = 0;
  round.getUp({ x: own.x, y: own.y });
  const [can] = state.litter;
  assert.ok(!state.can && can.k === "can" && can.on === state.seat);
  const south = { x: can.x, y: can.y - 1 };
  assert.equal(emptyBy(state.litter, south, 20), can);
  assert.ok(!emptyBy(state.litter, south, 180) && !emptyBy(state.litter, { x: can.x, y: can.y - 2 }, 0), "behind them, or out of reach");
  round.lies({ k: "cup", x: can.x + 0.6, y: can.y, up: 0, turn: 0 });
  assert.deepEqual([0, 35].map((yaw) => emptyBy(state.litter, south, yaw).k), ["can", "cup"], "the one that is looked at");
  const next = (state.seat + 1) % catford.seats.length;
  round.sitDown(next, { end: 1 });
  round.beside({ from: can });
  assert.ok(!state.litter.includes(can) && state.litter.at(-1).on === next && state.litter.length === 2);
  assert.equal(round.spare()[0].k, "can");
});

test("somebody on foot who looks at a bin and lets go in time hits it", () => {
  let tried = 0;
  for (const bin of catford.bins.filter((b) => !b.guess)) for (const [aside, away] of [[0, -2.6], [2, 0], [0, 3.4]]) {
    const me = { x: bin.x + aside, y: bin.y + away }, a = Math.atan2(-aside, -away), yaw = (a * 180) / Math.PI, near = binNear(catford, me, yaw);
    if (near?.bin !== bin) continue;
    tried++;
    // The hand is where draw/sitter.js puts it, from eyes that look level.
    const [right, up, back] = handAt(HAND.loose, 1, 0), ahead = 0.5 - back, hand = [me.x + Math.cos(a) * right + Math.sin(a) * ahead, me.y - Math.sin(a) * right + Math.cos(a) * ahead], z = heightAt(catford, me.x, me.y) + 1.6 - 1.26 + up;
    const goes = (held) => { const lob = createLob({ k: "can", at: [...hand, z], v: thrown({ power: powerOf(held), hand, eye: [me.x, me.y], yaw, far: near.far }), bins: [bin], floor: (x, y) => heightAt(catford, x, y), blocks: blocksOf(catford) }); while (!lob.still) lob.move(0.05); return lob.in; };
    const good = Array.from({ length: 80 }, (_, i) => HOLD.least + i * 0.03).filter(goes);
    assert.ok(good.length > 1, `the bin at ${bin.x}, ${bin.y} from ${near.far.toFixed(1)} m`);
  }
  assert.ok(tried > 5, `${tried}`);
});
