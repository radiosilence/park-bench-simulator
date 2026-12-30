import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex);
const LYING = 1.32; // radians it is over from upright, which keeps the end of it out of the grass

/** The twig that lies by a player's boots until it is stood in the ground, and the ring that shows where it would go. */
export function createTwig(world, plate) {
  const b = builder(), BARK = c("#7a5a3e"), LEAF = c("#e8a33a");
  b.tube([[0, -0.03, 0, 0.007], [0.008, 0.12, 0.004, 0.006], [0.002, 0.27, 0, 0.004]], BARK, { sides: 6 });
  b.tube([[0.006, 0.15, 0.003, 0.0045], [-0.05, 0.23, 0.01, 0.0028]], BARK, { sides: 5 });
  const leaf = (x, y, z, turn, size) => {
    const at = (u, v) => [x + (Math.cos(turn) * u - Math.sin(turn) * v) * size, y + (Math.sin(turn) * u + Math.cos(turn) * v) * size, z + Math.abs(v) * size * 0.3], pts = [[0, 0], [0.35, 0.3], [0.8, 0.26], [1.2, 0], [0.8, -0.26], [0.35, -0.3]].map(([u, v]) => at(u, v));
    for (let i = 1; i + 1 < pts.length; i++) b.tri(pts[0], pts[i], pts[i + 1], LEAF, 0);
  };
  leaf(0.002, 0.265, 0, 0.7, 0.085);
  leaf(-0.05, 0.23, 0.01, 2.3, 0.07);
  const twig = new THREE.Mesh(b.geometry(), solidMaterial(plate, { near: true }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.125, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfffaf0, depthTest: false, transparent: true }));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16).rotateX(-Math.PI / 2), ring.material);
  ring.add(dot);
  ring.renderOrder = 50;
  dot.renderOrder = 51;
  twig.visible = ring.visible = false;
  const group = new THREE.Group();
  group.add(twig, ring);
  const put = (mesh, spot) => { mesh.visible = !!spot; if (spot) mesh.position.set(spot.x, heightAt(world, spot.x, spot.y) + 0.01, -spot.y); };
  return {
    group, twig,
    /** Shows the twig standing at a spot, or with `lying`, a bearing, on its side there; or not at all. */
    show(spot, lying = null) {
      put(twig, spot);
      twig.rotation.set(lying === null ? 0 : LYING, lying === null ? 0 : -lying, 0, "YXZ");
      if (lying !== null) twig.position.y = spot.z;
    },
    point: (spot) => put(ring, spot),
  };
}

/** Where a line of sight meets the ground, or null when it goes over everything within reach. */
export function groundAlong(world, camera, u, v, reach = 40) {
  const from = camera.position, dir = new THREE.Vector3(u, v, 0.5).unproject(camera).sub(from).normalize();
  let before = 0;
  for (let t = 0.4; t < reach; before = t, t += 0.15) {
    const x = from.x + dir.x * t, y = -(from.z + dir.z * t);
    if (from.y + dir.y * t > heightAt(world, x, y)) continue;
    let [a, b] = [before, t];
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (from.y + dir.y * m > heightAt(world, from.x + dir.x * m, -(from.z + dir.z * m))) a = m; else b = m; }
    return { x: from.x + dir.x * b, y: -(from.z + dir.z * b), distance: b };
  }
  return null;
}
