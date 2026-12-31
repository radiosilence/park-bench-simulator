import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { createCan } from "./lager.js";
import { paperCup } from "./coffee.js";
import { poured } from "./glass.js";
import { crumpled, emptyPacket, lolly, popCan, wingsBox } from "./fare.js";
import { footing } from "../sim/sides.js";
import { heightAt } from "../sim/world.js";

const c = (hex) => new THREE.Color(hex), TAU = Math.PI * 2, NEAR = 4.5; // metres from the seat for the sharp shadow
/** How each looks: how high its middle is standing and lying, and how far it is over when it lies. */
const MAKES = {
  can: { stands: 0.035, lies: 0.035, over: 0 },
  cup: { stands: 0.057, lies: 0.039, over: Math.PI / 2 },
  butt: { stands: 0.004, lies: 0.004, over: 0 },
  peel: { stands: 0.008, lies: 0.008, over: 0 },
  box: { stands: 0.027, lies: 0.027, over: 0 },
  wrapper: { stands: 0.026, lies: 0.026, over: 0 },
  packet: { stands: 0.018, lies: 0.018, over: 0 },
  stick: { stands: 0.002, lies: 0.002, over: 0 },
  tin: { stands: 0.058, lies: 0.034, over: Math.PI / 2 },
  beaker: { stands: 0.066, lies: 0.037, over: Math.PI / 2 },
};

/** What has been finished with: beside whoever had it, in the air, and wherever it came down. */
export function createEmpties(world, plate, near) {
  const group = new THREE.Group(), material = solidMaterial(plate, { near: true }), models = {}, drawn = new Map();
  let seat = null;
  const shape = (k) => {
    const b = builder();
    if (k === "cup") paperCup(b, new THREE.Matrix4().makeTranslation(0, -MAKES.cup.stands, 0));
    if (k === "butt") { b.tube([[-0.011, 0, 0, 0.0036], [0.006, 0, 0, 0.0036]], c("#efe6d0"), { sides: 8 }); b.tube([[0.006, 0, 0, 0.0036], [0.0095, 0.0004, 0, 0.0034], [0.012, 0, 0, 0.002]], c("#5d5a55"), { sides: 8 }); }
    if (k === "peel") for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.018, 0.021, 0.004, 7), c(i % 2 ? "#f6dba8" : "#f08a24"), new THREE.Matrix4().makeTranslation(0.018 * Math.cos(i * 2.2), i * 0.0025 - 0.005, 0.018 * Math.sin(i * 2.2)));
    if (k === "box") wingsBox({ shut: true, into: b });
    if (k === "wrapper") crumpled(b);
    if (k === "packet") emptyPacket(b);
    if (k === "stick") lolly(b, new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, -0.041, 0)), { left: 0 });
    if (k === "beaker") poured(b, "pint", new THREE.Matrix4().makeTranslation(0, -MAKES.beaker.stands, 0), { left: 0, soft: true });
    if (k === "tin") popCan(b, new THREE.Matrix4().makeTranslation(0, -MAKES.tin.stands, 0));
    const mesh = new THREE.Mesh(b.geometry(), material);
    if (k === "box") mesh.geometry.translate(0, -MAKES.box.stands, 0);
    return mesh;
  };
  /** One of them, with its middle at the origin. */
  function make(k) {
    if (!models[k]) {
      models[k] = new THREE.Group();
      const mesh = k === "can" ? createCan(plate) : shape(k);
      if (k === "can") { mesh.scale.set(1.12, 0.42, 0.86); mesh.position.y = -MAKES.can.stands; }
      models[k].add(mesh);
    }
    return models[k].clone();
  }
  return {
    group, make, stands: (k) => MAKES[k].stands,
    /** Has those near a bench in the sharp shadow map; they are put there when they are next shown. Somebody on foot is not one: the bench they are nearest to is. */
    settle(to) { if (to.kind === "foot") return; if (seat !== to) for (const m of drawn.values()) m.removeFromParent(); seat = to; },
    /** Shows what is lying about, and whatever is in the `air`. */
    show(litter, air) {
      const now = new Set([...litter, ...air]);
      for (const [one, m] of drawn) if (!now.has(one)) { m.removeFromParent(); drawn.delete(one); }
      for (const one of now) {
        let m = drawn.get(one);
        const flies = !!one.at;
        if (!m) drawn.set(one, (m = make(one.k)));
        else if (!flies && m.parent) continue;
        const { stands, lies, over } = MAKES[one.k], [x, y] = flies ? one.at : [one.x, one.y];
        // Something thrown turns over in the air, and rolls to a stop on the side it lies on.
        if (flies) { m.position.set(x, one.at[2], -y); m.rotation.set(one.turn, one.way, over, "YXZ"); }
        else if (one.on !== null) { m.position.set(x, footing(world, world.seats[one.on]) + one.up + stands, -y); m.rotation.set(0, one.turn, 0); }
        else { m.position.set(x, heightAt(world, x, y) + one.up + lies, -y); m.rotation.set(one.roll ?? 0, one.turn, over, "YXZ"); }
        const home = seat && Math.hypot(x - seat.x, y - seat.y) < NEAR ? near : group;
        if (m.parent !== home) home.add(m);
      }
    },
    /** Lets it come to rest on its side by `k` of the way there. */
    lay(one, k) { one.turn += (Math.round(one.turn / TAU) * TAU - one.turn) * k; },
  };
}
