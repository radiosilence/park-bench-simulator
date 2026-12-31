import * as THREE from "three";
import { about, BEHIND, pavement, standsAt, VAN } from "../sim/deliveries.js";
import { wayRound } from "../sim/footing.js";
import { waysOf } from "../sim/refuse.js";
import { createHands, face, handy, HIDDEN, stay, through, walk } from "./errands.js";
import { TAU, clamp, smooth, Spring } from "./motion.js";
import { cap, flatCap } from "./people.js";
import { shade } from "./skin.js";
import { builder } from "./solids.js";
import { SHOWN, wheelParts } from "./vehicles.js";

// The vans of sim/deliveries.js, and whoever drives them: out of the cab, down with the ramp behind, and over the pavement to a shop with what it has ordered on two wheels. They belong to nobody in
// particular, and there is nothing written on them.

const c = (hex) => new THREE.Color(hex), DARK = c("#333b42"), GLASS = c("#56697a"), AMBER = c("#ffb43c"), TAIL = c("#e2402f"), LINING = c("#b5a888"), GLOOM = c("#23282d"), CARD = c("#b08a5c"), LIT = -1, GLOWS = -2;
const PAINT = [["#ece6d6", "#4f8a8b"], ["#dfe3df", "#b8623f"], ["#e6dcc2", "#50633f"]].map((pair) => pair.map(c));
const FAR = 240, WHEEL = 0.36, SWINGS = 1.5, LONG = 150; // metres beyond which nobody gets out, metres, seconds that the ramp takes, and seconds after which nothing more is fetched
const DOWN = Math.PI / 2 + Math.asin((VAN.floor - 0.03) / VAN.ramp), FOOT = VAN.rear + Math.cos(DOWN - Math.PI / 2) * VAN.ramp, INSIDE = 1.2; // how far the ramp turns, metres from the middle to where it meets the road, and to where the dark begins

