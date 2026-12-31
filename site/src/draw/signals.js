// Traffic lights and the beacons of a crossing with stripes, as they stand in `signals` and `crossings` of a scene. sim/signals.js says who may go, and here
// the lamps say it: each has a number of its own in place of the ground's height, by which the shader finds whether it is lit.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { BLACK, c, DIM, kit, STEEL, WHITE } from "./kit.js";
import { ONLY_BELOW } from "./underfoot.js";
import { LAMPS } from "./vehicles.js";

const RED = c("#ff3f2c"), AMBER = c("#ffb12e"), GREEN = c("#3fe0a0"), YELLOW = c("#ecbb2c"), BLUE = c("#2c5aa0"), HOUSING = c("#22282d"), GLOBE = c("#f2a03a");
const CODE = -100, PARTS = 6, ROOM = 192; // what the numbers count down from, how many there are for each stage of a site, and in all
const [HALT, STAND, GO, STAY, CROSS, WAIT] = [0, 1, 2, 3, 4, 5];
const FLASH = 0.6; // seconds that a beacon is lit, and then not
const SEGMENTS = [[0, 1, 0.5, 0.12], [0.5, 0.75, 0.12, 0.42], [0.5, 0.25, 0.12, 0.42], [0, 0, 0.5, 0.12], [-0.5, 0.25, 0.12, 0.42], [-0.5, 0.75, 0.12, 0.42], [0, 0.5, 0.5, 0.12]]; // the strokes of a figure on a clock, by their middles
const FIGURES = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];

const disc = (k, h, d, r, colour, code) => { for (let i = 0; i < 12; i++) { const [a, e] = [i, i + 1].map((n) => (n / 12) * Math.PI * 2); k.quad([0, h, d], [Math.cos(a) * r, h + Math.sin(a) * r, d], [Math.cos((a + e) / 2) * r, h + Math.sin((a + e) / 2) * r, d], [Math.cos(e) * r, h + Math.sin(e) * r, d], colour, code); } };
/** Three lamps in a box on a board, each under a hood. */
function head(k, h, code) {
  k.box(0, h, -0.07, 0.56, 1.14, 0.024, HOUSING); k.box(0, h, -0.18, 0.28, 0.96, 0.2, HOUSING);
  [[0.31, RED, HALT], [0, AMBER, STAND], [-0.31, GREEN, GO]].forEach(([up, colour, part]) => {
    disc(k, h + up, -0.286, 0.1, colour, code + part);
    for (let i = 0; i < 9; i++) { const [a, e] = [i, i + 1].map((n) => ((n / 9) * 1.36 - 0.18) * Math.PI), at = (t, r, d) => [Math.cos(t) * r, h + up + Math.sin(t) * r, d], deep = (t) => -0.36 - 0.13 * Math.max(0, Math.sin(t)); k.quad(at(a, 0.122, -0.28), at(e, 0.122, -0.28), at(e, 0.128, deep(e)), at(a, 0.128, deep(a)), HOUSING); }
  });
}
/** The two figures for whoever crosses, one over the other. */
function man(k, h, code) {
  k.box(0, h, -0.16, 0.3, 0.6, 0.18, HOUSING); k.box(0, h + 0.31, -0.2, 0.32, 0.02, 0.3, HOUSING);
  const D = -0.262, quad = (part, colour, h0, ...p) => k.quad(...p.map(([u, v]) => [u, h0 + v, D]), colour, code + part), box = (part, colour, h0, u, v, w, t) => quad(part, colour, h0, [u - w, v - t], [u + w, v - t], [u + w, v + t], [u - w, v + t]);
  for (const [part, colour, h0] of [[STAY, RED, h + 0.14], [CROSS, GREEN, h - 0.15]]) { box(part, colour, h0, 0, 0.088, 0.02, 0.02); box(part, colour, h0, 0, 0.018, 0.03, 0.045); }
  for (const s of [-1, 1]) { box(STAY, RED, h + 0.14, s * 0.018, -0.075, 0.012, 0.046); box(STAY, RED, h + 0.14, s * 0.046, 0.015, 0.009, 0.042); quad(CROSS, GREEN, h - 0.15, [s * 0.004, -0.02], [s * 0.026, -0.02], [s * 0.075, -0.115], [s * 0.05, -0.115]); quad(CROSS, GREEN, h - 0.15, [s * 0.022, 0.055], [s * 0.03, 0.035], [s * 0.076, -0.005], [s * 0.07, 0.02]); }
}
/** A yellow box at the height of a hand: a notice, a word that lights up and a button. */
function box(k, code) {
  k.box(0, 1.08, -0.12, 0.2, 0.4, 0.13, YELLOW); k.box(0, 1.2, -0.188, 0.16, 0.12, 0.008, BLUE); k.box(-0.03, 1.21, -0.194, 0.03, 0.07, 0.004, WHITE); k.box(0.035, 1.21, -0.194, 0.045, 0.045, 0.004, WHITE);
  k.box(0, 1.085, -0.188, 0.16, 0.06, 0.008, HOUSING); k.box(0, 1.085, -0.194, 0.12, 0.03, 0.004, AMBER, code + WAIT);
  k.box(0, 0.97, -0.188, 0.085, 0.085, 0.01, STEEL); disc(k, 0.97, -0.2, 0.03, DIM);
}

