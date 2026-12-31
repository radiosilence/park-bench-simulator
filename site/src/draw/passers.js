import * as THREE from "three";
import { createPerson } from "./people.js";
import { heightAt } from "../sim/world.js";
import { clearance, roomFor, solidsOf } from "../sim/solid.js";
import { PACE } from "../sim/signals.js";
import { along, gait, keepOut, linesOf, stroll } from "../sim/strollers.js";

const RAIN = 3; // how many are about at the most in the wet
const AROUND = 75, GONE = 125, ROOM = 0.3; // metres to either side that they are spread over at first, how far off they are forgotten, and how much room each needs
const SHADOW = 24; // metres within which somebody out of view may still throw a shadow into it

const CROSSES = 0.4, AGAIN = 40, WAITS = 70, KERB = 0.75; // how many of those who come by a crossing go over it, seconds before one of them does so again and until one has had enough of waiting, and how far from the road they wait

/** Every way over the road from either end: from `p` to `q`, with the site and the walk of sim/signals.js where it has lights. */
const waysOf = ({ crossings = [] }, { signals }) => [...signals.sites.flatMap((site) => site.walks.map((walk) => ({ site, walk, a: walk.a, b: walk.b }))), ...crossings].flatMap(({ a, b, ...more }) => [{ ...more, p: a, q: b }, { ...more, p: b, q: a }]).map((way) => { const l = Math.hypot(way.q[0] - way.p[0], way.q[1] - way.p[1]); return { ...way, long: l, dx: (way.q[0] - way.p[0]) / l, dy: (way.q[1] - way.p[1]) / l }; });