/** Built driving towards -z, its middle over the origin. */
function vanParts(b, [body, band]) {
  const W = VAN.half, front = -VAN.nose, back = VAN.rear, long = back + 1.15, mid = (back - 1.15) / 2, top = 2.78;
  const side = (s, points, colour, code) => { const at = points.map(([y, z]) => [s * (W - 0.05), y, z]); for (let i = 1; i + 1 < at.length; i++) b.tri(at[0], at[i], at[i + 1], colour, code, [s, 0, 0], [s, 0, 0], [s, 0, 0]); };
  const across = ([y0, z0], [y1, z1], colour, code, w = W - 0.05) => b.quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1], colour, code);
  b.box(0, 0.44, 0.5, 1.5, 0.16, 4.7, DARK);
  // The cab: a short bonnet, a sloping windscreen, and the front of the box over its roof.
  const line = [[0.42, front], [0.98, front], [1.2, front + 0.55], [2.06, front + 1.18], [2.12, -1.15], [0.42, -1.15]];
  for (const s of [-1, 1]) {
    side(s, line, body);
    b.quad([s * (W - 0.035), 1.24, front + 0.74], [s * (W - 0.035), 1.24, -1.42], [s * (W - 0.035), 1.94, -1.42], [s * (W - 0.035), 1.94, front + 1.2], GLASS, LIT);
    b.box(s * (W - 0.04), 1.1, -1.38, 0.04, 1.3, 0.02, shade(body, 0.72)); b.box(s * (W - 0.04), 1.1, front + 0.66, 0.04, 1.1, 0.02, shade(body, 0.72)); b.box(s * (W - 0.02), 1.12, -1.55, 0.05, 0.04, 0.16, DARK); b.box(s * (W + 0.1), 1.42, front + 0.72, 0.18, 0.3, 0.1, DARK);
    b.box(s * 0.74, 0.8, front - 0.01, 0.34, 0.2, 0.05, c("#fff3d6"), GLOWS); b.box(s * 0.94, 0.8, front - 0.005, 0.08, 0.18, 0.05, AMBER);
    b.box(s * (W - 0.14), 0.46, front + 1.15, 0.24, 0.5, 0.9, shade(DARK, 0.7)); b.box(s * (W - 0.14), 0.46, 1.85, 0.24, 0.3, 0.9, shade(DARK, 0.7));
  }
  across([0.42, front], [0.98, front], body); across([0.98, front], [1.2, front + 0.55], shade(body, 0.95)); across([1.2, front + 0.55], [2.06, front + 1.18], GLASS, LIT); across([2.06, front + 1.18], [2.12, -1.15], shade(body, 0.95)); across([2.04, front + 1.2], [top, -1.15], shade(body, 0.9));
  for (const s of [-1, 1]) side(s, [[2.06, front + 1.22], [top, -1.15], [2.06, -1.15]], shade(body, 0.92));
  b.box(0, 0.5, front - 0.02, W * 2 - 0.1, 0.18, 0.1, DARK); b.box(0, 0.86, front - 0.005, 0.9, 0.12, 0.03, shade(body, 0.6));
  // The box, which is hollow, with its lining, a rail along it, and what is still to go out on either side.
  for (const s of [-1, 1]) {
    b.box(s * (W - 0.02), (top + VAN.floor) / 2, mid, 0.04, top - VAN.floor, long, body); b.box(s * (W + 0.002), 1.0, mid, 0.012, 0.34, long - 0.02, band); b.box(s * (W - 0.07), 1.7, 2.1, 0.03, 2.05, 1.76, LINING); b.box(s * (W - 0.1), 1.35, 2.1, 0.03, 0.1, 1.76, shade(LINING, 0.7));
    b.box(s * (W - 0.05), 1.6, back - 0.02, 0.1, 2.1, 0.05, shade(body, 0.82)); b.box(s * (W - 0.1), 0.44, back - 0.05, 0.18, 0.13, 0.08, TAIL, SHOWN);
    for (const [n, [z, y, h, d]] of [[1.45, 0.2, 0.4, 0.44], [1.45, 0.58, 0.34, 0.4], [1.94, 0.17, 0.34, 0.42], [1.44, 0.9, 0.28, 0.36]].entries()) if (s > 0 || n < 3) b.box(s * (W - 0.28), VAN.floor + 0.03 + y, z, 0.34, h, d, shade(CARD, 0.8 + 0.1 * ((n * 7) % 3)));
  }
  b.box(0, top, mid, W * 2, 0.05, long, shade(body, 0.96)); b.box(0, VAN.floor - 0.02, mid, W * 2 - 0.04, 0.07, long, shade(LINING, 0.62)); b.box(0, 2.6, back - 0.02, W * 2 - 0.1, 0.32, 0.05, shade(body, 0.9)); b.box(0, 0.42, back + 0.0, W * 2 - 0.5, 0.1, 0.06, DARK);
  b.box(0, 1.66, INSIDE, W * 2 - 0.06, 2.2, 0.02, GLOOM); b.box(0, 2.7, 2.2, 0.5, 0.04, 0.12, c("#fff3d6"), GLOWS);
}
/** The door behind, shut: hung along its lower edge, with its inside, which is walked on, towards -z. */
function rampParts(b, [body]) { const w = VAN.half * 2 - 0.22; b.box(0, VAN.ramp / 2, 0.02, w, VAN.ramp, 0.04, shade(body, 0.95)); b.box(0, VAN.ramp / 2, -0.012, w - 0.1, VAN.ramp - 0.06, 0.02, shade(LINING, 0.6)); for (let i = 1; i < 7; i++) b.box(0, (i * VAN.ramp) / 7, -0.03, w - 0.2, 0.03, 0.02, DARK); for (const s of [-1, 1]) b.box(s * 0.5, VAN.ramp - 0.14, 0.05, 0.05, 0.2, 0.03, DARK); }

const LOOKS = [
  { manner: { speed: 1.35, build: 1.06, arms: 0.5, brisk: 1.1, curious: 0.5 }, coat: "#4f8a8b", legs: "#46525c", hair: "#3b322e", skin: "#8b5a3d", shoes: "#3a3430", gloves: "#3f4a52", skirt: 0.84, head: { draw: cap("#46525c") } },
  { manner: { speed: 1.3, tall: 0.96, arms: 0.45, brisk: 1.1, curious: 0.6 }, coat: "#b8623f", legs: "#3e4650", hair: "#6b4a35", shoes: "#3a3430", skirt: 0.84, open: false, head: { bun: true } },
  { manner: { speed: 1.2, build: 1.14, arms: 0.4, curious: 0.5 }, coat: "#50633f", legs: "#5a5348", hair: "#b9b4a6", skin: "#c98f68", shoes: "#3a3430", skirt: 0.84, head: { draw: flatCap("#6a6450") } },
].map((look) => handy(look, ["truck", "boxes", "greens", "bread"]));

