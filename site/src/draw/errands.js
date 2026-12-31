import * as THREE from "three";
import { BONE } from "./body.js";
import { add, axes, cross, from, lerp, smooth, sub, turnTo, unit } from "./motion.js";
import { createPerson } from "./people.js";
import { shade } from "./skin.js";
import { crate, FRUIT, lump, PLASTIC, SACKS, tools } from "./lived.js";

// Whoever has a job to do on the street: what they can have in their hands, and how they go somewhere with it, set it down, take it up and go back. What one of them
// does is written as a generator, which gives what they want to do for as long as it takes and is told each time how many seconds have gone by.

const X = BONE.extra, NONE = { x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0] }, IDENTITY = new THREE.Matrix4(), c = (hex) => new THREE.Color(hex), CARD = c("#b08a5c"), BLACK = c("#2b3238"), CHALK = c("#e9e2cf");
/** Something held before the middle with both hands, `half` metres apart and `low` metres under where it is held. */
const both = (half, up, out) => ({ at: (b) => [[from(b.waist, b.trunk, 0, up, out), b.trunk]], hands: (b) => [-1, 1].map((k) => ({ at: b.trunk ? from(from(b.waist, b.trunk, 0, up, out), b.trunk, k * half, 0, -0.04) : b.at, pole: [k * 0.8, -0.6, -0.3] })) });
/** What there is to carry. Each has as many bones as it has parts that move on their own, and is built round where it is held. */
const LOADS = {
  crates: { bones: 1, ...both(0.29, 0.02, 0.36), dress: (on) => on(0, (k) => { for (let i = 0; i < 2; i++) crate(k, 0, 0.18 * i - 0.1, 0, PLASTIC[i], null); }) },
  fruit: { bones: 1, ...both(0.29, 0.04, 0.36), dress: (on) => on(0, (k) => crate(k, 0, -0.08, 0, PLASTIC[1], FRUIT[0], 0, 2)) },
  trays: { bones: 1, ...both(0.3, -0.02, 0.38), dress: (on) => on(0, (k) => { for (let i = 0; i < 4; i++) { k.box(0, -0.1 + i * 0.12, 0, 0.58, 0.02, 0.4, PLASTIC[0]); for (const s of [-1, 1]) { k.box(0, -0.06 + i * 0.12, s * 0.2, 0.58, 0.07, 0.015, PLASTIC[0]); k.box(s * 0.29, -0.06 + i * 0.12, 0, 0.015, 0.07, 0.4, PLASTIC[0]); } } for (let i = 0; i < 6; i++) k.box(((i % 3) - 1) * 0.18, 0.35, i < 3 ? -0.09 : 0.09, 0.15, 0.09, 0.15, c("#c08a4a")); }) },
  board: { bones: 1, ...both(0.31, 0.1, 0.3), dress: (on) => on(0, (k) => { k.box(0, 0, 0, 0.62, 1, 0.07, c("#7a5a3c")); for (const s of [-1, 1]) { k.box(0, 0.05, s * 0.038, 0.52, 0.8, 0.012, BLACK); for (const [y, w] of [[0.25, 0.3], [0.03, 0.36], [-0.12, 0.22]]) k.box(0, y, s * 0.046, w, 0.05, 0.006, CHALK); } }) },
  card: { bones: 1, ...both(0.27, 0.12, 0.33), dress: (on) => on(0, (k) => { for (let i = 0; i < 4; i++) k.box(0.02 * (i % 2), 0.02 * i, 0.05 - i * 0.03, 0.56 - i * 0.04, 0.6 - i * 0.05, 0.016, i % 2 ? shade(CARD, 0.9) : CARD); }) },
  sacks: {
    bones: 2, hands: () => [null, null],
    at: (b) => [0, 1].map((i) => { const h = b.joints.hands[i], a = axes(b.yaw.x + i * 1.3, 0.12 * Math.sin(b.steps.phase * Math.PI * 2 + i * Math.PI) * Math.min(1, b.speed), i ? -0.08 : 0.08); return [from(h ?? b.at, a, i ? 0.05 : -0.05, -0.05, 0), a]; }),
    dress: (on) => { for (const i of [0, 1]) on(i, (k) => { k.put(lump(0.21, 4 + i, [0.9, 1.15, 0.9]), [0, -0.34, 0], SACKS[i * 3]); k.put(new THREE.ConeGeometry(0.06, 0.2, 5), [0, -0.07, 0], SACKS[i * 3], [Math.PI, 0, 0]); }); },
  },
};
/** Something in the right hand, that it brings to the mouth now and then: `often` is how much of the time. */
const sips = (often, low) => ({
  hands: (b) => { const k = smooth(Math.sin(b.time * 0.55 + b.seed % 7) - 1 + often, 0, 0.25), rest = b.trunk ? b.chestAt(0.17, 0.02, 0.27) : b.at, mouth = b.skull ? from(b.neck, b.skull, 0.035, 0.07 - low, 0.15) : rest; return [null, { at: lerp(rest, mouth, k), pole: [0.7, -0.7, -0.1] }]; },
  at: (b) => { const a = axes(b.yaw.x, -0.55 * smooth(Math.sin(b.time * 0.55 + b.seed % 7) - 1 + often, 0.1, 0.35)); return [[from(b.joints.hands[1] ?? b.at, a, -0.02, 0.015, 0.05), a]]; },
});
/** A long tool between two places for the hands, from the upper to the lower. */
const shaft = (top, low) => { const y = unit(sub(top, low)), x = unit(cross(Math.abs(y[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0], y)); return { x, y, z: cross(x, y) }; };
/** Where both hands are on a shovel: leaning on it at rest, down in the ground, or up and over to the left with what was dug. */
const dug = (b, { rest = 0, down = 0, up = 0 } = {}) => {
  if (!b.trunk) return [b.at, add(b.at, [0, 1, 0])];
  if (rest) { const a = axes(b.yaw.x); return [from(b.at, a, 0.2, 0.62, 0.36), from(b.at, a, 0.2, 1.04, 0.34)]; }
  const low = lerp(lerp([-0.02, -0.02, 0.5], [0, -0.3, 0.52], down), [-0.34, 0.12, 0.5], up), top = lerp(lerp([0.17, 0.26, 0.2], [0.12, 0.12, 0.3], down), [0.16, 0.2, 0.22], up);
  return [b.chestAt(...low), b.chestAt(...top)];
};
Object.assign(LOADS, {
  glass: { bones: 1, ...sips(0.22, 0.05), dress: (on) => on(0, (k) => { k.put(new THREE.CylinderGeometry(0.043, 0.034, 0.15, 9), [0, 0.02, 0], c("#c98a2e")); k.put(new THREE.CylinderGeometry(0.044, 0.043, 0.024, 9), [0, 0.105, 0], c("#f3ead2")); }) },
  mug: { bones: 1, ...sips(0.3, 0.04), dress: (on) => on(0, (k) => { k.put(new THREE.CylinderGeometry(0.044, 0.04, 0.1, 9), [0, 0.02, 0], c("#e9e2cf")); k.put(new THREE.CylinderGeometry(0.037, 0.037, 0.01, 9), [0, 0.068, 0], c("#7a4a30")); }) },
  smoke: { bones: 1, ...sips(0.4, 0), dress: (on) => on(0, (k) => { k.box(0, 0.03, -0.035, 0.009, 0.009, 0.06, c("#f1ede2")); k.box(0, 0.03, -0.068, 0.012, 0.012, 0.012, c("#ff7a3c"), undefined, -2); }) },
  shovel: {
    bones: 1, hands: (b, t) => { const [low, top] = dug(b, t.swing); return t.swing?.rest ? [null, { at: top, pole: [0.7, -0.7, -0.2] }] : [{ at: low, pole: [-0.7, -0.7, -0.2] }, { at: top, pole: [0.7, -0.6, -0.4] }]; },
    at: (b, t) => { const [low, top] = dug(b, t.swing); return [[t.swing?.rest ? add(low, [0, -0.1, 0]) : low, shaft(top, low)]]; },
    dress: (on) => on(0, (k) => { k.put(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 6), [0, 0.08, 0], c("#a68c66")); k.box(0, 0.52, 0, 0.13, 0.03, 0.03, BLACK); k.put(new THREE.CylinderGeometry(0.1, 0.075, 0.27, 6, 1, false, 0, Math.PI), [0, -0.44, -0.02], c("#6d767a")); }),
  },
  hammer: { bones: 1, hands: (b, t) => { const k = t.swing?.down ?? 0; return [{ at: b.trunk ? b.chestAt(-0.14, 0.24, 0.4) : b.at, pole: [-0.7, -0.6, -0.2] }, { at: b.trunk ? b.chestAt(0.2, 0.42 - 0.2 * k, 0.2 + 0.22 * k) : b.at, pole: [0.9, -0.3, -0.2] }]; }, at: (b, t) => { const a = axes(b.yaw.x, -0.6 + 1.5 * (t.swing?.down ?? 0)); return [[b.joints.hands[1] ?? b.at, a]]; }, dress: (on) => on(0, (k) => { k.put(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), [0, 0.09, -0.02], c("#a68c66")); k.box(0, 0.24, -0.03, 0.035, 0.04, 0.13, c("#6d767a")); }) },
  rubble: { bones: 1, ...both(0.22, 0.08, 0.34), dress: (on) => on(0, (k) => { k.box(0, 0, 0, 0.44, 0.13, 0.3, c("#a8553f"), [0.1, 0.2, 0.05]); k.box(0.04, 0.12, 0.02, 0.62, 0.05, 0.14, c("#c4ac80"), [0, 0.3, 0.12]); k.box(-0.1, 0.13, -0.08, 0.2, 0.1, 0.16, c("#c9c2b2"), [0.2, 0.7, 0]); }) },
});
/** Two wheels with a handle, which is leant back and pushed, with `goods` on it: how far before whoever pushes it stands, how far back it is leant, and how long it is. */
const PUSHED = { out: 0.78, back: 0.42, long: 1.1 };
const truck = (goods) => {
  const on = (b) => { const f = axes(b.yaw.x), under = [-0.16, 0, 0.16].map((d) => { const [x, , z] = from(b.at, f, 0, 0, PUSHED.out + d); return b.ground(x, z); }), [x, , z] = from(b.at, f, 0, 0, PUSHED.out); return [[x, (under[0] + under[1] + under[2]) / 3 + 0.12, z], axes(b.yaw.x, -PUSHED.back)]; };
  return {
    bones: 1, at: (b) => [on(b)], hands: (b) => { const [at, a] = on(b); return [-1, 1].map((k) => ({ at: from(at, a, k * 0.15, PUSHED.long, -0.02), pole: [k * 0.8, -0.6, -0.4] })); },
    dress: (bone) => bone(0, (k) => {
      for (const s of [-1, 1]) { k.box(s * 0.17, PUSHED.long / 2, 0, 0.03, PUSHED.long, 0.03, PLASTIC[3]); k.put(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), [s * 0.24, 0, 0.07], BLACK, [0, 0, Math.PI / 2]); k.put(new THREE.CylinderGeometry(0.05, 0.05, 0.056, 8), [s * 0.24, 0, 0.07], CHALK, [0, 0, Math.PI / 2]); }
      for (const y of [0.12, 0.5, 0.86, PUSHED.long]) k.box(0, y, 0, 0.34, 0.028, 0.028, PLASTIC[3]);
      k.box(0, -0.05, -0.17, 0.42, 0.02, 0.34, BLACK);
      goods?.(k);
    }),
  };
};
Object.assign(LOADS, {
  truck: truck(),
  boxes: truck((k) => { for (const [i, [w, h, d]] of [[0.5, 0.34, 0.38], [0.46, 0.3, 0.36], [0.4, 0.26, 0.34]].entries()) { const y = [0.13, 0.45, 0.73][i], tone = shade(CARD, [0.94, 1.06, 0.98][i]); k.box(0.02 * (i % 2), y, -0.21, w, h - 0.01, d, tone); k.box(0.02 * (i % 2), y + h / 2 - 0.004, -0.21, 0.05, 0.004, d + 0.004, shade(CARD, 1.3)); } }),
  greens: truck((k) => { for (let i = 0; i < 4; i++) crate(k, 0, 0.19 * i - 0.03, -0.21, PLASTIC[i % 2], i === 3 ? FRUIT[4] : null, 0, 5); }),
  bread: truck((k) => { for (let i = 0; i < 6; i++) { const y = 0.14 * i - 0.02; k.box(0, y, -0.22, 0.56, 0.02, 0.4, PLASTIC[0]); for (const s of [-1, 1]) { k.box(0, y + 0.05, -0.22 + s * 0.2, 0.56, 0.06, 0.015, PLASTIC[0]); k.box(s * 0.28, y + 0.05, -0.22, 0.015, 0.06, 0.4, PLASTIC[0]); } if (i > 3) for (const s of [-0.18, 0, 0.18]) k.box(s, y + 0.07, -0.22, 0.13, 0.08, 0.3, c("#c08a4a")); } }),
});
const sum = (names) => names.reduce((n, name) => n + LOADS[name].bones, 0);
/** The look of somebody who may have any of `names` in their hands: which of them is in `things.load`. What the look has of its own keeps its first bones. */
export function handy(look, names) {
  const own = look.extra ?? 0, first = names.map((_, i) => own + sum(names.slice(0, i)));
  return {
    ...look, extra: own + sum(names),
    dress(s, p, r) { look.dress?.(s, p, r); names.forEach((name, i) => LOADS[name].dress((n, build) => s.on(X + first[i] + n, (q) => build(tools(q, IDENTITY))))); },
    things: (b) => ({ load: null, ...look.things?.(b) }),
    want: (b, want, t) => { const mine = look.want?.(b, want, t) ?? {}; return t.load ? { ...mine, hands: LOADS[t.load].hands(b, t).map((h, i) => h ?? mine.hands?.[i]), lean: (want.lean ?? 0) - (["crates", "fruit", "trays", "board", "card", "rubble"].includes(t.load) ? 0.05 : 0) } : mine; },
    carry(b, dt, want, t) { look.carry?.(b, dt, want, t); names.forEach((name, i) => { const at = t.load === name ? LOADS[name].at(b, t) : null; for (let n = 0; n < LOADS[name].bones; n++) b.put(first[i] + n, at ? at[n][0] : b.at, at ? at[n][1] : NONE); }); },
  };
}

