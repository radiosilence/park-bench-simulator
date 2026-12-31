import * as THREE from "three";
import { wayRound } from "../sim/footing.js";
import { LORRY, RIDES } from "../sim/refuse.js";
import { clearance, solidsOf } from "../sim/solid.js";
import { besides, loadsOf } from "../sim/trade.js";
import { BONE } from "./body.js";
import { bend, createHands, face, handy, HIDDEN, stay, walk } from "./errands.js";
import { TAU, clamp, Spring } from "./motion.js";
import { bobble, cap } from "./people.js";
import { shade } from "./skin.js";
import { builder } from "./solids.js";
import { SHOWN, wheelParts } from "./vehicles.js";

// The lorry that sim/refuse.js sends down the road before it is light, and the two who walk behind it and throw in what the shops have put out. It belongs to nobody in particular.

const c = (hex) => new THREE.Color(hex), CAB = c("#e9e2cf"), BODY = c("#6d8a7c"), RIB = c("#5d786b"), DARK = c("#333b42"), GLASS = c("#56697a"), HOPPER = c("#4a5257"), RED = c("#c8402f"), YELLOW = c("#e8c23a"), AMBER = c("#ffb43c"), TAIL = c("#e2402f");
const LIT = -1, GLOWS = -2, AXLES = [-2.75, 1.35, 2.6], WHEEL = 0.48, FAR = 240; // metres beyond which nobody gets out of it, as nobody would see them

/** Built driving towards -z, its middle over the origin. */
function lorryParts(b) {
  const W = LORRY.half, [front, back] = [-LORRY.nose, LORRY.rear];
  b.box(0, 0.72, -0.1, 1.5, 0.3, 7.6, DARK);
  // The cab, flat in front, with its windows round three sides and a step up to the door.
  b.box(0, 1.75, front + 0.95, W * 2 - 0.06, 2.3, 1.86, CAB); b.box(0, 0.55, front + 0.98, W * 2 - 0.1, 0.36, 1.8, DARK); b.box(0, 2.28, front + 0.005, 2.1, 0.92, 0.05, GLASS, LIT); b.box(0, 1.52, front, 1.9, 0.34, 0.05, shade(CAB, 0.86)); b.box(0, 3.0, front + 0.9, 2.2, 0.2, 1.5, shade(CAB, 0.9));
  for (const s of [-1, 1]) {
    b.box(s * (W - 0.03), 2.26, front + 0.74, 0.05, 0.78, 0.84, GLASS, LIT); b.box(s * (W - 0.02), 1.62, front + 0.36, 0.05, 0.05, 0.22, DARK); b.box(s * (W - 0.03), 1.4, front + 1.2, 0.04, 1.5, 0.02, shade(CAB, 0.75)); b.box(s * (W + 0.12), 2.3, front + 0.04, 0.16, 0.42, 0.08, DARK);
    b.box(s * 0.95, 0.92, front - 0.02, 0.34, 0.2, 0.05, c("#fff3d6"), GLOWS); b.box(s * 1.02, 1.14, front - 0.02, 0.2, 0.1, 0.05, AMBER);
    // The sides of the body, with ribs, and small lamps along the bottom.
    for (const z of [-1.75, -0.85, 0.05, 0.95, 1.85]) b.box(s * (W - 0.02), 2.12, z, 0.07, 2.2, 0.1, RIB); for (const z of [-1.3, 0.5, 2.2]) b.box(s * (W + 0.01), 1.0, z, 0.04, 0.07, 0.12, AMBER, SHOWN);
    b.box(s * (W - 0.12), 0.72, -0.4, 0.1, 0.46, 1.5, DARK);
  }
  b.box(0, 2.12, 0.02, W * 2 - 0.1, 2.3, 4.3, BODY); b.box(0, 3.3, 0.02, W * 2 - 0.4, 0.1, 4.1, RIB);
  // The hopper hangs behind, open towards whoever fills it, with its edge at the height of a hip.
  for (const s of [-1, 1]) { b.quad([s * (W - 0.06), 0.72, 2.15], [s * (W - 0.06), 0.72, back - 0.16], [s * (W - 0.06), 1.9, back], [s * (W - 0.06), 3.24, 2.15], shade(BODY, 0.93)); b.quad([s * (W - 0.06), 3.24, 2.15], [s * (W - 0.06), 1.9, back], [s * (W - 0.06), 3.05, 3.55], [s * (W - 0.06), 3.24, 2.15], shade(BODY, 0.93)); b.quad([s * (W - 0.14), 3.24, 2.15], [s * (W - 0.14), 1.9, back], [s * (W - 0.14), 0.72, back - 0.16], [s * (W - 0.14), 0.72, 2.15], HOPPER); }
  b.quad([-W + 0.06, 3.24, 2.15], [W - 0.06, 3.24, 2.15], [W - 0.06, 3.05, 3.55], [-W + 0.06, 3.05, 3.55], RIB); b.quad([-W + 0.06, 3.05, 3.55], [W - 0.06, 3.05, 3.55], [W - 0.06, 2.35, 3.95], [-W + 0.06, 2.35, 3.95], shade(BODY, 0.96));
  b.box(0, 0.92, back - 0.14, W * 2 - 0.1, 0.42, 0.14, HOPPER); b.box(0, 1.16, back - 0.12, W * 2 - 0.04, 0.08, 0.2, DARK); b.quad([-W + 0.14, 0.9, 3.0], [W - 0.14, 0.9, 3.0], [W - 0.14, 2.5, 2.7], [-W + 0.14, 2.5, 2.7], shade(HOPPER, 0.7)); b.box(0, 0.95, 3.5, W * 2 - 0.3, 0.05, 1.1, shade(HOPPER, 0.8));
  // Stripes, tail lamps, and a lamp to work by.
  for (let i = 0; i < 8; i++) { const w = (W * 2 - 0.1) / 8, x = -W + 0.05 + (i + 0.5) * w; b.box(x, 0.8, back - 0.055, w, 0.14, 0.03, i % 2 ? RED : YELLOW, SHOWN); }
  for (const s of [-1, 1]) { b.box(s * (W - 0.14), 1.4, back - 0.08, 0.16, 0.3, 0.12, TAIL, SHOWN); b.box(s * (W - 0.14), 2.66, 3.8, 0.14, 0.12, 0.06, TAIL, SHOWN); }
  b.box(0, 2.72, 3.82, 0.4, 0.1, 0.1, c("#fff3d6"), GLOWS);
}

