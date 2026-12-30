import * as THREE from "three";
import { builder } from "./solids.js";
import { createPerson } from "./people.js";
import { shade } from "./skin.js";
import { Spring, axes, clamp, from, smooth, turnTo } from "./motion.js";

const SIDES = [-1, 1];
/** Something to sit on, with its front to -z and its feet on the ground, `wide` metres from arm to arm. */
function settee(wide, colour, cushions) {
  const b = builder(), C = shade(colour, 1), D = shade(colour, 0.86), L = shade(colour, 1.12), half = wide / 2, FOOT = shade("#6b4a3a", 1);
  const slab = (x, y, z, r, long, tall, c) => b.tube([[x - long / 2, y, z, r * 0.8], [x - long / 2 + 0.03, y, z, r], [x + long / 2 - 0.03, y, z, r], [x + long / 2, y, z, r * 0.8]], c, { sides: 10, squash: tall });
  b.box(0, 0.24, 0.02, wide - 0.1, 0.22, 0.66, D);
  for (let i = 0; i < cushions; i++) { const w = (wide - 0.34) / cushions; slab(-half + 0.17 + w * (i + 0.5), 0.38, -0.06, 0.29, w - 0.012, 0.28, L); }
  b.box(0, 0.6, 0.29, wide - 0.2, 0.56, 0.14, C); slab(0, 0.87, 0.29, 0.1, wide - 0.16, 0.8, C);
  for (const s of SIDES) { b.box(s * (half - 0.09), 0.38, 0, 0.17, 0.42, 0.72, C); b.tube([[s * (half - 0.09), 0.6, -0.38, 0.09], [s * (half - 0.09), 0.6, -0.34, 0.11], [s * (half - 0.09), 0.6, 0.34, 0.11]], D, { sides: 12 }); for (const z of [-0.28, 0.28]) b.tube([[s * (half - 0.12), 0.14, z, 0.03], [s * (half - 0.11), 0, z, 0.02]], FOOT, { sides: 7 }); }
  return b;
}
export const LOADS = {
  sofa: { shape: () => settee(1.72, "#c2553f", 2), reach: 0.86, sits: [-0.36, 0.36], high: 0.5 },
  armchair: { shape: () => settee(0.94, "#5f7f86", 1), reach: 0.47, sits: [0, null], high: 0.5 },
};
const CARRY = { speed: 0.7, cycle: 1.12, push: 0.35, strike: 0.08, lean: 0, crouch: 0.045, arms: 0, bounce: 0.012, curious: 0.5, sway: 0.75, brisk: 1.1 };
export const HAULIERS = [
  { manner: { ...CARRY, build: 1.05 }, coat: "#d9b04a", legs: "#3e4c58", hair: "#3b322e", skirt: 0.8 },
  { manner: { ...CARRY, tall: 0.97 }, coat: "#5f8a4c", legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", skirt: 0.8 },
];

/**
 * Two people with something heavy between them. One of them goes backwards. Told to `rest` they put it down, walk round
 * to the front of it and sit, and when that is over they pick it up again. It has the ways of one person from people.js.
 */
export function createCarriers(load, looks, { material, casts, ground, seed = 1, calm = false }) {
  const { shape, reach, sits, high } = LOADS[load], two = looks.map((look, i) => createPerson(look, { material, casts, ground, seed: seed + i * 31, calm })), thing = casts.add(new THREE.Mesh(shape().geometry(), material)), mesh = new THREE.Group();
  thing.userData.moves = true; thing.matrixAutoUpdate = false; thing.frustumCulled = false;
  mesh.add(thing, ...two.map((p) => p.mesh)); two.forEach((p) => p.show());
  mesh.visible = false;
  const at = [0, 0, 0], v = [new Spring(0.8), new Spring(0.8)], yaw = new Spring(0.6), lift = new Spring(0.9, 1, 1), gap = reach + 0.34, HIGH = 0.6;
  let stage = "carry", since = 0, pose = axes(0);
  const stageTo = (s) => { stage = s; since = 0; }, end = (s, k = gap) => from(at, axes(yaw.x), s * k, 0, 0);
  return {
    mesh, two, look: { manner: CARRY }, get at() { return at; }, get resting() { return stage !== "carry"; }, get yaw() { return yaw.x; }, get stage() { return stage; }, thing,
    get body() { return two[0].body; },
    show(on = true) { mesh.visible = on; },
    /** `facing` is the way the front of it looks, square to the way they go. */
    place(x, z, heading, facing = heading + Math.PI / 2) {
      at[0] = x; at[2] = z; at[1] = ground(x, z);
      yaw.set(facing); v.forEach((s) => s.set(0)); lift.set(1); stageTo("carry");
      two.forEach((p, i) => { const e = end(SIDES[i]); p.place(e[0], e[2], facing - SIDES[i] * (Math.PI / 2)); });
      return this;
    },
    move(dt, want = {}) {
      since += dt;
      const near = (i, x, z) => Math.hypot(two[i].at[0] - x, two[i].at[2] - z) < 0.16, carrying = stage === "carry";
      let gx = 0, gz = 0;
      if (carrying && want.rest) stageTo("lower");
      if (carrying && want.to && !want.rest) { const dx = want.to[0] - at[0], dz = want.to[1] - at[2], far = Math.hypot(dx, dz) || 1, s = want.through ? want.speed ?? CARRY.speed : Math.min(want.speed ?? CARRY.speed, far * 1.5); gx = (dx / far) * s; gz = (dz / far) * s; if (far > 0.5) { const h = Math.atan2(dx, -dz), a = h + Math.PI / 2, b = h - Math.PI / 2; yaw.bear(Math.abs(turnTo(yaw.x, a)) < Math.abs(turnTo(yaw.x, b)) ? a : b, dt); } } else yaw.to(yaw.x, dt);
      at[0] += v[0].to(gx, dt) * dt; at[2] += v[1].to(gz, dt) * dt; at[1] = ground(at[0], at[2]);
      lift.to(["carry", "raise"].includes(stage) && !(stage === "raise" && since < 0.7) ? 1 : 0, dt);
      const down = 1 - clamp(lift.x, 0, 1), low = stage === "lower" || stage === "raise" ? 1 : carrying ? smooth(down, 0.02, 0.5) : 0, a = axes(yaw.x);
      if (stage === "lower" && since > 1.5) stageTo("round");
      if (stage === "sat" && !want.rest) stageTo("back");
      if (stage === "raise" && lift.x > 0.97) stageTo("carry");
      const ready = two.map((p, i) => {
        const s = SIDES[i], place = sits[i], e = end(s), face = yaw.x - s * (Math.PI / 2), corner = from(at, a, s * (gap + 0.02), 0, 0.62);
        if (stage === "round" || stage === "sat" || stage === "back") {
          if (place === null) { p.move(dt, stage === "back" ? { to: [e[0], e[2]], face, speed: 0.9 } : { to: [corner[0], corner[2]], face: turnTo(0, yaw.x - s * 0.9), look: want.look, beat: want.beat }); return near(i, e[0], e[2]); }
          const seat = from(at, a, place, high + 0.02, 0.05), stand = from(at, a, place, 0, 0.62), sit = { at: seat, yaw: yaw.x, stand: [stand[0], stand[2]] };
          if (stage !== "back") {
            const past = p.passed || near(i, corner[0], corner[2]); p.passed = past;
            const at2 = past && Math.hypot(p.at[0] - stand[0], p.at[2] - stand[2]) < 0.4;
            p.move(dt, past ? { to: sit.stand, sit, face: at2 ? yaw.x : null, look: want.look, beat: want.beat, speed: 0.9 } : { to: [corner[0], corner[2]], speed: 0.95 });
            return p.body.seated > 2.2;
          }
          if (p.body.seated > 0) p.passed = false;
          const back = p.passed || near(i, corner[0], corner[2]); p.passed = back;
          p.move(dt, back ? { to: [e[0], e[2]], face, speed: 0.9 } : { to: [corner[0], corner[2]], speed: 0.95 });
          return p.passed && near(i, e[0], e[2]);
        }
        p.passed = false;
        // Both keep level with the thing, and so aim a little ahead of where it is.
        const lead = 0.56, grip = (k) => ({ at: from([at[0], thing.matrix.elements[13], at[2]], pose, s * (reach - 0.02), 0.13, k * s * -0.24), pole: [k * 0.6, -0.8, -0.3] });
        p.move(dt, { to: [e[0] + v[0].x * lead, e[2] + v[1].x * lead], face, speed: 1.4, look: want.look, cycle: want.cycle, keep: want.keep === undefined ? undefined : want.keep + i * 0.37, crouch: 0.3 * low * down, lean: 0.75 * low * down, hands: (stage === "lower" && since > 1.1) || (stage === "raise" && since < 0.25) ? null : [grip(-1), grip(1)] });
        return true;
      });
      if (stage === "round" && ready.every(Boolean)) stageTo("sat");
      if (stage === "back" && ready.every(Boolean)) stageTo("raise");
      // It hangs from four hands, so it goes up and down and leans with whoever has the end of it.
      const [p, q] = two.map(({ body }) => body.high.x - body.p.hip), up = clamp(lift.x, 0, 1.05), k = up > 0.9 ? 1 : 0;
      pose = axes(yaw.x, 0, clamp((p - q) * 0.5 * k, -0.05, 0.05));
      const y = at[1] + up * (HIGH + (p + q) * 0.4 * k);
      thing.matrix.set(pose.x[0], pose.y[0], pose.z[0], at[0], pose.x[1], pose.y[1], pose.z[1], y, pose.x[2], pose.y[2], pose.z[2], at[2], 0, 0, 0, 1);
      thing.matrixWorldNeedsUpdate = true;
    },
  };
}
