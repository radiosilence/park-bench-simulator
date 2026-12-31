import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { nearestTwo, streetOf } from "./street.mjs";
import { bankHoliday, createTimetable, kindOf, pack, unpack } from "../site/src/sim/buses.js";

const world = loadPlace("catford"), { stops, routes } = world.buses, at = (h, m = 0) => h * 60 + m, day = (y, m, d) => ({ y, m, d });
const HOSPITAL = stops.findIndex((s) => s.letter === "HH"), CENTRE = stops.findIndex((s) => s.letter === "D");

test("a list of minutes comes back as it was packed, whatever the gaps", () => {
  for (const list of [[5], [0, 0, 1, 61, 122, 183, 400, 1500], [282, 290, 350, 351, 412]]) assert.deepEqual(unpack(pack(list)), list);
});

test("every day has the right kind of timetable, and Christmas Day has none", () => {
  for (const [date, kind] of [[day(2026, 11, 18), "m"], [day(2026, 11, 20), "f"], [day(2026, 11, 21), "s"], [day(2026, 11, 22), "u"], [day(2026, 12, 30), "n"], [day(2026, 8, 7), "g"], [day(2026, 12, 25), null], [day(2026, 12, 28), "u"], [day(2027, 3, 29), "u"]]) assert.equal(kindOf(date), kind, JSON.stringify(date));
  for (const date of [day(2026, 1, 1), day(2026, 4, 3), day(2026, 4, 6), day(2026, 5, 4), day(2026, 5, 25), day(2026, 8, 31), day(2026, 12, 25), day(2022, 1, 3), day(2027, 12, 27), day(2027, 12, 28)]) assert.ok(bankHoliday(date), JSON.stringify(date));
  for (const date of [day(2026, 4, 13), day(2026, 5, 11), day(2026, 8, 24), day(2026, 12, 24)]) assert.ok(!bankHoliday(date), JSON.stringify(date));
  const eve = createTimetable(world.buses, day(2026, 12, 24)), christmas = createTimetable(world.buses, day(2026, 12, 25));
  assert.ok(eve.between(1380, 1440).length && !eve.between(1440, 2880).length, "nor any after midnight");
  assert.equal(christmas.between(0, 1440).length, 0);
  assert.equal(christmas.next(HOSPITAL, at(12)).length, 0);
});

test("the stops have the routes that call there, and the night buses run at night", () => {
  const table = createTimetable(world.buses, day(2026, 11, 18));
  assert.deepEqual(table.calling(HOSPITAL), ["47", "54", "75", "136", "185", "199", "208", "N136", "N199"]);
  assert.ok(!table.calling(CENTRE).includes("185"), "it turns off for Forest Hill before that");
  const night = table.next(HOSPITAL, at(26, 30), 12).map(({ route }) => route.number);
  assert.ok(night.includes("N136") && night.includes("N199") && night.includes("47") && !night.includes("54"), night.join());
  for (const { route, at: due } of table.next(HOSPITAL, at(8), 6)) assert.ok(route.way === 0 && due >= at(8) && due < at(8, 12));
});

/** Real time from `from` for `minutes`, and what the clock and each bus said when it came to a stop. */
function run(street, from, minutes, each = () => {}) {
  const { roads } = street, calls = [], stood = new Map(), T = 1 / 12;
  let t = from, least = 99;
  roads.clock(t); roads.advance(0);
  const first = new Set(roads.pool.filter((v) => v.at !== null).map((v) => `${v.journey.id} ${v.next}`));
  for (let i = 0; i < minutes * 720; i++) {
    roads.clock(t += T / 60); roads.advance(T);
    for (const v of roads.pool) if (v.journey && v.at !== null) { const key = `${v.journey.id} ${v.next}`; if (!stood.has(key)) { if (!first.has(key)) calls.push({ key, v, late: (t - v.journey.at - v.calls[v.next].on) * 60 }); } stood.set(key, t); }
    if (i % 12 === 0) least = Math.min(least, nearestTwo(roads));
    each(t, roads);
  }
  return { calls, stood, least, t };
}

test("every bus of the timetable is there, at its stops in the minutes it gives, and nobody drives into anybody", () => {
  for (const [from, minutes] of [[at(17), 12], [at(25, 50), 12]]) {
    const street = streetOf(world), { calls, stood, least } = run(street, from, minutes), { timetable } = street;
    const inTime = calls.filter(({ late }) => late < 60).length / calls.length;
    assert.ok(calls.length > 5 && inTime > 0.95, `${(inTime * 100).toFixed(0)}% of ${calls.length}`);
    assert.ok(Math.max(...calls.map(({ late }) => late)) < 150, "and none is far behind");
    assert.ok(least > 1, `${least.toFixed(1)} m`);
    // None goes before its minute.
    for (const [key, until] of stood) { const [id, n] = key.split(" "), [route, first] = id.split("/").map(Number); if (until < from + minutes - 0.01) assert.ok(until >= first + routes[route].calls[n][1], key); }
    // Whatever was due at a stop in the first ten minutes has been there.
    for (const { journey } of timetable.next(HOSPITAL, from + 1, 40).filter(({ at: due }) => due < from + minutes - 2)) { const n = routes[journey.route].calls.findIndex(([s]) => s === HOSPITAL); assert.ok(stood.has(`${journey.id} ${n}`), `the ${routes[journey.route].number} of ${journey.at}`); }
  }
});

