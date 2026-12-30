import * as THREE from "three";
import { createStage } from "./stage.js";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { boards } from "./letters.js";
import { busParts, blindParts, leafParts, vehicleMaterial, wheelParts, BUS } from "./vehicles.js";
import { ROUTES } from "../sim/routes.js";
import { pigeonParts } from "./birds.js";
import { fillGaps, heightAt, GROUND, SOLID, CROWN, UNDER } from "../sim/world.js";
import { leafiness } from "../sim/afternoon.js";

const c = (hex) => new THREE.Color(hex), rad = Math.PI / 180, W = 240, H = 240;
export const BENCH = { x: 120, y: 70, f: 0, make: "title" };
/** Where it is looked at from, in metres to the right of it, above the ground and behind it, by the shape of the window. */
export const EYES = { wide: [0.5, 1.72, 4.35], narrow: [0.2, 1.72, 5.2] };
const PAINT = c("#5b9558"), IRON = c("#566164");
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** A small made-up park: a path, a lawn with trees round it, a road along the far side and a terrace behind. */
function place() {
  const field = new Float32Array(W * H * 4), noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ground = (x, y) => 2 + 0.25 * Math.sin(x * 0.06) * Math.cos(y * 0.05) * smooth(6, 30, Math.abs(y - 72)) + 1.6 * smooth(112, 170, y);
  const trees = [[96, 100, 15, 7], [104, 122, 17, 8], [88, 84, 11, 5], [146, 97, 14, 7], [157, 116, 18, 9], [150, 78, 9, 4], [170, 92, 15, 8], [74, 104, 16, 8], [62, 82, 14, 7], [182, 112, 15, 8], [124, 132, 13, 6], [44, 100, 15, 8], [198, 86, 13, 7]];
  for (let i = 0; i < 26; i++) trees.push([8 + i * 9 + 4 * noise(i, 1), 162 + 40 * noise(i, 2), 13 + 7 * noise(i, 3), 7 + 3 * noise(i, 4)]);
  const buildings = Array.from({ length: 15 }, (_, i) => ({ p: [[22 + i * 13, 140], [34.4 + i * 13, 140], [34.4 + i * 13, 150], [22 + i * 13, 150]], h: 8.6 + 0.5 * (i % 3), z: ground(28 + i * 13, 145) })).filter((_, i) => i !== 7);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
    const o = (r * W + q) * 4, x = q + 0.5, y = r + 0.5, g = ground(x, y);
    field.set([g, g, NaN, NaN], o);
    for (const { p, h } of buildings) if (x > p[0][0] && x < p[1][0] && y > p[0][1] && y < p[2][1]) field[o + SOLID] = g + h;
    if (Math.abs(y - 133) < 0.6) field[o + SOLID] = g + 1.3 + 0.3 * noise(q, r);
    for (const [tx, ty, tall, wide] of trees) {
      const k = 1 - ((x - tx) ** 2 + (y - ty) ** 2) / (wide * (0.86 + 0.3 * noise(Math.round(Math.atan2(y - ty, x - tx) * 2), tx))) ** 2;
      if (k <= 0) continue;
      const top = g + tall * (0.6 + 0.4 * Math.sqrt(k)) + noise(q, r) * 0.8, under = g + tall * (0.36 - 0.08 * k) + noise(r, q) * 0.6;
      if (!(field[o + CROWN] > top)) field[o + CROWN] = top;
      if (!(field[o + UNDER] < under)) field[o + UNDER] = under;
    }
  }
  fillGaps(field, W, H);
  const line = (y, bow = 0) => Array.from({ length: 25 }, (_, i) => [i * 10, y + bow * Math.sin(i * 0.5)]);
  return {
    place: "title", w: W, h: H, minH: 0, field, top: 30, seats: [], buildings, trees: trees.map(([x, y, tall, wide]) => [x - 0.5, y - 0.5, tall, wide]), water: [], areas: [],
    lines: [{ k: "path", p: line(66.6) }, { k: "path", p: line(67.9) }, { k: "road", p: line(90) }, { k: "road", p: line(86) }], ground,
  };
}

