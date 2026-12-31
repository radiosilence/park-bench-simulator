import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { createCan } from "./lager.js";
import { paperCup, RIM } from "./coffee.js";
import { burger, chocolate, crispBag, CUPPA, cuppa, lolly, popCan, wingsBox, wrapper } from "./fare.js";
import { SERVED, takenOut } from "./glass.js";
import { createHands } from "./hands.js";
import { createBox } from "./speaker.js";
import { makeOf } from "../sim/benches.js";
import { footing } from "../sim/sides.js";
import { speakerSpot } from "../sim/things.js";
import { armed } from "../sim/sides.js";

const c = (hex) => new THREE.Color(hex);
const PAINT = c("#7f9a6a"), WOOD = c("#64594a"), WORN = c("#776a56"), CAST = c("#2e363c"), IRON = c("#8a7f78"), TROUSER = c("#d9b56c"), BOOT = c("#d56a45"), SOLE = c("#f3e3c0"), LACE = c("#f6ead0"), SOCK = c("#d64a3a");
export const END = 0.42; // metres from the middle of the bench to where each end's sitter sits

// Everything here is built facing -z with the seat's middle at the origin on the ground; x runs to the sitter's right.

function benchParts(b, back) {
  for (let i = 0; i < 4; i++) b.box(0, 0.45 - 0.012 * (3 - i), -0.2 + i * 0.125, 1.8, 0.035, 0.105, PAINT);
  if (back) for (let i = 0; i < 3; i++) b.box(0, 0.58 + i * 0.135, 0.255 + i * 0.03, 1.8, 0.1, 0.03, PAINT);
  for (const x of [-0.82, 0.82]) {
    b.box(x, 0.21, -0.2, 0.055, 0.43, 0.055, IRON);
    b.box(x, 0.21, 0.22, 0.055, 0.43, 0.055, IRON);
    b.box(x, 0.405, 0.0, 0.05, 0.05, 0.5, IRON);
    if (!back) continue;
    b.box(x, 0.68, 0.29, 0.05, 0.56, 0.045, IRON);
    b.tube([[x, 0.43, -0.22, 0.02], [x, 0.58, -0.25, 0.02], [x, 0.655, -0.23, 0.02]], IRON, { sides: 8 });
    b.box(x, 0.668, 0.01, 0.085, 0.026, 0.56, PAINT);
  }
}
const line = (p, n = 16) => new THREE.SplineCurve(p.map(([z, y]) => new THREE.Vector2(z, y))).getPoints(n);
/** One end of the plank bench, seen from its side: a casting with two windows in it, whose back rolls over behind the plank. */
const CASTING = (() => {
  const end = new THREE.Shape([
    ...line([[-0.36, 0], [-0.36, 0.028], [-0.3, 0.045], [-0.2, 0.13], [-0.165, 0.27], [-0.215, 0.375], [-0.25, 0.43]]),
    ...line([[0.17, 0.43], [0.225, 0.47], [0.262, 0.56], [0.268, 0.66], [0.252, 0.76], [0.262, 0.84], [0.3, 0.885]]),
    ...line([[0.3, 0.885], [0.36, 0.9], [0.405, 0.868], [0.41, 0.815], [0.378, 0.778], [0.336, 0.785], [0.322, 0.815]]),
    ...line([[0.338, 0.828], [0.35, 0.808], [0.374, 0.815], [0.374, 0.848], [0.35, 0.866], [0.318, 0.848], [0.305, 0.8]]),
    ...line([[0.305, 0.8], [0.312, 0.72], [0.322, 0.62], [0.312, 0.52], [0.272, 0.42], [0.235, 0.33], [0.232, 0.22], [0.275, 0.12], [0.35, 0.052], [0.42, 0.03], [0.42, 0]], 28),
  ]);
  const hole = (p) => new THREE.Path(new THREE.SplineCurve([...p, p[0]].map(([z, y]) => new THREE.Vector2(z, y))).getPoints(26));
  end.holes.push(hole([[-0.225, 0.05], [0.005, 0.045], [0.235, 0.05], [0.175, 0.14], [0.02, 0.185], [-0.13, 0.15]]), hole([[-0.13, 0.215], [0.02, 0.232], [0.17, 0.215], [0.19, 0.31], [0.165, 0.385], [0.02, 0.33], [-0.14, 0.385], [-0.115, 0.3]]));
  return new THREE.ExtrudeGeometry(end, { depth: 0.046, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.023).rotateY(-Math.PI / 2);
})();
/** One deep plank to lean on and two broad ones to sit on, all of them long out of paint, between cast ends. It has no arms. */
function plankParts(b) {
  for (const [z, y] of [[-0.155, 0.4425], [0.085, 0.4415]]) b.box(0, y, z, 2.1, 0.05, 0.225, z < 0 ? WORN : WOOD);
  b.add(new THREE.BoxGeometry(1.9, 0.2, 0.045), WOOD, new THREE.Matrix4().makeRotationX(0.1).setPosition(0, 0.79, 0.235));
  for (const x of [-0.67, 0.67]) {
    b.add(CASTING, CAST, new THREE.Matrix4().makeTranslation(x, 0, 0));
    b.box(x, 0.012, 0.03, 0.085, 0.024, 0.8, CAST);
    for (const y of [0.755, 0.83]) b.add(new THREE.SphereGeometry(0.011, 6, 4), CAST, new THREE.Matrix4().makeTranslation(x, y, 0.21));
  }
}
function tableParts(b) {
  for (let i = 0; i < 5; i++) b.box(0, 0.74, -0.72 + (i - 2) * 0.15, 1.8, 0.04, 0.135, PAINT);
  for (const z of [0, -1.44]) for (let i = 0; i < 2; i++) b.box(0, 0.45, z + (i - 0.5) * 0.15, 1.8, 0.04, 0.135, PAINT);
  for (const x of [-0.65, 0.65]) { b.box(x, 0.4, -0.72, 0.08, 0.06, 1.7, PAINT); b.box(x, 0.37, -0.45, 0.08, 0.74, 0.08, PAINT); b.box(x, 0.37, -1.0, 0.08, 0.74, 0.08, PAINT); }
}

/** Each make of bench, as triangles. */
export function benchMakes() {
  const parts = { bench: builder(), stool: builder(), table: builder(), plank: builder() };
  benchParts(parts.bench, true);
  benchParts(parts.stool, false);
  tableParts(parts.table);
  plankParts(parts.plank);
  return parts;
}

const GRAIN = /* glsl */ `
  if (vTint.g > vTint.r && vTint.g > vTint.b) {
    float along = vLocal.x * 3.0, across = (vLocal.z + vLocal.y) * 46.0;
    float g = noise2(vec2(along, across)) * 0.6 + noise2(vec2(along * 4.0, across * 2.3)) * 0.4;
    float close = 1.0 - smoothstep(2.0, 9.0, d);
    paper = mix(paper, paper * 0.8, step(0.58, g) * close);
    float worn = noise2(vec2(vLocal.x * 5.0 + 3.0, across * 0.35)) * 0.7 + noise2(vLocal.xz * 40.0) * 0.3;
    paper = mix(paper, vec3(0.86, 0.72, 0.5), step(0.655, worn) * close);
  } else if (vTint.r > vTint.b * 1.2) {
    // Bare wood, dark from the wet of many winters, with green in the grain.
    float along = vLocal.x * 2.2, across = (vLocal.z + vLocal.y) * 52.0, close = 1.0 - smoothstep(2.5, 10.0, d);
    float g = noise2(vec2(along, across)) * 0.6 + noise2(vec2(along * 5.0, across * 2.1)) * 0.4;
    paper *= 1.0 - (0.2 * step(0.55, g) + 0.16 * step(0.7, g)) * close;
    float edge = vLocal.y > 0.6 ? smoothstep(0.86, 0.9, vLocal.y) : max(smoothstep(0.02, 0.0, abs(vLocal.z + 0.035)), smoothstep(0.13, 0.2, vLocal.z));
    paper = mix(paper, vec3(0.5, 0.56, 0.31), 0.6 * step(0.72 - 0.17 * edge, noise2(vec2(vLocal.x * 4.0 + 7.0, across * 0.2)) * 0.7 + noise2(vLocal.xz * 60.0) * 0.3) * close);
  }`;

/** How near each kind of bench is to an edge that water runs to, from 0 to 1. */
const EDGES = (() => {
  const slats = (first, apart, half) => `smoothstep(${(half - 0.016).toFixed(4)}, ${half.toFixed(4)}, abs(fract((vLocal.z - ${first.toFixed(3)}) / ${apart.toFixed(3)} + 0.5) - 0.5) * ${apart.toFixed(3)})`;
  const bench = slats(-0.2, 0.125, 0.0525);
  return { bench, stool: bench, table: slats(-0.72, 0.15, 0.0675), plank: "max(smoothstep(0.024, 0.0, abs(abs(vLocal.z + 0.155) - 0.1125)), smoothstep(0.024, 0.0, abs(abs(vLocal.z - 0.085) - 0.1125)))" };
})();

const CLOTH = /* glsl */ `
  if (vTint.r > 0.82 && vTint.b < 0.5) paper *= mix(1.0, 0.87, step(0.62, fract(vLocal.x * 62.0)));
  if (vBase < -3.5) lamp = vec4(mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.95, 0.7), smoothstep(0.0, 0.7, dot(n, normalize(cameraPosition - vWorld)))), 0.95);
  else if (vBase < -2.5) lamp = vec4(mix(vec3(0.86, 0.25, 0.12), vec3(1.0, 0.78, 0.32), uCoal), smoothstep(0.0, 0.2, uCoal));`;

function boot(b, x, ankle, out, { boot: BOOT, sole: SOLE, lace: LACE }) {
  // Sections from heel to toe: distance along the foot, half width, height, lift of the toe.
  const pitch = 0.42, turn = out, at = (along, side, up) => {
    const f = along * Math.cos(pitch) - up * Math.sin(pitch), y = along * Math.sin(pitch) + up * Math.cos(pitch);
    return [x + side * Math.cos(turn) + f * Math.sin(turn), ankle[1] + y, ankle[2] - f * Math.cos(turn) + side * Math.sin(turn)];
  };
  const sections = [[-0.085, 0.026, 0.15], [-0.07, 0.04, 0.16], [-0.03, 0.045, 0.165], [0.02, 0.046, 0.15], [0.07, 0.047, 0.108], [0.12, 0.052, 0.082], [0.165, 0.052, 0.072], [0.2, 0.04, 0.056], [0.216, 0.018, 0.03]];
  const low = -0.075, K = 12, ring = ([s, hw, hh]) => Array.from({ length: K + 1 }, (_, k) => {
    const t = (k / K) * Math.PI, cx = Math.cos(t), sy = Math.sin(t) ** 0.7;
    return at(s, cx * hw, low + sy * hh);
  });
  const normals = (p, q) => { const n = new THREE.Vector3().subVectors(new THREE.Vector3(...p), new THREE.Vector3(...q)); return n.normalize().toArray(); };
  const rings = sections.map(ring), cores = sections.map(([s, , hh]) => at(s, 0, low + hh * 0.35));
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < K; k++) {
    const [p, q, r, s] = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
    const [np, nq, nr, ns] = [normals(p, cores[i]), normals(q, cores[i]), normals(r, cores[i + 1]), normals(s, cores[i + 1])];
    b.tri(p, q, r, BOOT, 0, np, nq, nr);
    b.tri(p, r, s, BOOT, 0, np, nr, ns);
  }
  for (let i = 0; i + 1 < sections.length; i++) {
    const [[s, hw], [s2, hw2]] = [sections[i], sections[i + 1]], e = 0.007, t = low - 0.026;
    b.quad(at(s, hw + e, low), at(s2, hw2 + e, low), at(s2, hw2 + e, t), at(s, hw + e, t), SOLE);
    b.quad(at(s, -hw - e, low), at(s, -hw - e, t), at(s2, -hw2 - e, t), at(s2, -hw2 - e, low), SOLE);
    b.quad(at(s, hw + e, t), at(s2, hw2 + e, t), at(s2, -hw2 - e, t), at(s, -hw - e, t), SOLE);
    b.quad(at(s, hw + e, low), at(s, -hw - e, low), at(s2, -hw2 - e, low), at(s2, hw2 + e, low), SOLE);
  }
  const [ls, lh, lt] = sections.at(-1), toe = [at(ls, lh + 0.007, low), at(ls, -lh - 0.007, low), at(ls, -lh - 0.007, low - 0.026), at(ls, lh + 0.007, low - 0.026)];
  b.quad(...toe, SOLE);
  for (let i = 0; i < 4; i++) {
    const s = 0.035 + i * 0.024, hh = [0.142, 0.122, 0.106, 0.095][i];
    b.tube([[...at(s, -0.026, low + hh * 0.97), 0.0035], [...at(s + 0.004, 0, low + hh * 1.03), 0.004], [...at(s + 0.008, 0.026, low + hh * 0.97), 0.0035]], LACE, { sides: 5 });
  }
  for (const side of [-1, 1]) b.tube([[...at(0.03, 0, low + 0.15), 0.0035], [...at(0.035, side * 0.035, low + 0.162), 0.004], [...at(0.06, side * 0.05, low + 0.13), 0.0035], [...at(0.05, side * 0.02, low + 0.135), 0.003]], LACE, { sides: 5 });
}

