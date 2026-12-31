import { fenced, heightAt, SOLID } from "./world.js";
import { doorOf, wayRound } from "./footing.js";
import { roomFor, solidsOf } from "./solid.js";

export const FRONT = 3.95, MIDDLE = -0.72, SIDE = 1.25; // the doors of a bus, in metres ahead of its middle, and its left side
const AHEAD = 0.85; // metres from the front door to the flag
const HERE = 60; // metres about a stop within which the road is looked at

/** A place `s` along a lane and `left` of it, and the way the lane runs there. */
export function beside(traffic, lane, s, left) { const [x, y] = traffic.on(lane, s), [ax, ay] = traffic.on(lane, s - 1), [bx, by] = traffic.on(lane, s + 1), l = Math.hypot(bx - ax, by - ay) || 1, u = (bx - ax) / l, v = (by - ay) / l; return { x: x - v * left, y: y + u * left, yaw: Math.atan2(u, v) }; }

/**
 * Where the buses of `world.buses` stop: for each of its stops { at, edge, flag, shelter, drawn }. `at` has { s, kerb } for each lane that calls there, by the
 * lane's place in the list: how far along the middle of the bus stands, and how far it pulls in. `edge` is from the lane to the kerb, and `flag`
 * where the post is, by which the front doors open. A stop outside the map has no kerb and is not drawn. One in it is as near to its place as there is room.
 */
export function placeStops(world, traffic) {
  const { stops, routes } = world.buses, solids = solidsOf(world), roads = world.lines.filter((l) => l.k === "road" || l.k === "service").flatMap(({ p, w }) => p.slice(1).map((q, i) => [...p[i], q[0] - p[i][0], q[1] - p[i][1], w / 2]));
  const off = ([ax, ay, dx, dy], x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2; };
  const stands = (x, y) => heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.45 && !fenced(world, x, y, 0.35) && roomFor(solids, x, y, 0.2) && world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > 1.3);
  return stops.map((stop, i) => {
    const lanes = [...new Set(routes.filter((r) => r.calls.some(([k]) => k === i)).map((r) => r.lane))], shelter = world.north?.shelters?.find((h) => h.stop === stop.letter) ?? null, inside = stop.x > 3 && stop.y > 3 && stop.x < world.w - 3 && stop.y < world.h - 3;
    const about = inside ? roads.filter((r) => off(r, stop.x, stop.y) < (HERE + r[4]) ** 2) : [], onRoad = (x, y) => about.some((r) => off(r, x, y) < r[4] ** 2);
    /** How far the kerb is from a lane along the side of a bus that stands at `s`, or nothing if it is too far or not straight. */
    function kerbAt(lane, s) {
      const edges = [FRONT + 0.5, MIDDLE, 0].map((on) => { const { x, y, yaw } = beside(traffic, lane, s + on, 0); let k = 1.2; while (k < 6.5 && onRoad(x - Math.cos(yaw) * k, y + Math.sin(yaw) * k)) k += 0.1; return k; }), edge = Math.max(...edges);
      return edge > 6 || edge - Math.min(...edges) > 1.2 ? null : edge;
    }
    const [first] = lanes, lane = traffic.lanes[first], meant = traffic.along(lane, stop.x, stop.y).s - FRONT - AHEAD;
    let s = meant, edge = null;
    if (inside) for (const step of [0, 1, -1, 2, -2, 3, -3]) {
      const e = kerbAt(lane, meant + step), post = e === null ? null : beside(traffic, lane, meant + step + FRONT + AHEAD, e + 0.45);
      if (!post || !stands(post.x, post.y)) continue;
      s = meant + step; edge = e;
      break;
    }
    const middle = traffic.on(lane, s), at = {};
    for (const k of lanes) { const own = traffic.lanes[k], t = k === first ? s : traffic.along(own, ...middle).s, e = k === first ? edge : inside ? kerbAt(own, t) : null; at[k] = { s: t, kerb: edge === null || e === null ? 0 : Math.max(0, e - SIDE - 0.28) }; }
    return { ...stop, lane, at, s, edge, shelter, drawn: edge !== null, flag: beside(traffic, lane, s + FRONT + AHEAD, (edge ?? 3) + 0.45) };
  });
}

const CLOSE = 7, FAR = 48; // metres to the nearest and the furthest shop that somebody runs out of for a bus
/** The doors that somebody might run out of to a place by a stop, on its side of the road, as { door, before }, with where they are on the pavement before it. */
export function doorsBy(world, { x, y, yaw }) {
  return (world.shops ?? []).filter((shop) => shop.hours && shop.open !== "shutter").map(doorOf).filter(Boolean).map((door) => ({ door, before: [door.at[0] + door.out[0] * 0.7, door.at[1] + door.out[1] * 0.7] })).filter(({ before: [u, v] }) => { const far = Math.hypot(u - x, v - y); return far > CLOSE && far < FAR && (v - y) * Math.sin(yaw) - (u - x) * Math.cos(yaw) > 0; });
}
/** The way that they run, as the places on it from the door on, or null if there is none that is about as short as it looks. */
export function dash(world, { before }, to) {
  const way = wayRound(world, before, to), all = way && [before, ...way];
  return all && lengthOf(all) < 1.3 * Math.hypot(before[0] - to[0], before[1] - to[1]) ? all : null;
}
export const lengthOf = (way) => way.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - way[i][0], y - way[i][1]), 0);
