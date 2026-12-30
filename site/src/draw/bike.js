import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";
import { parkBike, LOCK } from "../sim/bike.js";
import { paintBike, STICKERS, GUARD, SHEET } from "./bikeart.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p);
const FRAME = c("#262d33"), WRAP = c("#1c2226"), RUBBER = c("#22282c"), RIM = c("#30383d"), BARE = c("#c9cdc6"), SILVER = c("#b9c0bd"), STEEL = c("#7f8a8d"), SPOKE = c("#3b444a"), PLASTIC = c("#191e22"), FROST = c("#dfe6e4"), WATER = c("#c3d2d3"), LINK = c("#5e686b"), LINKED = c("#8a9496");
const NEAR = 4.5; // metres from a seat for the sharp shadow

// Metres, in the bicycle's own frame: it points along -z with its chain on the right, and stands on the ground at 0.
const R = 0.3375, REAR = [0, R, 0.4925], FRONT = [0, R, -0.4925], CRANK = [0, 0.282, 0.09], SEAT = [0, 0.785, 0.216], HEAD = [0, 0.822, -0.298], CROWN = [0, 0.698, -0.334];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), out = (p, x) => [p[0] + x, p[1], p[2]];
/** From the back tyre round to the front one, for the ends of things that go round a wheel. */
const about = (hub, r, a, x = 0) => [x, hub[1] + Math.sin(a) * r, hub[2] - Math.cos(a) * r];

function wheel(b, hub, { fixed = false } = {}) {
  const at = (x = 0) => new THREE.Matrix4().makeTranslation(x, hub[1], hub[2]), ring = (r, tube, colour, x = 0, sides = 8) => b.add(new THREE.TorusGeometry(r, tube, sides, 72).rotateY(Math.PI / 2), colour, at(x));
  ring(R - 0.0125, 0.0125, RUBBER, 0, 10);
  // The rim is a deep black hoop, worn bright where the brake has been at it.
  const hoop = (r0, r1, x, colour) => { const N = 72; for (let i = 0; i < N; i++) { const [p, q] = [i, i + 1].map((k) => (k / N) * Math.PI * 2); b.quad(about(hub, r0, p, x), about(hub, r1, p, x), about(hub, r1, q, x), about(hub, r0, q, x), colour, 0, [Math.sign(x) || 1, 0, 0]); } };
  for (const s of [-1, 1]) { hoop(0.301, 0.3115, s * 0.0102, BARE); hoop(0.287, 0.301, s * 0.0096, RIM); }
  b.add(new THREE.CylinderGeometry(0.2865, 0.2865, 0.0192, 72, 1, true).rotateZ(Math.PI / 2), RIM, at());
  b.tube([[0, hub[1] + 0.262, hub[2] + 0.004, 0.0028], [0, hub[1] + 0.288, hub[2] + 0.004, 0.0028]], SILVER, { sides: 6 }); // the valve
  b.add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.07, 16).rotateZ(Math.PI / 2), PLASTIC, at());
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.029, 0.029, 0.0035, 24).rotateZ(Math.PI / 2), PLASTIC, at(s * 0.031));
    b.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.014, 6).rotateZ(Math.PI / 2), SILVER, at(s * (fixed ? 0.066 : 0.056)));
    b.add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 8).rotateZ(Math.PI / 2), STEEL, at(s * (fixed ? 0.07 : 0.06)));
    // Fourteen a side, each leaving its flange at a slant and crossing the ones that lean the other way.
    for (let i = 0; i < 14; i++) { const a = ((i + (s > 0 ? 0.25 : 0.75)) / 14) * Math.PI * 2, slant = i % 2 ? 0.95 : -0.95; b.tube([[...about(hub, 0.026, a + slant, s * 0.031), 0.0012], [...about(hub, 0.288, a, s * 0.002), 0.0012]], SPOKE, { sides: 4 }); }
  }
}

