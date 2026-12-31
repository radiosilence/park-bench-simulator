import { heightAt } from "../site/src/sim/world.js";
import { createTraffic } from "../site/src/sim/traffic.js";
import { placeStops } from "../site/src/sim/stops.js";
import { createTimetable } from "../site/src/sim/buses.js";

/** The street of a place with its buses, as the game puts it together. */
export function streetOf(world, date = { y: 2026, m: 11, d: 18 }, refuse = null) {
  const roads = createTraffic([...world.routes, ...world.buses.lines], (x, y) => heightAt(world, x, y), world.crossings, { roads: world.routes.length, signals: world.signals, refuse }), halts = placeStops(world, roads), timetable = createTimetable(world.buses, date);
  roads.serve(timetable, halts);
  return { roads, halts, timetable };
}
/** How near the vehicles on the street are to each other: the least gap, bumper to bumper, between any two in the same line. */
export function nearestTwo(roads) {
  const all = roads.lanes.flatMap((lane) => lane.traffic.map((v) => ({ long: v.bus ? 5.2 : 2.1, v, ...roads.place(lane, v) }))).filter(({ v }) => v.s > 24 && v.s < roads.lanes[v.way].length - 24);
  let least = 99;
  all.forEach((a, i) => { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); for (let j = i + 1; j < all.length; j++) { const b = all[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.cos(a.yaw - b.yaw) > 0.7 && Math.abs(dx * c - dy * s) < 1.8) least = Math.min(least, Math.abs(dx * s + dy * c) - a.long - b.long); } });
  return least;
}
