// What stands by the road south of y 825 that is neither a building nor a shop, from pipeline/south.mjs: telephone boxes,
// two sculptures, an old pump on the grass, and what has been put up on the roof of the flats.
import * as THREE from "three";
import { builder } from "./solids.js";

const c = (hex) => new THREE.Color(hex), BLACK = c("#2b3238"), STEEL = c("#a3abae"), GLASS = c("#8fa3ad"), PALE = c("#c3d0d4"), STONE = c("#a59c8b"), BRONZE = c("#5d6f69"), SKY = c("#9cc7d3");

/** Things put together round a point: `x` to the right, `y` up and `z` to the back of something that looks `f`, clockwise from north. */
function kit(b, x, y, z, f = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, z, -y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-f * Math.PI) / 180), new THREE.Vector3(1, 1, 1)), p = new THREE.Vector3();
  const put = (g, colour, u, v, w) => b.add(g, colour, m.clone().multiply(new THREE.Matrix4().makeTranslation(u, v, w)));
  return {
    put, box: (u, v, w, su, sv, sw, colour) => put(new THREE.BoxGeometry(su, sv, sw), colour, u, v, w),
    pipe(points, r, colour, sides = 9, steps = 1) {
      const line = steps > 1 ? new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))).getPoints(points.length * steps).map((q) => q.toArray()) : points;
      b.tube(line.map((q) => [...p.set(...q).applyMatrix4(m).toArray(), r]), colour, { sides });
    },
  };
}

/** A telephone box of the nineties: a steel frame, glass to the knee and a lid with round corners. */
function kiosk({ box, put }, dark) {
  const frame = dark ? BLACK : STEEL, half = 0.43;
  box(0, 0.03, 0, 0.92, 0.14, 0.92, BLACK);
  for (const u of [-half, half]) for (const w of [-half, half]) box(u, 1.12, w, 0.07, 2.1, 0.07, frame);
  for (const [u, w, su, sw] of [[-half, 0, 0.02, 0.8], [half, 0, 0.02, 0.8], [0, -half, 0.8, 0.02], [0, half, 0.8, 0.02]]) {
    box(u, 1.14, w, su, 1.5, sw, GLASS); box(u * 1.02, 1.5, w * 1.02, su || 0.02, 0.5, sw || 0.02, PALE);
    for (const v of [0.36, 1.92]) box(u, v, w, Math.max(su, 0.05), 0.06, Math.max(sw, 0.05), frame);
  }
  box(0, 2.13, 0, 0.98, 0.2, 0.98, dark ? BLACK : c("#4b5b6a"));
  put(new THREE.CylinderGeometry(0.4, 0.66, 0.14, 4, 1).rotateY(Math.PI / 4), dark ? BLACK : c("#4b5b6a"), 0, 2.3, 0);
  box(0.36, 1.06, -half - 0.03, 0.03, 0.36, 0.03, BLACK);
}

/** One pale blue pipe that ties itself in knots, and another beside it that gets up, looks round and lies down again. */
function loops({ pipe }) {
  pipe([[-1.5, -0.2, 0], [-1.55, 0.7, 0.05], [-1.2, 1.2, 0.3], [-0.5, 1.15, 0.35], [-0.35, 0.75, 0], [-0.9, 0.45, -0.35], [-1.75, 0.6, -0.3], [-1.95, 1.3, 0], [-1.6, 1.85, 0.3], [-0.8, 1.9, 0.3], [-0.45, 2.3, 0], [-0.8, 2.75, -0.3], [-1.5, 2.7, -0.3], [-1.75, 2.25, -0.1], [-1.4, 1.6, -0.35], [-0.7, 1.45, -0.4], [-0.2, 0.9, -0.2], [-0.15, -0.2, -0.1]], 0.27, SKY, 12, 7);
  pipe([[0.45, -0.2, 0.1], [0.5, 0.75, 0.1], [0.95, 1.25, 0], [1.4, 1.5, -0.25], [1.75, 1.95, -0.1], [1.5, 2.25, 0.2], [1.2, 1.9, 0.25], [1.55, 1.3, 0.1], [2.1, 1.05, 0], [2.3, 0.5, 0], [2.3, -0.2, 0]], 0.25, SKY, 12, 7);
}