/** The chainset, the chain, and the pedals with the straps that keep feet on them. */
function drive(b) {
  const x = 0.044, at = (dx, y, z) => new THREE.Matrix4().makeTranslation(dx, y, z), [, cy, cz] = CRANK, teeth = 46, ringR = 0.0925, cogR = 0.031;
  const flat = (r0, r1, hub, colour, sides, dx = x) => { for (let i = 0; i < sides; i++) { const [p, q] = [i, i + 1].map((k) => (k / sides) * Math.PI * 2); for (const s of [-1, 1]) b.quad(about(hub, r0, p, dx + s * 0.0016), about(hub, r1, p, dx + s * 0.0016), about(hub, r1, q, dx + s * 0.0016), about(hub, r0, q, dx + s * 0.0016), colour, 0, [s, 0, 0]); } };
  flat(0.074, 0.0895, CRANK, PLASTIC, 60);
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; b.tri(about(CRANK, 0.089, a - 0.05, x), about(CRANK, 0.0955, a, x), about(CRANK, 0.089, a + 0.05, x), PLASTIC); }
  // A star of five arms, with a bolt at the end of each.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.72, p = (r, w) => about(CRANK, r, a + w, x + 0.006);
    b.quad(p(0.016, -0.8), p(0.082, -0.13), p(0.082, 0.13), p(0.016, 0.8), SILVER, 0, [1, 0, 0]);
    b.quad(...[[0.016, -0.8], [0.082, -0.13], [0.082, 0.13], [0.016, 0.8]].map(([r, w]) => about(CRANK, r, a + w, x + 0.003)), STEEL, 0, [-1, 0, 0]);
    b.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 10).rotateZ(Math.PI / 2), STEEL, at(x + 0.007, ...about(CRANK, 0.078, a).slice(1)));
  }
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.066, 20).rotateZ(Math.PI / 2), FRAME, at(0, cy, cz));
  b.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.13, 10).rotateZ(Math.PI / 2), PLASTIC, at(0, cy, cz));
  b.add(new THREE.CylinderGeometry(0.0155, 0.0155, 0.009, 20).rotateZ(Math.PI / 2), PLASTIC, at(x + 0.02, cy, cz));
  // The right pedal is behind and low, as it is left by somebody getting off, and the other opposite.
  const low = -2.55, ends = [[1, low], [-1, low + Math.PI]].map(([s, a]) => [s, about(CRANK, 0.165, a, s * 0.066)]);
  for (const [s, end] of ends) {
    const from = [s * 0.057, cy, cz];
    for (const [p, q, r0, r1] of [[from, end, 0.0135, 0.0098]]) b.tube([[...mix(p, q, -0.07), r0 * 0.6], [...p, r0], [...mix(p, q, 0.12), r0 * 0.92], [...mix(p, q, 0.9), r1], [...q, r1 * 1.18], [...mix(p, q, 1.06), r1 * 0.7]], SILVER, { sides: 12, squash: 0.72 });
    const px = s * 0.118, [, y, z] = end;
    b.tube([[s * 0.06, y, z, 0.0045], [s * 0.165, y, z, 0.0045]], STEEL, { sides: 8 });
    for (const dz of [-0.036, 0.036]) b.box(px, y, z + dz, 0.088, 0.02, 0.01, PLASTIC);
    for (const dx of [-0.04, 0, 0.04]) b.box(px + dx, y, z, 0.009, 0.017, 0.072, PLASTIC);
    // The strap is wide, and hangs under the pedal in a loop when there is no foot in it.
    const loop = Array.from({ length: 11 }, (_, k) => { const t = (k / 10) * Math.PI; return [y - 0.006 - Math.sin(t) ** 0.6 * 0.078, z + 0.008 - Math.cos(t) * 0.041, Math.cos(t), -Math.sin(t)]; });
    for (let k = 0; k < 10; k++) for (const [thick, side] of [[0, 1], [0.003, -1]]) { const [p, q] = [loop[k], loop[k + 1]], n = [0, side * (p[3] || -0.2), -side * p[2]], l = Math.hypot(...n), e = (o, dx) => [px + dx, o[0] + thick * Math.sign(1), o[1]]; b.quad(e(p, -0.032), e(p, 0.032), e(q, 0.032), e(q, -0.032), k % 5 === 4 ? c("#2a3136") : WRAP, 0, n.map((u) => u / l)); }
  }
  // One sprocket at the back, and a plain chain round the two of them, a link at a time.
  flat(0.012, cogR - 0.001, REAR, STEEL, 24);
  const dy = REAR[1] - cy, dz = REAR[2] - cz, far = Math.hypot(dy, dz), up = Math.atan2(dy, dz), tilt = Math.acos((ringR - cogR) / far), path = [], point = (hub, r, a) => [hub[1] + Math.sin(a) * r, hub[2] + Math.cos(a) * r];
  for (let k = 0; k <= 24; k++) path.push(point(CRANK, ringR, up + tilt + (k / 24) * (2 * Math.PI - 2 * tilt)));
  for (let k = 0; k <= 8; k++) path.push(point(REAR, cogR, up - tilt + (k / 8) * 2 * tilt));
  path.push(path[0]);
  const LINKS = 0.0127;
  let spare = 0, n = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), turn = Math.atan2(q[0] - p[0], q[1] - p[1]);
    for (let s = spare; s < l; s += LINKS, n++) { const k = s / l, m = new THREE.Matrix4().makeRotationX(-turn).setPosition(x, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); b.add(new THREE.BoxGeometry(n % 2 ? 0.0062 : 0.0042, n % 2 ? 0.0088 : 0.0075, 0.0136), n % 2 ? LINKED : LINK, m); }
    spare = (Math.ceil((l - spare) / LINKS) * LINKS + spare) - l;
  }
}

