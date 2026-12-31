import { isLeafy } from "./sim/world.js";
import { birdsAt, coverOf, comings, lampBy, motorBy, often, railwayBy, rainOn, rollingBy, talkBy, walled, whereFrom } from "./sim/heard.js";

const EVERY = 0.1, MOVED = 2.5; // seconds between looks at what is about, and metres after which the place is a new one
const SOON = ["train", "plane", "siren", "car", "owl", "vixen", "robin", "pigeon", "blackbird", "wren", "tit", "chink", "crossing"];

/**
 * Finds what is within hearing of whoever is there and tells site/src/sound.js, by the rules in sim/heard.js. Nothing is worked
 * out while the sound is off. `soon` names what is to be heard at once and often, for whoever wants to listen to it.
 */
export function createHearing({ world, stage, sound, afternoon, soon = [] }) {
  const { traffic } = stage.town ?? {}, crossings = (world.signals ?? []).filter(({ asks }) => asks).flatMap(({ walks }) => walks.map(({ a, b }) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }))), asked = soon.filter((name) => SOON.includes(name));
  let since = 0, door = 20, place = null, last = {}, told = 0;
  /** What does not change while they stay where they are. */
  function settle(me) {
    if (place && Math.hypot(place.x - me.x, place.y - me.y) < MOVED) return place;
    const round = Array.from({ length: 16 }, (_, i) => [me.x + Math.sin(i * 2.4) * (1 + i * 0.6), me.y + Math.cos(i * 2.4) * (1 + i * 0.6)]);
    const soft = ([x, y]) => { const on = stage.ground.kind(x, y); return on === "grass" || on === "bed"; };
    return (place = { x: me.x, y: me.y, walls: walled(world, me.x, me.y), cover: coverOf(world, me.x, me.y, afternoon.leaf), grass: round.filter(soft).length / 16, trees: round.filter(([x, y]) => isLeafy(world, x, y)).length / 16, rail: railwayBy(world, me.x, me.y) });
  }
  return {
    /**
     * `me` is { x, y, yaw } in degrees, `t` the minute, `clock` what the clocks say then, `sky` what sim/weather.js says of it, `above` whether they look at the place
     * from the air, `inside` the shop they are in, and `foot` whether they are on their feet. Returns what `sound.scene` wants to know.
     */
    about(me, { t, clock = t, sky, above = false, inside = null, foot = false }) {
      if (!sound?.on || performance.now() < told) return last;
      told = performance.now() + 180;
      const { month: m = afternoon.date.m, sunset, dawn, leaf } = afternoon, town = world.place === "catford", here = settle(me), lamp = lampBy(world, me.x, me.y, afternoon.dark(t)), { rail } = here;
      const bearing = (x, y) => { const { far, side } = whereFrom(world, me, x, y); return { far, side }; }, way = rail && [-150, 150].map((d) => bearing(rail.at[0] + rail.along[0] * d, rail.at[1] + rail.along[1] * d).side), signal = above ? null : crossings.map((c) => bearing(c.x, c.y)).filter(({ far }) => far > 30 && far < 110).sort((a, b) => a.far - b.far)[0];
      return (last = {
        often: often(clock, { town, m, sunset, dawn: afternoon.clock(dawn) }), birds: birdsAt(t, { m, sunset, dawn, sky, lamp: !!lamp }), winter: m === 12 || m <= 2, soon: asked,
        near: { inside: !!inside, talk: inside ? (inside.bell ? 1 : inside.hum ? 0.35 : 0) : above ? 0 : talkBy(world, me.x, me.y, clock), walls: here.walls, signal, rail: rail && { far: rail.far, from: way[0], to: way[1] }, rain: rainOn(sky, { cover: here.cover, grass: here.grass, trees: here.trees, leaf, seated: !foot }) },
      });
    },
    /** Follows what moves, ten times a second. */
    move(dt, me, { t, clock = t, sky, above = false, inside = null }) {
      if (!sound?.on || (since += dt) < EVERY) return;
      since = 0;
      if (above) return sound.near({});
      const from = (x, y) => whereFrom(world, me, x, y), cars = [], lamp = lampBy(world, me.x, me.y, afternoon.dark(t)), motor = inside ? null : motorBy(world, me.x, me.y, clock);
      // Somebody going in or out of a grocer's sets off its door.
      if (motor?.cool && (door -= EVERY) < 0) { door = comings(clock) * (0.5 + Math.random()); const { far, side } = from(motor.x, motor.y); sound.play("chime", { far: Math.max(3, far), side }); }
      traffic?.lanes.forEach((lane, i) => lane.traffic.forEach((v) => { const p = v.shown; if (p && Math.abs(p.x - me.x) < 72 && Math.abs(p.y - me.y) < 72) cars.push({ id: v.bus ? 1000 + v.id : i * 100 + v.id, bus: v.bus, speed: v.speed, pull: v.pull, kneels: v.kneels, opens: v.opens, ...from(p.x, p.y) }); }));
      // A lorry is as loud as a bus.
      const lorry = traffic?.lorry ?? traffic?.van, stands = lorry && traffic.place(traffic.lanes[lorry.way], lorry);
      if (stands && Math.abs(stands.x - me.x) < 72 && Math.abs(stands.y - me.y) < 72) cars.push({ id: 3000, bus: !lorry.run.van, speed: lorry.speed, pull: lorry.pull, kneels: false, opens: false, ...from(stands.x, stands.y) });
      const feet = inside ? [] : (stage.town?.folk ?? []).map(({ x, y }) => ({ x, y, soft: false, ...(Math.hypot(x - me.x, y - me.y) < 14 ? from(x, y) : { far: 99, side: 0 }) }));
      sound.near({
        cars, feet, inside: !!inside, cool: !!inside && (inside.aisle || inside.hum), hot: !!inside?.busy && !inside.hum, wet: sky?.wet ?? 0,
        lamp: lamp && { ...lamp, ...from(lamp.x, lamp.y), far: Math.hypot(lamp.far, 1.5) }, motor: motor && { ...motor, ...from(motor.x, motor.y) },
        rolling: rollingBy(world, me.x, me.y, clock).map(({ shop, x, y, down }) => ({ id: shop.wall.join(), down, ...from(x, y) })),
      });
    },
  };
}
