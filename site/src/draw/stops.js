import * as THREE from "three";
import { builder } from "./solids.js";
import { letter, SHOWN } from "./vehicles.js";
import { createPerson } from "./people.js";
import { shade } from "./skin.js";
import { BONE } from "./body.js";
import { clamp, smooth } from "./motion.js";
import { fenced, heightAt, SOLID } from "../sim/world.js";
import { roomFor, solidsOf } from "../sim/solid.js";

const FRONT = 3.95, MIDDLE = -0.72, SIDE = 1.25; // doors, in metres ahead of the middle of a bus, and its left side
const NEAR = 80; // metres from a seat to the furthest road that a stop for it may be on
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
export const MOST = 6; // people at both stops together

/**
 * The stop on each side of the road nearest the seat, and whoever gets on and off there. It picks a place with room to
 * stand on the pavement, tells the lane how far in to pull, and keeps a bus from leaving while somebody is at the door.
 */
export function createStops({ world, traffic, material, casts, group, ground, looks, calm }) {
  const { lanes } = traffic, eye = new THREE.Vector3(), free = [], people = [], solids = solidsOf(world);
  const sign = builder(), POST = shade("#5d6b6c", 1), RED = shade("#c8402f", 1), PALE = shade("#f3e7cb", 1);
  sign.tube([[0, -0.2, 0, 0.045], [0, 2.75, 0, 0.04]], POST, { sides: 8 });
  sign.box(0.3, 2.42, 0, 0.52, 0.52, 0.04, RED, SHOWN);
  for (const s of [-1, 1]) { sign.box(0.3, 2.42, s * 0.022, 0.46, 0.17, 0.005, PALE, SHOWN); letter(sign, "BUS", 0.11, (u, v) => [0.3 + s * u, 2.37 + v, s * 0.028], shade("#33424e", 1)); }
  sign.box(0, 1.5, 0.05, 0.24, 0.4, 0.03, PALE, SHOWN); sign.box(0, 1.52, 0.067, 0.18, 0.24, 0.004, shade("#8f9a94", 1));
  const shape = sign.geometry(), stops = lanes.map((lane) => { const post = casts.add(new THREE.Mesh(shape, material)); post.frustumCulled = post.visible = false; group.add(post); return { lane, post, on: false, waiting: [], due: 0, bus: null }; });
  const seen = (camera, x, y) => { eye.set(x, ground(x, y) + 1, -y).project(camera); return eye.z < 1 && Math.abs(eye.x) < 1.15 && Math.abs(eye.y) < 1.4; };
  const roads = world.lines.filter((l) => l.k === "road" || l.k === "service").flatMap(({ p, w }) => p.slice(1).map((q, i) => [...p[i], q[0] - p[i][0], q[1] - p[i][1], w / 2]));
  /** How far a place is from the middle of a stretch of road, squared. */
  const off = ([ax, ay, dx, dy], x, y) => { const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), u = ax + dx * t - x, v = ay + dy * t - y; return u * u + v * v; };
  /** A place `s` along a lane and `left` of it, and the way the lane runs there. */
  function beside(lane, s, left) { const [x, y] = traffic.on(lane, s), [ax, ay] = traffic.on(lane, s - 1), [bx, by] = traffic.on(lane, s + 1), l = Math.hypot(bx - ax, by - ay) || 1, u = (bx - ax) / l, v = (by - ay) / l; return { x: x - v * left, y: y + u * left, yaw: Math.atan2(u, v) }; }
  const stands = (x, y) => x > 3 && y > 3 && x < world.w - 3 && y < world.h - 3 && heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.45 && !fenced(world, x, y, 0.35) && roomFor(solids, x, y, 0.3) && world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > 1.3);

  function hire() {
    const body = free.length ? free.splice(Math.floor(Math.random() * free.length), 1)[0] : null;
    if (body || people.length + free.length >= MOST) return body;
    const one = { stop: null, floor: null }, look = looks[people.length + free.length];
    one.p = createPerson(look, { material, casts, seed: 40 + people.length * 7, calm, ground: (x, z) => ground(x, -z) + (one.floor?.(x, z) ?? 0) });
    group.add(one.p.mesh);
    return one;
  }
  function leave(one) { one.p.show(false); one.floor = null; people.splice(people.indexOf(one), 1); free.push(one); if (one.stop) one.stop.waiting = one.stop.waiting.filter((o) => o !== one); one.stop = null; }
  const put = (one, { x, y }, yaw) => { one.p.place(x, -y, yaw); one.p.show(); };
  /** Where they stand in the queue, by the front door. */
  const queue = (stop, n) => beside(stop.lane, stop.lane.stop + FRONT + 0.5 - n * 0.95, stop.edge + 0.75 + (n % 2) * 0.4);
  /** A place by a door of the bus that is in: `out` metres from its side. */
  function door(bus, ahead, out) { const { x, y, yaw } = bus.shown, a = ahead, l = SIDE + out; return { x: x + Math.sin(yaw) * a - Math.cos(yaw) * l, y: y + Math.cos(yaw) * a + Math.sin(yaw) * l }; }
  const floorOf = (bus) => (x, z) => { const { x: bx, y: by, yaw } = bus.shown, left = -(x - bx) * Math.cos(yaw) + (-z - by) * Math.sin(yaw); return 0.2 * smooth(left, SIDE + 0.12, SIDE - 0.1); };

  function wait(stop, camera, there = false) {
    const one = hire();
    if (!one) return;
    const n = stop.waiting.length, spot = queue(stop, n), dir = Math.random() < 0.5 ? 1 : -1;
    let far = 9;
    if (!there) { while (far < 40 && seen(camera, ...Object.values(beside(stop.lane, stop.lane.stop + dir * far, stop.edge + 1.3)).slice(0, 2))) far += 3; if (far >= 40) { free.push(one); return; } }
    Object.assign(one, { stop, n, state: "waits", floor: null, u: there ? 0 : dir * far, idle: Math.random() * 9 });
    people.push(one);
    stop.waiting.push(one);
    if (there) put(one, spot, spot.yaw + Math.PI / 2 - 0.4 + Math.random() * 0.8); else put(one, beside(stop.lane, stop.lane.stop + one.u, stop.edge + 1.3), spot.yaw + (dir > 0 ? Math.PI : 0));
  }

  return {
    get folk() { return people.filter((one) => one.p.mesh.visible).map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
    /** Whoever is at a stop and the posts of the stops, as shapes for sim/walk.js. */
    get shapes() { return [...this.folk, ...stops.filter(({ post }) => post.visible).map(({ post: { position: at } }) => ({ x: at.x, y: -at.z, r: 0.08 }))]; },
    get flags() { return stops.filter(({ post }) => post.visible).map(({ post: { position: p } }) => ({ x: p.x, y: -p.z })); },
    /** `share` is how many people the hour has at a stop, from 0 to 1 for a day's. */
    settle(seat, share = 1) {
      for (const one of [...people]) leave(one);
      for (const stop of stops) {
        // A stop is at a shelter where one is near, and a bench between two of them has none in front of it.
        const { lane } = stop, along = ([x, y]) => { let best = 12, at = null; for (let s = 60; s < lane.length - 60; s += 2) { const q = beside(lane, s, 6), d = Math.hypot(q.x - x, q.y - y); if (d < best) [best, at] = [d, s]; } return at; }, far = ([x, y]) => Math.hypot(x - seat.x, y - seat.y);
        const about = roads.filter((r) => off(r, seat.x, seat.y) < (NEAR + r[4]) ** 2), onRoad = (x, y) => about.some((r) => off(r, x, y) < r[4] ** 2);
        const halts = (world.halts ?? []).filter((h) => far(h) < 130 && along(h) !== null).sort((p, q) => far(p) - far(q)), shelter = halts.length && far(halts[0]) < 60, near = shelter ? along(halts[0]) - 2 : halts.length > 1 ? null : lane.stop, reach = shelter ? 66 : 38;
        Object.assign(stop, { on: false, waiting: [], bus: null, due: 4 + Math.random() * 10 });
        stop.post.visible = false;
        lane.kerb = 0;
        if (near === null) { lane.stop = null; continue; }
        for (const step of [0, 3, -3, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20, 25, -25]) {
          const s = near + step, at = beside(lane, s, 0);
          if (s < 60 || s > lane.length - 60 || Math.hypot(at.x - seat.x, at.y - seat.y) > reach) continue;
          // The kerb is where the road stops being road.
          const edges = [FRONT + 0.5, MIDDLE, 0].map((on) => { let k = 1.2; while (k < 5 && onRoad(...Object.values(beside(lane, s + on, k)).slice(0, 2))) k += 0.1; return k; }), edge = Math.max(...edges);
          if (edge > 4.4 || edge - Math.min(...edges) > 0.8) continue;
          if (![[FRONT + 1.6, 0.5], [FRONT + 0.5, 0.75], [FRONT - 0.5, 1.15], [MIDDLE, 0.8], [MIDDLE, 1.5], [FRONT, 1.5]].every(([on, out]) => { const q = beside(lane, s + on, edge + out); return stands(q.x, q.y); })) continue;
          lane.stop = s;
          lane.kerb = clamp(edge - SIDE - 0.28, 0, 1.3);
          Object.assign(stop, { on: true, edge });
          const q = beside(lane, s + FRONT + 1.5, edge + 0.45);
          stop.post.position.set(q.x, ground(q.x, q.y), -q.y);
          stop.post.rotation.y = -q.yaw + Math.PI;
          stop.post.visible = !shelter;
          for (let i = 0, n = Math.floor(Math.random() * 3 * share); i < n; i++) wait(stop, null, true);
          break;
        }
      }
    },
    move(dt, camera, share = 1) {
      if (dt <= 0) return;
      for (const stop of stops) {
        if (!stop.on) continue;
        const { lane } = stop, bus = lane.traffic.find((v) => v.bus && v.opens) ?? null;
        if (bus && stop.bus !== bus) {
          stop.bus = bus;
          for (const one of stop.waiting) Object.assign(one, { state: "boards", bus, after: one.n * 0.7, past: false });
          for (let i = 0, n = Math.floor(Math.random() * 3 * (0.4 + 0.6 * share)); i < n; i++) { const one = hire(); if (!one) break; Object.assign(one, { stop, bus, state: "alights", after: 0.7 + i * 1.1, dir: Math.random() < 0.5 ? 1 : -1, wide: 1 + Math.random() * 0.6, floor: floorOf(bus), past: false, shown: false }); people.push(one); }
        }
        if (stop.bus && !stop.bus.opens) stop.bus = null;
        const coming = people.some((o) => o.stop === stop && ((o.state === "boards" && !o.past) || (o.state === "alights" && !o.past)));
        for (const v of lane.traffic) if (v.bus) v.hold = v === bus && coming;
        if ((stop.due -= dt) < 0) { stop.due = (9 + Math.random() * 25) / share; if (stop.waiting.length < (share > 0.5 ? 2 : 1) && !stop.bus) wait(stop, camera); }
      }
      for (const one of [...people]) {
        const { p, stop } = one, { lane } = stop, near = (q, d = 0.3) => Math.hypot(p.at[0] - q.x, p.at[2] + q.y) < d, to = (q) => [q.x, -q.y];
        if (one.state === "waits") {
          const spot = queue(stop, one.n);
          one.idle += dt;
          if (one.u && Math.abs(one.u) > 5.5) { const dir = Math.sign(one.u); one.u -= dir * p.look.manner.speed * dt; p.move(dt, { to: to(beside(lane, lane.stop + one.u - dir * 1.4, stop.edge + 1.3)), through: true }); continue; }
          // Up the road for the bus, down at a phone, and back up the road.
          const phone = one.idle % 17 > 8 && near(spot), up = beside(lane, lane.stop - 40, 0), b = p.body;
          p.move(dt, { to: to(spot), face: near(spot) ? spot.yaw + Math.PI / 2 + 0.25 : null, look: phone ? false : one.idle % 9 > 5 ? [up.x, ground(up.x, up.y) + 2, -up.y] : null, nod: phone ? 0.5 : 0, hands: phone && b.trunk ? [null, () => ({ at: b.chestAt(0.05, 0.22, 0.3), pole: [0.5, -0.8, 0] })] : null });
        } else if (one.state === "boards") {
          if ((one.after -= dt) > 0) { p.move(dt, {}); continue; }
          if (!one.bus.opens && !one.past) { Object.assign(one, { state: "waits", idle: 0 }); continue; } // missed it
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
          p.move(dt, { to: to(beside(lane, clamp(lane.stop + one.u + one.dir * 1.3, 2, lane.length - 2), stop.edge + one.wide)), through: true });
          if (Math.abs(one.u) > 60 || (Math.abs(one.u) > 9 && !seen(camera, p.at[0], -p.at[2]))) leave(one);
        }
      }
    },
  };
}