function frame(b) {
  const tube = (p, q, r, r1 = r, sides = 12) => b.tube([[...p, r], [...q, r1]], FRAME, { sides });
  const down = [0, 0.734, -0.323];
  tube(CRANK, SEAT, 0.0145); tube(SEAT, [0, SEAT[1] + 0.018, SEAT[2] + 0.0045], 0.0158); tube(down, CRANK, 0.0158); tube(HEAD, CROWN, 0.0175);
  b.tube([[0, SEAT[1] - 0.008, SEAT[2], 0.0128], [0, HEAD[1] - 0.026, HEAD[2] + 0.006, 0.0128]], FRAME);
  // Padding is wound round the top tube from end to end, each turn half over the last.
  const from = [0, SEAT[1] - 0.0065, SEAT[2] - 0.026], to = [0, HEAD[1] - 0.0255, HEAD[2] + 0.034], turns = 24;
  b.tube(Array.from({ length: turns * 2 + 1 }, (_, i) => [...mix(from, to, i / (turns * 2)), i === 0 || i === turns * 2 ? 0.0145 : i % 2 ? 0.0202 : 0.0186]), WRAP, { sides: 14 });
  for (const s of [-1, 1]) {
    b.tube([[...out(CRANK, s * 0.02), 0.0095], [s * 0.034, 0.297, 0.2, 0.0092], [...out(REAR, s * 0.057), 0.007]], FRAME);
    b.tube([[s * 0.0125, SEAT[1] - 0.012, SEAT[2] + 0.008, 0.0072], [s * 0.034, 0.6, 0.334, 0.007], [...out(REAR, s * 0.057), 0.0062]], FRAME);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 16).rotateZ(Math.PI / 2), FRAME, new THREE.Matrix4().makeTranslation(s * 0.057, R, REAR[2] + 0.004));
    // The fork is straight to begin with and sweeps forward at the end.
    b.tube([[s * 0.03, CROWN[1] + 0.002, CROWN[2] - 0.004, 0.0118], [s * 0.037, 0.6, -0.368, 0.0116], [s * 0.043, 0.48, -0.411, 0.0098], [s * 0.047, 0.395, -0.45, 0.0078], [...out(FRONT, s * 0.0495), 0.0068]], FRAME);
  }
  b.tube([[0.004, 0.5, 0.366, 0.0055], [-0.004, 0.5, 0.366, 0.0055]], FRAME, { sides: 8 });
  b.tube([[-0.037, 0.69, -0.337, 0.012], [0, 0.703, -0.336, 0.0165], [0.037, 0.69, -0.337, 0.012]], FRAME);
  for (const [y, z, r] of [[HEAD[1] + 0.005, HEAD[2] - 0.0015, 0.0205], [CROWN[1] + 0.017, CROWN[2] + 0.005, 0.0205]]) b.tube([[0, y - 0.006, z + 0.002, r], [0, y + 0.006, z - 0.002, r]], SILVER, { sides: 16 });
  b.tube([[-0.017, SEAT[1] + 0.006, SEAT[2] + 0.02, 0.0045], [0.017, SEAT[1] + 0.006, SEAT[2] + 0.02, 0.0045]], SILVER, { sides: 8 });
}

