// The inside of a place that can be gone into, with the street behind through a front that is open. What is in it and where is in
// draw/chicken.js, draw/grocer.js, draw/pub.js and draw/cafe.js; the way in, the light, whoever serves and what is handed over are the same in
// all of them. Where there are `seats` what is asked for stays on the counter, and can be had there or at a table, from draw/had.js.
// Nothing of it is drawn until somebody goes in. Everything is in metres as draw/shopkit.js has them.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { chickenShop } from "./chicken.js";
import { grocer } from "./grocer.js";
import { pub } from "./pub.js";
import { cafe } from "./cafe.js";
import { createHad } from "./had.js";
import { serving } from "./glass.js";
import { createPerson } from "./people.js";
import { CUFF, gripHand, SKIN, WOOL } from "./hands.js";
import { face, frontsShape } from "./shopfronts.js";
import { FLOOR } from "./shopkit.js";
import { LAMPS, PRINT } from "./vehicles.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p), rad = Math.PI / 180, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ROOMS = { chicken: chickenShop, grocer, pub, cafe };
const PACE = 1.55, CARRIED = [0.13, -0.27, -0.46]; // metres a second up an aisle, and where a thing in the hand is from the eyes
/** Light from the tubes on the ceiling, in two tones like everything else. No sun gets in, and no dusk. */
const ROOM = /* glsl */ `
  lamp = vec4(vTint * (vBase < -5.5 ? 1.04 : mix(0.68, 1.02, smoothstep(-0.06, 0.1, dot(n, uTubes)))), 1.0);`;
/** The same where it comes from lamps that hang about the room: warm close to one, and less of it further off. */
const LAMPLIT = /* glsl */ `
  if (vBase < -5.5) lamp = vec4(vTint * 1.04, 1.0);
  else {
    float lit = 0.0;
    for (int i = 0; i < LAMPS_HERE; i++) { vec3 to = uLampsAt[i] - vWorld; float far = length(to); lit = max(lit, smoothstep(3.6, 0.7, far) * smoothstep(-0.12, 0.28, dot(n, to / far))); }
    vec3 to = uFire.xyz - vWorld; float far = length(to), fire = uFire.w * smoothstep(3.4, 0.5, far) * smoothstep(-0.1, 0.3, dot(n, to / far));
    lamp = vec4(vTint * mix(uWarm * mix(0.5, 0.66, smoothstep(-0.5, 0.6, n.y + 0.5 * n.z)), uWarm * vec3(1.06, 1.02, 0.96), lit) + vTint * fire * vec3(0.42, 0.17, 0.04), 1.0);
  }`;
/** What takes a front away a grain at a time, so that whoever walks in never sees the painted window give way to the real one. */
const FADES = /* glsl */ `if (uPart > 0.0 && 0.6 * hash21(floor(gl_FragCoord.xy / 2.0)) + 0.4 * noise2(vWorld.xy * 5.0 + vWorld.zz) < uPart * 1.02) discard;
${LAMPS}`;
const FADE = 0.55, SWING = 1.75; // seconds that it takes, and how far round a door goes
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/**
 * The inside of `shop`, which has a `room` and somebody at work in it, the `who`th of those with one like it. `shut` is its front
 * as it is from outside. It is fitted out the first time that somebody goes in.
 */
