import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { BODY, FOLDED, HEAD, BILL, LEG, TAIL, WING, PRIMARY, THIGH, EYE, COMMON, HEADER, PAINT, SHAPES, feather, skin } from "./plumage.js";
import { createPigeons, findHaunt } from "../sim/pigeons.js";
import { heightAt } from "../sim/world.js";

const S = SHAPES.pigeon, FAR = 480, PLAIN = 13; // metres off, beyond which nobody could tell there was a bird, or count its toes
const TRUNK = 0, NECK = 1, SHUT = 2, ARM = 3, HAND = 4, RUMP = 5, HIP = 6;

/** One pigeon in a few hundred triangles, each corner about the joint that moves it. `joint` says which, on which side, and how far along the hand. A `plain` one, for further off, has fewer and wider feathers. */
function shape(plain = false) {
  const b = builder(), joints = [], on = (joint, side, build, along = () => 0) => { const from = b.corners; build(b); joints.push([from, b.corners, joint, side, along]); };
  on(TRUNK, 0, (q) => skin(q, S.body, BODY, { sides: plain ? 6 : 10, smooth: 1 }));
  on(NECK, 0, (q) => { skin(q, S.head, HEAD, { sides: plain ? 5 : 9, smooth: 1 }); skin(q, [S.bill[0], S.bill[2], S.bill[3]], BILL, { sides: plain ? 3 : 5, smooth: 1 }); });
  const [ex, ey, ez, er] = S.eye;
  if (!plain) on(NECK, 0, (q) => { for (const side of [-1, 1]) q.add(new THREE.OctahedronGeometry(1), new THREE.Color(0, 0, 0), new THREE.Matrix4().makeScale(er * 0.5, er, er).setPosition(side * ex, ey, ez), EYE); });
  const { long, fan, round } = S.tail, feathers = plain ? 3 : S.tail.feathers, wide = (S.tail.wide * S.tail.feathers) / feathers, mid = (feathers - 1) / 2;
  for (let i = 0; i < feathers; i++) { const k = (i - mid) / mid; on(RUMP, 0, (q) => feather(q, TAIL, { x: k * wide * 0.5, y: -0.0011 * Math.abs(i - mid), z: 0, turn: k * fan * 2.4, long: long * (round + (1 - round) * (1 - k * k)), wide, which: i, point: 0.7, steps: plain ? [0, 0.85, 1] : [0, 0.78, 1] })); }
  const { inner, hand, chord, primary, point } = S.open, fingers = plain ? 5 : S.open.fingers, quill = (S.open.wide * S.open.fingers) / fingers, arms = plain ? 2 : 4;
  for (const side of [-1, 1]) {
    on(SHUT, side, (q) => skin(q, S.wing.map(([x, ...r]) => [x * side, ...r]), FOLDED, { sides: plain ? 5 : 7, smooth: 1 }));
    for (let i = 0; i <= arms; i++) { const k = (i * 4) / arms; on(ARM, side, (q) => feather(q, WING, { x: side * inner * k / 4, y: -0.0008 * k, z: -0.012, turn: 0.05 + 0.055 * k, long: chord * 1.05, wide: (S.open.wide * 1.7 * 4) / arms, which: k, point: 0.7, side, steps: [0, 0.8, 1] })); }
    for (let j = 0; j < fingers; j++) { const k = j / (fingers - 1); on(HAND, side, (q) => feather(q, PRIMARY, { x: side * hand * k, y: 0.0008 * j, z: 0.004 - 0.01 * k, turn: 0.3 + 1.18 * k ** 0.9, long: primary * (0.82 + 0.18 * Math.sin(k * 2.6)), wide: quill, which: j, point, side, steps: [0, 0.75, 1] }), () => k); }
    const { hip, thigh, tarsus, toe, shank } = S.foot, high = hip - shank;
    on(HIP, side, (q) => skin(q, [[0, 0.012, 0.002, thigh, thigh * 1.15], [0, -high * 0.5, 0.002, thigh * 0.8, thigh * 0.85], [0, -high, 0, tarsus * 1.4, tarsus * 1.4]], THIGH, { sides: plain ? 4 : 6, smooth: 1 }));
    on(HIP, side, (q) => {
      q.tube([[0, -high, 0, tarsus * 1.2], [0, -hip + tarsus, 0, tarsus * 1.2]], new THREE.Color(0, 0, 0), { sides: plain ? 3 : 4, ground: LEG });
      for (const a of plain ? [] : [-0.45, 0, 0.45]) q.tube([[0, -hip + tarsus, 0, tarsus], [Math.sin(a) * toe, -hip + tarsus * 0.4, -Math.cos(a) * toe, tarsus * 0.4]], new THREE.Color(0, 0, 0), { sides: 3, ground: LEG });
    });
  }
  const g = b.geometry(), list = new Float32Array(b.corners * 3);
  for (const [from, to, joint, side, along] of joints) for (let i = from; i < to; i++) list.set([joint, side, along()], i * 3);
  g.setAttribute("joint", new THREE.Float32BufferAttribute(list, 3));
  return g;
}

