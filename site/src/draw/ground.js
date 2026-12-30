import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";
import { UNDERFOOT_GLSL } from "./underfoot.js";
import { heightAt, isLeafy } from "../sim/world.js";

/** Paths in red, water in green, tarmac in blue; the shader cuts each at half strength, so edges stay sharp up close. */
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

/**
 * A town needs two more papers, so its plan is mixed differently: nothing is paving, red and green together are grass,
 * red alone is a path, blue climbs from kerb to carriageway to painted line, and red with a little of a kerb's blue is brick
 * in a herringbone, or with more of it small bricks of three colours in rows.
 */
function drawTown(world, canvas, x0, y0, span) {
  const ctx = canvas.getContext("2d"), k = canvas.width / span;
  ctx.globalCompositeOperation = "source-over";
  const near = (p, rim) => p.some(([x, y]) => x > x0 - rim && x < x0 + span + rim && y > y0 - rim && y < y0 + span + rim) || span > 500;
  const trace = (pts, close) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"]((x - x0) * k, canvas.height - (y - y0) * k));
    if (close) ctx.closePath();
  };
  const stroke = (line, colour, width) => { trace(line.p); ctx.strokeStyle = colour; ctx.lineWidth = Math.max(1, width * k); ctx.stroke(); };
  const lines = world.lines.filter((l) => near(l.p, 200)), areas = world.areas.filter((a) => near(a.p, 300)), of = (...kinds) => lines.filter((l) => kinds.includes(l.k));
  const GRASS = "#ff0", PAVING = "#000", BRICK = "#f00040", SETTS = "#f00078", KERB = "#00005c", ROAD = "#0000b8", PAINT = "#00f";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const l of of("path")) stroke(l, "#f00", l.w);
  for (const l of of("road")) stroke(l, PAVING, l.main ? Math.max(24.5, l.w + 9) : l.w + 6.5);
  for (const l of of("service")) stroke(l, PAVING, l.w + 2);
  ctx.fillStyle = PAVING;
  for (const b of world.buildings) if (b.t !== "house" && b.t !== "shed" && near(b.p, 60)) { trace(b.p, true); ctx.strokeStyle = PAVING; ctx.lineWidth = (b.t === "shop" ? 16 : 11) * k; ctx.stroke(); ctx.fill(); }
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
  for (const l of of("road", "service")) stroke(l, KERB, l.w + 0.36);
  for (const l of of("road", "service")) stroke(l, ROAD, l.w);
  ctx.lineCap = "butt";
  for (const l of of("road")) if (!l.painted && (l.main && l.w < 12) || (!l.main && !l.one)) { ctx.setLineDash(l.main ? [4 * k, 2 * k] : [2 * k, 4 * k]); trace(l.p); ctx.strokeStyle = PAINT; ctx.lineWidth = Math.max(0.6, 0.13 * k); ctx.stroke(); }
  ctx.setLineDash([]);
}