const MINE = { trouser: TROUSER, sock: SOCK, boot: BOOT, sole: SOLE, lace: LACE };
/** Two legs, and a boot on each, which may go into builders of their own as `boots` so that a foot can move. */
export function legs(b, wear = MINE, boots = [b, b]) {
  const pairs = [{ hip: [-0.09, 0.53, 0.12], knee: [-0.13, 0.515, -0.4], ankle: [-0.135, 0.155, -1.04], out: -0.2 }, { hip: [0.09, 0.53, 0.12], knee: [0.13, 0.53, -0.38], ankle: [0.1, 0.155, -0.99], out: 0.24 }];
  for (const [i, { hip, knee, ankle, out }] of pairs.entries()) {
    const mix = (p, q, t, up = 0) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + up, p[2] + (q[2] - p[2]) * t];
    b.tube([[...hip, 0.085], [...mix(hip, knee, 0.5), 0.078], [...mix(hip, knee, 0.86, 0.004), 0.066], [...mix(hip, knee, 1.0, -0.006), 0.064], [...mix(knee, ankle, 0.12, -0.002), 0.061],
      [...mix(knee, ankle, 0.35), 0.06], [...mix(knee, ankle, 0.7), 0.054], [...mix(knee, ankle, 0.86), 0.06]], wear.trouser, { sides: 18 });
    b.tube([[...mix(knee, ankle, 0.8), 0.042], [...ankle, 0.044]], wear.sock, { sides: 12 });
    boot(boots[i], ankle[0], ankle, out, wear);
  }
  return pairs.map((p) => p.ankle);
}

