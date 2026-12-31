import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { nearestTwo, streetOf } from "./street.mjs";
import { clearance, FEET, gap, solidsOf, stood } from "../site/src/sim/solid.js";
import { comersOf, FORMS, laid, outAt, worksOn, worldOn } from "../site/src/sim/lived.js";
import { closed, isLit, isOpen, LOCKS } from "../site/src/sim/hours.js";
import { along, linesOf } from "../site/src/sim/strollers.js";

const world = loadPlace("catford"), CALM = { gust: 5, blew: 5, wet: 0, rained: false }, WET = { gust: 9, blew: 9, wet: 0.9, rained: true }, WILD = { gust: 22, blew: 22, wet: 0.9, rained: true };
const plus = ({ y, m, d }, n) => { const at = new Date(Date.UTC(y, m - 1, d + n)); return { y: at.getUTCFullYear(), m: at.getUTCMonth() + 1, d: at.getUTCDate() }; }, FIRST = { y: 2026, m: 12, d: 21 }; // a Monday
const year = Array.from({ length: 400 }, (_, n) => plus(FIRST, n)), out = (date, t, air = CALM) => comersOf(worldOn(world, date)).flatMap((one) => outAt(one, date, t, air).map((form) => ({ one, form }))), count = (list, k) => list.filter(({ form }) => form.startsWith(k)).length;

test("everything that is left out has a size and a form", () => {
  const kinds = new Set(year.flatMap((date) => { const day = worldOn(world, date); return [...day.today.stays, ...comersOf(day)].map(({ k }) => k); }));
  for (const k of kinds) assert.ok(Object.hasOwn(FEET, k), `${k} has no size in FEET of sim/solid.js`);
  for (const k of ["agent", "glove", "notice", "flowers", "mattress", "stickers", "hole", "barrier", "skip", "scaffold", "menu", "bags", "crates", "trolley", "trays", "moped", "umbrella", "pool"]) assert.ok(kinds.has(k), `there is never a ${k}`);
  for (const date of year.slice(0, 14)) for (let t = 0; t < 2000; t += 47) for (const air of [CALM, WET, WILD]) for (const { one, form } of out(date, t, air)) assert.ok(FORMS[one.k](one).includes(form), `${one.k} has no ${form}`);
});

test("nothing that comes and goes is on a line that people walk along, by a bench or in the road", () => {
  const solids = solidsOf(world), mains = world.lines.filter(({ main }) => main);
  for (const one of [...world.lived.comes, ...world.lived.stays]) for (const s of stood(one)) {
    for (const line of linesOf(world)) for (let u = 0; u < line.long; u += 1) { const { x, y } = along(line, u); if (Math.abs(x - s.x) < 2 && Math.abs(y - s.y) < 2) assert.ok(gap(s, x, y)[0] > 0.3, `${one.k} on the way at ${x}, ${y}`); }
    for (const seat of world.seats) assert.ok(gap(s, seat.x, seat.y)[0] > 1.5, `${one.k} at a bench at ${seat.x}, ${seat.y}`);
    assert.ok(clearance(solids, s.x, s.y) > 0.1, `${one.k} in something at ${s.x}, ${s.y}`);
    for (const { p, w } of mains) p.slice(1).forEach((b, i) => assert.ok(gap({ a: p[i], b, r: w / 2 }, s.x, s.y)[0] > 0, `${one.k} in the road at ${s.x}, ${s.y}`));
  }
});

test("the hours, the weather and the day of the week decide what is out", () => {
  const [monday, , , , , , sunday] = year;
  assert.ok(count(out(monday, 13 * 60), "menu") > 8 && count(out(monday, 13 * 60), "menu") > 2 * count(out(monday, 23.5 * 60), "menu"), "the boards go in when the shops shut");
  assert.equal(count(out(monday, 13 * 60, WILD), "menu"), 0, "or when it blows");
  assert.equal(count(out(monday, 14 * 60), "bags"), 0, "no bags in the afternoon");
  assert.ok(count(out(monday, 25 * 60), "bags") > 25, "but after the shops have shut");
  assert.equal(count(out(monday, 24 * 60 + 9 * 60), "bags"), 0, "and gone in the morning");
  assert.equal(count(out(sunday, 25 * 60), "bags"), 0, "nobody comes for them on a Sunday night");
  assert.ok(count(out(monday, 25 * 60), "card") > 5 && count(out(monday, 25 * 60, WET), "card") === 0 && count(out(monday, 25 * 60, WET), "soft") > 5, "rain gets into the card");
  assert.ok(count(out(monday, 27 * 60), "torn") > 0 && count(out(monday, 21 * 60), "torn") === 0, "the fox comes late");
  assert.ok(count(out(monday, 24 * 60 + 340), "trays") + count(out(plus(monday, 1), 340), "trays") > 2, "bread before the shops open");
  assert.ok(count(out(monday, 15 * 60, WILD), "umbrella") > 2 && count(out(monday, 15 * 60), "umbrella") === 0);
  // The small hours are the same whether they are the end of one day or the beginning of the next.
  for (const t of [60, 180, 300]) for (const k of ["bags", "card", "torn"]) assert.equal(count(out(monday, 1440 + t), k), count(out(plus(monday, 1), t), k), `${k} at ${t}`);
  const seen = new Set(year.slice(0, 60).map((date) => JSON.stringify([worldOn(world, date).today.stays.map(({ k, x, y, word }) => [k, x, y, word]), out(date, 1500).map(({ one, form }) => [one.x, form])])));
  assert.equal(seen.size, 60, "no two days are the same");
});

