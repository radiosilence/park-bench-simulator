// What is painted on the road: lines, dashes, studs, zigzags and words, and the strips of tarmac where something has been dug up. The lists are `paint` in the scene and `paint` of its
// kerbs. A line is worked out for each pixel, so that it is sharp up close, and far off it fades and does not break up.
import * as THREE from "three";
import { squares } from "./kerbs.js";
import { PLATE_GLSL } from "./plate.js";
import { boards } from "./letters.js";

const PAINTS = { white: "#e2e1da", red: "#a9484a", yellow: "#d8ae3a" }, TARS = { tar: "#55595c", tarred: "#71746f" }, STEP = 1.5; // metres between the points that a line is laid through
const near = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), WHOLE = [1, 0], FILLED = [-1, 0];

const SHADER = {
  vertexShader: /* glsl */ `
    uniform vec2 uSheet; // the size of the picture, in pixels
    attribute vec4 lies, dash; attribute vec3 tint; // the way across the line, half its width and which edge of it this is; metres along it, how many are painted, fewer than none for tarmac, and how many are bare
    varying vec4 vLies, vDash; varying vec3 vTint, vWorld;
    void main() {
      vec3 at = position, across = vec3(lies.x, 0.0, -lies.y);
      vec4 here = projectionMatrix * (viewMatrix * vec4(at, 1.0)), there = projectionMatrix * (viewMatrix * vec4(at + across * 0.02, 1.0));
      // Never so narrow that it falls between two pixels.
      float fine = here.w > 0.1 && there.w > 0.1 ? length((there.xy / there.w - here.xy / here.w) * uSheet * 0.5) / 0.02 : 1e4, wide = lies.z < 50.0 ? lies.z + min(0.8 / max(fine, 1e-3), 0.6) : 0.0;
      at += across * lies.w * wide;
      vLies = vec4(lies.w * wide, lies.z, 0.0, 0.0); vDash = dash; vTint = tint; vWorld = at;
      gl_Position = projectionMatrix * (viewMatrix * vec4(at, 1.0));
    }`,
  fragmentShader: /* glsl */ `
    ${PLATE_GLSL}
    varying vec4 vLies, vDash; varying vec3 vTint, vWorld;
    float laid(float s, vec2 d) { float t = d.x + d.y, n = floor(s / t); return n * d.x + min(s - n * t, d.x); }
    void main() {
      float d = distance(vWorld, cameraPosition), px = max(fwidth(vLies.x), 1e-5), much = 1.0;
      if (vLies.y < 50.0) much = clamp((min(vLies.y, vLies.x + 0.5 * px) - max(-vLies.y, vLies.x - 0.5 * px)) / px, 0.0, 1.0);
      if (vDash.z > 0.0) { float h = max(fwidth(vDash.x), 1e-4) * 0.5; much *= clamp((laid(vDash.x + h, vDash.yz) - laid(vDash.x - h, vDash.yz)) / (2.0 * h), 0.0, 1.0); }
      // Tyres have it off in crumbs, and in some places more than in others.
      vec2 at = vWorld.xz;
      float close = 1.0 - smoothstep(8.0, 30.0, d), bald = noise2(at * 0.45 + 9.0) * 0.5 + noise2(at * 3.3) * 0.2, crumbs = close > 0.0 ? noise2(at * 13.0) * 0.5 + noise2(at * 41.0) * 0.5 : 0.5, worn = mix(0.13, smoothstep(0.6 - 0.12, 0.6 + 0.12, bald + (crumbs - 0.5) * 0.75), close);
      much *= vDash.y < 0.0 ? 1.0 : 1.0 - 0.8 * worn; // nothing wears off what the road is mended with
      vec3 v = normalize(vWorld - cameraPosition);
      much *= (1.0 - 0.45 * uGround.x * pow(1.0 + v.y, 3.0)) * (1.0 - 0.92 * uGround.z);
      if (much < 0.004) discard;
      float ink = shadeInk(vWorld, 0.0);
      if (ink < 1.0 && d < 25.0) ink = max(ink, smallInk(vWorld));
      if (ink < 1.0 && d < uMidFar) ink = max(ink, midInk(vWorld));
      gl_FragColor = vec4(plate(vTint * (1.0 - 0.14 * uGround.x) * (1.0 - 0.07 * smoothstep(0.4, 0.7, noise2(at * 1.9))), ink, hazeSmooth(d)), much * 0.94);
    }`,
};

