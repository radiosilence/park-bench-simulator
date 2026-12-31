import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";
import { isLit } from "../sim/hours.js";
import { gullies } from "../sim/kerbs.js";
import { heightAt, SOLID } from "../sim/world.js";

const COOKS = new Set(["restaurant", "cafe", "sandwiches", "kebabs", "fried chicken", "chicken", "noodles", "bakery", "tacos"]);
const PUFFS = 220, NEAR = 70, FLUES = 130, APART = 45; // metres from the eye within which a road throws up spray and a drain steams, and a flue does; and from one drain to the next
// How each sort of puff goes: seconds it lasts, metres across at first and at last, how fast it rises, how far the wind has it, and how much it hides.
const SORTS = { spray: [0.75, 0.16, 0.95, 0.9, 0.25, 0.42], drain: [3.4, 0.1, 0.8, 0.32, 0.7, 0.34], flue: [5.5, 0.28, 2.1, 0.85, 1, 0.4] };
const { clamp } = THREE.MathUtils, smooth = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/** Where the gutters drain, by turns on one side of a road and the other, and where the kitchens let out their steam. */
function outlets(world, at) {
  const drains = [], flues = [];
  // One grate in two steams where the gutters have grates; elsewhere the places are worked out along the road.
  gullies(world).forEach(({ x, y }, i) => { if (i % 2) drains.push({ x, y, z: at(x, y) + 0.02 }); });
  if (!world.kerbs) for (const { k, w, p } of world.lines) {
    if (k !== "road") continue;
    let left = APART * 0.4, side = 1;
    for (let i = 0; i + 1 < p.length; i++) {
      const [[ax, ay], [bx, by]] = [p[i], p[i + 1]], l = Math.hypot(bx - ax, by - ay);
      for (; left < l; left += APART) { const u = left / l, x = ax + (bx - ax) * u + ((by - ay) / l) * side * (w / 2 - 0.3), y = ay + (by - ay) * u - ((bx - ax) / l) * side * (w / 2 - 0.3); drains.push({ x, y, z: at(x, y) + 0.02 }); side = -side; }
      left -= l;
    }
  }
  for (const shop of world.shops ?? []) if (COOKS.has(shop.trade)) {
    // It comes up over the roof behind the front, towards the back of the house.
    const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), back = 5.5, x = (ax + bx) / 2 - ((by - ay) / l) * back, y = (ay + by) / 2 + ((bx - ax) / l) * back;
    flues.push({ shop, x, y, z: heightAt(world, x, y, SOLID) + 0.7 });
  }
  return { drains, flues };
}

/** What hangs in the air for a moment: spray off the wheels on a wet road, and in the cold the steam from the drains and from the kitchens that are open. */
export function createVapour(world, plate, { calm = false, phone = false } = {}) {
  const at = (x, y) => heightAt(world, clamp(x, 1, world.w - 2), clamp(y, 1, world.h - 2)), { drains, flues } = outlets(world, at), most = phone ? 90 : PUFFS;
  const g = new THREE.InstancedBufferGeometry(), where = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("puff", where); g.setAttribute("how", how);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: plate, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 puff; attribute vec3 how; varying vec2 vAt; varying vec3 vHow, vWorld;
      void main() { vAt = position.xy; vHow = how; vWorld = puff.xyz; vec4 eye = viewMatrix * vec4(puff.xyz, 1.0); eye.xy += position.xy * puff.w; gl_Position = projectionMatrix * eye; }`,
    fragmentShader: /* glsl */ `${PLATE_GLSL} varying vec2 vAt; varying vec3 vHow, vWorld;
      void main() {
        float r = length(vAt), n = noise2(vAt * 2.3 + vHow.y * 40.0) * 0.65 + noise2(vAt * 5.7 - vHow.y * 9.0) * 0.35, a = smoothstep(0.0, 0.3, 0.86 - r - n * (0.4 + 0.5 * vHow.x)) * vHow.z;
        if (a < 0.01) discard;
        above = max(0.0, vWorld.y - texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r);
        lightHere(vWorld);
        gl_FragColor = vec4(plate(vec3(0.95, 0.96, 0.97), 0.25, hazeSmooth(distance(vWorld, cameraPosition))), a);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 20; g.instanceCount = 0;
  const puffs = [], due = new Map();
  /** So many a second from one place, however long the picture takes. */
  function send(name, rate, dt, make) { let owed = (due.get(name) ?? Math.random()) + rate * dt; for (; owed >= 1; owed--) if (puffs.length < most) puffs.push({ age: 0, seed: Math.random(), ...make() }); due.set(name, owed); }
  const by = (spread) => (Math.random() - 0.5) * spread;
  return {
    mesh,
    get any() { return g.instanceCount > 0; },
    /** Goes on by dt seconds. now is the weather, driving whatever drives near by and minute the time of day. */
    move(dt, { x: ex, z: ez }, now, driving, minute) {
      const wind = now.wind * 0.3, cold = smooth(now.temp, 10, 3), hot = smooth(now.temp, 18, 6), wet = smooth(now.wet, 0.3, 0.8) * (now.lying > 0.5 ? 0 : 1), off = (p) => Math.hypot(p.x - ex, p.y + ez);
      if (!calm && dt > 0) {
        if (wet > 0) for (const v of driving) if (v.speed > 2.5) {
          const e = Math.sin(v.yaw), n = Math.cos(v.yaw), tail = v.bus ? 4.2 : 1.7, high = v.bus ? 1.15 : 0.75;
          send(v.id, wet * v.speed * (v.bus ? 3.4 : 1.7), dt, () => { const s = Math.random() < 0.5 ? high : -high, x = v.x - e * tail + n * s, y = v.y - n * tail - e * s; return { sort: "spray", much: wet, x: x + by(0.3), y: y + by(0.3), z: at(x, y) + 0.12, e: e * v.speed * 0.35 + by(0.7), n: n * v.speed * 0.35 + by(0.7) }; });
        }
        if (cold > 0) for (const p of drains) if (off(p) < NEAR) send(p, 5, dt, () => ({ sort: "drain", much: cold, x: p.x + by(0.3), y: p.y + by(0.3), z: p.z, e: 0, n: 0 }));
        if (hot > 0) for (const p of flues) if (off(p) < FLUES && isLit(p.shop, minute)) send(p, 3.4, dt, () => ({ sort: "flue", much: hot, x: p.x + by(0.2), y: p.y + by(0.2), z: p.z, e: 0, n: 0 }));
      }
      let k = 0;
      for (let i = puffs.length; i--;) {
        const q = puffs[i], [lasts, , , rises, blown] = SORTS[q.sort];
        if ((q.age += dt / lasts) >= 1) { puffs.splice(i, 1); continue; }
        const slow = Math.exp(-dt * 2.2);
        q.e *= slow; q.n *= slow;
        q.x += (q.e + now.east * wind * blown) * dt; q.y += (q.n + now.north * wind * blown) * dt; q.z += rises * (1 - 0.6 * q.age) * dt;
      }
      for (const q of puffs) { const [, from, to, , , hides] = SORTS[q.sort]; where.setXYZW(k, q.x, q.z, -q.y, from + (to - from) * q.age ** 0.6); how.setXYZ(k++, q.age, q.seed, hides * q.much * (1 - q.age) * smooth(q.age, 0, 0.06)); }
      g.instanceCount = k;
      mesh.visible = k > 0;
      where.needsUpdate = how.needsUpdate = true;
    },
  };
}
