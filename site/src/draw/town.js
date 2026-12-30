import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { boards } from "./letters.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex);
const GLASS = c("#56697a"), RED = c("#d2402f"), DARK = c("#33424e"), CREAM = c("#f3e7cb"), WHITE = c("#ffffff"), TYRE = c("#3b434a"), POST = c("#5d6b6c"), AMBER = c("#ffc65a");
const LIT = -1; // in place of the ground's height: a pane that glows as the light goes

export const LAMPS = /* glsl */ `
  if (vBase < -0.5) lamp = vec4(vBase < -1.5 ? vec3(1.0, 0.86, 0.5) : vec3(1.0, 0.9, 0.62), vBase < -1.5 ? 1.0 : smoothstep(0.1, 0.4, uDusk) * mix(0.1, 0.9, ink));`;

// The buses that run the whole of the drawn road by day, with where each goes northbound and southbound, from TfL in
// December 2026. The 75 and the 185 also stop here, but turn off along Catford Road, which carries no buses in the game.
export const ROUTES = [
  { number: "54", ends: ["WOOLWICH", "ELMERS END"] },
  { number: "136", ends: ["ELEPHANT|& CASTLE", "GROVE PARK"] },
  { number: "199", ends: ["CANADA|WATER", "CATFORD|GARAGE"] },
  { number: "208", ends: ["LEWISHAM", "ORPINGTON"] },
  { number: "47", ends: ["SHOREDITCH", "CATFORD|GARAGE"] },
];

/** Letters standing just off a flat face: `at(u, v)` places a point `u` along and `v` up. */
function letter(b, text, size, at, colour, base = 0) {
  const { boards: list, width } = boards(text, size);
  for (const four of list) b.quad(...four.map(([u, v]) => at(u - width / 2, v)), colour, base);
}
const pane = (b, x, y, z, sx, sy, sz, colour = GLASS, base = LIT) => b.box(x, y, z, sx, sy, sz, colour, base);