/** Hires whoever is wanted, as `one` = { p, on, task, x, y }, and has them get on with it. `looks` are used in turn. */
export function createHands({ material, casts, group, ground, calm }, looks, seed) {
  const all = [];
  return {
    all,
    /** Somebody with nothing to do, or a new one if there are fewer than `most`. */
    free(most, look) {
      const idle = all.find((one) => !one.on && (look === undefined || one.look === look));
      if (idle || all.length >= most) return idle ?? null;
      const own = look ?? all.length % looks.length, p = createPerson(looks[own], { material, casts, seed: seed + all.length * 7, calm, ground: (x, z) => ground(x, -z) }), one = { p, look: own, on: false, task: null, speed: looks[own].manner?.speed ?? 1.2 };
      group.add(p.mesh); all.push(one);
      return one;
    },
    /** Has somebody begin at a place with a `task`. */
    start(one, [x, y], yaw, task) { one.p.place(x, -y, yaw); one.on = true; one.hidden = one.enters = false; one.task = task; },
    stop(one) { one.on = false; one.task = null; one.p.things.load = null; one.p.show(false); },
    /** Moves them all on by `dt` seconds. `seen` says whether somebody can be made out, or their shadow. */
    move(dt, seen) {
      for (const one of all) {
        if (!one.on) continue;
        const { value, done } = one.task.next(dt);
        if (done) { this.stop(one); continue; }
        one.hidden = value === HIDDEN;
        const [x, , z] = one.p.at;
        one.p.show(!one.hidden && seen(x, -z));
        if (dt > 0 && !one.hidden) one.p.move(dt, value);
      }
    },
    /** Each of them who is out, and whether they are at a door. */
    get about() { return all.flatMap((one, id) => (one.on && !one.hidden ? [{ id, x: one.p.at[0], y: -one.p.at[2], door: one.enters }] : [])); },
    /** The same, as shapes for whoever is on foot. */
    get shapes() { return all.filter((one) => one.on && one.p.mesh.visible).map(({ p }) => ({ x: p.at[0], y: -p.at[2], r: 0.24 })); },
  };
}
/** In place of what somebody wants, for as long as they are indoors or in a cab. */
export const HIDDEN = Symbol("hidden");
const IN = 0.9; // metres behind a door that somebody turns up