/** What is worn on the road: bands that shine across the chest and round the shins. */
export const shines = (s, p) => {
  const H = p.hip, t = p.tall, w = 0.55 * p.build + 0.45, BAND = "#e9ecdf", more = { sides: 18, squash: 0.74, ground: SHOWN };
  for (const y of [0.13, 0.27]) s.tube(BONE.chest, [[0, H + (y - 0.022) * t, 0.004, 0.166 * t * w], [0, H + (y + 0.022) * t, 0.004, 0.166 * t * w]], BAND, more);
  for (const [i, k] of [-1, 1].entries()) s.tube(BONE.shin[i], [[k * p.aside, H - p.thigh - 0.2 * t, 0, 0.068 * t], [k * p.aside, H - p.thigh - 0.24 * t, 0, 0.068 * t]], BAND, { sides: 10, ground: SHOWN });
};
const LOOKS = [
  { manner: { speed: 1.7, build: 1.08, arms: 0.6, brisk: 1.2, curious: 0.5 }, coat: "#e8873a", legs: "#e8873a", hair: "#3b322e", skin: "#a8714e", shoes: "#3a3430", gloves: "#3f4a52", skirt: 0.84, dress: shines, head: { draw: bobble("#3a4a52", "#3a4a52") } },
  { manner: { speed: 1.65, tall: 1.04, arms: 0.55, brisk: 1.2, curious: 0.6 }, coat: "#d6cf45", legs: "#46525c", hair: "#c27a3c", shoes: "#3a3430", gloves: "#3f4a52", skirt: 0.84, dress: shines, head: { draw: cap("#46525c") } },
].map((look) => handy(look, ["sacks", "card"]));

