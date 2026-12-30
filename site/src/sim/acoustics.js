import { heightAt, isLeafy, GROUND, SOLID, UNDER } from "./world.js";

const SOUND = 343, EAR = 1.1, RAYS = 72, REACH = 110;

/** How far a point is from an outline, and nothing inside it. */
function outside(p, x, y) {
  let within = false, best = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    best = Math.min(best, Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
  }
  return within ? 0 : best;
}

/**
 * What a sound made at a bench meets on its way out, found by walking away from it in every direction through the scan.
 * Each thing met is { d: metres off, a: which way, soft: how leafy it is, from 0 for brick to 1, size: how much of the way round it fills }.
 */
export function surroundings(world, x, y) {
  const met = [], lakes = (world.water ?? []).filter((ring) => ring.some(([u, v]) => Math.hypot(u - x, v - y) < REACH)), hard = new Array(RAYS).fill(Infinity), ground = heightAt(world, x, y, GROUND), about = world.buildings.filter(({ p }) => Math.hypot(p[0][0] - x, p[0][1] - y) < REACH * 1.6);
  let leafy = 0, looked = 0, hedged = 0;
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * Math.PI * 2, dx = Math.sin(a), dy = Math.cos(a);
    let clear = 1, carry = 1;
    for (let d = 2.5; d < REACH && clear > 0.05; d += d < 30 ? 1 : 2) {
      const u = x + dx * d, v = y + dy * d;
      if (u < 1 || v < 1 || u > world.w - 2 || v > world.h - 2) break;
      const floor = heightAt(world, u, v, GROUND);
      if (heightAt(world, u, v, SOLID) - floor > 1.6) {
        // Whatever stands up without being a building is a hedge.
        const brick = about.some(({ p }) => outside(p, u, v) < 2.5);
        met.push({ d, a, soft: brick ? 0 : 0.5, size: carry * clear * (brick ? 1 : 0.3) });
        if (brick) hard[i] = d; else if (d < 30) hedged++;
        break;
      }
      // Still water takes nothing out of a sound that crosses it, where grass takes a good half.
      if (carry === 1 && lakes.some((ring) => outside(ring, u, v) === 0)) carry = 2.6;
      const canopy = isLeafy(world, u, v), over = heightAt(world, u, v, UNDER) - ground - EAR;
      if (d < 25) { looked++; leafy += canopy ? 1 : 0; }
      // Leaves send back a little from every depth, and the nearer to the height of an ear the more.
      if (canopy) { const some = 0.1 / (1 + Math.max(0, over) / 5); met.push({ d: Math.hypot(d, Math.max(0, over)), a, soft: 1, size: carry * clear * some }); clear *= 1 - some * 0.7; }
    }
  }
  // The garden walls were never scanned.
  for (const { p, h = 0 } of world.walls ?? []) for (let i = 0; h > 1.2 && i + 1 < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))), wx = ax + (bx - ax) * t - x, wy = ay + (by - ay) * t - y, d = Math.hypot(wx, wy);
    if (d < 25) { const a = Math.atan2(wx, wy), k = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * RAYS) % RAYS; hard[k] = Math.min(hard[k], d); for (let j = 0; j < 8; j++) met.push({ d: d + j * 0.12, a, soft: 0, size: 0.8 }); }
  }
  const shore = world.water?.[0] ? Math.min(...world.water.map((ring) => Math.min(...ring.map(([u, v]) => Math.hypot(u - x, v - y))))) : Infinity, near = hard.filter((d) => d < 30).length / RAYS;
  let facing = 0; // how much of the way round has something hard on both sides
  for (let i = 0; i < RAYS / 2; i++) if (hard[i] < 45 && hard[i + RAYS / 2] < 45) facing += 2 / RAYS;
  const close = Math.min(...hard), trees = looked ? leafy / looked : 0, over = isLeafy(world, x, y);
  const kind = facing > 0.3 ? "shopfronts" : (close < 9 && near > 0.08) || hedged > RAYS * 0.35 ? "wall" : shore < 45 ? "lake" : over || trees > 0.3 ? "trees" : "open";
  return { met, hard, kind, trees, near, facing, close, shore };
}

const GRAINS = 2 ** 17;
let noise = null; // made once and read from anywhere, because asking for a fresh number for every sample takes most of the time

/** The same as sound: what comes back to the bench after one clap there, in each ear of somebody facing `yaw`. */
export function reply({ met, hard, trees }, yaw, rate) {
  noise ??= Float32Array.from({ length: GRAINS }, () => Math.random() * 2 - 1);
  let g = Math.floor(Math.random() * GRAINS);
  const n = Math.floor(rate * 1.5), ears = [new Float32Array(n), new Float32Array(n)];
  const land = (seconds, a, level, blur) => {
    const side = Math.sin(a - yaw), at = seconds * rate;
    for (const [e, s] of [[0, -1], [1, 1]]) {
      const gain = level * Math.sqrt((1 + s * side * 0.8) / 2), from = Math.round(at - s * side * 0.00027 * rate);
      // Brick answers with a click, and leaves with a breath.
      const long = Math.max(3, Math.round(blur * rate)), ear = ears[e], each = gain / Math.sqrt(long / 3), last = Math.min(long, n - from);
      for (let i = Math.max(0, -from); i < last; i++) ear[from + i] += noise[g++ & (GRAINS - 1)] * each * (1 - i / long);
    }
  };
  for (const { d, a, soft, size } of met) land((2 * d) / SOUND, a, ((1.5 - 0.95 * soft) * size) / (2 * d) ** 0.85, 0.0012 + 0.021 * soft);
  // Between two hard sides a sound goes to and fro until somebody opens a door.
  for (let i = 0; i < RAYS / 2; i++) {
    const p = hard[i], q = hard[i + RAYS / 2];
    if (p > 45 || q > 45) continue;
    for (let k = 1, d = 2 * (p + q), level = 0.62; k < 9 && d < 480; k++, d += p + q, level *= 0.66) land(d / SOUND, (i / RAYS) * Math.PI * 2 + k * Math.PI, (level * 1.1) / d ** 0.7, 0.004 * k);
  }
  // Trunks pass it round among themselves.
  if (trees > 0.05) for (let i = Math.floor(rate * 0.02); i < n; i++) { const t = i / rate, level = 0.02 * Math.sqrt(trees) * Math.min(1, (t - 0.02) * 25) * Math.exp(-t * 7.5); for (const ear of ears) ear[i] += noise[g++ & (GRAINS - 1)] * level; }
  // Air keeps the top of whatever has come a long way.
  for (const ear of ears) { let y = 0; for (let i = 0; i < n; i++) { const k = 0.1 + 0.62 * Math.exp((-i / rate) * 6); ear[i] = y += (ear[i] - y) * k; } }
  return ears;
}
