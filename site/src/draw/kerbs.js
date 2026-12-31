// The roads as they are laid: tarmac between the kerbs, the kerbstones, the footway where it comes down to a dropped one, and
// what has been done to the tarmac since. All of it stands still, in squares of the map that are left out behind the eye.
// draw/ground.js has the shader of the tarmac, and draws its own sheet round what is laid here.
import * as THREE from "three";
import { PLATE_GLSL, solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";
import { FLARE, gullies, LIP, PITCH, RAMP, STEP, STONE, wear } from "../sim/kerbs.js";

const SQUARE = 400, UNDER = 0.14, LOW = 0.05, ROUND = 0.035; // metres: a square of the map, how far the tarmac goes in under the stones and the stones down into it, and how far their edge is rounded off
const FAR = { stones: 230, wear: 95 }; // metres from the eye past which they are finer than the picture
const TAKEN = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp }; // the sheet of the ground keeps off whatever has been drawn with this

/** Corners and triangles, kept by the square of the map that they are in. */
export function squares(sizes) {
  const all = new Map(), names = Object.keys(sizes);
  return {
    at(x, y) { const key = `${Math.floor(x / SQUARE)},${Math.floor(y / SQUARE)}`; if (!all.has(key)) all.set(key, { index: [], count: 0, ...Object.fromEntries(names.map((n) => [n, []])) }); return all.get(key); },
    meshes(material, order) {
      return [...all.values()].map((one) => {
        const g = new THREE.BufferGeometry();
        for (const n of names) g.setAttribute(n, n === "normal" ? new THREE.BufferAttribute(new Int8Array(one[n].map((v) => Math.round(v * 127))), 3, true) : new THREE.Float32BufferAttribute(one[n], sizes[n]));
        g.setIndex(one.count > 65535 ? new THREE.Uint32BufferAttribute(one.index, 1) : new THREE.Uint16BufferAttribute(one.index, 1));
        g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, material);
        mesh.renderOrder = order; mesh.matrixAutoUpdate = false;
        return mesh;
      });
    },
  };
}

/** The tarmac, in triangles that are flat just where sim/kerbs.js has them so. Each corner knows how far it is from the kerb, and from the middle of its road, and how wide that is. */
function bedOf({ kerbs, w, h, lines }) {
  const out = squares({ position: 3, road: 3 }), SMALL = PITCH / 2, roads = new Map();
  for (const l of lines) if (l.k === "road") for (let i = 1; i < l.p.length; i++) {
    const [ax, ay] = l.p[i - 1], [bx, by] = l.p[i], room = l.w / 2 + 3;
    for (let r = Math.floor((Math.min(ay, by) - room) / 8); r <= (Math.max(ay, by) + room) / 8; r++) for (let c = Math.floor((Math.min(ax, bx) - room) / 8); c <= (Math.max(ax, bx) + room) / 8; c++) { const k = `${c},${r}`; if (!roads.has(k)) roads.set(k, []); roads.get(k).push([ax, ay, bx - ax, by - ay, l.w / 2, l.main ? 1 : 0]); }
  }
  /** How far a place is from the middle of the road it is on, and half the width of that. Where two meet it is the main one's. */
  function middle(x, y) {
    let best = [99, 3], least = Infinity;
    for (const [ax, ay, dx, dy, half, main] of roads.get(`${Math.floor(x / 8)},${Math.floor(y / 8)}`) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y), much = d - half - main * 3;
      if (much < least) { least = much; best = [d, half]; }
    }
    return best;
  }
  const known = new Map(), off = (x, y) => { const n = kerbs.near(x, y); return n ? n.d : kerbs.on(x, y) ? -9 : 9; };
  /** One corner in the square it belongs to, made once. */
  const corner = (sq, x, y, d) => { const key = `${Math.round(x * 512)},${Math.round(y * 512)}`; let mine = known.get(sq); if (!mine) known.set(sq, (mine = new Map())); if (!mine.has(key)) { mine.set(key, sq.count++); sq.position.push(x, kerbs.bed(x, y), -y); sq.road.push(-d, ...middle(x, y)); } return mine.get(key); };
  function flat(sq, p) { const k = p.map(([x, y, d]) => corner(sq, x, y, d)); for (let i = 2; i < k.length; i++) sq.index.push(k[0], k[i - 1], k[i]); }
  /** What of a triangle is on the tarmac, or just under the stones beside it. */
  const clipped = (tri) => tri.flatMap((a, i) => { const b = tri[(i + 1) % 3], within = a[2] <= UNDER, t = (UNDER - a[2]) / (b[2] - a[2]); return [...(within ? [a] : []), ...(within !== b[2] <= UNDER ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, UNDER]] : [])]; });
  for (let y = 0; y < h; y += PITCH) for (let x = 0; x < w; x += PITCH) {
    const d = off(x + 1, y + 1);
    if (d > PITCH) continue;
    const sq = out.at(x, y), cell = (x0, y0, size) => { const q = [[x0, y0], [x0 + size, y0], [x0 + size, y0 + size], [x0, y0 + size]].map(([u, v]) => [u, v, off(u, v)]); for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const p = tri.every((c) => c[2] <= UNDER) ? tri : clipped(tri); if (p.length > 2) flat(sq, p); } };
    if (d < -PITCH) cell(x, y, PITCH);
    else for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cell(x + u * SMALL, y + v * SMALL, SMALL);
  }
  return out;
}

