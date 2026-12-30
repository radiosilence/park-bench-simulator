import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { createAfternoon } from "../site/src/sim/afternoon.js";
import { about, createRota, createVisit, greets, regular, regularOf, OTHERS, REGULARS, SITTERS } from "../site/src/sim/regulars.js";
import { planDay, keeps, KNOWS } from "../site/src/sim/plan.js";
import { createRound } from "../site/src/sim/round.js";
import { NEIGHBOURS } from "../site/src/sim/taste.js";
import { findWays } from "../site/src/sim/ways.js";
import { crosses } from "../site/src/sim/gates.js";
import { fenced, heightAt, SOLID } from "../site/src/sim/world.js";
import { createTalk } from "../site/src/regulartalk.js";
import { comesBy, REGULARS as WORDS } from "../site/src/regularwords.js";
import { STRANGERS } from "../site/src/words.js";

const catford = loadPlace("catford"), ids = REGULARS.map((r) => r.id);
const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i * 3))).map((d) => ({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }));

test("somebody is out at any hour of the day, and not everybody every day", () => {
  let empty = 0, all = 0;
  for (const date of days) for (let t = 9 * 60; t < 17 * 60; t += 30) { const n = about(date, t).length; all++; if (!n) empty++; }
  assert.ok(empty / all < 0.02, `nobody at all ${((100 * empty) / all).toFixed(1)}% of the time`);
  for (const { id, days: share, hours } of REGULARS) { const out = days.filter((date) => about(date, hours[0][0] + 5).includes(id)).length / days.length; assert.ok(Math.abs(out - share) < 0.15, `${id} is out on ${out} of days`); }
  assert.deepEqual(about(days[4], 700), about(days[4], 700));
  assert.ok(days.every((date) => !about(date, 16 * 60, { road: false }).includes("mags")), "there is nothing to conduct where there is no road");
});

test("everybody who is out has a turn before anybody but the Phils has another", () => {
  const date = days.find((d) => about(d, 15 * 60).length > 4), out = about(date, 15 * 60);
  const rota = createRota(date), first = [];
  while (new Set(first).size < out.length) { const id = rota.next(15 * 60, { road: true }); assert.ok(id === "phils" || !first.includes(id), `${id} is back already`); first.push(id); assert.ok(first.length < 60); }
  assert.ok(out.length > 1 && !createRota(date).next(15 * 60, { road: true, busy: out }));
});

test("a downpour keeps some of them in, and not all", () => {
  const met = (rain) => { const out = new Set(); for (const date of days) { const rota = createRota(date); for (let i = 0; i < 12; i++) out.add(rota.next(15 * 60, { road: true, rain })); } out.delete(null); return out; };
  assert.equal(met(1).size, REGULARS.length);
  assert.ok(met(8).size > 3 && !met(8).has("doreen"), "the book would get wet");
});

/** Runs somebody's visit in twelfths of a second, and gives what began and when. */
function visit(id, sees = () => ({})) {
  const v = createVisit(id), began = [];
  let t = 0;
  while (v.doing !== "goes") { const { event } = v.step(1 / 12, sees(t)); if (event) began.push([event, t]); assert.ok((t += 1 / 12) < 240, `${id} never leaves`); }
  return { began, t };
}
test("each does what they came to do, notices what you do once, and goes", () => {
  for (const { id, errand, sees } of REGULARS) {
    assert.deepEqual(visit(id).began.map(([e]) => e), [...new Set(errand.map(([d]) => d))]);
    const busy = visit(id, (t) => ({ rain: 2, can: true, crow: "len", music: { loud: 2 } })).began, all = busy.map(([e]) => e);
    assert.equal(all[0], errand[0][0], `${id} is introduced first`);
    for (const what of Object.keys(sees)) assert.equal(all.filter((e) => e === what).length, 1, `${id} and the ${what}`);
    assert.ok(busy.every(([e, t]) => !sees[e] || t > 3.9));
  }
  assert.ok(!visit("doreen", () => ({ crow: "maureen" })).began.some(([e]) => e === "crow"), "it is Len who owes her money");
  assert.ok(visit("mags", (t) => ({ music: t < 10 ? { loud: 2 } : null })).t < 60, "a tune that stops is not conducted");
  assert.ok(!visit("perry", () => ({ rain: 0.05 })).began.some(([e]) => e === "rain"), "a spot of rain is not weather");
  const far = createVisit("tony");
  for (let i = 0; i < 100; i++) assert.equal(far.step(1, { there: false, can: true }).doing, "comes");
});