const v = (p) => `vec3(${p.map((n) => n.toFixed(4)).join(", ")})`;
// The same joints as draw/birdbody.js has, worked out for each corner on the graphics card.
const POSE = /* glsl */ `
  attribute vec3 joint;
  attribute vec4 wings; // where in the beat, how far open, how hard, and how far the head is nodded
  attribute vec4 gait; // which way the head is turned, how far through a stride, how fast, and how far the tail is fanned
  attribute vec4 mood; // how low it sits, how hard it is braking, its colouring, and how light it is
  varying vec2 vCoat;
  mat3 about(float a) { float s = sin(a), c = cos(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
  mat3 round_(float a) { float s = sin(a), c = cos(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat3 over(float a) { float s = sin(a), c = cos(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
  void pigeon(inout vec3 p, inout vec3 n) {
    float kind = joint.x, side = joint.y, tip = joint.z, beat = wings.x, open = wings.y, power = wings.z, nod = wings.w, pace = gait.z, foot = 1.0 - open;
    float peck = smoothstep(0.45, 1.25, -nod) * foot, lean = mix(mix(${S.pitch.toFixed(2)}, -0.62, peck), 0.0, open) - 0.12 * mood.x * foot, low = mood.x * 0.05 * foot;
    vec3 hip = ${v([0, S.hipAt[1] - S.at, S.hipAt[2]])}, move = vec3(0.0);
    mat3 trunk = over(${(0.07).toFixed(2)} * pace * sin(gait.y)) * about(lean), turn = trunk;
    if (kind < 0.5) {}
    else if (kind < 1.5) {
      // The head keeps still while the body goes on without it, and then catches up all at once.
      float half_ = fract(gait.y / 3.14159), thrust = 0.022 * pace * (half_ < 0.62 ? 1.0 - 2.0 * half_ / 0.62 : smoothstep(0.62, 1.0, half_) * 2.0 - 1.0);
      turn = round_(-gait.x) * about(nod);
      move = trunk * (${v(S.neck)} - hip) + hip + vec3(0.0, -0.02 * peck - 0.012 * mood.x * foot, -thrust - 0.015 * peck);
    } else if (kind < 2.5) p *= mix(vec3(0.5, 0.7, 0.8), vec3(1.0), 1.0 - smoothstep(0.12, 0.5, open));
    else if (kind < 4.5) {
      // A stroke from the shoulder, with the hand late, and bent on the way up.
      float up = max(0.0, cos(beat)) * power, late = sin(beat - 1.05) * power, spread = clamp(open * (1.0 - 0.3 * up), 0.0, 1.0), q = 1.0 - spread, seen = smoothstep(0.03, 0.2, open);
      float raise = mix(-0.35, 0.24 * (1.0 - power) + 0.02 + 0.95 * sin(beat) * power, open), span = mix(0.28, 1.0, smoothstep(0.0, 0.85, spread));
      mat3 arm = over(side * raise) * round_(side * 0.4 * q) * about(0.3 * late);
      vec3 root = vec3(side * ${S.shoulder[0].toFixed(4)}, ${S.shoulder[1].toFixed(4)}, ${S.shoulder[2].toFixed(4)});
      if (kind < 3.5) { p.x *= span; move = root; turn = arm; }
      else { move = root + arm * vec3(side * ${S.open.inner.toFixed(4)} * span, 0.0, 0.0); turn = arm * over(side * (late * 0.475 - up * 0.35) * open * (1.0 + 0.35 * tip)) * round_(-side * q * (0.8 + 0.65 * tip)); }
      p *= seen;
      move = trunk * (move - hip) + hip; turn = trunk * turn;
    } else if (kind < 5.5) { p.x *= 1.0 + 2.4 * gait.w; move = trunk * (${v(S.tail.root)} - hip) + hip; turn = trunk * about(-0.12 * sin(beat) * power * open + 0.25 * mood.y); }
    else {
      float step_ = gait.y + side * 1.5708, away = open * (1.0 - 0.8 * mood.y);
      p.y *= (1.0 - low / ${S.hipAt[1].toFixed(3)}) * (1.0 - 0.28 * pace * max(0.0, cos(step_))) * (1.0 - 0.5 * away);
      move = hip + vec3(side * ${S.hipAt[0].toFixed(4)}, 0.0, 0.0); turn = about(0.55 * pace * sin(step_) - 1.35 * away + 0.5 * mood.y * open);
    }
    if (kind < 0.5 || (kind > 1.5 && kind < 2.5)) { move = hip - trunk * hip; }
    p = turn * p + move;
    p.y -= low;
    n = turn * n;
  }`;
