import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { cafeOf, standing, eveningOut, outside, heardFrom, story, FRIENDS, NOD, SPEAKER } from "../site/src/sim/friends.js";
import { heightAt, SOLID, fenced } from "../site/src/sim/world.js";
import { sunDay } from "../site/src/sim/sun.js";
import { createAfternoon } from "../site/src/sim/afternoon.js";

const park = loadPlace("park"), catford = loadPlace("catford");

test("four friends and a speaker have room outside a cafe, and the park has none", () => {
  assert.equal(standing(park), null);
  const there = standing(catford), { box, people } = there;
  assert.equal(cafeOf(catford).shop.trade, "cafe");
  assert.equal(people.length, FRIENDS.length);
  const step = there.at(0, 1), wall = there.at(0, 0);
  assert.ok(Math.abs(Math.hypot(step.x - wall.x, step.y - wall.y) - 1) < 1e-9);
  // The scan has the awning and the sill in it for the first two metres.
  for (const [i, p] of people.entries()) if (FRIENDS[i].out > 2.2) assert.ok(heightAt(catford, p.x, p.y, SOLID) - heightAt(catford, p.x, p.y) < 0.5, p.id);
  for (const p of people) { assert.ok(!fenced(catford, p.x, p.y, 0.4), p.id); for (const o of [box, ...people]) if (o !== p) assert.ok(Math.hypot(o.x - p.x, o.y - p.y) > 0.7, `${p.id} has no room`); }
  assert.ok(SPEAKER.out > 0.4);
  // Whoever sits nearest to it across the road can see the lights, and nobody's back.
  const near = catford.seats.reduce((a, s) => (Math.hypot(s.x - box.x, s.y - box.y) < Math.hypot(a.x - box.x, a.y - box.y) ? s : a)), long = Math.hypot(box.x - near.x, box.y - near.y);
  for (const p of people) assert.ok(Math.abs((box.x - near.x) * (p.y - near.y) - (box.y - near.y) * (p.x - near.x)) / long > 0.6, `${p.id} is in the way`);
});

test("they are out most evenings, later at the end of the week, and stay in when it pours or freezes", () => {
  let out = 0;
  for (let d = 1; d <= 28; d++) {
    const date = { y: 2026, m: 10, d }, { sunset } = sunDay(catford, date), evening = eveningOut(date, sunset), late = [5, 6].includes(new Date(Date.UTC(2026, 9, d)).getUTCDay());
    assert.deepEqual(evening, eveningOut(date, sunset));
    if (!evening) { assert.ok(!late); continue; }
    out++;
    assert.ok(evening.from >= sunset + 35 && evening.till - evening.from > 120);
    assert.equal(evening.till >= 1500, late);
    const { from, till } = evening;
    assert.deepEqual([from - 1, from, till - 1, till, till + 24, till + 25].map((t) => outside(evening, t)), [null, "music", "music", "goodbyes", "goodbyes", null]);
    assert.equal(outside(evening, from + 10, { rain: 3, temp: 10 }), null);
    assert.equal(outside(evening, from + 10, { rain: 0, temp: 0 }), null);
  }
  assert.ok(out > 18 && out < 28);
  const friday = { y: 2026, m: 10, d: 2 }, under = (sky) => createAfternoon(catford, friday, sky && { sky: { sky: { at: () => sky }, date: friday } }), { sunset } = under();
  assert.equal(outside(eveningOut(friday, sunset), 1300, under().air(1300)), "music", "with no weather known");
  assert.equal(outside(eveningOut(friday, sunset), 1300, under({ temp: 9, rain: 4 }).air(1300)), null);
  const june = eveningOut({ y: 2026, m: 6, d: 20 }, sunDay(catford, { y: 2026, m: 6, d: 20 }).sunset);
  assert.ok(june.till - june.from > 90);
});

test("it can be nodded to from a bench or two, and a building takes the edge off it", () => {
  const { box } = standing(catford), far = catford.seats.map((s) => heardFrom(catford, box, s.x, s.y));
  assert.ok(far.some((d) => d < NOD) && far.filter((d) => d < NOD).length < 6);
  assert.ok(far.some((d, i) => d < Infinity && d > 1.5 * Math.hypot(catford.seats[i].x - box.x, catford.seats[i].y - box.y)));
  assert.ok(far.filter((d) => d === Infinity).length > catford.seats.length / 2);
});

test("a story is told, laughed at, and followed by another", () => {
  const seen = new Set();
  let last = story(0);
  for (let t = 0; t < 120; t += 0.25) { const now = story(t); seen.add(now.is); assert.ok(now.left > 0 && now.since >= 0); if (now.is === "laughs") assert.notEqual(last.is, "thinks"); last = now; }
  assert.deepEqual([...seen].sort(), ["laughs", "tells", "thinks"]);
});