/** The bench, with the game's name sawn through its back so that the sun can read it out. */
export function bench() {
  const b = builder(), wide = 2.04, holes = [];
  for (let i = 0; i < 4; i++) b.box(0, 0.45 - 0.012 * (3 - i), -0.24 + i * 0.115, wide, 0.035, 0.1, PAINT);
  ["SIMULATOR", "PARK BENCH"].forEach((word, i) => {
    const size = 0.225, tall = 0.272, low = 0.565 + i * 0.285, z = 0.25 + i * 0.045, { boards: list, width } = boards(word, size, { word: 0.3 }), k = 1.72 / width;
    const shape = new THREE.Shape([[-wide / 2, 0], [wide / 2, 0], [wide / 2, tall], [-wide / 2, tall]].map((p) => new THREE.Vector2(...p)));
    for (const four of list) { const cut = four.map(([u, v]) => new THREE.Vector2((u - width / 2) * k, v + (tall - size) / 2)); shape.holes.push(new THREE.Path(cut)); holes.push(cut.map((p) => [p.x, p.y + low, z])); }
    b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false }), PAINT, new THREE.Matrix4().makeTranslation(0, low, z));
  });
  for (const x of [-0.95, 0.95]) {
    b.box(x, 0.2, -0.22, 0.06, 0.44, 0.06, IRON);
    b.box(x, 0.2, 0.2, 0.06, 0.44, 0.06, IRON);
    b.box(x, 0.4, 0, 0.055, 0.05, 0.5, IRON);
    b.tube([[x, 0.4, 0.2, 0.028], [x, 0.62, 0.235, 0.028], [x, 1.14, 0.315, 0.028]], IRON, { sides: 8 });
    b.tube([[x, 0.43, -0.24, 0.022], [x, 0.62, -0.27, 0.022], [x, 0.68, -0.24, 0.022]], IRON, { sides: 8 });
    b.box(x, 0.69, -0.02, 0.09, 0.028, 0.56, PAINT);
  }
  return { geometry: b.geometry(), holes };
}
const inside = (x, y, p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/** The picture on the title: a low sun, the bench, a pigeon trying to sleep, and the bus between the two places. */
export async function createHeading(renderer, { date, phone, calm, at = null, step }) {
  const world = place(), leaf = leafiness(date);
  // One slow sweep of sun, in minutes of its own; it settles at the end and starts nothing again.
  const day = { at(t) { const k = t / 60, azimuth = (-12.4 + 25 * k) * rad, altitude = (33 - 8 * k) * rad; return { x: Math.sin(azimuth), y: Math.cos(azimuth), rise: Math.tan(altitude), azimuth, altitude }; } };
  const stage = await createStage(renderer, { world, day, date, leaf, start: 0, sunset: 0, last: { seat: 0 }, at: () => 0 }, { phone, step }), { scene, camera, plate } = stage;
  const sawn = bench(), group = new THREE.Group(), near = solidMaterial(plate, { near: true, marks: /* glsl */ `
    if (vTint.g > vTint.r && vTint.g > vTint.b) { float g = noise2(vec2(vLocal.x * 3.0, (vLocal.y + vLocal.z) * 46.0)) * 0.6 + noise2(vec2(vLocal.x * 12.0, (vLocal.y + vLocal.z) * 106.0)) * 0.4; paper = mix(paper, paper * 0.8, step(0.58, g)); }
    if (vBase < -0.5) lamp = vec4(vTint, 0.0);` });
  const solid = new THREE.Mesh(sawn.geometry, near), z = heightAt(world, BENCH.x, BENCH.y);
  solid.position.set(BENCH.x, z, -BENCH.y);
  const bird = pigeonParts(), pigeon = new THREE.Group(), PERCH = [121.33, 68.65], TURN = 0.55, FACE = [PERCH[0] - 0.12 * Math.cos(TURN), PERCH[1] - 0.12 * Math.sin(TURN)];
  const lid = new THREE.Mesh(bird.lid.geometry(), near), eye = new THREE.Mesh(bird.eye.geometry(), near), head = new THREE.Group();
  head.position.copy(bird.neck);
  head.add(new THREE.Mesh(bird.head.geometry(), near), lid, eye);
  const chest = new THREE.Mesh(bird.body.geometry(), near);
  pigeon.add(chest, head);
  pigeon.position.set(PERCH[0], heightAt(world, ...PERCH), -PERCH[1]);
  pigeon.rotation.y = TURN;
  pigeon.scale.setScalar(1.2);
  group.add(solid, pigeon);
  group.traverse((m) => { m.frustumCulled = false; });
  scene.add(group);
  stage.settle(BENCH);
  stage.seats.pose(group, new THREE.Vector3(BENCH.x, z + 0.3, -BENCH.y + 1.1));

  const lamps = vehicleMaterial(plate), wheel = builder(), leaves = builder(), part = (b, parent, ...at) => { const m = new THREE.Mesh(b, lamps); m.position.set(...at); m.frustumCulled = false; parent.add(stage.casts.add(m)); return m; };
  wheelParts(wheel, BUS.wheel); leafParts(leaves);
  const round = wheel.geometry(), leaf1 = leaves.geometry();
  // The 54 is the bus between the two places: Woolwich one way, on the far side of the road, and Elmers End the other.
  const { number, ends } = ROUTES.find((r) => r.number === "54");
  const buses = ends.map((to, i) => { const b = builder(); busParts(b); blindParts(b, { number, to }, { side: 0.36 }); const m = new THREE.Mesh(b.geometry(), lamps); m.frustumCulled = m.visible = false; m.rotation.y = i ? Math.PI / 2 : -Math.PI / 2; scene.add(stage.casts.add(m)); m.userData.wheels = BUS.axles.flatMap((z) => [-1, 1].map((s) => part(round, m, s * BUS.track, BUS.wheel, z))); for (const door of [-3.95, 0.72]) for (const s of [-1, 1]) part(leaf1, m, -1.272, 1.4, door + s * 0.6).rotation.y = s > 0 ? Math.PI : 0; return m; });

  /** Whether the sun comes through a letter, or past the bench, onto the pigeon's face. */
  function sunOnFace(sun) {
    const up = pigeon.position.y + 0.3 - z;
    const cross = (depth) => { const d = BENCH.y - FACE[1] - depth; return [FACE[0] - BENCH.x + (sun.x / sun.y) * d, up + (sun.rise * d) / sun.y]; };
    const [x, y] = cross(0.27);
    if (Math.abs(x) > 1.02 || y > 1.13 || (y > 0.45 && y < 0.565)) return true;
    return sawn.holes.some((p) => { const [u, v] = cross(p[0][2]); return inside(u, v, p); });
  }

  await stage.warmUp(step);
  let t = at ?? 0, run = -9, which = 1, awake = 0, blink = 3;
  return {
    stage, day,
    get awake() { return awake; },
    frame(now, dt) {
      if (at === null && !calm) t = Math.min(59, t + dt * 0.42);
      const floor = Math.floor(t), sun = day.at(t), beat = Math.floor((now / 1000) * 12) / 12;
      stage.light(floor, floor + 1, t - floor, floor + 2);
      plate.uAir.value = 0.8;
      // One eye, because that is as much as the light is worth.
      const wide = camera.aspect > 1.15, eye1 = EYES[wide ? "wide" : "narrow"], open = sunOnFace(sun);
      awake += ((open ? 1 : 0) - awake) * Math.min(1, dt * (open ? 5 : 2.5));
      if ((blink -= dt) < 0) blink = 2.5 + Math.random() * 4;
      lid.visible = awake < 0.5 || blink < 0.13;
      eye.visible = !lid.visible;
      head.rotation.set(0, 0.22 * awake, 0);
      head.position.y = bird.neck.y + 0.012 * awake;
      chest.scale.set(1, 1 + 0.012 * Math.sin(beat * 1.9), 1);
      if (!calm || run < 0) run += dt * 6.4;
      if (run > 62) { run = -40; which = 1 - which; }
      buses.forEach((m, i) => { m.visible = i === which && run > -36; m.position.set(BENCH.x + (i ? 34 - run : run - 34), heightAt(world, 120, i ? 86 : 90), i ? -86 : -90); for (const w of m.userData.wheels) w.rotation.x = -run / BUS.wheel; });
      if (at < 0) { buses[1].visible = true; buses[1].position.x = BENCH.x - 3.4; }
      camera.position.set(BENCH.x + eye1[0], z + eye1[1], -BENCH.y + eye1[2]);
      camera.rotation.set(-15.5 * rad, (wide ? 4 : 2) * rad, 0, "YXZ");
      const fov = wide ? 50 : Math.min(72, 2 * Math.atan(Math.tan(25 * rad) * 1.15 / camera.aspect) / rad);
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      stage.press.uniforms.uLids.value = 0;
      stage.draw(beat, dt);
    },
    resize: (w, h, dpr) => stage.resize(w, h, dpr),
    dispose() { stage.dispose(); },
  };
}