const LAID = 0, BLISTER = 1; // what a corner of the stonework is

/** The kerbstones, with their tops level and their edge rounded, and the blister paving behind the dropped ones. */
function stonesOf(world) {
  const { kerbs, w, h } = world, out = squares({ position: 3, normal: 3, wall: 4 }), within = ([x, y]) => x > 0 && y > 0 && x < w && y < h, last = kerbs.rings.length;
  for (let r = 0; r < last; r++) {
    const ring = kerbs.rings[r], n = ring.length;
    // Points along it, close together where it goes down, each facing the way between the stones on either side.
    const side = ring.map(([x, y], i) => { const [u, v] = ring[(i + 1) % n], l = Math.hypot(u - x, v - y) || 1; return [(u - x) / l, (v - y) / l, l]; }), spots = [];
    for (let i = 0, s = 0; i < n; i++) {
      const [x, y] = ring[i], [dx, dy, l] = side[i], [px, py] = side[(i + n - 1) % n], m = Math.hypot(dx + px, dy + py) || 1, k = 1 / Math.max(0.6, ((dx + px) * dx + (dy + py) * dy) / m);
      spots.push([x, y, ((dy + py) / m) * k, (-(dx + px) / m) * k, s]);
      let near = false; for (let t = 0; t <= l; t += 0.5) near ||= kerbs.dropped(x + dx * t, y + dy * t) > 0;
      const many = Math.ceil(l / (near ? 0.3 : 2));
      for (let j = 1; j < many; j++) spots.push([x + (dx * l * j) / many, y + (dy * l * j) / many, dy, -dx, s + (l * j) / many]);
      s += l;
    }
    let before = null;
    for (let i = 0; i <= spots.length; i++) {
      const [x, y, u, v, at] = spots[i % spots.length], s = i < spots.length ? at : spots.at(-1)[4] + Math.hypot(x - spots.at(-1)[0], y - spots.at(-1)[1]);
      if (!within([x, y])) { before = null; continue; }
      const sq = out.at(x, y), down = kerbs.dropped(x, y), level = kerbs.bed(x, y), top = level + STEP - (STEP - LIP) * down, soft = Math.min(ROUND, (top - level) * 0.6);
      const put = (to) => {
        const from = to.count, add = (d, z, up, across) => { to.position.push(x + u * d, z, -(y + v * d)); to.normal.push(up ? 0 : -u, up, up ? 0 : v); to.wall.push(s, across, down, LAID + r * 0.0001); };
        add(STONE, top, 1, STONE); add(soft, top, 1, soft); add(0, top - soft, 0, 0); add(0, level - LOW, 0, -(top - level));
        to.count += 4;
        return from;
      };
      const mine = put(sq);
      if (before) { const was = before.sq === sq ? before.at : before.again(sq); for (let k = 0; k < 3; k++) sq.index.push(was + k, mine + k + 1, was + k + 1, was + k, mine + k, mine + k + 1); }
      before = { sq, at: mine, again: put };
    }
    // An island no wider than its own kerbs and a slab is stone right across.
    const [mx, my] = [0, 1].map((k) => spots.reduce((s, q) => s + q[k], 0) / spots.length);
    if (n < 40 && spots.every(([x, y]) => Math.hypot(x - mx, y - my) < 3) && within([mx, my])) {
      const sq = out.at(mx, my), o = sq.count, top = kerbs.bed(mx, my) + STEP + 0.004, add = (x, y) => { sq.position.push(x, top, -y); sq.normal.push(0, 1, 0); sq.wall.push(0.4, 0.2, 0, LAID + r * 0.0001); sq.count++; };
      add(mx, my); for (const [x, y, u, v] of spots) add(x + u * 0.2, y + v * 0.2);
      spots.forEach((_, i) => sq.index.push(o, o + 1 + ((i + 1) % spots.length), o + 1 + i));
    }
  }
  for (const { x, y, dx, dy, half, kind } of kerbs.drops ?? []) if (kind) {
    const wide = half * 2, many = 8, sq = out.at(x, y), from = sq.count, DEEP = 0.8, red = kind === "red" ? 1 : 0;
    for (let i = 0; i <= many; i++) { const a = -half + (wide * i) / many, n = kerbs.near(x + dx * a, y + dy * a), [px, py, u, v] = [n.x, n.y, n.dy, -n.dx]; for (let j = 0; j <= 2; j++) { const d = STONE + 0.02 + (DEEP * j) / 2, qx = px + u * d, qy = py + v * d; sq.position.push(qx, heightAt(world, qx, qy) + 0.012, -qy); sq.normal.push(0, 1, 0); sq.wall.push(a + half, d - STONE - 0.02, red, BLISTER); } }
    for (let i = 0; i < many; i++) for (let j = 0; j < 2; j++) { const o = from + i * 3 + j; sq.index.push(o, o + 1, o + 4, o, o + 4, o + 3); }
    sq.count += (many + 1) * 3;
  }
  return out;
}

