import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";

const v3 = (...p) => new THREE.Vector3(...p), data = (r = 0, g = 0, b = 0) => new THREE.Color(r, g, b);
// What a triangle belongs to, kept in place of the ground's height. The colours are painted by the shader, part by part.
const BODY = 1, FOLDED = 2, HEAD = 3, BILL = 4, EYE = 5, LEG = 6, TAIL = 7, WING = 8, PRIMARY = 9, COVERT = 10, RING = 11, THIGH = 12, GLINT = 13;

// Birds are built facing -z, with their feet on the origin, in metres at life size.

/** A closed skin over rings [x, y, z, half width, half height], smoothed between them, each ring square to the way it runs. */
function skin(b, rings, code, { sides = 18, smooth = 3, tint = data() } = {}) {
  const at = (i) => rings[Math.max(0, Math.min(rings.length - 1, i))], fine = [];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < smooth; k++) {
    const t = k / smooth, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    fine.push(q.map((_, j) => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t ** 3)));
  }
  fine.push(at(rings.length));
  const points = fine.map((f, i) => {
    const a = fine[Math.max(0, i - 1)], c = fine[Math.min(fine.length - 1, i + 1)], along = v3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(), side = v3(1, 0, 0).addScaledVector(along, -along.x).normalize(), up = v3().crossVectors(side, along);
    if (up.y < 0) up.negate();
    return Array.from({ length: sides }, (_, k) => { const t = (k / sides) * Math.PI * 2; return v3(f[0], f[1], f[2]).addScaledVector(side, Math.cos(t) * Math.max(0, f[3])).addScaledVector(up, Math.sin(t) * Math.max(0, f[4])); });
  });
  const middle = (i) => points[i].reduce((m, p) => m.add(p), v3()).divideScalar(sides), normal = (i, k) => {
    const n = v3().crossVectors(v3().subVectors(points[i][(k + 1) % sides], points[i][(k + sides - 1) % sides]), v3().subVectors(points[Math.min(points.length - 1, i + 1)][k], points[Math.max(0, i - 1)][k]));
    if (n.dot(v3().subVectors(points[i][k], middle(i))) < 0) n.negate();
    return (n.lengthSq() < 1e-16 ? v3().subVectors(points[i][k], middle(i)) : n).normalize().toArray();
  };
  const normals = points.map((_, i) => points[i].map((_, k) => normal(i, k)));
  for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides, [p, q, r, s] = [[i, k], [i, l], [i + 1, l], [i + 1, k]], P = ([m, n]) => points[m][n].toArray(), N = ([m, n]) => normals[m][n];
    b.tri(P(p), P(q), P(r), tint, code, N(p), N(q), N(r));
    b.tri(P(p), P(r), P(s), tint, code, N(p), N(r), N(s));
  }
  for (const i of [0, points.length - 1]) { const m = middle(i), way = v3().subVectors(m, middle(i ? i - 1 : 1)).normalize().toArray(); for (let k = 0; k < sides; k++) b.tri(points[i][k].toArray(), points[i][(k + 1) % sides].toArray(), m.toArray(), tint, code, way, way, way); }
}

