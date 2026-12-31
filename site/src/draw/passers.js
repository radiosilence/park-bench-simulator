import { createPerson } from "./people.js";
import { createUmbrellas } from "./umbrellas.js";
import { clearance, roomFor, solidsOf } from "../sim/solid.js";
import { closed, isOpen } from "../sim/hours.js";
import { PACE } from "../sim/signals.js";
import { along, doorsOf, gait, keepOut, linesOf, stroll } from "../sim/strollers.js";

export const WALKERS = 12; // the most that there are
const RAIN = 3; // how many are about at the most in the wet
const AROUND = 75, NEAR = 120, FAR = 300, SPARE = 4, ROOM = 0.3; // metres to either side that they are spread over at first, within which there are as many as the hour has, and from which anybody comes; how many more there may be beyond that, and how much room each needs
const SHOPS = 0.05, WAITS = 1.1; // how many of those who pass an open door go in at it, and metres from it within which nobody else may be
const SHADOW = 24; // metres within which somebody out of view may still throw a shadow into it

const BROLLIES = [["#33424e", "#3d4d5a"], ["#7a3f55", "#8a4c62"], ["#3f6a68", "#4b7a77"], ["#d9b04a", "#c99d3a"]]; // the umbrellas that every other one has, in two shades each

const CROSSES = 0.4, AGAIN = 40, TIRED = 70, KERB = 0.75; // how many of those who come by a crossing go over it, seconds before one of them does so again and until one has had enough of waiting, and how far from the road they wait

/** Every way over the road from either end: from `p` to `q`, with the site and the walk of sim/signals.js where it has lights. */
const waysOf = ({ crossings = [] }, { signals }) => [...signals.sites.flatMap((site) => site.walks.map((walk) => ({ site, walk, a: walk.a, b: walk.b }))), ...crossings].flatMap(({ a, b, ...more }) => [{ ...more, p: a, q: b }, { ...more, p: b, q: a }]).map((way) => { const l = Math.hypot(way.q[0] - way.p[0], way.q[1] - way.p[1]); return { ...way, long: l, dx: (way.q[0] - way.p[0]) / l, dy: (way.q[1] - way.p[1]) / l }; });

/**
 * People who are only going somewhere, up and down the footways of the high street, in the clothes of `looks`. They come out of shops and go into them, or
 * turn up where `sight` hides it. Some of them go over the road where there is a crossing, once they are let.
 */