// Vehicles are built driving towards -z with their middles over the origin.
export function busParts(b) {
  const L = 10.4, W = 2.5;
  b.box(0, 1.32, 0, W, 1.96, L, RED);
  b.box(0, 3.27, 0.04, W, 1.94, L - 0.08, RED);
  b.box(0, 4.26, 0.1, W - 0.3, 0.1, L - 0.6, CREAM);
  b.box(0, 2.32, 0, W + 0.03, 0.09, L + 0.03, CREAM);
  b.box(0, 0.36, 0, W + 0.02, 0.12, L - 0.4, DARK);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -3.85 + i * 1.52;
      pane(b, s * W / 2, 3.38, z, 0.03, 0.88, 1.36);
      if (!(s < 0 && (i === 0 || i === 3))) pane(b, s * W / 2, 1.72, z, 0.03, 0.9, 1.36);
      // Somebody at every other window, looking at their phone.
      if ((i * 7 + (s > 0 ? 1 : 0)) % 3 !== 1) for (const [y, r] of [[3.22, 0.13], [3.0, 0.2]]) b.add(new THREE.CylinderGeometry(r, r, 0.02, 12).rotateZ(Math.PI / 2), DARK, new THREE.Matrix4().makeTranslation(s * (W / 2 + 0.018), y, z + 0.25));
    }
    if (s < 0) for (const z of [-3.95, 0.72]) { pane(b, -W / 2, 1.42, z - 0.32, 0.035, 1.85, 0.56); pane(b, -W / 2, 1.42, z + 0.32, 0.035, 1.85, 0.56); }
    for (const z of [-2.75, 2.9]) { b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20).rotateZ(Math.PI / 2), TYRE, new THREE.Matrix4().makeTranslation(s * (W / 2 + 0.005), 0.5, z)); b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 14).rotateZ(Math.PI / 2), CREAM, new THREE.Matrix4().makeTranslation(s * (W / 2 + 0.01), 0.5, z)); }
  }
  for (const s of [-1, 1]) {
    pane(b, 0, 3.42, s * L / 2, 2.2, 0.95, 0.03);
    if (s < 0) pane(b, 0, 1.6, s * L / 2, 2.25, 1.15, 0.03);
    for (const x of [-0.95, 0.95]) b.box(x, 0.78, s * (L / 2 + 0.03), 0.3, 0.2, 0.05, s < 0 ? CREAM : c("#8a2f2f"), s < 0 ? -2 : 0);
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
function carParts(b) {
  const side = [[-2.05, 0.35], [-2.08, 0.72], [-1.2, 0.86], [-0.62, 1.38], [0.85, 1.42], [1.62, 0.95], [2.05, 0.88], [2.08, 0.35]], W = 0.86;
  const at = (x, [z, y]) => [x * (y > 1 ? 0.84 : 1), y, z];
  for (let i = 0; i < side.length; i++) { const p = side[i], q = side[(i + 1) % side.length]; b.quad(at(-W, p), at(W, p), at(W, q), at(-W, q), i === 2 || i === 4 ? GLASS : WHITE); }
  for (const s of [-1, 1]) {
    for (const [i, j, k] of [[0, 1, 7], [1, 6, 7], [1, 2, 6], [2, 5, 6], [2, 3, 5], [3, 4, 5]]) b.tri(at(s * W, side[i]), at(s * W, side[j]), at(s * W, side[k]), WHITE);
    const o = 1.012;
    for (const [z0, z1] of [[-0.98, 0.14], [0.2, 1.42]]) { const slope = (z) => Math.min(1.31, z < -0.6 ? 0.92 + (z + 1.15) * 0.75 : z > 0.85 ? 1.33 - (z - 0.85) * 0.55 : 1.31); const w = (y) => W * o * (y > 1 ? 1 - 0.16 * Math.min(1, (y - 0.9) / 0.48) : 1); b.quad([s * w(0.92), 0.92, z0], [s * w(0.92), 0.92, z1], [s * w(slope(z1)), slope(z1), z1], [s * w(slope(z0)), slope(z0), z0], GLASS); }
    for (const z of [-1.3, 1.28]) { b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16).rotateZ(Math.PI / 2), TYRE, new THREE.Matrix4().makeTranslation(s * W, 0.32, z)); b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 10).rotateZ(Math.PI / 2), CREAM, new THREE.Matrix4().makeTranslation(s * W, 0.32, z)); }
    b.box(s * 0.62, 0.66, -2.07, 0.28, 0.12, 0.05, CREAM);
    b.box(s * 0.64, 0.74, 2.07, 0.26, 0.12, 0.05, c("#a63a34"));
  }
}

