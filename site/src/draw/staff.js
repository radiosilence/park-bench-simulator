import * as THREE from "three";
import { heightAt } from "../sim/world.js";
import { createDoors } from "./doors.js";
import { createInn } from "./inn.js";
import { createKeepers } from "./keepers.js";
import { createRefuseLorry } from "./refuse.js";
import { createWorks } from "./works.js";

const SHADOW = 24, CALM = { rain: 0, gust: 0, temp: 9 }; // metres within which somebody out of view may still throw a shadow into it

/** Everybody on the street who has something to do there, as one thing for draw/town.js: whoever keeps the shops, the lorry with its two, whoever is at the pub, and the works. */
export function createStaff({ world, traffic, comers, ...made }) {
  const doors = createDoors(made.material, made.ground), eye = new THREE.Vector3(), shared = { world, traffic, comers, doors, ...made };
  made.group.add(doors.mesh);
  const keepers = createKeepers(shared), refuse = createRefuseLorry(shared), inn = createInn(shared), works = createWorks(shared), all = [keepers, refuse, inn, works];
  return {
    keepers, refuse, inn, works,
    get shapes() { return all.flatMap((one) => one.shapes); },
    get driving() { return refuse.driving; },
    get glows() { return refuse.glows; },
    /** `t` is the minute, `dark` whether the lamps are on, `driving` what town.driving is, `sky` the weather of the day, `others` everybody else on foot, and `within` the shop that somebody is in, if any. */
    move(dt, camera, { t, sky, others, within, dark, driving }) {
      const { x, z } = camera.position, now = sky?.at(t) ?? CALM;
      const seen = (u, v) => { if (Math.hypot(u - x, v + z) < SHADOW) return true; eye.set(u, heightAt(world, u, v) + 1, -v).project(camera); return eye.z < 1 && Math.abs(eye.x) < 1.15 && Math.abs(eye.y) < 1.4; };
      const shapes = this.shapes, about = () => [...others, ...shapes].filter(({ x, y }) => x === x && y === y), step = { at: { x, y: -z }, t, now, seen, about, within, fair: !(now.rain > 0.15) && !(now.gust > 13) };
      for (const one of all) one.move(dt, step);
      works.shine(dt, step.at, () => driving(x, -z, 75), dark);
      doors.move(dt);
    },
  };
}
