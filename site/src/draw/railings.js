import * as THREE from "three";
import { builder } from "./solids.js";
import { crowd } from "./cells.js";
import { solidMaterial, PLATE_GLSL } from "./plate.js";
import { END, railKind } from "./bars.js";
import { UNDERFOOT_GLSL } from "./underfoot.js";
import { heightAt } from "../sim/world.js";

const BLACK = new THREE.Color("#36434d"), STEEL = new THREE.Color("#8d9797");
const BAR = 0.11, SPAN = 2.4; // metres between bars, and between posts
const CLOSE = 6, ABOUT = 9, MOST = 8, BARS = 500, STRIDE = 0.25; // how far from whoever is there bars are solid and railings shade what is by them, how many, and how far they go before that is seen to again

/** What tops a bar or a post, by the sum in bars.js. */
const finial = (tall, r, sides) => new THREE.LatheGeometry([[0, 0.95], [0.1, 0.95], [0.11, 0.6], [0.18, 0.6], [0.24, 1], [0.76, 0.42], [0.8, 0.62], [0.87, 0.72], [0.94, 0.58], [1, 0.02]].map(([t, k]) => new THREE.Vector2(r * k, t * tall)), sides);

/** Railings and the ways through them. Bars are sheets from a distance and solid beside whoever is there; either way their shadows are worked out by `bars.js`. */
export function createRailings(world, plate, ground) {
  const group = new THREE.Group(), show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return mesh; };
  // The scan's ground is in steps of five centimetres, which a rail smooths out.
  const level = (x, y, dx, dy) => { let sum = 0; for (let k = -3; k <= 3; k++) sum += heightAt(world, x + dx * k * 0.7, y + dy * k * 0.7); return sum / 7; };
  const at = { panel: [], shadow: [] }, posts = [], edges = [], gates = world.gates ?? [], way = ([x, y]) => gates.some((g) => g.p.some(([u, v]) => Math.hypot(u - x, v - y) < 0.2));
  const post = (x, y, z, yaw, sort, guard) => { if (posts.some((q) => Math.hypot(q.x - x, q.y - y) < (sort === END.gate ? 0.3 : 0.9))) return END.none; posts.push({ x, y, z, yaw, sort, guard }); return sort; };

  function run([ax, ay], [bx, by], h, { guard = false, leaf = false, last = false, first = false }) {
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 0.05) return;
    const dx = (bx - ax) / l, dy = (by - ay) / l, yaw = Math.atan2(dx, dy), spans = leaf ? 1 : Math.max(1, Math.round(l / SPAN)), span = l / spans, pitch = span / Math.max(1, Math.round(span / BAR)), steps = Math.ceil(l);
    const base = leaf ? level(ax, ay, 0, 0) : 0, points = Array.from({ length: steps + 1 }, (_, n) => { const u = (n / steps) * l, x = ax + dx * u, y = ay + dy * u; return { u, x, y, z: leaf ? base + 0.04 : level(x, y, dx, dy) }; });
    const high = (u) => { const n = Math.min(steps - 1, Math.max(0, Math.floor((u / l) * steps))); return points[n].z + (points[n + 1].z - points[n].z) * ((u / l) * steps - n); };
    const ends = [first, last].map((gate, k) => (leaf ? END.stile : post(...(k ? [bx, by, points[steps].z] : [ax, ay, points[0].z]), yaw, gate ? END.gate : END.post, guard)));
    for (let n = 1; n < spans; n++) post(ax + dx * span * n, ay + dy * span * n, high(span * n), yaw, END.post, guard);
    const kind = railKind(guard, ...ends), top = Math.max(h + 0.12, ...ends.map((e) => (e === END.gate ? 1.13 : e === END.post ? 1.07 : 0)));
    edges.push({ ax, ay, dx, dy, yaw, l, h, pitch, span, guard, leaf, kind, high, points });
    const put = (list, q, up) => list.push(q.x, q.z, -q.y, dx, -dy, q.u, up, h, pitch, span, l, kind), strip = (list, a, b, lo, hi) => { put(list, a, lo); put(list, b, lo); put(list, b, hi); put(list, a, lo); put(list, b, hi); put(list, a, hi); };
    const past = (q, by) => ({ u: q.u + by, x: q.x + dx * by, y: q.y + dy * by, z: q.z }), shaded = [past(points[0], -0.2), ...points, past(points[steps], 0.2)];
    for (let n = 0; n < steps; n++) {
      const a = points[n], b = points[n + 1];
      strip(at.panel, a, b, 0, h);
      // The top rail lies flat, and is what a railing looks like from above. A height of -1 marks it as solid.
      const flat = (q, s) => at.panel.push(q.x - dy * s * 0.02, q.z + h + 1 - (guard ? 0.02 : 0.17), -(q.y + dx * s * 0.02), dx, -dy, q.u, -1, h, pitch, span, l, kind);
      flat(a, -1); flat(b, -1); flat(b, 1); flat(a, -1); flat(b, 1); flat(a, 1);
    }
    for (let n = 0; n + 1 < shaded.length; n++) for (let r = 0; r < 5; r++) strip(at.shadow, shaded[n], shaded[n + 1], (top * r) / 5, (top * (r + 1)) / 5);
  }
  for (const { k, h, p } of world.rails) for (let i = 0; i + 1 < p.length; i++) run(p[i], p[i + 1], h, { guard: k === "guard", first: i === 0 && way(p[i]), last: i + 2 === p.length && way(p[i + 1]) });
  for (const g of gates) for (const [a, b] of g.leaves ?? []) run(a, b, g.h, { leaf: true });

  const sheet = (list) => { const g = new THREE.BufferGeometry(), data = new THREE.InterleavedBuffer(new Float32Array(list), 12); [["position", 3, 0], ["along", 2, 3], ["at", 2, 5], ["make", 4, 7], ["kind", 1, 11]].forEach(([name, size, offset]) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(data, size, offset))); return g; };
  const pass = "vDir = along; vAt = at; vMake = make; vKind = kind;", carried = "varying vec3 vWorld; varying vec2 vDir, vAt; varying vec4 vMake; varying float vKind;", takes = `attribute vec2 along, at; attribute vec4 make; attribute float kind; ${carried}`;
  show(new THREE.Mesh(sheet(at.panel), new THREE.ShaderMaterial({
    uniforms: { ...plate, uBlack: { value: BLACK }, uSteel: { value: STEEL } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `${takes} void main() { ${pass} vWorld = position + vec3(0.0, at.y, 0.0); gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0)); }`,
    fragmentShader: /* glsl */ `${PLATE_GLSL} ${carried} uniform vec3 uBlack, uSteel;
      void main() {
        float d = distance(vWorld, cameraPosition), ground = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r;
        // Seen along its length a railing closes up, but never so far that it could be taken for a wall.
        vec2 v = normalize(vWorld.xz - cameraPosition.xz), wide = fwidth(vAt) * vec2(1.8, 1.0); // wider than a pixel, or bars a pixel apart would beat against it
        float s = max(abs(v.x * vDir.y - v.y * vDir.x), 0.02);
        float a = vAt.y < -0.5 ? 1.0 : railing(vAt, vMake, vKind, 1.0 / s, 0.0, 0.016, 0.72, mod(floor(vKind / 2.0), 4.0) > 2.5, wide);
        if (a < 0.01) discard;
        // The far side of a round bar is out of the sun, so a sheet of them is part one tone and part the other.
        float ink = max(shadeInk(vWorld, max(0.0, vWorld.y - ground)), vAt.y < -0.5 ? 0.0 : 0.5 + 0.5 * dot(normalize(uSunDir.xz), v));
        if (d < 60.0) ink = max(ink, midInk(vWorld));
        vec3 paper = weathered(mix(uBlack, uSteel, mod(vKind, 2.0)), vAt.y < -0.5 ? vec3(0.0, 1.0, 0.0) : vec3(-v.x, 0.0, -v.y), vWorld, 1.0);
        gl_FragColor = vec4(plate(paper, ink, hazeSmooth(d)), a);
      }`,
  })));
  // The shadow on the ground: the same railing sheared by the sun, and softer the further it falls.
  const shadow = show(new THREE.Mesh(sheet(at.shadow), new THREE.ShaderMaterial({
    uniforms: ground.uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: /* glsl */ `uniform vec3 uSunDir; uniform vec2 uWorld; uniform sampler2D uField; ${takes}
      void main() {
        ${pass}
        float cot = length(uSunDir.xz) / max(uSunDir.y, 0.02);
        vAt.y *= min(1.0, 16.0 / (make.x * cot));
        vWorld = position - vec3(uSunDir.x, 0.0, uSunDir.z) / max(uSunDir.y, 0.02) * vAt.y;
        vWorld.y = texture(uField, vec2(vWorld.x, -vWorld.z) / uWorld).r + 0.012;
        gl_Position = distance(position, cameraPosition) > 130.0 || uSunDir.y < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * (viewMatrix * vec4(vWorld, 1.0));
      }`,
    fragmentShader: /* glsl */ `${PLATE_GLSL} ${UNDERFOOT_GLSL} ${carried}
      void main() {
        float low = length(uSunDir.xz), s = max(abs(uSunDir.x * vDir.y - uSunDir.z * vDir.x) / low, 0.03), lean = abs(dot(uSunDir.xz, vDir)) / low, blur = 0.0093 * vAt.y / uSunDir.y;
        float a = railing(vAt, vMake, vKind, 1.0 / s, lean / s, 0.012 + 0.03 * uSunDir.y / low * s, 1.0, true, max(fwidth(vAt), vec2(blur / s, blur / low)));
        if (a < 0.004) discard;
        float d = distance(vWorld, cameraPosition);
        a *= (1.0 - max(shadeInk(vWorld, 0.0), max(midInk(vWorld), smallInk(vWorld)))) * (1.0 - hazeSmooth(d)) * (1.0 - airTo(vWorld).a) * mix(0.1, 1.0, sunned) * mix(0.55, 1.0, sunned);
        if (a < 0.004) discard;
        if (uGround.x > 0.0 && d < 160.0) {
          // Standing water and wet paving show the street and not what falls across them.
          vec2 at = vec2(vWorld.x, -vWorld.z);
          vec3 plan = planOf(at);
          float hard = 1.0 - smoothstep(0.45, 0.55, min(plan.r, plan.g)), graze = pow(1.0 + normalize(vWorld - cameraPosition).y, 3.0);
          float pool = poolOn(at, hard), wet = uGround.x * hard * (1.0 - uGround.z) * max(0.0, 0.72 * graze - 0.03);
          a *= 1.0 - max(pool * (0.62 + 0.35 * graze), wet) * (1.0 - smoothstep(60.0, 160.0, d));
        }
        gl_FragColor = vec4(mix(vec3(1.0), mix(uGreyInk, uInk, sunned) / mix(uGrey, uSunTint, sunned), a), 1.0);
      }`,
  })));
  shadow.renderOrder = -1;

  const paint = solidMaterial(plate), knob = (b, y, tall, r) => b.add(finial(tall, r, 10), BLACK, new THREE.Matrix4().makeTranslation(0, y, 0));
  const set = (list, make) => { if (!list.length) return; const b = builder(); make(b); group.add(crowd(b.geometry(), paint, list.map((q) => new THREE.Matrix4().makeRotationY(-q.yaw).setPosition(q.x, q.z, -q.y)))); };
  set(posts.filter((q) => q.sort === END.gate), (b) => { b.box(0, 0.41, 0, 0.055, 1.02, 0.055, BLACK); knob(b, 0.92, 0.2, 0.036); });
  set(posts.filter((q) => q.sort === END.post && !q.guard), (b) => { b.box(0, 0.39, 0, 0.036, 0.98, 0.036, BLACK); knob(b, 0.88, 0.17, 0.029); });
  set(posts.filter((q) => q.guard), (b) => b.box(0, 0.48, 0, 0.06, 1.16, 0.06, STEEL));

  // --- what is solid close to: a bar, what tops it, and a length of rail. The hardware of the gates always is.
  const near = solidMaterial(plate, { near: true, settles: true }), WHITE = new THREE.Color("#ffffff"), latches = builder();
  const some = (fill) => { const b = builder(); fill(b); const mesh = show(new THREE.InstancedMesh(b.geometry(), near, BARS)); mesh.setColorAt(0, WHITE); mesh.count = 0; return mesh; };
  const bars = some((b) => b.box(0, 0, 0, 0.021, 1, 0.021, WHITE)), heads = some((b) => b.add(finial(0.12, 0.021, 8), WHITE)), lengths = some((b) => b.box(0, 0, 0, 0.04, 0.014, 1, WHITE));
  for (const { ax, ay, dx, dy, yaw, l, h, leaf, high, points } of edges) if (leaf) {
    // The ring of the latch, and the ends of the gate.
    const u = l - 0.02, turn = Math.PI / 2 - yaw;
    for (const [g, by] of [[new THREE.TorusGeometry(0.062, 0.012, 6, 16), 0.085], [new THREE.BoxGeometry(0.15, 0.024, 0.02), 0.012], [new THREE.BoxGeometry(0.15, 0.024, 0.02), 0.158]]) latches.add(g, BLACK, new THREE.Matrix4().makeRotationY(turn).setPosition(ax + dx * (u - 0.07), high(u) + h - 0.17 - by, -(ay + dy * (u - 0.07))));
    for (const q of [points[0], points.at(-1)]) latches.add(new THREE.BoxGeometry(0.05, h - 0.02, 0.018), BLACK, new THREE.Matrix4().makeRotationY(turn).setPosition(q.x, q.z + h / 2, -q.y));
  }
  if (latches.corners) { const mesh = new THREE.Mesh(latches.geometry(), near); group.add(mesh); }

  const M = new THREE.Matrix4(), S = new THREE.Vector3(), last = { x: Infinity, y: Infinity };
  /** Makes solid what is within reach of a hand, or nearly, and says which railings shade things there. */
  function round(x, y) {
    const about = [], n = new Map([[bars, 0], [heads, 0], [lengths, 0]]), near1 = (u, v) => Math.hypot(u - x, v - y);
    const put = (mesh, colour) => { const i = n.get(mesh); if (i >= BARS) return; mesh.setMatrixAt(i, M); mesh.setColorAt(i, colour); n.set(mesh, i + 1); };
    for (const e of edges) {
      const { ax, ay, dx, dy, l, h, pitch, span, guard, high, points } = e, mid = (x - ax) * dx + (y - ay) * dy, at = Math.min(l, Math.max(0, mid)), off = near1(ax + dx * at, ay + dy * at);
      if (off > ABOUT) continue;
      const reach = Math.sqrt(ABOUT ** 2 - (mid < 0 || mid > l ? 0 : off) ** 2), u0 = Math.max(-0.2, mid - reach), u1 = Math.min(l + 0.2, mid + reach), z = (u) => high(Math.min(l, Math.max(0, u)));
      about.push({ off, m: new THREE.Matrix4().set(ax, u0, h, e.kind, -ay, u1, pitch, 0, dx, z(u0), span, 0, -dy, z(u1), l, 0) });
      if (off > CLOSE) continue;
      const rail = guard ? h - 0.02 : h - 0.17, colour = guard ? STEEL : BLACK, turn = Math.PI / 2 - e.yaw, tall = rail + (guard ? 0 : 0.06);
      for (let u = pitch * (0.5 + Math.max(0, Math.floor((mid - CLOSE) / pitch))); u < Math.min(l, mid + CLOSE); u += pitch) {
        // The last of them come out of the sheet, or go into it, by degrees.
        const px = ax + dx * u, py = ay + dy * u, thick = Math.min(1, CLOSE - near1(px, py));
        if (thick <= 0) continue;
        M.makeRotationY(turn).scale(S.set(thick, tall, thick)).setPosition(px, high(u) + tall / 2, -py); put(bars, colour);
        if (!guard) { M.makeRotationY(turn).scale(S.set(thick, 1, thick)).setPosition(px, high(u) + h - 0.12, -py); put(heads, colour); }
      }
      for (let k = Math.max(0, Math.floor(((mid - CLOSE) / l) * (points.length - 1))); k + 1 < points.length; k++) {
        const p = points[k], q = points[k + 1], thick = Math.min(1, CLOSE + 0.5 - near1((p.x + q.x) / 2, (p.y + q.y) / 2));
        if (p.u > mid + CLOSE + 1) break;
        if (thick <= 0) continue;
        for (const up of [rail, 0.13]) { M.set(-dy * thick, 0, q.x - p.x, (p.x + q.x) / 2, 0, thick, q.z - p.z, (p.z + q.z) / 2 + up, -dx * thick, 0, p.y - q.y, -(p.y + q.y) / 2, 0, 0, 0, 1); put(lengths, colour); }
      }
    }
    for (const [mesh, count] of n) { mesh.count = count; for (const a of [mesh.instanceMatrix, mesh.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; } }
    about.sort((p, q) => p.off - q.off).length = Math.min(about.length, MOST);
    about.forEach(({ m }, i) => plate.uRails.value[i].copy(m));
    plate.uRailCount.value = about.length;
    Object.assign(last, { x, y });
  }
  return {
    group, edges, shadow,
    settle({ x, y }) { round(x, y); },
    /** The same for somebody on foot. */
    follow(x, y) { if (Math.hypot(x - last.x, y - last.y) > STRIDE) round(x, y); },
  };
}
