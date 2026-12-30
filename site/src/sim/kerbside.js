import { heightAt, SOLID } from "./world.js";

const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const made = new WeakMap();

/**
 * What stands along the roads of a town that no list has: lamp posts down both sides of the main ones, cars wherever people
 * have found a space, and the way each mapped lamp leans, which is over the nearest road. Each is { x, y, yaw } with the yaw
 * in radians clockwise from north; a car has its `paint` as well, from 0 to 1, and a lamp may `lean`.
 */
export function kerbside(world) {
  if (made.has(world)) return made.get(world);
  const posts = [], parked = [], lamps = [], street = world.street ?? [];
  const clearOfSeats = (x, y, room) => world.seats.every((s) => Math.hypot(s.x - x, s.y - y) > room), open = (x, y) => heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.5;
  const inTown = (x, y) => x > 4 && y > 4 && x < world.w - 4 && y < world.h - 4;
  (world.lines ?? []).forEach((line, n) => {
    if (line.k !== "road") return;
    let carry = hash(n) * 14;
    for (let i = 0; i + 1 < line.p.length; i++) {
      const [ax, ay] = line.p[i], [bx, by] = line.p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      for (; carry < l; carry += line.main ? 15 : 6.4) {
        const x = ax + dx * carry, y = ay + dy * carry, side = hash(x, y) > 0.5 ? 1 : -1, yaw = Math.atan2(dx, dy);
        if (line.main) {
          const s = posts.length % 2 ? 1 : -1, px = x - dy * s * (line.w / 2 + 0.9), py = y + dx * s * (line.w / 2 + 0.9);
          if (inTown(px, py) && open(px, py) && Math.hypot(px - world.cat[0], py - world.cat[1]) > 16 && clearOfSeats(px, py, 2.2) && world.lamps.every(([u, v]) => Math.hypot(u - px, v - py) > 30)) posts.push({ x: px, y: py, yaw: yaw + (s * Math.PI) / 2 });
        } else if (hash(y, x) > 0.42 && carry > 7 && carry < l - 5) {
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
