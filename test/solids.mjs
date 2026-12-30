// What is drawn, as triangles in node: three.js is found where the page finds it, and two shapes can be asked whether they meet.
import { registerHooks } from "node:module";

registerHooks({ resolve: (name, context, next) => next(name === "three" ? new URL("../site/vendor/three.module.min.js", import.meta.url).href : name, context) });
export const THREE = await import("three");

/** The triangles of a geometry, moved by a matrix, as flat threes of corners. */
export function triangles(geometry, matrix = new THREE.Matrix4()) {
  const p = geometry.clone().applyMatrix4(matrix).attributes.position.array, out = [];
  for (let i = 0; i < p.length; i += 9) {
    const t = Array.from(p.subarray(i, i + 9)), low = [0, 1, 2].map((k) => Math.min(t[k], t[k + 3], t[k + 6])), high = [0, 1, 2].map((k) => Math.max(t[k], t[k + 3], t[k + 6]));
    out.push({ t, low, high });
  }
  return out;
}
const sub = (a, i, b, j) => [a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Whether an edge of one triangle goes through another. */
function pierces(p, q) {
  const u = sub(q, 3, q, 0), v = sub(q, 6, q, 0);
  for (const [i, j] of [[0, 3], [3, 6], [6, 0]]) {
    const d = sub(p, j, p, i), h = cross(d, v), a = dot(u, h);
    if (Math.abs(a) < 1e-12) continue;
    const s = sub(p, i, q, 0), x = dot(s, h) / a;
    if (x < 0 || x > 1) continue;
    const c = cross(s, u), y = dot(d, c) / a, t = dot(v, c) / a;
    if (y >= 0 && x + y <= 1 && t >= 0 && t <= 1) return s.map((_, k) => p[i + k] + d[k] * t);
  }
  return null;
}
/** Where two shapes go through one another, or nothing. */
export function meet(one, other) {
  const all = [0, 1, 2].map((k) => [other.reduce((m, t) => Math.min(m, t.low[k]), 1e9), other.reduce((m, t) => Math.max(m, t.high[k]), -1e9)]), apart = (a, b) => [0, 1, 2].some((k) => a.low[k] > b.high[k] || a.high[k] < b.low[k]);
  for (const a of one) {
    if (all.some(([low, high], k) => a.low[k] > high || a.high[k] < low)) continue;
    for (const b of other) if (!apart(a, b)) { const at = pierces(a.t, b.t) ?? pierces(b.t, a.t); if (at) return at; }
  }
  return null;
}