/** One flat feather lying in the plane of the wing; `turn` is 0 for straight back and 1.57 for straight out. Its tint holds how far along, how far across and which it is. */
function feather(b, code, { x, y = 0, z, turn, long, wide, which = 0, point = 0.5, side = 1 }) {
  const out = [Math.sin(turn) * side, Math.cos(turn)], across = [Math.cos(turn) * side, -Math.sin(turn)], up = [0, 1, 0];
  const at = (u, v) => [x + out[0] * u * long + across[0] * v * wide, y, z + out[1] * u * long + across[1] * v * wide];
  const width = (u) => (u < 0.75 ? 0.36 + 0.14 * Math.min(1, u * 2.5) : 0.5 * Math.sqrt(Math.max(0, 1 - ((u - 0.75) / 0.25) ** (2 / (point + 0.5)))));
  const steps = [0, 0.3, 0.6, 0.75, 0.84, 0.91, 0.96, 1];
  for (let i = 0; i + 1 < steps.length; i++) {
    const [u, w] = [steps[i], steps[i + 1]], [p, q] = [width(u), width(w)], tone = (s, v) => data(s, v + 0.5, which / 16);
    const tri = (a, c, d) => { b.tri(at(...a), at(...c), at(...d), tone((a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3), code, up, up, up); };
    tri([u, -p], [u, 0], [w, 0]); tri([u, -p], [w, 0], [w, -q]); tri([u, 0], [u, p], [w, q]); tri([u, 0], [w, q], [w, 0]);
  }
}

/** An open wing in two parts that hinge at the wrist, made of the feathers it has: the inner part trails back, the outer spreads into fingers. */
function openWing(s, { inner, hand, chord, primary, fingers, wide, point }) {
  const near = builder(), far = builder(), n = Math.round(inner / (wide * 0.62));
  for (let i = 0; i <= n; i++) feather(near, WING, { x: s * (inner * i) / n, y: -0.0008 * i, z: 0, turn: 0.05 + (0.22 * i) / n, long: chord * (0.94 + 0.06 * Math.sin((i / n) * 3)), wide: wide * 1.25, which: i, point: 0.7, side: s });
  for (let i = 0; i < fingers; i++) { const k = i / (fingers - 1), turn = 0.3 + 1.18 * k ** 0.9; feather(far, PRIMARY, { x: s * hand * k, y: 0.0008 * i, z: 0.004 - 0.01 * k, turn, long: primary * (0.82 + 0.33 * Math.sin(k * 2.3)), wide: wide * (1.25 - 0.35 * k), which: i, point, side: s }); }
  // The arm and the small feathers over it, thicker at the front edge.
  skin(near, [[-s * 0.01, 0, 0.012, chord * 0.2, 0.012].map((q) => q), [s * inner * 0.5, 0.003, 0.004, chord * 0.2, 0.009], [s * inner, 0.002, 0, chord * 0.17, 0.007]].map(([x, y, z, w, h]) => [x, y, z + w * 0.55, w, h]), COVERT, { sides: 12, smooth: 2 });
  skin(far, [[0, 0.002, 0, chord * 0.17, 0.007], [s * hand * 0.6, 0.002, -0.004, chord * 0.12, 0.005], [s * hand * 1.25, 0.002, 0.006, chord * 0.05, 0.003]].map(([x, y, z, w, h]) => [x, y, z + w * 0.55, w, h]), COVERT, { sides: 12, smooth: 2 });
  return { near, far };
}

function foot(b, s, { hip, thigh, tarsus, toe, shank }) {
  skin(b, [[0, 0.012, 0.004, thigh, thigh * 1.15], [0, -hip * 0.2, 0.006, thigh * 0.86, thigh * 0.95], [0, -hip * 0.42, 0.012, thigh * 0.42, thigh * 0.45], [0, -hip + shank, 0.014, tarsus * 1.3, tarsus * 1.3]], THIGH, { sides: 10, smooth: 2 });
  b.tube([[0, -hip + shank * 1.02, 0.014, tarsus * 1.15], [0, -hip + shank * 0.4, 0.004, tarsus], [0, -hip + tarsus, 0, tarsus * 1.1]], data(), { sides: 7, ground: LEG });
  for (const a of [-0.42, 0, 0.42]) { const l = toe * (a ? 0.85 : 1), [x, z] = [Math.sin(a) * l, -Math.cos(a) * l]; b.tube([[0, -hip + tarsus, 0, tarsus], [x * 0.55, -hip + tarsus * 1.3, z * 0.55, tarsus * 0.85], [x, -hip + tarsus * 0.4, z, tarsus * 0.3]], data(), { sides: 6, ground: LEG }); }
  b.tube([[0, -hip + tarsus, 0, tarsus], [0, -hip + tarsus * 0.6, toe * 0.62, tarsus * 0.35]], data(), { sides: 6, ground: LEG });
  b.tube([[0, -hip + shank * 0.72, 0.0095, tarsus * 1.75], [0, -hip + shank * 0.42, 0.0045, tarsus * 1.75]], data(), { sides: 9, ground: RING });
}
function eyes(b, x, y, z, r) {
  for (const s of [-1, 1]) {
    b.add(new THREE.SphereGeometry(1, 10, 8), data(), new THREE.Matrix4().compose(v3(s * x, y, z), new THREE.Quaternion(), v3(r * 0.5, r, r)), EYE);
    b.add(new THREE.SphereGeometry(1, 6, 5), data(), new THREE.Matrix4().compose(v3(s * (x + r * 0.42), y + r * 0.35, z - r * 0.3), new THREE.Quaternion(), v3(r * 0.25, r * 0.3, r * 0.3)), GLINT);
  }
}

const SHAPES = {
  crow: {
    body: [[0, 0.034, -0.128, 0.022, 0.022], [0, 0.022, -0.105, 0.043, 0.044], [0, 0.002, -0.066, 0.056, 0.06], [0, -0.006, -0.01, 0.06, 0.063], [0, 0, 0.05, 0.051, 0.05], [0, 0.01, 0.1, 0.033, 0.03], [0, 0.017, 0.14, 0.018, 0.013]],
    wing: [[0.036, 0.022, -0.1, 0.006, 0.014], [0.053, 0.016, -0.074, 0.011, 0.036], [0.06, 0.011, -0.02, 0.012, 0.047], [0.056, 0.012, 0.045, 0.011, 0.041], [0.038, 0.02, 0.11, 0.009, 0.026], [0.02, 0.026, 0.168, 0.005, 0.013], [0.012, 0.027, 0.206, 0.002, 0.004]],
    head: [[0, -0.045, 0.03, 0.044, 0.042], [0, -0.012, 0.012, 0.0425, 0.044], [0, 0.02, -0.003, 0.036, 0.038], [0, 0.044, -0.019, 0.0325, 0.0335], [0, 0.0545, -0.041, 0.0295, 0.0275], [0, 0.053, -0.061, 0.021, 0.0205], [0, 0.05, -0.075, 0.011, 0.013]],
    bill: [[0, 0.054, -0.062, 0.0105, 0.0125], [0, 0.0535, -0.082, 0.009, 0.0105], [0, 0.0505, -0.104, 0.0065, 0.008], [0, 0.0455, -0.12, 0.0035, 0.0045], [0, 0.041, -0.127, 0.0008, 0.001]],
    jaw: [[0, 0.043, -0.062, 0.0085, 0.006], [0, 0.0425, -0.086, 0.007, 0.005], [0, 0.0415, -0.108, 0.0042, 0.0032], [0, 0.0405, -0.12, 0.001, 0.001]],
    eye: [0.0265, 0.0605, -0.0455, 0.0052], neck: [0, 0.036, -0.092], at: 0.172, hipAt: [0.03, 0.115, 0.012], tip: [0, 0.043, -0.118], gape: [0, 0.046, -0.06],
    foot: { hip: 0.115, thigh: 0.026, tarsus: 0.0046, toe: 0.042, shank: 0.062 }, pitch: 0.42,
    tail: { root: [0, 0.014, 0.115], long: 0.175, wide: 0.034, feathers: 7, fan: 0.05, round: 0.9 }, open: { inner: 0.17, hand: 0.105, chord: 0.17, primary: 0.235, fingers: 9, wide: 0.043, point: 0.35 }, shoulder: [0.04, 0.036, -0.075], size: 1.12,
  },
  magpie: {
    body: [[0, 0.028, -0.092, 0.017, 0.017], [0, 0.018, -0.075, 0.033, 0.034], [0, 0.001, -0.046, 0.044, 0.047], [0, -0.005, -0.004, 0.0465, 0.049], [0, 0, 0.038, 0.038, 0.037], [0, 0.009, 0.074, 0.023, 0.021], [0, 0.013, 0.1, 0.012, 0.009]],
    wing: [[0.028, 0.018, -0.072, 0.005, 0.01], [0.041, 0.013, -0.052, 0.009, 0.027], [0.0465, 0.008, -0.012, 0.01, 0.035], [0.042, 0.009, 0.034, 0.009, 0.029], [0.027, 0.016, 0.078, 0.006, 0.016], [0.014, 0.02, 0.112, 0.002, 0.004]],
    head: [[0, -0.034, 0.024, 0.034, 0.032], [0, -0.008, 0.009, 0.033, 0.034], [0, 0.017, -0.003, 0.0275, 0.029], [0, 0.035, -0.0145, 0.025, 0.0255], [0, 0.0425, -0.031, 0.0225, 0.021], [0, 0.041, -0.046, 0.0155, 0.015], [0, 0.039, -0.057, 0.008, 0.009]],
    bill: [[0, 0.042, -0.048, 0.0072, 0.0082], [0, 0.0415, -0.064, 0.006, 0.0068], [0, 0.0385, -0.08, 0.004, 0.0047], [0, 0.035, -0.089, 0.0006, 0.0008]],
    jaw: [[0, 0.0345, -0.048, 0.006, 0.004], [0, 0.034, -0.066, 0.0046, 0.0032], [0, 0.0335, -0.083, 0.0008, 0.0008]],
    eye: [0.0203, 0.047, -0.0345, 0.0042], neck: [0, 0.03, -0.068], at: 0.133, hipAt: [0.023, 0.092, 0.006], tip: [0, 0.034, -0.082], gape: [0, 0.036, -0.046],
    foot: { hip: 0.092, thigh: 0.019, tarsus: 0.0034, toe: 0.031, shank: 0.052 }, pitch: 0.34,
    tail: { root: [0, 0.011, 0.082], long: 0.245, wide: 0.026, feathers: 9, fan: 0.035, round: 0.42 }, open: { inner: 0.105, hand: 0.07, chord: 0.125, primary: 0.135, fingers: 9, wide: 0.033, point: 0.8 }, shoulder: [0.03, 0.028, -0.052], size: 1.15,
  },
  robin: {
    body: [[0, 0.019, -0.041, 0.012, 0.012], [0, 0.013, -0.036, 0.021, 0.022], [0, 0, -0.022, 0.0285, 0.0315], [0, -0.004, 0.001, 0.0295, 0.0315], [0, 0.0005, 0.022, 0.0225, 0.0225], [0, 0.006, 0.039, 0.0125, 0.0115], [0, 0.008, 0.05, 0.006, 0.0045]],
    wing: [[0.018, 0.012, -0.033, 0.003, 0.005], [0.026, 0.008, -0.022, 0.006, 0.0155], [0.0292, 0.003, 0, 0.006, 0.019], [0.0245, 0.004, 0.022, 0.0052, 0.015], [0.0145, 0.0085, 0.044, 0.0032, 0.0075], [0.009, 0.01, 0.058, 0.001, 0.002]],
    head: [[0, -0.02, 0.012, 0.0215, 0.02], [0, -0.004, 0.005, 0.0225, 0.0225], [0, 0.0105, -0.001, 0.0208, 0.0212], [0, 0.0215, -0.0085, 0.0188, 0.0183], [0, 0.0245, -0.0195, 0.0148, 0.0138], [0, 0.0225, -0.0275, 0.0085, 0.008], [0, 0.0215, -0.032, 0.0036, 0.0035]],
    bill: [[0, 0.023, -0.0275, 0.0027, 0.0025], [0, 0.0225, -0.0355, 0.0017, 0.0016], [0, 0.0212, -0.0435, 0.0004, 0.0004]],
    jaw: [[0, 0.0203, -0.0275, 0.0023, 0.0014], [0, 0.0203, -0.036, 0.0013, 0.0009], [0, 0.0204, -0.0425, 0.0003, 0.0003]],
    eye: [0.0153, 0.0262, -0.0168, 0.0036], neck: [0, 0.02, -0.022], at: 0.066, hipAt: [0.0125, 0.045, 0.002], tip: [0, 0.0205, -0.042], gape: [0, 0.021, -0.027],
    foot: { hip: 0.045, thigh: 0.0098, tarsus: 0.0014, toe: 0.014, shank: 0.0285 }, pitch: 0.36,
    tail: { root: [0, 0.006, 0.04], long: 0.06, wide: 0.0115, feathers: 6, fan: 0.012, round: 0.95 }, open: { inner: 0.05, hand: 0.032, chord: 0.052, primary: 0.06, fingers: 8, wide: 0.0155, point: 0.8 }, shoulder: [0.018, 0.018, -0.022], size: 1.4,
  },
};
export const KINDS = Object.keys(SHAPES), SIZE = Object.fromEntries(KINDS.map((k) => [k, SHAPES[k].size]));

const HEADER = /* glsl */ `
  uniform vec4 uMark; // which oddity it has, whether it is one of this year's, and two spare
  uniform vec4 uRing; // a ring on its leg, if the last is not nought
  bool part(float code) { return abs(vBase - code) < 0.5; }
  float edge(float x) { float w = max(fwidth(x), 1e-5); return smoothstep(-w, w, x); }`;
const COMMON = /* glsl */ `
  float close = 1.0 - smoothstep(4.0, 14.0, d);
  bool feathered = part(8.0) || part(9.0) || part(7.0);
  float quill = feathered ? step(abs(vTint.g - 0.5), 0.045) * close : 0.0, rim = feathered ? step(0.86, abs(vTint.g - 0.5) * 2.0) * close : 0.0;`;
const PAINT = {
  crow: /* glsl */ `
    vec3 coal = vec3(0.23, 0.27, 0.335), sheen = vec3(0.345, 0.42, 0.525), pale = vec3(0.93, 0.92, 0.88);
    paper = coal;
    if (part(1.0) || part(3.0) || part(12.0)) {
      // Small overlapping feathers, which show only where the light runs along the back.
      vec2 q = vec2(atan(vLocal.x, vLocal.y) * 3.2, vLocal.z * 52.0 + vLocal.y * (part(3.0) ? -52.0 : 0.0)); q.x += 0.5 * mod(floor(q.y), 2.0);
      float scale = step(0.62, length(vec2(fract(q.x) - 0.5, fract(q.y) * 0.8)));
      paper = mix(coal, sheen, scale * close * step(0.1, n.y));
      if (part(3.0) && uMark.x > 1.5 && uMark.x < 2.5) paper = mix(paper, pale, edge(0.0205 - length((vLocal - vec3(0.0, 0.026, -0.043)) * vec3(0.8, 1.0, 0.8))));
      if (part(3.0) && uMark.x > 3.5 && uMark.x < 4.5) paper = mix(paper, vec3(0.56, 0.6, 0.63), edge(vLocal.z + 0.026 + 0.004 * sin(vLocal.x * 400.0)) * edge(0.052 - vLocal.y));
    }
    if (part(2.0)) {
      // A folded wing: small feathers at the shoulder, then the long ones lying along it.
      float along = vLocal.z + 0.1, up = (vLocal.y - 0.012) / 0.047, row = along * 34.0 + up * 0.7;
      float line = along < 0.105 ? step(0.8, fract(row)) : step(0.74, fract(up * 4.2 - along * 9.0));
      paper = mix(coal, sheen, line * mix(0.35, 1.0, close));
      if (uMark.y > 0.5) paper = mix(paper, vec3(0.45, 0.39, 0.34), 0.75);
      if (uMark.x > 0.5 && uMark.x < 1.5) paper = mix(paper, pale, edge(0.09 - abs(up + 0.42 + (along - 0.1) * 0.6)) * edge(along - 0.105) * step(0.0, vLocal.x));
    }
    if (part(7.0)) { paper = mix(coal, sheen, max(rim, quill * 0.6)); if (uMark.x > 5.5 && uMark.x < 6.5 && abs(vTint.b * 16.0 - 5.0) < 0.5) paper = pale; }
    if (part(8.0) || part(9.0)) {
      paper = mix(coal, sheen, max(rim, quill * 0.5));
      if (uMark.y > 0.5) paper = mix(paper, vec3(0.45, 0.39, 0.34), 0.7);
      if (uMark.x > 0.5 && uMark.x < 1.5 && vLocal.x > 0.0 && part(8.0) && abs(vTint.b * 16.0 - 4.0) < 0.6) paper = pale;
    }
    if (part(10.0)) paper = mix(coal, sheen, step(0.72, fract(vLocal.z * 60.0)) * close);
    if (part(4.0)) paper = mix(vec3(0.24, 0.27, 0.31), vec3(0.43, 0.47, 0.5), step(0.55, n.y) * close);
    if (part(4.0) && uMark.x > 4.5 && uMark.x < 5.5) paper = mix(paper, vec3(0.72, 0.68, 0.62), edge(vLocal.z + 0.083));
    if (part(6.0)) paper = vec3(0.27, 0.29, 0.33);
    if (part(5.0)) paper = vec3(0.1, 0.11, 0.13);`,
  magpie: /* glsl */ `
    vec3 coal = vec3(0.165, 0.2, 0.27), white = vec3(0.985, 0.97, 0.93), blue = vec3(0.16, 0.42, 0.68), green = vec3(0.17, 0.47, 0.42), plum = vec3(0.42, 0.29, 0.5);
    paper = coal;
    if (part(1.0)) {
      float belly = edge(0.004 - vLocal.y + 0.004 * sin(vLocal.z * 160.0) - 0.2 * max(0.0, vLocal.z - 0.05)) * edge(vLocal.z + 0.04 + 0.12 * vLocal.y) * edge(0.066 - vLocal.z);
      float saddle = edge(vLocal.y - 0.024) * edge(abs(vLocal.x) - 0.021 - 0.12 * abs(vLocal.z)) * edge(0.03 - vLocal.z) * edge(vLocal.z + 0.052);
      paper = mix(coal, white, max(belly, saddle));
    }
    if (part(12.0)) paper = mix(coal, white, edge(vLocal.y + 0.012));
    if (part(2.0)) {
      // White at the shoulder, then black, then a long blue panel with a black tip.
      float along = vLocal.z + 0.072, up = (vLocal.y - 0.01) / 0.035;
      float patch_ = edge(up - 0.1 + (along - 0.035) * 9.0 * step(0.035, along)) * edge(0.074 - along) * edge(along - 0.006);
      float panel = edge(along - 0.05 - 0.02 * up) * edge(0.142 - along) * edge(0.42 - up + along * 1.5);
      paper = mix(coal, blue, panel);
      paper = mix(paper, coal, panel * step(0.8, fract(up * 3.4 - along * 12.0)) * close);
      paper = mix(paper, white, patch_);
    }
    if (part(7.0)) { float a = vTint.r; paper = a < 0.6 ? green : a < 0.8 ? mix(green, blue, 0.75) : a < 0.92 ? plum : coal; paper = mix(paper, coal, max(rim, quill)); }
    if (part(8.0)) paper = mix(blue, coal, max(rim, quill));
    if (part(9.0)) { float a = vTint.r; paper = mix(white, coal, max(step(0.84, a), step(0.8, abs(vTint.g - 0.5) * 2.0))); }
    if (part(10.0)) paper = coal;
    if (part(4.0)) paper = mix(vec3(0.2, 0.22, 0.26), vec3(0.4, 0.44, 0.48), step(0.55, n.y) * close);
    if (part(6.0)) paper = vec3(0.23, 0.25, 0.29);
    if (part(5.0)) paper = vec3(0.09, 0.1, 0.12);`,
  robin: /* glsl */ `
    vec3 brown = vec3(0.6, 0.5, 0.32), dark = vec3(0.45, 0.37, 0.25), red = uMark.x > 6.5 ? vec3(0.93, 0.5, 0.2) : vec3(0.92, 0.38, 0.13), grey = vec3(0.62, 0.68, 0.7), cream = vec3(0.97, 0.94, 0.85);
    paper = brown;
    if (part(1.0)) {
      float bib = 0.0315 - length((vLocal - vec3(0.0, 0.006, -0.036)) * vec3(0.95, 0.9, 1.0)), flank = 0.002 - vLocal.y, top = 0.0135 + 1.6 * max(0.0, -0.024 - vLocal.z);
      paper = mix(brown, mix(vec3(0.85, 0.74, 0.54), cream, edge(-vLocal.y - 0.008)), edge(flank));
      paper = mix(paper, grey, edge(bib + 0.0055) * edge(top + 0.0035 - vLocal.y));
      paper = mix(paper, red, edge(bib) * edge(top - vLocal.y));
    }
    if (part(3.0)) {
      // The red comes up over the face to above the bill, with a grey line between it and the brown.
      float face = max(0.0195 - length((vLocal - vec3(0.0, 0.0165, -0.0315)) * vec3(0.78, 0.92, 0.9)), 0.0305 - length((vLocal - vec3(0.0, -0.0145, -0.0165)) * vec3(0.85, 0.8, 1.0)));
      paper = mix(brown, grey, edge(face + 0.0042));
      paper = mix(paper, red, edge(face));
    }
    if (part(12.0)) paper = cream;
    if (part(2.0)) { float along = vLocal.z + 0.033, up = (vLocal.y - 0.006) / 0.019; float line = along < 0.032 ? step(0.84, fract(along * 90.0 + up * 0.8)) : step(0.72, fract(up * 2.8 - along * 26.0)); paper = mix(brown, dark, line * close); }
    if (part(7.0) || part(8.0) || part(9.0)) paper = mix(brown, dark, max(rim, quill));
    if (part(10.0)) paper = brown;
    if (part(4.0)) paper = vec3(0.27, 0.24, 0.22);
    if (part(6.0)) paper = vec3(0.6, 0.42, 0.34);
    if (part(5.0)) paper = vec3(0.09, 0.08, 0.08);`,
};
const FINISH = /* glsl */ `
  if (part(11.0)) paper = uRing.a > 0.5 ? uRing.rgb : paper;
  if (part(13.0)) lamp = vec4(1.0, 0.99, 0.95, 1.0 - 0.45 * ink);`;

const shapes = new Map();
function shapesOf(kind) {
  if (shapes.has(kind)) return shapes.get(kind);
  const S = SHAPES[kind], make = (fill) => { const b = builder(); fill(b); return b.geometry(); }, out = {};
  out.body = make((b) => skin(b, S.body, BODY, { sides: 24 }));
  out.folded = make((b) => { for (const s of [-1, 1]) skin(b, S.wing.map(([x, ...r]) => [x * s, ...r]), FOLDED, { sides: 14 }); });
  out.head = make((b) => { skin(b, S.head, HEAD, { sides: 24 }); skin(b, S.bill, BILL, { sides: 12 }); eyes(b, ...S.eye); });
  out.jaw = make((b) => skin(b, S.jaw.map(([x, y, z, ...r]) => [x - S.gape[0], y - S.gape[1], z - S.gape[2], ...r]), BILL, { sides: 10 }));
  out.tail = make((b) => {
    const { long, wide, feathers, fan, round } = S.tail, mid = (feathers - 1) / 2;
    for (let i = 0; i < feathers; i++) { const k = (i - mid) / mid; feather(b, TAIL, { x: k * wide * 0.5, y: -0.0011 * Math.abs(i - mid), z: 0, turn: k * fan * 2.4, long: long * (1 - (1 - round) * Math.abs(k) ** 1.2), wide, which: i, point: 0.7 }); }
  });
  out.foot = make((b) => foot(b, 1, S.foot));
  // Leg rings are on one leg only, so the other leg's is folded away into it.
  out.bare = out.foot.clone();
  const base = out.bare.attributes.base.array, at = out.bare.attributes.position.array;
  for (let i = 0; i < base.length; i++) if (base[i] === RING) at[i * 3 + 1] = at[i * 3] = at[i * 3 + 2] = 0;
  for (const s of [-1, 1]) { const { near, far } = openWing(s, S.open); out[`near${s}`] = near.geometry(); out[`far${s}`] = far.geometry(); }
  out.tuft = make((b) => { const [x, y, z] = S.head[3]; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; b.tube([[x + Math.cos(a) * 0.009, y + 0.03, z + Math.sin(a) * 0.012, 0.0035], [x + Math.cos(a) * 0.017, y + 0.045 + 0.004 * (i % 3), z + 0.012 + Math.sin(a) * 0.017, 0.0009]], data(), { sides: 5, ground: BODY }); } });
  shapes.set(kind, out);
  return out;
}

