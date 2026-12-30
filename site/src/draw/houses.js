import * as THREE from "three";
import { solidMaterial } from "./plate.js";
import { heightAt, SOLID } from "../sim/world.js";
import { hipped } from "../sim/roofs.js";

// What a wall is made of. The whole number travels to the shader with a fraction that is the building's own.
const BLANK = 0, HOUSE = 1, SHOP = 2, BLOCK = 3, CHURCH = 4;
export const UNIT = 5.6; // metres of shopfront to a shop

/** Fronts are printed on flat walls: brick, sashes, doors, shopfronts and, as the light goes, lamps behind the glass. */
const HEAD = /* glsl */ `
uniform vec3 uSigns[7];
float slot(vec2 p, vec2 lo, vec2 hi) { vec2 w = max(fwidth(p), 0.004) * 0.7; vec2 s = smoothstep(lo - w, lo + w, p) * (1.0 - smoothstep(hi - w, hi + w, p)); return s.x * s.y; }`;
const FRONTS = /* glsl */ `
  if (vWall.w >= 1.0) {
    float kind = floor(vWall.w + 0.001), own = fract(vWall.w), along = vWall.x, len = vWall.y, eave = vWall.z, up = vWorld.y - vBase;
    vec3 trim = vec3(0.96, 0.92, 0.82), pane = vec3(0.45, 0.53, 0.58), warm = mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.90, 0.66), own);
    float near = 1.0 - smoothstep(14.0, 38.0, d), far = 1.0 - smoothstep(260.0, 520.0, d);
    vec3 before = paper;
    float glass = 0.0, lit = 0.0, wares = 0.0;
    if (kind < 3.0) {
      vec2 brick = vec2(along / 0.24, up / 0.085);
      brick.x += 0.5 * mod(floor(brick.y), 2.0);
      float r = hash21(floor(brick) + own * 90.0);
      paper *= 1.0 - near * (0.17 * step(0.78, r) - 0.07 * step(r, 0.1));
      paper *= 1.0 - 0.1 * smoothstep(0.45, 0.6, noise2(vec2(along * 0.35, up * 0.22) + own * 50.0));
    }
    float shop = kind == 2.0 ? 1.0 : 0.0, floor0 = shop > 0.0 ? 3.75 : 0.0;
    if (kind == 3.0) {
      // Long bands of window, and the slab edge between them.
      float storey = up / 3.1, level = floor(storey), bay = along / 1.45;
      vec2 q = vec2(fract(bay) * 1.45, fract(storey) * 3.1);
      float in0 = step(level + 0.9, eave / 3.1) * step(0.5, along) * step(along, len - 0.5);
      glass = slot(q, vec2(0.07, 0.95), vec2(1.38, 2.5)) * in0;
      paper = mix(paper, trim, slot(q, vec2(-1.0, 0.8), vec2(9.0, 2.65)) * in0 * 0.55);
      paper = mix(paper, before * 0.86, slot(q, vec2(-1.0, -0.1), vec2(9.0, 0.22)) * step(0.5, level) * 0.7);
      lit = step(hash21(vec2(floor(bay / 3.0), level) + own * 70.0), uDusk * 0.62);
    } else if (kind == 4.0) {
      float bays = max(1.0, floor(len / 3.6)), bw = len / bays, x = (fract(along / bw) - 0.5) * bw, tall = min(eave - 1.2, 6.0);
      float arch = tall - x * x * 2.2;
      glass = slot(vec2(x, up), vec2(-0.55, 1.7), vec2(0.55, arch)) * step(3.5, len);
      paper = mix(paper, trim, slot(vec2(x, up), vec2(-0.75, 1.5), vec2(0.75, arch + 0.28)) * step(3.5, len) * 0.7);
      pane = mix(vec3(0.35, 0.45, 0.6), vec3(0.72, 0.36, 0.3), step(0.5, hash21(floor(vec2(x, up) * 4.0) + own)));
      lit = step(own, uDusk * 0.5);
    } else {
      float bays = max(1.0, floor(len / (shop > 0.0 ? 2.4 : 2.7))), bw = len / bays, bay = floor(along / bw), x = (along / bw - bay - 0.5) * bw;
      float storey = (up - floor0) / 2.95, level = floor(storey), y = fract(storey) * 2.95;
      float in0 = step(0.0, storey) * step(level * 2.95 + 2.45 + floor0, eave + 0.3) * step(2.0, len);
      float door = shop < 1.0 && level == 0.0 && bay == floor(own * bays) ? 1.0 : 0.0;
      vec2 q = vec2(x, y);
      if (door > 0.5) {
        paper = mix(paper, trim, slot(q, vec2(-0.72, -1.0), vec2(0.72, 2.45)) * in0);
        paper = mix(paper, uSigns[int(own * 6.99)] * 0.92, slot(q, vec2(-0.47, -1.0), vec2(0.47, 2.02)) * in0);
        glass = slot(q, vec2(-0.47, 2.1), vec2(0.47, 2.34)) * in0;
      } else {
        paper = mix(paper, trim, slot(q, vec2(-0.68, 0.78), vec2(0.68, 2.55)) * in0);
        glass = slot(q, vec2(-0.5, 0.92), vec2(0.5, 2.38)) * in0;
        float bar = slot(q, vec2(-0.5, 1.61), vec2(0.5, 1.69)) + slot(q, vec2(-0.02, 0.92), vec2(0.02, 2.38));
        glass *= 1.0 - bar * near;
        // Half a blind, in some.
        float r = hash21(vec2(bay, level) + own * 31.0);
        if (r > 0.6) { float blind = slot(q, vec2(-0.5, 2.38 - r * 0.9), vec2(0.5, 2.38)) * in0; paper = mix(paper, vec3(0.93, 0.87, 0.74), blind); glass *= 1.0 - blind; }
      }
      lit = step(hash21(vec2(bay, level) + own * 57.0), uDusk * 0.7);
      if (shop > 0.0 && up < 3.75) {
        float units = max(1.0, floor(len / ${UNIT.toFixed(1)} + 0.5)), uw = len / units, unit = floor(along / uw), u = along - unit * uw, r = hash21(vec2(unit, 3.0) + own * 43.0), s = hash21(vec2(unit, 9.0) + own * 17.0);
        vec3 sign = uSigns[int(r * 6.99)], ink2 = r > 0.86 ? vec3(0.2, 0.3, 0.4) : vec3(0.98, 0.94, 0.84);
        paper = mix(vec3(0.86, 0.80, 0.69), sign * 0.8, slot(vec2(u, up), vec2(0.28, 0.0), vec2(uw - 0.28, 3.0)));
        paper = mix(paper, sign, slot(vec2(u, up), vec2(0.18, 2.98), vec2(uw - 0.18, 3.68)));
        // A sign seen from a bench: the weight of words without the words.
        float wide = uw * (0.32 + 0.3 * s), lx = u - uw * 0.5 + wide * 0.5, cell = lx / 0.31, letter = hash21(vec2(floor(cell), unit) + own * 11.0);
        if (lx > 0.0 && lx < wide && letter > 0.14) paper = mix(paper, ink2, slot(vec2(fract(cell) * 0.31, up), vec2(0.04, 3.16), vec2(0.17 + 0.1 * letter, 3.4 + 0.12 * step(0.6, letter))));
        float dw = 1.0, dx = s > 0.5 ? 0.5 : uw - 0.5 - dw, inDoor = slot(vec2(u, up), vec2(dx, 0.05), vec2(dx + dw, 2.75));
        float bars = floor((uw - 0.9) / 1.35), mullion = abs(fract((u - 0.45) / ((uw - 0.9) / bars)) - 0.5);
        glass = slot(vec2(u, up), vec2(0.45, 0.55), vec2(uw - 0.45, 2.75)) * (1.0 - smoothstep(0.47, 0.49, mullion) * near);
        glass = max(glass * (1.0 - slot(vec2(u, up), vec2(dx - 0.08, 0.0), vec2(dx + dw + 0.08, 2.85))), inDoor * slot(vec2(u, up), vec2(dx + 0.12, 0.3), vec2(dx + dw - 0.12, 2.6)));
        // Things in the window, piled up from the sill.
        float shelf = 0.55 + 0.9 * hash21(vec2(floor(u / 0.34), unit) + own * 5.0);
        pane = mix(vec3(0.38, 0.46, 0.52), uSigns[int(hash21(vec2(floor(u / 0.34), unit + 7.0)) * 6.99)] * 0.75, step(up, shelf) * near);
        wares = step(up, shelf) * (1.0 - smoothstep(30.0, 60.0, d));
        warm = mix(vec3(1.0, 0.86, 0.55), vec3(0.93, 0.97, 0.9), step(0.6, s));
        lit = step(r * 0.8, uDusk * 1.5 + 0.05);
      }
    }
    paper = mix(before, paper, far);
    glass *= far;
    // The sky lies across the glass in one slant.
    float slant = step(0.62, fract((along + up * 0.8) * 0.21 + own));
    paper = mix(paper, pane * (1.0 + 0.2 * slant), glass);
    // What stands in a lit window is dark against it, and in full sun nobody can tell that a light is on.
    warm *= mix(1.0, 0.62 + 0.2 * hash21(floor(vec2(along / 0.34, 1.0))), wares);
    lamp = vec4(warm * (0.92 + 0.08 * slant), glass * lit * smoothstep(0.0, 0.3, uDusk) * mix(0.12, 0.95, dim));
  }`;

