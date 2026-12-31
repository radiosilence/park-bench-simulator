import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";
import { PLAN_SPAN, UNDERFOOT_GLSL } from "./underfoot.js";
import { createKerbs } from "./kerbs.js";
import { heightAt, isLeafy } from "../sim/world.js";

/** Draws the plan of `span` metres from a corner across a canvas, which may be taller than it is wide. Paths in red, water in green, tarmac in blue; the shader cuts each at half strength, so edges stay sharp up close. */
function drawPlan(world, canvas, x0, y0, span) {
  if (world.town) return drawTown(world, canvas, x0, y0, span);
  const ctx = canvas.getContext("2d"), k = canvas.width / span;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const trace = (pts, close) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"]((x - x0) * k, canvas.height - (y - y0) * k));
    if (close) ctx.closePath();
  };
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "lighten";
  const widths = { road: ["#00f", 7], service: ["#00f", 4], rail: ["#00f", 5], path: ["#f00", 2.4] };
  for (const line of world.lines) {
    const [colour, width] = widths[line.k];
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1.2, width * k);
    trace(line.p);
    ctx.stroke();
  }
  for (const area of world.areas) if (area.k === "parking" || area.k === "sand") { trace(area.p, true); ctx.fillStyle = area.k === "sand" ? "#f00" : "#00f"; ctx.fill(); }
  ctx.fillStyle = "#0f0";
  for (const pond of world.water) { trace(pond, true); ctx.fill(); }
}

/** The land inside a ring, less than nothing if it goes round by the clock. */
const areaOf = (ring) => ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + (x * v - u * y) / 2; }, 0);

/**
 * A town needs two more papers, so its plan is mixed differently: nothing is paving, red and green together are grass,
 * red alone is a path, blue climbs from kerb to carriageway, and red with a little of a kerb's blue is brick
 * in a herringbone, or with more of it small bricks of three colours in rows.
 */
function drawTown(world, canvas, x0, y0, span) {
  const ctx = canvas.getContext("2d"), k = canvas.width / span;
  ctx.globalCompositeOperation = "source-over";
  const near = (p, rim) => span > 500 || p.some(([x, y]) => x > x0 - rim && x < x0 + span + rim && y > y0 - rim && y < y0 + canvas.height / k + rim);
  const trace = (pts, close) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"]((x - x0) * k, canvas.height - (y - y0) * k));
    if (close) ctx.closePath();
  };
  const stroke = (line, colour, width) => { trace(line.p); ctx.strokeStyle = colour; ctx.lineWidth = Math.max(1, width * k); ctx.stroke(); };
  const lines = world.lines.filter((l) => near(l.p, 200)), areas = world.areas.filter((a) => near(a.p, 300)), of = (...kinds) => lines.filter((l) => kinds.includes(l.k));
  const GRASS = "#ff0", PAVING = "#000", BRICK = "#f00040", SETTS = "#f00078", KERB = "#00005c", ROAD = "#0000b8";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const l of of("path")) stroke(l, "#f00", l.w);
  for (const l of of("road")) stroke(l, PAVING, l.main ? Math.max(24.5, l.w + 9) : l.w + 6.5);
  for (const l of of("service")) stroke(l, PAVING, l.w + 2);
  ctx.fillStyle = PAVING;
  for (const b of world.buildings) if (b.t !== "house" && b.t !== "shed" && near(b.p, 60)) { trace(b.p, true); ctx.strokeStyle = PAVING; ctx.lineWidth = (b.t === "shop" ? 20 : 11) * k; ctx.stroke(); ctx.fill(); }
  for (const l of of("plaza")) { stroke(l, PAVING, l.w + 6); if (l.area) { trace(l.p, true); ctx.fill(); } }
  // Rows of small bricks run along the outside of the railings and across the pavement.
  for (const p of world.drifts ?? []) if (near(p, 10)) { trace(p, true); ctx.strokeStyle = SETTS; ctx.lineWidth = 0.62 * k; ctx.stroke(); }
  for (const [ax, ay, bx, by] of world.bands ?? []) if (near([[ax, ay]], 20)) { trace([[ax, ay], [bx, by]]); ctx.lineCap = "butt"; ctx.strokeStyle = SETTS; ctx.lineWidth = 0.44 * k; ctx.stroke(); ctx.lineCap = "round"; }
  for (const a of areas) if (["grass", "garden", "pitch", "meadow", "scrub"].includes(a.k)) { trace(a.p, true); ctx.fillStyle = GRASS; ctx.fill(); }
  for (const { p } of world.courses ?? []) if (near(p, 10)) { trace(p, true); ctx.strokeStyle = SETTS; ctx.lineWidth = 0.66 * k; ctx.stroke(); }
  for (const p of world.pads) if (near(p, 10)) { trace(p, true); ctx.fillStyle = PAVING; ctx.fill(); }
  for (const { p, w } of world.bricks ?? []) if (near(p, 10)) { trace(p, !w); if (w) { ctx.strokeStyle = BRICK; ctx.lineWidth = w * k; ctx.stroke(); } else { ctx.fillStyle = BRICK; ctx.fill(); } }
  for (const a of areas) if (a.k === "parking") { trace(a.p, true); ctx.fillStyle = ROAD; ctx.fill(); }
  for (const l of of("rail")) stroke(l, ROAD, l.w);
  // A road with kerbs is laid by draw/kerbs.js, and here it is only for whoever asks what is underfoot. Its islands are paved, and so is the footway where something drives over it.
  for (const l of of("service")) if (!(l.w >= 5 || l.kerbed)) stroke(l, KERB, l.w + 0.3);
  for (const l of of("road", "service")) stroke(l, ROAD, l.w >= 5 || l.kerbed || l.k === "road" ? l.w - 0.3 : l.w);
  const { rings = [], drops = [] } = world.kerbs ?? {};
  ctx.fillStyle = PAVING;
  for (const ring of rings) if (ring.length < 200 && near(ring, 5) && areaOf(ring) < 0 && areaOf(ring) > -160) { trace(ring, true); ctx.fill(); }
  ctx.lineCap = "butt";
  for (const { x, y, half, over } of drops) if (over?.length > 1 && near([[x, y]], 12)) stroke({ p: over }, PAVING, half * 2 + 1);
}