const planTexture = (canvas) => {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
const canvasOf = (size) => Object.assign(document.createElement("canvas"), { width: size, height: size });
export const PLAN_SPAN = 140;

export function createGround(world, plate, palette, { cells = 200, fallen = 1, upside = false } = {}) {
  const farPlan = canvasOf(2048), nearPlan = canvasOf(2048);
  nearPlan.getContext("2d", { willReadFrequently: true }); // it is read back at every bench, which is slow from the graphics card
  drawPlan(world, farPlan, 0, 0, Math.max(world.w, world.h));
  const uniforms = {
    ...plate,
    uFarPlan: { value: planTexture(farPlan) }, uNearPlan: { value: planTexture(nearPlan) }, uPlanBox: { value: new THREE.Vector4(0, 0, PLAN_SPAN, PLAN_SPAN) },
    uCentre: { value: new THREE.Vector2() }, uReach: { value: 1500 },
    uLawn: { value: palette.lawn }, uLawnDark: { value: palette.lawnDark }, uRough: { value: palette.rough }, uFloor: { value: palette.floor },
    uPath: { value: palette.path }, uRoad: { value: world.town ? new THREE.Color("#7d7c7a") : palette.road }, uWater: { value: palette.water },
    uLeafA: { value: palette.leaves[3] }, uLeafB: { value: palette.leaves[5] },
    uPuddle: { value: null }, uPuddleMatrix: { value: new THREE.Matrix4() }, uPuddleAt: { value: new THREE.Vector2() }, uRain: { value: 0 }, uDip: { value: new THREE.Vector3() },
    uPaving: { value: palette.paving }, uKerb: { value: palette.kerb }, uSlabs: { value: new THREE.Vector2(1, 0) }, uFallen: { value: fallen },
  };

  // One square sheet whose cells grow with distance from the viewer, lifted to the scan on the graphics card.
  const sheet = new THREE.PlaneGeometry(2, 2, cells, cells);
  const material = new THREE.ShaderMaterial({
    uniforms, defines: { ...(world.town && { TOWN: 1 }), ...(upside && { UPSIDE: 1 }) }, // UPSIDE: draw/weather.js draws what the wet shows
    vertexShader: /* glsl */ `
      uniform sampler2D uField; uniform vec2 uCentre, uWorld; uniform float uReach;
      varying vec3 vWorld;
      void main() {
        vec2 s = position.xy;
        vec2 at = uCentre + sign(s) * (abs(s) * 26.0 + pow(abs(s), vec2(4.0)) * (uReach - 26.0));
        float y = texture2D(uField, clamp(at, vec2(0.5), uWorld - 0.5) / uWorld).r;
        vWorld = vec3(at.x, y, -at.y);
        gl_Position = projectionMatrix * (viewMatrix * vec4(vWorld, 1.0));
      }`,
    fragmentShader: /* glsl */ `
      ${PLATE_GLSL}
      uniform sampler2D uFarPlan, uNearPlan;
      uniform vec4 uPlanBox;
      uniform vec3 uLawn, uLawnDark, uRough, uFloor, uPath, uRoad, uWater, uLeafA, uLeafB, uPaving, uKerb;
      uniform vec2 uSlabs;
      uniform float uFallen; // how many of the leaves are down
      varying vec3 vWorld;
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
        // A cutter's hand wanders a few centimetres.
        vec2 wander = (vec2(noise2(at * 1.7), noise2(at * 1.7 + 40.0)) - 0.5) * 0.35;
        if (d < 60.0) wander += (vec2(noise2(at * 7.0), noise2(at * 7.0 + 9.0)) - 0.5) * 0.08;
        #ifdef TOWN
          wander *= 0.3;
        #endif
        vec2 near = (at - uPlanBox.xy) / uPlanBox.zw;
        bool close = min(min(near.x, near.y), min(1.0 - near.x, 1.0 - near.y)) > 0.01;
        vec3 plan = close ? texture(uNearPlan, near + wander / uPlanBox.zw).rgb : texture(uFarPlan, (at + wander) / max(uWorld.x, uWorld.y)).rgb;
        vec4 f = texture(uField, at / uWorld);
        #ifdef TOWN
          float grass = cut(min(plan.r, plan.g)), path = cut(plan.r) * (1.0 - grass), brick = path * cut(plan.b + 0.42), setts = brick * cut(plan.b + 0.14), kerb = cut(plan.b + 0.32) * (1.0 - path) * (1.0 - smoothstep(0.02, 0.12, plan.r)), road = cut(plan.b - 0.04), paint = cut(plan.b - 0.36), water = 0.0;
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
            vec2 slab = vec2(dot(at, uSlabs), dot(at, vec2(-uSlabs.y, uSlabs.x))) / vec2(0.6, 0.75);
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
          paper = mix(paper, vec3(0.97, 0.95, 0.88), paint > 0.0 ? paint * step(0.2, noise2(at * 6.0)) : 0.0);
        #endif
        #ifndef TOWN
          float hard = max(path, road);
        #endif
        // Grit on the path, and fallen leaves over everything.
        if (d < 45.0 && road < 1.0) {
          vec2 grit = floor(at * 26.0), gf = fract(at * 26.0) - 0.5;
          paper = mix(paper, paper * 0.86, path * fine * step(0.955, hash21(grit)) * step(length(gf), 0.14 + 0.3 * hash21(grit + 4.0)));
          vec2 lc = floor(at * 3.2); vec2 lf = fract(at * 3.2) - 0.5; float lr = hash21(lc + 17.0);
          vec2 off = vec2(hash21(lc + 1.0), hash21(lc + 2.0)) * 0.6 - 0.3; float turn = lr * 6.283;
          vec2 lp = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (lf - off);
        #ifdef TOWN
            // Plane leaves, with five points to them. They lie from October until the wind or the council has them.
            float points = 0.15 * (0.5 + 0.5 * abs(cos(atan(lp.y, lp.x) * 2.5)));
            float drift = smoothstep(0.42, 0.7, noise2(at * 0.45 + 21.0) * 0.7 + noise2(at * 1.7) * 0.3), much = uFallen * (0.012 + grass * (0.16 + 0.3 * drift) + 0.10 * smoothstep(0.0, 3.0, wood));
            float leaf = step(length(lp), points) * step(1.0 - 0.004 - much, hash21(lc + 5.0));
            // Smaller ones between them, thick where they have drifted.
            vec2 mc = floor(at * 6.1 + 0.37); vec2 mf = fract(at * 6.1 + 0.37) - 0.5; float mr = hash21(mc + 41.0), spin = mr * 6.283;
            vec2 mp = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * (mf - vec2(hash21(mc + 7.0), hash21(mc + 9.0)) * 0.5 + 0.25);
            float less = step(length(mp), 0.27 * (0.5 + 0.5 * abs(cos(atan(mp.y, mp.x) * 2.5)))) * step(1.0 - much * 0.9, hash21(mc + 13.0));
            if (less > leaf) lr = mr;
            leaf = max(leaf, less) * (1.0 - smoothstep(18.0, 40.0, d)) * (1.0 - road);
        #else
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
        pool = d < 160.0 ? poolOn(at, hard) : 0.0;
        if (uGround.z > 0.0) white = snowOn(at, hard, wood) * (1.0 - 0.72 * road * step(0.4, noise2(at * 0.8) * 0.5 + noise2(at * vec2(3.0, 5.0)) * 0.5));
        pool *= 1.0 - white;
        if (white > 0.0) {
          float fall = noise2(at * 0.55 + 7.0) * 0.65 + noise2(at * 2.4) * 0.35;
          paper = mix(paper, SNOW * (1.0 - 0.045 * smoothstep(0.52, 0.54, fall)), white);
        }

        float ink = max(shadeInk(vWorld, 0.0), d < 25.0 ? smallInk(vWorld) : 0.0);
        if (d < uMidFar) ink = max(ink, midInk(vWorld));
        vec3 c = plate(paper, ink, hazeSmooth(d));

        if (d < 160.0 && (pool > 0.0 || damp * hard > 0.0) && water < 1.0) {
          vec3 v = normalize(vWorld - cameraPosition);
          float px = max(length(fwidth(at)) * 0.6, 1e-4), graze = pow(1.0 + v.y, 3.0), far = 1.0 - smoothstep(60.0, 160.0, d);
          vec3 drops = uRain > 0.0 && hard > 0.0 && d < 20.0 ? rings(at, uRain, px) * smoothstep(20.0, 10.0, d) : vec3(0.0);
          float shake = (noise2(at * 2.2 + uClock * 0.6 * uBlow.xy) - 0.5) * (0.010 + 0.012 * uBlow.z);
          if (pool > 0.0) {
            #ifdef UPSIDE
              vec3 seen = uPuddleAt.y > 0.5 ? upsideDown(vWorld, drops.xy * 0.03 + vec2(shake * 0.4, shake), 0.0) : uLawnDark * 0.6;
            #else
              vec3 seen = mirror(vWorld + vec3(0.0, 0.05, 0.0), normalize(reflect(v, vec3(0.0, 1.0, 0.0)) + vec3(drops.x * 0.22 + shake, abs(shake), drops.y * 0.22)));
            #endif
            // Without the street to show, the sky comes through the leaves overhead in pieces.
            if (uPuddleAt.y < 0.5) { float gap = noise2(at * vec2(1.7, 2.6) + drops.xy + shake * 14.0) * 0.7 + noise2(at * 6.1) * 0.3; seen = mix(seen * 0.8, mix(uHorizon, uCloud, 0.5) * mix(0.86, 1.0, sunned), 0.25 + 0.6 * smoothstep(0.45, 0.48, gap)); }
            seen = mix(seen * 0.94, vec3(1.0), 0.45 * drops.z);
            // Deeper and cooler than what it shows, with a bright line where the water ends.
            seen *= mix(vec3(0.80, 0.86, 0.94), vec3(1.0), graze);
            c = mix(c, mix(seen, uFog, mistTo(vWorld)), pool * (0.62 + 0.35 * graze) * far);
            c = mix(c, mix(uHorizon, vec3(1.0), 0.2) * mix(0.72, 1.0, sunned), smoothstep(0.0, 0.5, pool) * smoothstep(1.0, 0.5, pool) * 0.75 * far);
          }
          if (uPuddleAt.y > 0.5) {
            // Wet tarmac shows the street too, drawn out into strokes.
            float shows = damp * hard * (1.0 - pool) * (1.0 - white) * max(0.0, 0.72 * graze - 0.03) * far;
            if (shows > 0.0) {
              float grain = noise2(at * 13.0) - 0.5;
              vec3 smear = vec3(0.0), best = vec3(0.0);
              for (int i = 0; i < 4; i++) { vec3 s = upsideDown(vWorld, vec2(grain * 0.006 + shake * 0.3, grain * 0.022), (float(i) - 1.0) * 0.024 * (1.0 + grain)); smear += s / 4.0; best = max(best, s); }
              c = mix(c, mix(smear, best, 0.45), shows);
            }
          } else c = mix(c, uHorizon * 0.9, damp * hard * (1.0 - pool) * (1.0 - white) * graze * 0.34 * step(0.5, noise2(at * vec2(0.8, 2.6)) + 0.12) * far);
          if (drops.z > 0.0) c = mix(c, mix(uHorizon, vec3(1.0), 0.3), drops.z * damp * hard * (1.0 - pool) * 0.4);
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
          c = mix(c, mix(w, uFog, mistTo(vWorld)), water);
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
  const mesh = new THREE.Mesh(sheet, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5; // it costs the most of anything to print, so whatever stands in front of it goes first

  // Tufts near the seat, each one wholly in sun or in shade, so the edge of the shade is made of grass.
  const TUFTS = 15000, blade = [];
  for (let b = 0; b < 4; b++) {
    const a = b * 1.7, lean = 0.05 + 0.03 * b, hgt = 0.1 + 0.035 * ((b * 7) % 4), bx = Math.cos(a) * 0.03, bz = Math.sin(a) * 0.03;
    blade.push(bx - 0.008, 0, bz, bx + 0.008, 0, bz, bx + Math.cos(a) * lean, hgt, bz + Math.sin(a) * lean);
  }
  const tuftGeometry = new THREE.InstancedBufferGeometry();
  tuftGeometry.setAttribute("position", new THREE.Float32BufferAttribute(blade, 3));
  const roots = new THREE.InstancedBufferAttribute(new Float32Array(TUFTS * 4), 4);
  tuftGeometry.setAttribute("root", roots);
  const tufts = new THREE.Mesh(tuftGeometry, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${PLATE_GLSL.replaceAll("fwidth", "abs")}
      attribute vec4 root;
      varying vec3 vRoot; varying float vTip, vKind;
      void main() {
        float a = root.w * 40.0, s = 0.55 + fract(root.w * 7.0) * 0.6;
        vec3 p = vec3(position.x * cos(a) - position.z * sin(a), position.y, position.x * sin(a) + position.z * cos(a)) * s;
        // Snow buries it, and the wind lays it over.
        p.y *= (1.0 - 0.6 * uGround.w * uGround.z) * step(uGround.z * min(0.92, 0.35 + uGround.w * 0.8), fract(root.w * 29.0)); p += bent(root.xyz, 2.0, fract(root.w * 13.0)) * (p.y / 0.2) * vec3(0.55, 0.3, 0.55);
        vRoot = root.xyz; vTip = position.y; vKind = root.w;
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
  group.add(mesh, tufts);
  let seen = null;
  return {
    group, uniforms, material,
    /** What is underfoot near the seat: "path", "paving", "grass", "road" or "water". */
    kind(x, y) {
      const { px, x0, y0, k, size } = seen, c = Math.floor((x - x0) * k), r = size - 1 - Math.floor((y - y0) * k), i = (r * size + c) * 4;
      if (c < 0 || r < 0 || c >= size || r >= size) return "grass";
      const [red, green, blue] = [px[i] > 127, px[i + 1] > 127, px[i + 2]];
      if (world.town) return red && green ? "grass" : red ? "path" : blue > 60 ? "road" : "paving";
      return green ? "water" : blue > 127 ? "road" : red ? "path" : "grass";
    },
    centre(x, y) { uniforms.uCentre.value.set(x, y); },
    /** Redraws the fine plan and regrows the grass around a seat. */
    settle(x, y, f = 0) {
      uniforms.uSlabs.value.set(Math.cos((f * Math.PI) / 180), -Math.sin((f * Math.PI) / 180));
      // The paving of a bay has sunk in the middle.
      const bay = world.pads?.map((p) => [0, 1].map((k) => p.reduce((s, q) => s + q[k], 0) / p.length)).find(([u, v]) => Math.hypot(u - x, v - y) < 6);
      uniforms.uDip.value.set(...(bay ?? [0, 0]), bay ? 1.1 : 0);
      const x0 = x - PLAN_SPAN / 2, y0 = y - PLAN_SPAN / 2;
      drawPlan(world, nearPlan, x0, y0, PLAN_SPAN);
      uniforms.uNearPlan.value.needsUpdate = true;
      uniforms.uPlanBox.value.set(x0, y0, PLAN_SPAN, PLAN_SPAN);
      const px = nearPlan.getContext("2d").getImageData(0, 0, nearPlan.width, nearPlan.height).data, k = nearPlan.width / PLAN_SPAN;
      seen = { px, x0, y0, k, size: nearPlan.width };
      let seed = 1 + Math.round(x * 13 + y * 7), n = 0;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let tries = 0; tries < TUFTS * 3 && n < TUFTS; tries++) {
        const r = 0.5 + 21 * rnd() ** 0.8, a = rnd() * 6.283, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
        const i = ((nearPlan.height - 1 - Math.floor((ty - y0) * k)) * nearPlan.width + Math.floor((tx - x0) * k)) * 4;
        if ((world.town ? Math.min(px[i], px[i + 1]) < 200 : px[i] + px[i + 1] + px[i + 2] > 90) || (isLeafy(world, tx, ty) && rnd() < 0.72)) continue;
        roots.setXYZW(n++, tx, heightAt(world, tx, ty) - 0.01, -ty, rnd());
      }
      tuftGeometry.instanceCount = n;
      roots.needsUpdate = true;
    },
  };
}
