import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { THREE } from "./solids.mjs";
import { heightAt } from "../site/src/sim/world.js";
import { gap } from "../site/src/sim/solid.js";
import { makeOf } from "../site/src/sim/benches.js";
import { createHang, leadParts, blocksOf } from "../site/src/sim/hang.js";

const LONG = 1.5, HAND = 0.95, RATES = [20, 30, 60, 120, 144], END = 22;

/** Leads an empty collar along `path(t)`, a hand's place on the ground, for `seconds`, and gives what became of it. */
function lead(path, { fps = 60, seconds = 9, floor = () => 0, kind, blocks = () => [], wind, gaps = {}, eachStep = () => {} } = {}) {
  const hand = (t) => { const [x, y] = path(t); return [x, y, floor(x, y) + HAND]; }, parts = leadParts(hand(0), LONG), hang = createHang({ ...parts, floor, kind, blocks }), worst = { stretch: 0, under: 0, inside: 0 };
  hang.hold(0, hand(0));
  for (let f = 1; f <= seconds * fps; f++) {
    const t = f / fps, away = gaps[f] ?? 0;
    hang.hold(0, hand(t)); hang.move(1 / fps + away, wind?.(t)); eachStep(hang, t);
    for (const [a, b, long, how] of parts.links) if (!how) { const p = hang.point(a), q = hang.point(b); worst.stretch = Math.max(worst.stretch, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / long - 1); }
    for (let i = 1; i < hang.n; i++) {
      const [x, y, z] = hang.point(i), g = floor(x, y);
      worst.under = Math.max(worst.under, g - z);
      for (const { shape, low = -1e9, high = 1e9, foot = g } of blocks(x, y)) if (z > foot + low && z < foot + high) worst.inside = Math.max(worst.inside, Math.min(-gap(shape, x, y)[0], foot + high - z, z - foot - low));
    }
  }
  return { hang, parts, worst };
}
/** The end of it, and the far side of the collar. */
const ends = ({ hang, parts }) => [hang.point(END), hang.point(parts.ring[3])];
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const sound = ({ worst }, name) => {
  assert.ok(worst.stretch < 0.03, `${name}: a link is ${(worst.stretch * 100).toFixed(1)}% too long`);
  assert.ok(worst.under < 0.003, `${name}: ${(worst.under * 1000).toFixed(0)} mm under the ground`);
  assert.ok(worst.inside < 0.02, `${name}: ${(worst.inside * 1000).toFixed(0)} mm inside something`);
};

const stops = (t) => Math.min(t, 4), PATHS = {
  straight: (t) => [0.05 * Math.sin(stops(t) * 5), stops(t) * 1.2],
  "round a corner": (t) => [3 * Math.cos(stops(t) * 0.6), 3 * Math.sin(stops(t) * 0.6)],
  nowhere: () => [0, 0],
};

test("a lead ends up in the same place at any number of frames a second, and stays there", () => {
  for (const [name, path] of Object.entries(PATHS)) for (const [floor, off] of [[() => 0, 0.015], [(x, y) => 0.08 * x - 0.05 * y, 0.015], [(x, y) => (y > 2.5 ? 0 : 0.12), 0.07]]) { // a hand seen twenty times a second goes round a corner in straight lines, and on the edge of a kerb it may catch a little sooner or later
    const all = RATES.map((fps) => lead(path, { fps, floor }));
    for (const [i, one] of all.entries()) {
      const what = `${name} at ${RATES[i]}`;
      sound(one, what);
      assert.ok(one.hang.asleep, `${what} has not come to rest`);
      ends(one).forEach((p, k) => assert.ok(apart(p, ends(all[2])[k]) < off, `${what} is ${(apart(p, ends(all[2])[k]) * 1000).toFixed(0)} mm from where it is at 60`));
    }
  }
});

test("it lies on the ground, on its side, behind whoever pulls it, and is still when it is left", () => {
  const one = lead(PATHS.straight), [end, far] = ends(one), hand = PATHS.straight(9), before = Array.from({ length: one.hang.n }, (_, i) => one.hang.point(i));
  assert.ok(end[2] < 0.02 && far[2] < 0.03, `the collar is at ${end[2].toFixed(3)} and ${far[2].toFixed(3)}`);
  assert.ok(end[1] < hand[1] - 0.4 && far[1] < end[1], `it is ${(hand[1] - end[1]).toFixed(2)} behind`);
  assert.ok(before.filter(([, , z]) => z < 0.02).length > 10, "most of it is on the ground");
  for (let i = 0; i < 600; i++) one.hang.move(1 / 60, [1, 1, 0]);
  assert.ok(one.hang.asleep);
  before.forEach((p, i) => assert.deepEqual(one.hang.point(i), p));
});

