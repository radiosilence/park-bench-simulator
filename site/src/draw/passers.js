import * as THREE from "three";
import { createPerson } from "./people.js";
import { heightAt } from "../sim/world.js";
import { roomFor, solidsOf } from "../sim/solid.js";
import { along, linesOf, stroll } from "../sim/strollers.js";

const DAY = 7, NIGHT = 3, RAIN = 3; // how many are about, and at the most after dark or in the wet
const AROUND = 75, GONE = 125, ROOM = 0.3; // metres to either side that they are spread over at first, how far off they are forgotten, and how much room each needs
const SHADOW = 24; // metres within which somebody out of view may still throw a shadow into it

/** People who are only going somewhere, up and down the footways of the high street, in the clothes of `looks`. */
export function createPassers({ world, material, casts, group, ground, looks, calm }) {
  const lines = linesOf(world), solids = solidsOf(world), room = (x, y) => roomFor(solids, x, y, ROOM), eye = new THREE.Vector3(), all = [];
  if (!lines.length) return { shapes: [], settle() {}, move() {} };
  const seen = (camera, x, y) => { eye.set(x, heightAt(world, x, y) + 1, -y).project(camera); return eye.z < 1 && Math.abs(eye.x) < 1.1 && Math.abs(eye.y) < 1.3; };
  const spot = (one) => along(one.line, one.u, one.aside), far = (one, at) => { const q = spot(one); return Math.hypot(q.x - at.x, q.y - at.y); };
  let nearby = null, wanted = DAY, due = 0;
  /** Puts somebody on a line from `least` to `most` metres off, out of the way of the rest and out of sight, or leaves them out for now. */
  function put(one, at, least, most, camera) {
    for (let tries = 0; tries < 14; tries++) {
      const line = lines[Math.floor(Math.random() * lines.length)];
      Object.assign(one, { line, u: Math.random() * line.long, dir: Math.random() < 0.5 ? 1 : -1, aside: 0, stood: 0 });
      const q = spot(one), d = Math.hypot(q.x - at.x, q.y - at.y);
      if (d < least || d > most || !room(q.x, q.y) || (camera && d < GONE - 25 && seen(camera, q.x, q.y)) || all.some((o) => o !== one && o.on && far(o, q) < 6)) continue;
      one.on = true;
      one.p.place(q.x, -q.y, Math.atan2(q.dx * one.dir, q.dy * one.dir));
      one.p.show();
      return;
    }
  }
  const off = (one) => { one.on = false; one.p.show(false); };
  const hire = (n) => { while (all.length < n) { const look = looks[all.length % looks.length], p = createPerson(look, { material, casts, seed: 90 + all.length * 5, calm, ground: (x, z) => ground(x, -z) }); group.add(p.mesh); all.push({ p, on: false, speed: look.manner.speed }); } };

  return {
    /** Where each of them is, for whoever is on foot. */
    get shapes() { return all.filter((one) => one.on).map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
    /** Starts again round a bench. Somebody who walked there keeps the people who were about. */
    settle(seat) {
      const again = nearby === null || Math.hypot(seat.x - nearby.x, seat.y - nearby.y) > AROUND;
      nearby = seat;
      if (!again) return;
      const close = lines.some(({ p }) => p.some(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < AROUND));
      if (close) hire(Math.min(looks.length, wanted));
      for (const one of all) { off(one); if (close) put(one, seat, 9, AROUND); }
    },
    /** `others` are the shapes of everybody else who is up and about; `dark` and `rain` run from 0 to 1. */
    move(dt, camera, others = [], { dark = 0, rain = 0 } = {}) {
      if (!nearby) return;
      for (const one of all) if (one.on) { const [x, , z] = one.p.at; one.p.show(Math.hypot(x - camera.position.x, z - camera.position.z) < SHADOW || seen(camera, x, -z)); }
      if (dt <= 0) return;
      wanted = Math.min(dark > 0.6 ? NIGHT : DAY, rain > 0.15 ? RAIN : DAY);
      const { position: { x, z } } = camera, at = { x, y: -z }, about = [...others, ...this.shapes];
      if ((due -= dt) < 0) {
        due = 2 + Math.random() * 3;
        if (lines.some(({ p }) => p.some(([u, v]) => Math.hypot(u - at.x, v - at.y) < GONE - 25))) { hire(Math.min(looks.length, wanted)); const idle = all.find((o) => !o.on); if (idle && all.filter((o) => o.on).length < wanted) put(idle, at, 45, GONE - 5, camera); }
      }
      for (const one of all) {
        if (!one.on) continue;
        const { p } = one, here = { x: p.at[0], y: -p.at[2] };
        if (far(one, at) > GONE || (all.filter((o) => o.on).length > wanted && !seen(camera, here.x, here.y))) { off(one); continue; }
        const goes = stroll(one, dt, about.filter((o) => Math.hypot(o.x - here.x, o.y - here.y) > 0.05), room), next = along(one.line, one.u + one.dir * 1.3, one.aside);
        p.move(dt, goes ? { to: [next.x, -next.y], through: true, speed: one.speed } : {});
      }
    },
  };
}
