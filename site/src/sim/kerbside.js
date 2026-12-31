import { heightAt, SOLID } from "./world.js";

const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const made = new WeakMap();
const SLIDES = [0, ...[2, 4, 6, 8, 10].flatMap((d) => [d, -d])]; // metres that a lamp may be moved along the kerb

/**
 * What stands along the roads of a town that no list has: lamp posts down both sides of the main ones, cars wherever people
 * have found a space, and the way each mapped lamp leans, which is over the nearest road. Each is { x, y, yaw } with the yaw
 * in radians clockwise from north; a car has its `paint` as well, from 0 to 1, and a lamp may `lean`.
 */
export function kerbside(world) {
  if (made.has(world)) return made.get(world);
  const posts = [], parked = [], lamps = [], street = world.street ?? [], kept = [...(world.signals ?? []).flatMap(({ posts: p }) => p), ...(world.crossings ?? []).flatMap(({ beacons }) => beacons.map(([x, y]) => ({ x, y }))), ...(world.town ? world.buses.stops : [])], things = [...street, ...(world.bins ?? []), ...kept].map(({ x, y }) => [x, y, 1.3]).concat((world.north?.shelters ?? []).map(({ x, y }) => [x, y, 3.2])).concat((world.saplings ?? []).map(([x, y]) => [x, y, 2.4]));
  const clearOfSeats = (x, y, room) => world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > room), open = (x, y) => heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.5;
  const inTown = (x, y) => x > 4 && y > 4 && x < world.w - 4 && y < world.h - 4;
  const ways = (world.lines ?? []).filter(({ k }) => k === "road" || k === "service").map(({ p, w }) => ({ p, w, box: [0, 1].map((n) => Math.min(...p.map((q) => q[n])) - w / 2 - 5).concat([0, 1].map((n) => Math.max(...p.map((q) => q[n])) + w / 2 + 5)) }));
  /** Not across the mouth of another road, nor at either end of its own. */
  const free = (line, x, y) => [line.p[0], line.p.at(-1)].every(([u, v]) => Math.hypot(u - x, v - y) > 6) && ways.every(({ p, w, box: [x0, y0, x1, y1] }) => p === line.p || x < x0 || y < y0 || x > x1 || y > y1 || p.every(([bx, by], i) => { if (!i) return true; const [ax, ay] = p[i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) > w / 2 + 5; }));
  /** The mapped lamps that light a main road: those in the greens and the side roads are not among them. */
  const byRoad = (world.lamps ?? []).filter(([x, y]) => (world.lines ?? []).some(({ main, p, w }) => main && p.some(([bx, by], i) => { if (!i) return false; const [ax, ay] = p[i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < w / 2 + 3; }))).map(([x, y]) => ({ x, y }));
  (world.lines ?? []).forEach((line, n) => {
    if (line.k !== "road") return;
    let carry = hash(n) * 14;
    for (let i = 0; i + 1 < line.p.length; i++) {
      const [ax, ay] = line.p[i], [bx, by] = line.p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      for (; carry < l; carry += line.main ? 15 : 6.4) {
        const x = ax + dx * carry, y = ay + dy * carry, side = hash(x, y) > 0.5 ? 1 : -1, yaw = Math.atan2(dx, dy);
        if (line.main) {
          // One that would stand on top of something else in the street goes further along the kerb until it does not.
          const s = posts.length % 2 ? 1 : -1;
          for (const slide of SLIDES) {
            const px = x + dx * slide - dy * s * (line.w / 2 + 0.9), py = y + dy * slide + dx * s * (line.w / 2 + 0.9);
            if (things.some(([u, v, room]) => Math.hypot(u - px, v - py) < room) || world.kerbs?.close(px, py) < 0.4) continue;
            if (!inTown(px, py) || !open(px, py) || Math.hypot(px - world.cat[0], py - world.cat[1]) < 16 || !clearOfSeats(px, py, 2.2)) continue;
            if (![...byRoad, ...posts].some((q) => Math.hypot(q.x - px, q.y - py) < 13)) posts.push({ x: px, y: py, yaw: yaw + (s * Math.PI) / 2 });
            break;
          }
        } else if (hash(y, x) > 0.42 && free(line, x, y)) {
          const px = x - dy * side * (line.w / 2 - 1.05), py = y + dx * side * (line.w / 2 - 1.05);
          if (inTown(px, py) && open(px, py)) parked.push({ x: px, y: py, yaw: yaw + (side > 0 ? 0 : Math.PI), paint: hash(px, 3) });
        }
      }
      carry -= l;
    }
  });
  for (const { k, x, y, f, paint } of street) if (k === "car") parked.push({ x, y, yaw: (f * Math.PI) / 180, paint });
  for (const [x, y, f] of world.lamps ?? []) {
    if (!inTown(x, y) || !clearOfSeats(x, y, 0.8)) continue;
    let best = 30, yaw = 0;
    for (const { k, p } of world.lines) if (k === "road") for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), u = ax + dx * t - x, v = ay + dy * t - y, d = Math.hypot(u, v); if (d < best) { best = d; yaw = Math.atan2(u, v); } }
    lamps.push({ x, y, yaw: f === undefined ? yaw : (f * Math.PI) / 180 });
  }
  // One of them has had something back into it.
  for (const { k, x, y, f, lean } of street) if (k === "lamp") lamps.push({ x, y, yaw: (f * Math.PI) / 180, lean });
  const all = { posts, parked, lamps };
  made.set(world, all);
  return all;
}