/** The town's buildings from their footprints: walls with a front printed on them, pitched roofs, parapets and pots. */
export function createHouses(world, plate, palette) {
  const position = [], normal = [], tint = [], base = [], wall = [], NONE = [0, 0, 0, 0];
  const put = (p, n, colour, ground, w = NONE) => { position.push(...p); normal.push(...n); tint.push(colour.r, colour.g, colour.b); base.push(ground); wall.push(...w); };
  const face = (points, n, colour, ground, walls) => { for (let i = 1; i + 1 < points.length; i++) for (const k of [0, i, i + 1]) put(points[k], n, colour, ground, walls?.[k]); };
  const flat = (points, colour, ground = 0) => {
    const [a, b, c] = points, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    face(points, n.map((k) => k / l), colour, ground);
  };
  const box = (cx, cy, z0, z1, a, half, colour) => {
    const [dx, dy] = a, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [cx + dx * s * half[0] - dy * t * half[1], cy + dy * s * half[0] + dx * t * half[1]]);
    c.forEach(([x, y], i) => { const [u, v] = c[(i + 1) % 4]; flat([[x, z0, -y], [u, z0, -v], [u, z1, -v], [x, z1, -y]], colour); });
    flat(c.map(([x, y]) => [x, z1, -y]), colour);
  };
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  world.buildings.forEach((house, i) => {
    const ring = house.p.slice(), n = ring.length;
    let area = 0;
    ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % n]; area += (x * v - u * y) / 2; });
    if (Math.abs(area) < 8) return;
    let shops = new Set(house.s ?? []);
    if (area < 0) { ring.reverse(); shops = new Set([...shops].map((k) => (2 * n - 2 - k) % n)); }
    const kind = { shop: SHOP, block: BLOCK, church: CHURCH, shed: BLANK }[house.t] ?? HOUSE, own = hash(i, 3) * 0.98, z = house.z - world.minH, low = z - 1.6;
    // Neighbours in a terrace share their bricks, so the colour changes by the street and not by the door.
    const street = hash(Math.floor(ring[0][0] / 70), Math.floor(ring[0][1] / 70)), rendered = house.brick === undefined && hash(i, 9) > (kind === BLOCK ? 0.45 : 0.86);
    const brick = rendered ? palette.render[Math.floor(hash(i, 5) * 3)] : palette.bricks[house.brick ?? Math.floor((street * 0.75 + hash(i, 6) * 0.25) * 5)], colour = kind === CHURCH ? palette.bricks[1] : brick;
    // Which way the ridge would run, and what the scan found there: a roof is drawn where the shade says it is.
    let long = [1, 0], best = 0;
    ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % n], l = Math.hypot(u - x, v - y); if (l > best) { best = l; long = [(u - x) / l, (v - y) / l]; } });
    const cx = ring.reduce((a, p) => a + p[0], 0) / n, cy = ring.reduce((a, p) => a + p[1], 0) / n;
    /** The roof as scanned, taking the ridge to run along `dir`: its height, the height by the gutters, and halfway. */
    const measure = (dir) => {
      const s = ring.map(([x, y]) => (x - cx) * dir[0] + (y - cy) * dir[1]), t = ring.map(([x, y]) => -(x - cx) * dir[1] + (y - cy) * dir[0]);
      const box = [Math.min(...s), Math.max(...s), Math.min(...t), Math.max(...t)], [s0, s1, t0, t1] = box, inset = Math.min(1.3, (t1 - t0) / 5);
      const scan = (c) => { const list = [0.15, 0.3, 0.45, 0.6, 0.75, 0.88].map((q) => { const a = s0 + (s1 - s0) * q; return heightAt(world, cx + a * dir[0] - c * dir[1], cy + a * dir[1] + c * dir[0], SOLID) - z; }).sort((p, q) => p - q); return (list[2] + list[3]) / 2; };
      let ridge = -1, tm = 0;
      for (const f of [0.34, 0.42, 0.5, 0.58, 0.66]) { const c = t0 + (t1 - t0) * f, h = scan(c); if (h > ridge) { ridge = h; tm = c; } }
      const sides = [scan(t0 + inset), scan(t1 - inset)];
      return { dir, box, inset, ridge, tm, sides, rise: ridge - (sides[0] + sides[1]) / 2 };
    };
    // Terraces turn their gables to each other, so the ridge may cross the longer side.
    const [first, second] = [measure(long), measure([-long[1], long[0]])], roof = second.rise > first.rise + 0.3 ? second : first, { ridge, tm, inset } = roof, [s0, s1, t0, t1] = roof.box;
    long = roof.dir;
    const fall = (side, room) => Math.max(ridge * 0.5, side - ((ridge - side) * inset) / Math.max(1, room - inset)), seen = Math.abs(ridge - house.h) < house.h * 0.5;
    const pitched = !house.hip && kind !== BLOCK && kind !== BLANK && n <= 16 && seen && ridge > 4 && roof.rise > 0.8 && Math.abs(area) < 700 && Math.abs(area) / ((s1 - s0) * (t1 - t0)) > 0.55;
    const [e0, e1] = [z + fall(roof.sides[0], tm - t0), z + fall(roof.sides[1], t1 - tm)];
    const top = z + ridge, eave = house.hip ? z + house.hip.eave : pitched ? Math.min(e0, e1) : z + (seen ? Math.max(2.4, Math.min(house.h * 1.1, ridge)) : house.h);
    ring.forEach(([x, y], k) => {
      const [u, v] = ring[(k + 1) % n], l = Math.hypot(u - x, v - y);
      if (l < 0.05) return;
      const out = [(v - y) / l, 0, (u - x) / l], front = kind === SHOP ? (shops.has(k) ? SHOP : l > 2.6 && l < 9 ? HOUSE : BLANK) : kind === HOUSE && l < 2.2 ? BLANK : kind;
      // Counted from the far end of the wall, no bay is the one with the door: a hipped house has its only one between the wings.
      const past = house.hip && k !== 2 ? l : 0, at = (along) => [along + past, l, eave - z, front ? front + own : 0];
      face([[x, low, -y], [u, low, -v], [u, eave, -v], [x, eave, -y]], out, colour, z, [at(0), at(l), at(l), at(0)]);
      const dx = (u - x) / l, dy = (v - y) / l, over = (s, reach, h) => [x + dx * s + dy * reach, h, -(y + dy * s - dx * reach)];
      if (front === SHOP) {
        // The ledge over the sign, and an awning on every third shop.
        for (const [h0, h1, r] of [[3.7, 3.86, 0.3]]) { flat([over(0, r, z + h0), over(l, r, z + h0), over(l, r, z + h1), over(0, r, z + h1)], palette.kerb); flat([over(0, r, z + h1), over(l, r, z + h1), over(l, 0, z + h1), over(0, 0, z + h1)], palette.kerb); flat([over(0, 0, z + h0), over(l, 0, z + h0), over(l, r, z + h0), over(0, r, z + h0)], palette.kerb); }
        const units = Math.max(1, Math.floor(l / UNIT + 0.5)), uw = l / units;
        for (let q = 0; q < units; q++) {
          if (hash(i, q + 20) > 0.36) continue;
          const stripe = palette.signs[Math.floor(hash(i, q + 40) * 6.99)], strips = Math.max(4, Math.round((uw - 0.6) / 0.42)), sw = (uw - 0.6) / strips;
          for (let s = 0; s < strips; s++) {
            const s0 = q * uw + 0.3 + s * sw, s1 = s0 + sw, c = s % 2 ? palette.kerb : stripe;
            flat([over(s0, 1.35, z + 2.55), over(s1, 1.35, z + 2.55), over(s1, 0.02, z + 3.05), over(s0, 0.02, z + 3.05)], c);
            flat([over(s0, 1.35, z + 2.34), over(s1, 1.35, z + 2.34), over(s1, 1.35, z + 2.55), over(s0, 1.35, z + 2.55)], c);
          }
        }
      }
      if (!pitched && !house.hip && kind !== BLANK && l > 1.5) flat([over(0, 0.08, eave - 0.3), over(l, 0.08, eave - 0.3), over(l, 0.08, eave + 0.45), over(0, 0.08, eave + 0.45)], palette.kerb);
    });
    if (house.hip) {
      const { a, b, deep, eave: gutter, ridge: high } = house.hip, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], { faces, lines } = hipped(house.hip, z);
      const tiles = palette.roof.clone().lerp(palette.slate, 0.3), moss = tiles.clone().lerp(palette.lawnDark, 0.6), rise = (high - gutter) / (deep / 2);
      for (const points of faces) flat(points.map(([x, y, h]) => [x, h, -y]), tiles);
      // A white board under the gutter all the way round, and moss on the tiles just above it, thicker in some places than in others.
      for (const { a: [x, y, h], b: [u, v], out: [ox, oy], low } of lines) if (low) {
        flat([[x, h - 0.2, -y], [u, h - 0.2, -v], [u, h, -v], [x, h, -y]], palette.kerb);
        const m = Math.hypot(u - x, v - y), [dx, dy] = [(u - x) / m, (v - y) / m], bits = Math.ceil(m / 0.3);
        const upTo = (s, w) => { const e = Math.min(m - w, Math.max(w, s)); return [x + dx * e - ox * w, h + rise * w + 0.025, -(y + dy * e - oy * w)]; }, thick = (j) => 0.42 + 0.16 * Math.sin(j * 0.33 + x) + 0.11 * Math.sin(j * 0.81 + y);
        for (let j = 0; j < bits; j++) { const s = [j, j + 1].map((q) => (q / bits) * m); flat([upTo(s[0], 0), upTo(s[1], 0), upTo(s[1], thick(j + 1)), upTo(s[0], thick(j))], moss); }
      }
      for (const s of [0.36, 0.7]) box(a[0] + dir[0] * l * s - dir[1] * deep * 0.36, a[1] + dir[1] * l * s + dir[0] * deep * 0.36, z + gutter + 1, z + high + 0.75, dir, [0.5, 0.36], colour);
      return;
    }
    if (pitched) {
      const o = 0.25, tiles = street > 0.5 ? palette.slate : palette.roof;
      const at = (a, c, h) => [cx + a * long[0] - c * long[1], h, -(cy + a * long[1] + c * long[0])];
      flat([at(s0 - o, t0 - o, e0 - 0.1), at(s1 + o, t0 - o, e0 - 0.1), at(s1 + o, tm, top), at(s0 - o, tm, top)], tiles);
      flat([at(s1 + o, t1 + o, e1 - 0.1), at(s0 - o, t1 + o, e1 - 0.1), at(s0 - o, tm, top), at(s1 + o, tm, top)], tiles);
      for (const [a, sign] of [[s0, 1], [s1, -1]]) flat(sign > 0 ? [at(a, t1, eave - 0.1), at(a, t0, eave - 0.1), at(a, t0, e0 - 0.1), at(a, tm, top - 0.08), at(a, t1, e1 - 0.1)] : [at(a, t0, eave - 0.1), at(a, t1, eave - 0.1), at(a, t1, e1 - 0.1), at(a, tm, top - 0.08), at(a, t0, e0 - 0.1)], colour);
      const [high, edge] = e0 > e1 ? [e0, t0] : [e1, t1];
      if (high > eave + 0.15) flat([at(s0, edge, eave - 0.1), at(s1, edge, eave - 0.1), at(s1, edge, high - 0.05), at(s0, edge, high - 0.05)], colour);
      if (kind !== CHURCH) for (const a of hash(i, 11) > 0.5 ? [s0 + 0.5] : [s0 + 0.5, s1 - 0.5]) {
        const [px, , py] = at(a, tm, 0);
        box(px, -py, top - 0.7, top + 0.8, long, [0.32, 0.6], colour);
        for (const c of [-0.36, 0, 0.36]) { const [qx, , qy] = at(a, tm + c, 0); box(qx, -qy, top + 0.8, top + 1.15, long, [0.1, 0.1], palette.roof); }
      }
      return;
    }
    for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), [])) face([p, q, r].map((k) => [ring[k][0], eave, -ring[k][1]]), [0, 1, 0], palette.slate, 0);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [["position", position, 3], ["normal", normal, 3], ["tint", tint, 3], ["base", base, 1], ["wall", wall, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const material = solidMaterial(plate, { marks: FRONTS, head: HEAD, wall: true });
  material.uniforms = { ...plate, uSigns: { value: palette.signs } };
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return mesh;
}
