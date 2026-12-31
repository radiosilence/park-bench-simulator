import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";
import { GROWN_GLSL, GROWN } from "./grown.js";
import { GROUND, SOLID, CROWN, UNDER } from "../sim/world.js";

const NEAR = GROWN.reach, TILE = 8; // metres of closely drawn leaves round whoever is there, and how they are grown

/** Four cut-paper sprays of leaves on one sheet, and four of bare twigs below them. */
function spraySheet() {
  const size = 1024, half = size / 2, canvas = Object.assign(document.createElement("canvas"), { width: size, height: size * 2 });
  const ctx = canvas.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let v = 0; v < 4; v++) {
    const ox = (v % 2) * half + half / 2, oy = (v >> 1) * half + half / 2, count = [150, 120, 170, 100][v];
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * half * 0.4, x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r * 0.86;
      const len = half * (0.062 + rnd() * 0.035), wide = len * (0.36 + rnd() * 0.16);
      ctx.fillStyle = ["#200", "#800", "#800", "#f00"][Math.floor(rnd() * 4)];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + (rnd() - 0.5) * 1.9);
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.bezierCurveTo(-len * 0.2, -wide, len * 0.35, -wide * 0.8, len * 0.62, 0);
      ctx.bezierCurveTo(len * 0.35, wide * 0.8, -len * 0.2, wide, -len * 0.5, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.lineCap = "round";
  ctx.strokeStyle = "#800";
  const twig = (x, y, a, len, wide) => {
    const bend = (rnd() - 0.5) * 0.36, x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + bend) * len * 0.5, y + Math.sin(a + bend) * len * 0.5, x2, y2);
    ctx.stroke();
    if (len > half * 0.05) for (const s of rnd() > 0.3 ? [-1, 1] : [rnd() > 0.5 ? 1 : -1]) twig(x2, y2, a + s * (0.14 + rnd() * 0.42), len * (0.7 + rnd() * 0.2), Math.max(1.8, wide * 0.66));
    // The one that a number in the last quarter picks has its seeds still hanging on it.
    else if (hung && rnd() > 0.45) { ctx.beginPath(); ctx.ellipse(x2, y2 + 9, 4.5, 11, (rnd() - 0.5) * 0.7, 0, 6.283); ctx.fillStyle = "#400"; ctx.fill(); }
  };
  // A bough comes in at the foot of the sheet and opens upwards.
  let hung = false;
  for (let v = 0; v < 4; v++) { hung = v === 1; for (let i = 0; i < 3; i++) twig((v % 2) * half + half * (0.5 + (i - 1) * 0.07), size + (v >> 1) * half + half * 0.93, -1.571 + (i - 1) * 0.5 + (rnd() - 0.5) * 0.2, half * (0.23 + 0.03 * rnd()), 6.5); }
  // None of it is cut off by the edge of its card.
  ctx.globalCompositeOperation = "destination-out";
  for (let v = 0; v < 4; v++) for (const [x, y] of [[0, -1], [-1, 0], [1, 0]]) {
    const mx = (v % 2) * half + half / 2, my = size + (v >> 1) * half + half / 2, rim = half / 2, fade = ctx.createLinearGradient(mx + x * rim, my + y * rim, mx + x * rim * 0.72, my + y * rim * 0.72);
    fade.addColorStop(0, "#000"); fade.addColorStop(1, "#0000");
    ctx.fillStyle = fade;
    ctx.fillRect(mx - rim, my - rim, half, half);
  }
  ctx.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}

const heapOf = (world, x, y) => (world.heaps ?? []).find(({ at }) => Math.hypot(at[0] - x - 0.5, at[1] - y - 0.5) < 1);