/** The big cat over the way into the shops, lying along its sign. The head is separate, because it keeps an eye out. */
function catParts(body, head) {
  const FUR = c("#39434b"), WOOL = c("#f8efdb"), PINK = c("#e09a86"), ball = (b, x, y, z, sx, sy, sz, colour, turn = 0, base = 0) => b.add(new THREE.SphereGeometry(1, 22, 14), colour, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn), new THREE.Vector3(sx, sy, sz)), base);
  const T = 5.2;
  for (const x of [-3.7, 3.7]) { body.box(x, T / 2 - 0.6, 0, 0.34, T + 1.0, 0.34, POST); body.box(x, 0.25, 0, 0.8, 0.5, 0.8, POST); }
  body.box(0, T - 0.45, 0, 8.2, 0.95, 0.42, c("#d6503a"));
  body.box(0, T + 0.06, 0, 8.4, 0.1, 0.6, WOOL);
  for (const s of [-1, 1]) letter(body, "CATFORD", 0.62, (u, v) => [-s * -u, T - 0.76 + v, s * 0.225], WOOL);
  // Lying along the beam, hips to the right.
  ball(body, 0.5, T + 0.98, 0, 2.5, 0.92, 0.95, FUR);
  ball(body, 2.1, T + 1.05, 0, 1.25, 1.05, 1.02, FUR);
  ball(body, 1.0, T + 0.72, -0.28, 1.9, 0.62, 0.78, WOOL);
  ball(body, 0.6, T + 1.52, 0.28, 0.95, 0.4, 0.62, WOOL);
  ball(body, -1.55, T + 1.05, -0.05, 0.95, 0.95, 0.88, WOOL);
  // One arm hangs over the sign, and one is tucked.
  body.tube([[-1.5, T + 0.9, -0.55, 0.36], [-1.62, T + 0.55, -0.82, 0.32], [-1.7, T - 0.35, -0.8, 0.27], [-1.72, T - 1.05, -0.74, 0.25]], WOOL, { sides: 14 });
  ball(body, -1.74, T - 1.22, -0.8, 0.34, 0.27, 0.36, WOOL);
  for (const x of [-0.13, 0, 0.13]) body.box(-1.74 + x, T - 1.33, -1.14, 0.02, 0.14, 0.05, FUR);
  body.tube([[-2.1, T + 0.6, -0.5, 0.33], [-2.75, T + 0.35, -0.5, 0.29]], WOOL, { sides: 14 });
  ball(body, -2.95, T + 0.33, -0.5, 0.36, 0.25, 0.32, WOOL);
  body.tube([[2.4, T + 0.5, -0.4, 0.42], [1.7, T + 0.3, -0.6, 0.3]], WOOL, { sides: 12 });
  body.tube([[3.15, T + 0.8, 0.1, 0.28], [3.75, T + 0.6, 0.3, 0.25], [4.0, T - 0.2, 0.42, 0.23], [3.85, T - 1.2, 0.45, 0.21], [4.15, T - 1.9, 0.42, 0.19], [4.55, T - 2.1, 0.4, 0.13]], FUR, { sides: 12 });
  // The head, facing -z, turned about its own neck.
  ball(head, 0, 0.12, 0, 0.95, 0.84, 0.82, FUR);
  ball(head, 0, -0.18, -0.42, 0.6, 0.46, 0.52, WOOL);
  ball(head, 0, 0.32, -0.52, 0.17, 0.42, 0.32, WOOL);
  for (const s of [-1, 1]) {
    ball(head, s * 0.23, -0.2, -0.82, 0.27, 0.2, 0.18, WOOL);
    const tip = [s * 0.74, 1.26, -0.02], root = [[s * 0.24, 0.78, 0.0], [s * 0.88, 0.42, 0.02], [s * 0.56, 0.62, 0.34]];
    head.tri(root[0], root[1], tip, FUR); head.tri(root[1], root[2], tip, FUR); head.tri(root[2], root[0], tip, FUR);
    head.tri([s * 0.36, 0.76, -0.025], [s * 0.78, 0.52, -0.02], [s * 0.7, 1.08, -0.035], PINK);
    ball(head, s * 0.37, 0.24, -0.66, 0.205, 0.18, 0.1, c("#f2b233"), 0, -2);
    ball(head, s * 0.37, 0.24, -0.735, 0.06, 0.155, 0.045, c("#232b31"));
    for (const k of [-1, 0, 1]) head.tube([[s * 0.35, -0.2 + k * 0.05, -0.92, 0.014], [s * 1.25, -0.16 + k * 0.17, -0.8, 0.007]], WOOL, { sides: 4 });
  }
  ball(head, 0, -0.03, -0.96, 0.11, 0.075, 0.07, PINK);
}