test("a shop shuts in order: the door is locked and the sign goes off, its things come in, the sacks go out, the shutter comes down, and the lights go last", () => {
  const [monday] = year, day = worldOn(world, monday), near = (one) => day.shops.filter((shop) => shop.hours?.shuts === one.shuts && !shop.hours.always).sort((a, b) => Math.hypot(a.wall[0] - one.x, a.wall[1] - one.y) - Math.hypot(b.wall[0] - one.x, b.wall[1] - one.y))[0];
  let seen = 0, rolls = 0;
  for (const one of comersOf(day)) if (!one.always && ["menu", "crates", "bags"].includes(one.k)) {
    const shop = near(one), locks = one.shuts - LOCKS, is = (form, t) => outAt(one, monday, t, CALM).some((f) => f.startsWith(form));
    assert.ok(isOpen(shop, locks - 1) && !isOpen(shop, locks) && isLit(shop, locks));
    if (one.k !== "bags") { for (let t = locks; t < one.shuts + 60; t++) assert.ok(!is(one.k, t), `${one.k} is still out at ${t}`); continue; }
    if (!is("bags", one.shuts + 1)) continue;
    let t = locks; while (!is("bags", t)) t++;
    assert.ok(t > locks && t <= one.shuts - 5 && isLit(shop, t) && closed(shop, t + 1.5) === 0, `the sacks at ${t} and the lights until ${one.shuts}`);
    seen++;
    if (shop.hours.roller) { rolls++; assert.ok(closed(shop, one.shuts - 1) > 0.5 && !isLit(shop, one.shuts)); }
  }
  assert.ok(seen > 20 && rolls > 8, `${seen} and ${rolls}`);
});

test("a day is made once, and is the same for everybody", () => {
  const day = worldOn(world, FIRST), told = JSON.stringify(day.today);
  assert.equal(worldOn(world, { ...FIRST }), day);
  worldOn(world, plus(FIRST, 1));
  assert.equal(JSON.stringify(worldOn(world, FIRST).today), told);
  const park = loadPlace("park");
  assert.equal(worldOn(park, FIRST), park);
});

test("there are works for some days at a time, one at the most, and everybody goes round them", () => {
  const { works: sites } = world.lived, spells = [];
  for (const date of year) { const w = worksOn(sites, date), name = w && `${w.kind} ${w.x}`; if (name !== spells.at(-1)?.name) spells.push({ name, days: 1, date }); else spells.at(-1).days++; }
  assert.ok(spells.slice(1, -1).every(({ name, days }) => days >= (name ? 8 : 1)), "none is gone in a day or two");
  assert.deepEqual(new Set(spells.map(({ name }) => name?.split(" ")[0])), new Set([undefined, "hole", "skip", "trench", "scaffold"]));
  const names = spells.filter(({ name }) => name).map(({ name }) => name.split(" ")[1]);
  assert.ok(names.every((name, i) => name !== names[i - 1]), "nor is it in the same place twice running");
  const looked = new Set();
  for (const { name, date } of spells) if (name && !looked.has(name)) {
    looked.add(name);
    const day = worldOn(world, date), solids = solidsOf(day), things = laid(day.today.works);
    for (const line of linesOf(day)) for (let u = 0; u < line.long; u += 0.5) { const { x, y } = along(line, u); if (things.some((o) => Math.hypot(o.x - x, o.y - y) < 12)) assert.ok(clearance(solids, x, y) > 0.2, `${name}: somebody walks into it at ${x}, ${y}`); }
  }
});

/** The room there is between a vehicle at a place and whatever stands about. */
function spare(p, v, shapes) {
  const body = { x: p.x, y: p.y, f: (p.yaw * 180) / Math.PI, w: v.bus ? 2.54 : 1.86, d: v.bus ? 10.4 : 4.2 };
  return Math.min(99, ...shapes.flatMap((s) => (s.r ? [[s.x, s.y]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => { const t = (s.f * Math.PI) / 180, a = (u * s.w) / 2, c = (w * s.d) / 2; return [s.x + Math.cos(t) * a + Math.sin(t) * c, s.y - Math.sin(t) * a + Math.cos(t) * c]; })).map(([x, y]) => gap(body, x, y)[0] - (s.r ?? 0))));
}