const COATS = /* glsl */ `
  // Bars like the first of them, chequered, brick red, pied, or nearly black.
  if (!part(4.0) && !part(5.0) && !part(6.0) && !part(13.0)) {
    float dull = dot(paper, vec3(0.33));
    if (vCoat.x > 3.5) paper = mix(paper, vec3(0.25, 0.28, 0.34), 0.72);
    else if (vCoat.x > 2.5) { if (part(3.0) || vLocal.z > 0.02 || part(9.0)) paper = mix(paper, vec3(0.96, 0.94, 0.89), 0.88); }
    else if (vCoat.x > 1.5) paper = mix(vec3(0.42, 0.2, 0.14), vec3(0.93, 0.76, 0.62), smoothstep(0.25, 0.85, dull));
    else if (vCoat.x > 0.5 && (part(2.0) || part(8.0))) paper = mix(paper, vec3(0.3, 0.34, 0.4), 0.8 * step(0.45, fract(vLocal.z * 38.0 + floor(vLocal.y * 90.0) * 0.5)));
    paper *= vCoat.y;
  }`;

/** The seed somebody has put down: grains lying on the ground round `x, y`, thickest in the middle. */
function scattering({ feed: [x, y], height }, plate) {
  const b = builder(), colours = ["#e9d08c", "#d9a95a", "#f3e6bf", "#b9803f"].map((c) => new THREE.Color(c)), hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 420; i++) {
    const a = hash(i) * 6.283, r = 0.95 * hash(i + 0.31) ** 0.8, [gx, gy] = [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75], z = height(gx, gy) + 0.012, turn = hash(i + 0.57) * 6.283, size = 0.009 + 0.012 * hash(i + 0.83) ** 3;
    b.tri(...[0, 2.1, 4.2].map((q) => [gx + Math.cos(turn + q) * size, z, -gy - Math.sin(turn + q) * size * 0.6]), colours[i % 4], z, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
  }
  return new THREE.Mesh(b.geometry(), solidMaterial(plate));
}