/** Everything a rider touches, and what is clipped on. */
function fittings(b) {
  const post = (y) => [0, y, SEAT[2] + (y - SEAT[1]) * 0.254], T = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(1, 1, 1));
  b.tube([[...post(0.79), 0.0126], [...post(0.93), 0.0126], [...post(0.944), 0.017]], PLASTIC, { sides: 14 });
  // The saddle: long, narrow and dished, on two rails.
  const rows = [[-0.142, 0.0125, -0.004, 0.018], [-0.12, 0.018, 0, 0.026], [-0.06, 0.023, 0, 0.03], [0, 0.034, -0.002, 0.034], [0.05, 0.056, 0.001, 0.036], [0.094, 0.069, 0.006, 0.034], [0.122, 0.062, 0.008, 0.026], [0.134, 0.04, 0.004, 0.012]], K = 12, mid = [0.972, 0.262];
  const across = ([z, w, y, deep]) => Array.from({ length: K + 1 }, (_, k) => { const t = (k / K) * 2 - 1; return [t * w, mid[0] + y - deep * Math.abs(t) ** 3.2 - (z > 0.02 && Math.abs(t) < 0.24 ? 0.004 : 0), mid[1] + z]; });
  const skin = rows.map(across), lift = (p) => { const n = v3(p[0] * 9, 1, 0).normalize(); return n.toArray(); };
  for (let i = 0; i + 1 < skin.length; i++) for (let k = 0; k < K; k++) { const q = [skin[i][k], skin[i + 1][k], skin[i + 1][k + 1], skin[i][k + 1]]; b.tri(q[0], q[1], q[2], PLASTIC, 0, lift(q[0]), lift(q[1]), lift(q[2])); b.tri(q[0], q[2], q[3], PLASTIC, 0, lift(q[0]), lift(q[2]), lift(q[3])); }
  for (const s of [-1, 1]) b.tube([[s * 0.008, 0.952, 0.142, 0.0034], [s * 0.021, 0.94, 0.22, 0.0034], [s * 0.021, 0.94, 0.3, 0.0034], [s * 0.026, 0.956, 0.372, 0.0034]], STEEL, { sides: 6 });
  b.tube([[-0.027, 0.94, 0.26, 0.0085], [0.027, 0.94, 0.26, 0.0085]], PLASTIC, { sides: 10 });
  // The stem, and straight bars with a grip at either end.
  const bar = [0.926, -0.398], bars = (x) => [x, bar[0] + Math.abs(x) * 0.02, bar[1] + Math.abs(x) ** 2 * 0.32];
  b.tube([[0, HEAD[1], HEAD[2], 0.0125], [0, 0.884, -0.316, 0.0125], [0, 0.892, -0.3185, 0.011]], PLASTIC, { sides: 14 });
  b.tube([[0, 0.868, -0.311, 0.0135], [0, 0.898, -0.348, 0.0132], [0, bar[0], bar[1], 0.0145]], PLASTIC, { sides: 12 });
  b.tube([-0.255, -0.12, -0.03, 0.03, 0.12, 0.255].map((x) => [...bars(x), Math.abs(x) < 0.05 ? 0.0145 : 0.0112]), PLASTIC, { sides: 12 });
  b.tube([[-0.021, bar[0], bar[1], 0.0195], [0.021, bar[0], bar[1], 0.0195]], PLASTIC, { sides: 14 });
  for (const s of [-1, 1]) {
    b.tube(Array.from({ length: 23 }, (_, i) => [...bars(s * (0.142 + (i / 22) * 0.117)), i === 0 || i === 22 ? 0.0185 : i % 2 ? 0.0162 : 0.0172]), WRAP, { sides: 12 });
    b.tube([[...bars(s * 0.2585), 0.0165], [...bars(s * 0.264), 0.012]], c("#2f373c"), { sides: 12 });
  }
  // One lever for the right hand, and one cable from it down to the silver brake.
  const lever = bars(0.122);
  b.tube([[...bars(0.108), 0.0175], [...bars(0.132), 0.0175]], PLASTIC, { sides: 12 });
  b.tube([[lever[0], lever[1] - 0.008, lever[2] - 0.012, 0.0085], [lever[0] + 0.012, lever[1] - 0.016, lever[2] - 0.04, 0.0075], [lever[0] + 0.045, lever[1] - 0.022, lever[2] - 0.052, 0.006], [lever[0] + 0.108, lever[1] - 0.026, lever[2] - 0.044, 0.0056], [lever[0] + 0.126, lever[1] - 0.025, lever[2] - 0.052, 0.0062]], PLASTIC, { sides: 8 });
  const brake = [0, 0.708, -0.374], cable = new THREE.CatmullRomCurve3([v3(lever[0] - 0.004, lever[1] - 0.012, lever[2] - 0.03), v3(0.082, 0.89, -0.468), v3(0.046, 0.82, -0.474), v3(0.028, 0.752, -0.412), v3(0.026, 0.725, -0.385)]);
  b.tube(cable.getPoints(22).map((p) => [p.x, p.y, p.z, 0.0024]), PLASTIC, { sides: 6 });
  b.tube([[0, 0.7, -0.338, 0.005], [0, 0.7, -0.386, 0.005]], SILVER, { sides: 8 });
  for (const s of [-1, 1]) b.tube([[s * -0.022, brake[1] + 0.02, brake[2] - 0.004, 0.0048], [s * 0.008, brake[1] + 0.013, brake[2] - 0.004, 0.0068], [s * 0.031, brake[1] - 0.012, brake[2] - 0.003, 0.0066], [s * 0.031, brake[1] - 0.046, brake[2] - 0.003, 0.0056], [s * 0.02, brake[1] - 0.062, brake[2] - 0.002, 0.005]], SILVER, { sides: 8 });
  for (const s of [-1, 1]) b.box(s * 0.0165, 0.646, -0.386, 0.009, 0.011, 0.044, PLASTIC);
  b.add(new THREE.SphereGeometry(0.0235, 20, 14).scale(1, 0.94, 1), PLASTIC, T(0, 0.842, -0.232)); // the bell
  b.tube([[0, 0.812, -0.232, 0.021], [0, 0.822, -0.232, 0.021]], PLASTIC, { sides: 16 });
  b.tube([[0.018, 0.832, -0.25, 0.003], [0.031, 0.829, -0.266, 0.0042]], STEEL, { sides: 6 });
  // A bottle, half full, in a cage on the down tube.
  const axis = v3(...CRANK).sub(v3(0, 0.734, -0.323)).normalize(), off = v3(0, -axis.z, axis.y).multiplyScalar(axis.z > 0 ? -1 : 1), foot = v3(0, 0.734, -0.323).addScaledVector(axis, 0.36).addScaledVector(off.y > 0 ? off : off.negate(), 0.058), up = axis.clone().negate(), along = (d, r) => [...foot.clone().addScaledVector(up, d).toArray(), r];
  b.tube([along(0, 0.03), along(0.004, 0.0345), along(0.085, 0.0355)], WATER, { sides: 24 });
  b.tube([along(0.085, 0.0355), along(0.104, 0.0355), along(0.11, 0.0315), along(0.122, 0.0315), along(0.128, 0.0355), along(0.152, 0.0345), along(0.168, 0.026)], FROST, { sides: 24 });
  b.tube([along(0.164, 0.0275), along(0.186, 0.0275), along(0.19, 0.022), along(0.192, 0.011), along(0.208, 0.0105), along(0.212, 0.0125), along(0.22, 0.0115), along(0.222, 0.001)], PLASTIC, { sides: 20 });
  b.add(new THREE.CircleGeometry(0.03, 20), WATER, new THREE.Matrix4().compose(foot, new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), axis), v3(1, 1, 1)));
  const under = off.clone().negate(), cage = (d, turn, r = 0.0385) => { const p = foot.clone().addScaledVector(up, d), side = v3(1, 0, 0); return [...p.addScaledVector(under, Math.cos(turn) * r).addScaledVector(side, Math.sin(turn) * r).toArray(), 0.0032]; };
  for (const s of [-1, 1]) b.tube([cage(0.118, s * 0.25), cage(0.112, s * 1.1), cage(0.104, s * 1.9), cage(0.07, s * 2.05), cage(0.03, s * 1.5), cage(-0.004, s * 0.7), cage(-0.006, 0)], PLASTIC, { sides: 6 });
  b.tube([cage(0.13, 0, 0.041), cage(-0.004, 0, 0.041)].map((p) => [...p.slice(0, 3), 0.005]), PLASTIC, { sides: 8 });
  // The bracket behind the seatpost, where the lock goes when it is on nothing.
  b.box(0, 0.866, 0.258, 0.03, 0.04, 0.028, PLASTIC);
  b.box(0, 0.866, 0.281, 0.02, 0.03, 0.026, PLASTIC);
}

