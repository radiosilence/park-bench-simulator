import * as THREE from "three";
import { builder } from "./solids.js";
import { SHOWN } from "./vehicles.js";
import { boards } from "./letters.js";
import { kit } from "./kit.js";
import { createPerson } from "./people.js";
import { shade } from "./skin.js";
import { BONE } from "./body.js";
import { clamp, mix, smooth } from "./motion.js";
import { isOpen } from "../sim/hours.js";
import { beside as along, dash, doorsBy, FRONT, lengthOf, MIDDLE, SIDE } from "../sim/stops.js";

const NEAR = 232, KEEPS = 245; // metres to a stop that comes to have people at it, which is too far for that to be seen, and to one that still has
/** A bag on the back of somebody with the lengths `p`. */
const pack = (colour) => (s, p) => { const y = p.hip + 0.27 * p.tall; s.box(BONE.chest, 0, y, 0.2, 0.27, 0.4, 0.17, colour); s.box(BONE.chest, 0, y - 0.06, 0.295, 0.2, 0.18, 0.03, shade(colour, 0.8)); for (const k of [-1, 1]) s.tube(BONE.chest, [[k * 0.1, y + 0.19, 0.12, 0.018], [k * 0.105, y + 0.2, -0.05, 0.018], [k * 0.11, y + 0.02, -0.125, 0.018], [k * 0.12, y - 0.16, -0.02, 0.016]], shade(colour, 0.7), { sides: 6 }); };
export const RIDERS = [
  { manner: { speed: 1.3, arms: 0.5 }, coat: "#46606e", legs: "#2f3b44", hair: "#3b322e", skirt: 0.8, dress: pack("#c98a3a") },
  { manner: { speed: 1.1, cycle: 1.1, build: 1.15, sway: 0.75, arms: 0.35 }, coat: "#8f4a55", legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", skirt: 0.45, head: { bun: true } },
  { manner: { speed: 1.4, tall: 1.05, arms: 0.6 }, coat: "#6d7f5c", legs: "#4d5a62", hair: "#c27a3c", skirt: 0.62, collar: "#e9dcb8" },
  { manner: { speed: 0.8, cycle: 1.25, tall: 0.93, stoop: 0.5, lean: 0.12, hips: 0.8, brisk: 0.8 }, coat: "#b79a6a", legs: "#59646b", hair: "#d8d2c4", skirt: 0.5 },
  { manner: { speed: 1.35, tall: 0.86, arms: 0.7, bounce: 0.014, curious: 1.5 }, coat: "#33485c", legs: "#3e4c58", skin: "#a8714e", hair: "#2f2622", skirt: 0.8, dress: pack("#b8453a") },
  { manner: { speed: 1.2, build: 0.92 }, coat: "#d9b04a", legs: "#3e5a78", hair: "#8a5a34", skirt: 0.7, head: { long: 0.08 } },
  { manner: { speed: 1.25, tall: 1.08, build: 1.1, arms: 0.45 }, coat: "#2f3438", legs: "#454a50", skin: "#6b4430", hair: "#1f1b19", skirt: 0.55 },
  { manner: { speed: 0.95, tall: 0.95, build: 1.2, hips: 0.9 }, coat: "#7d6a8f", legs: "#3a3f4a", hair: "#b9b0a2", skirt: 0.85, collar: "#d8cfe0" },
  { manner: { speed: 1.45, arms: 0.7, build: 0.94 }, coat: "#a8452f", legs: "#2c3640", skin: "#c99a78", hair: "#3a2a20", skirt: 0.4, dress: pack("#3f4a52") },
  { manner: { speed: 1.15, tall: 0.97 }, coat: "#3f6a68", legs: "#59525c", skin: "#8b5a3d", hair: "#241d1a", skirt: 0.95, head: { bun: true } },
  { manner: { speed: 1.2, tall: 1.03, build: 1.05 }, coat: "#8b8478", legs: "#33404c", hair: "#6f6862", skirt: 0.5 },
  { manner: { speed: 1.3, tall: 0.9, arms: 0.6 }, coat: "#c9c2b0", legs: "#51606b", skin: "#e0b090", hair: "#a8542c", skirt: 0.75, head: { long: 0.1 } },
  { manner: { speed: 0.85, cycle: 1.2, stoop: 0.35, lean: 0.08 }, coat: "#4d5640", legs: "#6a6258", skin: "#7a4f38", hair: "#c9c4ba", skirt: 0.6 },
  { manner: { speed: 1.4, tall: 1.02, build: 0.96, bounce: 0.01 }, coat: "#35507a", legs: "#23282d", hair: "#2a2522", skirt: 0.45, dress: pack("#5a5148") },
];
const SHADOW = 24; // metres within which somebody out of view may still throw a shadow into it
export const MOST = 12; // people at all the stops together
/** The nth of any number of people: those of RIDERS first, and after them the same figures in each other's clothes. */
export const riderOf = (n) => { const own = RIDERS[n % RIDERS.length], other = RIDERS[(n * 5 + 3) % RIDERS.length], last = RIDERS[(n * 3 + 7) % RIDERS.length]; return n < RIDERS.length ? own : { ...own, coat: other.coat, legs: last.legs, skin: other.skin, hair: last.hair }; };

/** How anybody moves who runs for a bus, in place of their own way of walking. */
const RUNS = { speed: 2.9, cycle: 0.7, duty: 0.38, lift: 0.16, push: 1.1, strike: 0.12, arms: 0.8, elbow: 1.3, lean: 0.14, bounce: 0.028, low: 0.18, sway: 0.35, crouch: 0.045 };
const OFTEN = 0.6, SOON = [2.5, 13], NIPPY = 1.15; // how many buses somebody runs for, seconds from when one is in until they get to it, at the least and the most, and how fast somebody walks who might

const RED = shade("#c8402f", 1), PALE = shade("#f3e7cb", 1), INK = shade("#33424e", 1), POST = shade("#aeb5b4", 1), STEEL = shade("#7f8a8c", 1), NIGHT = shade("#2f4a6d", 1), GREY = shade("#8f9a94", 1), LIT = -1;
/** The post at a stop, with a lamp on top, a flag over the footway that can be read from both sides (its letter, its name, and the routes that call), and a case for the times on each side. */
function post(b, { letter, name, flag: { x, y, yaw } }, routes, z) {
  const k = kit(b, x, y, z, (yaw * 180) / Math.PI), rows = Math.ceil(routes.length / 3), low = 2.38 - rows * 0.12, U = -0.33, W = 0.52;
  k.rod([0, -0.2, 0], [0, 3.5, 0], 0.045, POST, 9); k.rod([0, -0.05, 0], [0, 0.1, 0], 0.09, STEEL, 9);
  k.rod([0, 3.5, 0], [0, 3.56, 0], 0.2, STEEL, 12); k.rod([0, 3.46, 0], [0, 3.5, 0], 0.15, PALE, 12); k.box(0, 3.455, 0, 0.2, 0.012, 0.2, PALE, LIT);
  for (const h of [2.29, 3.0]) k.rod([0, h, 0], [U + 0.2, h, 0], 0.016, STEEL, 5);
  k.box(U, 2.82, 0, W, 0.4, 0.05, RED, SHOWN); k.box(U, 2.5, 0, W, 0.24, 0.044, PALE, SHOWN); k.box(U, (low + 2.38) / 2, 0, W, 2.38 - low, 0.05, INK);
  for (const s of [-1, 1]) {
    k.box(0, 1.47, s * 0.075, 0.36, 0.72, 0.05, STEEL); k.box(0, 1.47, s * 0.102, 0.31, 0.66, 0.006, PALE, SHOWN); k.box(0, 1.755, s * 0.107, 0.31, 0.09, 0.004, RED);
    // Columns of times, too small to read from anywhere but close by.
    for (let c = 0; c < 4; c++) for (let r = 0; r < 8; r++) if ((r * 7 + c * 5) % 11) k.box(-0.108 + c * 0.072, 1.66 - r * 0.066, s * 0.107, 0.05, 0.024, 0.004, GREY);
  }
  for (const s of [-1, 1]) {
    const say = (text, size, wide, u, h, colour, off) => { const made = boards(text, size, { solid: 0.8, space: 0.12 }), fit = Math.min(1, wide / made.width); for (const four of made.boards) k.quad(...four.map(([a, v]) => [U + s * (u + (a - made.width / 2) * fit), h + (v - size / 2) * fit, s * off]), colour, SHOWN); };
    say(letter, 0.22, W - 0.1, 0, 2.82, PALE, 0.032);
    const lines = name.toUpperCase().split(" / ");
    lines.forEach((line, i) => say(line, 0.075, W - 0.05, 0, 2.5 + ((lines.length - 1) / 2 - i) * 0.1, INK, 0.029));
    routes.forEach((route, i) => { const u = ((i % 3) - 1) * 0.168, h = 2.38 - 0.06 - Math.floor(i / 3) * 0.12, late = /^N/.test(route), at = (a, v) => [U + s * (u + a), h + v, s * 0.029]; k.quad(at(-0.078, -0.052), at(0.078, -0.052), at(0.078, 0.052), at(-0.078, 0.052), late ? NIGHT : PALE, SHOWN); say(route, 0.07, 0.14, u, h, late ? PALE : INK, 0.035); });
  }
}

/**
 * The stops of the buses, from `halts` as sim/stops.js has them, and whoever gets on and off at the nearest. It keeps a bus from leaving while
 * somebody is at the door. People turn up at a stop, and are lost sight of, where `sight` hides it, or get off a bus and on to one. Now and then one runs out of a shop for it: `hold` keeps a door open, and `often` is for how many buses.
 */
export function createStops({ halts, traffic, timetable, material, casts, group, ground, looks, calm, sight, world, hold = () => {}, often = OFTEN }) {
  const free = [], people = [], all = halts.map((halt, index) => ({ ...halt, index, waiting: [], due: 0, bus: null })).filter(({ drawn }) => drawn), signs = builder();
  let stops = [];
  for (const stop of all) post(signs, stop, timetable.calling(stop.index), ground(stop.flag.x, stop.flag.y));
  const posts = casts.add(new THREE.Mesh(signs.geometry(), material));
  posts.frustumCulled = false;
  group.add(posts);
  const beside = (lane, s, left) => along(traffic, lane, s, left);

  function hire(fit = () => true) {
    const fits = free.filter(({ p }) => fit(p.look)), body = fits.length ? free.splice(free.indexOf(fits[Math.floor(Math.random() * fits.length)]), 1)[0] : null;
    if (body || people.length + free.length >= MOST) return body;
    const one = { stop: null, floor: null, no: people.length + free.length }, look = looks[people.length + free.length];
    one.p = createPerson(look, { material, casts, seed: 40 + one.no * 7, calm, ground: (x, z) => ground(x, -z) + (one.floor?.(x, z) ?? 0) });
    group.add(one.p.mesh);
    return one;
  }
  function leave(one) { if (one.own) Object.assign(one.p.body.manner, one.own); one.own = one.ride = one.door = null; one.pace = 0; one.p.show(false); one.floor = null; people.splice(people.indexOf(one), 1); free.push(one); if (one.stop) one.stop.waiting = one.stop.waiting.filter((o) => o !== one); one.stop = null; }
  const put = (one, { x, y }, yaw) => { one.p.place(x, -y, yaw); one.p.show(); };
  /** How far from the lane they walk along the kerb, which is before a shelter and not through it. */
  const by = ({ edge, shelter }) => edge + (shelter ? 0.7 : 1.3);
  /** Where they stand in the queue: under the shelter, or by the flag where there is none. */
  const queue = (stop, n) => { const { shelter: h } = stop; if (!h) return beside(stop.lane, stop.s + FRONT + 0.5 - n * 0.95, stop.edge + 0.75 + (n % 2) * 0.4); const t = (h.f * Math.PI) / 180, u = -1.35 + n * 0.85, d = 0.15 - (n % 2) * 0.3; return { x: h.x + Math.cos(t) * u + Math.sin(t) * d, y: h.y - Math.sin(t) * u + Math.cos(t) * d, yaw: t - Math.PI / 2 }; };
  /** A place by a door of the bus that is in: `out` metres from its side. */
  function door(bus, ahead, out) { const { x, y, yaw } = bus.shown, a = ahead, l = SIDE + out; return { x: x + Math.sin(yaw) * a - Math.cos(yaw) * l, y: y + Math.cos(yaw) * a + Math.sin(yaw) * l }; }
  const floorOf = (bus) => (x, z) => { const { x: bx, y: by, yaw } = bus.shown, left = -(x - bx) * Math.cos(yaw) + (-z - by) * Math.sin(yaw); return 0.2 * smooth(left, SIDE + 0.12, SIDE - 0.1); };

  /** Whether the bus that somebody is getting on or off is still in at their stop. One that has gone has no place of its own, or has it as another bus. */
  const isIn = ({ bus: { shown }, stop: { flag } }) => !!shown && Math.hypot(shown.x - flag.x, shown.y - flag.y) < 20;

  function wait(stop, there = false) {
    const one = hire();
    if (!one) return;
    const n = stop.waiting.length, spot = queue(stop, n), dir = Math.random() < 0.5 ? 1 : -1;
    let far = 9;
    if (!there) { const hidden = (u) => { const { x, y } = beside(stop.lane, stop.s + u, by(stop)); return stop.s + u > 2 && stop.s + u < stop.lane.length - 2 && sight.hides(x, y); }; while (far < 60 && !hidden(dir * far)) far += 3; if (far >= 60) { free.push(one); return; } }
    Object.assign(one, { stop, n, state: "waits", floor: null, u: there ? 0 : dir * far, idle: Math.random() * 9 });
    people.push(one);
    stop.waiting.push(one);
    if (there) put(one, spot, spot.yaw + Math.PI / 2 - 0.4 + Math.random() * 0.8); else put(one, beside(stop.lane, stop.s + one.u, by(stop)), spot.yaw + (dir > 0 ? Math.PI : 0));
  }

  /** The way from a corner that hides somebody `far` metres along the kerb, further in where that bends, or none if there is no such corner or a road opens on to it. */
  function corner(stop, far, dir) {
    const way = [];
    for (let d = far; ; d = Math.max(0, d - 2)) {
      let spot = null;
      for (let left = by(stop); left < by(stop) + 4 && !spot; left += 0.15) { const p = beside(stop.lane, stop.s + FRONT + dir * d, left); if (world.kerbs.close(p.x, p.y) > 0.75) spot = p; }
      if (!spot || (!way.length && !sight.hides(spot.x, spot.y))) return null;
      way.push([spot.x, spot.y]);
      if (!d) return way;
    }
  }
  /** Has somebody run for a bus that is on its way in, out of a shop or round a corner, and get there while its doors are open or a little later. */
  function late(stop, share, { hour, within }) {
    for (const bus of traffic.pool) {
      if (!bus.journey || bus.calls?.[bus.next]?.stop !== stop.index) continue;
      const left = bus.at === null ? bus.calls[bus.next].s - bus.s : 0, due = left > 0 ? left / 7 + 2 : -bus.wait; // seconds until it is in, or since
      if (left > 140) continue;
      const { id } = bus.journey, asked = (stop.asked ??= new Map());
      if (!asked.has(id)) {
        if (asked.size > 20) asked.delete(asked.keys().next().value);
        asked.set(id, null);
        if (left < 60 || Math.random() > often * Math.min(1, 0.4 + share)) continue;
        const to = beside(stop.lane, stop.s + FRONT, by(stop)), doors = (stop.doors ??= doorsBy(world, to)).filter(({ door: { shop } }) => isOpen(shop, hour)), from = doors[Math.floor(Math.random() * doors.length)], far = 40 + Math.random() * 30, dir = Math.random() < 0.6 ? -1 : 1;
        if (from && from.way === undefined) from.way = dash(world, from, [to.x, to.y]);
        const round = () => corner(stop, far, dir) ?? corner(stop, far, -dir), way = Math.random() < 0.5 ? from?.way ?? round() : round() ?? from?.way;
        if (!way) continue;
        // Nobody sets out once the doors are as good as shut.
        const takes = lengthOf(way) / RUNS.speed + (way === from?.way ? 1.8 : 0);
        asked.set(id, { way, door: way === from?.way ? from.door : null, takes, after: Math.min(SOON[0] + Math.random() * (SOON[1] - SOON[0]), takes + 1.5) });
      }
      const late = asked.get(id);
      if (!late || due + late.after > late.takes) continue;
      asked.set(id, null);
      if (late.door ? within === late.door.shop || Math.hypot(sight.eye.x - late.way[0][0], sight.eye.y - late.way[0][1]) < 2 : !sight.hides(...late.way[0])) continue;
      const one = hire(({ manner }) => manner.speed >= NIPPY);
      if (!one) continue;
      const { way, door } = late, [[x, y], [u, v]] = way;
      Object.assign(one, { stop, bus, ride: id, state: "runs", floor: null, u: 0, way, i: door ? 0 : 1, door, saw: false, own: { ...one.p.body.manner }, for: 0, n: 0, kept: Math.random() < 0.6 });
      people.push(one);
      strides(one, door ? 0 : 1);
      if (door) put(one, { x: door.at[0] - door.out[0] * 0.9, y: door.at[1] - door.out[1] * 0.9 }, door.yaw); else put(one, { x, y }, Math.atan2(u - x, v - y));
      return;
    }
  }
  /** Goes from a run to a walk or back, `pace` being how much of a run it is. */
  function strides(one, pace) { one.pace = pace; for (const [k, to] of Object.entries(RUNS)) one.p.body.manner[k] = mix(one.own[k], to, pace); }
  /** Takes a place in the queue, for whoever is not in it. */
  function stays(one) { if (!one.stop.waiting.includes(one)) { one.n = one.stop.waiting.length; one.stop.waiting.push(one); } if (one.own) strides(one, 0); Object.assign(one, { state: "waits", u: 0, idle: 0, floor: null }); }

  return {
    get folk() { return people.filter((one) => one.state !== "alights" || one.shown).map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
    /** Whoever is about, and whether they are at the door of a bus. */
    get about() { return people.filter((one) => one.state !== "alights" || one.shown).map((one) => ({ id: `rider ${one.no}`, x: one.p.at[0], y: -one.p.at[2], door: one.state === "boards" || one.state === "alights" || !!one.door, runs: one.state === "runs" })); },
    /** Whoever is at a stop and the posts of the stops, as shapes for sim/walk.js. */
    get shapes() { return [...this.folk, ...all.map(({ flag: { x, y } }) => ({ x, y, r: 0.08 }))]; },
    get flags() { return all.map(({ flag }) => flag); },
    /** Moves them on by `dt` seconds round the place `at`. `share` is how many people the hour has at a stop, from 0 to 1 for a day's, `hour` is the minute, `within` the shop that somebody is in, if any, and `others` everybody else on the pavement. */
    move(dt, at, share = 1, { hour = 720, within = null, others = [] } = {}) {
      const far = ({ flag }) => Math.hypot(flag.x - at.x, flag.y - at.y);
      if (sight.cut) { for (const one of [...people]) leave(one); stops = []; }
      for (const stop of all) {
        const on = stops.includes(stop), folk = people.filter((one) => one.stop === stop);
        // Whoever is left behind is so for good, once nobody can see them.
        if (on && far(stop) > KEEPS && folk.every(({ p }) => sight.hides(p.at[0], -p.at[2]))) { for (const one of folk) leave(one); stops = stops.filter((o) => o !== stop); }
        if (on || far(stop) > NEAR) continue;
        const waits = sight.cut || sight.hides(stop.flag.x, stop.flag.y);
        Object.assign(stop, { waiting: [], bus: null, due: waits ? 4 + Math.random() * 10 : 1 });
        stops = [...stops, stop];
        if (waits) for (let i = 0, n = Math.floor(Math.random() * 3 * share); i < n; i++) wait(stop, true);
      }
      for (const one of people) if (one.state !== "alights" || one.shown) one.p.show(Math.hypot(one.p.at[0] - sight.eye.x, -one.p.at[2] - sight.eye.y) < SHADOW || sight.looks(one.p.at[0], -one.p.at[2]));
      if (dt <= 0) return;
      for (const stop of stops) {
        const here = traffic.pool.filter((v) => v.at === stop.index && v.shown), bus = here.find((v) => v === stop.bus && v.opens) ?? here.find((v) => v.opens) ?? null;
        if (bus && stop.bus !== bus) {
          stop.bus = bus;
          for (const one of stop.waiting) Object.assign(one, { state: "boards", bus, after: one.n * 0.7, past: false });
          for (let i = 0, n = Math.floor(Math.random() * 3 * (0.4 + 0.6 * share)); i < n; i++) { const one = hire(); if (!one) break; Object.assign(one, { stop, bus, state: "alights", after: 0.7 + i * 1.1, dir: Math.random() < 0.5 ? 1 : -1, wide: by(stop) - stop.edge - 0.1 + Math.random() * (stop.shelter ? 0.1 : 0.4), floor: floorOf(bus), past: false, shown: false }); people.push(one); }
        }
        if (stop.bus && !stop.bus.opens) stop.bus = null;
        const coming = people.some((o) => o.stop === stop && ((o.state === "boards" && !o.past) || (o.state === "alights" && !o.past)));
        // A driver who sees somebody run gives them a moment, most of the time.
        for (const v of here) v.hold = (v === bus && coming) || people.some((o) => o.bus === v && o.ride && ((o.state === "runs" && o.close && o.kept) || (o.state === "boards" && !o.past)));
        late(stop, share, { hour, within });
        if ((stop.due -= dt) < 0) { stop.due = (9 + Math.random() * 25) / share; if (stop.waiting.length < (share > 0.5 ? 2 : 1) && !stop.bus) wait(stop); }
      }
      for (const one of [...people]) {
        // Whoever was in the door of a bus when it went has gone with it, and whoever was not is left at the stop.
        if ((one.state === "boards" || one.state === "alights") && !isIn(one)) {
          if (one.state === "boards" ? one.past : !one.shown) { leave(one); continue; }
          if (one.state === "boards") stays(one); else Object.assign(one, { state: "leaves", u: MIDDLE, floor: null });
        }
        const { p, stop } = one, { lane } = stop, near = (q, d = 0.3) => Math.hypot(p.at[0] - q.x, p.at[2] + q.y) < d, to = (q) => [q.x, -q.y];
        if (one.state === "waits") {
          const spot = queue(stop, one.n);
          one.idle += dt;
          if (!one.u && !p.mesh.visible && near(spot)) continue; // nobody to see them shift about
          if (one.u && Math.abs(one.u) > 5.5) { const dir = Math.sign(one.u); one.u -= dir * p.look.manner.speed * dt; p.move(dt, { to: to(beside(lane, stop.s + one.u - dir * 1.4, by(stop))), through: true }); continue; }
          // Up the road for the bus, down at a phone, and back up the road.
          const phone = one.idle % 17 > 8 && near(spot), up = beside(lane, stop.s - 40, 0), b = p.body;
          p.move(dt, { to: to(spot), face: near(spot) ? spot.yaw + Math.PI / 2 + 0.25 : null, look: phone ? false : one.idle % 9 > 5 ? [up.x, ground(up.x, up.y) + 2, -up.y] : null, nod: phone ? 0.5 : 0, hands: phone && b.trunk ? [null, () => ({ at: b.chestAt(0.05, 0.22, 0.3), pole: [0.5, -0.8, 0] })] : null });
        } else if (one.state === "runs") {
          const { bus, way } = one, here = bus.at === stop.index && bus.shown, last = one.i === way.length - 1, by = here && door(bus, FRONT, 0.75), goal = last && by ? by : { x: way[one.i][0], y: way[one.i][1] };
          one.for += dt; one.saw ||= here && bus.opens;
          const far = Math.hypot(p.at[0] - goal.x, p.at[2] + goal.y);
          one.close = here && far + lengthOf(way.slice(one.i)) < 14;
          if (one.door) hold(one.door); else strides(one, Math.min(1, one.pace + dt * 1.6));
          if (last && far < 0.8 && here && bus.opens) { Object.assign(one, { state: "boards", after: 0, past: false }); continue; }
          if (!one.door && (bus.journey?.id !== one.ride || (one.saw && !bus.opens) || (!here && bus.calls[bus.next]?.stop !== stop.index) || one.for > 40)) { Object.assign(one, { state: "misses", for: 0 }); continue; }
          if (!last && far < (one.door ? 0.5 : 0.8)) { one.i++; one.door = null; continue; }
          // Round whoever is in the way, on the side that is nearer.
          const e = (goal.x - p.at[0]) / (far || 1), n = (goal.y + p.at[2]) / (far || 1), aside = [...others, sight.eye].reduce((most, o) => { const u = o.x - p.at[0], v = o.y + p.at[2], on = u * e + v * n, off = u * n - v * e; return on > 0.2 && on < 2.4 && Math.abs(off) < 0.6 ? (off > 0 ? -1 : 1) * 0.75 : most; }, 0), on = Math.min(far, 1.8);
          p.move(dt, { to: far > 1 ? [p.at[0] + e * on + n * aside, p.at[2] - n * on + e * aside] : to(goal), through: far > 1 || !last, speed: mix(1.5, RUNS.speed, one.pace), look: here && far > 5 ? [bus.shown.x, p.at[1] + 1.8, -bus.shown.y] : null });
        } else if (one.state === "misses") {
          // A hand up as it goes, a few more steps, then bent over for breath, and to the end of the queue.
          const was = (one.for += dt), { shown } = one.bus, gone = shown && one.bus.journey?.id === one.ride && Math.hypot(shown.x - p.at[0], shown.y + p.at[2]) < 70, yaw = p.body.yaw.x, out = smooth(was, 1.9, 2.6) * (1 - smooth(was, 4.6, 5.4));
          strides(one, Math.max(0, 1 - was / 1.1));
          p.move(dt, { to: was < 1.3 ? [p.at[0] + Math.sin(yaw) * 1.5, p.at[2] - Math.cos(yaw) * 1.5] : null, through: true, speed: mix(RUNS.speed, 0.7, smooth(was, 0, 1.2)), look: gone && !out ? [shown.x, p.at[1] + 1.8, -shown.y] : false, lean: 0.55 * out, crouch: 0.12 * out, nod: 0.25 * out,
            hands: [null, was < 1.9 ? (b) => ({ at: b.trunk ? b.chestAt(0.24 + 0.05 * Math.sin(was * 9), 0.62, 0.16) : b.at, pole: [0.9, -0.2, 0] }) : null].map((hand, i) => (out > 0.05 ? (b) => ({ at: b.trunk ? b.joints.knees[i] ? [b.joints.knees[i][0], b.joints.knees[i][1] + 0.1, b.joints.knees[i][2]] : b.at : b.at, pole: [i ? 0.9 : -0.9, -0.2, 0.3] }) : hand)) });
          if (was > 5.6) stays(one);
        } else if (one.state === "boards") {
          if ((one.after -= dt) > 0) { p.move(dt, {}); continue; }
          if (!one.bus.opens && !one.past) { stays(one); continue; } // missed it
          if (one.pace) strides(one, Math.max(0, one.pace - dt * 2));
          one.floor ??= floorOf(one.bus);
          const outer = door(one.bus, FRONT, 0.55), inner = door(one.bus, FRONT, -0.9);
          one.past ||= near(outer, 0.35);
          p.move(dt, { to: to(one.past ? inner : outer), through: one.past, speed: 1.15 });
          if (one.past && near(inner, 0.35)) leave(one);
        } else if (one.state === "alights") {
          if ((one.after -= dt) > 0) continue;
          const inner = door(one.bus, MIDDLE, -0.8), outer = door(one.bus, MIDDLE, 0.9);
          if (!one.shown) { if (!one.bus.opens) { leave(one); continue; } one.shown = true; put(one, inner, one.bus.shown.yaw - Math.PI / 2); }
          one.past ||= near(outer, 0.4);
          if (one.past) { Object.assign(one, { state: "leaves", u: MIDDLE, floor: null }); continue; }
          p.move(dt, { to: to(outer), through: true, speed: 1.1 });
        } else {
          const speed = p.look.manner.speed;
          one.u += one.dir * speed * dt;
          p.move(dt, { to: to(beside(lane, clamp(stop.s + one.u + one.dir * 1.3, 2, lane.length - 2), stop.edge + one.wide)), through: true });
          if (Math.abs(one.u) > 9 && sight.hides(p.at[0], -p.at[2])) leave(one);
        }
      }
    },
  };
}