export function createTown(world, plate, palette, casts) {
  const group = new THREE.Group(), material = solidMaterial(plate, { marks: LAMPS }), ground = (x, y) => heightAt(world, Math.max(1, Math.min(world.w - 2, x)), Math.max(1, Math.min(world.h - 2, y)));
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const place = (x, y, yaw, slope = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, ground(x, y), -y), new THREE.Quaternion().setFromEuler(new THREE.Euler(slope, -yaw, 0, "YXZ")), new THREE.Vector3(1, 1, 1));
  const clearOfSeats = (x, y, room) => world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > room), open = (x, y) => heightAt(world, x, y, 1) - heightAt(world, x, y) < 0.5;
  const inTown = (x, y) => x > 4 && y > 4 && x < world.w - 4 && y < world.h - 4;
  const show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return casts.add(mesh); };
  const stand = (parts, spots) => {
    const mesh = new THREE.InstancedMesh(parts.geometry(), material, spots.length);
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    return show(mesh);
  };

  // Lamp posts down both sides of the main roads, and cars wherever people have found a space.
  const posts = [], parked = [];
  world.lines.forEach((line, n) => {
    if (line.k !== "road") return;
    let carry = hash(n) * 14;
    for (let i = 0; i + 1 < line.p.length; i++) {
      const [ax, ay] = line.p[i], [bx, by] = line.p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      for (; carry < l; carry += line.main ? 15 : 6.4) {
        const x = ax + dx * carry, y = ay + dy * carry, side = hash(x, y) > 0.5 ? 1 : -1, yaw = Math.atan2(dx, dy);
        if (line.main) {
          const s = posts.length % 2 ? 1 : -1, px = x - dy * s * (line.w / 2 + 0.9), py = y + dx * s * (line.w / 2 + 0.9);
          if (inTown(px, py) && open(px, py) && Math.hypot(px - world.cat[0], py - world.cat[1]) > 16 && clearOfSeats(px, py, 2.2)) posts.push(place(px, py, yaw + (s * Math.PI) / 2));
        } else if (hash(y, x) > 0.42 && carry > 7 && carry < l - 5) {
          const px = x - dy * side * (line.w / 2 - 1.05), py = y + dx * side * (line.w / 2 - 1.05);
          if (inTown(px, py) && open(px, py)) parked.push([place(px, py, yaw + (side > 0 ? 0 : Math.PI)), hash(px, 3)]);
        }
      }
      carry -= l;
    }
  });
  const post = builder();
  post.tube([[0, -0.3, 0, 0.1], [0, 1.1, 0, 0.095], [0, 1.2, 0, 0.06], [0, 6.6, 0, 0.05], [0, 7.0, -0.25, 0.045], [0, 7.12, -0.9, 0.04]], POST, { sides: 7 });
  post.box(0, 7.1, -1.2, 0.24, 0.09, 0.66, POST);
  post.box(0, 7.045, -1.2, 0.18, 0.03, 0.56, CREAM, -2);
  stand(post, posts);

  const car = builder(), PAINTS = ["#8fa7a8", "#e9e2cf", "#5f7f94", "#b8503f", "#4d5a62", "#d7b26a", "#a9b0aa", "#6f8f6a"].map(c);
  carParts(car);
  const carShape = car.geometry(), rank = new THREE.InstancedMesh(carShape, material, parked.length);
  parked.forEach(([m, r], i) => { rank.setMatrixAt(i, m); rank.setColorAt(i, PAINTS[Math.floor(r * 7.99)]); });
  show(rank);

  // Traffic: a queue of buses and cars on each side, every one watching the one in front.
  const lanes = world.routes.map((p, i) => {
    const length = (p.length - 1) * 4, traffic = [];
    for (let s = 30 + i * 37, k = 0; s < length - 20; s += 95 + hash(i, k) * 90, k++) traffic.push({ s, bus: k % 3 === 0, speed: 0, wait: 0, done: false, paint: hash(i, k + 50) });
    return { p, length, traffic, stop: null };
  });
  const bus = builder();
  busParts(bus);
  const buses = new THREE.InstancedMesh(bus.geometry(), material, Math.max(1, lanes.reduce((n, l) => n + l.traffic.filter((v) => v.bus).length, 0)));
  show(buses);
  // Each lane runs one way, so its buses go to that end of their routes.
  const blinds = ROUTES.map(({ number, ends }) => ends.map((to) => { const b = builder(); blindParts(b, { number, to }); return b.geometry(); }));
  lanes.forEach((lane, way) => lane.traffic.filter((v) => v.bus).forEach((v, k) => {
    v.blind = new THREE.Mesh(blinds[(k * 2 + way) % ROUTES.length][way], material);
    v.blind.matrixAutoUpdate = false;
    group.add(v.blind);
  }));
  const moving = new THREE.InstancedMesh(carShape, material, lanes.reduce((n, l) => n + l.traffic.filter((v) => !v.bus).length, 0) || 1);
  { let i = 0; for (const lane of lanes) for (const v of lane.traffic) if (!v.bus) moving.setColorAt(i++, PAINTS[Math.floor(v.paint * 7.99)]); }
  show(moving);
  const on = (lane, s) => { const u = Math.max(0, Math.min(lane.p.length - 1.001, s / 4)), i = Math.floor(u), f = u - i; return [lane.p[i][0] + (lane.p[i + 1][0] - lane.p[i][0]) * f, lane.p[i][1] + (lane.p[i + 1][1] - lane.p[i][1]) * f]; };
  function drive(dt) {
    let cars = 0, bus = 0;
    lanes.forEach((lane) => {
      const { traffic, length } = lane;
      traffic.forEach((v, i) => {
        const next = traffic[(i + 1) % traffic.length], gap = ((next.s - v.s + length) % length) - (next.bus ? 8.2 : 5) - (v.bus ? 6 : 3);
        let want = Math.min(8.5, Math.max(0, gap * 0.7));
        if (v.bus && lane.stop !== null && !v.done) {
          const left = lane.stop - v.s;
          if (left > 0 && left < 40) want = Math.min(want, Math.max(0.25, left * 0.5));
          if (left > 0 && left < 0.4) { want = 0; v.wait += dt; if (v.wait > 7) { v.done = true; v.wait = 0; } }
        }
        v.speed += Math.max(-9 * dt, Math.min(2.2 * dt, want - v.speed));
        v.s += Math.max(0, v.speed) * dt;
        if (v.s >= length) { v.s -= length; v.done = false; }
        const [x, y] = on(lane, v.s), [ax, ay] = on(lane, v.s - 3), [bx, by] = on(lane, v.s + 3), slope = (ground(bx, by) - ground(ax, ay)) / 6, m = place(x, y, Math.atan2(bx - ax, by - ay), Math.atan(slope));
        if (v.bus) { buses.setMatrixAt(bus++, m); v.blind.matrix.copy(m); } else moving.setMatrixAt(cars++, m);
      });
    });
    buses.instanceMatrix.needsUpdate = true;
    moving.instanceMatrix.needsUpdate = true;
  }
  drive(0);

  // The cat, and which way it is looking.
  const body = builder(), skull = builder(), statue = new THREE.Group();
  catParts(body, skull);
  const torso = new THREE.Mesh(body.geometry(), material), head = new THREE.Mesh(skull.geometry(), material), [cx, cy] = world.cat, facing = 1.95; // the way its sign faces, clockwise from north
  statue.position.set(cx, ground(cx, cy), -cy);
  statue.rotation.y = -facing;
  head.position.set(-2.25, 7.15, -0.25);
  statue.add(torso, head);
  for (const m of [torso, head]) { m.frustumCulled = false; casts.add(m); }
  group.add(statue);
  const eyeSpot = new THREE.Vector3(), frustum = new THREE.Frustum(), view = new THREE.Matrix4();
  let watched = null;

  return {
    group, lanes,
    settle(seat) {
      lanes.forEach((lane) => {
        let best = 34, at = null;
        for (let s = 40; s < lane.length - 40; s += 2) { const [x, y] = on(lane, s), d = Math.hypot(x - seat.x, y - seat.y); if (d < best) { best = d; at = s; } }
        lane.stop = at;
      });
    },
    drive,
    /** The cat turns to the bench that will have the last of the sun, though nobody ever sees it move. */
    watch(camera, seat) {
      if (watched === seat) return;
      head.getWorldPosition(eyeSpot);
      if (watched !== null && frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(new THREE.Sphere(eyeSpot, 2))) return;
      watched = seat;
      const turn = Math.atan2(seat.x - eyeSpot.x, seat.y + eyeSpot.z) - facing;
      head.rotation.set(0, -Math.max(-2.3, Math.min(2.3, Math.atan2(Math.sin(turn), Math.cos(turn)))), 0);
    },
  };
}
