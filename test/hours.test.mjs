import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { awake, closed, isLit, isOpen, LOCKS, frontsOf, lightsOf, lightsAt, packed, PACKED, called } from "../site/src/sim/hours.js";

const world = loadPlace("catford"), fronts = frontsOf(world), lit = (t) => fronts.filter(({ shop }) => isLit(shop, t)).length;

test("the fronts go out one by one, one of them never does, and in the morning they come on again", () => {
  assert.ok(lit(960) > fronts.length * 0.9, `${lit(960)} of ${fronts.length} at four`);
  let last = lit(1140);
  for (let t = 1145; t < 1800; t += 5) { const now = lit(t); assert.ok(now <= last && last - now < 14, `${last - now} at once at ${t}`); last = now; }
  assert.equal(last, 1);
  assert.equal(fronts.find(({ shop }) => isLit(shop, 1700)).shop.trade, "food centre");
  assert.ok(lit(1440 + 510) > 5 && lit(1440 + 510) < lit(1440 + 600));
  for (let t = 0; t < 1440; t += 5) assert.ok(lit(t + 1440) >= lit(t), "what is open on a day is open on the next");
  assert.ok(fronts.every(({ shop }) => shop.hours.always || shop.hours.guess), "a guess is marked as one");
});

test("the picture has every front lit for the same minutes as the rules, and its sign until the door is locked", () => {
  // What the shader does with the number, which has come through a buffer of short floats.
  const shows = (base, t, early = 0) => { const put = base - Math.floor(base + 0.5), n = Math.floor(((put - 0.05) / 0.37) * PACKED.steps + 0.5), shuts = Math.floor(n / 32) * 5 + PACKED.shuts - early, opens = (n % 32) * 15 + PACKED.opens; return (t >= opens && t < shuts) || t - 1440 >= opens || t + 1440 < shuts; };
  for (const { shop } of fronts) if (!shop.hours.always) for (let t = 0; t < 2160; t += 5) { assert.equal(shows(Math.fround(-7 + packed(shop.hours)), t), isLit(shop, t), `${shop.trade} at ${t}`); assert.equal(shows(Math.fround(-8 + packed(shop.hours)), t, LOCKS), isOpen(shop, t), `the sign of ${shop.trade} at ${t}`); }
});

test("the lamps are where somebody sits under them, and a park has none", () => {
  const lamp = lightsOf(world).find(({ kind }) => kind === "lamp");
  assert.ok(lightsAt(world, lamp.x, lamp.y).includes(lamp) && !lightsAt(world, lamp.x + 40, lamp.y).includes(lamp));
  const { x, y, out: [e, n] } = lightsOf(world).find(({ shop }) => shop), before = (d) => lightsAt(world, x + e * d, y + n * d).some(({ shop }) => shop);
  assert.ok(before(3) && !before(12));
  assert.equal(lightsOf(loadPlace("park")).length, 0);
});

test("neighbours shut one after another, each shutter comes down before its lights go out, and by day all are up", () => {
  const shuts = fronts.filter(({ shop }) => shop.hours.shuts);
  for (const a of shuts) for (const b of shuts) if (a !== b && a.shop.trade !== "inn" && Math.hypot(a.x - b.x, a.y - b.y) < 39) assert.notEqual(a.shop.hours.shuts, b.shop.hours.shuts);
  const rollers = fronts.filter(({ shop }) => shop.hours.roller);
  assert.ok(rollers.length > 40 && rollers.length < fronts.length * 0.7, `${rollers.length}`);
  for (const { shop } of rollers) {
    const { opens, shuts: at } = shop.hours;
    assert.equal(closed(shop, 900), 0);
    for (const day of [0, 1440]) { assert.ok(closed(shop, at + day - 1) > 0.5 && closed(shop, at + day - 1) < 1); assert.equal(closed(shop, opens + day + 5), 0); }
    for (let t = 0; t < 2880; t += 5) if (!isLit(shop, t)) assert.equal(closed(shop, t), 1, `${t}`);
  }
});

test("a pub rings for last orders, calls time, and shuts twenty minutes after", () => {
  const { shop } = fronts.find(({ shop }) => shop.room === "pub"), { shuts } = shop.hours;
  assert.deepEqual([-36, -35, -21, -20, -1].map((by) => called(shop, shuts + by)), [null, "last", "last", "time", "time"]);
  for (const t of [shop.hours.opens, 900, shop.hours.opens + 1440]) assert.equal(called(shop, t), null);
  assert.ok(isLit(shop, shuts - 1) && !isLit(shop, shuts));
});

test("windows upstairs come on through the evening, go out from ten, and begin again in the morning", () => {
  assert.ok(awake(960) < awake(1050) && awake(1050) < awake(1170) && awake(1170) > 1);
  for (let t = 1320; t < 1520; t += 10) assert.ok(awake(t + 10) < awake(t));
  assert.ok(awake(1620) < 0.2 && awake(1440 + 420) > 0.4);
  for (let t = 0; t < 2880; t++) assert.ok(Math.abs(awake(t + 1) - awake(t)) < 0.02 && awake(t) > 0.13, `${t}`);
});
