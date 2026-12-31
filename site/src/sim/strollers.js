import { wayTo } from "./gates.js";
import { gap, roomFor } from "./solid.js";

const LOOKS = 2.8, SWAYS = 0.7, TIRES = 5; // metres ahead that somebody minds, metres a second they step aside, and seconds they stand before they turn back
const ROOM = 0.3, BODY = 0.22, STEP = 0.2; // metres from their middle that they like to have clear, that they take up, and between the places looked at on the way

/** A place on one of the `strolls` of a scene, whose points are two metres apart or so, `aside` metres to the left of it. */
export function along(line, u, aside = 0) {
  const p = line.p, n = p.length - 1, i = Math.max(0, Math.min(n - 1, line.at.findLastIndex((s) => s <= u))), [ax, ay] = p[i], [bx, by] = p[i + 1], l = line.at[i + 1] - line.at[i], dx = (bx - ax) / l, dy = (by - ay) / l, s = Math.max(0, Math.min(l, u - line.at[i]));
  return { x: ax + dx * s - dy * aside, y: ay + dy * s + dx * aside, dx, dy };
}

/** The lines of a scene, each with how far along it every point is. */
export const linesOf = ({ strolls = [] }) => strolls.map((p) => { let s = 0; const at = p.map(([x, y], i) => (i ? (s += Math.hypot(x - p[i - 1][0], y - p[i - 1][1])) : 0)); return { p, at, long: s }; });

/**
 * Moves somebody who walks along a line on by `dt` seconds: { line, u, dir, speed, aside, stood }. They step round whatever is
 * in `others`, { x, y, r }, to their own left if there is room, stop where there is none, and go back if it stays so.
 * `room(x, y)` says how many metres a place has clear about it. Where the line itself has little, that is enough. Returns whether they get on.
 */
export function stroll(one, dt, others, room) {
  const { line } = one, here = along(line, one.u), LEFT = one.dir;
  const has = (u, a) => { const { x, y } = along(line, u, a); return room(x, y); }, fits = (u, a) => { const clear = has(u, a); return clear >= ROOM || clear >= has(u, 0) - 1e-6; };
  const towards = (a, most) => one.aside + Math.max(-most, Math.min(most, a - one.aside));
  /** Whether there is a way past something `ahead` that keeps `a` to the side, all along it. */
  const past = (a, ahead) => { for (let d = 0; d < ahead + 2 * STEP; d += STEP) if (!fits(one.u + one.dir * d, towards(a, (SWAYS / one.speed) * d))) return false; return fits(one.u + one.dir * ahead, a); };
  let want = 0, blocked = false;
  for (const { x, y, r = 0.25 } of others) {
    const ahead = ((x - here.x) * here.dx + (y - here.y) * here.dy) * one.dir, side = (y - here.y) * here.dx - (x - here.x) * here.dy, need = r + 0.5;
    if (ahead < -0.3 || ahead > LOOKS + r || Math.abs(side) > 2.5 || Math.abs(side - want) > need) continue;
    const way = [side + LEFT * (need + 0.1), side - LEFT * (need + 0.1)].find((a) => Math.abs(a) < 2 && past(a, Math.max(0, ahead)));
    if (way === undefined) blocked ||= ahead < 1.1 + r; else want = way;
    // Not yet out of the way of somebody who is close.
    if (ahead > 0 && ahead < 0.55 + r && Math.abs(side - one.aside) < r + 0.3) blocked = true;
  }
  const aside = towards(want, SWAYS * dt), on = one.u + one.dir * one.speed * dt;
  if (fits(one.u, aside)) one.aside = aside;
  blocked ||= !fits(on, one.aside);
  one.stood = blocked ? one.stood + dt : 0;
  if (one.stood > TIRES) { one.dir = -one.dir; one.stood = 0; }
  if (!blocked) one.u = on;
  if (one.u < 0 || one.u > line.long) { one.u = Math.max(0, Math.min(line.long, one.u)); one.dir = -one.dir; }
  return !blocked;
}