/** The things from the bag, standing on the slats beside the sitter. Each has a `set(progress)`. */
function createThings(material, plate) {
  const make = (build) => { const b = builder(); build(b); const m = new THREE.Mesh(b.geometry(), material); m.visible = false; return m; };
  const S = 0.47; // top of the slats
  const orange = new THREE.Group(), tea = new THREE.Group(), paper = new THREE.Group(), book = new THREE.Group(), hat = new THREE.Group();
  const fruit = make((b) => b.add(new THREE.SphereGeometry(0.043, 18, 14), c("#f08a24"), new THREE.Matrix4().makeTranslation(0, S + 0.043, 0)));
  const peel = make((b) => { for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.018, 0.021, 0.004, 7), c(i % 2 ? "#f6dba8" : "#f08a24"), new THREE.Matrix4().makeTranslation(0.09 + 0.02 * Math.cos(i * 2.2), S + 0.003 + i * 0.002, 0.02 + 0.028 * Math.sin(i * 2.2))); });
  orange.add(fruit, peel);
  const flask = make((b) => { b.add(new THREE.CylinderGeometry(0.041, 0.041, 0.2, 20), c("#c9473a"), new THREE.Matrix4().makeTranslation(0, S + 0.1, 0.13)); b.add(new THREE.CylinderGeometry(0.03, 0.041, 0.035, 20), c("#efe2c4"), new THREE.Matrix4().makeTranslation(0, S + 0.217, 0.13)); b.add(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16), c("#3f4a50"), new THREE.Matrix4().makeTranslation(0, S + 0.245, 0.13)); });
  const cup = make((b) => b.add(new THREE.CylinderGeometry(0.038, 0.03, 0.062, 20, 1, true), c("#efe2c4"), new THREE.Matrix4().makeTranslation(0, S + 0.031, 0)));
  const brew = make((b) => b.add(new THREE.CircleGeometry(0.035, 20).rotateX(-Math.PI / 2), c("#b9722f")));
  brew.position.set(0, S + 0.055, 0);
  tea.add(flask, cup, brew);
  const coffee = new THREE.Group(), paperOne = make((b) => paperCup(b, new THREE.Matrix4().makeTranslation(0, S, 0)));
  coffee.add(paperOne);
  const sheet = make((b) => {
    b.box(0, S + 0.006, 0, 0.21, 0.01, 0.27, c("#f5ecd6"));
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i * 3 + j * 5) % 7 < 2 || (i % 2 && j % 2)) b.box(-0.063 + i * 0.021, S + 0.012, -0.095 + j * 0.021, 0.019, 0.001, 0.019, c("#39424a"));
    for (let i = 0; i < 6; i++) b.box(0, S + 0.012, 0.068 + i * 0.01, 0.16 - (i % 3) * 0.03, 0.001, 0.003, c("#8a8a80"));
    b.tube([[0.03, S + 0.017, 0.1, 0.004], [0.085, S + 0.017, -0.03, 0.004]], c("#e0a32e"), { sides: 6 });
  });
  const letters = make((b) => { for (let i = 0; i < 49; i++) { const x = i % 7, y = (i / 7) | 0; if ((x * 3 + y * 5) % 7 < 2 || (x % 2 && y % 2)) continue; b.box(-0.063 + x * 0.021, S + 0.0125, -0.095 + y * 0.021, 0.009, 0.001, 0.011, c("#5b6f8c")); } });
  paper.add(sheet, letters);
  const covers = make((b) => { b.box(-0.07, S + 0.012, 0, 0.135, 0.02, 0.2, c("#f5ecd6")); b.box(0.07, S + 0.012, 0, 0.135, 0.02, 0.2, c("#f5ecd6")); b.box(0, S + 0.001, 0, 0.292, 0.004, 0.212, c("#3f7f86")); for (let i = 0; i < 9; i++) for (const s of [-0.07, 0.07]) b.box(s, S + 0.0225, -0.075 + i * 0.018, 0.1 - ((i * 5) % 3) * 0.012, 0.001, 0.004, c("#a79f8c")); });
  const leaf = make((b) => b.box(0.068, 0, 0, 0.13, 0.0015, 0.195, c("#fffaf0")));
  leaf.position.set(0, S + 0.024, 0);
  book.add(covers, leaf);
  hat.add(make((b) => { b.add(new THREE.CylinderGeometry(0.15, 0.155, 0.008, 28), c("#dfc48a"), new THREE.Matrix4().makeTranslation(0, S + 0.006, 0)); b.add(new THREE.CylinderGeometry(0.072, 0.09, 0.095, 24), c("#dfc48a"), new THREE.Matrix4().makeTranslation(0, S + 0.055, 0)); b.add(new THREE.CylinderGeometry(0.091, 0.092, 0.024, 24, 1, true), c("#a8483a"), new THREE.Matrix4().makeTranslation(0, S + 0.024, 0)); }));

  const aside = new THREE.Group(), can = createCan(plate), crushed = createCan(plate);
  can.position.set(0, S, 0.02);
  crushed.scale.set(1.12, 0.42, 0.86);
  crushed.position.copy(can.position);
  can.rotation.y = crushed.rotation.y = -0.16;
  aside.add(can, crushed);
  can.visible = crushed.visible = false;

  const WOOL = c("#d8574a"), WOOL_DARK = c("#b5423c"), needles = new THREE.Group(), knitting = new THREE.Group();
  const ball = make((b) => { b.add(new THREE.SphereGeometry(0.05, 18, 12), WOOL, new THREE.Matrix4().makeTranslation(0.15, S + 0.035, 0.03)); for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.0495, 0.0035, 5, 22).rotateX(i * 0.7).rotateY(i * 1.1), WOOL_DARK, new THREE.Matrix4().makeTranslation(0.15, S + 0.035, 0.03)); });
  const scarf = make((b) => { for (let i = 0; i < 24; i++) b.box(0, 0.004, (i + 0.5) * 0.012, 0.15, 0.008, 0.0105, i % 8 < 4 ? WOOL : c("#f2e2bd")); });
  scarf.position.set(-0.02, S + 0.02, -0.02);
  needles.add(make((b) => { b.tube([[-0.12, S + 0.026, -0.025, 0.0035], [0.1, S + 0.036, -0.035, 0.0035]], c("#e0a32e"), { sides: 6 }); b.add(new THREE.SphereGeometry(0.008, 8, 6), c("#24384c"), new THREE.Matrix4().makeTranslation(-0.12, S + 0.026, -0.025)); }),
    make((b) => { b.tube([[0.11, S + 0.03, 0.0, 0.0035], [-0.08, S + 0.042, -0.05, 0.0035]], c("#e0a32e"), { sides: 6 }); b.add(new THREE.SphereGeometry(0.008, 8, 6), c("#24384c"), new THREE.Matrix4().makeTranslation(0.11, S + 0.03, 0.0)); }));
  needles.children.forEach((m) => { m.visible = true; });
  knitting.add(ball, scarf, needles);

  const radio = new THREE.Group(), SHELL = c("#e9dcb8");
  radio.add(make((b) => {
    b.box(0, S + 0.045, 0.02, 0.15, 0.09, 0.045, SHELL);
    b.box(0, S + 0.045, 0.0435, 0.138, 0.078, 0.002, c("#2f7f86"));
    for (let i = 0; i < 7; i++) b.box(-0.034, S + 0.018 + i * 0.009, 0.045, 0.056, 0.004, 0.002, c("#e9dcb8"));
    b.box(0.036, S + 0.064, 0.045, 0.052, 0.018, 0.002, c("#fff6dc"));
    b.box(0.03, S + 0.064, 0.0465, 0.002, 0.018, 0.001, c("#c8452f"));
    for (const x of [0.022, 0.052]) b.add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 16).rotateX(Math.PI / 2), c("#efe2c4"), new THREE.Matrix4().makeTranslation(x, S + 0.034, 0.048));
    b.tube([[0.06, S + 0.09, 0.01, 0.0022], [0.13, S + 0.27, 0.0, 0.0012]], c("#c9cdc6"), { sides: 5 });
    b.tube([[-0.06, S + 0.09, 0.02, 0.004], [-0.05, S + 0.112, 0.02, 0.004], [0.04, S + 0.112, 0.02, 0.004], [0.05, S + 0.09, 0.02, 0.004]], c("#24384c"), { sides: 6 });
  }));

  const wings = new THREE.Group(), bun = new THREE.Group(), pop = new THREE.Group(), slats = (b, z = 0) => { b.translate(0, S, z); return b; };
  // Wings and a burger are got through a bit at a time, and the box stays open till the last of it.
  const dinner = wingsBox(), bits = dinner.bits.map((b) => new THREE.Mesh(slats(b.geometry()), material));
  wings.add(new THREE.Mesh(slats(dinner.card.geometry()), material), ...bits);
  for (const m of wings.children) m.rotation.y = Math.PI; // open towards whoever is eating
  const quarters = [0, 1, 2, 3].map((i) => make((b) => burger(b, new THREE.Matrix4().makeTranslation(0, S + 0.002, 0), 0.6 + (i * Math.PI) / 2, Math.PI / 2)));
  bun.add(make((b) => wrapper(b, new THREE.Matrix4().makeTranslation(0, S, 0))), ...quarters);
  const popOne = make((b) => popCan(b));
  popOne.position.y = S;
  popOne.rotation.y = -0.2;
  pop.add(popOne);
  // A bag of crisps leans open, a bar and a lolly lie on what they came in, and a cup of tea goes down as it is drunk.
  const lying = (rise) => new THREE.Matrix4().makeTranslation(0, S + rise, 0), one = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; }, many = (n, build) => Array.from({ length: n }, (_, i) => make((b) => build(b, i)));
  const crisps = one(make((b) => crispBag(b, lying(0.002).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.16, 0.3, 0))), { open: true }))), bars = many(4, (b, i) => chocolate(b, lying(0.002).multiply(new THREE.Matrix4().makeRotationY(-0.25)), { left: 6 - i })), choc = one(...bars), ices = many(5, (b, i) => lolly(b, lying(0.014).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.35))).multiply(new THREE.Matrix4().makeTranslation(0, -0.07, 0)), { left: 1 - i / 5 })), paper1 = make((b) => b.add(new THREE.BoxGeometry(0.07, 0.002, 0.11), c("#f6e9c8"), lying(0.002).multiply(new THREE.Matrix4().makeRotationY(0.35)))), ice = one(paper1, ...ices);
  const cupOne = make((b) => cuppa(b, new THREE.Matrix4(), 0)), teaIn = make((b) => b.add(new THREE.CircleGeometry(0.034, 20).rotateX(-Math.PI / 2), c("#b9722f"))), cup1 = one(cupOne, teaIn);
  cupOne.position.y = S;
  const served = Object.fromEntries(SERVED.map((kind) => { const m = make((b) => b.box(0, 0, 0, 0.001, 0.001, 0.001, PAINT)); m.position.y = S; return [kind, one(m)]; }));
  const all = { ...served, wings, burger: bun, pop, crisps, choc, lolly: ice, cuppa: cup1, orange, tea, coffee, knitting, radio, crossword: paper, chapter: book, doze: hat }, group = new THREE.Group();
  for (const g of Object.values(all)) { group.add(g); g.children.forEach((m) => { m.visible = true; }); g.visible = false; }
  const step = letters.geometry.attributes.position.count;
  return {
    group, aside, onLap: false, level: null,
    /** The can stands by itself, beside whatever else is out. `level` is what is left in it, 0 when it is crushed. */
    can(level) { this.level = level; can.visible = !!level; crushed.visible = level === 0; },
    /** Where a thing is, in the sitter's frame. */
    anchor(kind) { if (!["lager", "tea", "coffee", "orange", "wings", "burger", "pop", "crisps", "choc", "lolly", "cuppa", ...SERVED].includes(kind)) return new THREE.Vector3(0, S + 0.02, 0).applyEuler(group.rotation).add(group.position); return kind === "lager" ? can.position.clone().applyEuler(aside.rotation).add(aside.position) : ({ tea: cup, coffee: paperOne, orange: fruit, wings, burger: bun, pop, crisps, choc, lolly: ice, cuppa: cup1, ...served }[kind]).position.clone().add(new THREE.Vector3(kind === "orange" ? 0.09 : 0, S, 0)).add(group.position); },
    /** How far round the can stands. */
    get turned() { return aside.rotation.y + can.rotation.y; },
    /** Takes a drink off the bench while a hand has it. */
    hold(kind, on) { if (kind === "lager") aside.visible = !on; if (kind === "tea") cup.visible = brew.visible = !on; if (kind === "coffee") paperOne.visible = !on; if (kind === "pop") popOne.visible = !on; if (kind === "cuppa") cup1.visible = !on; if (served[kind] && kind !== "nuts") served[kind].children[0].visible = !on; if (kind === "choc") choc.visible = !on; if (kind === "lolly") for (const m of ices) m.visible = !on && m === ices.now; },
    /** Where a hot drink steams from, in the sitter's frame, or nothing if there is none standing there. */
    get steams() { return this.kind === "tea" && cup.visible ? this.anchor("tea").add(new THREE.Vector3(0, 0.06, 0)) : this.kind === "cuppa" && cup1.visible ? this.anchor("cuppa").add(new THREE.Vector3(0, CUPPA.full, 0)) : this.kind === "coffee" && paperOne.visible ? this.anchor("coffee").add(new THREE.Vector3(...RIM.lip)) : null; },
    /** Moves the flask away from the cup, as when one is on a knee and the other on the slats. */
    stand(x, y, z) { flask.position.set(x, y, z); },
    show(kind, progress = 0) {
      this.onLap = kind === "chapter" || kind === "crossword" || kind === "knitting";
      for (const [k, g] of Object.entries(all)) g.visible = k === kind;
      this.kind = kind;
      if (kind === "orange") { fruit.scale.setScalar(1); fruit.visible = progress < 0.97; peel.visible = progress > 0.12; }
      if (kind === "wings") bits.forEach((m, i) => { m.visible = bits.length - i > progress * (bits.length + 1); });
      if (kind === "burger") quarters.forEach((m, i) => { m.visible = progress * 4 < i + 0.6; });
      if (served[kind]) { const [m] = served[kind].children; m.geometry = takenOut(kind, 1 - progress); m.visible = true; }
      if (kind === "choc") bars.forEach((m, i) => { m.visible = i === Math.min(3, Math.floor(progress * 4)); });
      if (kind === "lolly") { ices.now = ices[Math.min(4, Math.floor(progress * 5))]; for (const m of ices) m.visible = m === ices.now; }
      if (kind === "cuppa") { const k = CUPPA.full * (1 - 0.9 * progress); teaIn.position.y = S + k; teaIn.scale.setScalar(0.74 + 0.26 * (k / CUPPA.full)); teaIn.visible = progress < 0.97; }
      if (kind === "tea") { brew.position.y = S + 0.055 - 0.045 * progress; brew.visible = progress < 0.97; }
      if (kind === "knitting") { scarf.scale.z = 0.08 + progress; ball.scale.setScalar(1); ball.visible = progress < 0.96; needles.rotation.y = Math.sin(progress * 240) * 0.05; }
      if (kind === "crossword") letters.geometry.setDrawRange(0, Math.floor((step / 36) * progress) * 36);
      if (kind === "chapter") leaf.rotation.z = ((progress * 9) % 1) * Math.PI;
    },
  };
}

