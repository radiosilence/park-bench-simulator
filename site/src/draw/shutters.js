// The shutters that come down over some of the fronts when they shut, and go up when they open. None is drawn while all of them are up.
import * as THREE from "three";
import { solidMaterial } from "./plate.js";
import { face, openingOf } from "./shopfronts.js";
import { closed } from "../sim/hours.js";

const METALS = ["#a9b0ae", "#8f9a9b", "#b7b3a4", "#7f8b90"].map((hex) => new THREE.Color(hex)), RAIL = 0.09, OUT = 0.215;
const SLATS = /* glsl */ `
  float slat = fract(vWorld.y / 0.15), near = 1.0 - smoothstep(35.0, 80.0, d);
  paper *= 1.0 - 0.2 * near * step(slat, 0.22) + 0.07 * near * step(0.8, slat);`;

export function createShutters(world, plate, ground) {
  const shape = new THREE.BufferGeometry(), at = new THREE.Vector3(), m = new THREE.Matrix4(), group = new THREE.Group();
  const list = world.shops.filter(({ hours }) => hours?.roller).map((shop) => {
    const f = face(null, shop.wall, ground), { s0, s1, head } = openingOf(shop, f.l), a = new THREE.Vector3(...f.at(s0, head, OUT)), along = new THREE.Vector3(...f.at(s1, head, OUT)).sub(a), out = new THREE.Vector3(...f.at(s0, head, OUT + 1)).sub(a);
    return { shop, a, along, out, head: head + 0.02 };
  });
  // A square metre hung by its upper edge, for the slats, and again for the rail under them.
  shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0]), 3));
  shape.setAttribute("normal", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  shape.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(18).fill(1), 3));
  shape.setAttribute("base", new THREE.BufferAttribute(new Float32Array(6), 1));
  const mesh = new THREE.InstancedMesh(shape, solidMaterial(plate, { marks: SLATS }), Math.max(1, list.length * 2));
  mesh.frustumCulled = mesh.visible = false;
  mesh.setColorAt(0, METALS[0]);
  group.add(mesh);
  let shown = null, holds = null;
  return {
    group,
    /** Puts each where it is at a minute. The one of a shop with somebody `inside` waits for them. */
    show(t, inside = null) {
      if (t === shown && inside === holds) return;
      shown = t; holds = inside;
      let n = 0;
      list.forEach(({ shop, a, along, out, head }, i) => {
        const drop = closed(shop, t) * head, metal = METALS[i % METALS.length];
        if (drop <= 0 || shop === inside) return;
        m.makeBasis(along, at.set(0, drop, 0), out).setPosition(a);
        mesh.setMatrixAt(n, m); mesh.setColorAt(n++, metal);
        m.makeBasis(along, at.set(0, RAIL, 0), out).setPosition(a.x + out.x * 0.02, a.y - drop + RAIL, a.z + out.z * 0.02);
        mesh.setMatrixAt(n, m); mesh.setColorAt(n++, SHADE[i % METALS.length]);
      });
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}
const SHADE = METALS.map((metal) => metal.clone().multiplyScalar(0.62));