/** The U-lock, lying along z with its bar at the origin and its bow at +y. */
export function lock(b) {
  b.tube([[0, 0, -0.088, 0.012], [0, 0, -0.084, 0.0165], [0, 0, 0.084, 0.0165], [0, 0, 0.088, 0.012]], c("#20262a"), { sides: 14 });
  b.tube([[0, 0, -0.012, 0.0172], [0, 0, 0.012, 0.0172]], STEEL, { sides: 14 });
  b.tube([...[0, 0.198].map((y) => [0, y, -0.054, 0.0078]), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [0, 0.21 + Math.sin(a) * 0.054, -Math.cos(a) * 0.054, 0.0078]; }), ...[0.198, 0].map((y) => [0, y, 0.054, 0.0078])], c("#2a3136"), { sides: 10 });
}

/** All of it that could knock against something, into one builder. */
export function bikeParts(b) { wheel(b, REAR, { fixed: true }); wheel(b, FRONT); drive(b); frame(b); fittings(b); return b; }

/** The printed parts, whose tint is a place on the sheet with 2 added to it. */
function printed(b) {
  const spot = (u, v) => ({ r: 2 + u / SHEET, g: v / SHEET, b: 0 }), corners = [];
  const quad = (p, q, r, s, uv, n) => {
    // The side the light falls on is the one that is wound the same way as its normal.
    if (v3(...q).sub(v3(...p)).cross(v3(...r).sub(v3(...p))).dot(v3(...n)) < 0) { [q, s] = [s, q]; uv = [uv[0], uv[3], uv[2], uv[1]]; }
    b.quad(p, q, r, s, c("#ffffff"), 0, n); corners.push(...[0, 1, 2, 0, 2, 3].map((i) => uv[i])); };
  /** A sticker round a tube from p to q: `k` is how far along its middle is, `long` its length, and `turn` the side of the tube it faces. */
  const stick = (name, p, q, r, k, long, turn = Math.PI / 2, round = 2.3, flip = false) => {
    const a = v3(...p), z = v3(...q), l = a.distanceTo(z), dir = z.clone().sub(a).normalize(), side = v3(1, 0, 0), front = v3().crossVectors(side, dir).normalize(), [sx, sy, sw, sh] = STICKERS[name], N = 8;
    const at = (i, e) => { const t = turn + (i / N - 0.5) * round, n = side.clone().multiplyScalar(Math.sin(t)).addScaledVector(front, Math.cos(t)); return { n, p: a.clone().addScaledVector(dir, k * l + e * long).addScaledVector(n, r + 0.0011).toArray() }; };
    for (let i = 0; i < N; i++) { const [m, n] = [at(i, -0.5), at(i + 1, -0.5)], [o, w] = [at(i + 1, 0.5), at(i, 0.5)], u = (j) => sx + sw * (flip ? 1 - j / N : j / N); quad(m.p, n.p, o.p, w.p, [spot(u(i), sy + sh), spot(u(i + 1), sy + sh), spot(u(i + 1), sy), spot(u(i), sy)], m.n.clone().add(n.n).normalize().toArray()); }
  };
  const seat = [CRANK, SEAT, 0.0145], down = [CRANK, [0, 0.734, -0.323], 0.0158], fork = (s) => [[s * 0.043, 0.48, -0.411], [s * 0.037, 0.6, -0.368], 0.0116];
  for (const [turn, names] of [[Math.PI / 2, ["words", "goblin", "waves", "moon", "crow"]], [-Math.PI / 2, ["toad", "star", "sun", "pint", "pigeon"]]]) names.forEach((name, i) => stick(name, ...seat, 0.14 + i * 0.125, 0.052 + (i % 2) * 0.006, turn + [0.2, -0.25, 0, 0.3, -0.1][i]));
  stick("star", ...down, 0.82, 0.06, Math.PI / 2); stick("waves", ...down, 0.72, 0.042, Math.PI / 2 - 0.2); stick("pigeon", ...down, 0.12, 0.034, Math.PI / 2 + 0.2);
  stick("moon", ...down, 0.8, 0.056, -Math.PI / 2); stick("goblin", ...down, 0.7, 0.048, -Math.PI / 2 + 0.2); stick("words", ...down, 0.14, 0.036, -Math.PI / 2);
  stick("toad", ...fork(1), 0.5, 0.05); stick("sun", ...fork(1), 0.98, 0.046); stick("crow", ...fork(-1), 0.5, 0.05, -Math.PI / 2); stick("pint", ...fork(-1), 0.98, 0.046, -Math.PI / 2);

  // The guard is a long leaf of plastic, folded down at both edges, widest over the tyre and thin as a feather at the tip.
  const from = v3(0, 0.494, 0.169), to = v3(0, 0.892, 0.56), N = 26, wide = (k) => (k < 0.12 ? 0.016 + k * 0.16 : 0.0352 * Math.min(1, (1 - k) * 1.75 + 0.07) ** 0.8), bow = v3(0, 0.747, -0.665);
  const row = (k) => { const m = from.clone().lerp(to, k).addScaledVector(bow, Math.sin(k * Math.PI) * 0.016 - k * k * 0.012), w = wide(k), drop = w * 0.95 * (1 - k * 0.45); return [[-w, -drop], [-w * 0.62, -drop * 0.12], [0, 0], [w * 0.62, -drop * 0.12], [w, -drop]].map(([x, d]) => m.clone().add(v3(x, 0, 0)).addScaledVector(bow, d).toArray()); };
  for (let i = 0; i < N; i++) { const [p, q] = [row(i / N), row((i + 1) / N)]; for (let j = 0; j < 4; j++) { const n = v3([-1, -0.25, 0.25, 1][j], 0, 0).addScaledVector(bow, [0.5, 1, 1, 0.5][j]).normalize().toArray(), u = (k) => 12 + k * (GUARD[2] - 24), v = (o) => 8 + (o / 4) * (GUARD[3] - 16); quad(p[j], p[j + 1], q[j + 1], q[j], [spot(u(i / N), v(j)), spot(u(i / N), v(j + 1)), spot(u((i + 1) / N), v(j + 1)), spot(u((i + 1) / N), v(j))], n); } }
  return corners;
}

