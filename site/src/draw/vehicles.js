import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { boards } from "./letters.js";
import { Spring, TAU, clamp, smooth } from "./motion.js";
import { PACKED } from "../sim/hours.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p);
const GLASS = c("#56697a"), RED = c("#d2402f"), DARK = c("#33424e"), CREAM = c("#f3e7cb"), WHITE = c("#ffffff"), TYRE = c("#3b434a"), AMBER = c("#ffc65a");
const LIT = -1; // in place of the ground's height: a pane that glows as the light goes

export const BRAKE = -3, LEFT = -4, RIGHT = -5; // and lamps that come on when they are wanted
export const PRINT = -6; // and something with a light behind it, which keeps its own colours
export const INDOORS = -7; // and what is seen in a shop with its lights on, by day as well, where no sun falls on the glass
export const SHOWN = -8; // and something with a lamp over it, which has them after dark
export const HALTS = -9, GOES = -10; // and what is lit on a signal while the traffic is held, and while it is not
export const CLOTH = -15; // and cloth that the sun comes through
const NEVER = 0.02; // less than `packed` in sim/hours.js adds to any of these for a shop, whose lights are on by its hours
export const LAMPS = /* glsl */ `
  if (vBase < -14.5 && vBase > -15.5 && facing < 0.0 && uStrong > 0.0 && d < 90.0) {
    // The side that is off the sun takes the colour of what comes through from the other.
    vec3 behind = vWorld - n * 0.12;
    float comes = (1.0 - max(shadeInk(behind, behind.y - ground), midInk(behind))) * smoothstep(0.0, 0.2, -facing);
    paper = mix(paper, paper * (0.5 + 0.65 * paper / max(0.2, max(paper.r, max(paper.g, paper.b)))), comes);
    ink = mix(ink, 0.3, comes);
  }
  float put = vBase - floor(vBase + 0.5), on = 1.0;
  if (put > ${NEVER}) {
    float hours = floor((put - 0.05) / 0.37 * ${PACKED.steps}.0 + 0.5), shuts = floor(hours / 32.0) * 5.0 + ${PACKED.shuts}.0, opens = mod(hours, 32.0) * 15.0 + ${PACKED.opens}.0;
    on = (uHour >= opens && uHour < shuts) || uHour - 1440.0 >= opens || uHour + 1440.0 < shuts ? 1.0 : 0.0;
  }
  if (vBase < -0.5 && vBase > -2.5) lamp = vec4(vBase < -1.5 ? vec3(1.0, 0.86, 0.5) : vec3(1.0, 0.9, 0.62), vBase < -1.5 ? 1.0 : smoothstep(0.1, 0.4, uDusk) * mix(0.1, 0.9, dim) * on);
  if (vBase < -6.5 && vBase > -7.5) lamp = vec4(vTint, mix(0.5, 0.94, smoothstep(0.1, 0.4, uDusk)) * mix(0.08, 1.0, dim) * on);
  if (vBase < -6.5 && vBase > -7.5 && uNight > 0.0 && uCover.w > 0.0 && hash21(floor(vWorld.xz / 13.0) + 3.0) > 0.965) {
    // A tube that is on its way out, in a shop here and there: it dips now and then, a little and not fast.
    float bad = smoothstep(0.58, 0.66, noise2(vec2(uTime * 0.21, 4.0))) * smoothstep(0.55, 0.62, noise2(vec2(uTime * 3.1, 9.0)));
    lamp.a *= 1.0 - 0.45 * bad;
  }
  if (vBase < -5.5 && vBase > -6.5) lamp = vec4(vTint * 1.06, smoothstep(0.1, 0.4, uDusk) * mix(0.1, 0.92, dim) * on);
  if (vBase < -7.5 && vBase > -8.5) lamp = vec4(vTint * vec3(0.92, 0.88, 0.78), uLamps * 0.86 * on);
  if (vBase < -8.5 && vBase > -10.5) { float shows = vBase > -9.5 ? uHeld : 1.0 - uHeld; paper *= 0.4; lamp = vec4(vTint, shows); }`;

