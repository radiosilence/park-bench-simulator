import { createDeliveries } from "./deliveries.js";
import { createDoors } from "./doors.js";
import { createInn } from "./inn.js";
import { createKeepers } from "./keepers.js";
import { createRefuseLorry } from "./refuse.js";
import { createWorks } from "./works.js";

const SHADOW = 24, CALM = { rain: 0, gust: 0, temp: 9 }; // metres within which somebody out of view may still throw a shadow into it

/** Everybody on the street who has something to do there, as one thing for draw/town.js: whoever keeps the shops, the lorry with its two, the vans that bring things, whoever is at the pub, and the works. */
export function createStaff({ world, traffic, comers, sight, ...made }) {
  const doors = createDoors(made.material, made.ground), shared = { world, traffic, comers, doors, ...made };
  made.group.add(doors.mesh);
  const keepers = createKeepers(shared), refuse = createRefuseLorry(shared), inn = createInn(shared), works = createWorks(shared), vans = createDeliveries(shared), all = [keepers, refuse, inn, works, vans];
  return {
    doors, keepers, refuse, inn, works, vans,
    get shapes() { return all.flatMap((one) => one.shapes); },
    /** Whoever is out, by a name of their own, and whether they are at a door, and the lorry and the van. */
    get about() { return [...all.flatMap((one, i) => (one.about ?? []).map((who) => ({ ...who, id: `staff ${i} ${who.id}` }))), ...this.driving.map(({ id, x, y }) => ({ id: `car ${id}`, x, y, tall: id === "lorry" ? 3.4 : 2.9, wide: 4 }))]; },
    get driving() { return [refuse.driving, vans.driving].filter(Boolean); },
    get glows() { return [...refuse.glows, ...vans.glows]; },
    /** `at` is the place that is looked at, `t` the minute, `dark` whether the lamps are on, `driving` what town.driving is, `sky` the weather of the day, `others` everybody else on foot, and `within` the shop that somebody is in, if any. */
    move(dt, at, { t, sky, others, within, dark, driving }) {
      const { eye, cut, hides } = sight, now = sky?.at(t) ?? CALM, seen = (x, y) => Math.hypot(x - eye.x, y - eye.y) < SHADOW || sight.looks(x, y);
      const shapes = this.shapes, about = () => [...others, ...shapes].filter(({ x, y }) => x === x && y === y), step = { at, t, now, cut, seen, hides: hides.bind(sight), about, within, fair: !(now.rain > 0.15) && !(now.gust > 13) };
      for (const one of all) one.move(dt, step);
      works.shine(dt, eye, () => driving(eye.x, eye.y, 75), dark);
      doors.move(dt);
    },
  };
}