/** Tubes a little stouter than the bicycle's own, since what is thinner than a square of the shadow map has a shadow full of holes. */
function shape() {
  const b = builder(), stout = (points, r) => b.tube(points.map((p) => [...p, r]), FRAME, { sides: 6 }), hoop = (hub) => b.add(new THREE.TorusGeometry(R - 0.018, 0.02, 6, 40).rotateY(Math.PI / 2), FRAME, new THREE.Matrix4().makeTranslation(...hub));
  hoop(REAR); hoop(FRONT);
  for (const hub of [REAR, FRONT]) for (let i = 0; i < 7; i++) stout([hub, about(hub, 0.3, (i / 7) * Math.PI * 2 + 0.3)], 0.0045);
  stout([CRANK, SEAT, [0, 0.95, 0.262]], 0.02); stout([SEAT, HEAD], 0.022); stout([[0, 0.734, -0.323], CRANK], 0.02); stout([CRANK, REAR, SEAT], 0.013); stout([[0, 0.9, -0.32], CROWN, FRONT], 0.018); stout([[-0.25, 0.93, -0.385], [0, 0.926, -0.398], [0.25, 0.93, -0.385]], 0.02);
  b.box(0, 0.965, 0.26, 0.1, 0.03, 0.26, FRAME); b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 20).rotateZ(Math.PI / 2), FRAME, new THREE.Matrix4().makeTranslation(0.044, CRANK[1], CRANK[2]));
  stout([[0, 0.45, 0], [0, 0.6, -0.12]], 0.034); stout([[0, 0.54, 0.18], [0, 0.87, 0.55]], 0.03);
  return b.geometry();
}