const STONES = /* glsl */ `
  float soaking = 1.0 - 0.2 * uGround.x;
  bool dots = vWall.w > 0.5;
  if (dots) {
    // Slabs with six rows of blisters each, that a cane or a sole can find.
    vec2 slab = vWall.xy / 0.4, one = floor(slab), q = fract(slab), rim = min(q, 1.0 - q), sw = fwidth(slab) + 0.01;
    paper = mix(vec3(0.80, 0.71, 0.52), vec3(0.70, 0.40, 0.35), vWall.z) * (0.95 + 0.09 * hash21(one + floor(vWall.w * 7.0)));
    vec2 b = fract(slab * 6.0) - 0.5; float r = length(b), bw = fwidth(slab.x * 6.0) + 0.02, seen = 1.0 - smoothstep(0.25, 0.8, bw);
    paper *= 1.0 + seen * (0.12 * (1.0 - smoothstep(0.3 - bw, 0.3 + bw, r)) - 0.24 * smoothstep(0.42 + bw, 0.42 - bw, r) * step(0.0, dot(b, vec2(0.6, 0.8))) * smoothstep(0.24, 0.34, r));
    paper *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, sw.x, rim.x) * smoothstep(0.0, sw.y, rim.y)) * min(1.0, 0.012 / max(sw.x, sw.y) * 3.0);
    paper *= 1.0 - 0.14 * smoothstep(0.45, 0.75, noise2(vWorld.xz * 2.7));
  } else {
    // Stones a yard long, no two of one grey, with dirt in the joints and along the foot of them.
    float s = vWall.x / 0.915, one = floor(s), q = fract(s), sw = fwidth(s), joint = 1.0 - smoothstep(0.004 + sw * 0.4, 0.010 + sw, min(q, 1.0 - q)), own = hash21(vec2(one, floor(vWall.w * 10000.0 + 0.5) + 3.0));
    float worn = noise2(vWorld.xz * 3.1 + own * 30.0), away = 1.0 - smoothstep(14.0, 40.0, d);
    paper = mix(vec3(0.70, 0.71, 0.72), vec3(0.80, 0.795, 0.775), 0.5 + (own - 0.5) * away);
    paper *= 1.0 - away * (0.13 * smoothstep(0.5, 0.72, worn) + 0.06 * step(0.8, hash21(floor(vWorld.xz * 90.0))) * (1.0 - smoothstep(2.0, 7.0, d)));
    paper *= 1.0 - 0.55 * joint * min(1.0, 0.018 / max(sw, 0.001)) * away;
    float low = smoothstep(0.02, -0.11, vWall.y); // from the edge down
    paper *= 1.0 - 0.34 * low * (0.65 + 0.5 * worn);
    paper = mix(paper, vec3(0.42, 0.45, 0.33), 0.35 * away * smoothstep(0.6, 0.75, noise2(vWorld.xz * 1.1 + 7.0)) * smoothstep(0.2, 0.28, vWall.y));
  }
  paper *= 1.0 - 0.2 * uGround.x;
`;