const planTexture = (canvas) => {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
const canvasOf = (width, height = width) => Object.assign(document.createElement("canvas"), { width, height });
const PLAN = 2048, TEXEL = PLAN_SPAN / PLAN, STRIP = 128, BLOCK = 512; // the fine plan is moved along by strips, painted in blocks
const RED = 1, GREEN = 2, BLUE = 4, LAWN = 8;
// Tufts are thickest underfoot. Each square of ground has its own, in an order that never changes, and shows as many of them as it is near.
const TUFTS = 15000, PATCH = 3, THICK = 118, FIELD = 21.5;
const dense = (r) => (r > FIELD ? 0 : Math.min(1, (2 / Math.max(r, 0.1)) ** 0.75));

export function createGround(renderer, world, plate, palette, { cells = 200, fallen = 1, upside = false } = {}) {
  const farPlan = canvasOf(2048), farTexture = planTexture(farPlan), scratch = canvasOf(1), nearPlan = Object.assign(new THREE.DataTexture(null, PLAN, PLAN), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  scratch.getContext("2d", { willReadFrequently: true }); // it is read back, which is slow from the graphics card
  nearPlan.needsUpdate = true;
  drawPlan(world, farPlan, 0, 0, Math.max(world.w, world.h));
  farTexture.onUpdate = () => { farPlan.width = farPlan.height = 0; farTexture.onUpdate = null; };
  const uniforms = {
    ...plate,
    uFarPlan: { value: farTexture }, uNearPlan: { value: nearPlan }, uPlanSpot: { value: new THREE.Vector3() }, uTufts: { value: new THREE.Vector3(0, 0, 1) },
    uCentre: { value: new THREE.Vector2() }, uReach: { value: 1500 },
    uLawn: { value: palette.lawn }, uLawnDark: { value: palette.lawnDark }, uRough: { value: palette.rough }, uFloor: { value: palette.floor },
    uPath: { value: palette.path }, uRoad: { value: world.town ? new THREE.Color("#706f70") : palette.road }, uWater: { value: palette.water },
    uLeafA: { value: palette.leaves[3] }, uLeafB: { value: palette.leaves[5] },
    uPuddle: { value: null }, uPuddleMatrix: { value: new THREE.Matrix4() }, uPuddleAt: { value: new THREE.Vector2() }, uRain: { value: 0 }, uDip: { value: new THREE.Vector3() },
    uPaving: { value: palette.paving }, uKerb: { value: world.town ? new THREE.Color("#b9b8b2") : palette.kerb }, uSlabs: { value: new THREE.Vector2(1, 0) }, uFallen: { value: fallen },
  };

  // One square sheet whose cells grow with distance from the viewer, lifted to the scan on the graphics card.
  const sheet = new THREE.PlaneGeometry(2, 2, cells, cells);
  // UPSIDE: draw/weather.js draws what the wet shows. BED: this is the tarmac between the kerbs, which knows what it is and how far from them.
  const paper = (defines, own = {}) => new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uSunk: { value: 0 }, uSet: { value: 0 }, ...own }, defines: { ...(world.town && { TOWN: 1 }), ...(upside && { UPSIDE: 1 }), ...defines },
    vertexShader: /* glsl */ `
      #ifdef BED
      attribute vec3 road; varying vec3 vWorld, vRoad;
      void main() { vWorld = position; vRoad = road; gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0)); }
      #else
      uniform sampler2D uField; uniform vec2 uCentre, uWorld; uniform float uReach;
      uniform float uSunk, uSet; // how much lower than it is it is drawn, and whether its corners are where they are said to be
      varying vec3 vWorld;
      void main() {
        if (uSet > 0.5) { vWorld = position; gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0)); return; }
        vec2 s = position.xy;
        vec2 at = uCentre + sign(s) * (abs(s) * 26.0 + pow(abs(s), vec2(4.0)) * (uReach - 26.0));
        float y = texture2D(uField, clamp(at, vec2(0.5), uWorld - 0.5) / uWorld).r;
        vWorld = vec3(at.x, y, -at.y);
        vWorld.y -= uSunk * (0.3 + 0.008 * distance(vWorld, cameraPosition));
        gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0));
      }
      #endif`,
    fragmentShader: /* glsl */ `
      ${PLATE_GLSL}
      uniform vec3 uLawn, uLawnDark, uRough, uFloor, uPath, uRoad, uWater, uLeafA, uLeafB, uPaving, uKerb;
      uniform vec2 uSlabs;
      uniform float uFallen; // how many of the leaves are down
      varying vec3 vWorld;
      #ifdef BED
        varying vec3 vRoad; // metres from the kerb, metres from the middle of the road, and half how wide it is
      #endif
      ${UNDERFOOT_GLSL}
      float cut(float v) { float w = max(fwidth(v), 0.004) * 0.8; return smoothstep(0.5 - w, 0.5 + w, v); }

      #ifndef UPSIDE
      vec3 mirror(vec3 from, vec3 dir) {
        float t = 2.0;
        for (int i = 0; i < 30; i++) {
          vec3 p = from + dir * t;
          if (p.y > ${world.top.toFixed(1)}) break;
          vec4 f = texture(uField, vec2(p.x, -p.z) / uWorld);
          // A crown is ragged at its rim, and there is sky under it. Only a look that meets one has to work out how.
          if (f.b - f.a > 0.1 && p.y < f.b) f = texture(uField, (vec2(p.x, -p.z) + (vec2(noise2(p.xz * 1.9 + p.y), noise2(p.zx * 1.9 + 17.0 - p.y)) - 0.5) * 2.4) / uWorld);
          if (f.b - f.a > 0.5 && p.y < f.b && p.y > f.a) {
            float lit = step(p.y - f.r, shadeHeights(vec2(p.x, -p.z)).a);
            return plate(mix(mix(uLawnDark, uLeafA, 0.25 * hash21(floor(p.xz * 0.2))), SNOW, uGround.z * 0.6), 0.55 + 0.4 * lit, hazeStep(t) * 0.8);
          }
          if (p.y < max(f.g, f.r)) return plate(mix(uLawn, SNOW, uGround.z * 0.85), 0.35, hazeStep(t));
          t *= 1.17;
        }
        return skyColour(dir);
      }
      #endif

      void main() {
        vec2 at = vec2(vWorld.x, -vWorld.z);
        float d = distance(vWorld, cameraPosition);
        #ifdef BED
        #elif defined(TOWN)
          vec3 plan = planOf(at); // paving is laid to a line
        #else
          // A cutter's hand wanders a few centimetres.
          vec2 wander = (vec2(noise2(at * 1.7), noise2(at * 1.7 + 40.0)) - 0.5) * 0.35;
          if (d < 60.0) wander += (vec2(noise2(at * 7.0), noise2(at * 7.0 + 9.0)) - 0.5) * 0.08;
          vec3 plan = planOf(at + wander);
        #endif
        vec4 f = texture(uField, at / uWorld);
        #ifdef BED
          float grass = 0.0, path = 0.0, road = 1.0, water = 0.0;
        #elif defined(TOWN)
          float grass = cut(min(plan.r, plan.g)), path = cut(plan.r) * (1.0 - grass), brick = path * cut(plan.b + 0.42), setts = brick * cut(plan.b + 0.14), kerb = cut(plan.b + 0.32) * (1.0 - path) * (1.0 - smoothstep(0.02, 0.12, plan.r)), road = cut(plan.b - 0.04), water = 0.0;
        #else
          float path = cut(plan.r), water = cut(plan.g), road = cut(plan.b);
        #endif
        float wood = f.b - f.a;
        #ifdef TOWN
          // Only the papers that show are worked out. A neighbour that shows one measures its lines against this one's.
          float over = max(grass, max(path, road));
          bool turf = grass > 0.0 || fwidth(grass) > 0.0, slabs = over < 1.0 || fwidth(over) > 0.0;
        #else
          bool turf = true;
        #endif
        float fine = 1.0 - smoothstep(18.0, 45.0, d);

        #ifdef BED
        // Tarmac: grit close to, wide faint stains, a paler polish where the wheels go, and dirt along the foot of the kerb.
        vec3 paper = uRoad;
        float hard = 1.0, aside = max(0.0, vRoad.x), polish = 0.0;
        if (d < 90.0) {
          float stain = noise2(at * 0.31 + 11.0) * 0.5 + noise2(at * 1.3) * 0.3 + noise2(at * 4.7) * 0.2, near = 1.0 - smoothstep(30.0, 90.0, d);
          polish = smoothstep(0.55, 0.1, abs(abs(vRoad.y - vRoad.z * 0.5) - 0.78));
          paper *= 1.0 + near * (0.075 * polish * smoothstep(0.3, 0.6, stain) - 0.10 * smoothstep(0.44, 0.7, stain) + 0.04);
          paper *= 1.0 - near * 0.20 * smoothstep(0.55, 0.08, aside + (stain - 0.5) * 0.5);
          if (d < 9.0) { float grit = hash21(floor(at * 85.0)); paper *= 1.0 + (1.0 - smoothstep(3.0, 9.0, d)) * (0.16 * step(0.86, grit) - 0.14 * step(grit, 0.2)); }
        }
        #else
        vec3 paper = uLawn;
        if (turf) {
          paper = mix(uLawn, uLawnDark, smoothstep(0.49, 0.51, noise2(at * 0.21) * 0.65 + noise2(at * 0.9) * 0.35));
          float litter = noise2(at * 0.23 + 5.0) * 0.6 + noise2(at * 1.3) * 0.25 + noise2(at * 6.0) * 0.06 + min(wood, 8.0) * 0.034 - 0.05, lw = max(fwidth(litter), 0.004);
        #ifdef TOWN
          // Little greens wear down to earth, in patches, wherever the crowns keep the light off.
          litter += (noise2(at * 11.0) - 0.5) * 0.12 + (noise2(at * 27.0) - 0.5) * 0.08 - 0.03; lw = max(fwidth(litter), 0.01);
          litter = smoothstep(0.7 - lw, 0.7 + lw, litter) * mix(0.7, 1.0, fine);
          // In the dead of the year the grass is thin as well, and moss and mud show through.
          float thin = noise2(at * 0.62 + 13.0) * 0.5 + noise2(at * 2.7 + 4.0) * 0.3 + noise2(at * 9.0) * 0.2;
          paper = mix(paper, uRough, min(1.0, uFallen) * (0.4 * smoothstep(0.56, 0.62, thin) + 0.35 * smoothstep(0.66, 0.69, thin)));
          paper = mix(paper, mix(uFloor, vec3(0.47, 0.41, 0.33), 0.62), litter);
        #else
            litter = smoothstep(0.62 - lw, 0.62 + lw, litter);
            paper = mix(paper, uFloor, litter);
        #endif
          // Short strokes for grass, gone before they could shimmer.
          vec2 g = at * vec2(9.0, 5.0); vec2 cell = floor(g); vec2 in1 = fract(g) - 0.5;
          float stroke = step(abs(in1.x + (hash21(cell) - 0.5) * 0.6), 0.07) * step(abs(in1.y), 0.36) * step(0.45, hash21(cell + 3.0));
          paper = mix(paper, paper * 0.86, stroke * fine * smoothstep(3.0, 7.0, d) * (1.0 - litter));
        }
        #ifdef TOWN
          float nigh = 1.0 - smoothstep(10.0, 26.0, d);
          if (slabs) {
            // Slabs, laid square to the seat and none of them quite the same.
            vec2 slab = vec2(dot(at, uSlabs), dot(at, vec2(-uSlabs.y, uSlabs.x))) / vec2(0.9, 0.6);
            slab.x += 0.5 * mod(floor(slab.y), 2.0);
            vec2 joint = abs(fract(slab) - 0.5), jw = fwidth(slab) + 0.012;
            float line = max(smoothstep(0.5 - jw.x, 0.5, joint.x), smoothstep(0.5 - jw.y, 0.5, joint.y));
            // A cool grey, some a little lighter than others, all of them trodden, and moss keeps to the joints.
            float whose = hash21(floor(slab)), other = hash21(floor(slab) + 31.0);
            vec3 paving = uPaving * mix(vec3(0.765, 0.81, 0.885), mix(vec3(0.74, 0.788, 0.866), vec3(0.79, 0.832, 0.90), smoothstep(0.2, 0.8, whose)), 0.2 + 0.8 * fine) * (1.0 + (other - 0.5) * 0.05 * fine);
            // Wear crosses the joints in wide, faint stains, and only the odd slab has a mark of its own.
            if (nigh > 0.0) {
              float worn = noise2(at * 0.37 + 3.0) * 0.5 + noise2(at * 1.1) * 0.3 + noise2(at * 5.3) * 0.2;
              paving *= 1.0 - (0.10 * smoothstep(0.38, 0.74, worn) + 0.06 * step(0.86, other) * smoothstep(0.5, 0.58, noise2(at * 3.1 + whose * 40.0))) * nigh;
              paving *= 1.0 + 0.10 * (step(0.82, hash21(floor(at * 70.0))) - step(hash21(floor(at * 70.0) + 5.0), 0.16)) * (1.0 - smoothstep(2.0, 6.0, d));
              paving = mix(paving, mix(paving * 0.66, vec3(0.42, 0.47, 0.30), 0.5 * step(0.62, noise2(at * 2.3 + 9.0))), line * nigh * 0.8);
            }
            paper = mix(paving, paper, grass);
          }
        #endif
        paper = mix(paper, uPath, path);
        #ifdef TOWN
          if (brick > 0.0) {
            // Bricks in a herringbone, a dull pink that far off is all one.
            vec2 b = vec2(at.x + at.y, at.y - at.x) * 0.7071 / 0.105, c = floor(b);
            float turn = mod(c.x - c.y, 4.0), up = step(1.5, turn);
            vec2 one = up > 0.5 ? vec2(c.x, c.y - (turn - 2.0)) : vec2(c.x - turn, c.y), in2 = b - one, size = up > 0.5 ? vec2(1.0, 2.0) : vec2(2.0, 1.0);
            vec2 rim = min(in2, size - in2), bw = fwidth(b) + 0.05;
            float gap = 1.0 - min(smoothstep(0.0, bw.x, rim.x), smoothstep(0.0, bw.y, rim.y));
            vec3 red = mix(vec3(0.70, 0.59, 0.525), vec3(0.62, 0.51, 0.455), hash21(one) * fine) * (1.0 - 0.2 * gap * (1.0 - smoothstep(6.0, 16.0, d)));
            paper = mix(paper, red, brick * (1.0 - setts));
            if (setts > 0.0) {
              vec2 q = vec2(dot(at, uSlabs), dot(at, vec2(-uSlabs.y, uSlabs.x))) / vec2(0.2, 0.145);
              q.x += 0.5 * mod(floor(q.y), 2.0);
              vec2 e = abs(fract(q) - 0.5), ew = fwidth(q) + 0.05;
              float pick = hash21(floor(q) + 3.0), seam = max(smoothstep(0.5 - ew.x, 0.5, e.x), smoothstep(0.5 - ew.y, 0.5, e.y));
              vec3 row = vec3(0.755, 0.62, 0.55) * (1.0 + (pick - 0.5) * 0.09 * fine);
              paper = mix(paper, row * (1.0 - 0.2 * seam * nigh), setts);
            }
          }
          paper = mix(paper, uKerb, kerb);
        #endif
        paper = mix(paper, uRoad, road);
        #ifdef TOWN
          float hard = 1.0 - grass;
        #else
          float hard = max(path, road);
        #endif
        #endif
        // Grit on the path, and fallen leaves over everything.
        #ifdef BED
          float bare = smoothstep(0.35, 0.75, aside), lies = 0.05 + 0.3 * smoothstep(0.35, 0.6, noise2(at * 0.4 + 3.0)); // what blows about ends up in the gutter
        #else
          float bare = road, lies = 0.0;
        #endif
        if (d < 45.0 && bare < 1.0) {
          vec2 grit = floor(at * 26.0), gf = fract(at * 26.0) - 0.5;
          paper = mix(paper, paper * 0.86, path * fine * step(0.955, hash21(grit)) * step(length(gf), 0.14 + 0.3 * hash21(grit + 4.0)));
          vec2 lc = floor(at * 3.2); vec2 lf = fract(at * 3.2) - 0.5; float lr = hash21(lc + 17.0);
        #ifdef TOWN
            // Plane leaves, with five points to them. They lie from October until the wind or the council has them. Most squares have none.
            float much = uFallen * (0.012 + 0.10 * smoothstep(0.0, 3.0, wood) + lies * (1.0 - bare)), leaf = 0.0;
            if (grass > 0.0) much += uFallen * grass * (0.16 + 0.3 * smoothstep(0.42, 0.7, noise2(at * 0.45 + 21.0) * 0.7 + noise2(at * 1.7) * 0.3));
            if (hash21(lc + 5.0) >= 1.0 - 0.004 - much) {
              float turn = lr * 6.283;
              vec2 lp = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (lf - vec2(hash21(lc + 1.0), hash21(lc + 2.0)) * 0.6 + 0.3);
              leaf = step(length(lp), 0.15 * (0.5 + 0.5 * abs(cos(atan(lp.y, lp.x) * 2.5))));
            }
            // Smaller ones between them, thick where they have drifted.
            vec2 mc = floor(at * 6.1 + 0.37);
            if (hash21(mc + 13.0) >= 1.0 - much * 0.9) {
              vec2 mf = fract(at * 6.1 + 0.37) - 0.5; float mr = hash21(mc + 41.0), spin = mr * 6.283;
              vec2 mp = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * (mf - vec2(hash21(mc + 7.0), hash21(mc + 9.0)) * 0.5 + 0.25);
              float less = step(length(mp), 0.27 * (0.5 + 0.5 * abs(cos(atan(mp.y, mp.x) * 2.5))));
              if (less > leaf) { lr = mr; leaf = less; }
            }
            leaf *= (1.0 - smoothstep(18.0, 40.0, d)) * step(bare, 0.5);
        #else
          vec2 off = vec2(hash21(lc + 1.0), hash21(lc + 2.0)) * 0.6 - 0.3; float turn = lr * 6.283;
          vec2 lp = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (lf - off);
            float leaf = step(length(lp * vec2(1.0, 2.1)), 0.17) * step(1.0 - (0.12 + 0.35 * smoothstep(0.0, 3.0, wood)), hash21(lc + 5.0)) * (1.0 - smoothstep(14.0, 30.0, d));
        #endif
          paper = mix(paper, (lr > 0.5 ? uLeafA : uLeafB) * (fract(lr * 7.0) > 0.6 ? 0.78 : 1.0), leaf);
        }

        // A gust goes over the grass as a paler wave, combed the way it blows.
        if (uBlow.w > 0.12 && d < 120.0 && hard < 1.0) {
          float comb = noise2(vec2(dot(at, vec2(uBlow.x, -uBlow.y)) * 0.55 - uTime * 2.2, dot(at, vec2(uBlow.y, uBlow.x)) * 1.7)), g = gustAt(vWorld.xz) * min(1.0, uBlow.w * 1.6);
          paper = mix(paper, uLawn * 1.12, (1.0 - hard) * 0.42 * smoothstep(0.62, 0.66, comb * 0.55 + g * 0.45) * (1.0 - smoothstep(60.0, 120.0, d)));
        }
        // Wet, it is darker, and it dries in patches.
        float damp = 0.0, pool = 0.0, white = 0.0;
        if (uGround.x > 0.0) {
          damp = 1.0;
          if (uGround.x < 0.88) { float n = noise2(at * 0.7) * 0.6 + noise2(at * 2.9) * 0.4, dw = max(fwidth(n), 0.01); damp = 1.0 - smoothstep(uGround.x * 1.3 - 0.15 - dw, uGround.x * 1.3 - 0.15 + dw, n); }
          paper *= mix(vec3(1.0), mix(vec3(0.86, 0.88, 0.84), vec3(0.66, 0.68, 0.72), hard), damp);
        }
        #ifdef BED
        pool = d < 160.0 ? poolOn(at, hard, mix(-0.17, 0.13, smoothstep(1.3, 0.2, aside))) : 0.0; // a road sheds water from its crown and holds it along the kerb
        #else
        pool = d < 160.0 ? poolOn(at, hard) : 0.0;
        #endif
        if (uGround.z > 0.0) white = snowOn(at, hard, wood) * (1.0 - 0.72 * road * step(0.4, noise2(at * 0.8) * 0.5 + noise2(at * vec2(3.0, 5.0)) * 0.5));
        pool *= 1.0 - white;
        if (white > 0.0) {
          float fall = noise2(at * 0.55 + 7.0) * 0.65 + noise2(at * 2.4) * 0.35;
          paper = mix(paper, SNOW * (1.0 - 0.045 * smoothstep(0.52, 0.54, fall)), white);
        }

        float ink = shadeInk(vWorld, 0.0);
        if (ink < 1.0 && d < 60.0) ink = max(ink, smallInk(vWorld) * smoothstep(60.0, 35.0, d));
        if (ink < 1.0 && d < uMidFar) ink = max(ink, midInk(vWorld));
        vec3 c = plate(paper, ink, hazeSmooth(d)), printed = c;

        if (d < 160.0 && (pool > 0.0 || damp * hard > 0.0) && water < 1.0) {
          vec3 v = normalize(vWorld - cameraPosition);
          float px = max(length(fwidth(at)) * 0.6, 1e-4), graze = pow(1.0 + v.y, 3.0), far = 1.0 - smoothstep(60.0, 160.0, d);
          vec3 drops = uRain > 0.0 && hard > 0.0 && d < 20.0 ? rings(at, uRain, px) * smoothstep(20.0, 10.0, d) : vec3(0.0);
          #ifdef UPSIDE
            float high = smoothstep(26.0, 40.0, uEyeUp); // the mirror goes as the view goes up, and what stands for it comes above that
          #else
            float high = 1.0;
          #endif
          float shows = uPuddleAt.y > 0.0 ? uPuddleAt.y * damp * hard * (1.0 - pool) * (1.0 - white) * max(0.0, 0.72 * graze - 0.03) * far : 0.0;
          float away = smoothstep(4.0, 20.0, d); // far off, the grain of what is wet runs together all that lies in it
          float shake = pool > 0.0 ? (noise2(at * 2.2 + uClock * 0.6 * uBlow.xy) - 0.5) * (0.010 + 0.012 * uBlow.z) : 0.0;
          if (pool > 0.0) {
            #ifdef UPSIDE
              vec3 seen = uPuddleAt.y > 0.0 ? mix(uLawnDark * 0.6, upsideDown(vWorld, drops.xy * 0.03 + vec2(shake * 0.4, shake), 0.0, 3.5 * away), uPuddleAt.y) : uLawnDark * 0.6;
            #else
              vec3 seen = mirror(vWorld + vec3(0.0, 0.05, 0.0), normalize(reflect(v, vec3(0.0, 1.0, 0.0)) + vec3(drops.x * 0.22 + shake, abs(shake), drops.y * 0.22)));
            #endif
            // Without the street to show, the sky comes through the leaves overhead in pieces.
            if (uPuddleAt.y <= 0.0) { float gap = noise2(at * vec2(1.7, 2.6) + drops.xy + shake * 14.0) * 0.7 + noise2(at * 6.1) * 0.3; seen = mix(seen * mix(1.0, 0.8, high), mix(uHorizon, uCloud, 0.5) * mix(0.86, 1.0, sunned), (0.25 + 0.6 * smoothstep(0.45, 0.48, gap)) * high); }
            seen = mix(seen * 0.94, vec3(1.0), 0.45 * drops.z);
            // Deeper and cooler than what it shows, with a bright line where the water ends.
            seen *= mix(vec3(0.80, 0.86, 0.94), vec3(1.0), graze);
            c = mix(c, mix(seen, aired.rgb, aired.a), pool * (0.62 + 0.35 * graze) * far);
            c = mix(c, mix(uHorizon, vec3(1.0), 0.2) * mix(0.72, 1.0, sunned), smoothstep(0.0, 0.5, pool) * smoothstep(1.0, 0.5, pool) * 0.75 * far);
          }
          vec3 shine = vec3(0.0);
          if (uPuddleAt.y > 0.0) {
            // Wet tarmac shows the street too, drawn out into strokes.
            if (shows > 0.0) {
              // Seen along, tarmac draws a light out towards whoever looks, and its grain breaks that up from top to bottom.
              // The strokes keep to the way the eye looks, or they would lie across the road like waves.
              vec2 r = vec2(atan(v.x, -v.z) * 46.0, -v.y * 9.0);
              float strand = (hash21(vec2(floor(r.x * 4.0), 3.0)) - 0.5) * (1.0 - away), gaps = mix(smoothstep(0.3, 0.5, noise2(vec2(r.x * 2.3, r.y * 2.0) + 7.0)), 0.6, away), reach = (0.035 + 0.05 * graze) * (1.0 + uLamps);
              vec3 smear = vec3(0.0), best = vec3(0.0);
              for (int i = 0; i < 4; i++) { vec3 s = upsideDown(vWorld, vec2(strand * 0.004, 0.0), (float(i) - 0.5 + strand) * reach, 1.0 + 4.0 * away); smear += s / 4.0; best = max(best, s); }
              c = mix(c, mix(smear, best, 0.5 * (1.0 - away)) * mix(0.86, 1.0, gaps), shows * mix(1.0, mix(0.6, 0.82, gaps), max(road, away)) * (1.0 - 0.36 * away));
              // After dark whatever is lit lies in the wet as a stroke of its own light.
              shine = mix(best, smear, away) * smoothstep(mix(0.12, 0.05, away), mix(0.45, 0.26, away), mix(max(best.r, best.g), max(smear.r, smear.g), away)) * uLamps * shows * mix(0.35, 0.9, gaps);
            }
          } else c = mix(c, uHorizon * 0.9, damp * hard * (1.0 - pool) * (1.0 - white) * graze * 0.34 * step(0.5, noise2(at * vec2(0.8, 2.6)) + 0.12) * far * high);
          if (drops.z > 0.0) c = mix(c, mix(uHorizon, vec3(1.0), 0.3), drops.z * damp * hard * (1.0 - pool) * 0.4);
          c = mix(c, max(c, printed * 0.9), uLamps); // after dark, what the wet shows is laid over the lamplight and does not hide it
          c += shine * (1.0 - c);
        }

        #ifndef TOWN
        if (water > 0.0) {
          vec3 v = normalize(vWorld - cameraPosition);
          // Ripples are flat cuts, level with the horizon wherever you look from.
          vec2 r = vec2(atan(v.x, -v.z) * 14.0, length(vWorld.xz - cameraPosition.xz));
          float ripple = noise2(vec2(r.x * 0.55 + uClock * 0.05, r.y * 1.5 - uClock * 0.13)) - 0.5;
          float chop = noise2(vec2(r.x * 1.9 - uClock * 0.08, r.y * 4.2)) - 0.5;
          float calm = 1.0 - smoothstep(0.0, 0.7, fwidth(r.y) * 2.0);
          vec3 m = reflect(v, vec3(0.0, 1.0, 0.0));
          float rough = 0.8 + 0.7 * uBlow.z;
          vec3 drops = uRain > 0.0 && d < 60.0 ? rings(at * 0.62, uRain, max(length(fwidth(at)) * 0.4, 1e-4)) * smoothstep(60.0, 25.0, d) : vec3(0.0);
          m.x += ripple * 0.10 * rough + drops.x * 0.3; m.y = abs(m.y + (ripple * 0.10 + chop * 0.09 * calm) * rough + drops.y * 0.3) + 0.012;
          m = normalize(m);
          vec3 w = mix(mirror(vWorld + vec3(0.0, 0.05, 0.0), m), uWater * uSunTint, 0.2);
          // Looked down on, water is a flat colour with the shade lying across it like anywhere else.
          w = mix(w, plate(uWater, ink * 0.8, hazeSmooth(d)), smoothstep(0.25, 0.6, -v.y) * smoothstep(40.0, 80.0, d));
          float s = dot(normalize(vec3(m.x, 0.0, m.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z)));
          float dash = noise2(vec2(r.x * 2.6 + uClock * 0.1, r.y * 3.6 - uClock * 0.35)) * 0.7 + noise2(vec2(r.x * 7.0, r.y * 6.0 + uClock * 0.2)) * 0.3;
          float line = mix(0.74, 0.42, smoothstep(0.9, 0.998, s)), sw = max(fwidth(dash), 0.02);
          float sparkle = smoothstep(line - sw, line + sw, dash) * smoothstep(0.82, 0.96, s + (noise2(r * vec2(0.4, 2.0)) - 0.5) * 0.12);
          sparkle *= sunned;
          w = mix(w, mix(uGlow, vec3(1.0), 0.6), sparkle * (1.0 - ink) * 0.95);
          // Rain takes the shine off it, in flat pale strokes further out.
          w = mix(w, mix(uHorizon, vec3(1.0), 0.25), max(drops.z * 0.75, uRain * 0.3 * step(0.62, noise2(vec2(r.x * 3.0, r.y * 2.0 - uClock * 1.7))) * smoothstep(8.0, 40.0, d)));
          c = mix(c, mix(w, aired.rgb, aired.a), water);
        }
        #endif

        // Look back: the present edge stays behind in chalk.
        if (uChalk > 0.0) {
          vec2 n = (at - uNearBox.xy) / uNearBox.zw, rim = min(n, 1.0 - n);
          vec4 e = min(rim.x, rim.y) > 0.01 ? texture(uNearB, n) : texture(uFarB, at / uWorld);
          float a = max(e.r, e.g), w = fwidth(a);
          float line = 1.0 - smoothstep(1.2, 2.2, abs(a) / max(w, 1e-4));
          c = mix(c, vec3(1.0, 0.98, 0.92), line * uChalk * step(w, uChalkFar > 0.5 ? 4.0 : 0.6) * step(0.25, noise2(at * (uChalkFar > 0.5 ? 1.5 : 9.0))) * max(uChalkFar, 1.0 - smoothstep(20.0, 45.0, d)));
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const material = paper({}), mesh = new THREE.Mesh(sheet, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5; // it costs the most of anything to print, so whatever stands in front of it goes first
  // The sheet is too coarse to keep to the kerbs, so it keeps off all that is laid between them. A hill may still stand in front of a road, and for that it is drawn there again, a little lower.
  const laid = world.kerbs ? createKerbs(world, plate, paper({ BED: 1 }), paper({}, { uSet: { value: 1 } })) : null, sunk = laid && new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 72, 72), paper({}, { uSunk: { value: 1 } }));
  if (laid) {
    Object.assign(material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
    Object.assign(sunk.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
    sunk.frustumCulled = false; sunk.renderOrder = 6;
  }

  // Tufts near the seat, each one wholly in sun or in shade, so the edge of the shade is made of grass.
  const blade = [];
  for (let b = 0; b < 4; b++) {
    const a = b * 1.7, lean = 0.05 + 0.03 * b, hgt = 0.1 + 0.035 * ((b * 7) % 4), bx = Math.cos(a) * 0.03, bz = Math.sin(a) * 0.03;
    blade.push(bx - 0.008, 0, bz, bx + 0.008, 0, bz, bx + Math.cos(a) * lean, hgt, bz + Math.sin(a) * lean);
  }
  const tuftGeometry = new THREE.InstancedBufferGeometry();
  tuftGeometry.setAttribute("position", new THREE.Float32BufferAttribute(blade, 3));
  const roots = new THREE.InstancedBufferAttribute(new Float32Array(TUFTS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  tuftGeometry.setAttribute("root", roots);
  const tufts = new THREE.Mesh(tuftGeometry, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${PLATE_GLSL.replaceAll("fwidth", "abs")}
      attribute vec4 root; // and which of its square's tufts it is
      uniform vec3 uTufts; // who they grow round, and how many of them there are
      varying vec3 vRoot; varying float vTip, vKind;
      void main() {
        float own = hash21(root.xz * 19.0), a = own * 40.0, r = distance(root.xz, uTufts.xy), some = uTufts.z * uNearOn * min(1.0, pow(2.0 / max(r, 0.1), 0.75)) * smoothstep(${FIELD.toFixed(1)}, ${(FIELD - 1.5).toFixed(1)}, r);
        float s = (0.55 + fract(own * 7.0) * 0.6) * smoothstep(1.0, 0.88, root.w / max(some, 1e-4));
        vec3 p = vec3(position.x * cos(a) - position.z * sin(a), position.y, position.x * sin(a) + position.z * cos(a)) * s;
        // Snow buries it, and the wind lays it over.
        p.y *= (1.0 - 0.6 * uGround.w * uGround.z) * step(uGround.z * min(0.92, 0.35 + uGround.w * 0.8), fract(own * 29.0)); p += bent(root.xyz, 2.0, fract(own * 13.0)) * (p.y / 0.2) * vec3(0.55, 0.3, 0.55);
        vRoot = root.xyz; vTip = position.y; vKind = own;
        gl_Position = projectionMatrix * (viewMatrix * vec4(root.xyz + p, 1.0));
      }`,
    fragmentShader: /* glsl */ `
      ${PLATE_GLSL}
      uniform vec3 uLawn, uLawnDark, uRough;
      varying vec3 vRoot; varying float vTip, vKind;
      void main() {
        float ink = max(shadeInk(vRoot, 0.05), max(smallInk(vRoot + vec3(0.0, 0.04, 0.0)), midInk(vRoot)));
        vec3 paper = vKind > 0.8 ? uRough : vKind > 0.4 ? uLawn * 1.06 : uLawnDark * 0.93;
        paper = mix(paper * (1.0 - 0.12 * uGround.x), SNOW, uGround.z * 0.7 * smoothstep(0.05, 0.16, vTip));
        gl_FragColor = vec4(plate(paper, ink, hazeSmooth(distance(vRoot, cameraPosition))), 1.0);
      }`,
  }));
  tufts.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh, tufts, ...(laid ? [laid.group, sunk] : []));
  // --- the fine plan. Each texel has its place on the card whatever is round it, so only what is new is ever painted.
  const marks = new Uint8Array(PLAN * PLAN), wrap = (v) => ((v % PLAN) + PLAN) % PLAN, whole = { x0: 0, y0: 0, x1: 0, y1: 0 }, sheetOf = new THREE.DataTexture(null, 1, 1), put = new THREE.Vector2(), jobs = [];
  /** Paints texels, counted from the corner of the world. They must not go round the edge. */
  function paint(x, y, wide, tall) {
    scratch.width = wide; scratch.height = tall;
    drawPlan(world, scratch, x * TEXEL, y * TEXEL, wide * TEXEL);
    const { data } = scratch.getContext("2d").getImageData(0, 0, wide, tall), u = wrap(x), v = wrap(y), rows = new Uint8Array(data.length);
    // The world counts upwards and a canvas down. Firefox takes no part of a texture that it is asked to turn over, so the rows are turned here.
    for (let r = 0; r < tall; r++) rows.set(data.subarray(r * wide * 4, (r + 1) * wide * 4), (tall - 1 - r) * wide * 4);
    for (let r = 0, i = 0; r < tall; r++) for (let c = 0, to = (v + tall - 1 - r) * PLAN + u; c < wide; c++, i += 4) {
      const red = data[i], green = data[i + 1], blue = data[i + 2];
      marks[to + c] = (red > 127 && RED) | (green > 127 && GREEN) | (blue > (world.town ? 60 : 127) && BLUE) | ((world.town ? Math.min(red, green) >= 200 : red + green + blue <= 90) && LAWN);
    }
    sheetOf.image = { data: rows, width: wide, height: tall };
    renderer.copyTextureToTexture(sheetOf, nearPlan, null, put.set(u, v));
  }
  /** The same for any texels, block by block, now or `later`. */
  function lay(x0, y0, x1, y1, block, later) {
    for (let y = y0; y < y1; ) { const top = Math.min(y1, y + Math.min(block, PLAN - wrap(y))); for (let x = x0; x < x1; ) { const right = Math.min(x1, x + Math.min(block, PLAN - wrap(x))), job = [x, y, right - x, top - y]; if (later) jobs.push(job); else paint(...job); x = right; } y = top; }
  }
  const markAt = (x, y) => { const c = Math.floor(x / TEXEL), r = Math.floor(y / TEXEL); return c < whole.x0 || r < whole.y0 || c >= whole.x1 || r >= whole.y1 ? -1 : marks[wrap(r) * PLAN + wrap(c)]; };
  const cornerFor = (v) => Math.round((v / TEXEL - PLAN / 2) / STRIP) * STRIP;
  /** How far off the nearest edge of the plan is. */
  const room = (x, y) => Math.min(x - whole.x0 * TEXEL, whole.x1 * TEXEL - x, y - whole.y0 * TEXEL, whole.y1 * TEXEL - y) - 1;
  function layRound(x, y) {
    jobs.length = 0;
    const x0 = cornerFor(x), y0 = cornerFor(y);
    Object.assign(whole, { x0, y0, x1: x0 + PLAN, y1: y0 + PLAN });
    lay(x0, y0, x0 + PLAN, y0 + PLAN, PLAN, false);
    uniforms.uPlanSpot.value.set(x, y, room(x, y));
  }
  /** Moves the plan along with somebody, a block at a time. */
  function layAhead(x, y) {
    const { uPlanSpot: { value: spot } } = uniforms;
    if (!jobs.length) {
      if (whole.next) { Object.assign(whole, whole.next); whole.next = null; }
      for (const [v, lo, hi, across] of [[x, "x0", "x1", true], [y, "y0", "y1", false]]) {
        const off = v / TEXEL - PLAN / 2 - whole[lo];
        if (Math.abs(off) < STRIP * 0.75 || jobs.length) continue;
        // What is lost on one side goes at once, and what is gained on the other counts when all of it is there.
        const way = Math.sign(off), next = { x0: whole.x0, x1: whole.x1, y0: whole.y0, y1: whole.y1, next: null };
        next[lo] += way * STRIP; next[hi] += way * STRIP;
        const from = way > 0 ? whole[hi] : next[lo], span = across ? [from, whole.y0, from + STRIP, whole.y1] : [whole.x0, from, whole.x1, from + STRIP];
        if (way > 0) whole[lo] = next[lo]; else whole[hi] = next[hi];
        whole.next = next;
        lay(...span, BLOCK, true);
      }
    }
    if (jobs.length) paint(...jobs.shift());
    spot.set(x, y, Math.max(0, Math.min(room(x, y), spot.z + 0.05)));
  }

  // --- the tufts
  const patches = new Map(), grown = { x: Infinity, y: Infinity }, EVERY = THICK * PATCH * PATCH;
  /** Grows the first `share` of the tufts of a square. */
  function grow(c, r, share) {
    const key = `${c},${r}`, patch = patches.get(key) ?? { c, r, tried: 0, seed: 1 + (Math.imul(c + 7, 73856093) ^ Math.imul(r + 3, 19349663)) >>> 1 || 1, list: [] }, upto = Math.min(EVERY, Math.ceil(share * EVERY));
    patches.set(key, patch);
    const rnd = () => (patch.seed = (patch.seed * 16807) % 2147483647) / 2147483647;
    if (!patch.tried) { patch.seed %= 2147483646; patch.seed++; rnd(); rnd(); }
    for (; patch.tried < upto; patch.tried++) {
      const x = (c + rnd()) * PATCH, y = (r + rnd()) * PATCH, may = rnd(), mark = markAt(x, y);
      if (mark < 0 || !(mark & LAWN) || (may < 0.72 && isLeafy(world, x, y))) continue;
      patch.list.push(x, heightAt(world, x, y) - 0.01, -y, patch.tried / EVERY);
    }
    return patch;
  }
  /** Those near (x, y), with how much of each square's grass can be seen from there. `work` is how many tufts may be tried. */
  function sow(x, y, work = Infinity) {
    const { uTufts: { value: spot } } = uniforms, near = [];
    let all = 0, short = false;
    for (let r = Math.floor((y - FIELD - 1) / PATCH); r * PATCH < y + FIELD + 1; r++) for (let c = Math.floor((x - FIELD - 1) / PATCH); c * PATCH < x + FIELD + 1; c++) {
      const d = Math.hypot(Math.max(c * PATCH - x, 0, x - (c + 1) * PATCH), Math.max(r * PATCH - y, 0, y - (r + 1) * PATCH));
      if (d < FIELD + 1) near.push([c, r, Math.min(1, (2 / Math.max(d - 1, 0.1)) ** 0.75)]);
    }
    near.sort((a, b) => b[2] - a[2]);
    const shown = near.map(([c, r, share]) => {
      let patch = patches.get(`${c},${r}`);
      const want = Math.ceil(share * EVERY) - (patch?.tried ?? 0);
      if (want > 0) { if (work > 0) { work -= want; patch = grow(c, r, share); } else short = true; }
      if (!patch) return null;
      let a = 0, b = patch.list.length / 4;
      while (a < b) { const m = (a + b) >> 1; if (patch.list[m * 4 + 3] < share) a = m + 1; else b = m; }
      all += a;
      return [patch.list, a];
    });
    const many = Math.min(1, TUFTS / Math.max(1, all));
    spot.z = Number.isFinite(grown.x) && work !== Infinity ? spot.z + Math.max(-0.02, Math.min(0.02, many - spot.z)) : many;
    let n = 0;
    for (const [i, one] of shown.entries()) {
      if (!one) continue;
      const [list, a] = one, most = near[i][2] * spot.z;
      for (let k = 0; k < a && n < TUFTS && list[k * 4 + 3] < most; k++, n++) for (let q = 0; q < 4; q++) roots.array[n * 4 + q] = list[k * 4 + q];
    }
    roots.clearUpdateRanges();
    roots.addUpdateRange(0, n * 4);
    roots.needsUpdate = true;
    tuftGeometry.instanceCount = n;
    Object.assign(grown, short || Math.abs(many - spot.z) > 0.01 ? { x: 1e9, y: 1e9 } : { x, y });
    if (patches.size > 900) for (const [key, { c, r }] of patches) if (Math.hypot(c * PATCH - x, r * PATCH - y) > FIELD * 2) patches.delete(key);
  }

  const bays = (world.pads ?? []).map((p) => [0, 1].map((k) => p.reduce((s, q) => s + q[k], 0) / p.length));
  /** The paving of a bay has sunk in the middle, and holds more the nearer somebody is to see it. */
  function dip(x, y, now) {
    const bay = bays.reduce((a, b) => (a && Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b), null), { value } = uniforms.uDip, to = bay && Math.hypot(bay[0] - x, bay[1] - y) < 6 ? 1.1 : 0;
    if (now || value.z < 0.02) value.set(...(bay ?? [0, 0]), now ? to : Math.min(to, 0.02));
    else { const same = bay && bay[0] === value.x && bay[1] === value.y; value.z += Math.max(-0.02, Math.min(0.02, (same ? to : 0) - value.z)); }
  }

  return {
    group, uniforms, material,
    /** What is underfoot near whoever is there: "path", "paving", "grass", "road" or "water". */
    kind(x, y) {
      const mark = markAt(x, y), red = mark & RED, green = mark & GREEN, blue = mark & BLUE;
      if (mark < 0) return "grass";
      if (world.town) return red && green ? "grass" : red ? "path" : blue ? "road" : "paving";
      return green ? "water" : blue ? "road" : red ? "path" : "grass";
    },
    centre(x, y) { uniforms.uCentre.value.set(x, y); laid?.from(x, y); },
    /** Draws the fine plan and grows the grass around a seat that faces `f`. */
    settle(x, y, f = 0) {
      uniforms.uSlabs.value.set(Math.cos((f * Math.PI) / 180), -Math.sin((f * Math.PI) / 180));
      dip(x, y, true);
      layRound(x, y);
      uniforms.uTufts.value.set(x, -y, 1);
      patches.clear();
      sow(x, y);
    },
    /** The same in parts, each of them a moment's work, for when nothing of it shows. */
    parts(x, y, f = 0) {
      const all = [];
      jobs.length = 0;
      whole.next = null;
      return [
        () => {
          uniforms.uSlabs.value.set(Math.cos((f * Math.PI) / 180), -Math.sin((f * Math.PI) / 180));
          dip(x, y, true);
          const x0 = cornerFor(x), y0 = cornerFor(y);
          Object.assign(whole, { x0, y0, x1: x0 + PLAN, y1: y0 + PLAN });
          lay(x0, y0, x0 + PLAN, y0 + PLAN, BLOCK / 2, true);
          all.push(...jobs.splice(0));
        },
        () => { if (all.length) paint(...all.shift()); return all.length > 0; },
        () => { uniforms.uPlanSpot.value.set(x, y, room(x, y)); uniforms.uTufts.value.set(x, -y, 1); patches.clear(); Object.assign(grown, { x: Infinity, y: Infinity }); },
        () => { sow(x, y, 600); return grown.x > 1e8; },
      ];
    },
    /** The same for somebody on foot, a little at a time. */
    follow(x, y) {
      dip(x, y, false);
      layAhead(x, y);
      uniforms.uTufts.value.x = x; uniforms.uTufts.value.y = -y;
      if (Math.hypot(x - grown.x, y - grown.y) > 0.7) sow(x, y, 600);
    },
  };
}
