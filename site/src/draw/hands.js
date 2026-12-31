import * as THREE from "three";
import { builder } from "./solids.js";
import { createCan, LID } from "./lager.js";
import { paperCup, RIM } from "./coffee.js";
import { burger, chocolate, crisp, CUPPA, cuppa, lolly, POP_LIP, popCan, wing } from "./fare.js";
import { gripOf, lipOf, SERVED, takenOut } from "./glass.js";
import { HAND, handAt } from "../sim/lob.js";

/** What is bitten and not drunk. */
export const EATEN = ["orange", "wings", "burger", "crisps", "choc", "lolly", "nuts", "roll", "cake"];
const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p);
export const SKIN = c("#d0956f"), WOOL = c("#3f7580"), CUFF = c("#e9dcb8");
const NAIL = c("#eec0a0"), PAPER = c("#f8f1df"), ASH = c("#a9a7a0");
/** The colours that a lighter comes in, the first of them the one that has always been in the bag. */
export const LIGHTERS = ["#d6a03a", "#c8302a", "#2f7fa8", "#4f8a45", "#8a4a8a"];
const COAL = -3; // in place of the ground's height: paint this as something burning
export const ROLL = 0.074; // metres of rollup, when it is new

// Both hands are built as a right hand and mirrored for a left one. Things held have their own origin.

/** A hand round a can or a cup standing on the origin: the palm to the right of it, the fingers across the far side. */
export function gripHand(b, radius, height) {
  const around = (deg, out, y) => [Math.sin(deg * Math.PI / 180) * (radius + out), y, -Math.cos(deg * Math.PI / 180) * (radius + out)];
  b.add(new THREE.SphereGeometry(1, 16, 12), SKIN, new THREE.Matrix4().compose(v3(radius + 0.018, height, 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, 0.05)), v3(0.022, 0.044, 0.042)));
  for (let i = 0; i < 4; i++) {
    const y = height + 0.032 - i * 0.0205, long = [0, 6, 3, -10][i], r = [0.0098, 0.0102, 0.0098, 0.0086][i];
    b.tube([[...around(108, 0.013, y), r * 1.05], [...around(64, 0.012, y + 0.001), r * 1.06], [...around(22, 0.01, y), r], [...around(-14 - long, 0.009, y - 0.001), r * 0.95], [...around(-32 - long, 0.0085, y - 0.001), r * 0.55]], SKIN, { sides: 9 });
  }
  b.tube([[...around(120, 0.016, height + 0.01), 0.013], [...around(158, 0.012, height + 0.03), 0.0118], [...around(196, 0.01, height + 0.042), 0.0105], [...around(214, 0.0095, height + 0.047), 0.006]], SKIN, { sides: 9 });
  return v3(radius + 0.034, height - 0.012, 0.055);
}

/** A hand with a rollup held between two fingers at the origin; the rollup points along -z. */
function smokeHand(b) {
  b.add(new THREE.SphereGeometry(1, 16, 12), SKIN, new THREE.Matrix4().compose(v3(0.062, -0.012, 0.052), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0.62, -0.18)), v3(0.03, 0.017, 0.043)));
  const finger = (points, r) => b.tube(points.map((p, i) => [...p, r * [1.08, 1.04, 0.98, 0.9, 0.55][i]]), SKIN, { sides: 9 });
  finger([[0.052, -0.004, 0.022], [0.034, 0.008, -0.004], [0.012, 0.0125, -0.014], [-0.012, 0.0115, -0.02], [-0.02, 0.0105, -0.022]], 0.0092);
  finger([[0.062, -0.012, 0.02], [0.042, -0.012, -0.01], [0.016, -0.0125, -0.019], [-0.01, -0.0125, -0.024], [-0.019, -0.012, -0.025]], 0.0095);
  finger([[0.074, -0.02, 0.022], [0.062, -0.028, -0.008], [0.046, -0.038, -0.014], [0.034, -0.044, -0.002], [0.034, -0.044, 0.006]], 0.0092);
  finger([[0.084, -0.026, 0.03], [0.078, -0.036, 0.004], [0.064, -0.046, -0.002], [0.054, -0.05, 0.008], [0.054, -0.05, 0.014]], 0.008);
  b.tube([[0.044, -0.018, 0.07, 0.0118], [0.02, -0.02, 0.056, 0.0108], [0.006, -0.013, 0.036, 0.0098], [0.002, -0.011, 0.026, 0.0055]], SKIN, { sides: 9 });
  b.box(-0.008, 0.0215, -0.0195, 0.0075, 0.001, 0.008, NAIL);
  return v3(0.088, -0.016, 0.088);
}

