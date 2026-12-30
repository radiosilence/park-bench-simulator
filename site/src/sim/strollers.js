import { gap } from "./solid.js";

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