/** Which tree each patch of canopy belongs to, so that a crown keeps one colour. */
function treeFinder(world) {
  const cell = 12, wide = Math.ceil(world.w / cell) + 3, grid = [], at = (x, y) => (((y / cell) | 0) + 1) * wide + ((x / cell) | 0) + 1;
  world.trees.forEach(([x, y, , spread], i) => {
    if (heapOf(world, x, y)) return; // drawn by itself, and its neighbours keep the rest
    (grid[at(x, y)] ??= []).push({ x: x + 0.5, y: y + 0.5, s: Math.max(1, spread) ** 2, i });
  });
  return (x, y) => {
    let best = 0, near = Infinity;
    const k = at(x, y);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const tree of grid[k + a + b * wide] ?? []) {
      const d = ((tree.x - x) ** 2 + (tree.y - y) ** 2) / tree.s;
      if (d < near) { near = d; best = tree.i; }
    }
    return best;
  };
}

/**
 * The crowns are not modelled. Every spray of leaves sits on the scanned canopy itself, on its top, its underside and
 * its open sides, so what a sitter sees against the sky is what the shade is calculated from. `turn` is awaited between the parts.
 */
export async function createLeaves(world, plate, palette, { far = 2.6, leaf = 1, turn = () => {} } = {}) {
  const { field, w, h } = world, treeAt = treeFinder(world), sheet = spraySheet();
  await turn();
  const hash = (a, b, k = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const hued = [], hue = (tree) => (hued[tree] ??= hueOf(tree)), hueOf = (tree) => { const r = hash(tree, 3); return palette.leaves[r < 0.3 ? 0 : r < 0.52 ? 1 : r < 0.74 ? 2 : r < 0.83 ? 3 : r < 0.95 ? 4 : 5]; };
  // Hollies, ivies and pines keep theirs all year.
  const kind = (tree) => world.trees[tree]?.[5], kept = [], evergreen = (tree) => (kept[tree] ??= kind(tree) === undefined ? hash(tree, 8) < 0.13 : kind(tree) === 1 || kind(tree) === 9), green = new THREE.Color("#5b8050"), RUST = new THREE.Color("#5f4331"), DARK = new THREE.Color("#323d31"), DEEP = new THREE.Color("#1f2823"), LIGHT = new THREE.Color("#6a7d6e"), TWIG = palette.bark.clone().lerp(new THREE.Color("#3f362f"), 0.55);

  const material = (isNear) => new THREE.ShaderMaterial({
    uniforms: { ...plate, uSheet: { value: sheet }, uKeep: { value: 1 } }, alphaToCoverage: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${PLATE_GLSL.replaceAll("fwidth", "abs")}
      ${GROWN_GLSL}
      attribute vec4 spray; // position and size
      attribute vec4 paper; // colour and a random number
      uniform float uKeep;
      varying vec2 vCell, vUpward; varying vec3 vColour; varying float vTone, vCut, vSnow;${isNear ? " varying float vNigh; // how much of it there is by how near the eye it hangs" : ""}
      void main() {
        vCut = spray.w < 0.0 ? mix(0.42, 0.1, smoothstep(12.0, 70.0, distance(spray.xyz, cameraPosition))) : 0.42;
        vec3 at = spray.xyz;
        float d = distance(at, cameraPosition), size = abs(spray.w) * (spray.w < 0.0 ? 1.35 : 1.0), r = paper.a;
        float away = 1.0 - grown(at, fract(r * 53.7)), clear = aside(at);
        ${isNear ? "vNigh = smoothstep(1.2, 2.2, d); size *= (1.0 - away) * clear; bool drop = size < 0.01 || vNigh <= 0.0;" : `
        float keep = clamp(150.0 / d, 0.16, 1.0);
        bool drop = away <= 0.0 || fract(r * 91.7) > keep;
        size *= away * clear * mix(1.0, 1.0 / sqrt(keep), 0.85);`}
        // Most of them are behind the eye or beside the picture, and what follows is dear: two metres are allowed for the wind.
        vec4 middle = projectionMatrix * viewMatrix * vec4(at, 1.0);
        vec2 room = middle.w + (size + 2.0) * (vec2(projectionMatrix[0][0], projectionMatrix[1][1]) + 1.5);
        if (drop || any(greaterThan(abs(middle.xy), room))) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float angle = spray.w < 0.0 ? (fract(r * 7.3) - 0.5) * 2.3 : r * 6.283;
        vec2 corner = position.xy * size;
        corner = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * corner;
        float reach = at.y - texture2D(uField, vec2(at.x, -at.z) / uWorld).r;
        vec4 eye = viewMatrix * vec4(at + bent(at, reach, r), 1.0);
        eye.xy += corner;
        gl_Position = projectionMatrix * eye;
        float v = floor(fract(r * 17.3) * 4.0);
        // A negative size is a spray with no leaves on it.
        vCell = (position.xy + 0.5) * vec2(0.5, 0.25) + vec2(0.5 * mod(v, 2.0), 0.25 * floor(v / 2.0) + (spray.w < 0.0 ? 0.0 : 0.5));

        vec2 plan = vec2(at.x, -at.z);
        vec4 s = shadeHeights(plan);
        float lit = lightHere(at), crown = texture2D(uField, plan / uWorld).b;
        float deep = max(s.a, s.r) - reach;
        // One sheet of paper is all sun, half, or all shade.
        float ink = deep < 0.05 ? 0.0 : deep < 0.9 ? 0.55 : 1.0;
        ink = mix(ink, smoothstep(-0.3, 1.3, deep), 0.35);
        vec3 c = paper.rgb;
        float through = max(dot(normalize(at - cameraPosition), uSunDir), 0.0);
        c = mix(c, uGlow, (1.0 - ink) * (0.12 + 0.45 * through * through) * lit);
        // Towards the sun a leaf passes on what falls on the back of it, even with another over it.
        ink *= 1.0 - 0.45 * through * through * lit * (1.0 - smoothstep(0.6, 3.0, deep));
        // Under cloud the inside of a crown is still darker than its outside.
        ink = mix(ink * 0.45 + 0.3 * smoothstep(0.5, 5.0, crown - at.y), ink, lit);
        vSnow = uGround.z * (spray.w < 0.0 ? 1.0 : smoothstep(2.4, 0.2, crown - at.y) * 0.9 + 0.1);
        vUpward = vec2(sin(angle), cos(angle)) * vec2(0.5, 0.25);
        c = mix(c, c * 0.88, uGround.x);
        vec3 printed = plate(c, ink, hazeStep(d));
        vTone = 0.17 * (1.0 - hazeStep(d));
        // Deep inside, the ink has been over it twice.
        printed *= mix(vec3(1.0), uInk * 1.45, smoothstep(2.0, 5.0, deep) * 0.62 * lit * (1.0 - hazeStep(d)));
        vColour = printed;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSheet;
      uniform vec3 uGrey, uSunTint; uniform float uStrong;
      varying vec2 vCell, vUpward; varying vec3 vColour; varying float vTone, vCut, vSnow;${isNear ? " varying float vNigh; // how much of it there is by how near the eye it hangs" : ""}
      void main() {
        vec4 leaf = texture2D(uSheet, vCell);
        float a = leaf.a;
        a = clamp((a - vCut) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0);
        if (a < 0.08${isNear ? " || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vNigh" : ""}) discard;
        vec3 c = vColour * (1.0 + (leaf.r / max(leaf.a, 0.1) - 0.5) * vTone * 2.0);
        // Snow lies along the upper edge of whatever has nothing over it.
        if (vSnow > 0.02) c = mix(c, vec3(0.97, 0.98, 1.0) * mix(uGrey, uSunTint, uStrong), smoothstep(0.45, 0.2, texture2D(uSheet, vCell + vUpward * 0.022).a) * min(1.0, vSnow * 1.5) * min(1.0, 0.35 + vTone * 4.0));
        gl_FragColor = vec4(c, a);
      }`,
  });

  function mesh(isNear) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, material(isNear));
    m.frustumCulled = false;
    return m;
  }
  const colour = new THREE.Color(), shaded = new THREE.Color();
  // What is still thick in winter with no tree over it is a hedge or an evergreen bush, each of one colour, and a beech among them holds its brown leaves.
  const HEDGES = ["#44563b", "#3a4a36", "#525c3d", "#4a5f40", "#5e4a36"].map((c) => new THREE.Color(c)), hedge = (x, y) => HEDGES[Math.floor(hash(Math.round(x / 5), Math.round(y / 5), 12) ** 1.3 * HEDGES.length)];
  // The number of a spray picks its picture, so a bare one is given a number that picks the right sort.
  const plain = [], seeds = [];
  for (let k = 0; k < 256; k++) (Math.floor((((k / 255) * 17.3) % 1) * 4) === 3 ? seeds : plain).push(k);
  /** Sprays as the card has them. `key` is a number of a spray's own, which decides whether it is bare. */
  function pack(sprays, key) {
    // Twigs are finer than leaves, and there is sky between them.
    const place = new Float32Array(sprays.length * 4), paper = new Uint8Array(sprays.length * 4);
    let i = 0;
    sprays.forEach((spray, n) => {
      const [x, y, z, size, tree, r, tone] = spray, k = key(spray, n), held = kind(tree) === 12, own = tree >= 0 && (held || evergreen(tree)), bare = tree >= 0 && !own && hash(k, 5) > leaf;
      if (bare && hash(k, 9) <= 0.76) return;
      place.set([x, z, -y, bare ? -size : size], i * 4);
      const jitter = 0.86 + 0.24 * hash(k, r);
      colour.copy(tone !== undefined ? shaded.copy(DEEP).lerp(LIGHT, tone) : tree < 0 && leaf < 0.6 ? hedge(x, y) : bare ? TWIG : held ? (leaf < 0.6 ? RUST : hue(tree)) : own && kind(tree) ? DARK : own && leaf < 0.9 ? green : hue(tree)).multiplyScalar(jitter);
      paper.set([Math.min(255, colour.r * 255), Math.min(255, colour.g * 255), Math.min(255, colour.b * 255), bare ? (kind(tree) === 4 ? seeds : plain)[Math.floor(r * 0.999 * (kind(tree) === 4 ? seeds : plain).length)] : r * 255], i * 4);
      i++;
    });
    return { place: place.slice(0, i * 4), paper: paper.slice(0, i * 4), count: i };
  }
  function give({ geometry }, count) {
    // Frees what was there before, whose number would otherwise be the most that could ever be drawn.
    geometry.dispose();
    geometry.setAttribute("spray", new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
    geometry.setAttribute("paper", new THREE.InstancedBufferAttribute(new Uint8Array(count * 4), 4, true));
  }

  const at = (c, r, layer) => field[(Math.min(h - 1, Math.max(0, r)) * w + Math.min(w - 1, Math.max(0, c))) * 4 + layer];
  const thick = (c, r) => at(c, r, CROWN) - at(c, r, UNDER);

  // Whatever is solid but no building is a hedge, a bush or a bin, and casts a shade that needs something to cast it.
  const built = new Uint8Array(w * h), PLOT = 16, plots = new Map(); // 1 for a building and 2 for none, looked up when a cell is first asked for
  const walls = world.town ? 1.6 : 0; // in a town the footprints lie across the grid and stand close together
  const within = (x, y, p) => {
    let odd = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[i], [bx, by] = p[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    }
    for (let i = 0, j = p.length - 1; i < p.length && !odd; j = i++) {
      const [ax, ay] = p[i], [bx, by] = p[j], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), u = ax + dx * t - x, v = ay + dy * t - y;
      if (u * u + v * v < walls * walls) return true;
    }
    return odd;
  };
  for (const { p } of world.buildings) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), one = { p, x0: Math.floor(Math.min(...xs)) - 1, x1: Math.max(...xs) + 1, y0: Math.floor(Math.min(...ys)) - 1, y1: Math.max(...ys) + 1 };
    for (let b = Math.floor(one.y0 / PLOT); b * PLOT <= one.y1; b++) for (let a = Math.floor(one.x0 / PLOT); a * PLOT <= one.x1; a++) {
      const k = b * 4096 + a;
      if (!plots.has(k)) plots.set(k, []);
      plots.get(k).push(one);
    }
  }
  const isBuilt = (c, r) => (built[r * w + c] ||= (plots.get(Math.floor(r / PLOT) * 4096 + Math.floor(c / PLOT)) ?? []).some(({ p, x0, x1, y0, y1 }) => c >= x0 && c <= x1 && r >= y0 && r <= y1 && (!walls || within(c + 0.5, r + 0.5, p))) ? 1 : 2) === 1;
  const scrub = (c, r) => { const tall = at(c, r, SOLID) - at(c, r, GROUND); return tall > 0.3 && c >= 0 && r >= 0 && c < w && r < h && isBuilt(c, r) ? 0 : tall; };

  /** Heaps of leaves in rounded masses: light on their shoulders, dark underneath and in the clefts between them, and thin at the rim. */
  const heaps = (world.heaps ?? []).map(({ at: [tx, ty], masses }) => {
    const tree = world.trees.findIndex(([x, y]) => heapOf({ heaps: [{ at: [tx, ty] }] }, x, y)), out = [], high = at(tx | 0, ty | 0, GROUND);
    masses.forEach(([x, y, z, r], m) => {
      const n = Math.round(r * r * 24), own = hash(m, 5);
      for (let i = 0; i < n; i++) {
        const v = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + m, flat = Math.sqrt(1 - v * v), reach = r * (0.8 + 0.24 * hash(i, m, 1) + (hash(i, m, 2) > 0.93 ? 0.14 : 0));
        const p = [x + Math.cos(a) * flat * reach, y + Math.sin(a) * flat * reach, z + v * reach];
        // How far it is into the next mass, or from it.
        const cleft = Math.min(...masses.map(([u, w1, q, s], k) => (k === m ? 9 : Math.hypot(p[0] - u, p[1] - w1, p[2] - q) - s)));
        if (cleft < -0.5) continue;
        if (own > 0.3 && hash(Math.round(p[0] * 1.1), Math.round(p[1] * 1.1), Math.round(p[2] * 1.1)) < 0.13) continue;
        const lit = 0.36 + 0.3 * v + 0.3 * (own - 0.5) + 0.6 * (hash(i, m, 3) - 0.5) - 0.5 * Math.max(0, 0.6 - cleft);
        out.push([p[0], p[1], high + p[2], 0.95 + 0.5 * hash(i, m, 4), tree, hash(i, m, 6), Math.min(1, Math.max(0, lit))]);
      }
      // The dark inside, which stops short of the rim, where the sky comes through.
      if (r > 2.35) for (let i = 0; i < r * r * 3; i++) { const a = i * 2.39996, d = r * 0.55 * Math.sqrt(hash(i, m, 7)); out.push([x + Math.cos(a) * d, y + Math.sin(a) * d, high + z + (hash(i, m, 8) - 0.4) * r * 0.9, 1.7, tree, hash(i, m, 9), 0.04 * hash(i, m, 3)]); }
    });
    return { tree, masses, sprays: out };
  });
  const heaped = (x, y) => heaps.find(({ masses }) => masses.some(([u, v, , r]) => Math.hypot(u - x, v - y) < r));

  /** Sprays over the canopy of a square of ground, from every scanned cell. */
  function closeSprays(x0, y0) {
    const out = heaps.flatMap(({ sprays }) => sprays.filter((s) => s[0] >= x0 && s[1] >= y0 && s[0] < x0 + TILE && s[1] < y0 + TILE));
    for (let r = y0; r < y0 + TILE; r++) for (let c = x0; c < x0 + TILE; c++) {
      if (c < 0 || r < 0 || c >= w || r >= h) continue;
      const bush = scrub(c, r);
      if (bush > 1.7 && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => scrub(c + dc, r + dr) < bush * 0.5).length > 1) {
        // The scan has a sapling as a post a metre wide. It gets a thin foot, a middle that reaches out, and a loose tip.
        const lean = (hash(c, r, 70) - 0.5) * 0.5;
        for (let z = bush * 0.12, k = 0; z < bush * 1.08; z += 0.17, k++) {
          const up = z / bush, body = Math.sin(Math.PI * Math.min(1, up / 1.12) ** 0.75), a = k * 2.4 + hash(c, r, 71) * 6, reach = body * (0.25 + 0.95 * hash(c, r, k + 40)) * Math.min(1, bush / 3.2);
          if (hash(r, c, k + 60) < 0.18) continue;
          out.push([c + 0.5 + lean * up + Math.cos(a) * reach, r + 0.5 + lean * up + Math.sin(a) * reach, at(c, r, GROUND) + z + reach * 0.3, (0.42 + 0.62 * body) * (0.6 + 0.65 * hash(c, r, k + 90)), -1 - c * 7 - r, hash(c, k + r, k)]);
        }
      } else if (bush > 0.3) for (let z = Math.min(0.25, bush / 2), k = 0; z < bush; z += Math.max(0.4, bush / 9), k++) for (let j = 0; j < 3; j++)
        out.push([c + 0.5 + (1.1 - 0.7 * z / bush) * (hash(c, r, k * 9 + j) - 0.5), r + 0.5 + (1.1 - 0.7 * z / bush) * (hash(r, c, k * 9 + j) - 0.5), at(c, r, GROUND) + z, (0.95 - 0.35 * z / bush) * (0.8 + 0.4 * hash(c, r, j)), -1 - c * 7 - r, hash(c, k + r, j)]);
      if (thick(c, r) < 0.6 || heaped(c + 0.5, r + 0.5)) continue;
      const crown = at(c, r, CROWN), under = at(c, r, UNDER), tree = treeAt(c + 0.5, r + 0.5);
      if (kind(tree) === 9) {
        // A cedar's leaves lie along its boughs, with daylight between one tier and the next.
        const [tx, ty, , wide] = world.trees[tree], d = Math.hypot(tx - c, ty - r) / wide, high = at(c, r, GROUND), top = world.trees[tree][2];
        for (let k = 0; k < 8; k++) { const t = 0.16 + k * 0.115; if (d < 1.02 - 0.92 * t) for (let j = 0; j < 2; j++) out.push([c + hash(c, r, k + j) * 1.1, r + hash(r, c, k + j) * 1.1, high + top * t + 0.55 - d * 0.5 + 0.2 * hash(c, k, r), 1.25 + 0.4 * hash(c, r, k), tree, hash(c * 3 + j, r * 5, k)]); }
        continue;
      }
      let low = crown, rim = false;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (thick(c + dc, r + dr) < 0.6) { rim = true; low = under; } else low = Math.min(low, at(c + dc, r + dr, CROWN));
      }
      const put = (z, k, size) => out.push([c + hash(c, r, k) * 1.1, r + hash(r, c, k) * 1.1, z + (hash(c + r, c - r, k) - 0.5) * 0.7, size * (0.8 + 0.5 * hash(c, r, k + 9)), tree, hash(c * 3, r * 5, k)]);
      put(crown - 0.35, 1, 1.9);
      for (let z = crown - 1.4; z > low; z -= 1.25) put(z, z, 1.8);
      // The ceiling hangs lower between the limbs and lifts at its edge.
      const lift = rim ? 0.9 : 0;
      put(under + lift + 0.5 * hash(c, r, 21), 2, 1.7);
      put(under + lift + 1.1 + 0.8 * hash(c, r, 22), 3, 1.9);
    }
    return out;
  }

  /** How large each spray of a tile may be without hiding a sun the simulation says is out: a spray is wider than the cell it stands for. */
  function clearSun({ place, full, x: tx, y: ty }, lines) {
    // Only a line that passes over the square can meet anything on it.
    const beams = lines.filter(([ox, oy, , dx, dy]) => { const ax = tx - ox, ay = ty - oy, along = Math.max(0, (ax * dx + ay * dy) / (dx * dx + dy * dy)); return Math.hypot(ax - along * dx, ay - along * dy) < TILE * 0.71 + 3; });
    if (!beams.length) return full;
    return full.map((size, i) => {
      let near = Infinity;
      const x = place[i * 4], y = -place[i * 4 + 2], z = place[i * 4 + 1];
      for (const [ox, oy, oz, dx, dy, dz] of beams) {
        const ax = x - ox, ay = y - oy, az = z - oz, along = ax * dx + ay * dy + az * dz;
        if (along > 0) near = Math.min(near, ax * ax + ay * ay + az * az - along * along);
      }
      const room = Math.sqrt(Math.max(0, near)) / 0.4;
      return room < 0.45 ? 0 : Math.sign(size) * Math.min(Math.abs(size), room);
    });
  }

  const close = mesh(true), distant = mesh(false);
  const sprays = [];
  for (let y = far / 2; y < h; y += far) for (let x = far / 2; x < w; x += far) {
    const px = x + (hash(x, y, 1) - 0.5) * far, py = y + (hash(x, y, 2) - 0.5) * far, c = px | 0, r = py | 0;
    if (thick(c, r) < 0.8) continue;
    const crown = at(c, r, CROWN), under = at(c, r, UNDER), tree = heaped(px, py)?.tree ?? treeAt(px, py);
    sprays.push([px, py, crown - 0.9, far * 1.75, tree, hash(x, y, 3)]);
    let open = false;
    for (const [dc, dr] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) open ||= thick(c + dc, r + dr) < 0.6;
    if (open) sprays.push([px, py, (crown + under) / 2 + 0.4, far * 1.6, tree, hash(x, y, 4)]);
  }
  await turn();
  // Hedges and bushes, of which one square in six does for its neighbours.
  for (let r = 0; r < h; r++) for (let c = (2 * r) % 6; c < w; c += 6) {
    const bush = scrub(c, r);
    if (bush > 0.3) for (let z = bush * (bush > 2.4 ? 0.3 : 0.55); z < bush; z += 2.2) sprays.push([c + 0.2 + 0.6 * hash(c, r, 5), r + 0.2 + 0.6 * hash(r, c, 5), at(c, r, GROUND) + z, Math.min(3, 1.4 + bush * 0.8) * (0.8 + 0.4 * hash(c, r, 6)), -1 - c * 7 - r, hash(c, r, 7)]);
  }
  await turn();
  const all = pack(sprays, (_, i) => i);
  give(distant, all.count);
  distant.geometry.attributes.spray.array.set(all.place);
  distant.geometry.attributes.paper.array.set(all.paper);
  distant.geometry.instanceCount = all.count;

  // --- the close ones are grown a square at a time, and a square is always the same
  const tiles = new Map(), own = ([x, y, z]) => hash(x * 7.13, y * 5.71, z * 3.3) * 4096;
  const went = {}, looked = {}; // where somebody was last, and where the squares were last looked over
  let beams = [], shown = "", easing = null;
  function tile(c, r) {
    const key = `${c},${r}`;
    if (!tiles.has(key)) {
      const one = pack(closeSprays(c * TILE, r * TILE), own);
      Object.assign(one, { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
      one.full = Float32Array.from({ length: one.count }, (_, i) => one.place[i * 4 + 3]);
      clearSun(one, beams).forEach((size, i) => { one.place[i * 4 + 3] = size; });
      tiles.set(key, one);
    }
    return tiles.get(key);
  }
  /** Shows the squares near (x, y), and grows as many as `work` that are not there yet. */
  function spread(x, y, work = Infinity, shows = true) {
    // On the way it is enough to look every half metre, while there are none left to grow, and once more where somebody stops.
    const stops = x === went.x && y === went.y;
    Object.assign(went, { x, y });
    if (shown && shows && looked.whole && work === 1 && (stops ? x === looked.x && y === looked.y : Math.hypot(x - looked.x, y - looked.y) < 0.5)) return;
    const near = [];
    for (let r = Math.floor((y - NEAR - TILE) / TILE); r * TILE < y + NEAR + TILE; r++) for (let c = Math.floor((x - NEAR - TILE) / TILE); c * TILE < x + NEAR + TILE; c++) {
      const d = Math.hypot(Math.max(c * TILE - x, 0, x - (c + 1) * TILE), Math.max(r * TILE - y, 0, y - (r + 1) * TILE));
      if (d < NEAR + TILE) near.push([c, r, d]);
    }
    near.sort((a, b) => a[2] - b[2]);
    for (const [c, r] of near) if (!tiles.has(`${c},${r}`) && work-- > 0) tile(c, r);
    Object.assign(looked, { x, y, whole: work >= 0 });
    if (!shows) return;
    const set = near.filter(([c, r, d]) => d < NEAR + 1 && tiles.has(`${c},${r}`)), key = set.map(([c, r]) => c * 4096 + r).sort((a, b) => a - b).join();
    if (key === shown) return;
    shown = key;
    const list = set.map(([c, r]) => tile(c, r)), count = list.reduce((sum, t) => sum + t.count, 0);
    if (count > (close.geometry.attributes.spray?.count ?? 0)) give(close, Math.ceil(count * 1.25));
    const { spray, paper } = close.geometry.attributes;
    let n = 0;
    for (const t of tiles.values()) t.from = undefined;
    for (const t of list) { spray.array.set(t.place, n * 4); paper.array.set(t.paper, n * 4); t.from = n; n += t.count; }
    for (const a of [spray, paper]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    close.geometry.instanceCount = n;
    if (tiles.size > 700) for (const k of [...tiles.keys()]) { const [c, r] = k.split(","); if (Math.hypot((+c + 0.5) * TILE - x, (+r + 0.5) * TILE - y) > NEAR * 1.6) tiles.delete(k); }
  }

  const group = new THREE.Group();
  group.add(close, distant);
  return {
    group,
    /** Grows the leaves round a seat, out of the way of the `lines` to the sun. If somebody has come on foot they draw aside in their own time. */
    settle(x, y, lines = [], afoot = false) {
      beams = lines;
      easing = null;
      if (!afoot) {
        shown = "";
        for (const t of tiles.values()) clearSun(t, beams).forEach((size, i) => { t.place[i * 4 + 3] = size; });
      }
      else {
        const moves = [];
        for (const t of tiles.values()) clearSun(t, beams).forEach((to, i) => { const was = t.place[i * 4 + 3]; if (Math.abs(to - was) > 0.01) moves.push([t, i, was, to]); });
        if (moves.length) easing = { k: 0, moves };
      }
      spread(x, y);
    },
    /** Has the squares round another place grown one at a time, out of the way of the `lines` to the sun. */
    parts(x, y, lines = []) {
      const todo = [];
      return [
        () => { beams = lines; easing = null; todo.push(...tiles.values()); },
        () => { for (const t of todo.splice(0, 12)) clearSun(t, beams).forEach((size, i) => { t.place[i * 4 + 3] = size; }); return todo.length > 0; },
        () => { const had = tiles.size; spread(x, y, 1, false); return tiles.size > had; },
        () => { shown = ""; spread(x, y); },
      ];
    },
    /** Takes them along with somebody on foot, growing no more than one square at a time. */
    follow(x, y) { spread(x, y, 1); },
    /** Lets the leaves draw aside by `dt` seconds. */
    ease(dt) {
      if (!easing) return;
      easing.k = Math.min(1, easing.k + dt / 1.5);
      const { spray } = close.geometry.attributes, k = easing.k * easing.k * (3 - 2 * easing.k);
      for (const [t, i, was, to] of easing.moves) { const size = was + (to - was) * k; t.place[i * 4 + 3] = size; if (t.from !== undefined) spray.array[(t.from + i) * 4 + 3] = size; }
      spray.clearUpdateRanges();
      spray.needsUpdate = true;
      if (easing.k >= 1) easing = null;
    },
    counts: () => [close.geometry.instanceCount, distant.geometry.instanceCount],
  };
}
