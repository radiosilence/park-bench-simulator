import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { createBird } from "./plumage.js";
import { byId, GIFT_KINDS } from "../sim/cast.js";
import { OVER_TABLE } from "../sim/flock.js";
import { heightAt, fenced, SOLID, CROWN } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p), rad = Math.PI / 180;
const ABOVE = 6; // times life size, for a bird to be seen from up there
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);

const ball = (b, x, y, z, sx, sy, sz, colour, turn = 0) => b.add(new THREE.SphereGeometry(1, 14, 10), colour, new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), turn), v3(sx, sy, sz)));
const disc = (b, r, h, y, colour, sides = 22) => b.add(new THREE.CylinderGeometry(r, r, h, sides), colour, new THREE.Matrix4().makeTranslation(0, y, 0));
/** Food and presents, a good deal over life size, or nobody would find them on a path. */
const THINGS = {
  peanut(b) { const S = c("#dcb377"); ball(b, 0, 0.0125, -0.014, 0.0118, 0.0118, 0.015, S); ball(b, 0, 0.0115, 0.013, 0.0108, 0.0108, 0.014, S); b.tube([[0, 0.0115, -0.014, 0.0095], [0, 0.011, 0, 0.0082], [0, 0.011, 0.013, 0.009]], S, { sides: 12 }); },
  walnut(b) { const S = c("#b98955"); ball(b, 0, 0.02, 0, 0.0185, 0.02, 0.0215, S); b.add(new THREE.TorusGeometry(0.0208, 0.0022, 6, 28), c("#8f6540"), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, 0.0205, 0)); },
  crumb(b) { const S = c("#f4e7c6"); ball(b, 0, 0.006, 0, 0.0085, 0.006, 0.007, S); ball(b, 0.007, 0.004, 0.005, 0.005, 0.004, 0.0045, c("#e2c48d")); },
  button(b) { const S = c("#d6432f"), D = c("#7e2a24"); disc(b, 0.021, 0.006, 0.004, S); b.add(new THREE.TorusGeometry(0.0185, 0.0026, 6, 26), S, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.007, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0006, 9), D, new THREE.Matrix4().makeTranslation(x * 0.0048, 0.0073, z * 0.0048)); },
  top(b) { const S = c("#e3a52f"), D = c("#fbf1d6"); b.add(new THREE.CylinderGeometry(0.019, 0.022, 0.009, 21, 1), S, new THREE.Matrix4().makeTranslation(0, 0.005, 0)); for (let i = 0; i < 21; i++) { const a = (i / 21) * 6.283; ball(b, Math.cos(a) * 0.0215, 0.003, Math.sin(a) * 0.0215, 0.0025, 0.003, 0.0025, S); } disc(b, 0.0135, 0.0006, 0.0098, D); disc(b, 0.006, 0.0006, 0.0102, c("#2f7f86")); },
  key(b) { const S = c("#d9a53a"); b.add(new THREE.TorusGeometry(0.0125, 0.0036, 8, 22), S, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.005, 0.028)); b.tube([[0, 0.005, 0.016, 0.0034], [0, 0.005, -0.034, 0.0034]], S, { sides: 8 }); for (const z of [-0.031, -0.021]) b.box(0.007, 0.005, z, 0.012, 0.0035, 0.005, S); },
  marble(b) { ball(b, 0, 0.0145, 0, 0.0145, 0.0145, 0.0145, c("#3f9a72")); b.add(new THREE.TorusGeometry(0.0131, 0.0026, 6, 20, 4), c("#f4e7a6"), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.7, 0.5, 0)).setPosition(0, 0.0145, 0)); },
  clip(b) { b.tube([[-0.008, 0.003, 0.02, 0.0018], [-0.012, 0.003, -0.018, 0.0018], [-0.002, 0.003, -0.028, 0.0018], [0.009, 0.004, -0.018, 0.0018], [0.006, 0.006, 0.014, 0.0018], [-0.001, 0.009, 0.018, 0.0018], [-0.005, 0.009, 0.004, 0.0018], [0.016, 0.006, -0.002, 0.0018]], c("#8c98a0"), { sides: 7 }); },
  ringpull(b) { const S = c("#c3cac8"); b.add(new THREE.TorusGeometry(0.0125, 0.0034, 6, 22).scale(1, 1.15, 0.6), S, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.004, 0.008)); b.box(0, 0.004, -0.013, 0.015, 0.003, 0.014, S); },
  die(b) { b.box(0, 0.0135, 0, 0.027, 0.027, 0.027, c("#fbf4e2")); for (const k of [-0.007, 0, 0.007]) { b.add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0006, 10), c("#c8452f"), new THREE.Matrix4().makeTranslation(k, 0.0273, k)); b.add(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0006, 10), c("#24384c"), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(k, 0.0135 + k, 0.0137)); } },
  shell(b) { const ring = []; for (let i = 0; i <= 26; i++) { const a = i * 0.52, r = 0.017 * (1 - i / 34); ring.push([Math.cos(a) * r, 0.012 + i * 0.0002, Math.sin(a) * r, 0.0085 * (1 - i / 32)]); } b.tube(ring, c("#cf9d63"), { sides: 9 }); ball(b, 0.017, 0.009, -0.004, 0.0075, 0.008, 0.007, c("#7b5636")); },
  peg(b) { const S = c("#e3c48c"); b.box(0, 0.006, 0, 0.011, 0.008, 0.066, S); b.box(0, 0.0105, 0.004, 0.011, 0.003, 0.012, c("#8c98a0")); b.box(0, 0.0105, -0.028, 0.011, 0.003, 0.011, S); },
  spoon(b) { const S = c("#b9c1c0"); b.tube([[0, 0.005, 0.055, 0.0042], [0, 0.007, 0.02, 0.003], [0, 0.0065, -0.02, 0.0034]], S, { sides: 8, squash: 0.6 }); ball(b, 0, 0.0065, -0.037, 0.0135, 0.0045, 0.02, S); ball(b, 0, 0.0088, -0.037, 0.0098, 0.0032, 0.0155, c("#7f8b90")); },
};
// A peanut's shell is netted; a walnut's is wrinkled.
const SHELLS = /* glsl */ `
  float fine = 1.0 - smoothstep(2.0, 6.0, d);
  if (distance(vTint, vec3(0.863, 0.702, 0.467)) < 0.01) paper *= 1.0 - 0.2 * fine * max(step(0.8, fract(vLocal.z * 210.0)), step(0.78, fract(atan(vLocal.x, vLocal.y - 0.012) * 1.6)));
  if (distance(vTint, vec3(0.725, 0.537, 0.333)) < 0.01) paper *= 1.0 - 0.24 * fine * step(0.58, noise2(vLocal.zy * 330.0 + vLocal.x * 90.0));`;