export function createPassers({ world, traffic, material, casts, group, ground, looks, calm, sight }) {
  const { signals } = traffic, lines = linesOf(world), solids = solidsOf(world), room = (x, y) => roomFor(solids, x, y, ROOM), clear = (x, y) => clearance(solids, x, y), all = [], every = waysOf(world, traffic);
  /** The other half of a way that ends on an island, and those that end where people walk. */
  const rest = (way) => every.find((w) => w.site && w.walk !== way.walk && Math.hypot(w.p[0] - way.q[0], w.p[1] - way.q[1]) < 8 && Math.hypot(w.q[0] - way.p[0], w.q[1] - way.p[1]) > 8), lands = ({ q: [x, y] }) => lines.some(({ p }) => p.some(([u, v]) => Math.hypot(u - x, v - y) < 5)), ways = every.filter((way) => lands(way) || (rest(way) && lands(rest(way))));
  if (!lines.length) return { shapes: [], about: [], move() {} };
  const doors = doorsOf(world, lines, solids), spot = (one) => along(one.line, one.u, one.aside), out = () => all.filter((one) => one.on);
  const metres = (one, at) => Math.hypot(one.p.at[0] - at.x, -one.p.at[2] - at.y), alone = (x, y, but = null) => out().every((o) => o === but || metres(o, { x, y }) > 6);
  let nearby = null, due = 0, weather = {};
  const umbrellas = createUmbrellas({ material, casts, calm, sky: () => weather, of: (look) => { const n = looks.indexOf(look); return n % 2 ? null : BROLLIES[(n / 2) % BROLLIES.length]; } });
  const goes = (one, dt, want) => { const { p } = one; p.move(dt, umbrellas.want(p, one.door ? { ...want, folds: true } : want)); if (one.fresh) { umbrellas.set(p, !one.door); one.fresh = false; } umbrellas.follow(p, dt); };
  /** Puts somebody on a line from `least` to `most` metres off, out of the way of the rest and where nobody sees it, or leaves them out for now. */
  function put(one, at, least, most, unseen = true) {
    for (let tries = 0; tries < 14; tries++) {
      const line = lines[Math.floor(Math.random() * lines.length)];
      Object.assign(one, { line, u: Math.random() * line.long, dir: Math.random() < 0.5 ? 1 : -1, aside: 0, stood: 0, door: null, over: null, by: null, rests: Math.random() * AGAIN });
      const q = spot(one), d = Math.hypot(q.x - at.x, q.y - at.y);
      if (d < least || d > most || !room(q.x, q.y) || (unseen && !sight.hides(q.x, q.y)) || !alone(q.x, q.y)) continue;
      one.on = one.fresh = true;
      one.p.place(q.x, -q.y, Math.atan2(q.dx * one.dir, q.dy * one.dir));
      return true;
    }
    return false;
  }
  const opens = ({ shop }, hour) => isOpen(shop, hour) && closed(shop, hour) < 0.1;
  /** Has somebody come out of a shop that is open, if there is one near by. */
  function leaveShop(one, at, hour, about) {
    const near = doors.filter((d) => { const far = Math.hypot(d.step[0] - at.x, d.step[1] - at.y); return far > 5 && far < NEAR - 20 && opens(d, hour) && alone(...d.step) && about.every((o) => Math.hypot(o.x - d.step[0], o.y - d.step[1]) > WAITS + 1); });
    if (!near.length) return;
    const door = near[Math.floor(Math.random() * near.length)], [x, y] = door.inside, [u, v] = door.step;
    Object.assign(one, { on: true, fresh: true, line: door.line, u: door.u, dir: Math.random() < 0.5 ? 1 : -1, aside: 0, stood: 0, door, inwards: false, past: false, over: null, by: null, rests: AGAIN });
    one.p.place(x, -y, Math.atan2(u - x, v - y));
  }
  /** Whether somebody may set out over the road now. */
  function allowed({ site, walk, p, q }) {
    if (site) { const { man, left } = signals.walk(site, walk); return man === "green" && left > walk.long / PACE - 0.5; }
    return traffic.lanes.every((lane) => lane.traffic.every(({ shown, speed }) => !shown || speed < 0.4 || Math.hypot(shown.x - (p[0] + q[0]) / 2, shown.y - (p[1] + q[1]) / 2) > 16));
  }
  /** Moves somebody on who is crossing: to the kerb, where they wait, over, and on along the footway there, or from an island over the other half. */
  function cross(one, dt) {
    const { p, over } = one, { way } = over, out = (at, s) => [at[0] + way.dx * KERB * s, -(at[1] + way.dy * KERB * s)], near = ([x, z], d) => Math.hypot(p.at[0] - x, p.at[2] - z) < d;
    over.since += dt;
    if (over.state === "to") { const to = out(way.p, -1); if (near(to, 0.3)) Object.assign(over, { state: "waits", since: 0 }); else if (over.since > 12) one.over = null; else goes(one, dt, { to, speed: one.speed }); return; }
    if (over.state === "waits") {
      if (over.since > 0.8 && allowed(way)) Object.assign(over, { state: "goes", since: 0 }); else if (over.since > TIRED) { one.over = null; one.rests = AGAIN; }
      goes(one, dt, { to: out(way.p, -1), face: Math.atan2(way.dx, way.dy), speed: 0.7 });
      return;
    }
    const to = out(way.q, 1);
    goes(one, dt, { to, through: true, speed: Math.max(PACE + 0.15, one.speed) });
    if (!near(to, 0.35) && over.since < 20) return;
    const here = { x: p.at[0], y: -p.at[2] }, other = rest(way);
    let best = 6;
    one.over = null; one.rests = AGAIN;
    for (const line of lines) line.p.forEach(([x, y], i) => { const d = Math.hypot(x - here.x, y - here.y); if (d < best) { best = d; const q = along(line, line.at[i]); Object.assign(one, { line, u: line.at[i], aside: (here.y - q.y) * q.dx - (here.x - q.x) * q.dy, dir: Math.random() < 0.5 ? 1 : -1, stood: 0 }); } });
    if (best === 6) { if (other) one.over = { way: other, state: "to", since: 0 }; else off(one); }
  }
  const off = (one) => { one.on = false; one.door = one.over = null; one.p.show(false); };
  const hire = (n) => { while (all.length < n) { const look = looks[all.length % looks.length], p = createPerson(look, { material, casts, seed: 90 + all.length * 5, calm, ground: (x, z) => ground(x, -z) }); group.add(p.mesh); all.push({ p, on: false, speed: look.manner.speed }); } };
  const beyond = (x, y) => { const { x: ex, y: ey } = sight.eye; return Math.hypot(x - ex, y - ey) > SHADOW && !sight.looks(x, y); };
  /** Between a door and the line: over the step, and the rest of the way. */
  function throughDoor(one, dt, about) {
    const { p, door, inwards } = one, on = along(one.line, one.u), stages = inwards ? [door.step, door.inside] : [door.step, [on.x, on.y]], [x, y] = stages[one.past ? 1 : 0], left = Math.hypot(p.at[0] - x, -p.at[2] - y);
    if (left < 0.35) { if (!one.past) one.past = true; else if (inwards) off(one); else one.door = null; return; }
    const ahead = [p.at[0] + ((x - p.at[0]) / left) * 0.7, -p.at[2] + ((y + p.at[2]) / left) * 0.7], waits = about.some((o) => Math.hypot(o.x - ahead[0], o.y - ahead[1]) < WAITS * 0.6);
    goes(one, dt, waits ? {} : { to: [x, -y], through: true, speed: one.speed });
  }

  return {
    /** Where each of them is, for whoever is on foot. */
    get shapes() { return out().map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
    /** Whoever is about, and whether they are on their way over the step of a shop. */
    get about() { return out().map((one) => ({ id: all.indexOf(one), x: one.p.at[0], y: -one.p.at[2], door: !!one.door })); },
    /** `at` is the place that is looked at, `others` are the shapes of everybody else who is up and about, `many` how many the `hour` has, and `air` is the weather now, whose `rain` runs from 0 to 1. */
    move(dt, at, others = [], many = 0, hour = 720, air = {}) {
      const { rain = 0 } = (weather = { rain: 0, wind: 0, east: 0, north: 0, ...air });
      const wanted = rain > 0.15 ? Math.min(RAIN, many) : many;
      if (!nearby || sight.cut) {
        // Nobody has seen the place before.
        nearby = at;
        for (const one of all) off(one);
        if (!lines.some(({ p }) => p.some(([x, y]) => Math.hypot(x - at.x, y - at.y) < AROUND))) return;
        hire(Math.min(looks.length, wanted));
        for (const one of all.slice(0, wanted)) put(one, at, 9, AROUND, false);
      }
      for (const one of out()) one.p.show(!beyond(one.p.at[0], -one.p.at[2]));
      if (dt <= 0) return;
      const about = [...others, ...this.shapes], here = out().filter((one) => metres(one, at) < NEAR).length;
      if ((due -= dt) < 0) {
        due = here < wanted / 2 ? 0.7 : 2 + Math.random() * 3;
        if (lines.some(({ p }) => p.some(([x, y]) => Math.hypot(x - at.x, y - at.y) < NEAR))) {
          hire(Math.min(looks.length, wanted + SPARE));
          const idle = all.find((o) => !o.on);
          if (idle && here < wanted && !put(idle, at, 30, FAR)) leaveShop(idle, at, hour, about);
        }
      }
      const extra = here > wanted;
      for (const one of out()) {
        const { p } = one, x = p.at[0], y = -p.at[2], far = metres(one, at);
        if ((far > NEAR || extra) && far > 30 && !one.door && sight.hides(x, y)) { off(one); continue; }
        const rest = about.filter((o) => Math.hypot(o.x - x, o.y - y) > 0.05);
        if (one.door) { throughDoor(one, dt, rest); continue; }
        if (one.over) { cross(one, dt); keepOut(solids, p.at); continue; }
        if ((one.rests -= dt) < 0) {
          const way = ways.find((w) => Math.hypot(w.p[0] - x, w.p[1] - y) < 3.4);
          if (way && way !== one.by && Math.random() < CROSSES && !all.some((o) => o !== one && o.over && o.over.way.p === way.p)) one.over = { way, state: "to", since: 0 };
          one.by = way ?? null;
        }
        const was = one.u, moves = stroll(one, dt, rest, clear), door = doors.find((d) => d.line === one.line && (d.u - was) * (d.u - one.u) < 0);
        if (door && one.met !== door) { one.met = door; if (opens(door, hour) && Math.random() < (extra ? 0.5 : SHOPS) && alone(...door.step, one)) { Object.assign(one, { door, inwards: true, past: false }); continue; } }
        goes(one, dt, gait(one, moves, p.at));
        keepOut(solids, p.at);
      }
      traffic.meet(all.filter((o) => o.on && o.over && o.over.state !== "to").map(({ p, over }) => ({ x: p.at[0], y: -p.at[2], waits: over.state === "waits" })));
    },
  };
}