test("the traffic goes round a hole in the road, and no bus misses a stop for it", () => {
  const kinds = new Set();
  for (const date of year) {
    const works = worksOn(world.lived.works, date);
    if (!works?.road || kinds.has(works.x)) continue;
    kinds.add(works.x);
    const day = worldOn(world, date), { roads, halts } = streetOf(day, date), plain = streetOf(world, date), shapes = laid(works).flatMap(stood), met = new Set(), served = (r) => r.timetable.routes.map(({ calls }) => calls.map(([stop]) => stop));
    assert.deepEqual(served({ timetable: streetOf(day, date).timetable }), served(plain));
    halts.forEach((halt, i) => assert.ok(Math.hypot(halt.x - plain.halts[i].x, halt.y - plain.halts[i].y) < 0.05, "a stop has moved"));
    roads.clock(16 * 60);
    let by = 0, least = 99, room = 99;
    for (let i = 0; i < 5 * 60 * 12; i++) {
      roads.clock(16 * 60 + i / 720); roads.advance(1 / 12);
      least = Math.min(least, nearestTwo(roads));
      for (const lane of roads.lanes) for (const v of lane.traffic) {
        const p = roads.place(lane, v);
        if (Math.hypot(p.x - works.x, p.y - works.y) > 20) continue;
        by++; met.add(v.id);
        room = Math.min(room, spare(p, v, shapes));
      }
    }
    assert.ok(by > 100 && met.size > 12, `${met.size} went by`);
    assert.ok(room > 0.15, `${works.kind} at ${works.x}, ${works.y}: ${room.toFixed(2)} m to spare`);
    assert.ok(least > 0, "nobody drives into anybody");
  }
  assert.equal(kinds.size, world.lived.works.filter(({ road }) => road).length);
});

test("the traffic still gets by the works while people go over the road on either side of them", () => {
  const seen = new Set();
  for (const date of year) {
    const works = worksOn(world.lived.works, date);
    if (!works?.road || seen.has(works.x)) continue;
    seen.add(works.x);
    const { roads } = streetOf(worldOn(world, date), date), { signals } = roads, shapes = laid(works).flatMap(stood), met = new Set(), [stripes] = world.crossings, mid = ({ a, b }) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const ends = [{ ...stripes }, ...signals.sites.filter((s) => s.asks).map((site) => ({ ...site.walks[0], site }))].map((way) => ({ ...way, waits: { x: way.a[0] - (way.b[0] - way.a[0]) * 0.07, y: way.a[1] - (way.b[1] - way.a[1]) * 0.07, waits: true } }));
    const over = roads.lanes.map((lane) => { const c = roads.along(lane, ...mid(stripes)); return c && Math.abs(c.left) < 5 ? c.s - stripes.wide / 2 : null; }), was = new Map();
    let room = 99, least = 99, during = 0, stopped = 0, went = 0;
    for (let i = 0; i < 6 * 60 * 12; i++) {
      // For the first 15 seconds of every 40 there is somebody at each of the crossings.
      const t = i / 12, used = t % 40 < 15;
      roads.meet(used ? ends.map((way) => way.waits) : []);
      roads.clock(16 * 60 + t / 60); roads.advance(1 / 12);
      least = Math.min(least, nearestTwo(roads));
      roads.lanes.forEach((lane, n) => lane.traffic.forEach((v) => {
        const p = roads.place(lane, v), nose = v.s + (v.bus ? 5.3 : 2.1), left = over[n] - nose;
        // One whose front was over the stripes already goes on, and no other does.
        if (over[n] !== null && used) { if (was.get(v) < over[n] && left <= 0 && t % 40 > 5) went++; if (v.speed < 0.1 && left > 0 && left < 4) stopped++; }
        was.set(v, nose);
        if (Math.hypot(p.x - works.x, p.y - works.y) > 20) return;
        met.add(v.id); if (used && v.speed > 1) during++;
        room = Math.min(room, spare(p, v, shapes));
      }));
    }
    assert.ok(met.size > 10 && during > 50, `${met.size} went by, for ${during} ticks while a crossing was in use`);
    assert.ok(stopped > 0 && went === 0, `${went} went over the stripes in front of somebody`);
    assert.ok(room > 0.15, `${works.kind} at ${works.x}, ${works.y}: ${room.toFixed(2)} m to spare`);
    assert.ok(least > 0, `nobody drives into anybody: ${least.toFixed(2)}`);
  }
  assert.equal(seen.size, world.lived.works.filter(({ road }) => road).length);
});