/** An open hand, its palm to the left and its fingers along -z. */
function openHand(b) {
  b.add(new THREE.SphereGeometry(1, 16, 12), SKIN, new THREE.Matrix4().compose(v3(0.016, 0, 0.042), new THREE.Quaternion(), v3(0.0145, 0.04, 0.048)));
  for (let i = 0; i < 4; i++) { const y = 0.029 - i * 0.0192, r = [0.0088, 0.0094, 0.009, 0.0078][i], long = [0.076, 0.086, 0.08, 0.062][i]; b.tube([[0.015, y * 0.95, 0.02, r * 1.05], [0.0125, y, -long * 0.4, r], [0.0105, y, -long * 0.8, r * 0.93], [0.0095, y, -long, r * 0.5]], SKIN, { sides: 9 }); }
  b.tube([[0.018, 0.026, 0.06, 0.0125], [0.017, 0.05, 0.034, 0.0112], [0.0145, 0.06, 0.008, 0.01], [0.0135, 0.063, -0.006, 0.0055]], SKIN, { sides: 9 });
  return v3(0.021, -0.004, 0.102);
}

const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
/** Follows poses set at times: each is [when, position, rotation]. */
function along(track, t, position, rotation) {
  let i = 0;
  while (i + 2 < track.length && t > track[i + 1][0]) i++;
  const [t0, p0, r0] = track[i], [t1, p1, r1] = track[i + 1], k = ease((t - t0) / (t1 - t0));
  position.lerpVectors(p0, p1, k);
  rotation.set(r0[0] + (r1[0] - r0[0]) * k, r0[1] + (r1[1] - r0[1]) * k, r0[2] + (r1[2] - r0[2]) * k);
}

/** Where a can's foot is, or a cup's, when its lip is at the drinker's and it is tipped by `deep`: it turns about the mouth, so the emptier it is the higher the foot goes. */
const LIPS = [1.1, 0.19], tipped = (x, deep, [, high, out]) => v3(x, LIPS[0] - high * Math.cos(deep) + out * Math.sin(deep), LIPS[1] - high * Math.sin(deep) - out * Math.cos(deep));

/**
 * The sitter's arms. One brings a drink up and tips it; the other keeps a rollup on the knee. Everything is in the
 * sitter's own frame: facing -z, the ground at 0. `things` says where the drink stands.
 */
