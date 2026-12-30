// The inside of a shop that can be gone into, with the street behind through a front that is open. What is in it and where is in
// draw/chicken.js and draw/grocer.js; the way in, the light, whoever serves and what is handed over are the same in all of them.
// Nothing of it is drawn until somebody goes in. Everything is in metres as draw/shopkit.js has them.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { chickenShop } from "./chicken.js";
import { grocer } from "./grocer.js";
import { createPerson } from "./people.js";
import { CUFF, gripHand, SKIN, WOOL } from "./hands.js";
import { face, frontsShape } from "./shopfronts.js";
import { FLOOR } from "./shopkit.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p), rad = Math.PI / 180, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ROOMS = { chicken: chickenShop, grocer };
const PACE = 1.55, CARRIED = [0.13, -0.27, -0.46]; // metres a second up an aisle, and where a thing in the hand is from the eyes
/** Light from the tubes on the ceiling, in two tones like everything else. No sun gets in, and no dusk. */
const ROOM = /* glsl */ `
  lamp = vec4(vTint * (vBase < -5.5 ? 1.04 : mix(0.68, 1.02, smoothstep(-0.06, 0.1, dot(n, uTubes)))), 1.0);`;
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/**
 * The inside of `shop`, which has a `room` and somebody at work in it, the `who`th of those with one like it. `shut` is its front
 * as it is from outside. It is fitted out the first time that somebody goes in.
 */