test("one that is pulled tight and let go slack hangs down, and does not bow up", () => {
  for (const kind of ["grass", "paving"]) for (const swing of [0.06, 0.18]) {
    let most = 0;
    lead((t) => [0, 1.2 * t + swing * Math.sin(5.6 * t)], { kind: () => kind, eachStep: (hang, t) => {
      if (t < 2) return;
      const p = Array.from({ length: END + 1 }, (_, i) => hang.point(i)), down = p.findIndex(([, , z]) => z < 0.03), [a, b] = [p[0], p[down < 0 ? END : down]];
      if (a[1] - b[1] < 0.15) return;
      for (const [, y, z] of p.slice(1, down < 0 ? END : down)) most = Math.max(most, z - b[2] - ((a[2] - b[2]) * Math.min(a[1] - b[1], Math.max(0, y - b[1]))) / (a[1] - b[1]));
    } });
    assert.ok(most < 0.05, `${(most * 1000).toFixed(0)} mm over the straight line on ${kind}, swung ${swing}`);
  }
});

test("a page that has been out of sight does not throw it about", () => {
  const one = lead(PATHS.straight, { gaps: { 90: 40, 200: 3 } }), as = lead(PATHS.straight);
  sound(one, "after a gap");
  assert.ok(one.hang.asleep && apart(ends(one)[0], ends(as)[0]) < 0.1, `${apart(ends(one)[0], ends(as)[0])}`);
  // Somebody who is put down somewhere else has it with them.
  const hang = as.hang; hang.hold(0, [40, 40, HAND]); hang.move(1 / 60);
  assert.ok(apart(hang.point(END), [40, 40, 0]) < LONG + 0.1);
});

test("a strong wind stirs it, and does not lift it or carry it off", () => {
  let least = Infinity, most = 0, seen = [];
  const one = lead(PATHS.nowhere, { seconds: 14, wind: (t) => [t > 6 ? 9 + 5 * Math.sin(t * 3) : 0, 0, 0], eachStep: (h, t) => { if (t > 8) { const [x, , z] = h.point(8); seen.push(x); least = Math.min(least, x); most = Math.max(most, x, 0); assert.ok(h.point(END)[2] < 0.1, `the collar is ${h.point(END)[2]} up`); } } });
  sound(one, "in the wind");
  assert.ok(most - least > 0.005 && most < 0.8, `it moved by ${(most - least).toFixed(3)} and is out by ${most.toFixed(2)}`);
});

for (const place of ["catford", "park"]) {
  const world = loadPlace(place), blocks = blocksOf(world), floor = (x, y) => heightAt(world, x, y);
  test(`${place}: dragged past the ends and the fronts of benches, it goes round their legs and never through them`, () => {
    let touched = 0;
    const tried = {};
    for (const s of world.seats) {
      const make = makeOf(s);
      if (s.of || (tried[make] ?? 0) >= 5) continue;
      const a = (s.f * Math.PI) / 180, sin = Math.sin(a), cos = Math.cos(a), at = (u, v) => [s.x + cos * u + sin * v, s.y - sin * u + cos * v];
      for (const [name, way] of [["round the end", [[-1.6, 0.75], [1.3, 0.75], [1.45, -1.6]]], ["behind", [[1.5, -1.2], [1.3, 0.5], [-1.4, 0.55]]]]) {
        // Whoever leads it does not walk through a bush.
        if (way.some((p, i) => i && [0, 0.25, 0.5, 0.75, 1].some((k) => { const [x, y] = at(way[i - 1][0] + (p[0] - way[i - 1][0]) * k, way[i - 1][1] + (p[1] - way[i - 1][1]) * k); return blocks(x, y).some((b) => b.high === undefined && gap(b.shape, x, y)[0] < 0.25); }))) continue;
        const path = (t) => { const k = Math.min(1.999, stops(t) * 0.5), i = Math.floor(k), p = way[i], q = way[i + 1]; return at(p[0] + (q[0] - p[0]) * (k - i), p[1] + (q[1] - p[1]) * (k - i)); };
        tried[make] = (tried[make] ?? 0) + 1;
        const one = lead(path, { fps: 30, seconds: 12, floor, blocks });
        sound(one, `${place} ${world.seats.indexOf(s)} ${s.kind ?? ""} ${name}`);
        assert.ok(one.hang.asleep, `${place} ${world.seats.indexOf(s)} ${name} has not come to rest`);
        for (let i = 1; i < one.hang.n; i++) { const [x, y] = one.hang.point(i); if (blocks(x, y).some(({ shape }) => gap(shape, x, y)[0] < 0.02)) { touched++; break; } }
      }
    }
    assert.ok(touched > 2, `it came near a leg ${touched} times`);
  });
}

