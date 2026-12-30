import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial, PLATE_GLSL } from "./plate.js";
import { legs, END } from "./sitter.js";
import { heightAt, fenced, SOLID } from "../sim/world.js";
import { passing, WANTS, NEIGHBOURS as TASTES } from "../sim/taste.js";
import { FIGURES, PASSERS, CALLERS, CELL, drawStride } from "./figures.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p), rad = Math.PI / 180;
const ball = (b, x, y, z, sx, sy, sz, colour) => b.add(new THREE.SphereGeometry(1, 16, 12), colour, new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion(), v3(sx, sy, sz)));

// --- somebody sitting beside you. Built like the sitter: facing -z, the seat's height known.
const NEIGHBOURS = [
  { coat: "#b2455e", trouser: "#4d5d6c", hair: "#c27a3c", skin: "#d9a077", long: true },
  { coat: "#cf4a38", trouser: "#4a5560", hair: "#8a5a34", skin: "#d9a077", cap: "#33485c" },
  { coat: "#4f7f8a", trouser: "#6a5640", hair: "#3b322e", skin: "#d9a077", plant: true },
  { coat: "#e0863a", trouser: "#2f4b63", hair: "#2f2622", skin: "#a8714e", band: "#e6b04a" },
  { coat: "#c2553f", trouser: "#3e4c58", hair: "#3b322e", skin: "#d9a077", scarf: "#e6b04a" },
  { coat: "#7d5a78", trouser: "#4a4f63", hair: "#d8d2c4", skin: "#d9a077", hat: "#5f7360" },
];
function neighbour(who) {
  const p = NEIGHBOURS[who], body = builder(), head = builder(), coat = c(p.coat), skin = c(p.skin), hair = c(p.hair);
  legs(body, { trouser: c(p.trouser), sock: c("#e9dcb8"), boot: c("#6b4a3a"), sole: c("#efe2c4"), lace: c("#e9dcb8") });
  body.tube([[0, 0.5, 0.13, 0.165], [0, 0.68, 0.15, 0.158], [0, 0.88, 0.14, 0.165], [0, 1.02, 0.13, 0.125], [0, 1.09, 0.11, 0.06]], coat, { sides: 18 });
  for (const s of [-1, 1]) body.tube([[s * 0.15, 1.0, 0.13, 0.062], [s * 0.21, 0.82, 0.08, 0.058], [s * 0.2, 0.68, -0.02, 0.054], [s * 0.1, 0.65, -0.2, 0.045]], coat, { sides: 12 }), ball(body, s * 0.07, 0.65, -0.235, 0.036, 0.03, 0.045, skin);
  body.tube([[0, 1.04, 0.11, 0.05], [0, 1.17, 0.09, 0.046]], skin, { sides: 10 });
  if (p.scarf) body.tube([[0, 1.06, 0.105, 0.085], [0, 1.12, 0.095, 0.08]], c(p.scarf), { sides: 14 }), body.tube([[0.05, 1.07, 0.02, 0.035], [0.07, 0.86, -0.03, 0.04]], c(p.scarf), { sides: 8 });
  if (p.plant) {
    body.tube([[0, 0.6, -0.27, 0.07], [0, 0.76, -0.27, 0.1]], c("#b8653f"), { sides: 14 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.2 + 0.05 * (i % 3), up = 0.3 + 0.06 * (i % 4), t = [Math.cos(a) * r, 0.76 + up, -0.27 + Math.sin(a) * r], side = [Math.sin(a) * 0.035, 0, -Math.cos(a) * 0.035], m = [Math.cos(a) * r * 0.45, 0.76 + up * 0.62, -0.27 + Math.sin(a) * r * 0.45]; body.tri([0, 0.75, -0.27], [m[0] + side[0], m[1], m[2] + side[2]], t, c(i % 2 ? "#4f8a45" : "#6fa04c")); body.tri([0, 0.75, -0.27], t, [m[0] - side[0], m[1], m[2] - side[2]], c(i % 2 ? "#4f8a45" : "#6fa04c")); }
  }
  ball(head, 0, 0.09, 0, 0.083, 0.108, 0.095, skin);
  ball(head, 0, 0.078, -0.094, 0.016, 0.026, 0.024, skin);
  ball(head, 0, 0.12, 0.022, 0.093, 0.1, 0.092, hair);
  if (p.long) ball(head, 0, 0.03, 0.05, 0.085, 0.13, 0.06, hair);
  for (const s of [-1, 1]) ball(head, s * 0.033, 0.103, -0.086, 0.007, 0.009, 0.005, c("#2f3b44")), ball(head, s * 0.086, 0.078, 0.0, 0.014, 0.026, 0.02, skin);
  if (p.cap || p.hat) { ball(head, 0, 0.17, 0.005, 0.1, 0.055, 0.105, c(p.cap ?? p.hat)); ball(head, 0, 0.158, -0.085, 0.07, 0.012, 0.055, c(p.cap ?? p.hat)); }
  if (p.band) head.tube([[0, 0.133, 0.008, 0.096], [0, 0.158, 0.008, 0.095]], c(p.band), { sides: 18 });
  return { body, head, neck: v3(0, 1.16, 0.09) };
}

// --- dogs, facing +z, towards whoever has the sandwich.
const DOGS = [
  { coat: "#a8713f", ear: "#7a4f2e", s: 1.12, low: 1, snout: 1 },
  { coat: "#f3ead6", ear: "#e2d2b0", s: 0.74, low: 0.9, snout: 0.7, fluff: true },
  { coat: "#8f5a3a", ear: "#5f3a26", s: 0.95, low: 0.55, snout: 1.2, long: 1.35 },
];
function dogParts(pose, d) {
  const b = builder(), tail = builder(), COAT = c(d.coat), EAR = c(d.ear), INK = c("#2f3b44"), s = d.s, L = d.long ?? 1, tube = (points, colour, sides = 12) => b.tube(points.map(([x, y, z, r]) => [x * s, y * s, z * s, r * s]), colour, { sides }), blob = (x, y, z, rx, ry, rz, colour) => ball(b, x * s, y * s, z * s, rx * s, ry * s, rz * s, colour);
  const face = (x, y, z, drop = 0) => {
    blob(x, y, z, 0.082, 0.08, 0.085, COAT);
    tube([[x, y - 0.015, z + 0.05, 0.05], [x, y - 0.025 - drop, z + 0.12 * d.snout + 0.02, 0.036]], COAT);
    blob(x, y - 0.018 - drop, z + 0.12 * d.snout + 0.052, 0.018, 0.015, 0.013, INK);
    for (const k of [-1, 1]) { blob(x + k * 0.036, y + 0.028, z + 0.07, 0.0125, 0.014, 0.008, INK); blob(x + k * 0.033, y + 0.033, z + 0.078, 0.004, 0.004, 0.003, c("#ffffff")); blob(x + k * 0.08, y + (d.fluff ? 0.03 : -0.005), z - 0.01, 0.022, d.fluff ? 0.045 : 0.066, 0.038, EAR); }
    if (d.fluff) for (let i = 0; i < 7; i++) blob(x + 0.05 * Math.cos(i * 0.9), y + 0.06, z + 0.03 * Math.sin(i * 0.9), 0.035, 0.035, 0.035, COAT);
  };
  let root;
  if (pose === "sit") {
    blob(0, 0.13, -0.14 * L, 0.125, 0.13, 0.15, COAT);
    tube([[0, 0.16, -0.12 * L, 0.115], [0, 0.29 * (0.6 + 0.4 * d.low), 0, 0.105], [0, 0.42 * (0.7 + 0.3 * d.low), 0.07, 0.075], [0, 0.5 * (0.75 + 0.25 * d.low), 0.09, 0.06]], COAT, 14);
    for (const k of [-1, 1]) { tube([[k * 0.065, 0.3 * d.low + 0.03, 0.07, 0.04], [k * 0.07, 0.03, 0.1, 0.027]], COAT, 9); blob(k * 0.07, 0.022, 0.125, 0.032, 0.022, 0.045, COAT); blob(k * 0.12, 0.025, 0.02, 0.032, 0.025, 0.075, COAT); }
    face(0, 0.55 * (0.75 + 0.25 * d.low), 0.11);
    root = v3(0, 0.05, -0.27 * L);
  } else if (pose === "lie") {
    tube([[-0.24 * L, 0.11, 0, 0.09], [-0.1 * L, 0.12, 0, 0.12], [0.12 * L, 0.115, 0, 0.11], [0.24 * L, 0.12, 0.02, 0.075]], COAT, 14);
    for (const x of [-0.2, 0.2]) tube([[x * L, 0.07, 0.05, 0.04], [x * L + 0.06, 0.035, 0.15, 0.027], [x * L + 0.13, 0.03, 0.17, 0.027]], COAT, 9);
    face(0.33 * L, 0.115, 0.07, 0.03);
    root = v3(-0.3 * L, 0.1, 0);
  } else {
    const legsAt = 0.3 * d.low, stride = pose === "a" ? 0.09 : -0.09;
    tube([[0, legsAt + 0.05, -0.24 * L, 0.095], [0, legsAt + 0.06, 0.02, 0.105], [0, legsAt + 0.07, 0.2 * L, 0.105], [0, legsAt + 0.2, 0.32 * L, 0.06]], COAT, 14);
    for (const [k, z, w] of [[-1, 0.2, 1], [1, 0.2, -1], [-1, -0.22, -1], [1, -0.22, 1]]) tube([[k * 0.065, legsAt + 0.02, z * L, 0.042], [k * 0.065, 0.025, z * L + stride * w, 0.026]], COAT, 9);
    face(0, legsAt + 0.26, 0.37 * L);
    root = v3(0, legsAt + 0.09, -0.32 * L);
  }
  tail.tube([[0, 0, 0, 0.026 * s], pose === "lie" ? [-0.1 * s, 0.01, 0.06 * s, 0.022 * s] : [0, 0.05 * s, -0.09 * s, 0.022 * s], pose === "lie" ? [-0.17 * s, 0.02, 0.14 * s, 0.011 * s] : [0, 0.17 * s, -0.13 * s, 0.011 * s]], COAT, { sides: 8 });
  return { body: b, tail, root: root.multiplyScalar(s) };
}

// --- a cat, asleep in a ring.
const CATS = [["#d98c3f", "#b86a2b", "#f3e3c4"], ["#59646b", "#434d54", "#f3ead6"], ["#3b434a", "#2f373d", "#3b434a"], ["#cfc4ad", "#a89a80", "#f3ead6"]];
function catParts([coat, stripe, bib]) {
  const b = builder(), COAT = c(coat), STRIPE = c(stripe), ring = [];
  for (let i = 0; i <= 14; i++) { const a = -0.6 + (i / 14) * 4.6, r = 0.028 + 0.052 * Math.sin(Math.min(1, i / 9) * Math.PI * 0.62); ring.push([Math.cos(a) * 0.105, 0.07 - 0.012 * (i > 11), Math.sin(a) * 0.085, i > 11 ? 0.03 : r]); }
  b.tube(ring, COAT, { sides: 12 });
  ball(b, -0.01, 0.075, 0.0, 0.125, 0.06, 0.1, COAT);
  for (const [x, z] of [[-0.07, 0.05], [-0.015, 0.07], [0.045, 0.06]]) b.tube([[x, 0.131, z * 0.2, 0.012], [x * 1.25, 0.105, z * 1.05, 0.012]], STRIPE, { sides: 6 });
  ball(b, 0.09, 0.085, -0.055, 0.05, 0.044, 0.048, COAT);
  ball(b, 0.108, 0.072, -0.088, 0.024, 0.018, 0.016, c(bib));
  for (const k of [-1, 1]) { const x = 0.09 + k * 0.028; b.tri([x - 0.018, 0.115, -0.052], [x + 0.018, 0.115, -0.052], [x + k * 0.008, 0.155, -0.045], STRIPE); b.tri([x - 0.016, 0.115, -0.038], [x + 0.016, 0.115, -0.038], [x + k * 0.008, 0.155, -0.045], COAT); b.tube([[x - 0.01, 0.087, -0.1, 0.0022], [x, 0.083, -0.103, 0.0022], [x + 0.01, 0.087, -0.1, 0.0022]], c("#2f3b44"), { sides: 4 }); }
  b.tube([[-0.03, 0.05, 0.09, 0.022], [0.06, 0.045, 0.105, 0.019], [0.13, 0.05, 0.05, 0.016], [0.145, 0.055, -0.02, 0.011]], STRIPE, { sides: 9 });
  return b;
}

/** One walking card: a plane that turns to the viewer, and in the shadow map to the sun. */
function createCard(plate, casts) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 1920, height: 1012 }), map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  const uniforms = { ...plate, uMap: { value: map }, uCell: { value: new THREE.Vector2() }, uFlip: { value: 1 }, uFoot: { value: v3() } };
  const common = /* glsl */ `
    uniform sampler2D uMap; uniform vec2 uCell; uniform float uFlip;
    varying vec2 vUv2; varying vec3 vWorld;
    vec4 figure() { vec4 q = texture2D(uMap, vec2((uCell.x + 0.5 + (vUv2.x - 0.5) * uFlip) / 4.0, 1.0 - (uCell.y + 1.0 - vUv2.y) / 3.0)); return q; }`;
  const vertex = (right) => `uniform vec3 uFoot; ${common} void main() { vUv2 = uv; vec3 r = ${right}; vWorld = uFoot + r * position.x + vec3(0.0, position.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }`;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CELL.wide, CELL.tall).translate(0, CELL.tall / 2 - 0.05, 0), new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: vertex("normalize(vec3(cameraPosition.z - uFoot.z, 0.0, uFoot.x - cameraPosition.x))"),
    fragmentShader: `${PLATE_GLSL} ${common} void main() {
      vec4 q = figure();
      float a = clamp((q.a - 0.5) / max(fwidth(q.a), 0.02) + 0.5, 0.0, 1.0);
      if (a < 0.06) discard;
      float ground = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r;
      gl_FragColor = vec4(plate(q.rgb / max(q.a, 0.2), shadeInk(vWorld, max(0.0, vWorld.y - ground)), hazeSmooth(distance(vWorld, cameraPosition))), a);
    }`,
  }));
  mesh.frustumCulled = mesh.visible = false;
  casts.add(mesh, new THREE.ShaderMaterial({
    uniforms: { ...uniforms }, side: THREE.DoubleSide, colorWrite: false,
    vertexShader: `uniform vec3 uSunDir; ${vertex("normalize(vec3(uSunDir.z, 0.0, -uSunDir.x))")}`, fragmentShader: `${common} void main() { if (figure().a < 0.5) discard; gl_FragColor = vec4(1.0); }`,
  }));
  return {
    mesh, uniforms, kind: null,
    dress(kind) { if (this.kind !== kind) { drawStride(canvas, kind); map.needsUpdate = true; this.kind = kind; } },
    /** Stands the card at a spot, at a point of its stride, or still. `towards` is 1 when it faces the viewer's right. */
    pose(x, y, z, towards, stride, dance = null) { mesh.visible = true; uniforms.uFoot.value.set(x, z, -y); uniforms.uFlip.value = towards; const i = dance !== null ? 9 + dance : stride === null ? 8 : Math.floor(stride * 8) % 8; uniforms.uCell.value.set(i % 4, Math.floor(i / 4)); },
    hide() { mesh.visible = false; },
  };
}