/** Draws what `flock` in sim/flock.js says is there, and tells it what the ground is like. */
export function createFlockView({ world, plate, casts, ground, trunks, near, leaf, camera, calm = false }) {
  const group = new THREE.Group(), rigs = new Map(), shapes = {}, material = solidMaterial(plate, { near: true, marks: SHELLS });
  near.add(group);
  const shape = (kind) => { if (!shapes[kind]) { const b = builder(); THINGS[kind](b); shapes[kind] = b.geometry(); } return shapes[kind]; };
  const plenty = Object.fromEntries(["peanut", "walnut", "crumb"].map((kind) => { const m = new THREE.InstancedMesh(shape(kind), material, 44); m.frustumCulled = false; m.count = 0; group.add(casts.add(m)); return [kind, m]; }));
  const presents = [0, 1, 2].map(() => { const m = new THREE.Mesh(shape("button"), material); m.visible = false; group.add(m); return m; });
  const at = (x, y) => heightAt(world, Math.min(world.w - 2, Math.max(1, x)), Math.min(world.h - 2, Math.max(1, y)));
  const spot = v3();

  function rig(id) {
    if (!rigs.has(id)) {
      const who = byId[id], bird = createBird(plate, who.kind, who.look, { ground: (x, z) => at(x, -z), seed: rigs.size + 1, calm }), held = [0, 1, 2].map((i) => { const m = new THREE.Mesh(shape("peanut"), material); m.position.set((i - (i ? 1.5 : 0)) * 0.012, -0.012 - (i ? 0.004 : 0), -i * 0.006); m.rotation.y = Math.PI / 2 + i * 0.3; m.visible = false; bird.bill.add(m); return m; });
      bird.root.name = id;
      group.add(bird.root);
      casts.add(bird.mesh);
      rigs.set(id, Object.assign(bird, { held }));
    }
    return rigs.get(id);
  }
  // The birds live in steps of a twelfth of a second. What moved in the last two is drawn along a curve through the middle
  // of each, so that nobody turns a corner at a tick; and what is counted, hops and pecks, goes evenly from one to the next.
  const was = new WeakMap(), mix = (a, b, k) => a + (b - a) * k, leap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 1.5;
  const flat = (b) => ({ x: b.x, y: b.y, z: b.z - b.lift, yaw: b.yaw, lift: b.lift, hops: b.hops, pecks: b.pecks, pose: b.pose ?? {}, air: b.at === "air" });
  function between(b, k) {
    const { a, o } = was.get(b) ?? {}, c = flat(b);
    if (!a || leap(a, c)) return c;
    const p = o && !leap(o, a) ? o : a, curve = (key) => { const m = (p[key] + a[key]) / 2, n = (a[key] + c[key]) / 2; return mix(mix(m, a[key], k), mix(a[key], n, k), k); }, turn = (f, g) => Math.atan2(Math.sin(g - f), Math.cos(g - f)), pose = { ...c.pose };
    for (const key in pose) if (key in a.pose) pose[key] = mix(a.pose[key], pose[key], k);
    // A hop or a peck that was given up is finished all the same, and a new count does not run backwards.
    const count = (key) => (c[key] >= a[key] ? mix(a[key], c[key], k) : c[key]);
    return { ...c, pose, x: curve("x"), y: curve("y"), z: curve("z"), yaw: a.yaw + turn(a.yaw, c.yaw) * k, lift: mix(a.lift, c.lift, k), hops: count("hops"), pecks: count("pecks") };
  }
  const spun = (f) => f.t * 3 + (f.k ?? f.fall ?? 0) * 9, HIGH = { crow: 0.1, magpie: 0.1, robin: 0.035 };
  function put(id, { x, y, z, yaw, pose = {}, lift = 0, hops = 0, pecks = 0, air = false, holds = null, stack = 1 }, dt, big = 1) {
    const r = rig(id), hop = hops - Math.floor(hops);
    if (!r.root.visible) r.body.reset();
    r.root.visible = r.shown = true;
    if (hop > 0) lift = HIGH[r.kind] * 4 * hop * (1 - hop);
    // A robin a few metres off would be a dot, so it is drawn larger there than on the arm of the bench.
    const near = r.kind === "robin" && big === 1 ? 0.74 + 0.26 * THREE.MathUtils.smoothstep(spot.set(x, z, -y).distanceTo(camera.position), 1.2, 2.8) : 1;
    r.move(dt, [x, z + lift, -y], yaw, r.size * big * near, { air, lift, hops, pecks, pose });
    r.held.forEach((m, i) => { m.visible = !!holds && i < (stack || 1); if (m.visible) { m.geometry = shape(holds); m.position.y = GIFT_KINDS.includes(holds) ? -0.004 : -0.014; } });
  }

  return {
    /** The ground round a seat, for whoever has to walk on it, and the high places a crow can watch from. */
    land(seat) {
      const f = seat.f * rad, perches = [], add = (x, y, z) => { const dx = x - seat.x, dy = y - seat.y, d = Math.hypot(dx, dy), aside = Math.abs((((Math.atan2(dx, dy) - f) % 6.2832) + 9.4248) % 6.2832 - 3.1416); if (d > 5 && d < 34 && aside < 1.35) perches.push({ x, y, z, score: d + aside * 9 }); };
      if (leaf > 0.35) for (const [x, y, , spread] of world.trees) {
        if (Math.hypot(x - seat.x, y - seat.y) > 40) continue;
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + x, r = Math.min(4, spread) * 0.45 * (k ? 1 : 0), px = x + 0.5 + Math.cos(a) * r, py = y + 0.5 + Math.sin(a) * r, z = heightAt(world, px, py, CROWN); if (z - at(px, py) > 3) add(px, py, z + 0.12); }
      } else for (const [x, y, z] of trunks.tips) add(x, y, z);
      // Walls, roofs and whatever else the scan found solid, at its edge.
      for (let a = 0; a < 40; a++) { const g = f + (a / 39 - 0.5) * 2.4; for (let d = 6; d < 30; d += 0.5) { const x = seat.x + Math.sin(g) * d, y = seat.y + Math.cos(g) * d; if (x < 3 || y < 3 || x > world.w - 3 || y > world.h - 3) break; const h = heightAt(world, x, y, SOLID) - at(x, y); if (h < 1.6) continue; const px = x + Math.sin(g) * 0.7, py = y + Math.cos(g) * 0.7, top = heightAt(world, px, py, SOLID); if (heightAt(world, px, py, CROWN) - top < 0.5) add(px, py, top + 0.03); break; } }
      for (const s of world.seats) if (s.id !== seat.id && s.back) { const d = Math.hypot(s.x - seat.x, s.y - seat.y); if (d < 26) { const a = s.f * rad; add(s.x - Math.sin(a) * 0.317, s.y - Math.cos(a) * 0.317, at(s.x, s.y) + 0.9); } }
      perches.sort((a, b) => a.score - b.score);
      return {
        height: at, perches: perches.slice(0, 26),
        free(x, y) {
          if (x < 3 || y < 3 || x > world.w - 3 || y > world.h - 3 || heightAt(world, x, y, SOLID) - at(x, y) > 0.45 || fenced(world, x, y, 0.16)) return false;
          // Not under the seat, nor through the shins of whoever is on it.
          const dx = x - seat.x, dy = y - seat.y, across = dx * Math.cos(f) - dy * Math.sin(f), ahead = dx * Math.sin(f) + dy * Math.cos(f);
          if (Math.abs(across) < 1.05 && ahead > -0.45 && ahead < (seat.kind === "table" ? OVER_TABLE : 1.32)) return false;
          const kind = ground.kind(x, y);
          return kind !== "water" && kind !== "road";
        },
      };
    },
    /** Puts everybody where they are, `dt` seconds on. `k` is how much of the last step has been taken. `extra` are birds somewhere else: { id, x, y, z, yaw, pose }, drawn large from above. */
    show(flock, extra = [], big = 1, k = 1, dt = 0) {
      for (const r of rigs.values()) r.shown = false;
      if (flock) for (const b of flock.birds) if (!b.hidden && !extra.some((e) => e.id === b.id)) put(b.id, { ...between(b, k), holds: b.holds, stack: b.stack }, dt);
      for (const e of extra) put(e.id, e, dt, big);
      for (const r of rigs.values()) if (!r.shown) r.root.visible = false;
      const counts = { peanut: 0, walnut: 0, crumb: 0 };
      for (const f of flock?.food ?? []) { const m = plenty[f.kind], a = f.state === "ground" ? f : was.get(f) ?? f; if (counts[f.kind] < 44) m.setMatrixAt(counts[f.kind]++, M.compose(spot.set(mix(a.x, f.x, k), mix(a.z, f.z, k), -mix(a.y, f.y, k)), Q.setFromEuler(f.state === "ground" ? E.set(0, (f.spin ??= f.x * 9), 0) : E.set(mix(a.spun ?? spun(f), spun(f), k), f.spin ?? 0, 0)), v3(1.15, 1.15, 1.15))); }
      for (const [kind, m] of Object.entries(plenty)) { m.count = counts[kind]; m.visible = !!counts[kind]; m.instanceMatrix.needsUpdate = true; }
      presents.forEach((m, i) => { const g = flock?.gifts[i]; m.visible = !!g; if (g) { m.geometry = shape(g.kind); m.position.set(g.x, g.z + 0.002, -g.y); m.rotation.y = g.x * 7; } });
    },
    /** Notes where everybody is, before the birds take a step. */
    note(flock) { for (const b of flock.birds) was.set(b, { a: flat(b), o: was.get(b)?.a }); for (const f of flock.food) was.set(f, { x: f.x, y: f.y, z: f.z, spun: spun(f) }); },
    ABOVE,
    /** Where a bird's body is in the picture, from -1 to 1 each way. */
    find(id, out) { const r = rigs.get(id); if (!r?.root.visible) return null; return out.set(...r.head).project(camera); },
    dispose() { for (const g of Object.values(shapes)) g.dispose(); },
  };
}