/** `traffic` has the signals that say what is lit, and `calm` keeps the beacons from flashing. */
export function createLights(world, plate, casts, ground, { traffic, calm }) {
  const { signals } = traffic, b = builder(), lit = new Float32Array(ROOM), first = [], posts = [], strokes = [], beacons = (world.crossings ?? []).flatMap((x) => x.beacons);
  let used = 0;
  const take = (n) => { const from = used; used += n; if (used > ROOM) throw new Error("No room for so many lamps"); return from; };
  for (const site of signals.sites) first.push(take(site.many * PARTS));
  const flash = take(1), clocks = new Map(signals.sites.filter((s) => s.count).map((s) => [s, take(14)]));
  // The shader has -100 for the first lamp and one less for each after it.
  const code = (n) => CODE - n;
  for (const site of signals.sites) for (const { x, y, cars, men, asks } of site.posts) {
    const z = ground(x, y), high = cars.length ? 3.62 : 2.6, k = kit(b, x, y, z, 0), of = (stage) => first[site.id] + stage * PARTS;
    k.rod([0, -0.2, 0], [0, high, 0], 0.057, BLACK, 9); k.rod([0, -0.1, 0], [0, 0.34, 0], 0.075, BLACK, 9); k.box(0, high, 0, 0.13, 0.03, 0.13, BLACK);
    for (const [f, stage] of cars) { head(numbered(kit(b, x, y, z, f), code), 3.02, of(stage)); [[0.31, RED, HALT], [0, AMBER, STAND], [-0.31, GREEN, GO]].forEach(([up, colour, part]) => strokes.push({ x, y, h: z + 3.02 + up, f, colour, part: of(stage) + part, wide: 0.17, tall: 0.42 })); }
    // The first post on the way to a crossing has an eye on top for what comes.
    if (site.asks && cars.length) { const e = kit(b, x, y, z, cars[0][0]); e.box(0, high + 0.1, -0.05, 0.13, 0.13, 0.24, STEEL); }
    for (const [f, stage] of men) {
      const m = numbered(kit(b, x, y, z, f), code);
      man(m, 2.06, of(stage));
      for (const [up, colour, part] of [[0.14, RED, STAY], [-0.15, GREEN, CROSS]]) strokes.push({ x, y, h: z + 2.06 + up, f, colour, part: of(stage) + part, wide: 0.11, tall: 0.3 });
      const clock = clocks.get(site);
      if (clock !== undefined) { m.box(0, 1.6, -0.14, 0.3, 0.24, 0.14, HOUSING); for (const n of [0, 1]) SEGMENTS.forEach(([u, v, w, t], i) => m.box((n ? -0.062 : 0.062) - u * 0.09, 1.53 + v * 0.14, -0.213, w * 0.1, t * 0.15, 0.004, AMBER, clock + n * 7 + i)); }
    }
    for (const f of asks) box(numbered(kit(b, x, y, z, f), code), of(men[0]?.[1] ?? 0));
    posts.push({ site, x, y, cars });
  }
  for (const [x, y] of beacons) {
    const z = ground(x, y), k = numbered(kit(b, x, y, z, 0), code);
    for (let i = 0; i < 9; i++) k.rod([0, i ? i * 0.3 : -0.2, 0], [0, (i + 1) * 0.3, 0], 0.05, i % 2 ? WHITE : BLACK, 10);
    k.rod([0, 2.7, 0], [0, 2.76, 0], 0.075, BLACK, 10);
    b.add(new THREE.SphereGeometry(0.16, 14, 10), GLOBE, new THREE.Matrix4().makeTranslation(x, z + 2.9, -y), code(flash));
    strokes.push({ x, y, h: z + 2.9, f: null, colour: GLOBE, part: flash, wide: 0.2, tall: 0.4 });
  }
  // Amber lamps on the barriers or the skip of any works, two sides each.
  for (const { x, y, f, up = 1.05 } of world.today?.lamps ?? []) {
    const z = ground(x, y) + up, k = numbered(kit(b, x, y, z, f), code);
    k.box(0, -0.05, 0, 0.1, 0.05, 0.08, BLACK); for (const s of [0, 180]) { const side = numbered(kit(b, x, y, z, f + s), code); disc(side, 0.05, -0.036, 0.075, GLOBE, flash); } k.box(0, 0.05, 0, 0.16, 0.16, 0.06, AMBER);
    strokes.push({ x, y, h: z + 0.05, f: null, colour: GLOBE, part: flash, wide: 0.1, tall: 0.26 });
  }
  const material = solidMaterial({ ...plate, uLit: { value: lit } }, { marks: `${LAMPS} if (vBase < ${CODE + 0.5}) { paper *= 0.34; lamp = vec4(vTint, vLit); }` });
  material.vertexShader = material.vertexShader.replace("void main() {", `uniform vec4 uLit[${ROOM / 4}]; varying float vLit; void main() { int which = int(${CODE + 0.5} - base); vLit = base < ${CODE + 0.5} ? uLit[which / 4][which % 4] : 0.0;`);
  material.fragmentShader = material.fragmentShader.replace("void main() {", "varying float vLit; void main() {");
  const mesh = casts.add(new THREE.Mesh(b.geometry(), material));
  mesh.frustumCulled = false;
  // A lamp is too small for the wet road to find, which draws each light out into a stroke, so that it is shown one as long already.
  const flat = new THREE.BufferGeometry(), put = (name, size, of) => flat.setAttribute(name, new THREE.Float32BufferAttribute(strokes.flatMap((s) => [-1, 1, 1, -1].flatMap((u, i) => of(s, u, i < 2 ? -1 : 1))), size));
  put("position", 3, ({ x, y, h }) => [x, h, -y]); put("hue", 3, ({ colour }) => colour.toArray()); put("size", 2, ({ wide, tall }, u, v) => [u * wide, v * tall]); put("rim", 2, (_, u, v) => [u, v]); put("way", 2, ({ f }) => (f === null ? [0, 0] : [Math.sin((f * Math.PI) / 180), -Math.cos((f * Math.PI) / 180)])); put("part", 1, ({ part }) => [part]);
  flat.setIndex(strokes.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((n) => i * 4 + n)));
  const below = new THREE.Mesh(flat, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uLit: material.uniforms.uLit },
    vertexShader: `attribute vec3 hue; attribute vec2 size, way, rim; attribute float part; uniform vec4 uLit[${ROOM / 4}]; varying vec3 vHue; varying vec2 vRim;
      void main() {
        int which = int(part + 0.5);
        vec2 to = normalize(cameraPosition.xz - position.xz);
        bool seen = uLit[which / 4][which % 4] > 0.5 && (way == vec2(0.0) || dot(to, way) > 0.15);
        vec3 at = position + vec3(way.x, 0.0, way.y) * 0.45 + vec3(to.y * size.x, size.y, -to.x * size.x);
        vHue = hue; vRim = rim;
        gl_Position = seen ? projectionMatrix * (viewMatrix * vec4(at, 1.0)) : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: "varying vec3 vHue; varying vec2 vRim; void main() { if (dot(vRim, vRim) > 1.0) discard; gl_FragColor = vec4(vHue, 1.0); }",
  }));
  below.layers.set(ONLY_BELOW); below.frustumCulled = false; mesh.add(below);
  let time = 0;
  return {
    mesh,
    /** Lights what is lit now. */
    show(dt) {
      time = (time + dt) % (FLASH * 2);
      lit[flash] = calm ? 0.8 : time < FLASH ? 1 : 0.12;
      for (const site of signals.sites) for (let stage = 0; stage < site.many; stage++) {
        const from = first[site.id] + stage * PARTS, light = signals.light(site, stage), way = site.walks.find((w) => w.stage === stage), { man: figure, left } = way ? signals.walk(site, way) : { man: "red", left: 0 };
        lit[from + HALT] = light === "red" || light === "ready" ? 1 : 0; lit[from + STAND] = light === "amber" || light === "ready" ? 1 : 0; lit[from + GO] = light === "green" ? 1 : 0;
        lit[from + STAY] = figure === "red" ? 1 : 0; lit[from + CROSS] = figure === "green" ? 1 : 0; lit[from + WAIT] = site.asked && figure !== "green" ? 1 : 0;
        const clock = clocks.get(site);
        // The clock counts the time that is left once the green figure has gone.
        if (clock !== undefined && stage === 1) [Math.floor(left / 10), Math.floor(left) % 10].forEach((n, k) => { for (let i = 0; i < 7; i++) lit[clock + k * 7 + i] = figure === "dark" && (k || n) && FIGURES[n][i] === "1" ? 1 : 0; });
      }
    },
    /** What the lamps throw on the road within `far` metres of a place, for draw/night.js. */
    glows(x, y, far) {
      const out = [];
      for (const one of posts) if (Math.hypot(one.x - x, one.y - y) < far) for (const [f, stage] of one.cars) { const light = signals.light(one.site, stage), t = (f * Math.PI) / 180, e = Math.sin(t), n = Math.cos(t); out.push({ x: one.x + e * 3.4, y: one.y + n * 3.4, out: [e, n], half: 1.7, deep: 2.7, hue: light === "green" ? "#1f7a58" : light === "amber" ? "#8a5a14" : "#8a2418", round: 0.9 }); }
      if (lit[flash] > 0.5) for (const [u, v] of beacons) if (Math.hypot(u - x, v - y) < far) out.push({ x: u, y: v, out: [0, 1], half: 2.6, deep: 2.6, hue: "#8f5c1c", round: 0.9 });
      if (lit[flash] > 0.5) for (const { x: u, y: v } of (world.today?.lamps ?? []).slice(0, 2)) if (Math.hypot(u - x, v - y) < far) out.push({ x: u, y: v, out: [0, 1], half: 1.7, deep: 1.7, hue: "#6f4716", round: 0.9 });
      return out;
    },
  };
}
/** The tools of draw/kit.js, with the numbers of lamps turned into what the shader looks for. */
const numbered = (k, code) => ({ ...k, box: (a, h, d, w, t, l, colour, n) => k.box(a, h, d, w, t, l, colour, n === undefined ? 0 : code(n)), quad: (p, q, r, s, colour, n) => k.quad(p, q, r, s, colour, n === undefined ? 0 : code(n)) });