/** Everybody but the sitter: who walks by, who sits down, the dog, the cats, and the leaves coming off the trees. */
export function createLife({ world, plate, casts, ground, seats, wind, camera, palette, leaf, date }) {
  const group = new THREE.Group(), near = new THREE.Group(), material = solidMaterial(plate, { near: true }), at = (x, y) => heightAt(world, Math.min(world.w - 2, Math.max(1, x)), Math.min(world.h - 2, Math.max(1, y)));
  const mesh = (b) => { const m = new THREE.Mesh(b.geometry(), material); m.frustumCulled = false; return m; };
  const free = (x, y) => x > 2 && y > 2 && x < world.w - 2 && y < world.h - 2 && heightAt(world, x, y, SOLID) - at(x, y) < 0.45 && !fenced(world, x, y, 0.45);
  const cards = [createCard(plate, casts), createCard(plate, casts)], visitor = createCard(plate, casts), walks = [null, null];
  for (const k of [...cards, visitor]) group.add(k.mesh);
  let seat = null, lane = null, due = 4, beat = 0, call = null, guest = null, hound = null, turn = Math.floor(Math.random() * PASSERS.length);

  const local = (x, z) => { const a = seat.f * rad; return [seat.x + Math.cos(a) * x - Math.sin(a) * z, seat.y - Math.sin(a) * x - Math.cos(a) * z]; };
  /** The line people take past a seat: along the path in front of it, as far as it is clear each way. */
  function findLane() {
    let best = null, most = 0.42;
    // A railed green keeps people off, so from inside one they are seen going by beyond it.
    for (let d = 2.3; d < (world.town ? 24 : 10); d += 0.35) for (const tilt of [0, -0.12, 0.12, -0.25, 0.25]) {
      let good = 0, n = 0, blocked = false;
      for (let u = -8; u <= 8; u += 0.8) { const [x, y] = local(u, -(d + u * tilt)); if (!free(x, y)) { blocked = true; break; } const kind = ground.kind(x, y); if (kind === "water" || kind === "road") { blocked = true; break; } good += kind === "path" || kind === "paving" ? 1 : 0.4; n++; }
      if (blocked) continue;
      const score = good / n - d * 0.012;
      if (score > most) { most = score; best = { d, tilt }; }
    }
    if (!best) return null;
    const reach = (s) => { let u = 8; for (; u < 34; u += 0.8) { const [x, y] = local(s * u, -(best.d + s * u * best.tilt)), kind = ground.kind(x, y); if (!free(x, y) || kind === "water" || kind === "road") break; } return u - 1; };
    return { ...best, left: -reach(-1), right: reach(1) };
  }
  const onLane = (u, back = 0) => local(u, -(lane.d + u * lane.tilt + back)), look = new THREE.Vector3();
  /** Well inside the picture, where what somebody does can be watched. */
  const watched = (x, y) => { look.set(x, at(x, y) + 1, -y).project(camera); return look.z < 1 && Math.abs(look.x) < 0.5 && look.y > -1 && look.y < 0.55; };
  const seen = (x, y) => { look.set(x, at(x, y) + 1, -y).project(camera); return look.z < 1 && Math.abs(look.x) < 1.15 && Math.abs(look.y) < 1.3; };

  // --- the neighbour
  const people = new Map();
  function seatGuest(who) {
    if (!people.has(who)) { const n = neighbour(who), g = new THREE.Group(), head = mesh(n.head); head.position.copy(n.neck); g.add(mesh(n.body), head); g.matrixAutoUpdate = false; near.add(g); people.set(who, { g, head }); }
    return people.get(who);
  }
  // --- the dog
  const kennel = new Map();
  function dogOf(who) {
    if (!kennel.has(who)) {
      const g = new THREE.Group(), poses = {};
      for (const pose of ["sit", "lie", "a", "b"]) { const d = dogParts(pose, DOGS[who]), tail = mesh(d.tail), one = new THREE.Group(); tail.position.copy(d.root); one.add(mesh(d.body), tail); one.visible = false; g.add(one); poses[pose] = { one, tail }; }
      near.add(g);
      kennel.set(who, { g, poses });
    }
    return kennel.get(who);
  }
  const pose = (d, name) => { for (const [k, { one }] of Object.entries(d.poses)) one.visible = k === name; };

  // --- the cats
  const cats = [0, 1].map((i) => { const m = mesh(catParts(CATS[(date.d + i * 2 + date.m) % CATS.length])); m.matrixAutoUpdate = false; m.visible = false; near.add(m); return m; });

  // --- falling leaves
  const FALL = Math.round(16 * Math.min(1, Math.max(0, 1 - Math.abs((date.m - 1) * 30.4 + date.d - 300) / 48))), fall = builder();
  fall.quad([-0.028, 0, 0], [0, 0, -0.045], [0.028, 0, 0], [0, 0, 0.045], c("#ffffff"));
  const leaves = new THREE.InstancedMesh(fall.geometry(), material, Math.max(1, FALL)), flakes = Array.from({ length: FALL }, (_, i) => ({ p: null, spin: i, wait: i * 1.7 }));
  leaves.frustumCulled = false;
  leaves.visible = FALL > 0;
  flakes.forEach((_, i) => leaves.setColorAt(i, palette.leaves[[3, 5, 1, 5][i % 4]]));
  group.add(leaves);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = v3(1, 1, 1);

  /**
   * What the music does to somebody going by: their steps fall in with it, and some of them stop. Gives how fast they
   * move, which frame of dancing they are in if any, and whether they are standing.
   */
  function listens(w, music, dt) {
    const f = FIGURES[w.kind], plain = { speed: f.speed * (w.haste ?? 1), cycle: f.cycle / (w.haste ?? 1) };
    if (!music) { if (w.act) w.act = null; return plain; }
    if (w.act) {
      const { act } = w;
      act.left -= dt;
      if (act.what === "asks" && music.mood === WANTS[w.kind]) { Object.assign(act, { what: "dances", left: 9 }); events.push({ kind: w.kind, what: "thanks" }); }
      if (act.left <= 0) w.act = null;
      else return { speed: 0, still: true, dance: act.what === "dances" || act.what === "sits" ? (music.calm ? 2 : [0, 1, 2, 1][Math.floor(music.steps) & 3]) : null };
    } else if (!w.heard && !(w.done ??= {})[music.title] && Math.abs(w.u) < 6 && watched(...onLane(w.u)) && !walks.some((o) => o?.act && Math.abs(o.u - w.u) < 2.4)) {
      w.done[music.title] = true;
      const what = Math.random() < 0.8 ? passing(w.kind, music) : null;
      if (what) {
        events.push({ kind: w.kind, what });
        if (what === "leaves") Object.assign(w, { dir: -w.dir, haste: 1.35, heard: true });
        else w.act = { what, left: { dances: 10, sits: 14, waits: 8, asks: 12 }[what] };
      }
    }
    if (!music.beat) return plain;
    // Two feet to a stride, so a stride is some doubling of the beat, whichever is nearest their own.
    const cycle = music.beat * 2 ** Math.round(Math.log2(plain.cycle / music.beat)), want = ((music.steps * music.beat) / cycle) % 1;
    w.f += ((((want - w.f) % 1) + 1.5) % 1 - 0.5) * Math.min(1, dt * 2);
    return { speed: (plain.speed * plain.cycle) / cycle, cycle };
  }
  const events = [];

  group.add(near);
  return {
    group, near,
    /** What people going by have made of the music since this was last emptied: { kind, what }. */
    events,
    /** Where people go by: metres in front of the seat, and how far to either side. */
    get lane() { return lane; },
    /** Where whoever is going by has got to, by the place they have in the line, [east, north]. */
    get walkers() { return walks.map((w) => (w ? onLane(w.u, w.back) : null)); },
    /** Points along that line, from one end to the other. */
    get path() { return lane && Array.from({ length: 41 }, (_, i) => onLane(lane.left + ((lane.right - lane.left) * i) / 40)); },
    settle(to) {
      seat = to;
      lane = findLane();
      walks.fill(null);
      cards.forEach((k) => k.hide());
      visitor.hide();
      call = null;
      for (const f of flakes) f.p = null;
    },
    /** Somebody has come up and is waiting for an answer. */
    called(caller) {
      if (caller.type === "dog") { hound = { who: caller.who % DOGS.length, d: dogOf(caller.who % DOGS.length), state: "comes", x: 4.5 }; return; }
      visitor.dress(CALLERS[caller.who % CALLERS.length]);
      call = { state: "comes", side: null, u: 5.5, who: caller.who % NEIGHBOURS.length, speed: 2.1 };
    },
    /** The dog here puts its head back, if it is the kind that does. */
    sing() { if (hound) hound.sings = 2.2; },
    get dog() { return hound && hound.state !== "goes" ? hound.who : null; },
    answered(caller, yes) {
      if (caller.type === "dog") { if (hound) hound.state = yes ? "lies" : "goes"; return; }
      if (call) call.state = yes ? "sits" : "goes";
    },
    /** The neighbour has got up. */
    left() { if (guest) { guest.g.visible = false; visitor.dress(CALLERS[guest.who]); call = { state: "goes", side: guest.side, u: 1, who: guest.who, speed: 1.4 }; guest = null; } },
    /** Moves everybody on to the time of `now`, in seconds. Strides change on twos; the places change in every frame. */
    move(now, { t, seat: where, round, slide, from, music = null }) {
      const dt = Math.min(0.25, now - beat);
      beat = now;
      const about = from === "seat" && !!where;
      group.visible = from !== "opening" || !!where;
      cats.forEach((m, i) => {
        const nap = round.plan.naps[i]?.find((n) => t >= n.from && t < n.to);
        m.visible = !!nap && from !== "end";
        if (!nap) return;
        const s = world.seats[nap.seat], big = from === "up" || from === "moving" ? 3 : 1;
        m.matrix.copy(seats.place(s)).multiply(M.makeScale(big, big, big)).multiply(new THREE.Matrix4().compose(v3((nap.end ? 1 : -1) * 0.46, 0.45, s.kind === "table" ? 0 : -0.02), Q.setFromEuler(E.set(0, nap.end ? 2.6 : 0.6, 0)), v3(1.25, 1.25 * (1 + 0.025 * Math.sin(now * 1.7)), 1.25)));
      });
      if (!about) { cards.forEach((k) => k.hide()); if (from !== "seat") { visitor.hide(); if (guest) guest.g.visible = false; if (hound) hound.d.g.visible = false; } }
      if (from === "up" || from === "end") { guest = hound = call = null; }
      if (!about || dt <= 0) return;

      const { state } = round, base = seats.place(where);
      // Passers-by.
      due -= dt;
      if (lane && due <= 0) {
        const slot = walks.findIndex((w) => !w);
        if (slot >= 0) {
          let dir = Math.random() > 0.5 ? 1 : -1;
          if (seen(...onLane(dir > 0 ? lane.left : lane.right)) && lane[dir > 0 ? "left" : "right"] ** 2 < 500) dir = -dir;
          const start = dir > 0 ? lane.left : lane.right;
          if (!seen(...onLane(start)) || start ** 2 > 500) {
            const kind = PASSERS[(turn += 1 + Math.floor(Math.random() * 3)) % PASSERS.length];
            if (!walks.some((w) => w?.kind === kind)) { cards[slot].dress(kind); walks[slot] = { kind, dir, u: start, f: Math.random() }; }
          }
        }
        due = (7 + Math.random() * 15) * (music?.loud > 1 ? 0.6 : 1); // word gets about
      }
      walks.forEach((w, i) => {
        if (!w) return;
        const { speed, cycle, still, dance = null } = listens(w, music, dt);
        w.u += w.dir * speed * dt;
        if (!still) w.f = (w.f + dt / cycle + 1) % 1;
        // Whoever stops steps back off the path, so that others can get by.
        const aside = still && free(...onLane(w.u, 0.7)) && ground.kind(...onLane(w.u, 0.7)) !== "water" ? 0.7 : 0;
        w.back = (w.back ?? 0) + Math.max(-dt, Math.min(dt, aside - (w.back ?? 0)));
        const [x, y] = onLane(w.u, w.back);
        if (w.u < lane.left || w.u > lane.right) { if (!seen(x, y) || w.u ** 2 > 500) { walks[i] = null; cards[i].hide(); return; } w.dir = -w.dir; } // forgot something
        cards[i].pose(x, y, at(x, y), w.dir, still ? null : w.f, dance);
      });

      // Somebody asking.
      if (call) {
        call.side ??= -Math.sign(slide) || 1;
        const goal = call.state === "goes" ? 9 : call.state === "sits" ? 0.62 : 1.05, depth = call.state === "sits" ? 1.1 : 2.35;
        call.z = (call.z ?? 2.35) + Math.max(-dt * 2, Math.min(dt * 2, depth - (call.z ?? 2.35)));
        const pace = Math.min(call.speed, 0.15 + Math.abs(goal - call.u) * 2.2, (call.pace ?? 0.2) + dt * 3) * dt, step = Math.max(-pace, Math.min(pace, goal - call.u));
        call.pace = pace / dt;
        call.u += step;
        call.f = ((call.f ?? 0) + dt / 1.0) % 1;
        const [x, y] = local(call.side * call.u, -call.z), going = Math.abs(step) > 0.01 || Math.abs(depth - call.z) > 0.05;
        visitor.pose(x, y, at(x, y), call.state === "goes" ? call.side : -call.side, going ? call.f : null);
        if (call.state === "sits" && !going) { const n = seatGuest(call.who); guest = { ...n, who: call.who, side: call.side }; n.g.visible = true; visitor.hide(); call = null; }
        else if (call.state === "goes" && call.u >= 9) { visitor.hide(); call = null; }
      }
      if (guest) {
        if (!state.company) this.left();
        else { guest.g.matrix.copy(base).multiply(M.makeTranslation(guest.side * END * 1.08, 0, 0)); guest.g.visible = true;
          // Whoever likes it nods, and whoever does not looks at where it is coming from.
          const likes = music && (!music.mood || TASTES[guest.who].likes.includes(music.mood)), cross = music && !likes && music.loud > 0;
          guest.nod = (guest.nod ?? 0) + ((likes ? 1 : 0) - (guest.nod ?? 0)) * Math.min(1, dt * 1.5);
          guest.turn = (guest.turn ?? 0) + ((cross ? 0.9 * guest.side : 0.5 * Math.sin(now * 0.23) ** 3 * (1 - 0.6 * guest.nod)) - (guest.turn ?? 0)) * Math.min(1, dt * 3);
          guest.head.rotation.set(0.06 * Math.sin(now * 0.5) - 0.2 * guest.nod * (music?.nod ?? 0), guest.turn, 0);
          if (likes && music.loud > 1) guest.g.matrix.multiply(M.makeRotationZ(0.022 * guest.nod * Math.sin(music.steps * Math.PI)));
        }
      }
      if (hound) {
        const { d } = hound, side = 1;
        let name = "sit", x = 0.12, z = -1.62, yaw = 0, y = 0;
        if (hound.state === "comes") { hound.x = Math.max(0.12, hound.x - dt * Math.min(2.4, 0.2 + (hound.x - 0.12) * 3)); x = hound.x; if (x > 0.13) { name = Math.floor(now * 7) % 2 ? "a" : "b"; yaw = -Math.PI / 2; } }
        if (hound.state === "goes") { hound.x += dt * (hound.pace = Math.min(1.7, (hound.pace ?? 0) + dt * 2.5)); x = hound.x; name = Math.floor(now * 6) % 2 ? "a" : "b"; yaw = Math.PI / 2; if (x > 9) { d.g.visible = false; hound = null; return; } }
        if (hound.state === "lies") { if (!state.dog) { hound.state = "goes"; hound.x = 0.2; } name = "lie"; x = slide * END; z = -1.03; y = 0.07; }
        else x += slide * END * 0.8;
        pose(d, name);
        const [gx, gy] = local(x, z);
        d.g.visible = true;
        d.g.position.set(gx, at(gx, gy) + y, -gy);
        d.g.rotation.y = -(where.f * rad) + yaw;
        // A tail keeps time whether or not the dog does. One of them sings.
        const inTime = music && (name === "sit" || name === "lie") && hound.who !== 2;
        d.poses[name].tail.rotation.set(0, inTime ? 0.55 * Math.sin(music.steps * Math.PI) : (name === "lie" ? 0.12 : 0.5) * Math.sin(now * (name === "lie" ? 2 : 14)), 0);
        hound.sings = Math.max(0, (hound.sings ?? 0) - dt);
        d.g.rotation.x = hound.sings && name === "sit" ? -0.3 * Math.min(1, hound.sings * 3) : 0;
      }

      // Leaves, one at a time, going where the smoke goes.
      const [wx, wy] = wind(now);
      flakes.forEach((f, i) => {
        if ((f.wait -= dt) > 0) return M.makeScale(0, 0, 0), leaves.setMatrixAt(i, M);
        if (!f.p) { const [x, y] = local((Math.random() - 0.5) * 12, -1 - Math.random() * 9), ground = at(x, y), under = heightAt(world, x, y, 3); f.p = v3(x, Math.max(ground + 2.8, Math.min(under, ground + 7)), -y); }
        f.spin += dt * 3;
        f.p.x += (wx * 1.3 + 0.35 * Math.sin(f.spin)) * dt;
        f.p.z += (-wy * 1.3 + 0.35 * Math.cos(f.spin * 0.8)) * dt;
        f.p.y -= 0.72 * dt;
        if (f.p.y < at(f.p.x, -f.p.z) + 0.02) { f.p = null; f.wait = 2 + Math.random() * 14; return; }
        leaves.setMatrixAt(i, M.compose(f.p, Q.setFromEuler(E.set(Math.sin(f.spin) * 0.9, f.spin * 0.7, Math.cos(f.spin * 1.3) * 0.7)), ONE));
      });
      leaves.instanceMatrix.needsUpdate = true;
    },
  };
}