/** What vehicles are printed with: besides the glow of dusk, the lamps that each of them has on by itself. */
export function vehicleMaterial(plate) {
  const m = solidMaterial(plate, { marks: `${LAMPS}
    if (vBase < -2.5) {
      float shows = vBase > -3.5 ? vSignal.x : vBase > -4.5 ? vSignal.y : vSignal.z;
      vec3 glow = vBase > -3.5 ? vec3(1.0, 0.3, 0.2) : vec3(1.0, 0.72, 0.2);
      lamp = vec4(glow, max(shows, vBase > -3.5 ? 0.55 * smoothstep(0.2, 0.6, uDusk) : 0.0));
    }` });
  m.vertexShader = m.vertexShader.replace("void main() {", "attribute vec3 signal; varying vec3 vSignal; void main() { vSignal = signal;");
  m.fragmentShader = m.fragmentShader.replace("void main() {", "varying vec3 vSignal; void main() {");
  return m;
}

/** Letters standing just off a flat face: `at(u, v)` places a point `u` along and `v` up. */
export function letter(b, text, size, at, colour, base = 0) {
  const { boards: list, width } = boards(text, size);
  for (const four of list) b.quad(...four.map(([u, v]) => at(u - width / 2, v)), colour, base);
}
const pane = (b, x, y, z, sx, sy, sz, colour = GLASS, base = LIT) => b.box(x, y, z, sx, sy, sz, colour, base);

