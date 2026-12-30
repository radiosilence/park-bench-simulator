import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex), BRICKS = c("#b9694c"), COPING = c("#c4795a"), M = new THREE.Matrix4();
const SOIL = 0.42; // metres up to the top of the soil in a raised bed

/** The small greens along the main road: raised beds, garden walls and flowers. */
export function createGreens(world, plate, palette, ground, casts, { month = 6 } = {}) {
  const group = new THREE.Group(), show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return mesh; };

  // --- raised beds: a low brick wall with a coping, and grass up to the brim.
  if (world.beds.length) {
    const wall = builder(), top = [];
    // Garden walls, straight on both sides with a pillar at each end.
    for (const { p, h } of world.walls) for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, za = heightAt(world, ax, ay), zb = heightAt(world, bx, by);
      const slab = (u0, u1, half, lo, hi, colour) => { const q = (u, s, up) => [ax + dx * u - dy * s, za + ((zb - za) * u) / l + up, -(ay + dy * u + dx * s)], [a, b, e, f] = [[u0, -half], [u1, -half], [u1, half], [u0, half]]; for (const [m, n] of [[a, b], [b, e], [e, f], [f, a]]) wall.quad(q(...m, lo), q(...n, lo), q(...n, hi), q(...m, hi), colour); wall.quad(q(...a, hi), q(...b, hi), q(...e, hi), q(...f, hi), colour); };
      slab(0, l, 0.14, -0.4, h - 0.1, palette.bricks[1]); slab(-0.05, l + 0.05, 0.2, h - 0.1, h, palette.kerb);
      for (const u of [0, l]) { slab(u - 0.24, u + 0.24, 0.24, -0.4, h + 0.3, palette.bricks[1]); slab(u - 0.3, u + 0.3, 0.3, h + 0.3, h + 0.42, palette.kerb); }
    }
    for (const { p, h } of world.beds) {
      const ring = p.slice(0, -1), turn = ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0) > 0 ? 1 : -1;
      const base = ring.map(([x, y]) => heightAt(world, x, y)), inner = (i, by) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], e = ring[(i + 1) % ring.length], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(-turn * (r[1] - q[1])) / l, (turn * (r[0] - q[0])) / l]; }, [u, v] = [n(a, b), n(b, e)], k = by / Math.max(0.4, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k]; };
      ring.forEach((_, i) => {
        const j = (i + 1) % ring.length, q = (n, by, up) => { const [x, y] = inner(n, by); return [x, base[n] + up, -y]; };
        const face = (by, lo, hi, colour) => wall.quad(q(i, by, lo), q(j, by, lo), q(j, by, hi), q(i, by, hi), colour), flat = (from, to, up, colour) => wall.quad(q(i, from, up), q(j, from, up), q(j, to, up), q(i, to, up), colour);
        face(0, -0.4, h - 0.07, BRICKS); face(-0.03, h - 0.07, h, COPING); face(0.25, SOIL - 0.1, h, COPING);
        flat(-0.03, 0.25, h, COPING); flat(-0.03, 0, h - 0.07, COPING);
      });
      const lip = ring.map((_, i) => inner(i, 0.2)), up = (i) => [lip[i][0], base[i] + SOIL, -lip[i][1]];
      for (const t of THREE.ShapeUtils.triangulateShape(lip.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const i of t) top.push(...up(i));
    }
    const COURSES = /* glsl */ `
      if (abs(n.y) < 0.2) {
        vec2 q = vec2(dot(vWorld.xz, normalize(vec2(-n.z, n.x))) / 0.225, vWorld.y / 0.075);
        q.x += 0.5 * mod(floor(q.y), 2.0);
        vec2 joint = abs(fract(q) - 0.5), w = fwidth(q) + 0.04;
        float line = max(smoothstep(0.5 - w.x, 0.5, joint.x), smoothstep(0.5 - w.y, 0.5, joint.y));
        paper *= (1.0 + (hash21(floor(q)) - 0.5) * 0.16) * (1.0 - 0.14 * line * (1.0 - smoothstep(8.0, 22.0, d)));
      }`;
    casts.add(show(new THREE.Mesh(wall.geometry(), solidMaterial(plate, { marks: COURSES }))));
    const turf = new THREE.BufferGeometry();
    turf.setAttribute("position", new THREE.Float32BufferAttribute(top, 3));
    const lawn = ground.material.clone();
    lawn.uniforms = ground.uniforms;
    lawn.side = THREE.DoubleSide;
    lawn.vertexShader = "varying vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }";
    show(new THREE.Mesh(turf, lawn));
  }

  // --- flowerbeds, planted for the season.
  const plants = [], inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
  for (const [n, p] of world.flowers.entries()) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    for (let y = Math.min(...ys), r = 0; y < Math.max(...ys); y += 0.32, r++) for (let x = Math.min(...xs) + (r % 2) * 0.18; x < Math.max(...xs); x += 0.36) { const s = Math.abs(Math.sin(x * 91.7 + y * 47.3) * 437.58) % 1; if (inside([x, y], p)) plants.push({ x: x + (s - 0.5) * 0.3, y: y + (((s * 7) % 1) - 0.5) * 0.3, s, n }); }
  }
  if (plants.length) {
    const leaf = builder(), bloom = builder(), paint = solidMaterial(plate), COLOURS = (month < 3 || month > 9 ? ["#e9c13c", "#7d5a9a", "#f2ead6"] : month < 5 ? ["#d6503a", "#f0c23a", "#f2ead6"] : ["#d6503a", "#e58a3a", "#d77f9a"]).map(c);
    leaf.add(new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), c("#6f8f3f"), new THREE.Matrix4().makeScale(0.24, 0.16, 0.22));
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.03 + i * 0.024; bloom.add(new THREE.SphereGeometry(1, 5, 3), c("#ffffff"), new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, 0.175 - r * 0.35, Math.sin(a) * r), new THREE.Quaternion(), new THREE.Vector3(0.045, 0.026, 0.045))); }
    for (const [b, tinted] of [[leaf, false], [bloom, true]]) {
      const mesh = new THREE.InstancedMesh(b.geometry(), paint, plants.length);
      plants.forEach((q, i) => { mesh.setMatrixAt(i, M.makeRotationY(q.s * 6.28).scale(new THREE.Vector3(0.75 + q.s * 0.5, 0.7 + q.s * 0.8, 0.75 + q.s * 0.5)).setPosition(q.x, heightAt(world, q.x, q.y) - 0.01, -q.y)); if (tinted) mesh.setColorAt(i, COLOURS[(q.n + (q.s > 0.72 ? 1 : 0)) % 3]); });
      show(mesh);
    }
  }
  return group;
}