const PATCH = 0, CRACK = 1, SEAM = 2, LID = 3, HATCH = 4, GRATE = 5;
/** What has been done to the tarmac, laid on it as a darker or a lighter print: each is so wide and so long, and of one of those kinds. */
function wearOf(world) {
  const { kerbs } = world, out = squares({ position: 3, mark: 4 }), KINDS = { patch: PATCH, crack: CRACK, seam: SEAM, lid: LID, hatch: HATCH };
  const lay = (x, y, dx, dy, wide, long, kind, seed) => {
    const nx = Math.max(1, Math.ceil(wide / 1.5)), ny = Math.max(1, Math.ceil(long / 1.5)), sq = out.at(x, y), from = sq.count;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - 0.5) * wide, b = (j / ny - 0.5) * long, px = x + dy * a + dx * b, py = y - dx * a + dy * b; sq.position.push(px, kerbs.bed(px, py) + 0.003, -py); sq.mark.push(a, b, wide / 2 + kind * 100, long / 2 + Math.floor(seed * 50) * 100); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = from + j * (nx + 1) + i; sq.index.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1); }
    sq.count += (nx + 1) * (ny + 1);
  };
  for (const { x, y, dx, dy, wide, long, k, seed } of wear(world)) lay(x, y, dx, dy, wide, long, KINDS[k], seed);
  for (const { x, y, dx, dy } of gullies(world)) lay(x, y, dx, dy, 0.42, 0.44, GRATE, 0);
  return out;
}
const WEAR = {
  vertexShader: /* glsl */ `attribute vec4 mark; varying vec4 vMark; varying vec3 vWorld; void main() { vMark = mark; vWorld = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.0)); }`,
  // 0.5 leaves the tarmac as it was.
  fragmentShader: /* glsl */ `
    ${PLATE_GLSL}
    varying vec4 vMark; varying vec3 vWorld;
    void main() {
      float d = distance(vWorld, cameraPosition), near = 1.0 - smoothstep(${(FAR.wear - 45).toFixed(1)}, ${FAR.wear.toFixed(1)}, d), kind = floor(vMark.z / 100.0 + 0.001), seed = floor(vMark.w / 100.0 + 0.001);
      if (near <= 0.0) discard;
      vec2 half_ = vec2(vMark.z - kind * 100.0, vMark.w - seed * 100.0), p = vMark.xy, at = vWorld.xz; vec3 c = vec3(1.0);
      vec2 in_ = half_ - abs(p), w = fwidth(p) + 0.002; float px = max(w.x, w.y);
      if (kind == 0.0) {
        // Dug up and filled in: a grey of its own, with a line of bitumen round it.
        float ragged = (noise2(at * 7.0 + seed) - 0.5) * 0.035, e = min(in_.x, in_.y) - 0.05 + ragged, on = smoothstep(-px, px, e), tone = hash21(vec2(seed, 2.0));
        c *= mix(1.0, tone > 0.55 ? 1.03 + 0.1 * tone : 0.84 + 0.12 * tone, on);
        c *= 1.0 - 0.4 * smoothstep(0.028 + px, 0.0, abs(e)) * min(1.0, 0.04 / px) * step(0.18, noise2(at * 2.3 + seed));
        c *= 1.0 - 0.10 * on * smoothstep(0.5, 0.7, noise2(at * 1.7 + 3.0));
      } else if (kind == 1.0) {
        // Cracks like the back of an alligator, thickest in the middle of where they are.
        vec2 q = at * 5.2 + seed * 5.0 + (vec2(noise2(at * 2.6), noise2(at * 2.6 + 50.0)) - 0.5) * 1.7, cell = floor(q), f = fract(q); float a = 9.0, b = 9.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = g + vec2(hash21(cell + g), hash21(cell + g + 7.0)) - f; float r = dot(o, o); if (r < a) { b = a; a = r; } else if (r < b) b = r; }
        float line = sqrt(b) - sqrt(a), lw = fwidth(line) + 0.02, much = smoothstep(0.0, 0.6, min(in_.x / half_.x, in_.y / half_.y) + (noise2(at * 1.9 + seed) - 0.5) * 0.7);
        c *= 1.0 - 0.34 * much * (1.0 - smoothstep(0.02, 0.05 + lw, line)) * min(1.0, 0.12 / lw) * step(0.3, noise2(at * 4.1 + seed));
      } else if (kind == 2.0) {
        // Where one width of tarmac was laid against another.
        float wander = (noise2(vec2(p.y * 0.8, seed)) - 0.5) * 0.1, e = abs(p.x - wander);
        c *= 1.0 - 0.36 * smoothstep(0.014 + px, 0.0, e) * min(1.0, 0.02 / px) * smoothstep(0.25, 0.45, noise2(vec2(p.y * 0.35, seed + 4.0)));
      } else {
        // Iron: a round lid, a square one, or the grate of a drain.
        bool lid = kind == 3.0, grate = kind == 5.0;
        float e = lid ? half_.x - length(p) : min(in_.x, in_.y), on = smoothstep(-px, px, e), fine = 1.0 - smoothstep(0.012, 0.05, px);
        float iron = lid ? 0.70 : 0.76;
        if (grate) { float bar = abs(fract(p.y / 0.055 + 0.25) - 0.5) * 2.0; iron = mix(0.44, mix(0.24, 0.86, smoothstep(0.35, 0.65, bar)), fine) * (e < 0.035 ? 1.35 : 1.0); }
        else { vec2 t = abs(fract(p * (lid ? 11.0 : 9.0)) - 0.5); iron *= 1.0 + 0.3 * fine * (step(0.28, max(t.x, t.y)) - 0.5); if (!lid && abs(p.y) < 0.012) iron *= 0.6; }
        float round_ = smoothstep(0.075 + px, 0.05, abs(e + 0.07));
        c *= mix(1.0 - (grate ? 0.1 : 0.24) * round_, iron, on);
      }
      // Under water or under snow there is less of it to be seen.
      near *= (1.0 - 0.8 * uGround.z) * (1.0 - 0.35 * uGround.y) * (1.0 - hazeSmooth(d)) * (1.0 - airTo(vWorld).a);
      gl_FragColor = vec4(mix(vec3(0.5), c * 0.5, near), 1.0);
    }`,
};