const SMALL = 2048, SMALL_REACH = 7;

export function createSeats(world, plate) {
  const place = (seat) => new THREE.Matrix4().compose(new THREE.Vector3(seat.x, footing(world, seat), -seat.y),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(seat.f * Math.PI) / 180), new THREE.Vector3(1, 1, 1));
  const parts = benchMakes(), group = new THREE.Group(), slots = new Map(), meshes = {};
  for (const [kind, b] of Object.entries(parts)) {
    const seats = world.seats.filter((s) => makeOf(s) === kind);
    if (!seats.length) continue;
    const mesh = new THREE.InstancedMesh(b.geometry(), solidMaterial(plate, { near: true, settles: true, marks: GRAIN, soaks: true, edge: EDGES[kind] }), seats.length);
    mesh.geometry.setAttribute("soaked", new THREE.InstancedBufferAttribute(new Float32Array(seats.length), 1));
    mesh.frustumCulled = false;
    seats.forEach((s, i) => { mesh.setMatrixAt(i, place(s)); slots.set(s, [mesh, i]); });
    group.add(mesh);
    meshes[kind] = mesh;
  }

  const sitterMaterial = solidMaterial(plate, { near: true, marks: CLOTH });
  const body = builder(), boots = [builder(), builder()], ankles = legs(body, MINE, boots);
  const sitter = new THREE.Group(), legMesh = new THREE.Mesh(body.geometry(), sitterMaterial), things = createThings(sitterMaterial, plate), hands = createHands(sitterMaterial, plate, things);
  const feet = boots.map((b, i) => { const m = new THREE.Mesh(b.geometry().translate(...ankles[i].map((k) => -k)), sitterMaterial); m.position.set(...ankles[i]); return m; }), box = createBox(plate);
  sitter.add(legMesh, ...feet, things.group, things.aside, hands.group, box.group);
  sitter.visible = false;
  const walker = new THREE.Group(), EYES = [0, 1.26, 0.5]; // whoever is on foot, and where their eyes are from the hands
  group.add(sitter, walker);

  // The bench and sitter are too small for the scan, so their own shadow is drawn from the sun into a small depth map.
  const target = new THREE.WebGLRenderTarget(SMALL, SMALL, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(SMALL, SMALL, THREE.UnsignedIntType) });
  target.depthTexture.minFilter = target.depthTexture.magFilter = THREE.LinearFilter;
  target.depthTexture.compareFunction = THREE.GreaterEqualCompare;
  plate.uSmall.value = target.depthTexture;
  const eye = new THREE.OrthographicCamera(-SMALL_REACH * 0.4, SMALL_REACH * 0.4, SMALL_REACH * 0.4, -SMALL_REACH * 0.4, 0.1, 40);
  const depthOnly = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const smallScene = new THREE.Scene();
  let hero = null, heroBench = null, model = null;
  const shake = new THREE.Vector3();

  function sharpen(seat) {
    if (hero === seat) return;
    hero = seat;
    const own = seat.of ?? seat, [mesh] = slots.get(own);
    heroBench = new THREE.Mesh(mesh.geometry, depthOnly);
    heroBench.matrixAutoUpdate = false;
    heroBench.matrix.copy(place(own));
  }

  return {
    group, sitter, things, hands, place, box,
    /** The benches within `reach` metres of (x, y), each on its own. */
    standing: (x, y, reach) => [...slots].filter(([s]) => Math.hypot(s.x - x, s.y - y) < reach).map(([s, [mesh]]) => { const m = new THREE.Mesh(mesh.geometry); m.matrixWorld.copy(place(s)); return m; }),
    /** How wet each bench is, by its number: from 0 to 1, or as much below nothing when it is frost. */
    soak(wet) {
      for (const [seat, [mesh, i]] of slots) mesh.geometry.attributes.soaked.setX(i, wet[world.seats.indexOf(seat)]);
      for (const mesh of Object.values(meshes)) mesh.geometry.attributes.soaked.needsUpdate = true;
    },
    /** Shakes the hands, and whatever is on the lap, by `much` of a shiver. */
    shiver(much) { shake.set(0.0032 * much, 0.0018 * much, 0); hands.group.position.copy(shake); },
    /** Taps the boot that a robin would not choose, `lift` from 0 to 1. */
    tap(lift, end) { feet.forEach((f, i) => { f.rotation.x = i === (end > 0 ? 1 : 0) ? -0.16 * lift : 0; }); },
    /** Puts the sitter on a seat; `end` is -1 or 1, and may be anything between while shuffling. */
    sit(seat, end) {
      sitter.visible = !!seat;
      if (hands.afoot) { hands.afoot = false; sitter.add(hands.group); }
      if (!seat) return;
      const m = place(seat), offset = new THREE.Matrix4().makeTranslation(end * END, 0, 0);
      sitter.matrixAutoUpdate = false;
      sitter.matrix.multiplyMatrices(m, offset);
      if (!hands.drinking) hands.side = (armed(seat) ? 1 : -1) * (Math.sign(end) || 1);
      legMesh.visible = feet[0].visible = feet[1].visible = seat.kind !== "table";
      const lap = things.onLap, table = seat.kind === "table", arm = armed(seat) && !lap;
      // A cup goes on the arm of the bench; anything to read goes across the knees.
      const beside = !arm && !table && !lap && things.kind === "radio", out = Math.sign(end);
      things.group.position.set(...(beside ? [-Math.sign(end) * 0.34, 0, seat.make === "plank" ? -0.17 : -0.06] : [arm ? Math.sign(end) * (0.82 - END) : table ? -0.1 : lap ? 0 : 0.12, table ? 0.29 : arm ? 0.211 : lap ? 0.135 : 0.1, table ? -0.5 : arm ? -0.11 : lap ? -0.3 : -0.27]));
      // The can has the front of the arm, or the slats on the empty side, or its own corner of the table.
      // A box or a wrapper is too wide for one knee or for the arm of a bench, and stands on both knees.
      if (!table && (things.kind === "wings" || things.kind === "burger")) things.group.position.set(0, 0.13, -0.3);
      // What lies flat goes on top of the knee, where anything that stands is steadied by sinking into the cloth.
      if (!table && !arm && ["choc", "lolly", "nuts", "roll", "cake"].includes(things.kind)) things.group.position.y = 0.134;
      if (lap) things.group.position.add(shake);
      things.aside.position.set(...(table ? [hands.side * 0.22, 0.29, -0.44] : armed(seat) ? [out * (0.82 - END), 0.211, -0.235] : [-out * (things.kind === "radio" ? 0.52 : 0.34), 0, seat.make === "plank" ? -0.18 : -0.08]));
      things.aside.rotation.y = -0.17 * Math.sign(things.aside.position.x);
      const [along, ahead, up] = speakerSpot({ back: armed(seat), table }, out);
      box.group.position.set(along - end * END, up, ahead);
      box.group.rotation.y = Math.atan2(-box.group.position.x, 0.12 - ahead) + 0.42 * Math.sign(box.group.position.x);
      things.group.rotation.x = lap && !table ? 0.3 : 0;
      if (arm || table) things.stand(0, 0, 0);
      else things.stand(-Math.sign(end) * 0.36 - 0.12, -0.1, 0.06);
      sharpen(seat);
    },
    /** Gives the hands to somebody on foot, whose eyes are at `at` and look `yaw` and `pitch` degrees, until `sit` is next called. */
    carry(at, yaw, pitch) {
      hands.afoot = true;
      walker.add(hands.group);
      walker.rotation.set((0.6 * pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, "YXZ");
      walker.position.set(...EYES).applyEuler(walker.rotation).negate().add(at);
    },
    /** Takes the sharp shadow to the bench nearest to somebody on foot, where it fades in. True when it has just come to another. */
    pass(x, y, dt) {
      const far = (s) => Math.hypot(s.x - x, s.y - y), own = hero && (hero.of ?? hero);
      let best = own;
      for (const s of slots.keys()) if (!best || far(s) < far(best) - (best === own ? 0.6 : 0)) best = s;
      const { uSmallOn } = plate, moves = best !== own;
      uSmallOn.value = Math.min(1, Math.max(0, uSmallOn.value + (moves ? -3 : 3) * dt));
      if (!moves || uSmallOn.value > 0) return false;
      sharpen(best);
      return true;
    },
    /** The bench it is drawn round. */
    get sharp() { return hero; },
    /** Enlarges the benches so they can be picked out from above. */
    enlarge(k) {
      this.size = k;
      for (const [seat, [mesh, i]] of slots) mesh.setMatrixAt(i, place(seat).scale(new THREE.Vector3(k, k, k)));
      for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
    },
    /** The sitter's eyes, a little behind where they would be so that knees and boots are in the picture. */
    eye(seat, end) {
      const f = (seat.f * Math.PI) / 180, back = 0.5, right = [Math.cos(f), Math.sin(f)], ahead = [Math.sin(f), Math.cos(f)];
      const x = seat.x + right[0] * end * END - ahead[0] * back, y = seat.y - right[1] * end * END - ahead[1] * back;
      return new THREE.Vector3(x, footing(world, seat) + 1.32, -y);
    },
    /** Gives the sharp shadow to something else, standing at `at`, where nobody sits. */
    pose(object, at) { model = { object, at }; },
    /** Has the map there before a shadow is drawn in it: whatever looks at one that is not is not drawn itself. */
    ready(renderer) { renderer.initRenderTarget(target); },
    /** `near` is anybody else close enough to need as sharp a shadow. */
    drawSmall(renderer, sun, near, afoot = false) {
      if (!model && (!hero || (!sitter.visible && !afoot))) return;
      const mid = model?.at ?? new THREE.Vector3(hero.x, footing(world, hero) + 0.4, -hero.y);
      eye.position.copy(mid).addScaledVector(sun, 20);
      eye.lookAt(mid);
      eye.updateMatrixWorld();
      plate.uSmallMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      const parent = sitter.parent, posed = model?.object.parent;
      smallScene.overrideMaterial = depthOnly;
      const home = near.parent;
      smallScene.add(...(model ? [model.object] : [heroBench, sitter, near]));
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(smallScene, eye);
      renderer.setRenderTarget(before);
      if (model) return void posed.add(model.object);
      parent.add(sitter);
      home.add(near);
    },
    /** What is not in the scene, and so is not found there when that is taken down. */
    dispose() { target.dispose(); target.depthTexture.dispose(); depthOnly.dispose(); },
  };
}