/** Iron, from when the green was common land, on a stone with sloping shoulders. */
function pump({ put, box, pipe }) {
  box(0, 0.06, 0, 0.95, 0.3, 0.95, STONE); put(new THREE.CylinderGeometry(0.4, 0.66, 0.16, 4, 1).rotateY(Math.PI / 4), STONE, 0, 0.29, 0);
  const ring = (r0, r1, h, v, sides = 8) => put(new THREE.CylinderGeometry(r0, r1, h, sides), BLACK, 0, v + h / 2, 0);
  ring(0.2, 0.22, 0.12, 0.36); ring(0.165, 0.18, 0.36, 0.48); ring(0.2, 0.2, 0.05, 0.84); ring(0.12, 0.17, 0.12, 0.89, 14); ring(0.17, 0.13, 0.12, 1.01, 14); ring(0.125, 0.17, 0.78, 1.13, 14); ring(0.145, 0.145, 0.04, 1.35, 14); ring(0.15, 0.15, 0.05, 1.89, 14); ring(0.05, 0.14, 0.07, 1.94, 14);
  pipe([[0, 1.44, -0.12], [0, 1.45, -0.32], [0, 1.4, -0.4]], 0.05, BLACK);
}

/** Nobody has said what this one looks like, so it is a shape in bronze on a plain block. */
function shape({ box, pipe }) {
  box(0, 0.35, 0, 1.1, 0.9, 1.1, STONE);
  pipe([[-0.3, 0.75, 0.05], [-0.24, 1.15, 0.08], [0.05, 1.5, 0], [0.24, 1.85, -0.05], [0.1, 2.15, -0.02]], 0.16, BRONZE, 10, 5);
  pipe([[0.32, 0.75, -0.05], [0.26, 1.1, -0.08], [0.02, 1.42, 0], [-0.2, 1.7, 0.06]], 0.13, BRONZE, 10, 5);
}

/** A railing round the edge of a roof, and the aerials that pay for its upkeep. */
function roof({ rail, masts }, low, b) {
  const line = (p, q, r = 0.03) => b.tube([[p[0], p[2], -p[1], r], [q[0], q[2], -q[1], r]], STEEL, { sides: 4 });
  const { p, z } = rail;
  p.forEach((from, i) => {
    const to = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2.4)), at = (t, h) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, z - low + h];
    for (const h of [0.55, 1.05]) line(at(0, h), at(1, h));
    for (let k = 0; k < n; k++) line(at(k / n, 0), at(k / n, 1.05));
  });
  for (const [x, y, stands, tall] of masts) {
    const foot = stands - low;
    line([x, y, foot], [x, y, foot + tall], 0.05);
    for (const a of [0, 2.1, 4.2]) { const u = x + Math.cos(a) * 0.5, v = y + Math.sin(a) * 0.5; line([x, y, foot + tall - 0.9], [u, v, foot + tall - 0.9]); b.box(u, foot + tall - 0.9, -v, 0.2, 1.5, 0.2, PALE); }
  }
}

/** The spire of the inn: slates on a cream drum, a lantern over them and a pole that has lost its flag. */
function spire(b, [x, y], foot) {
  const CREAM = c("#efe3bd"), SLATE = c("#4a4d57"), put = (r0, r1, h, up, colour, sides = 8) => b.add(new THREE.CylinderGeometry(r0, r1, h, sides), colour, new THREE.Matrix4().makeTranslation(x, foot + up + h / 2, -y));
  put(1.35, 1.35, 1.6, -0.2, CREAM); put(1.5, 1.5, 0.16, 1.4, CREAM); put(0.62, 1.45, 3.1, 1.56, SLATE); put(0.8, 0.8, 0.14, 4.66, CREAM); put(0.5, 0.5, 0.85, 4.8, CREAM); put(0.78, 0.78, 0.1, 5.65, CREAM); put(0.06, 0.72, 0.95, 5.75, SLATE); put(0.035, 0.05, 1.5, 6.7, BLACK, 5);
}

export function createSouth({ south, minH }, material, casts, ground) {
  const b = builder(), at = ([x, y, f]) => kit(b, x, y, ground(x, y), f);
  for (const { dark, ...box } of south.kiosks) kiosk(at(box.at), dark);
  loops(at(south.loops)); pump(at(south.pump)); shape(at(south.shape));
  for (const top of south.roofs) roof(top, minH, b);
  spire(b, south.spire.at, south.spire.foot - minH);
  return casts.add(new THREE.Mesh(b.geometry(), material));
}