const NEAR = 0.55, TIRES = 5; // metres before somebody at which one waits for them to go by, and seconds after which one goes round them as best one can
/** Goes along `way`, the places of sim/footing.js, waiting for whoever gets in the way of it. `others()` gives who that might be, `more` what else they want on the way, and `long` how much further before them what they push goes. */
export function* walk(one, way, { others = () => [], speed = one.speed, more, stop = 0.1, long = 0 } = {}) {
  let stood = 0;
  for (const [i, [x, y]] of way.entries()) {
    const last = i === way.length - 1;
    for (let since = 0; ;) {
      const [ax, , az] = one.p.at, dx = x - ax, dy = y + az, far = Math.hypot(dx, dy);
      if (far < (last ? stop : 0.22) || since > 6 + 3 * Math.max(far, 1)) break;
      const held = far > 0.3 && stood < TIRES && others().some((o) => { const u = o.x - ax, v = o.y + az, on = (u * dx + v * dy) / far, off = Math.abs(u * dy - v * dx) / far; return on > 0.05 && on < NEAR + long + (o.r ?? 0.25) + 0.24 && off < (o.r ?? 0.25) + 0.24; });
      const dt = yield held ? { ...more, look: undefined } : { to: [x, -y], through: !last, speed, ...more };
      since += dt; stood = held ? stood + dt : Math.max(0, stood - dt * 0.5);
    }
  }
}
/** Stays for some seconds, facing `yaw`. */
export function* stay(seconds, want = {}) { for (let t = 0; t < seconds;) t += yield typeof want === "function" ? want(t) : want; }
/** Turns to face `yaw`. */
export function* face(one, yaw) { for (let t = 0; t < 2.2 && Math.abs(turnTo(one.p.body.yaw.x, yaw)) > 0.2;) t += yield { face: yaw }; }
/** Bends down to put something down or take it up, and has `change` happen when the hands are at it. `low` is how far they go. */
export function* bend(one, yaw, change, low = 1) {
  yield* face(one, yaw);
  let done = false;
  for (let t = 0; t < 1.7;) { const k = smooth(t, 0, 0.75) * (1 - smooth(t, 0.95, 1.7)); if (t > 0.8 && !done) { done = true; change(); } t += yield { face: yaw, crouch: 0.3 * k * low, lean: 0.75 * k * low, look: false, nod: 0.35 * k }; }
  if (!done) change();
}
/** Goes through a door that is held open for it: from behind it to the place `from` before it, or the other way. */
export function* through(one, { door, from: before }, out, { doors, others }) {
  const inside = [door.at[0] - door.out[0] * IN, door.at[1] - door.out[1] * IN];
  if (out) one.p.place(inside[0], -inside[1], door.yaw); else yield* walk(one, [before], { others });
  one.enters = true;
  const steps = walk(one, [out ? before : inside], { stop: 0.15 });
  for (let dt = 0, step; !(step = steps.next(dt)).done;) { doors.hold(door); dt = yield step.value; }
  if (out) one.enters = false;
}
