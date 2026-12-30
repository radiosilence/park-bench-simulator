import { fenced, heightAt, SOLID } from "./world.js";
import { roomFor, solidsOf } from "./solid.js";

export const FRONT = 3.95, MIDDLE = -0.72, SIDE = 1.25; // the doors of a bus, in metres ahead of its middle, and its left side
const AHEAD = 1.5; // metres from the front door to the flag
const SHELTERED = 60; // metres within which the shelter that is there has the stop, since photographs place it better than TfL does

/** A place `s` along a lane and `left` of it, and the way the lane runs there. */
export function beside(traffic, lane, s, left) { const [x, y] = traffic.on(lane, s), [ax, ay] = traffic.on(lane, s - 1), [bx, by] = traffic.on(lane, s + 1), l = Math.hypot(bx - ax, by - ay) || 1, u = (bx - ax) / l, v = (by - ay) / l; return { x: x - v * left, y: y + u * left, yaw: Math.atan2(u, v) }; }

/**
 * Where the buses of `world.buses` stop: for each of its stops { at, edge, flag, shelter, drawn }. `at` has { s, kerb } for each lane that calls there, by the
 * lane's place in the list: how far along the middle of the bus stands, and how far it pulls in. `edge` is from the lane to the kerb, and `flag`
 * where the post is. A stop outside the map has no kerb and is not drawn. One in it is as near to where TfL has it as there is room on the footway.
 */
export function placeStops(world, traffic) {
  const { stops, routes } = world.buses, solids = solidsOf(world), roads = world.lines.filter((l) => l.k === "road" || l.k === "service").flatMap(({ p, w }) => p.slice(1).map((q, i) => [...p[i], q[0] - p[i][0], q[1] - p[i][1], w / 2]));
  const off = ([ax, ay, dx, dy], x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2; };
  const stands = (x, y) => x > 3 && y > 3 && x < world.w - 3 && y < world.h - 3 && heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.45 && !fenced(world, x, y, 0.35) && roomFor(solids, x, y, 0.3) && world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > 1.3);
  const taken = new Map();
  for (const h of world.north?.shelters ?? []) {
    // A shelter looks at its road, so the buses that call go past it a quarter turn to the left of that.
    const goes = ((h.f - 90) * Math.PI) / 180, near = stops.map((s, i) => ({ i, d: Math.hypot(s.x - h.x, s.y - h.y), s })).filter(({ i, d }) => d < SHELTERED && routes.some((r) => r.calls.some(([k]) => k === i) && ((p) => Math.cos(p.yaw - goes) > 0.5)(beside(traffic, traffic.lanes[r.lane], traffic.along(traffic.lanes[r.lane], h.x, h.y).s, 0)))).sort((a, b) => a.d - b.d)[0];
    if (near) taken.set(near.i, h);
  }
  return stops.map((stop, i) => {
    const lanes = [...new Set(routes.filter((r) => r.calls.some(([k]) => k === i)).map((r) => r.lane))], shelter = taken.get(i) ?? null, inside = stop.x > 0 && stop.y > 0 && stop.x < world.w && stop.y < world.h;
    const about = inside ? roads.filter((r) => off(r, stop.x, stop.y) < (SHELTERED + 30 + r[4]) ** 2) : [], onRoad = (x, y) => about.some((r) => off(r, x, y) < r[4] ** 2);
    /** How far the kerb is from a lane along the side of a bus that stands at `s`, or nothing if it is too far or not straight. */
    function kerbAt(lane, s) {
      const edges = [FRONT + 0.5, MIDDLE, 0].map((on) => { const { x, y, yaw } = beside(traffic, lane, s + on, 0); let k = 1.2; while (k < 6.5 && onRoad(x - Math.cos(yaw) * k, y + Math.sin(yaw) * k)) k += 0.1; return k; }), edge = Math.max(...edges);
      return edge > (shelter ? 6 : 4.4) || edge - Math.min(...edges) > 0.8 ? null : edge;
    }
    const [first] = lanes, lane = traffic.lanes[first], meant = shelter ? traffic.along(lane, shelter.x, shelter.y).s - 2 : traffic.along(lane, stop.x, stop.y).s - FRONT - AHEAD;
    let s = meant, edge = null;
    if (inside) for (const step of shelter ? [0, 1, -1, 2, -2] : [0, 2, -2, 4, -4, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20, 25, -25]) {
      const e = kerbAt(lane, meant + step);
      if (e === null || (!shelter && ![[FRONT + 1.6, 0.5], [FRONT + 0.5, 0.75], [FRONT - 0.5, 1.15], [MIDDLE, 0.8], [MIDDLE, 1.5], [FRONT, 1.5]].every(([on, out]) => { const q = beside(traffic, lane, meant + step + on, e + out); return stands(q.x, q.y); }))) continue;
      s = meant + step; edge = e;
      break;
    }
    const middle = traffic.on(lane, s), at = {};
    for (const k of lanes) { const own = traffic.lanes[k], t = k === first ? s : traffic.along(own, ...middle).s, e = k === first ? edge : inside ? kerbAt(own, t) : null; at[k] = { s: t, kerb: edge === null || e === null ? 0 : Math.max(0, e - SIDE - 0.28) }; }
    return { ...stop, lane, at, s, edge, shelter, drawn: edge !== null, flag: beside(traffic, lane, s + FRONT + AHEAD, (edge ?? 3) + 0.45) };
  });
}