test("there are words for everything they do, short enough to be read", () => {
  const lines = [], say = (words) => { for (const w of [words].flat(3)) { if (typeof w === "function") for (let n = 0; n < 60; n++) lines.push(w(n)); else if (typeof w === "object") say(Object.values(w)); else lines.push(w); } };
  assert.deepEqual(Object.keys(WORDS), ids);
  for (const { id, sees, sits } of REGULARS) {
    const all = WORDS[id];
    assert.ok(all.first.includes(regular[id].name.replace("The Phils", "Phil")) && all.again.length > 3);
    for (const what of Object.keys(sees)) assert.ok(all[what], `${id} says nothing of the ${what}`);
    if (sits) { for (const how of ["new", "again", "refused"]) assert.ok(all.asks[how]); assert.ok(all.sits && all.no && all.leaves && all.beside.chat.length === 3 && all.beside.rain && all.beside.can && all.beside.crow && all.beside.nods); }
    say(all);
  }
  for (const line of lines) { assert.ok(typeof line === "string" && line.length > 8 && line.length < 150, line); assert.ok(!/undefined|NaN|['"]\w+['"]\s/.test(line), line); }
  assert.equal(STRANGERS.length, OTHERS + SITTERS.length);
  assert.equal(NEIGHBOURS.length, STRANGERS.length);
});

test("in Catford the regulars ask to sit down, and nothing else about the day changes", () => {
  let asked = 0;
  for (const date of days.slice(40, 80)) {
    const afternoon = createAfternoon(catford, date), plan = planDay(afternoon), park = planDay({ ...afternoon, world: { ...catford, place: "park" } });
    assert.deepEqual(plan, planDay(afternoon));
    assert.deepEqual({ ...plan, callers: plan.callers.slice(0, 4).map(({ who, ...c }) => c) }, { ...park, callers: park.callers.slice(0, 4).map(({ who, ...c }) => c) });
    assert.ok(park.callers.every((c) => c.who < OTHERS));
    const known = plan.callers.filter((c) => c.type === "stranger" && regularOf(c.who));
    assert.equal(new Set(known.map((c) => c.who)).size, known.length, "nobody asks twice");
    for (const c of known) assert.ok(about(date, c.t).includes(regularOf(c.who)));
    asked += known.length;
  }
  assert.ok(asked > 30, `${asked} times`);
});

test("they remember who budged up, and who was sorry", () => {
  let kept = {};
  const talk = createTalk(() => structuredClone(kept), (saved) => { kept = saved; }), tony = OTHERS + SITTERS.indexOf("tony");
  assert.equal(talk.asks(0), null);
  assert.equal(talk.asks(tony), WORDS.tony.asks.new);
  assert.equal(talk.answered(tony, false), WORDS.tony.no);
  assert.equal(talk.asks(tony), WORDS.tony.asks.refused);
  assert.equal(talk.answered(tony, true), WORDS.tony.sits);
  assert.equal(greets(kept, "tony"), "again");
  assert.equal(talk.answered(2, true), null);
  assert.deepEqual(Object.keys(kept), ["tony"]);
});

test("what they do is told when there is room, once, and forgotten when it is over", () => {
  let kept = {}, room = false;
  const talk = createTalk(() => kept, (saved) => { kept = saved; }), run = (seconds, events = [], about = {}) => { const said = []; for (let t = 0; t < seconds; t += 0.1) { const w = talk.step(0.1, t ? [] : events, about, () => room); if (w) said.push(w); } return said; };
  assert.deepEqual(run(3, [{ id: "mags", what: "conducts", first: true }]), []);
  room = true;
  assert.deepEqual(run(3), [WORDS.mags.first]);
  assert.deepEqual(run(3, [{ id: "mags", what: "music" }]), [WORDS.mags.music]);
  assert.deepEqual(run(3, [{ id: "dennis", what: "stares" }]), [], "there is nothing to say about that");
  assert.deepEqual(run(3, [{ id: "mags", what: "conducts", first: true }]), [WORDS.mags.again[0]]);
  assert.equal(comesBy("mags", 3, true), WORDS.mags.christmas);
  assert.equal(comesBy("tony", 0, true), WORDS.tony.first, "who has nothing to say about it");
  assert.equal(kept.mags.s, 2);
  room = false;
  run(9, [{ id: "perry", what: "can" }]);
  room = true;
  assert.deepEqual(run(3), [], "a toast is not news a while after");
  const { beside } = WORDS.doreen, who = OTHERS + SITTERS.indexOf("doreen");
  assert.deepEqual(run(70, [], { who }), beside.chat);
  assert.deepEqual(run(10, [], { who, can: true, crow: true, rain: true }), [beside.can, beside.rain, beside.crow]);
});

test("whoever you have sat with is on a bench that keeps its sun, and budges up for you", () => {
  let sat = 0;
  for (const [y, m, d] of [[2026, 4, 2], [2026, 7, 3], [2026, 9, 14], [2026, 12, 30]]) {
    const afternoon = createAfternoon(catford, { y, m, d }), name = "catford", alone = planDay(afternoon, { name }), plan = planDay(afternoon, { name, known: SITTERS });
    assert.deepEqual({ ...plan, sitters: [] }, alone, "it is the same afternoon otherwise, and nobody is out whom you have not met");
    const held = [...plan.naps.flat(), ...plan.sitters];
    for (const one of plan.sitters) {
      sat++;
      assert.ok(one.to - one.from >= 20 && one.to <= afternoon.sunset && one.seat !== plan.seat);
      for (let t = one.from; t < one.to; t++) assert.ok(keeps(afternoon, one.seat, t) >= KNOWS && about(afternoon.date, t).includes(regularOf(one.who)));
      for (const other of held) assert.ok(other === one || other.seat !== one.seat || other.to <= one.from || other.from >= one.to, "one to a bench");
      for (const c of plan.callers) assert.ok(c.type !== "stranger" || c.who !== one.who || one.to < c.t, "nobody asks to sit with you from another bench");
    }
    const round = createRound(afternoon, plan), one = round.sitters()[0];
    if (!one || !round.knows(one.seat) || round.state.t + afternoon.walk(plan.seat, one.seat) >= one.to) continue;
    round.walkTo(one.seat);
    assert.equal(round.state.company.who, one.who);
    assert.equal(round.state.end, 1 - one.end);
    assert.equal(round.state.shared, 1);
    round.walkTo(plan.seat);
    assert.equal(round.sitter(one.seat), null, "they have gone home after that");
  }
  assert.ok(sat > 4);
});

test("there is a way to nearly every bench on foot, clear of walls, railings and other benches", () => {
  const free = (x, y) => x > 2 && y > 2 && x < catford.w - 2 && y < catford.h - 2 && heightAt(catford, x, y, SOLID) - heightAt(catford, x, y) < 0.45 && !fenced(catford, x, y, 0.45);
  let reached = 0, inside = 0;
  for (const seat of catford.seats) {
    const parted = (x, y) => crosses(catford, [seat.x, seat.y], [x, y]), found = findWays(seat, free, { others: catford.seats, parted });
    if (!found) continue;
    reached++;
    if (!parted(...found.place)) inside++;
    const far = ([x, y]) => Math.hypot(x - seat.x, y - seat.y);
    assert.ok(far(found.place) > 2 && far(found.place) < 10);
    for (const { points } of found.ways) {
      assert.ok(far(points.at(-1)) > 9, "it starts out of sight");
      points.forEach((p, i) => { assert.ok(free(...p), "and over clear ground"); assert.ok(!i || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) < 1.6); });
      assert.ok(points.every((p) => catford.seats.every((s) => Math.hypot(s.x - p[0], s.y - p[1]) > 0.7)), "and through nobody's bench");
    }
  }
  assert.ok(inside / reached > 0.95, "on the bench's side of the railings");
  assert.ok(reached / catford.seats.length > 0.9, `${reached} of ${catford.seats.length}`);
});