export function createHands(material, plate, things) {
  const group = new THREE.Group();
  const shape = (build) => { const b = builder(), wrist = build(b), mesh = new THREE.Mesh(b.geometry(), material); return Object.assign(mesh, { wrist }); };
  const limb = (r0, r1, colour) => { const b = builder(); b.tube([[0, 0, 0, r0], [0, 0, 0.5, (r0 + r1) / 2 * 1.04], [0, 0, 1, r1]], colour, { sides: 14 }); return new THREE.Mesh(b.geometry(), material); };
  const cuff = () => { const b = builder(); b.tube([[0, 0, 0, 0.034], [0, 0, 0.012, 0.037], [0, 0, 0.046, 0.038], [0, 0, 0.05, 0.034]], CUFF, { sides: 14 }); return new THREE.Mesh(b.geometry(), material); };

  /** An arm from a shoulder to a wrist, bent at the elbow. */
  function createArm() {
    const arm = new THREE.Group(), skin = limb(0.021, 0.027, SKIN), sleeve = limb(0.034, 0.05, WOOL), upper = limb(0.05, 0.062, WOOL), band = cuff(), elbow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), material);
    { const n = elbow.geometry.attributes.position.count; elbow.geometry.setAttribute("tint", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [WOOL.r, WOOL.g, WOOL.b][i % 3]), 3)); elbow.geometry.setAttribute("base", new THREE.Float32BufferAttribute(new Float32Array(n), 1)); }
    arm.add(skin, sleeve, upper, band, elbow);
    const lay = (mesh, a, b, stretch = true) => { mesh.position.copy(a); mesh.lookAt(b); if (stretch) mesh.scale.z = a.distanceTo(b); };
    const [joint, to, start] = [v3(), v3(), v3()];
    arm.reach = (wrist, side) => {
      const shoulder = v3(side * 0.21, 1.03, 0.42);
      // The elbow drops below the line between the two, and out.
      const span = shoulder.distanceTo(wrist), lift = Math.sqrt(Math.max(0.0004, 0.3 * 0.3 - (span * span) / 4));
      joint.addVectors(shoulder, wrist).multiplyScalar(0.5).add(v3(side * lift * 0.45, -lift * 0.9, 0));
      to.subVectors(joint, wrist).normalize();
      start.copy(wrist).addScaledVector(to, 0.05);
      // lookAt on a child is done in the parent's space, since nothing above it is scaled.
      lay(skin, wrist, start);
      lay(band, start, joint, false);
      lay(sleeve, start.clone().addScaledVector(to, 0.03), joint);
      lay(upper, joint, shoulder);
      elbow.position.copy(joint);
    };
    return arm;
  }
  // Object3D.lookAt works in the world, and these limbs hang under a turned sitter, so they turn by hand.
  const forward = v3(0, 0, 1), line = v3();
  const aimed = (arm) => { for (const m of arm.children) m.lookAt = (at) => { m.quaternion.setFromUnitVectors(forward, line.subVectors(at, m.position).normalize()); }; return arm; };

  // --- drinking
  const drinkArm = aimed(createArm()), held = new THREE.Group(), can = createCan(plate);
  const cup = shape((b) => { b.add(new THREE.CylinderGeometry(0.038, 0.03, 0.062, 20, 1, true), c("#efe2c4"), new THREE.Matrix4().makeTranslation(0, 0.031, 0)); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.002, 20), c("#efe2c4"), new THREE.Matrix4().makeTranslation(0, 0.001, 0)); });
  const slice = shape((b) => b.add(new THREE.TorusGeometry(0.02, 0.011, 8, 12, Math.PI).scale(1, 1, 0.8), c("#f08a24"), new THREE.Matrix4().makeTranslation(0, 0.03, 0)));
  const canHand = shape((b) => gripHand(b, 0.033, 0.082)), cupHand = shape((b) => gripHand(b, 0.036, 0.034)), sliceHand = shape((b) => gripHand(b, 0.012, 0.018)), paperOne = shape((b) => paperCup(b)), paperHand = shape((b) => gripHand(b, 0.0355, 0.05));
  // The other hand comes round the cup as well, for the warmth.
  const warmArm = aimed(createArm()), warmHand = shape((b) => gripHand(b, 0.047, 0.044));
  canHand.wrist = v3(0.067, 0.07, 0.055); cupHand.wrist = v3(0.07, 0.022, 0.055); sliceHand.wrist = v3(0.046, 0.006, 0.055); paperHand.wrist = v3(0.0695, 0.038, 0.055); warmHand.wrist = v3(0.081, 0.032, 0.055);
  const bite = shape((b) => wing(b, new THREE.Matrix4().makeTranslation(0, 0.052, 0).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)))), bun = shape((b) => burger(b, new THREE.Matrix4().makeTranslation(0, 0.004, -0.008).multiply(new THREE.Matrix4().makeRotationX(0.5)))), pop = shape((b) => popCan(b));
  const bunHand = shape((b) => gripHand(b, 0.051, 0.03)), popHand = shape((b) => gripHand(b, 0.033, 0.055));
  bunHand.wrist = v3(0.085, 0.018, 0.055); popHand.wrist = v3(0.067, 0.043, 0.055);
  const flake = shape((b) => crisp(b, new THREE.Matrix4().makeTranslation(0, 0.05, 0))), bar = shape((b) => chocolate(b, new THREE.Matrix4().makeTranslation(0, 0.05, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)))), ice = shape((b) => lolly(b)), brew = shape((b) => cuppa(b));
  held.add(bite, bun, pop, flake, bar, ice, brew, bunHand, popHand);
  // Both of them open, to be rubbed together.
  const palms = [1, -1].map((s) => Object.assign(shape(openHand), { s })), CHAFE = 3.4, FORE = v3(0, 0, 1); // seconds of it, and the way the fingers lie
  for (const p of palms) p.scale.x = p.s;
  held.add(can, cup, paperOne, slice, canHand, cupHand, paperHand, sliceHand);
  const drinks = { lager: [can, canHand], tea: [cup, cupHand], coffee: [paperOne, paperHand], orange: [slice, sliceHand], wings: [bite, sliceHand], burger: [bun, bunHand], pop: [pop, popHand], crisps: [flake, sliceHand], choc: [bar, sliceHand], lolly: [ice, sliceHand], cuppa: [brew, paperHand] };
  // What comes from the pub and the cafe is drawn as it is wanted, with as much of it left as there is.
  for (const kind of SERVED) {
    const { r, up } = lipOf(kind) ? gripOf(kind) : { r: 0, up: 0 }, one = shape((b) => b.box(0, 0, 0, 0.001, 0.001, 0.001, PAPER)), hand = r ? shape((b) => gripHand(b, r, up)) : kind === "nuts" ? sliceHand : bunHand;
    if (r) { hand.wrist = v3(r + 0.034, up - 0.012, 0.055); held.add(hand); }
    held.add(one);
    drinks[kind] = [one, hand];
  }
  let drink = null, throwing = null, empty = null, chafing = null, rail = null;

  // --- smoking
  const smokeArm = aimed(createArm()), pinch = new THREE.Group(), fingers = shape(smokeHand), roll = new THREE.Group();
  fingers.wrist = v3(0.088, -0.016, 0.088);
  const paper = shape((b) => b.tube([[0, 0, 0.02, 0.0024], [0.0003, 0, -0.01, 0.0031], [-0.0002, 0.0003, -0.035, 0.0036], [0, 0, 0.02 - ROLL, 0.0039]], PAPER, { sides: 8 }));
  const ash = shape((b) => b.tube([[0, 0, 0, 0.0038], [0, 0, -0.006, 0.0036], [0, 0, -0.0075, 0.0022]], ASH, { sides: 8 })), coal = shape((b) => b.add(new THREE.SphereGeometry(0.0041, 10, 8), c("#e8562a"), new THREE.Matrix4(), COAL));
  roll.add(paper, ash, coal);
  pinch.add(fingers, roll);
  const lighter = shape((b) => b.box(0, 0.03, 0, 0.018, 0.012, 0.01, c("#aeb4b0"))), bodies = LIGHTERS.map((colour) => shape((b) => b.box(0, 0, 0, 0.02, 0.05, 0.011, c(colour)))), flame = shape((b) => { b.add(new THREE.SphereGeometry(1, 10, 10), c("#ffc65a"), new THREE.Matrix4().makeScale(0.005, 0.014, 0.005), COAL - 1); });
  lighter.add(flame, ...bodies);
  const lights = (n) => bodies.forEach((m, i) => { m.visible = i === n % LIGHTERS.length; });
  lights(0);
  flame.position.set(0, 0.05, 0);
  group.add(drinkArm, held, warmArm, warmHand, ...palms, smokeArm, pinch, lighter);
  for (const o of [drinkArm, held, warmArm, warmHand, ...palms, smokeArm, pinch, lighter]) o.visible = false;

  const position = v3(), rotation = new THREE.Euler(), wrist = v3(), tip = v3(), mouth = v3();
  const api = {
    group, lights,
    /** The side of the bench the drinks stand on: 1 is the sitter's right. The rollup is in the other hand. */
    side: 1,
    /** How far the head is tipped back, 0 to 1. */
    nod: 0,
    /** What is in the hand, in the sitter's frame. */
    held,
    smoking: null,
    /** Whether they are somebody's on foot, who has the one arm in the picture. */
    afoot: false,
    get drinking() { return !!drink; },
    /** Whether the drinking hand is still busy with something it is throwing or has just thrown. */
    get flinging() { return !!(empty?.then || empty?.gone); },
    /** Brings the drink up, tips it by how little is left, and puts it back; then calls `then`. A `loose` one comes out of the bag and goes back in, and a `cosy` one is held for a while in both hands. */
    swig(kind, { left = 1, last = false, loose = false, cosy = false } = {}, then) {
      if (drink || !drinks[kind]) return false;
      throwing = null;
      if (SERVED.includes(kind)) drinks[kind][0].geometry = takenOut(kind, left, true);
      drink = { kind, t: 0, left, last, loose, cosy, then, drunk: false };
      return true;
    },
    /** Rubs the hands together against the cold, if there is nothing in either. */
    chafe() { if (drink || empty || throwing || chafing || api.smoking) return false; chafing = 0; return true; },
    get chafing() { return chafing !== null; },
    /** Puts the hand that carries nothing on something at a place in the world, `much` from 0 to 1, or takes it off again with nothing. */
    lean(at = null, much = 0) { if (!at && rail) { const p = palms[api.side > 0 ? 1 : 0]; p.visible = warmArm.visible = false; } rail = at && { at, much }; },
    /** Holds something finished with, ready to be thrown, or puts it down. `thing` has its middle at the origin, and stands `high`. */
    take(kind, thing, high) {
      if (empty) held.remove(empty.thing);
      throwing = null;
      empty = kind && { kind, thing, pull: 0, yaw: 0, t: 0, then: null };
      if (!empty) { held.visible = drinkArm.visible = false; return; }
      thing.position.set(0, high, 0);
      held.add(thing);
    },
    /** How far back it is drawn, from 0 to 1, and which way, in degrees round from the front. */
    draw(pull, yaw) { if (empty && !empty.then) Object.assign(empty, { pull, yaw }); },
    /** Throws it, and calls `then` as it leaves the hand. */
    fling(then) { if (empty) Object.assign(empty, { then, t: 0 }); },
    /** Throws something small out in front, and calls `then` as it leaves the hand. */
    toss(then) { if (drink) return void then(); throwing = { t: 0, then }; },
    /** A new rollup, or a dead one lit again. */
    light(then) { api.smoking ??= { burnt: 0, lit: false, t: 0, act: null }; Object.assign(api.smoking, { act: "light", t: 0, then, puffed: false }); },
    toke(then) { if (!api.smoking || api.smoking.act) return false; Object.assign(api.smoking, { act: "toke", t: 0, then, puffed: false }); return true; },
    putOut() { api.smoking = null; },
    /** Where the drink in the hand steams from, in the sitter's frame, or nothing if it does not. */
    get steams() { return drink?.kind === "coffee" ? v3(...RIM.lip).applyEuler(held.rotation).add(held.position) : drink?.kind === "tea" || drink?.kind === "cuppa" ? v3(0, drink.kind === "tea" ? 0.06 : 0.09, 0).applyEuler(held.rotation).add(held.position) : null; },
    /** Where the burning end is, in the world. */
    tip(out) { return coal.getWorldPosition(out); },
    mouth(out) { return group.localToWorld(out.copy(mouth.set(0, 1.13, 0.05))); },
    update(dt) {
      const { side } = api, flip = v3(side, 1, 1);
      if (chafing !== null && (drink || empty || throwing || api.smoking || (chafing += dt / CHAFE) >= 1)) { chafing = null; for (const o of [...palms, drinkArm, warmArm]) o.visible = false; drinkArm.position.set(0, 0, 0); }
      if (drink) {
        const swift = drink.cosy ? 5.4 : drink.last ? 3.6 : 2.7, rest = drink.loose ? v3(side * 0.36, 0.3, 0.2) : things.anchor(drink.kind), deep = drink.kind === "lager" || drink.kind === "pop" ? 0.75 + 0.85 * (1 - drink.left) + (drink.last ? 0.35 : 0) : drink.kind === "tea" ? 0.5 + 0.8 * (1 - drink.left) : drink.kind === "coffee" || drink.kind === "cuppa" ? 0.4 + 0.8 * (1 - drink.left) : lipOf(drink.kind) ? 0.42 + 0.85 * (1 - drink.left) : 0.3;
        drink.t += dt / swift;
        // One held for its warmth stops on the way down, and goes on as it would have.
        const real = drink.t, t = !drink.cosy ? real : real < 0.42 ? (real / 0.42) * 0.82 : real < 0.86 ? 0.82 : 0.82 + ((real - 0.86) / 0.14) * 0.18, up = v3(side * 0.075, 0.98, -0.06), low = drink.cosy ? v3(side * 0.03, 0.83, -0.16) : up;
        const drained = deep + 0.12, lip = drink.kind === "lager" ? LID.lip : drink.kind === "pop" ? POP_LIP : drink.kind === "coffee" ? RIM.lip : drink.kind === "cuppa" ? CUPPA.lip : lipOf(drink.kind), can = !!lip, at = (tip) => (can ? tipped(side * 0.03, tip, lip) : v3(side * 0.03, 1.07, 0.04));
        // The can is picked up and put down as it stands, and comes up square to the mouth, so that the hole is never anywhere but lowest.
        const lean = can ? 0 : 1, stands = [0, drink.kind === "lager" && !drink.loose ? things.turned : 0, 0];
        along([[0, rest, stands], [0.1, rest, stands], [0.32, up, [0.15, 0, -side * 0.08 * lean]], [0.46, at(deep), [deep, 0, -side * 0.05 * lean]], [drink.last ? 0.76 : 0.68, at(drained), [drained, 0, -side * 0.05 * lean]], [0.82, low, [0.1, 0, 0]], [0.97, rest, stands], [1, rest, stands]], t, position, rotation);
        held.position.copy(position);
        held.rotation.copy(rotation);
        for (const [k, [thing, hand]] of Object.entries(drinks)) { thing.visible = k === drink.kind; if (k !== drink.kind) { if (hand !== drinks[drink.kind][1]) hand.visible = false; continue; } hand.visible = t > 0.06 && t < 0.98; hand.scale.copy(flip); }
        if (["orange", "wings", "crisps", "nuts"].includes(drink.kind) && t > 0.6) drinks[drink.kind][0].visible = false;
        const [, hand] = drinks[drink.kind];
        wrist.copy(hand.wrist).multiply(flip).applyEuler(rotation).add(position);
        // The empty hand comes in for the drink and leaves without it.
        const away = t < 0.1 ? 1 - ease(t / 0.1) : t > 0.96 ? ease((t - 0.96) / 0.04) : 0;
        drinkArm.position.set(side * away * 0.05, -away * 0.35, away * 0.3);
        hand.position.set(0, 0, 0);
        drinkArm.reach(wrist, side);
        held.visible = drinkArm.visible = true;
        hand.visible &&= away < 0.6;
        const both = drink.cosy && !api.smoking ? ease((real - 0.42) / 0.08) * (1 - ease((real - 0.8) / 0.07)) : 0;
        warmArm.visible = warmHand.visible = both > 0;
        if (both) {
          warmHand.scale.set(-side, 1, 1);
          warmHand.rotation.copy(rotation);
          warmHand.position.copy(position).add(v3(-side * (1 - both) * 0.16, -(1 - both) * 0.4, (1 - both) * 0.2));
          warmArm.reach(wrist.copy(warmHand.wrist).multiply(v3(-side, 1, 1)).applyEuler(rotation).add(warmHand.position), -side);
        }
        if (!drink.loose) things.hold(drink.kind, true);
        api.nod = ease((t - 0.3) / 0.16) * (1 - ease((t - 0.7) / 0.14)) * (EATEN.includes(drink.kind) ? 0.15 : 0.5 + 0.5 * (1 - drink.left));
        if (!drink.drunk && t > 0.56) { drink.drunk = true; drink.then?.("drunk"); }
        if (t >= 1) { const { then, kind, loose } = drink; drink = null; held.visible = drinkArm.visible = false; if (!loose) things.hold(kind, false); api.nod = 0; then?.("down"); }
      } else if (empty) {
        const at = (where) => v3(...handAt(where, side, empty.yaw)), back = at(HAND.ready).lerp(at(HAND.back), empty.pull);
        if (empty.then || empty.gone) empty.t += dt / 0.3;
        const { t } = empty;
        // It comes up from the bench, and once it has gone the arm follows it through.
        empty.up = Math.min(1, (empty.up ?? 0) + dt / 0.25);
        position.copy(v3(side * 0.34, 0.52, 0.16).lerp(back, ease(empty.up)));
        if (t) position.lerpVectors(back, at(HAND.loose), Math.min(1, t / 0.4));
        if (t > 0.5) position.lerp(v3(side * 0.3, 0.6, 0.1), ease((t - 0.5) / 1.2));
        rotation.set(t ? -0.7 * Math.min(1, t) : 0.35 * empty.pull, -empty.yaw * (Math.PI / 180), 0, "YXZ");
        held.position.copy(position);
        held.rotation.copy(rotation);
        const grip = { can: cupHand, cup: paperHand, tin: popHand, box: bunHand, wrapper: cupHand, packet: cupHand }[empty.kind] ?? sliceHand;
        for (const [thing, hand] of Object.values(drinks)) { thing.visible = false; hand.visible = hand === grip; hand.scale.copy(flip); hand.position.set(0, 0, 0); }
        wrist.copy(grip.wrist).multiply(flip).applyEuler(rotation).add(position);
        drinkArm.position.set(0, 0, 0);
        drinkArm.reach(wrist, side);
        held.visible = drinkArm.visible = true;
        if (t > 0.4 && empty.then) { const { then } = empty; empty.then = null; empty.gone = true; empty.thing.visible = false; then(); }
        if (t >= 1.7) api.take(null);
        rotation.order = "XYZ";
        api.nod = 0;
      } else if (throwing) {
        const low = v3(side * 0.34, 0.52, 0.16);
        throwing.t += dt / 0.62;
        const { t } = throwing;
        along([[0, low, [0, 0, 0]], [0.3, v3(side * 0.27, 0.72, -0.02), [0.5, 0, 0]], [0.52, v3(side * 0.17, 0.98, -0.42), [-0.5, 0, 0]], [1, low, [0, 0, 0]]], t, position, rotation);
        held.position.copy(position);
        held.rotation.copy(rotation);
        for (const [thing, hand] of Object.values(drinks)) { thing.visible = false; hand.visible = hand === sliceHand; hand.scale.copy(flip); hand.position.set(0, 0, 0); }
        wrist.copy(sliceHand.wrist).multiply(flip).applyEuler(rotation).add(position);
        drinkArm.position.set(0, 0, 0);
        drinkArm.reach(wrist, side);
        held.visible = drinkArm.visible = true;
        if (t > 0.5) { throwing.then?.(); throwing.then = null; }
        if (t >= 1) { throwing = null; held.visible = drinkArm.visible = false; }
        api.nod = 0;
      } else if (chafing !== null) {
        // They come up from the lap, go to and fro along one another a little slower each time, and part.
        const t = chafing, near = ease(t / 0.16) * (1 - ease((t - 0.84) / 0.16)), rubs = 0.034 * Math.sin(38 * t - 9 * t * t) * ease((t - 0.14) / 0.08) * (1 - ease((t - 0.76) / 0.1));
        for (const [p, arm] of [[palms[0], drinkArm], [palms[1], warmArm]]) {
          // The right hand lies aslant on the left with its back to the eyes, or there would be nothing to see but two edges.
          p.rotation.set(0.35 + p.s * 0.32 * near, p.s * 0.5 * (1 - near), 0.95 * near, "ZXY");
          p.position.set(p.s * (0.001 + 0.13 * (1 - near)), p.s * rubs * 0.3, -p.s * rubs).applyAxisAngle(FORE, p.rotation.z).add(v3(0, 0.92 - 0.45 * (1 - near), -0.24 + 0.28 * (1 - near)));
          arm.position.set(0, 0, 0);
          arm.reach(wrist.copy(p.wrist).multiply(v3(p.s, 1, 1)).applyEuler(p.rotation).add(p.position), p.s);
          p.visible = arm.visible = near > 0.02;
        }
        held.visible = false;
        api.nod = 0;
      } else api.nod = 0;

      if (rail) {
        // The palm comes down flat, with the fingers over the far side.
        const p = palms[side > 0 ? 1 : 0], k = ease(rail.much);
        p.rotation.set(0.25 * (1 - k), 0, p.s * Math.PI / 2, "YXZ");
        p.position.copy(group.worldToLocal(tip.copy(rail.at))).add(v3(0, 0.018, -0.035)).lerp(v3(p.s * 0.36, 0.3, 0.12), 1 - k);
        warmArm.position.set(0, 0, 0);
        warmArm.reach(wrist.copy(p.wrist).multiply(v3(p.s, 1, 1)).applyEuler(p.rotation).add(p.position), p.s);
        p.visible = warmArm.visible = k > 0.02;
      }
      const s = api.afoot ? null : api.smoking, hand = -side;
      pinch.visible = smokeArm.visible = !!s;
      lighter.visible = false;
      if (!s) return;
      const knee = v3(hand * 0.155, 0.638, -0.27), lips = v3(hand * 0.012, 1.095, 0.0), out = [0.38, hand * -0.65, 0], up = [-0.12, hand * 0.05, 0], low = v3(hand * 0.24, 0.5, 0.2);
      let glow = s.lit ? 0.35 : 0;
      if (s.act) {
        s.t += dt / (s.act === "light" ? 3.4 : 3.1);
        const { t } = s, from = s.act === "light" && !s.burnt ? low : knee;
        along([[0, from, out], [0.26, lips, up], [0.62, lips, up], [0.95, knee, out], [1, knee, out]], t, position, rotation);
        const drawn = ease((t - 0.3) / 0.12) * (1 - ease((t - 0.6) / 0.08));
        if (s.act === "light") {
          lighter.visible = t > 0.2 && t < 0.62;
          const near = ease((t - 0.2) / 0.1) * (1 - ease((t - 0.52) / 0.1)), end = 0.02 - ROLL * (1 - s.burnt);
          lighter.position.set(-hand * 0.012, 1.043 - (1 - near) * 0.4, end - 0.012 + (1 - near) * 0.1);
          flame.visible = t > 0.3 && t < 0.52;
          flame.scale.set(1, 0.85 + 0.25 * Math.sin(t * 190), 1);
          if (t > 0.42 && !s.lit) { s.lit = true; s.then?.("lit"); }
        }
        glow = s.lit ? 0.35 + 0.65 * drawn : 0;
        api.nod = Math.max(api.nod, 0.28 * ease((t - 0.56) / 0.12) * (1 - ease((t - 0.82) / 0.16)));
        if (t > 0.66 && !s.puffed) { s.puffed = true; s.then?.("puff"); }
        if (t >= 1) { const { then } = s; s.act = null; then?.("down"); }
      } else { position.copy(knee); rotation.set(...out); }
      pinch.position.copy(position);
      pinch.rotation.copy(rotation);
      fingers.scale.set(hand, 1, 1);
      // Paper burns back towards the fingers with the ash holding on in front of it.
      const length = Math.max(0.012, ROLL * (1 - s.burnt));
      paper.scale.z = length / ROLL;
      paper.position.z = 0.02 - 0.02 * (length / ROLL);
      coal.position.z = 0.02 - length;
      ash.position.z = coal.position.z - 0.001;
      coal.scale.setScalar(s.lit ? 1 : 0.8);
      plate.uCoal.value = glow;
      wrist.copy(fingers.wrist).multiply(v3(hand, 1, 1)).applyEuler(rotation).add(position);
      smokeArm.reach(wrist, hand);
    },
  };
  return api;
}