/** The footway where it comes down to a dropped kerb, for the ground's own shader. */
function rampsOf(world) {
  const { kerbs } = world, position = [], index = [];
  for (const { x, y, dx, dy, half } of kerbs.drops ?? []) {
    const wide = half + FLARE, across = Math.ceil((wide * 2) / 0.35), from = position.length / 3, DEEP = 5;
    for (let i = 0; i <= across; i++) { const a = -wide + (wide * 2 * i) / across, n = kerbs.near(x + dx * a, y + dy * a); if (!n) continue; const [px, py, u, v] = [n.x, n.y, n.dy, -n.dx]; for (let j = 0; j <= DEEP; j++) { const d = STONE - 0.03 + ((RAMP - STONE + 0.03) * j) / DEEP, qx = px + u * d, qy = py + v * d; position.push(qx, heightAt(world, qx, qy) + 0.004, -qy); } }
    const rows = (position.length / 3 - from) / (DEEP + 1);
    for (let i = 0; i + 1 < rows; i++) for (let j = 0; j < DEEP; j++) { const o = from + i * (DEEP + 1) + j; index.push(o, o + 1, o + DEEP + 2, o, o + DEEP + 2, o + DEEP + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}

/** `tarmac` and `paving` are materials that draw/ground.js has made. */
export function createKerbs(world, plate, tarmac, paving) {
  const group = new THREE.Group(), stone = solidMaterial(plate, { wall: true, sheen: 0.3, marks: STONES }), worn = new THREE.ShaderMaterial({ ...WEAR, uniforms: plate, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor });
  for (const m of [stone, tarmac, paving]) Object.assign(m, TAKEN);
  const bed = bedOf(world).meshes(tarmac, 4), stones = stonesOf(world).meshes(stone, 3), marks = wearOf(world).meshes(worn, 0.1), ramps = new THREE.Mesh(rampsOf(world), paving);
  ramps.renderOrder = 3; ramps.frustumCulled = false;
  group.add(ramps, ...bed, ...stones, ...marks);
  group.matrixWorldAutoUpdate = false; // none of it ever moves
  return {
    group,
    /** Leaves out what is too far from the eye to be made out. */
    from(x, y) { for (const [list, far] of [[stones, FAR.stones], [marks, FAR.wear]]) for (const m of list) { const { center, radius } = m.geometry.boundingSphere; m.visible = Math.hypot(center.x - x, center.z + y) - radius < far; } },
  };
}