test("Tony's lead goes from his hand to the ground whatever he is about, and he gets the ball back", async () => {
  const { createPerson } = await import("../site/src/draw/people.js"), { REGULARS } = await import("../site/src/draw/regulars.js"), { createVisit, regular } = await import("../site/src/sim/regulars.js");
  const errands = 1 + regular.tony.others.length, seen = new Set();
  for (let errand = 0; errand < errands; errand++) {
    const p = createPerson(REGULARS.tony, { material: new THREE.MeshBasicMaterial(), casts: { add: (m) => m }, ground: () => 0 }), { duke } = p.things, visit = createVisit("tony", errand);
    duke.where = { floor: () => 0, kind: () => "paving", blocks: () => [] };
    p.place(0, 0, 0);
    let t = 0, was = null, since = 0, thrown = null, least = Infinity;
    for (; t < 5 || (visit.doing !== "goes" && t < 60); t += 1 / 30) {
      const { doing } = t < 5 ? { doing: "comes" } : visit.step(1 / 30, {});
      since = doing === was ? since + 1 / 30 : 0; was = doing; seen.add(doing);
      const goal = doing === "fetches" ? duke.ball : duke.at, to = doing === "comes" || !goal ? [0, -5] : [goal[0] + 0.4, goal[2] + 0.3];
      p.move(1 / 30, { doing, since, you: [2, 1.2, -4], to, face: doing === "comes" || !goal ? null : Math.atan2(goal[0] - p.at[0], p.at[2] - goal[2]) });
      assert.ok(p.body.bones.every(Number.isFinite), `${doing} at ${t.toFixed(1)}`);
      const at = duke.at;
      if (doing === "offers" && since > 4 && since < 9) least = Math.min(least, at[1]); else if (doing !== "offers" && t > 1) assert.ok(at[1] < 0.12, `${doing}: the collar is ${at[1].toFixed(2)} up`);
      assert.ok(Math.hypot(at[0] - p.at[0], at[2] - p.at[2]) < 1.9, "it is on the end of the lead");
      if (duke.lob?.still) thrown = duke.lob.at;
    }
    assert.ok(visit.doing === "goes" && !duke.ball, `errand ${errand} is over, and the ball is in his pocket`);
    if (seen.has("offers")) assert.ok(least > 0.3, `he holds the collar ${least.toFixed(2)} up`);
    if (thrown) assert.ok(Math.hypot(thrown[0], thrown[1] - 5) > 2.5 && thrown[2] < 0.04, `the ball lies at ${thrown}`);
  }
  for (const what of ["pats", "tells", "throws", "fetches", "offers", "tidies"]) assert.ok(seen.has(what), what);
});

