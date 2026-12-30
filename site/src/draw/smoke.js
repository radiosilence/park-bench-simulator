import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";

/** The day's wind near the ground: a direction that wanders and gusts that come and go, in metres a second. */
export function createWind(seed = 1) {
  const base = (seed % 628) / 100, wave = (t, k) => Math.sin(t * k + seed) * 0.6 + Math.sin(t * k * 2.7 + seed * 1.7) * 0.4;
  return (t) => { const a = base + wave(t, 0.05) * 0.5, s = 0.34 + 0.26 * wave(t, 0.11) + 0.1 * wave(t, 0.5); return [Math.cos(a) * s, Math.sin(a) * s]; };
}

const TRAIL = 110, LIFE = 5.2, PUFFS = 40;

/** Smoke: one thread off the burning end, and clouds breathed out. The scan lights it, so it shows where the sun comes in. */
export function createSmoke(world, plate, wind) {
  const thread = [], puffs = [], group = new THREE.Group();
  const lit = /* glsl */ `
    ${PLATE_GLSL}
    vec3 smoke(vec3 at) { float ground = texture(uField, vec2(at.x, -at.z) / uWorld).r; return mix(vec3(1.0, 0.985, 0.94), vec3(0.42, 0.50, 0.60), max(shadeInk(at, at.y - ground), midInk(at))); }`;
  const ribbon = new THREE.BufferGeometry(), place = new Float32Array(TRAIL * 2 * 3), info = new Float32Array(TRAIL * 2 * 2), index = [];
  for (let i = 0; i + 1 < TRAIL; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  ribbon.setAttribute("position", new THREE.BufferAttribute(place, 3));
  ribbon.setAttribute("info", new THREE.BufferAttribute(info, 2)); // which edge, and age from 0 to 1
  ribbon.setIndex(index);
  const ribbonMesh = new THREE.Mesh(ribbon, new THREE.ShaderMaterial({
    uniforms: plate, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "attribute vec2 info; varying vec2 vInfo; varying vec3 vWorld; void main() { vInfo = info; vWorld = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }",
    fragmentShader: `${lit} varying vec2 vInfo; varying vec3 vWorld;
      void main() {
        float across = 1.0 - abs(vInfo.x), age = vInfo.y;
        float torn = noise2(vec2(vInfo.x * 1.6 + age * 7.0, vWorld.y * 16.0 - uClock * 1.2)) * smoothstep(0.1, 0.7, age);
        float a = smoothstep(0.0, 0.35, across - torn * 0.85) * 0.72 * pow(1.0 - age, 1.25);
        if (a < 0.01) discard;
        gl_FragColor = vec4(smoke(vWorld), a);
      }`,
  }));
  const cloud = new THREE.InstancedBufferGeometry();
  cloud.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  cloud.setIndex([0, 1, 2, 0, 2, 3]);
  const where = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
  cloud.setAttribute("puff", where);
  cloud.setAttribute("how", how);
  const cloudMesh = new THREE.Mesh(cloud, new THREE.ShaderMaterial({
    uniforms: plate, transparent: true, depthWrite: false,
    vertexShader: "attribute vec4 puff; attribute vec3 how; varying vec2 vAt; varying vec3 vHow; varying vec3 vWorld; void main() { vAt = position.xy; vHow = how; vec4 eye = viewMatrix * vec4(puff.xyz, 1.0); eye.xy += position.xy * puff.w; vWorld = puff.xyz + (transpose(mat3(viewMatrix)) * vec3(position.xy * puff.w, 0.0)); gl_Position = projectionMatrix * eye; }",
    fragmentShader: `${lit} varying vec2 vAt; varying vec3 vHow; varying vec3 vWorld;
      void main() {
        float r = length(vAt), n = noise2(vAt * 2.1 + vHow.y * 40.0 + uClock * 0.25) * 0.65 + noise2(vAt * 5.2 - vHow.y * 9.0 - uClock * 0.3) * 0.35;
        float a = smoothstep(0.0, 0.42, 0.88 - r - n * (0.45 + 0.5 * vHow.x)) * vHow.z * (1.0 - vHow.x) * smoothstep(0.0, 0.05, vHow.x);
        if (a < 0.008) discard;
        gl_FragColor = vec4(smoke(vWorld), a);
      }`,
  }));
  for (const m of [ribbonMesh, cloudMesh]) { m.frustumCulled = false; m.renderOrder = 20; group.add(m); }
  const side = new THREE.Vector3(), tangent = new THREE.Vector3(), towards = new THREE.Vector3();
  let clock = 0, due = 0;
  return {
    group,
    /** A lungful, sent from `from` along `dir` over the next second; `thick` is how much of what is behind it shows. */
    breathe(from, dir, much = 1, thick = 0.62) { for (let i = 0; i < 18 * much; i++) puffs.push({ wait: i * 0.05, p: from.clone(), v: dir.clone().multiplyScalar(1.5 - i * 0.05).add(new THREE.Vector3((Math.random() - 0.5) * 0.42, (Math.random() - 0.4) * 0.3, (Math.random() - 0.5) * 0.42)), age: 0, thick, seed: Math.random(), size: 0.022 + 0.012 * Math.random() }); },
    /** Moves everything on. `source` is the burning end, or null; `strength` is how much it gives off. */
    update(dt, camera, source, strength = 1) {
      clock += dt;
      const [wx, wy] = wind(clock);
      due -= dt;
      if (source && due <= 0) { due = 0.045; thread.unshift({ p: source.clone(), age: 0, phase: Math.random(), strength }); if (thread.length > TRAIL) thread.pop(); }
      for (const q of thread) {
        q.age += dt / LIFE;
        const free = Math.min(1, q.age * 5), curl = Math.sin(q.p.y * 9 - clock * 2.2) * 0.075 * free;
        q.p.x += (wx * free * 0.6 + curl + Math.sin(clock * 1.3 + q.phase) * 0.02 * free) * dt;
        q.p.z += (-wy * free * 0.6 + Math.cos(q.p.y * 7 - clock * 1.7) * 0.07 * free) * dt;
        q.p.y += (0.29 - 0.13 * q.age) * dt;
      }
      while (thread.length && thread.at(-1).age >= 1) thread.pop();
      thread.forEach((q, i) => {
        tangent.subVectors(thread[Math.max(0, i - 1)].p, thread[Math.min(thread.length - 1, i + 1)].p);
        side.crossVectors(tangent, towards.subVectors(camera.position, q.p)).normalize().multiplyScalar(0.0019 + 0.085 * q.age ** 1.2);
        place.set([q.p.x - side.x, q.p.y - side.y, q.p.z - side.z, q.p.x + side.x, q.p.y + side.y, q.p.z + side.z], i * 6);
        info.set([-1, Math.min(1, q.age + (1 - q.strength)), 1, Math.min(1, q.age + (1 - q.strength))], i * 4);
      });
      ribbon.setDrawRange(0, Math.max(0, thread.length - 1) * 6);
      ribbon.attributes.position.needsUpdate = ribbon.attributes.info.needsUpdate = true;
      ribbonMesh.visible = thread.length > 2;

      let n = 0;
      for (const q of puffs) {
        if ((q.wait -= dt) > 0) continue;
        q.age += dt / 4.2;
        q.v.multiplyScalar(Math.exp(-dt * 1.9));
        q.p.addScaledVector(q.v, dt);
        q.p.x += wx * 0.7 * dt; q.p.z -= wy * 0.7 * dt; q.p.y += 0.05 * dt;
        if (n < PUFFS && q.age < 1) { where.setXYZW(n, q.p.x, q.p.y, q.p.z, q.size + 0.34 * q.age ** 0.7); how.setXYZ(n++, q.age, q.seed, q.thick); }
      }
      for (let i = puffs.length; i--;) if (puffs[i].age >= 1) puffs.splice(i, 1);
      cloud.instanceCount = n;
      where.needsUpdate = how.needsUpdate = true;
      cloudMesh.visible = n > 0;
    },
    get any() { return ribbonMesh.visible || cloudMesh.visible; },
    clear() { thread.length = puffs.length = 0; },
  };
}