export function createDeliveries({ world, traffic, comers, doors, material, casts, group, ground, calm }) {
  const rig = new THREE.Group(), hang = new THREE.Group(), made = new Map(), pitch = new Spring(0.95, 0.35), roll = new Spring(0.9, 0.4), heave = new Spring(1.3, 0.35);
  const mesh = (build) => { const b = builder(); build(b); const m = new THREE.Mesh(b.geometry(), material); m.frustumCulled = false; m.userData.moves = true; casts.add(m); return m; };
  const shapesOf = (look) => { if (!made.has(look)) made.set(look, [vanParts, rampParts].map((parts) => { const b = builder(); parts(b, PAINT[look]); return b.geometry(); })); return made.get(look); };
  let body = null, ramp = null, flash = null, wheels = [], place = null, turn = 0, others = () => [], closed = () => false, blink = 0, served = null, k = 0, opens = false, dressed = -1;
  function build() {
    const pair = (b) => { for (const s of [-1, 1]) { const one = builder(); wheelParts(one, WHEEL); const { position: p, normal, tint } = one.geometry().attributes, at = (a, i) => [a.getX(i) + (a === p ? s * 0.88 : 0), a.getY(i), a.getZ(i)]; for (let i = 0; i < p.count; i += 3) b.tri(at(p, i), at(p, i + 1), at(p, i + 2), new THREE.Color().fromBufferAttribute(tint, i), 0, at(normal, i), at(normal, i + 1), at(normal, i + 2)); } };
    wheels = [-1, 1].map((s) => { const m = mesh(pair); m.position.set(0, WHEEL, s * VAN.axle); return m; });
    body = mesh((b) => vanParts(b, PAINT[0])); ramp = mesh((b) => rampParts(b, PAINT[0])); ramp.position.set(0, VAN.floor + 0.01, VAN.rear);
    const b = builder(); for (const s of [-1, 1]) { b.box(s * (VAN.half - 0.1), 0.58, VAN.rear - 0.04, 0.18, 0.1, 0.08, AMBER, SHOWN); b.box(s * 0.94, 0.8, -VAN.nose - 0.012, 0.085, 0.18, 0.05, AMBER, SHOWN); }
    flash = new THREE.Mesh(b.geometry(), material); flash.frustumCulled = false;
    hang.add(body, ramp, flash); rig.rotation.order = "YXZ"; rig.add(hang, ...wheels); group.add(rig);
  }
  /** Forward and to the left of it, of a place on the ground. */
  const own = (x, y) => { const e = Math.sin(place.yaw), n = Math.cos(place.yaw), dx = x - place.x, dy = y - place.y; return [dx * e + dy * n, dy * e - dx * n]; };
  /** As the ground is, and up the ramp and on the floor of the van behind it. */
  function floor(x, y) {
    if (!place || k < 0.9) return ground(x, y);
    const [on, left] = own(x, y);
    if (Math.abs(left) > VAN.half || on < -FOOT || on > 1) return ground(x, y);
    const up = Math.min(1, (FOOT + on) / (FOOT - VAN.rear)), foot = ground(...about(place, -FOOT, left));
    return foot + (place.z + VAN.floor + 0.02 - foot) * up;
  }
  const crew = createHands({ material, casts, group, ground: floor, calm }, LOOKS, 720), here = (who) => [who.p.at[0], -who.p.at[2]], pushes = { long: 0.7 };
  const holds = { doors, others: () => others() };

  function* works(who, call, still) {
    const p = standsAt(waysOf(world)[traffic.van.way], call.s), { things } = who.p, { door, goods, trips } = call, before = [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7], round = () => others();
    const beside = pavement(world, p, -VAN.rear - 0.55), foot = pavement(world, p, -BEHIND), step = pavement(world, p, 2), behind = (x, y) => { const [on, left] = own(x, y); return on < -VAN.rear - 0.1 && on > -BEHIND - 1 && left > -1.1 && left < 5; };
    const goes = function* (to, more) { const way = wayRound(world, here(who), to, { also: behind }); if (way) yield* walk(who, way, { others: round, ...more }); };
    /** With a hand on the ramp for as long as it moves. */
    const swings = function* (open) {
      yield* goes(beside ?? foot); yield* face(who, p.yaw + Math.PI / 2);
      opens = open;
      yield* stay(SWINGS + 0.3, () => ({ face: p.yaw + Math.PI / 2, look: false, lean: 0.3 * k, crouch: 0.16 * k, hands: [null, { at: grip(), pole: [0.7, -0.6, 0] }] }));
    };
    who.enters = true; yield* walk(who, [step], { stop: 0.2 }); who.enters = false;
    yield* swings(true);
    for (let i = 0; i < trips && still() && (i === 0 || traffic.van.wait < LONG); i++) {
      yield* up(i > 0);
      for (let t = 0; t < 3;) t += yield HIDDEN;
      things.load = goods;
      yield* down(1.0);
      yield* goes(before, pushes);
      for (let t = 0; t < 12 && closed(door.shop);) t += yield {};
      if (!closed(door.shop)) {
        yield* through(who, { door, from: before }, false, holds);
        for (let t = 0; t < 5 + i * 2;) t += yield HIDDEN;
        things.load = "truck";
        yield* through(who, { door, from: before }, true, holds);
      }
      yield* goes(foot, pushes);
    }
    yield* up(true);
    for (let t = 0; t < 1.6;) t += yield HIDDEN;
    things.load = null;
    yield* down();
    yield* swings(false);
    yield* goes(step);
    who.enters = true; yield* walk(who, [about(p, 2, 0.3)], { stop: 0.2 });

    function* up(loaded) { yield* goes(foot); yield* goes(about(p, -BEHIND, 0), loaded ? pushes : undefined); who.enters = true; yield* walk(who, [about(p, -0.4, 0)], { stop: 0.2, speed: 0.95 }); }
    function* down(speed = 1.1) { yield* walk(who, [about(p, -BEHIND, 0)], { stop: 0.2, speed: speed * 0.9 }); who.enters = false; yield* walk(who, [foot], { others: round, speed, ...pushes }); }
  }
  /** Where the hand of whoever moves the ramp is: on the edge of it. */
  const grip = () => { const a = smooth(k) * DOWN, [x, y] = about(place, -VAN.rear - Math.sin(a) * 0.95, VAN.half - 0.14); return [x, place.z + VAN.floor + Math.cos(a) * 0.95, -y]; };
  const cleared = () => { served = null; for (const who of crew.all) if (who.on) crew.stop(who); };

  return {
    crew,
    get shapes() { const way = crew.shapes; return [...way, ...crew.all.filter((o) => o.on && o.p.mesh.visible && o.p.things.load).map(({ p }) => ({ x: p.at[0] + Math.sin(p.body.yaw.x) * 0.85, y: -p.at[2] + Math.cos(p.body.yaw.x) * 0.85, r: 0.28, pushed: true })), ...(place && k > 0.5 ? [0.4, 1.2].map((d) => { const [x, y] = about(place, -VAN.rear - d, 0); return { x, y, r: 0.95, pushed: true }; }) : [])]; },
    get about() { return crew.about; },
    /** Where the van is, as town.driving has the rest, or nothing. */
    get driving() { return place && { ...place, bus: false, long: VAN.nose + 0.8, speed: traffic.van?.speed ?? 0, id: "van" }; },
    /** The lamp in the back of it. */
    get glows() { if (!place || k < 0.4) return []; const e = Math.sin(place.yaw), n = Math.cos(place.yaw); return [{ x: place.x - e * VAN.rear, y: place.y - n * VAN.rear, out: [-e, -n], half: 0.85, deep: 3.4 * k, spread: 0.3, hue: "#fff0cf" }]; },
    move(dt, { at, seen, about: around, within }) {
      const { van } = traffic;
      others = () => around().filter((o) => !o.pushed); closed = (shop) => within === shop;
      if (comers.turns !== turn) { turn = comers.turns; cleared(); opens = false; k = 0; }
      rig.visible = !!van;
      if (!van) { if (place) { cleared(); place = null; opens = false; k = 0; } return; }
      if (!body) build();
      if (dressed !== van.run.look) { dressed = van.run.look; [body.geometry, ramp.geometry] = shapesOf(dressed); }
      place = traffic.place(traffic.lanes[van.way], van);
      const near = Math.hypot(place.x - at.x, place.y - at.y) < FAR, call = van.at === null ? null : van.run.calls[van.at];
      if (dt > 0) {
        const bump = van.speed > 1 ? 0.3 * Math.sin(place.s * 1.7) * Math.sin(place.s * 0.31) : 0;
        pitch.to(clamp(van.pull * 0.016, -0.05, 0.04), dt); roll.to(0.004 * bump, dt); heave.to(0.02 * bump, dt); blink += dt;
        k = clamp(k + (opens && call ? dt : -dt) / SWINGS, 0, 1);
      }
      rig.position.set(place.x, place.z, -place.y); rig.rotation.set(place.slope, -place.yaw, 0);
      hang.position.y = heave.x; hang.rotation.set(pitch.x, 0, roll.x);
      ramp.rotation.x = smooth(k) * DOWN;
      wheels.forEach((m, i) => m.rotation.set(-(place.s / WHEEL) % TAU, i ? 0 : -clamp(place.steer, -0.5, 0.5), 0, "YXZ"));
      flash.visible = van.slow > 0.1 && blink % 1.1 < 0.55;
      if (near && call && served !== call && van.speed < 0.05 && dt > 0) {
        served = call;
        const who = crew.free(LOOKS.length, van.run.look), step = pavement(world, standsAt(waysOf(world)[van.way], call.s), 2);
        if (who && step) { const [x, y] = about(place, 2, 0.3); crew.start(who, [x, y], place.yaw - Math.PI / 2, works(who, call, () => traffic.van?.at === van.at)); }
      } else if (!near || !call) { for (const who of crew.all) if (who.on) crew.stop(who); if (!near) { opens = false; served = null; } }
      crew.move(dt, seen);
      van.busy = near && !!call && (crew.all.some((o) => o.on) || k > 0);
    },
  };
}