/** The pigeons of the place, wherever sim/pigeons.js says they are. Null where there are none. */
export function createPigeonsView({ world, plate, casts, camera, seed = 1, calm = false }) {
  const haunt = findHaunt(world);
  if (!haunt) return null;
  const crowd = createPigeons(haunt, { seed, calm }), n = crowd.birds.length, flocks = [];
  const posed = (shader) => shader.replace("void main() {", `${POSE}\nvoid main() {`).replace("vec3 n = normal;", "vec3 n = normal; pigeon(p.xyz, n); vCoat = mood.zw;");
  const material = solidMaterial(plate, { marks: `${COMMON}${PAINT.pigeon}${COATS}` });
  material.vertexShader = posed(material.vertexShader);
  material.fragmentShader = material.fragmentShader.replace("void main() {", `varying vec2 vCoat;\n${HEADER}\nvoid main() {`);
  material.uniforms = { ...plate, uMark: { value: new THREE.Vector4() }, uRing: { value: new THREE.Vector4() } };
  const dark = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, colorWrite: false, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
    vertexShader: posed("void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; gl_Position = projectionMatrix * (viewMatrix * (modelMatrix * (instanceMatrix * p))); }"),
  });
  const mesh = new THREE.Group();
  mesh.add(scattering(haunt, plate));
  for (const plain of [false, true]) {
    const geometry = shape(plain), flock = new THREE.InstancedMesh(geometry, material, n), more = Object.fromEntries(["wings", "gait", "mood"].map((name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return [name, a]; }));
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    casts.add(flock, dark);
    mesh.add(flock);
    flocks.push({ flock, more, shown: [], unseen: [] });
  }
  const coats = crowd.birds.map(({ late, keen, i }) => { const k = (late * 7919 + i * 0.137) % 1; return [k < 0.5 ? 0 : k < 0.74 ? 1 : k < 0.83 ? 2 : k < 0.9 ? 3 : 4, 0.9 + 0.13 * ((keen * 97) % 1)]; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), P = new THREE.Vector3(), K = new THREE.Vector3(), ahead = new THREE.Vector3(), [mx, my] = crowd.middle, ground = haunt.height(mx, my);

  return {
    mesh, crowd,
    /** The middle of where they come and go, and how far round it their shadows fall. */
    around: { x: (mx + haunt.perches[0].x) / 2, y: ground, z: -(my + haunt.perches[0].y) / 2, reach: 80 },
    /** Lets `dt` seconds go by. `street` is what else is about: see `step` in sim/pigeons.js. */
    move(dt, street) { crowd.step(dt, street); },
    /** Puts each where it is, as finely as the camera could tell. */
    watch() {
      mesh.visible = Math.hypot(camera.position.x - mx, camera.position.z + my) < FAR;
      if (!mesh.visible) return;
      // From high up they would be specks, so they are drawn larger there, as every bird is.
      const up = camera.position.y - heightAt(world, Math.min(world.w - 2, Math.max(1, camera.position.x)), Math.min(world.h - 2, Math.max(1, -camera.position.z))), big = 1 + 1.7 * THREE.MathUtils.smoothstep(up, 22, 120);
      camera.getWorldDirection(ahead);
      const level = Math.abs(ahead.y) < 0.6, zoom = Math.tan((camera.fov * Math.PI) / 360) / 0.62;
      for (const f of flocks) f.shown.length = f.unseen.length = 0;
      crowd.birds.forEach((b, i) => {
        // One behind the eye is only drawn for its shadow, unless the eye looks up or down.
        const dx = b.x - camera.position.x, dz = -b.y - camera.position.z, f = flocks[+(Math.hypot(dx, dz, b.z - camera.position.y) * zoom > PLAIN)];
        (level && dx * ahead.x + dz * ahead.z < -1 ? f.unseen : f.shown).push(i);
      });
      for (const { flock, more, shown, unseen } of flocks) {
        const all = shown.length + unseen.length;
        for (let slot = 0; slot < all; slot++) {
          const i = slot < shown.length ? shown[slot] : unseen[slot - shown.length], b = crowd.birds[i], k = S.size * b.size * big, o = slot * 4;
          flock.setMatrixAt(slot, M.compose(P.set(b.x, b.z + S.at * k, -b.y), Q.setFromEuler(E.set(b.pitch, -b.yaw, -b.roll)), K.setScalar(k)));
          more.wings.array.set([b.beat % (Math.PI * 2), b.open, b.power, b.nod], o);
          more.gait.array.set([b.turn, b.step % (Math.PI * 2), b.pace, b.fan], o);
          more.mood.array.set([b.down, b.brake, ...coats[i]], o);
        }
        flock.count = shown.length;
        flock.userData.casts = all;
        for (const a of [flock.instanceMatrix, ...Object.values(more)]) { a.clearUpdateRanges(); a.addUpdateRange(0, all * a.itemSize); a.needsUpdate = true; }
      }
    },
  };
}