export function createRefuseLorry({ world, traffic, comers, show, material, casts, group, ground, calm }) {
  const parts = builder(), wheel = builder(), lamp = builder(), rig = new THREE.Group(), solids = solidsOf(world);
  lorryParts(parts);
  for (const s of [-1, 1]) { const one = builder(); wheelParts(one, WHEEL); const g = one.geometry(), n = new THREE.Matrix4().makeTranslation(s * 1.02, 0, 0); g.applyMatrix4(n); const { position: p, normal, tint } = g.attributes, at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)]; for (let i = 0; i < p.count; i += 3) wheel.tri(at(p, i), at(p, i + 1), at(p, i + 2), new THREE.Color().fromBufferAttribute(tint, i), 0, at(normal, i), at(normal, i + 1), at(normal, i + 2)); }
  lamp.box(-0.7, 3.18, -LORRY.nose + 0.6, 0.24, 0.16, 0.16, AMBER, SHOWN); lamp.box(0.7, 3.18, -LORRY.nose + 0.6, 0.24, 0.16, 0.16, AMBER, SHOWN);
  const body = new THREE.Mesh(parts.geometry(), material), beacon = new THREE.Mesh(lamp.geometry(), material), wheels = AXLES.map(() => new THREE.Mesh(wheel.geometry(), material)), hang = new THREE.Group();
  hang.add(body, beacon); rig.add(hang, ...wheels); rig.visible = false; group.add(rig);
  for (const m of [body, beacon, ...wheels]) m.frustumCulled = false;
  for (const m of [body, ...wheels]) { m.userData.moves = true; casts.add(m); }
  wheels.forEach((m, i) => m.position.set(0, WHEEL, AXLES[i]));
  rig.rotation.order = "YXZ";
  const pitch = new Spring(0.9, 0.35), roll = new Spring(0.8, 0.4), heave = new Spring(1.2, 0.35);

  // --- the two
  const crew = createHands({ material, casts, group, ground, calm }, LOOKS, 640), jobs = [];
  let place = null, turn = 0, others = () => [], blink = 0, call = null;
  /** A place in the frame of the lorry where it stands, or will with its middle `s` metres along: forward and to the left. */
  const about = (p, on, left) => { const e = Math.sin(p.yaw), n = Math.cos(p.yaw); return [p.x + e * on - n * left, p.y + n * on + e * left]; };
  const standing = (s) => { const { lorry } = traffic; return traffic.place(traffic.lanes[lorry.way], { ...lorry, s, was: s }); };
  /** On the pavement beside it, `on` metres before its middle. */
  function pavement(p, on) { for (let left = 1.5; left < 5.5; left += 0.2) { const at = about(p, on, left); if (world.kerbs.close(...at) > 0.35 && clearance(solids, ...at) > 0.32) return at; } return null; }
  /** Behind it they may be in the road, and between there and the pavement. */
  const behind = (p) => (x, y) => { const e = Math.sin(p.yaw), n = Math.cos(p.yaw), dx = x - p.x, dy = y - p.y, on = dx * e + dy * n, left = -(dx * n - dy * e); return on < -LORRY.rear - 0.25 && on > -LORRY.rear - 4.5 && left > -1.15 && left < 5; };
  const here = (who) => [who.p.at[0], -who.p.at[2]];
  function* goes(who, to, also, more) { const way = wayRound(world, here(who), to, { also }); if (way) yield* walk(who, way, { others, ...more }); return !!way; }

  function* works(who, side) {
    const { things } = who.p;
    let riding = true;
    while (traffic.lorry) {
      const { lorry } = traffic, stop = lorry.run.calls[lorry.next];
      if (riding) {
        who.idle = true;
        if (lorry.at === null || !stop) { yield HIDDEN; continue; }
        // Down from the cab on the side of the pavement.
        const p = standing(lorry.s), step = pavement(p, 2.6 - side * 0.9);
        if (!step) { yield HIDDEN; if (jobs.length) jobs.length = 0; continue; }
        const [x, y] = about(p, 2.6 - side * 0.9, 0.3);
        who.p.place(x, -y, p.yaw - Math.PI / 2);
        who.enters = true;
        riding = false; who.idle = false;
        yield* walk(who, [step], { stop: 0.2 });
        who.enters = false;
        yield* stay(0.3 + side * 0.9, {});
        continue;
      }
      const job = jobs.shift();
      if (job) { who.idle = false; yield* takes(who, job, side); continue; }
      const after = lorry.run.calls[lorry.next + (lorry.at === null ? 0 : 1)], now = lorry.at === null ? null : stop;
      if (after && after.s - (now?.s ?? lorry.s) <= RIDES) {
        // On to the next heap, while the lorry comes along.
        const to = pavement(standing(after.s), -LORRY.rear - 0.6 - side * 0.9);
        who.idle = true;
        if (to && Math.hypot(to[0] - who.p.at[0], to[1] + who.p.at[2]) > 1.2) { if (!(yield* goes(who, to, undefined))) yield {}; } else yield {};
        continue;
      }
      if (lorry.at === null) { who.idle = true; yield {}; if (!after) return; continue; }
      const door = pavement(standing(lorry.s), 2.6 - side * 0.5);
      who.idle = false;
      if (door) { yield* goes(who, door, behind(standing(lorry.s))); yield* face(who, standing(lorry.s).yaw + Math.PI / 2); who.enters = true; yield* walk(who, [about(standing(lorry.s), 2.6 - side * 0.5, 0.3)], { stop: 0.2 }); }
      riding = who.idle = true;
      for (const next = lorry.next; traffic.lorry && lorry.next === next;) yield HIDDEN;
    }
    things.load = null;
  }
  function* takes(who, { one, load }, side) {
    const p = standing(traffic.lorry.s), also = behind(p), { things } = who.p;
    for (const { at, yaw } of besides(world, one, here(who)).slice(0, 5)) {
      if (!(yield* goes(who, at, also))) continue;
      yield* bend(who, yaw, () => { const left = one.forms.filter((f) => f.startsWith("bags") !== (load === "sacks")); things.load = load; comers.put(one, left, left.length ? true : "early"); }, 0.7);
      const mouth = about(p, -LORRY.rear - 0.55, side ? -0.4 : 0.45);
      yield* goes(who, mouth, also);
      yield* face(who, p.yaw);
      // Swung back, and in.
      yield* stay(0.45, { face: p.yaw, lean: -0.1, crouch: 0.06 });
      yield* stay(0.25, { face: p.yaw, lean: 0.35 });
      things.load = null;
      yield* stay(0.5, { face: p.yaw, lean: 0.2 });
      const back = pavement(p, -LORRY.rear - 0.7 - side * 0.9);
      if (back) yield* goes(who, back, also);
      return;
    }
    // Nobody could get to it, so it stays for whoever comes tomorrow.
    one.held = false;
  }

  return {
    get shapes() { return crew.shapes; },
    get about() { return crew.about; },
    /** Where it is, as town.driving has the rest, or nothing. */
    get driving() { return place && { ...place, bus: false, long: LORRY.nose + 0.8, speed: traffic.lorry?.speed ?? 0, id: "lorry" }; },
    /** The lamp over the hopper. */
    get glows() { if (!place || !traffic.lorry?.slow) return []; const e = Math.sin(place.yaw), n = Math.cos(place.yaw); return [{ x: place.x - e * LORRY.rear, y: place.y - n * LORRY.rear, out: [-e, -n], half: 1.1, deep: 5, spread: 0.45, hue: "#fff0cf" }]; },
    move(dt, { at, seen, about: around }) {
      const { lorry } = traffic;
      others = around;
      if (comers.turns !== turn) { turn = comers.turns; jobs.length = 0; call = null; for (const who of crew.all) if (who.on) crew.stop(who); }
      rig.visible = !!lorry;
      if (!lorry) { place = null; jobs.length = 0; call = null; for (const who of crew.all) if (who.on) crew.stop(who); return; }
      place = traffic.place(traffic.lanes[lorry.way], lorry);
      const near = Math.hypot(place.x - at.x, place.y - at.y) < FAR;
      if (dt > 0) {
        const bump = lorry.speed > 1 ? 0.3 * Math.sin(place.s * 1.7) * Math.sin(place.s * 0.31) : 0;
        pitch.to(clamp(lorry.pull * 0.014, -0.05, 0.04), dt); roll.to(0.004 * bump, dt); heave.to(0.02 * bump + (lorry.at !== null ? 0.004 * Math.sin(blink * 47) : 0), dt);
        blink += dt;
      }
      rig.position.set(place.x, place.z, -place.y); rig.rotation.set(place.slope, -place.yaw, 0);
      hang.position.y = heave.x; hang.rotation.set(pitch.x, 0, roll.x);
      wheels.forEach((m, i) => m.rotation.set(-(place.s / WHEEL) % TAU, i ? 0 : -clamp(place.steer, -0.5, 0.5), 0, "YXZ"));
      beacon.visible = lorry.slow > 0.1 && blink % 1.1 < 0.62;
      if (near && dt > 0) {
        if (lorry.at !== null && call !== lorry.run.calls[lorry.at]) {
          call = lorry.run.calls[lorry.at];
          for (const { one } of call.heaps) { const spot = comers.spots.find((o) => o.k === "bags" && o.x === one.x && o.y === one.y); if (!spot?.forms.length || spot.held) continue; spot.held = true; for (const load of loadsOf(spot.forms)) jobs.push({ one: spot, load }); }
        }
        while (crew.all.filter((o) => o.on).length < 2) { const who = crew.free(2); if (!who) break; crew.start(who, [place.x, place.y], place.yaw, works(who, who.look)); }
        crew.move(dt, seen);
      } else if (!near) { for (const { one } of jobs.splice(0)) one.held = false; call = null; for (const who of crew.all) if (who.on) crew.stop(who); }
      lorry.busy = near && lorry.at !== null && (jobs.length > 0 || crew.all.some((o) => o.on && o.idle === false));
    },
  };
}