/** Where that puts it: its place in the world and how it is turned there, on ground that may slope along it. */
export function poseOf(world, { x, y, f, lean, on }) {
  const a = (f * Math.PI) / 180, flat = on === "grass", at = (u, v) => heightAt(world, x + Math.sin(a) * u + Math.cos(a) * v, y + Math.cos(a) * u - Math.sin(a) * v), front = at(0.49, 0), back = at(-0.49, 0), roll = flat ? Math.atan2(at(0, 0.1) - at(0, -0.8), 0.9) : 0;
  return { position: v3(x, (front + back) / 2 - (flat ? 0.012 : 0.002), -y), rotation: new THREE.Euler(Math.atan2(front - back, 0.985), -a, -lean + roll, "YXZ") };
}

/** The player's own bicycle, left somewhere sensible near whichever bench they are on. */
export function createBike(world, plate, casts, ground, near) {
  const b = builder(), art = builder(), parts = builder(), hung = builder();
  bikeParts(b);
  const spots = printed(art), solid = b.geometry(), prints = art.geometry(), joined = new THREE.BufferGeometry();
  spots.forEach(({ r, g, b: blue }, i) => prints.attributes.tint.setXYZ(i, r, g, blue));
  for (const name of ["position", "normal", "tint", "base"]) { const [p, q] = [solid, prints].map((g) => g.attributes[name]), all = new Float32Array(p.array.length + q.array.length); all.set(p.array); all.set(q.array, p.array.length); joined.setAttribute(name, new THREE.BufferAttribute(all, p.itemSize)); }
  const sheet = new THREE.CanvasTexture(paintBike());
  sheet.anisotropy = 8;
  const material = solidMaterial({ ...plate, uArt: { value: sheet } }, {
    near: true, settles: true, head: "uniform sampler2D uArt;",
    marks: /* glsl */ `
      if (vTint.r > 1.5) { vec4 art = texture(uArt, vec2(vTint.r - 2.0, 1.0 - vTint.g)); if (art.a < 0.5) discard; paper = art.rgb / art.a; }
      // Paint and metal catch the light along one edge, as a print would give it.
      else { float shine = dot(n, normalize(vec3(uSunDir.x, 0.9, uSunDir.z))); paper = mix(paper, paper * 1.5 + 0.1, step(0.93, shine) * 0.8 * (1.0 - ink) * step(vTint.g, 0.9)); }`,
  });
  lock(parts);
  const group = new THREE.Group(), body = new THREE.Group(), mesh = new THREE.Mesh(joined, material), shackle = new THREE.Mesh(parts.geometry(), material), unseen = new THREE.MeshBasicMaterial({ visible: false }), stout = new THREE.Mesh(shape(), unseen);
  body.add(mesh, shackle, stout);
  body.rotation.order = "YXZ";
  group.add(body);
  casts.add(stout);
  const PLACES = [[0, 0.95, 0.27], [0, 0.6, -0.05], [0, 0.93, -0.38], [0, 0.34, 0.45], [0, 0.34, -0.45]];
  let parked = null;
  return {
    group, body,
    /** Where it is, as sim/bike.js has it, or null before there is a seat to be near. */
    get parked() { return parked; },
    /** The places on it, in the world, that a pointer might be over. */
    places: () => (parked ? PLACES.map((p) => body.localToWorld(new THREE.Vector3(...p))) : []),
    /** Where a bird could stand on it: the saddle, or whatever is uppermost once it is lying down. */
    get perch() {
      if (!parked) return null;
      body.updateWorldMatrix(true, false);
      const p = body.localToWorld(new THREE.Vector3(...(parked.on === "grass" ? [0.262, 0.93, -0.38] : [0, 0.974, 0.2])));
      return { x: p.x, y: -p.z, z: p.y, yaw: (parked.f * Math.PI) / 180 + 1.2 };
    },
    settle(seat, trunks) {
      if (seat.kind === "foot") return; // it stays where it was left by somebody who is only walking about
      parked = parkBike(world, seat, { kind: ground.kind, trunks });
      const { x, y, lean, on } = parked, { position, rotation } = poseOf(world, parked);
      body.position.copy(position);
      body.rotation.copy(rotation);
      const s = Math.sign(lean);
      // Round the seat tube and whatever is beyond it, with the bar on the far side; or hung in its bracket.
      if (on === "rail") { const a = (parked.turn * Math.PI) / 180; shackle.position.set(s * 0.238 * Math.cos(a), LOCK.up, -LOCK.along - s * 0.238 * Math.sin(a)); shackle.rotation.set(0, a, s * (Math.PI / 2), "YXZ"); }
      // Over and under the top tube and the bar of the hoop.
      else if (on === "stand") { shackle.position.set(s * 0.233, 0.788, 0); shackle.rotation.set(0, Math.PI / 2, s * (Math.PI / 2), "ZYX"); } else { shackle.position.set(0, 0.868, 0.386); shackle.rotation.set(Math.PI + 0.5, 0, 0); }
      this.by(seat);
    },
    /** Has it in the sharp shadow map if that is drawn round a bench beside it. */
    by(seat) {
      if (!parked) return;
      const close = Math.hypot(parked.x - seat.x, parked.y - seat.y) < NEAR;
      (close ? near : group).add(body);
      stout.visible = !close;
      body.updateWorldMatrix(true, true);
    },
    /** What there is of it to walk into, as a shape for sim/walk.js. */
    get shape() { if (!parked) return null; const { x, y, f, on } = parked, a = (f * Math.PI) / 180, over = on === "grass" ? 0.42 : 0; return { x: x - Math.cos(a) * over, y: y + Math.sin(a) * over, f, w: over ? 0.95 : 0.4, d: 1.7 }; },
    dispose() { unseen.dispose(); },
  };
}