test("bags hang from the hand at their length, clear of the legs and the ground, and stand when they are put down", async () => {
  const { createPerson, FIGURES } = await import("../site/src/draw/people.js"), { REGULARS } = await import("../site/src/draw/regulars.js"), { air } = await import("../site/src/draw/lead.js");
  const carried = { bags: (t) => t.swing, post: (t) => [t.swing], doreen: (t) => [t.swing] };
  for (const [kind, of] of Object.entries(carried)) {
    const ends = [20, 60, 120].map((fps) => {
      const p = createPerson(FIGURES[kind] ?? REGULARS[kind], { material: new THREE.MeshBasicMaterial(), casts: { add: (m) => m }, ground: () => 0 }), bags = of(p.things), seat = { at: [3, 0.45, -8], yaw: 0, stand: [3, -8.45], lean: 0 };
      p.place(0, 0, 0);
      let swung = 0, last = null, most = 0;
      for (let i = 0; i < 30 * fps; i++) {
        const t = i / fps, sits = t > 12 && t < 22;
        air[0] = t > 4 && t < 6 ? 3 : 0;
        p.move(1 / fps, { doing: "comes", since: t, to: [3, -8.45], ...(sits && { sit: seat }), ...(t > 22 && { to: [3, -9.5] }) });
        bags.forEach(({ bag, long, r }, k) => {
          const hand = bag.hang.point(0), at = bag.hang.point(1), far = Math.hypot(...at.map((v, j) => v - hand[j]));
          assert.ok(far < long * 1.03, `${kind}'s handles are ${far.toFixed(3)} m long at ${t.toFixed(2)}`);
          assert.ok(at[2] > r - 0.006, `${kind}'s bag is in the ground at ${t.toFixed(2)}: ${at[2].toFixed(3)}`);
          if (t > 1 && t < 11) for (const leg of bag.where()) most = Math.max(most, r + leg.r - Math.hypot(at[0] - leg.x, at[1] - leg.y));
          if (t > 1 && t < 5) swung = Math.max(swung, Math.hypot(at[0] - hand[0], at[1] - hand[1]));
          if (k === 0) { if (last) assert.ok(Math.hypot(...at.map((v, j) => v - last[j])) < 4.5 / fps + 0.02, `${kind}'s bag jumps at ${t.toFixed(2)}`); last = at; }
        });
      }
      assert.ok(swung > 0.01, `${kind}'s bag swings: ${swung}`);
      assert.ok(most < 0.03, `${kind}'s bag is ${most.toFixed(3)} m into a leg`);
      return bags[0].bag.hang.point(1).map((v, j) => v - p.at[[0, 2, 1][j]] * [1, -1, 1][j]);
    });
    for (const end of ends) assert.ok(Math.hypot(...end.map((v, j) => v - ends[2][j])) < 0.06, `${kind}: ${JSON.stringify(ends)}`);
  }
});

test("a scarf lies down the back, stirs with the walking, flies in a wind and comes to rest", async () => {
  const { createPerson, FIGURES } = await import("../site/src/draw/people.js"), { air } = await import("../site/src/draw/lead.js");
  const p = createPerson(FIGURES.coat, { material: new THREE.MeshBasicMaterial(), casts: { add: (m) => m }, ground: () => 0 }), behind = () => { const { tail } = p.things.tail, a = tail.hang.point(0), b = tail.hang.point(6); return a[2] - b[2]; };
  p.place(0, 0, 0);
  air.fill(0);
  const go = (seconds, want) => { for (let i = 0; i < seconds * 60; i++) { p.move(1 / 60, want); assert.ok(p.body.bones.every(Number.isFinite)); } };
  go(5, { to: [0, -20] });
  assert.ok(behind() > 0.35, `walking, it hangs ${behind().toFixed(2)} m down`);
  go(4, { to: [p.at[0], p.at[2]] });
  assert.ok(behind() > 0.45, `standing, it hangs ${behind().toFixed(2)} m down`);
  air[1] = 6; // from behind, for somebody who looks north
  go(3, { to: [p.at[0], p.at[2]] });
  assert.ok(behind() < 0.4, `in the wind, it hangs ${behind().toFixed(2)} m down`);
  air.fill(0);
});

test("a real dog's lead lets out as the dog goes off, is taken in when it comes back, and is clear of its feet", async () => {
  const { Lead } = await import("../site/src/draw/lead.js"), one = new Lead({ long: 2 }), hand = [0, 0.85, 0], far = (t) => (t < 3 ? 1 : t < 5 ? 1 + 0.4 * (t - 3) : t < 7 ? 1.8 - 0.4 * (t - 5) : 1);
  one.where = { floor: () => 0, kind: () => "path", blocks: () => [] };
  for (let f = 1; f <= 14 * 30; f++) {
    const t = f / 30, neck = [0, 0.5, -far(t)];
    one.move(hand, 0, 1 / 30, { other: neck, worn: true });
    if (t < 1) continue;
    const p = Array.from({ length: 23 }, (_, i) => one.hang.point(i)), low = Math.min(...p.map(([, , z]) => z)), along = p.reduce((sum, q, i) => (i ? sum + Math.hypot(...q.map((v, k) => v - p[i - 1][k])) : 0), 0), straight = Math.hypot(0.35, far(t));
    assert.ok(low > 0.08, `at ${t.toFixed(1)} it is ${low.toFixed(2)} from the ground`);
    assert.ok(along < one.out * 1.03 && along > straight * 0.99 && along < 2.06, `at ${t.toFixed(1)}: ${along.toFixed(2)} for ${straight.toFixed(2)}`);
  }
  assert.ok(one.hang.asleep, "and it comes to rest");
});
