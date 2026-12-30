// The shape of a hipped roof: what is drawn in draw/houses.js, and what the pigeons sit along in sim/pigeons.js.

/**
 * `hip` is { a, b, deep, wing, out, eave, ridge }: the front wall from a to b with the house to the left of it, `deep` metres
 * from front to back, and a wing `wing` metres wide at each end that comes `out` in front of it. The gutters are `eave` and
 * the ridge `ridge` metres above the ground at `z`. Gives the faces of the roof, and the lines along its top and its edges
 * as { a, b, out }: from one end to the other as [x, y, z], and which way is away from the house. Gutters have `low`.
 */
export function hipped({ a, b, deep, wing, out, eave, ridge }, z = 0) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], half = deep / 2, slope = (ridge - eave) / half, w = wing / 2, OVER = 0.35;
  /** `s` metres along the front, `t` back from it, and as high as `k` metres in from the gutter makes it. */
  const at = (s, t, k) => [a[0] + dx * s - dy * t, a[1] + dy * s + dx * t, z + eave + slope * k];
  const faces = [], lines = [], line = (p, q, s, t, low = false) => lines.push({ a: p, b: q, out: [dx * s - dy * t, dy * s + dx * t], low });
  const o = OVER, l = long, d = deep, [r0, r1] = [at(half, half, half), at(l - half, half, half)], [f0, f1, b0, b1] = [at(-o, -o, -o), at(l + o, -o, -o), at(-o, d + o, -o), at(l + o, d + o, -o)];
  faces.push([f0, f1, r1, r0], [b1, b0, r0, r1], [b0, f0, r0], [f1, b1, r1]);
  line(r0, r1, 0, -1); line(b0, r0, -1, 1); line(b1, r1, 1, 1);
  line(b0, b1, 0, 1, true); line(f0, b0, -1, 0, true); line(f1, b1, 1, 0, true); line(at(wing + o, -o, -o), at(l - wing - o, -o, -o), 0, -1, true);
  // Each wing has a hip of its own, whose sides run back until the main roof is as high.
  for (const [s0, s1] of [[0, wing], [l - wing, l]]) {
    const m = (s0 + s1) / 2, [p, q, tip, end] = [at(s0 - o, -out - o, -o), at(s1 + o, -out - o, -o), at(m, w - out, w), at(m, w, w)];
    faces.push([p, q, tip], [at(s0 - o, -o, -o), p, tip, end], [q, at(s1 + o, -o, -o), end, tip]);
    line(p, tip, -1, -1); line(q, tip, 1, -1); line(p, q, 0, -1, true); line(tip, end, 0, -1);
    line(end, s0 ? r1 : r0, s0 ? 1 : -1, -1);
  }
  return { faces, lines };
}

/** The outline of such a house, going anticlockwise. */
export function outline({ a, b, deep, wing, out }) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  return [[0, -out], [wing, -out], [wing, 0], [long - wing, 0], [long - wing, -out], [long, -out], [long, deep], [0, deep]].map(([s, t]) => [a[0] + dx * s - dy * t, a[1] + dy * s + dx * t]);
}