/** Who on a bench hides what from whom: what is near `seat`, or within 49 degrees of `dir`, is in sight, as in draw/town.js. */
const sight = (seat, dir) => ({ x, y }, reach = Infinity) => { const dx = x - seat.x, dy = y - seat.y, away = Math.hypot(dx, dy); return away > reach || (away > 60 && Math.cos(Math.atan2(dx, dy) - (dir * Math.PI) / 180) < Math.cos(0.85)); };

test("a bus that finds no room when it is due comes in late, and still serves every one of its stops", () => {
  const seat = world.seats[58], date = day(2026, 12, 30);
  for (const [name, nobody] of [["south-south-west", sight(seat, 199)], ["north-west", sight(seat, 315)], ["everywhere", () => false], ["nowhere", () => true]]) {
    const { roads, timetable } = streetOf(world, date), stood = new Map(), T = 1 / 12, from = at(8), to = at(8, 40);
    roads.clock(from, nobody); roads.advance(0);
    for (let i = 1, t; (t = from + (i * T) / 60) < to; i++) {
      // Now and then the page misses a few frames, which is no hurry.
      if (i % 700 < 8) continue;
      roads.clock(t, nobody); roads.advance(T);
      for (const v of roads.pool) if (v.journey && v.at !== null) { const key = `${v.journey.id} ${v.next}`; if (!stood.has(key)) stood.set(key, t); }
    }
    for (const { id, route, at: first } of timetable.between(from + 3, to - 12)) routes[route].calls.forEach(([stop, on], n) => {
      const came = stood.get(`${id} ${n}`), what = `the ${routes[route].number} of ${first - at(8)} past eight at ${stops[stop].letter}, looking ${name}`;
      assert.ok(came !== undefined, `${what} never came`);
      assert.ok(came - first - on < 4, `${what} came ${(came - first - on).toFixed(1)} minutes late`);
    });
  }
});

test("no two vehicles have the same name, whichever lane they are on", () => {
  const { roads } = streetOf(world, day(2026, 12, 30)), all = [...roads.pool, ...roads.lanes.flatMap(({ fleet }) => fleet)];
  assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
});

test("when the clock jumps, forwards or back, every bus is where the timetable has it", () => {
  const { roads, timetable } = streetOf(world);
  for (const t of [at(12), at(12, 5), at(9), at(24, 30)]) {
    roads.clock(t); roads.advance(1 / 60);
    const out = roads.pool.filter((v) => v.journey), due = timetable.between(t - 1, t).filter(({ route }) => routes[route].calls.length > 2);
    for (const journey of due) assert.ok(out.some((v) => v.journey.id === journey.id), `${routes[journey.route].number} at ${t}`);
    assert.ok(nearestTwo(roads) > 1, `${nearestTwo(roads)}`);
  }
});

test("while the clock is hurried buses keep their speed and none is made up, and afterwards they are put right where nobody sees it", () => {
  const { roads, timetable } = streetOf(world), T = 1 / 30, seen = new Map(), real = new Set(timetable.between(0, 2880).map(({ id }) => id));
  const hidden = ({ y }) => y < 700 || y > 1300, plain = ({ y }) => y > 703 && y < 1297;
  let t = at(15);
  const step = (pace) => {
    roads.clock(t += (pace * T) / 60, hidden); roads.advance(T);
    for (const v of roads.pool) {
      const was = seen.get(v), p = v.journey && roads.place(roads.lanes[v.way], v);
      if (p) assert.ok(real.has(v.journey.id));
      if (was && p && was.id === v.journey.id && !(hidden(was) && hidden(p))) assert.ok(Math.hypot(p.x - was.x, p.y - was.y) < 9.6 * T + 0.05, "goes on at its own speed in sight");
      if (was && plain(was)) assert.ok(p && was.id === v.journey.id, "does not vanish in sight");
      if (p && plain(p) && was !== undefined) assert.ok(was && was.id === v.journey.id, "nor turn up in it");
      seen.set(v, p ? { ...p, id: v.journey.id } : null);
    }
  };
  step(1);
  for (let i = 0; i < 40 / T; i++) step(300);
  const buses = roads.pool.filter((v) => v.journey).length;
  assert.ok(buses > 3 && buses < 28, `${buses} buses`);
  for (let i = 0; i < 150 / T; i++) step(1);
  // One whose place was taken by a bus in sight may be missing for longer.
  const due = timetable.next(HOSPITAL, t, 5), out = roads.pool.filter((v) => v.journey);
  assert.ok(due.filter(({ journey }) => out.some((v) => v.journey.id === journey.id)).length >= due.length - 1, "what is due is there again");
  assert.ok(out.filter((v) => v.stray).length <= 1, "and what is not has gone");
  assert.ok(nearestTwo(roads) > 0.5);
});

test("the stops in the map have room round them, and the shelters are the stops they are in the street", () => {
  const { roads, halts } = streetOf(world), drawn = halts.filter((h) => h.drawn);
  assert.ok(drawn.length >= 15, `${drawn.length}`);
  for (const { letter, x, y, flag } of drawn) assert.ok(Math.hypot(flag.x - x, flag.y - y) < 3.5, letter);
  assert.deepEqual(halts.filter((h) => h.shelter).map((h) => h.letter), ["A", "B", "HF", "HH", "HJ", "HP", "HR", "HS", "G", "D"]);
  for (const r of routes) { let last = -1; for (const [stop] of r.calls) { const { s } = halts[stop].at[r.lane]; assert.ok(s > last + 20 && s < roads.lanes[r.lane].length, `${r.number} ${halts[stop].letter}`); last = s; } }
});