// Whatever lies on a side stands at least a centimetre and a half off what is behind it. Closer than that, the two
// trade places from frame to frame a hundred metres off.
// Vehicles are built driving towards -z with their middles over the origin. Wheels and doors are apart from the bodies, since they move.
const DOORS = [-3.95, 0.72], INSIDE = c("#7a6a55");
export const BUS = { axles: [-2.75, 2.9], wheel: 0.5, track: 1.17, axle: 2.8 }, CAR = { axles: [-1.3, 1.28], wheel: 0.32, track: 0.81, axle: 1.3 };
/** A wheel about its own middle, with nuts to see it turn by. */
export function wheelParts(b, r) {
  const at = (geometry, colour, y = 0, z = 0) => b.add(geometry.rotateZ(Math.PI / 2), colour, new THREE.Matrix4().makeTranslation(0, y, z)), wide = r * 0.42;
  at(new THREE.CylinderGeometry(r, r, wide, 22), TYRE);
  at(new THREE.CylinderGeometry(r * 0.56, r * 0.56, wide + 0.04, 16), CREAM);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; at(new THREE.CylinderGeometry(r * 0.09, r * 0.09, wide + 0.075, 7), DARK, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36); }
  at(new THREE.CylinderGeometry(r * 0.13, r * 0.13, wide + 0.08, 8), DARK);
}
/** One leaf of a door, hung by the edge it folds back to. */
export function leafParts(b) { b.box(0, 0, 0.3, 0.03, 1.88, 0.58, RED); b.box(-0.02, 0.06, 0.3, 0.03, 1.6, 0.46, GLASS, LIT); }
export function busParts(b) {
  const L = 10.4, W = 2.5;
  b.box(0, 1.32, 0, W, 1.96, L, RED);
  b.box(0, 3.27, 0.04, W, 1.94, L - 0.08, RED);
  b.box(0, 4.26, 0.1, W - 0.3, 0.1, L - 0.6, CREAM);
  b.box(0, 2.32, 0, W + 0.06, 0.09, L + 0.06, CREAM);
  b.box(0, 0.36, 0, W + 0.02, 0.12, L - 0.4, DARK);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -3.85 + i * 1.52;
      pane(b, s * W / 2, 3.38, z, 0.06, 0.88, 1.36);
      if (!(s < 0 && (i === 0 || i === 3))) pane(b, s * W / 2, 1.72, z, 0.06, 0.9, 1.36);
      // Somebody at every other window, looking at their phone.
      if ((i * 7 + (s > 0 ? 1 : 0)) % 3 !== 1) for (const [y, r] of [[3.22, 0.13], [3.0, 0.2]]) b.add(new THREE.CylinderGeometry(r, r, 0.02, 12).rotateZ(Math.PI / 2), DARK, new THREE.Matrix4().makeTranslation(s * (W / 2 + 0.045), y, z + 0.25));
    }
    // Inside the doors: a lit floor, a yellow pole and the stairs or the ticket machine.
    if (s < 0) for (const z of DOORS) { b.box(-W / 2 - 0.01, 1.35, z, 0.02, 1.8, 1.22, INSIDE); b.box(-W / 2 - 0.026, 0.5, z, 0.02, 0.1, 1.2, AMBER); b.box(-W / 2 - 0.026, 1.4, z + 0.12, 0.02, 1.7, 0.045, c("#e6b04a")); b.box(-W / 2 - 0.026, 1.0, z - 0.32, 0.02, 0.9, 0.3, DARK); }
    // The arch over each wheel.
    for (const z of BUS.axles) b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI), DARK, new THREE.Matrix4().makeTranslation(s * (W / 2 + 0.002), 0.46, z));
  }
  for (const s of [-1, 1]) {
    pane(b, 0, 3.42, s * L / 2, 2.2, 0.95, 0.06);
    if (s < 0) pane(b, 0, 1.6, s * L / 2, 2.25, 1.15, 0.06);
    for (const x of [-0.95, 0.95]) {
      b.box(x, 0.78, s * (L / 2 + 0.03), 0.3, 0.2, 0.05, s < 0 ? CREAM : c("#8a2f2f"), s < 0 ? -2 : BRAKE);
      b.box(x * 1.2, 1.04, s * (L / 2 + 0.03), 0.16, 0.18, 0.05, c("#b9773a"), x < 0 ? LEFT : RIGHT);
    }
  }
}
/** What a bus says: its number and where it is going at the front and on both sides, and its number again behind. */
export function blindParts(b, { number, to }, { side = 0.26 } = {}) {
  const L = 10.4, W = 2.5, BOARD = c("#26323b"), lines = to.split("|");
  const say = (size, wide, at) => {
    const digits = boards(number, size).width, room = wide - digits - size * 0.55, small = Math.min(size * (lines.length > 1 ? 0.46 : 0.8), ...lines.map((l) => (size * room) / boards(l, size).width));
    lines.forEach((l, i) => letter(b, l, small, (u, v) => at(u - (digits + size * 0.55) / 2, v + size / 2 - small / 2 + ((lines.length - 1) / 2 - i) * small * 1.25), AMBER, -2));
    letter(b, number, size, (u, v) => at(u + (wide - digits) / 2, v), AMBER, -2);
  };
  b.box(0, 2.6, -L / 2 - 0.005, 2.1, 0.46, 0.03, BOARD);
  say(0.32, 1.96, (u, v) => [-u, 2.44 + v, -L / 2 - 0.06]);
  b.box(0.55, 2.6, L / 2 + 0.005, 0.9, 0.42, 0.03, BOARD);
  letter(b, number, 0.3, (u, v) => [0.55 + u, 2.45 + v, L / 2 + 0.06], AMBER, -2);
  const wide = side * 10.5;
  for (const s of [-1, 1]) {
    b.box(s * (W / 2 + 0.02), 2.5 + side / 2, -1.0, 0.03, side * 1.5, wide + side * 0.8, BOARD);
    say(side, wide, (u, v) => [s * (W / 2 + 0.065), 2.5 + v, -1.0 - s * u]);
  }
}
export function carParts(b, wheels = true) {
  const side = [[-2.05, 0.35], [-2.08, 0.72], [-1.2, 0.86], [-0.62, 1.38], [0.85, 1.42], [1.62, 0.95], [2.05, 0.88], [2.08, 0.35]], W = 0.86;
  const at = (x, [z, y]) => [x * (y > 1 ? 0.84 : 1), y, z];
  for (let i = 0; i < side.length; i++) { const p = side[i], q = side[(i + 1) % side.length]; b.quad(at(-W, p), at(W, p), at(W, q), at(-W, q), i === 2 || i === 4 ? GLASS : WHITE); }
  for (const s of [-1, 1]) {
    for (const [i, j, k] of [[0, 1, 7], [1, 6, 7], [1, 2, 6], [2, 5, 6], [2, 3, 5], [3, 4, 5]]) b.tri(at(s * W, side[i]), at(s * W, side[j]), at(s * W, side[k]), WHITE);
    const o = 1.03;
    for (const [z0, z1] of [[-0.98, 0.14], [0.2, 1.42]]) { const slope = (z) => Math.min(1.31, z < -0.6 ? 0.92 + (z + 1.15) * 0.75 : z > 0.85 ? 1.33 - (z - 0.85) * 0.55 : 1.31); const w = (y) => W * o * (y > 1 ? 1 - 0.16 * Math.min(1, (y - 0.9) / 0.48) : 1); b.quad([s * w(0.92), 0.92, z0], [s * w(0.92), 0.92, z1], [s * w(slope(z1)), slope(z1), z1], [s * w(slope(z0)), slope(z0), z0], GLASS); }
    if (wheels) for (const z of [-1.3, 1.28]) { b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16).rotateZ(Math.PI / 2), TYRE, new THREE.Matrix4().makeTranslation(s * W, 0.32, z)); b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10).rotateZ(Math.PI / 2), CREAM, new THREE.Matrix4().makeTranslation(s * W, 0.32, z)); }
    b.box(s * 0.62, 0.66, -2.07, 0.28, 0.12, 0.05, CREAM);
    b.box(s * 0.64, 0.74, 2.07, 0.26, 0.12, 0.05, c("#a63a34"), BRAKE);
  }
}

