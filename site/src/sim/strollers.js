const LOOKS = 2.8, SWAYS = 0.7, TIRES = 5; // metres ahead that somebody minds, metres a second they step aside, and seconds they stand before they turn back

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
 * `room(x, y)` says whether somebody fits in a place.
 */
export function stroll(one, dt, others, room) {
  const { line } = one, here = along(line, one.u), LEFT = one.dir;
  let want = 0, blocked = false;
  for (const { x, y, r = 0.25 } of others) {
    const ahead = ((x - here.x) * here.dx + (y - here.y) * here.dy) * one.dir, side = (y - here.y) * here.dx - (x - here.x) * here.dy, need = r + 0.5;
    if (ahead < -0.3 || ahead > LOOKS + r || Math.abs(side) > 2.5 || Math.abs(side - want) > need) continue;
    const way = [side + LEFT * (need + 0.1), side - LEFT * (need + 0.1)].find((a) => Math.abs(a) < 2 && [0, ahead].every((d) => { const q = along(line, one.u + one.dir * d, a); return room(q.x, q.y); }));
    if (way === undefined) blocked ||= ahead < 1.1 + r; else want = way;
    // Not yet out of the way of somebody who is close.
    if (ahead > 0 && ahead < 0.55 + r && Math.abs(side - one.aside) < r + 0.3) blocked = true;
  }
  one.aside += Math.max(-SWAYS * dt, Math.min(SWAYS * dt, want - one.aside));
  one.stood = blocked ? one.stood + dt : 0;
  if (one.stood > TIRES) { one.dir = -one.dir; one.stood = 0; }
  if (!blocked) one.u += one.dir * one.speed * dt;
  if (one.u < 0 || one.u > line.long) { one.u = Math.max(0, Math.min(line.long, one.u)); one.dir = -one.dir; }
  return !blocked;
}
