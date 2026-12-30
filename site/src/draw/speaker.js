import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";

const c = (hex) => new THREE.Color(hex);
const SHELL = c("#ec8b9b"), TRIM = c("#f6e9c8"), DARK = c("#24384c"), CONE = c("#3d5870"), RIB = c("#56738a"), CAP = c("#f2b233"), CORD = c("#1f6f78"), ON = c("#9bd64f"), OFF = c("#7d8a86");
const TILT = 0.6, LIFT = 0.064, POP = 0.45; // how far back it leans, its middle above the slats, and seconds to come out of the bag

/** A small round speaker of nobody's make: a bun on two feet, leaning back to look at whoever put it there. */
export function createBox(plate) {
  const material = solidMaterial(plate, { near: true }), mesh = (b) => new THREE.Mesh(b.geometry(), material);
  const lathe = (b, rings, colour, K = 40) => {
    // Each ring is [along, radius], with the face of the thing towards +z.
    const n = rings.map(([z, r], i) => { const [z0, r0] = rings[Math.max(0, i - 1)], [z1, r1] = rings[Math.min(rings.length - 1, i + 1)], l = Math.hypot(z1 - z0, r1 - r0) || 1; return [(z1 - z0) / l, -(r1 - r0) / l]; });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < K; k++) {
      const at = (j, m) => { const a = (m / K) * Math.PI * 2; return [Math.cos(a) * rings[j][1], Math.sin(a) * rings[j][1], rings[j][0]]; }, up = (j, m) => { const a = (m / K) * Math.PI * 2; return [Math.cos(a) * n[j][0], Math.sin(a) * n[j][0], n[j][1]]; };
      b.tri(at(i, k), at(i, k + 1), at(i + 1, k + 1), colour, 0, up(i, k), up(i, k + 1), up(i + 1, k + 1));
      b.tri(at(i, k), at(i + 1, k + 1), at(i + 1, k), colour, 0, up(i, k), up(i + 1, k + 1), up(i + 1, k));
    }
  };
  const shell = builder(), cone = builder(), lamp = [ON, OFF].map((colour) => { const b = builder(); b.add(new THREE.SphereGeometry(0.0042, 10, 8), colour, new THREE.Matrix4().makeTranslation(0.0395, -0.0395, 0.0345)); return mesh(b); });
  lathe(shell, [[-0.046, 0.001], [-0.046, 0.032], [-0.04, 0.047], [-0.02, 0.0605], [0.004, 0.0655], [0.02, 0.0645], [0.032, 0.058], [0.036, 0.0515]], SHELL);
  lathe(shell, [[0.036, 0.0515], [0.0385, 0.049], [0.0375, 0.0445], [0.031, 0.043]], TRIM);
  lathe(shell, [[0.02, 0.0435], [0.02, 0.001]], DARK);
  lathe(cone, [[0.031, 0.049], [0.0345, 0.046], [0.031, 0.0425]], DARK);
  lathe(cone, [[0.031, 0.0425], [0.026, 0.035]], CONE);
  lathe(cone, [[0.026, 0.035], [0.0235, 0.031]], RIB);
  lathe(cone, [[0.0235, 0.031], [0.017, 0.02]], CONE);
  cone.add(new THREE.SphereGeometry(0.0195, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.62), CAP, new THREE.Matrix4().makeTranslation(0, 0, 0.017));
  // Three buttons along the top of the shell, for on, along and up.
  for (const [i, colour] of [TRIM, CORD, CAP].entries()) shell.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 16), colour, new THREE.Matrix4().makeRotationZ((1 - i) * 0.36).multiply(new THREE.Matrix4().makeTranslation(0, 0.0645, -0.004)));
  shell.tube([[0.055, 0.03, -0.012, 0.0032], [0.078, 0.022, -0.02, 0.0032], [0.09, -0.004, -0.024, 0.0032], [0.082, -0.03, -0.022, 0.0032], [0.057, -0.026, -0.012, 0.0032]], CORD, { sides: 6 });
  const group = new THREE.Group(), lean = new THREE.Group(), feet = builder(), moving = mesh(cone);
  moving.scale.set(0.88, 0.88, 1);
  for (const s of [-1, 1]) feet.box(s * 0.027, 0.006, 0.004, 0.018, 0.013, 0.05, DARK);
  lean.position.y = LIFT;
  lean.rotation.x = -TILT;
  lean.add(mesh(shell), moving, ...lamp);
  group.add(lean, mesh(feet));
  group.visible = false;
  let out = 0, wanted = false, pushed = 0;
  return {
    group,
    show(on, at_once = false) { wanted = on; if (at_once) out = on ? 1 : 0; },
    get out() { return out; },
    /** Which way its face points, in the sitter's frame. */
    face: (to) => to.set(0, Math.sin(TILT), Math.cos(TILT)).applyEuler(group.rotation),
    /** `push` is how hard it is being driven, from 0 to 1, and `loud` how far up it is turned. */
    update(dt, { push = 0, on = false, loud = 0 } = {}, clock = 0) {
      out = Math.min(1, Math.max(0, out + (wanted ? dt : -dt) / POP));
      group.visible = out > 0;
      if (!out) return;
      pushed += (push - pushed) * Math.min(1, dt * (push > pushed ? 60 : 22));
      moving.position.z = 0.0075 * pushed;
      lamp[0].visible = on;
      lamp[1].visible = !on;
      const k = 1 - (1 - out) ** 3, shake = loud === 3 ? pushed * 0.0011 : 0;
      lean.position.set(shake * Math.sin(clock * 151), LIFT + (1 - k) * 0.12 + shake * Math.abs(Math.sin(clock * 97)), (1 - k) * 0.1);
      group.scale.setScalar((0.35 + 0.65 * k) * 1.12);
    },
  };
}