/** Something on four wheels as it goes along: where its body hangs over them, and how far each has turned. */
class Ride {
  constructor(bus, calm) {
    Object.assign(this, { bus, much: calm ? 0.4 : 1, yaw: null, far: 0 });
    const loose = calm ? 0.9 : bus ? 0.32 : 0.42;
    this.pitch = new Spring(bus ? 0.8 : 1.3, loose); this.roll = new Spring(bus ? 0.65 : 1.15, loose); this.heave = new Spring(bus ? 1 : 1.5, loose); this.kneel = new Spring(0.5, 1.1); this.doors = new Spring(0.75, 1); this.steer = new Spring(1.6, 1);
  }
  /** `p` is where the traffic has it. Leans back when it pulls away and forward when it brakes, and out of a bend. */
  move(dt, p, v) {
    const { much, bus } = this, last = this.yaw ?? p.yaw, turn = dt > 0 ? Math.atan2(Math.sin(p.yaw - last), Math.cos(p.yaw - last)) / dt : 0;
    this.yaw = p.yaw;
    if (dt > 0) {
      const bump = v.speed > 1 ? 0.35 * Math.sin(p.s * 1.7) * Math.sin(p.s * 0.31 + v.paint * 9) : 0;
      this.pitch.to(clamp(v.pull * (bus ? 0.016 : 0.02), -0.06, 0.05) * much + 0.0025 * bump * much, dt);
      this.roll.to(clamp(-turn * v.speed * (bus ? 0.022 : 0.018), -0.06, 0.06) * much, dt);
      this.heave.to(0.022 * bump * much, dt);
      this.kneel.to(v.bus && v.kneels ? 1 : 0, dt);
      this.doors.to(v.bus && v.opens ? 1 : 0, dt);
      this.steer.to(clamp(p.steer, -0.6, 0.6), dt);
    }
  }
}