/**
 * `p` is a line `w` wide, whole or with a `dash` of [painted, bare] metres, or `studs` so many metres apart. `says` is a word
 * `wide` by `long` metres with its middle at `x`, `y`, for somebody who is going the way `f`, clockwise from north. `on` is the
 * colour, white if nothing is said.
 */
export function createPaint(world, plate, ground) {
  const out = squares({ position: 3, lies: 4, dash: 3, tint: 3 }), up = (x, y) => ground(x, y) + (world.kerbs?.on(x, y) ? 0.006 : 0.014);
  const put = (sq, x, y, lies, dash, { r, g, b }) => { sq.position.push(x, up(x, y), -y); sq.lies.push(...lies); sq.dash.push(...dash); sq.tint.push(r, g, b); return sq.count++; };
  for (const { p, w = 0.1, dash, studs, says, x, y, f = 0, wide, long, on = "white" } of [...world.paint, ...(world.kerbs?.paint ?? [])]) {
    const colour = new THREE.Color(PAINTS[on] ?? TARS[on]);
    if (says) {
      const t = (f * Math.PI) / 180, { boards: letters, width } = boards(says, 1, { solid: 0.8, space: 0.16 }), sq = out.at(x, y);
      for (const four of letters) { const [a, b, c, d] = four.map(([u, v]) => { const r = (u / width - 0.5) * wide, s = (v - 0.5) * long; return put(sq, x + Math.cos(t) * r + Math.sin(t) * s, y - Math.sin(t) * r + Math.cos(t) * s, [1, 0, 99, 0], [0, 1, 0], colour); }); sq.index.push(a, b, c, a, c, d); }
      continue;
    }
    const pattern = studs ? [w, studs - w] : dash ?? (TARS[on] ? FILLED : WHOLE), l = p.slice(1).map((q, i) => near(p[i], q)), way = p.slice(1).map(([u, v], i) => [(u - p[i][0]) / l[i], (v - p[i][1]) / l[i]]), spots = [];
    p.forEach(([u, v], i) => {
      const [ax, ay] = way[i - 1] ?? way[i], [bx, by] = way[i] ?? way[i - 1], m = Math.hypot(ax + bx, ay + by) || 1, nx = -(ay + by) / m, ny = (ax + bx) / m, k = 1 / Math.max(0.5, nx * -by + ny * bx);
      spots.push([u, v, nx * k, ny * k]);
      const many = Math.ceil((l[i] ?? 0) / STEP);
      for (let j = 1; j < many; j++) spots.push([u + (bx * l[i] * j) / many, v + (by * l[i] * j) / many, -by, bx]);
    });
    let s = 0, before = null;
    spots.forEach((spot, i) => {
      const [u, v, nx, ny] = spot, sq = out.at(...(spots[i - 1] ?? spot)), pair = (to, [px, py, qx, qy], at) => [-1, 1].map((side) => put(to, px, py, [qx, qy, w / 2, side], [at, ...pattern], colour));
      if (i) { const from = before.sq === sq ? before.pair : pair(sq, spots[i - 1], s); s += near(spots[i - 1], spot); const to = pair(sq, spot, s); sq.index.push(from[0], to[0], to[1], from[0], to[1], from[1]); before = { sq, pair: to }; } else before = { sq, pair: pair(sq, spot, 0) };
    });
  }
  const size = { value: new THREE.Vector2(1, 1) }, view = new THREE.Vector4();
  const material = new THREE.ShaderMaterial({ ...SHADER, uniforms: { ...plate, uSheet: size }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }), group = new THREE.Group();
  for (const mesh of out.meshes(material, 0.2)) {
    mesh.onBeforeRender = (renderer) => { renderer.getCurrentViewport(view); size.value.set(view.z, view.w); };
    group.add(mesh);
  }
  group.matrixWorldAutoUpdate = false;
  return group;
}