/** A bird that can be posed. `mark` is the oddity it is known by: see the shader above. */
export function createBird(plate, kind, { mark = 0, young = false, ring = null, scruff = false, size = 1, train = 1 } = {}) {
  const S = SHAPES[kind], G = shapesOf(kind), tone = new THREE.Color(ring ?? 0);
  const material = solidMaterial({ ...plate, uMark: { value: new THREE.Vector4(mark, young ? 1 : 0, 0, 0) }, uRing: { value: new THREE.Vector4(tone.r, tone.g, tone.b, ring ? 1 : 0) } }, { near: true, head: "", marks: `${COMMON}${PAINT[kind]}${FINISH}` });
  // The painter's helpers want the varyings, so they follow them.
  material.fragmentShader = material.fragmentShader.replace("void main() {", `${HEADER}\nvoid main() {`);
  const root = new THREE.Group(), trunk = new THREE.Group(), neck = new THREE.Group(), jaw = new THREE.Group(), tail = new THREE.Group(), meshes = [];
  const mesh = (g, parent) => { const m = new THREE.Mesh(g, material); parent.add(m); meshes.push(m); return m; };
  const hip = S.hipAt, body = mesh(G.body, trunk), folded = mesh(G.folded, trunk), rump = v3(...S.tail.root);
  mesh(G.head, neck);
  if (scruff) mesh(G.tuft, neck);
  mesh(G.jaw, jaw);
  jaw.position.set(...S.gape);
  neck.add(jaw);
  neck.position.set(...S.neck);
  mesh(G.tail, tail);
  tail.position.copy(rump);
  trunk.add(neck, tail);
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); mesh(s > 0 ? G.foot : G.bare, g); g.position.set(s * hip[0], hip[1], hip[2]); root.add(g); return g; });
  const wings = [-1, 1].map((s) => { const near = new THREE.Group(), far = new THREE.Group(); mesh(G[`near${s}`], near); mesh(G[`far${s}`], far); far.position.x = s * S.open.inner; near.add(far); near.position.set(s * S.shoulder[0], S.shoulder[1], S.shoulder[2]); trunk.add(near); return { near, far, s }; });
  const bill = new THREE.Group();
  bill.position.set(...S.tip);
  neck.add(bill);
  root.add(trunk);
  root.scale.setScalar(S.size * size);
  // The body leans about the hips, so its middle swings round them.
  const arm = v3(0, S.at - hip[1], -hip[2]), X = v3(1, 0, 0);
  return {
    kind, root, bill, meshes, head: neck, size: S.size * size,
    /**
     * `lean` tips the body back from level, `air` is 1 with the wings open, `flap` their lift from -1 to 1, `reach` how far
     * they are spread, `step` swings the legs, `down` lowers the body, `nod`, `turn` and `tilt` move the head.
     */
    pose({ lean = S.pitch, roll = 0, turn = 0, nod = 0, tilt = 0, step = 0, down = 0, air = 0, flap = 0, reach = 1, fan = 0, cock = 0, gape = 0, tuck = 0 } = {}) {
      const open = air > 0.5;
      trunk.rotation.set(lean, 0, roll);
      trunk.position.copy(arm).applyAxisAngle(X, lean).add(v3(0, hip[1] - down, hip[2]));
      neck.rotation.set(nod - lean, turn, tilt, "YXZ");
      jaw.rotation.x = -gape * 0.42;
      tail.rotation.x = -cock;
      tail.scale.set(1 + fan * 1.9, 1, train);
      folded.visible = !open;
      legs.forEach((g, i) => { g.rotation.x = tuck ? -1.4 * tuck : (i ? 1 : -1) * step * 0.62; g.position.y = hip[1] - down; g.scale.y = tuck ? 1 : Math.max(0.3, 1 - down / hip[1]); });
      for (const { near, far, s } of wings) {
        near.visible = open;
        near.rotation.set(0.05, s * (1 - reach) * 1.0, s * (0.12 + flap * 0.72));
        far.rotation.set(0, -s * (1 - reach) * 1.5, s * (flap > 0 ? -flap * 0.2 : flap * 0.42));
      }
    },
  };
}