export const PAINTS = ["#8fa7a8", "#e9e2cf", "#5f7f94", "#b8503f", "#4d5a62", "#d7b26a", "#a9b0aa", "#6f8f6a"].map(c);
/** The buses and cars of the main road, drawn wherever `traffic` in sim/traffic.js says they are. `routes` are those of the timetable, for what each bus says. */
export function createVehicles(traffic, { plate, show, group, routes, calm = false }) {
  const { lanes, pool } = traffic, material = vehicleMaterial(plate), buses = pool.map((v) => ({ v, ride: new Ride(true, calm) })), cars = lanes.flatMap(({ fleet }) => fleet.map((v) => ({ v, ride: new Ride(false, calm) })));
  const make = (fill, n) => { const b = builder(); fill(b); const mesh = new THREE.InstancedMesh(b.geometry(), material, Math.max(1, n)); mesh.count = n; return show(mesh); };
  const signals = (mesh) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3), 3); mesh.geometry.setAttribute("signal", a); return a; };
  const kinds = [[buses, BUS, make(busParts, buses.length)], [cars, CAR, make((b) => carParts(b, false), cars.length)]].map(([list, size, mesh]) => ({ list, size, mesh, lit: signals(mesh), wheels: make((b) => wheelParts(b, size.wheel), list.length * 4) })), leaves = make(leafParts, buses.length * 4);
  cars.forEach(({ v }, i) => kinds[1].mesh.setColorAt(i, PAINTS[Math.floor(v.paint * 7.99)]));
  const made = new Map(), blinds = routes.map(({ number, to }) => { const key = `${number} ${to}`; if (!made.has(key)) { const b = builder(); blindParts(b, { number, to }); made.set(key, b.geometry()); } return made.get(key); });
  for (const one of buses) {
    one.blind = new THREE.Mesh(blinds[0], material);
    one.blind.matrixAutoUpdate = one.blind.frustumCulled = one.blind.visible = false;
    group.add(one.blind);
  }
  const spin = new THREE.Quaternion(), tip = new THREE.Euler(), one = v3(1, 1, 1), NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0), ROAD = new THREE.Matrix4(), HANG = new THREE.Matrix4(), M = new THREE.Matrix4(), P = v3(), blink = { t: 0 };
  /** `dt` seconds on. A bus kneels to the kerb on its left; its wheels stay where they are. */
  function drive(dt) {
    traffic.advance(dt);
    blink.t += dt;
    const flash = blink.t % 0.74 < 0.4 ? 1 : 0;
    for (const { list, size, mesh, lit, wheels } of kinds) {
      // The buses that are out come first in what is drawn; every car has a place of its own there, for its colour.
      let n = 0;
      list.forEach(({ v, ride, blind }, k) => {
        const lane = lanes[v.way], out = v.bus ? v.journey !== null : lane.traffic.includes(v), i = v.bus ? n : k;
        if (blind) blind.visible = out;
        if (!out) { v.shown = null; ride.yaw = null; if (!v.bus) { mesh.setMatrixAt(i, NOWHERE); for (let w = 0; w < 4; w++) wheels.setMatrixAt(i * 4 + w, NOWHERE); } return; }
        n++;
        const p = traffic.place(lane, v), { pitch, roll, heave, kneel, doors, steer } = (ride.move(dt, p, v), ride);
        v.shown = p;
        ROAD.compose(P.set(p.x, p.z, -p.y), spin.setFromEuler(tip.set(p.slope, -p.yaw, 0, "YXZ")), one);
        HANG.compose(P.set(-0.02 * kneel.x, heave.x - 0.075 * kneel.x, 0), spin.setFromEuler(tip.set(pitch.x + 0.002 * kneel.x, 0, -roll.x + 0.034 * kneel.x, "YXZ")), one).premultiply(ROAD);
        mesh.setMatrixAt(i, HANG);
        if (blind) { blind.matrix.copy(HANG); blind.geometry = blinds[v.route]; }
        lit.setXYZ(i, v.speed < 0.05 || v.pull < -0.35 ? 1 : 0, v.signal < 0 ? flash : 0, v.signal > 0 ? flash : 0);
        for (let w = 0; w < 4; w++) {
          const front = w < 2, side = w % 2 ? 1 : -1;
          wheels.setMatrixAt(i * 4 + w, M.compose(P.set(side * size.track, size.wheel, size.axles[front ? 0 : 1]), spin.setFromEuler(tip.set(-(p.s / size.wheel) % TAU, front ? -steer.x : 0, 0, "YXZ")), one).premultiply(ROAD));
        }
        // Each leaf swings out on its arm and back along the side.
        if (v.bus) DOORS.forEach((z, d) => [-1, 1].forEach((s, k) => {
          const open = clamp(doors.x, 0, 1.02), out = Math.sin(Math.min(1, open) * Math.PI * 0.5), along = smooth(open, 0.1, 1);
          leaves.setMatrixAt(i * 4 + d * 2 + k, M.compose(P.set(-1.303 - 0.1 * out, 1.4, z + s * (0.6 + 0.52 * along)), spin.setFromEuler(tip.set(0, (s > 0 ? Math.PI : 0) + s * 0.16 * Math.sin(Math.PI * open), 0)), one).premultiply(HANG));
        }));
      });
      if (list === buses) { mesh.count = n; wheels.count = leaves.count = n * 4; }
      mesh.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = lit.needsUpdate = true;
    }
    leaves.instanceMatrix.needsUpdate = true;
  }
  drive(0);
  return { drive, buses, material };
}