/** What the body of somebody who strolls is to do, as draw/body.js takes it: go on along the line, step aside to where they are to stand, or stand there. */
export function gait(one, goes, [x, , z]) {
  const ahead = along(one.line, one.u + one.dir * 1.3, one.aside), spot = along(one.line, one.u, one.aside);
  if (goes) return { to: [ahead.x, -ahead.y], through: true, speed: one.speed };
  return Math.hypot(spot.x - x, spot.y + z) > 0.15 ? { to: [spot.x, -spot.y], speed: SWAYS, face: Math.atan2(spot.dx * one.dir, spot.dy * one.dir) } : {};
}
/** Has a body that is `at` a place touch what stands there, and be in none of it. */
export function keepOut(solids, at) {
  for (let i = 0; i < 3; i++) {
    const [d, u, v] = solids.near(at[0], -at[2]).reduce((most, s) => { const g = gap(s, at[0], -at[2]); return g[0] < most[0] ? g : most; }, [BODY, 0, 0]);
    if (d >= BODY) return;
    at[0] += u * (BODY - d);
    at[2] -= v * (BODY - d);
  }
}

/**
 * The doors of shops that somebody could come out of on to one of the `lines`: { shop, inside, step, line, u }, with a place behind the door, one before it, and
 * how far along the line they join it. There is nothing in the way between.
 */
export function doorsOf(world, lines, solids) {
  return (world.shops ?? []).filter(({ open, panes, door }) => open === "glass" && panes && door !== undefined).flatMap((shop) => {
    const { wall: [ax, ay, bx, by], entry, panes } = shop, pane = shop.door.pane ?? shop.door, l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, from = 0.2 + (entry?.wide ?? 0), s = from + ((Math.min(pane, panes - 1) + 0.5) / panes) * (l - 0.2 - from);
    const at = (out) => [ax + dx * s + dy * out, ay + dy * s - dx * out], step = at(0.8);
    let best = null, near = 8;
    for (const line of lines) line.p.forEach(([x0, y0], i) => {
      if (!i || Math.hypot(x0 - step[0], y0 - step[1]) > 14) return;
      for (let u = line.at[i - 1]; u < line.at[i]; u += 0.5) { const { x, y } = along(line, u), d = Math.hypot(x - step[0], y - step[1]); if (d < near) { near = d; best = { line, u, x, y }; } }
    });
    if (!best) return [];
    for (let k = 0, n = Math.ceil(near / STEP); k <= n; k++) if (!roomFor(solids, step[0] + ((best.x - step[0]) * k) / n, step[1] + ((best.y - step[1]) * k) / n, BODY)) return [];
    return [{ shop, inside: at(-0.55), step, line: best.line, u: best.u }];
  });
}

/** The way on from a place for somebody who is going, as far as they need to get out of sight: to the nearest of the `lines` and along it, away from `eye`, and over to the next one where it ends. Empty where there is no line to get to. */
export function onward(world, lines, [x, y], eye, far = 340) {
  const way = [], used = new Set();
  for (let at = [x, y], reach = 40, left = far; left > 0; reach = 26) {
    let best = null;
    for (const line of lines) if (!used.has(line)) line.p.forEach(([u, v], i) => { const d = Math.hypot(u - at[0], v - at[1]); if (d < reach) { reach = d; best = { line, u: line.at[i] }; } });
    if (!best) break;
    const { line, u } = best, gone = (dir) => { const { x: a, y: b } = along(line, u + dir * 12); return Math.hypot(a - eye[0], b - eye[1]) + Math.min(left, dir > 0 ? line.long - u : u) / 2; }, dir = gone(1) > gone(-1) ? 1 : -1, points = [];
    for (let s = 3; s <= left; s += 3) { const { x: a, y: b } = along(line, u + dir * s); if (u + dir * s < 0 || u + dir * s > line.long) break; points.push([a, b]); }
    const over = points.length && wayTo(world, at, points[0]);
    used.add(line);
    if (!over) break;
    way.push(...over, ...points.slice(1));
    at = way.at(-1);
    left -= points.length * 3;
  }
  return way;
}