export function createCounter(shop, who, { plate, material, ground, shut, calm = false }) {
  const [ax, ay, bx, by] = shop.wall, full = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / full, dy = (by - ay) / full, z = face(builder(), shop.wall, ground).at(0, 0, 0)[1];
  const stairs = shop.entry?.wide ?? 0, room = ROOMS[shop.room](shop, full - stairs, who), { kept, home: HOME, handed: HANDED } = room; // the way up to the flats is beside the shop
  const group = new THREE.Group(), out = v3(dy, 0, dx), way = new THREE.Matrix4().makeBasis(v3(dx, 0, -dy), v3(0, 1, 0), out).setPosition(ax + dx * stairs, z, -(ay + dy * stairs)), tubes = out.clone().multiplyScalar(0.62).addScaledVector(v3(dx, 0, -dy), 0.3).add(v3(0, 0.72, 0)).normalize();
  const { lamps = [], warm, fire, leaves = [], seats = [], folk = [] } = room, glow = { value: new THREE.Vector4(0, 0, 0, 0) }, gone = { value: 0 };
  const indoors = solidMaterial({ ...plate, uTubes: { value: tubes }, uWarm: { value: v3(...(warm ?? [1, 1, 1])) }, uFire: glow, uLampsAt: { value: lamps.map((p) => v3(...p).applyMatrix4(way)) } }, lamps.length ? { marks: LAMPLIT.replace("LAMPS_HERE", lamps.length), settles: false, head: `uniform vec3 uWarm, uLampsAt[${lamps.length}]; uniform vec4 uFire;` } : { marks: ROOM, settles: false, head: "uniform vec3 uTubes;" });
  const outside = shut.material, fading = solidMaterial({ ...plate, uPart: gone }, { marks: FADES, head: "uniform float uPart;" });
  if (fire) { const p = v3(...fire).applyMatrix4(way); glow.value.set(p.x, p.y, p.z, 1); }
  group.applyMatrix4(way);
  const put = (shape, paint = indoors) => { const m = new THREE.Mesh(shape, paint); m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; }, add = (build) => { const b = builder(); build(b); return put(b.geometry()); };
  // Shops are drawn deeper than some of the buildings that they are in. What a neighbour has in here is put just behind the walls of the room before they are drawn.
  const shell = add((b) => { const [x0, x1, high, deep] = room.walls, L = x0 - 0.03, R = x1 + 0.03, U = high + 0.05, D = FLOOR - 0.05, B = deep - 0.05; for (const four of [[[L, D, B], [R, D, B], [R, U, B], [L, U, B]], [[L, D, 0], [L, D, B], [L, U, B], [L, U, 0]], [[R, D, 0], [R, D, B], [R, U, B], [R, U, 0]], [[L, D, 0], [R, D, 0], [R, D, B], [L, D, B]], [[L, U, 0], [R, U, 0], [R, U, B], [L, U, B]]]) b.quad(...four, c(shop.front), 0, [0, 1, 0]); });
  shell.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide });
  shell.renderOrder = 1;
  const first = add((b) => b.box(0, 0, 0, 0.01, 0.01, 0.01, c(shop.front))); // something for the shaders to be made ready with
  add((b) => b.box(0, 0, 0, 0.01, 0.01, 0.01, c(shop.front))).material = fading;
  const back = way.clone().invert(), world = ([x, y, d]) => v3(x, y, d).applyMatrix4(way), faces = (Math.atan2(-out.x, out.z) * 180) / Math.PI, eye = world(room.eye);
  const aisle = room.aisle && new THREE.CatmullRomCurve3(room.aisle.map(([x, d]) => v3(x, room.eye[1], d)), false, "centripetal"), long = aisle?.getLength() ?? 0;
  /** How far up the aisle somebody has to be to have so many metres of the room behind them. */
  const upTo = (d) => { for (let k = 0; k <= 100; k++) if (aisle.getPointAt(k / 100).z <= d + 0.005) return (k / 100) * long; return long; };
  const stops = Object.fromEntries(Object.entries(kept).filter(([, { stop }]) => stop).map(([kind, { stop }]) => [kind, upTo(stop)]));
  const legs = { at: 0, v: 0, far: 0, sway: 0, wants: 0, leaves: 0 }; // how far up the aisle, how fast, how far they have gone in all, and for how long they have been walking at the door
  let goods = {}, staff = null, arm = null, cat = null, time = 0, had = null, pouring = null, flames = [], doorsAt = 0, fade = null, sat = null, laden = 0;
  const company = [], hinged = [];
  function fitOut() {
    group.remove(first); first.geometry.dispose();
    add(room.furnish);
    put(frontsShape([{ ...shop, wall: [0, 0, full, 0], open: "through" }], () => 0), material).position.x = -stairs;
    goods = Object.fromEntries(Object.entries(room.goods ?? {}).map(([kind, build]) => [kind, [build].flat().map((one) => { const m = add(one); m.rotation.order = "YXZ"; return m; })]));
    if (aisle) arm = add((b) => { gripHand(b, 0.034, 0.06); for (const [from, to, r0, r1, colour] of [[0, 0.16, 0.021, 0.026, SKIN], [0.15, 0.2, 0.037, 0.038, CUFF], [0.19, 0.6, 0.036, 0.05, WOOL]]) b.tube([from, to].map((k, i) => [0.068 + 0.32 * k, 0.048 - 0.62 * k, 0.055 + 0.72 * k, i ? r1 : r0]), colour, { sides: 14 }); });
    if (seats.length) had = createHad({ group, material: indoors });
    if (room.dog) { cat = add(room.dog.build); cat.position.set(...room.dog.at); cat.rotation.y = room.dog.turn; }
    if (fire) flames = [0, 1, 2, 3, 4].map((i) => { const m = add((b) => { for (const [r, h, colour] of [[0.075, 0.34, "#e8622a"], [0.05, 0.24, "#ffb13c"], [0.026, 0.13, "#fff0b0"]]) b.add(new THREE.ConeGeometry(r, h, 7).scale(0.55, 1, 1), c(colour), new THREE.Matrix4().makeTranslation(-0.02 * (0.09 - r) * 20, h / 2, 0), PRINT); }); m.position.set(fire[0] - 0.02, fire[1] + 0.06, fire[2] - 0.34 + i * 0.17); return m; });
    for (const { at, build } of leaves) { const m = add(build); m.material = outside; m.position.set(...at); hinged.push(m); }
    const casts = { add: (m) => { m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; } };
    folk.forEach((one, i) => {
      const p = createPerson(one.look, { material: indoors, casts, ground: () => FLOOR, seed: 51 + who * 9 + i * 7, calm });
      if (one.sit) p.sitDown(one.sit); else p.place(...one.stand, one.yaw);
      p.show();
      const glass = add((b) => serving(b, one.has, { left: 0.35 + 0.13 * ((i * 3) % 5) }));
      glass.position.set(...one.rest);
      company.push({ ...one, p, glass, t: 3 + i * 4.3, every: 13 + ((i * 7) % 9) });
      for (let k = 0; k < 30; k++) keeps(company.at(-1), 1 / 15, null);
    });
    if (room.cat) { cat = put(room.cat.shape().geometry()); cat.position.set(...room.cat.at); cat.rotation.y = -0.9; }
    staff = createPerson(room.staff, { material: indoors, casts: { add: (m) => { m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; } }, ground: () => FLOOR, seed: 23 + who, calm });
    staff.show();
  }
  /** Whoever is always in: a mouthful now and then, a look at whoever they are with, and one at whoever has come in. */
  function keeps(one, dt, seen) {
    const { p, glass, rest, sit, stand } = one, t = (one.t += dt) % one.every, up = calm ? 0 : ease((t - 1) / 1.1) * (1 - ease((t - 3.1) / 1.1)), talks = !up && t > 5 && t < 9.5, mate = typeof one.mate === "number" ? company[one.mate]?.p.at : one.mate;
    const [x, y, z] = rest, look = seen && (greets > 2 || t > one.every - 2.5) ? seen : mate ? (typeof one.mate === "number" ? [mate[0], mate[1] + 1.2, mate[2]] : mate) : null;
    const lift = (b) => { const m = b.chestAt(0.05, 0.47, 0.2); return { at: [x + (m[0] - x) * up, y + 0.075 + (m[1] - y - 0.075) * up + 0.05 * Math.sin(Math.PI * up), z + (m[2] - z) * up], pole: [0.7, -0.7, -0.2] }; };
    p.move(dt, { ...(sit ? { sit, to: sit.stand } : { to: stand, face: one.yaw }), look, nod: -0.16 * up, smiles: look === seen ? 1 : talks ? 0.8 : 0.35, hands: [talks ? (b) => ({ at: b.chestAt(-0.2, 0.2 + 0.05 * Math.sin(b.time * 3.1), 0.3 + 0.03 * Math.cos(b.time * 2.3)), pole: [-0.7, -0.6, -0.2] }) : null, up > 0.01 || t < 1.1 || (t > 4 && t < 4.5) ? lift : null] });
    const held = up > 0.02 && p.body.joints.hands[1];
    if (held) { const f = p.body.trunk.front; glass.position.set(held[0] + f[0] * 0.03, held[1] - 0.06, held[2] + f[2] * 0.03); glass.rotation.set(0, Math.atan2(-f[0], -f[2]), 0); } else { glass.position.set(x, y, z); glass.rotation.set(0, 0, 0); }
  }
  group.visible = false;
  const asked = [], home = { to: HOME, face: Math.PI };
  let job = null, greets = 0; // seconds left of a wider smile
  const goodOf = ({ kind, which = 0 }) => goods[kind][which % goods[kind].length], turned = (kind) => room.turned?.[kind] ?? 0;
  /** Where the things that somebody has go, on the bar or on the table that they are at. */
  const restsAt = (i, n) => { if (sat === null) return [HANDED[0] - (i - (n - 1) / 2) * room.apart, HANDED[1], HANDED[2] + 0.08]; const { rests: [x, y, z], along: [u, w] } = seats[sat]; return [x + u * i, y, z + w * i]; };
  const eyeAt = () => eye.copy(world(sat === null ? room.eye : seats[sat].eye));
  /** What is being got ready behind the bar: a glass that fills as it is pulled, or the thing itself. */
  function ready(kind, left) { if (!pouring) pouring = put(had.shape(kind, left)); pouring.geometry = had.shape(kind, left); pouring.visible = true; return pouring; }
  function reset() { asked.length = 0; job = null; sat = null; laden = 0; eyeAt(); had?.clear(true); if (pouring) pouring.visible = false; for (const m of Object.values(goods).flat()) m.visible = false; if (arm) arm.visible = false; greets = 6; Object.assign(legs, { at: 0, v: 0, sway: 0, leaves: 0 }); stand(); staff.place(...HOME, Math.PI); staff.move(1 / 30, home); }
  /** Puts the eyes where the feet are. */
  function stand() { if (aisle) { aisle.getPointAt(clamp(legs.at / long, 0, 1), eye); if (!calm) eye.y += 0.02 * legs.sway * (Math.abs(Math.sin((legs.far / 0.72) * Math.PI)) - 0.5); eye.applyMatrix4(way); } }
  const settled = (at) => Math.abs(legs.at - at) < 0.05 && Math.abs(legs.v) < 0.25;
  /** What is on the shelves: up to it, a hand out for it, whatever else has been asked for on the way back, and all of it on the counter. */
  function helps(dt, carried) {
    const { stage, items } = job, now = items.at(-1), next = (stage) => { job.stage = stage; job.t = 0; };
    if (stage === "goes") { if (calm) return next("puts"); job.looks = kept[now.kind].at; if ((settled(stops[now.kind]) && job.t > 0.3) || job.t > 5) next("picks"); }
    else if (stage === "picks") {
      job.held = job.t > 0.4 ? now : job.held;
      if (job.t < 0.75) return;
      if (asked[0] && stops[asked[0].kind] !== undefined && !items.some(({ kind }) => kind === asked[0].kind)) { items.push(asked.shift()); next("goes"); } else next("brings");
    } else if (stage === "brings") { job.looks = HANDED; if (settled(long) || job.t > 5) next("puts"); }
    else {
      // One after another, side by side, and then all of it into the bag.
      const each = 0.5, all = items.length * each + 0.9, k = ease((job.t - all) / 0.55);
      job.held = null;
      items.forEach((one, i) => {
        const t = job.t - i * each, m = goodOf(one), x = HANDED[0] + (i - (items.length - 1) / 2) * 0.15, lies = one.kind === "choc" || one.kind === "lolly";
        if (t < 0) { if (i === items.length - 1 && !calm) job.held = one; return; }
        if (one.from === undefined) one.from = calm ? null : carried.clone();
        m.visible = k < 1;
        m.position.set(x, HANDED[1] + (lies ? 0.012 : 0), HANDED[2]);
        if (one.from) m.position.lerpVectors(one.from, m.position.clone(), ease(t / 0.35));
        m.rotation.set(one.kind === "lolly" ? -Math.PI / 2 : 0, 0, 0);
        m.position.y += 0.1 * Math.sin(Math.PI * k) - 0.75 * k * k; m.position.z += 1.35 * k;
        if (t > 0.35 && one.then) { one.then({ last: i === items.length - 1, many: items.length }); one.then = null; }
      });
      if (k >= 1) job = null;
    }
  }
  const eyeNear = (seen) => { const [x, , d] = v3().copy(seen).applyMatrix4(back).toArray(), [u] = leaves[0].at; return Math.hypot(x - (u + leaves.at(-1).at[0]) / 2, d); };
  /** The front is all there again, or all gone. */
  function settle() { const { to } = fade; fade = null; Object.assign(shut, { material: outside, renderOrder: 0, visible: !to }); group.visible = !!to; gone.value = to; }
  return {
    group, shop, faces, eye,
    /** Whether there is an aisle to go up and down. */
    aisle: !!aisle,
    /** Whether they are close enough to the counter to talk over it. Until then the labels of what is behind it would hide whoever is there. */
    get near() { return !aisle || legs.at > long - 1.9; },
    /** How far they have walked in here. */
    get far() { return legs.far; },
    /** Where a thing is kept, in the world. */
    at: (kind) => world(kept[kind].at),
    /** Whether it is on the shelves, for whoever wants it to take. */
    helps: (kind) => stops[kind] !== undefined,
    get busy() { return !!job || asked.length > 0; },
    show(on, at_once = calm) {
      if (on === (group.visible && fade?.to !== 0)) return;
      if (on) { if (!staff) fitOut(); if (!group.visible) { reset(); gone.value = 0; doorsAt = 0; } }
      group.visible = shut.visible = true;
      // It goes over the room behind it for as long as there is any of it.
      Object.assign(shut, { material: fading, renderOrder: 3 });
      fade = { to: on ? 1 : 0 };
      if (at_once) { gone.value = fade.to; settle(); }
    },
    /** Whether it can be sat down in, and what is asked for can be had here. */
    seats: seats.map(({ words, at }, i) => ({ i, words, at: world(at) })),
    get sat() { return sat; },
    /** Sits down at one of the tables, or gets up from it with nothing. The eyes are there at once, and whoever moves them brings along what they had. Returns which way they look, clockwise from the back of the room, and how far down. */
    sits(i) { sat = i; eyeAt(); had.clear(); return i === null ? { bearing: 0, pitch: -8 } : seats[i]; },
    /** How much whoever is being served has their hands full, from 0 to 1. */
    carry(much) { laden = much; },
    /** What somebody has in front of them, the last that they asked for first. */
    get mine() { return had ? had.items.filter(({ left }) => left > 0.001).map(({ kind, left }) => ({ kind, left })).reverse() : []; },
    place: (kind) => { const it = had.items.find((i) => i.kind === kind); return it && world([it.mesh.position.x, it.mesh.position.y + 0.12, it.mesh.position.z]); },
    /** Has some of it, and calls `then` as it goes down, which says how much is left. */
    sup: (kind, then) => !!had && !job && had.sup(kind, then),
    get supping() { return !!had?.supping; },
    /** Puts something down in front of them that they came in with. */
    stand(kind, left) { had?.stand(kind, left); },
    way: room.way?.map(([x, d]) => world([x, room.eye[1], d])) ?? null,
    hum: !!room.hum, bell: !!room.bell,
    /** Asks for something, the `which`th kind of it if there are several, and calls `then` as it is put on the counter. */
    ask(kind, then, which) { asked.push({ kind, then, which }); },
    /** Walks up the aisle, or back down it with less than nothing. Says so when somebody has walked back as far as the door and means to go on. */
    stroll(dt, ahead) { legs.wants = job ? 0 : ahead; legs.leaves = !job && ahead < -0.3 && legs.at < 0.03 ? legs.leaves + dt : 0; return legs.leaves > 0.12; },
    /** Turns whoever is being served to what they are after, while they are after it. */
    turn(dt, gaze) {
      if (!aisle || calm || !job) return;
      const to = v3(...(job.looks ?? HANDED)).applyMatrix4(way).sub(eye), yaw = Math.atan2(to.x, -to.z) / rad, pitch = Math.atan2(to.y, Math.hypot(to.x, to.z)) / rad, by = 1 - Math.exp(-dt * 4.5);
      gaze.yaw += (((yaw - gaze.yaw + 540) % 360 + 360) % 360 - 180) * by; gaze.pitch += (pitch * 0.8 - gaze.pitch) * by;
    },
    /** `seen` is where whoever is being served has their eyes, and `gaze` which way they look. */
    move(dt, seen, gaze) {
      if (!group.visible) return;
      time += dt;
      if (fade) { gone.value += clamp(fade.to - gone.value, -dt / FADE, dt / FADE); if (gone.value === fade.to) settle(); if (!group.visible) return; }
      if (hinged.length) {
        // The doors open for whoever is near them, and swing to behind them.
        const near = eyeNear(seen) < 2.3 && fade?.to !== 0 ? 1 : 0; doorsAt += clamp(near - doorsAt, -dt / 0.9, dt / 0.42);
        hinged.forEach((m, i) => { m.rotation.y = leaves[i].turn * SWING * ease(doorsAt); });
      }
      if (fire) { const k = calm ? 0 : 0.5 * Math.sin(time * 7.3) + 0.3 * Math.sin(time * 12.1 + 1) + 0.2 * Math.sin(time * 19.7); glow.value.w = 0.9 + 0.12 * k; flames.forEach((m, i) => { const f = calm ? 0 : Math.sin(time * (6 + i) + i * 2) * 0.5 + Math.sin(time * (11 - i) + i) * 0.5; m.scale.set(1, 0.72 + 0.24 * ((i * 3) % 5) / 4 + 0.22 * f, 1 + 0.12 * f); m.rotation.x = 0.1 * f; }); }
      if (cat && !calm) cat.scale.y = 1 + 0.02 * Math.sin(time * 1.5);
      if (!job && asked.length) { const one = asked.shift(); job = stops[one.kind] === undefined ? { ...one, t: 0, stage: "to" } : { items: [one], t: 0, stage: "goes" }; if (calm && aisle) legs.at = long; }
      if (job) job.t += dt;
      if (aisle) {
        const to = !job ? null : job.stage === "goes" || job.stage === "picks" ? stops[job.items.at(-1).kind] : long, want = to === null ? legs.wants * PACE : clamp((to - legs.at) * 3.2, -PACE, PACE), was = legs.at;
        legs.v += (want - legs.v) * Math.min(1, dt * 7);
        legs.at = clamp(legs.at + legs.v * dt, 0, long); legs.far += Math.abs(legs.at - was); legs.sway += (Math.min(1, Math.abs(legs.v)) - legs.sway) * Math.min(1, dt * 7);
        stand();
      }
      const swings = -((gaze?.yaw ?? faces) - faces) * rad, look = v3().copy(seen).applyMatrix4(back).toArray(), carried = arm && v3(...CARRIED).applyEuler(new THREE.Euler((gaze?.pitch ?? 0) * 0.55 * rad, swings, 0, "YXZ")).add(v3(...look));
      greets = Math.max(0, greets - dt);
      home.smiles = greets > 0 || job?.stage === "give" || job?.stage === "puts" ? 1 : 0.4;
      for (const one of company) keeps(one, dt, look);
      if (had) had.move(dt, { rests: restsAt, eye: v3().copy(seen).applyMatrix4(back), yaw: swings, carried: laden });
      const reach = ([x, y, d]) => [-1, 1].map((s) => ({ at: [x + s * 0.09 * (staff.at[2] < d ? -1 : 1), y + 0.02, d], pole: [s * 0.7, -0.6, 0.1] }));
      if (job?.items) {
        helps(dt, carried);
        const puts = job?.stage === "puts";
        staff.move(dt, { ...home, look: puts && job.t < job.items.length * 0.5 ? HANDED : look, ...(puts && job.t > 0.3 && job.t < job.items.length * 0.5 + 0.3 && { hands: reach([HANDED[0] + 0.05, HANDED[1] + 0.09, HANDED[2] - 0.16]) }) });
      }
      const held = job?.held;
      if (arm) { arm.visible = !!held || (job?.stage === "picks" && job.t > 0.12); if (arm.visible) { arm.position.copy(carried); arm.rotation.y = swings; if (!held) { const k = ease((job.t - 0.12) / 0.3); arm.position.lerp(v3(...kept[job.items.at(-1).kind].at), 0.35 * k); } } }
      if (held) { for (const one of job.items) goodOf(one).visible = one === held; const m = goodOf(held); m.position.copy(carried); m.rotation.set(0, swings, held.kind === "choc" ? Math.PI / 2 : 0); if (held.kind === "choc") m.position.y += 0.06; if (held.kind === "crisps") m.position.y -= 0.02; }
      if (job?.items) return;
      if (!job) return staff.move(dt, { ...home, look });
      const { kind, stage } = job, { at, from, reach: low, behind, takes = 0.95, fills } = kept[kind], thing = had ? ready(kind, fills ? (stage === "take" ? clamp((job.t - 0.5) / (takes - 0.9), 0.01, 1) : 1) : 1) : goodOf(job), { hands } = staff.body.joints, close = ([x, d], by) => Math.hypot(staff.at[0] - x, staff.at[2] - d) < by;
      const next = (stage) => { job.stage = stage; job.t = 0; };
      if (had && (stage === "to" || (stage === "take" && !thing.told))) thing.visible = thing.told = false;
      if (stage === "to") { staff.move(dt, { to: from, look: at }); if (close(from, 0.12) || job.t > 3) next("take"); }
      else if (stage === "take") { staff.move(dt, { to: from, face: behind ? 0 : Math.PI, look: at, hands: job.t < takes - 0.2 ? reach(low) : reach([staff.at[0], 1.2, staff.at[2] + (behind ? -0.3 : 0.32)]) }); if (job.t > (fills ? 0.35 : takes - 0.35)) thing.visible = thing.told = true; if (job.t > takes) next("back"); }
      else if (stage === "back") { staff.move(dt, { ...home, face: behind && close(HOME, 0.2) ? Math.PI : null, speed: 1.3, hands: [-1, 1].map((s) => () => { const { front, x } = staff.body.trunk; return { at: [staff.at[0] + front[0] * 0.32 + x[0] * s * 0.09, 1.2, staff.at[2] + front[2] * 0.32 + x[2] * s * 0.09], pole: [s * 0.7, -0.6, 0.1] }; }) }); if ((close(HOME, 0.1) && (!behind || Math.cos(staff.body.yaw.x) < 0.2)) || job.t > 3) next("give"); }
      else { const put = job.t < 0.7; staff.move(dt, { ...home, look: put ? HANDED : look, ...(put && { hands: reach([HANDED[0], HANDED[1] + 0.06, HANDED[2] - 0.12]) }) }); if (!put && job.then) { job.then({ last: true, many: 1 }); job.then = null; } }
      if (thing.visible) {
        const [p, q] = hands, held = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2 + 0.03];
        thing.rotation.set(0, turned(kind), 0);
        if (stage === "take" && fills) thing.position.set(...fills);
        else if (stage !== "give") thing.position.fromArray(held);
        else if (job.t < 0.7) thing.position.lerp(v3(...HANDED), ease(job.t / 0.7));
        else if (had) {
          // It is theirs from here, and stands where it was put.
          had.stand(kind, 1, HANDED); thing.visible = thing.told = false; job = null;
        } else {
          // It stands there long enough to be seen, and then goes in the bag.
          const k = ease((job.t - 1.5) / 0.55);
          thing.position.set(HANDED[0], HANDED[1] + 0.1 * Math.sin(Math.PI * k) - 0.75 * k * k, HANDED[2] + 1.35 * k);
          if (k >= 1) { thing.visible = false; job = null; }
        }
      }
    },
  };
}