/** People who are only going somewhere, up and down the footways of the high street, in the clothes of `looks`. Some of them go over the road where there is a crossing, once they are let. */
export function createPassers({ world, traffic, material, casts, group, ground, looks, calm }) {
  const { signals } = traffic, lines = linesOf(world), solids = solidsOf(world), room = (x, y) => roomFor(solids, x, y, ROOM), clear = (x, y) => clearance(solids, x, y), eye = new THREE.Vector3(), all = [], every = waysOf(world, traffic);
  /** The other half of a way that ends on an island, and those that end where people walk. */
  const rest = (way) => every.find((w) => w.site && w.walk !== way.walk && Math.hypot(w.p[0] - way.q[0], w.p[1] - way.q[1]) < 8 && Math.hypot(w.q[0] - way.p[0], w.q[1] - way.p[1]) > 8), lands = ({ q: [x, y] }) => lines.some(({ p }) => p.some(([u, v]) => Math.hypot(u - x, v - y) < 5)), ways = every.filter((way) => lands(way) || (rest(way) && lands(rest(way))));
  if (!lines.length) return { shapes: [], settle() {}, move() {} };
  const seen = (camera, x, y) => { eye.set(x, heightAt(world, x, y) + 1, -y).project(camera); return eye.z < 1 && Math.abs(eye.x) < 1.1 && Math.abs(eye.y) < 1.3; };
  const spot = (one) => along(one.line, one.u, one.aside), far = (one, at) => { const q = spot(one); return Math.hypot(q.x - at.x, q.y - at.y); };
  let nearby = null, wanted = 0, due = 0;
  /** Puts somebody on a line from `least` to `most` metres off, out of the way of the rest and out of sight, or leaves them out for now. */
  function put(one, at, least, most, camera) {
    for (let tries = 0; tries < 14; tries++) {
      const line = lines[Math.floor(Math.random() * lines.length)];
      Object.assign(one, { line, u: Math.random() * line.long, dir: Math.random() < 0.5 ? 1 : -1, aside: 0, stood: 0, over: null, by: null, rests: Math.random() * AGAIN });
      const q = spot(one), d = Math.hypot(q.x - at.x, q.y - at.y);
      if (d < least || d > most || !room(q.x, q.y) || (camera && d < GONE - 25 && seen(camera, q.x, q.y)) || all.some((o) => o !== one && o.on && far(o, q) < 6)) continue;
      one.on = true;
      one.p.place(q.x, -q.y, Math.atan2(q.dx * one.dir, q.dy * one.dir));
      one.p.show();
      return;
    }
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
    if (over.state === "to") { const to = out(way.p, -1); if (near(to, 0.3)) Object.assign(over, { state: "waits", since: 0 }); else if (over.since > 12) one.over = null; else p.move(dt, { to, speed: one.speed }); return; }
    if (over.state === "waits") {
      if (over.since > 0.8 && allowed(way)) Object.assign(over, { state: "goes", since: 0 }); else if (over.since > WAITS) { one.over = null; one.rests = AGAIN; }
      p.move(dt, { to: out(way.p, -1), face: Math.atan2(way.dx, way.dy), speed: 0.7 });
      return;
    }
    const to = out(way.q, 1);
    p.move(dt, { to, through: true, speed: Math.max(PACE + 0.15, one.speed) });
    if (!near(to, 0.35) && over.since < 20) return;
    const here = { x: p.at[0], y: -p.at[2] }, other = rest(way);
    let best = 6;
    one.over = null; one.rests = AGAIN;
    for (const line of lines) line.p.forEach(([x, y], i) => { const d = Math.hypot(x - here.x, y - here.y); if (d < best) { best = d; const q = along(line, line.at[i]); Object.assign(one, { line, u: line.at[i], aside: (here.y - q.y) * q.dx - (here.x - q.x) * q.dy, dir: Math.random() < 0.5 ? 1 : -1, stood: 0 }); } });
    if (best === 6) { if (other) one.over = { way: other, state: "to", since: 0 }; else off(one); }
  }
  const off = (one) => { one.over = null; one.on = false; one.p.show(false); };
  const hire = (n) => { while (all.length < n) { const look = looks[all.length % looks.length], p = createPerson(look, { material, casts, seed: 90 + all.length * 5, calm, ground: (x, z) => ground(x, -z) }); group.add(p.mesh); all.push({ p, on: false, speed: look.manner.speed }); } };

  return {
    /** Where each of them is, for whoever is on foot. */
    get shapes() { return all.filter((one) => one.on).map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
    /** Starts again round a bench. Somebody who walked there keeps the people who were about. */
    settle(seat, many) {
      wanted = many;
      const again = nearby === null || Math.hypot(seat.x - nearby.x, seat.y - nearby.y) > AROUND;
      nearby = seat;
      if (!again) return;
      const close = lines.some(({ p }) => p.some(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < AROUND));
      if (close) hire(Math.min(looks.length, wanted));
      for (const one of all) { off(one); if (close) put(one, seat, 9, AROUND); }
    },
    /** `others` are the shapes of everybody else who is up and about, `many` how many the hour has, and `rain` runs from 0 to 1. */
    move(dt, camera, others = [], many = 0, { rain = 0 } = {}) {
      if (!nearby) return;
      for (const one of all) if (one.on) { const [x, , z] = one.p.at; one.p.show(Math.hypot(x - camera.position.x, z - camera.position.z) < SHADOW || seen(camera, x, -z)); }
      if (dt <= 0) return;
      wanted = rain > 0.15 ? Math.min(RAIN, many) : many;
      const { position: { x, z } } = camera, at = { x, y: -z }, about = [...others, ...this.shapes];
      if ((due -= dt) < 0) {
        due = 2 + Math.random() * 3;
        if (lines.some(({ p }) => p.some(([u, v]) => Math.hypot(u - at.x, v - at.y) < GONE - 25))) { hire(Math.min(looks.length, wanted)); const idle = all.find((o) => !o.on); if (idle && all.filter((o) => o.on).length < wanted) put(idle, at, 45, GONE - 5, camera); }
      }
      for (const one of all) {
        if (!one.on) continue;
        const { p } = one, here = { x: p.at[0], y: -p.at[2] };
        if (far(one, at) > GONE || (all.filter((o) => o.on).length > wanted && !seen(camera, here.x, here.y))) { off(one); continue; }
        if (one.over) { cross(one, dt); keepOut(solids, p.at); continue; }
        if ((one.rests -= dt) < 0) {
          const way = ways.find((w) => Math.hypot(w.p[0] - here.x, w.p[1] - here.y) < 3.4);
          if (way && way !== one.by && Math.random() < CROSSES && !all.some((o) => o !== one && o.over && o.over.way.p === way.p)) one.over = { way, state: "to", since: 0 };
          one.by = way ?? null;
        }
        const goes = stroll(one, dt, about.filter((o) => Math.hypot(o.x - here.x, o.y - here.y) > 0.05), clear);
        p.move(dt, gait(one, goes, p.at));
        keepOut(solids, p.at);
      }
      traffic.meet(all.filter((o) => o.on && o.over && o.over.state !== "to").map(({ p, over }) => ({ x: p.at[0], y: -p.at[2], waits: over.state === "waits" })));
    },
  };
}