export function createCounter(shop, who, { plate, material, ground, shut, calm = false }) {
  const [ax, ay, bx, by] = shop.wall, full = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / full, dy = (by - ay) / full, z = face(builder(), shop.wall, ground).at(0, 0, 0)[1];
  const stairs = shop.entry?.wide ?? 0, room = ROOMS[shop.room](shop, full - stairs, who), { kept, home: HOME, handed: HANDED } = room; // the way up to the flats is beside the shop
  const group = new THREE.Group(), out = v3(dy, 0, dx), way = new THREE.Matrix4().makeBasis(v3(dx, 0, -dy), v3(0, 1, 0), out).setPosition(ax + dx * stairs, z, -(ay + dy * stairs)), tubes = out.clone().multiplyScalar(0.62).addScaledVector(v3(dx, 0, -dy), 0.3).add(v3(0, 0.72, 0)).normalize();
  const indoors = solidMaterial({ ...plate, uTubes: { value: tubes } }, { marks: ROOM, settles: false, head: "uniform vec3 uTubes;" });
  group.applyMatrix4(way);
  const put = (shape, paint = indoors) => { const m = new THREE.Mesh(shape, paint); m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; }, add = (build) => { const b = builder(); build(b); return put(b.geometry()); };
  // Shops are drawn deeper than some of the buildings that they are in. What a neighbour has in here is put just behind the walls of the room before they are drawn.
  const shell = add((b) => { const [x0, x1, high, deep] = room.walls, L = x0 - 0.03, R = x1 + 0.03, U = high + 0.05, D = FLOOR - 0.05, B = deep - 0.05; for (const four of [[[L, D, B], [R, D, B], [R, U, B], [L, U, B]], [[L, D, 0], [L, D, B], [L, U, B], [L, U, 0]], [[R, D, 0], [R, D, B], [R, U, B], [R, U, 0]], [[L, D, 0], [R, D, 0], [R, D, B], [L, D, B]], [[L, U, 0], [R, U, 0], [R, U, B], [L, U, B]]]) b.quad(...four, c(shop.front), 0, [0, 1, 0]); });
  shell.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide });
  shell.renderOrder = 1;
  const first = add((b) => b.box(0, 0, 0, 0.01, 0.01, 0.01, c(shop.front))); // something for the shaders to be made ready with
  const back = way.clone().invert(), world = ([x, y, d]) => v3(x, y, d).applyMatrix4(way), faces = (Math.atan2(-out.x, out.z) * 180) / Math.PI, eye = world(room.eye);
  const aisle = room.aisle && new THREE.CatmullRomCurve3(room.aisle.map(([x, d]) => v3(x, room.eye[1], d)), false, "centripetal"), long = aisle?.getLength() ?? 0;
  /** How far up the aisle somebody has to be to have so many metres of the room behind them. */
  const upTo = (d) => { for (let k = 0; k <= 100; k++) if (aisle.getPointAt(k / 100).z <= d + 0.005) return (k / 100) * long; return long; };
  const stops = Object.fromEntries(Object.entries(kept).filter(([, { stop }]) => stop).map(([kind, { stop }]) => [kind, upTo(stop)]));
  const legs = { at: 0, v: 0, far: 0, sway: 0, wants: 0, leaves: 0 }; // how far up the aisle, how fast, how far they have gone in all, and for how long they have been walking at the door
  let goods = {}, staff = null, arm = null, cat = null, time = 0;
  function fitOut() {
    group.remove(first);
    add(room.furnish);
    put(frontsShape([{ ...shop, wall: [0, 0, full, 0], open: "through" }], () => 0), material).position.x = -stairs;
    goods = Object.fromEntries(Object.entries(room.goods).map(([kind, build]) => [kind, [build].flat().map((one) => { const m = add(one); m.rotation.order = "YXZ"; return m; })]));
    if (aisle) arm = add((b) => { gripHand(b, 0.034, 0.06); for (const [from, to, r0, r1, colour] of [[0, 0.16, 0.021, 0.026, SKIN], [0.15, 0.2, 0.037, 0.038, CUFF], [0.19, 0.6, 0.036, 0.05, WOOL]]) b.tube([from, to].map((k, i) => [0.068 + 0.32 * k, 0.048 - 0.62 * k, 0.055 + 0.72 * k, i ? r1 : r0]), colour, { sides: 14 }); });
    if (room.cat) { cat = put(room.cat.shape().geometry()); cat.position.set(...room.cat.at); cat.rotation.y = -0.9; }
    staff = createPerson(room.staff, { material: indoors, casts: { add: (m) => { m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; } }, ground: () => FLOOR, seed: 23 + who, calm });
    staff.show();
  }
  group.visible = false;
  const asked = [], home = { to: HOME, face: Math.PI };
  let job = null, greets = 0; // seconds left of a wider smile
  const goodOf = ({ kind, which = 0 }) => goods[kind][which % goods[kind].length], turned = (kind) => room.turned?.[kind] ?? 0;
  function reset() { asked.length = 0; job = null; for (const m of Object.values(goods).flat()) m.visible = false; if (arm) arm.visible = false; greets = 6; Object.assign(legs, { at: 0, v: 0, sway: 0, leaves: 0 }); stand(); staff.place(...HOME, Math.PI); staff.move(1 / 30, home); }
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
    show(on) { if (group.visible === on) return; group.visible = on; shut.visible = !on; if (!on) return; if (!staff) fitOut(); reset(); },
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
      const { kind, stage } = job, { at, from, reach: low, behind, takes = 0.95 } = kept[kind], thing = goodOf(job), { hands } = staff.body.joints, close = ([x, d], by) => Math.hypot(staff.at[0] - x, staff.at[2] - d) < by;
      const next = (stage) => { job.stage = stage; job.t = 0; };
      if (stage === "to") { staff.move(dt, { to: from, look: at }); if (close(from, 0.12) || job.t > 3) next("take"); }
      else if (stage === "take") { staff.move(dt, { to: from, face: behind ? 0 : Math.PI, look: at, hands: job.t < takes - 0.2 ? reach(low) : reach([staff.at[0], 1.2, staff.at[2] + (behind ? -0.3 : 0.32)]) }); if (job.t > takes - 0.35) thing.visible = true; if (job.t > takes) next("back"); }
      else if (stage === "back") { staff.move(dt, { ...home, face: behind && close(HOME, 0.2) ? Math.PI : null, speed: 1.3, hands: [-1, 1].map((s) => () => { const { front, x } = staff.body.trunk; return { at: [staff.at[0] + front[0] * 0.32 + x[0] * s * 0.09, 1.2, staff.at[2] + front[2] * 0.32 + x[2] * s * 0.09], pole: [s * 0.7, -0.6, 0.1] }; }) }); if ((close(HOME, 0.1) && (!behind || Math.cos(staff.body.yaw.x) < 0.2)) || job.t > 3) next("give"); }
      else { const put = job.t < 0.7; staff.move(dt, { ...home, look: put ? HANDED : look, ...(put && { hands: reach([HANDED[0], HANDED[1] + 0.06, HANDED[2] - 0.12]) }) }); if (!put && job.then) { job.then({ last: true, many: 1 }); job.then = null; } }
      if (thing.visible) {
        const [p, q] = hands, held = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2 + 0.03];
        thing.rotation.set(0, turned(kind), 0);
        if (stage !== "give") thing.position.fromArray(held);
        else if (job.t < 0.7) thing.position.lerp(v3(...HANDED), ease(job.t / 0.7));
        else {
          // It stands there long enough to be seen, and then goes in the bag.
          const k = ease((job.t - 1.5) / 0.55);
          thing.position.set(HANDED[0], HANDED[1] + 0.1 * Math.sin(Math.PI * k) - 0.75 * k * k, HANDED[2] + 1.35 * k);
          if (k >= 1) { thing.visible = false; job = null; }
        }
      }
    },
  };
}
