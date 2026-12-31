// The scanned park as heights in metres. Rows run south to north, so cell (c, r) is centred on x = c + 0.5, y = r + 0.5
// in local metres and a texture made from `field` can be sampled at (x / w, y / h).

import { layKerbs } from "./kerbs.js";

export const GROUND = 0, SOLID = 1, CROWN = 2, UNDER = 3;
const CLUTTER = 0.4; // Anything lower is long grass or scan noise, which would speckle a low sun.

/** Inverse of `pack` in pipeline/repack.mjs. */
function unpack(bytes, w, h) {
  const n = w * h, out = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const c = i % w, up = i >= w;
    out[i] = (c ? out[i - 1] : 0) + (up ? out[i - w] : 0) - (c && up ? out[i - w - 1] : 0) + (bytes[i] | (bytes[n + i] << 8));
  }
  return out;
}

/** Gives every cell without leaves, marked by NaN, the middle height of the crowns beside it, or failing that the ground. */
export function fillGaps(field, w, h) {
  const n = w * h;
  const middles = new Float32Array(n);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const i = r * w + c;
    if (field[i * 4 + CROWN] === field[i * 4 + CROWN]) continue;
    let sum = 0, k = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= h || cc >= w) continue;
      const o = (rr * w + cc) * 4;
      if (field[o + CROWN] === field[o + CROWN]) { sum += (field[o + CROWN] + field[o + UNDER]) / 2; k++; }
    }
    middles[i] = k ? sum / k : field[i * 4 + GROUND];
  }
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (field[o + CROWN] === field[o + CROWN]) continue;
    field[o + CROWN] = field[o + UNDER] = middles[i];
  }
}

/**
 * `field` holds four heights per cell: ground, the top of anything solid, and the top and underside of the leaves.
 * Leafless cells beside a crown carry the crown's middle height as both top and underside, so interpolating across the
 * edge thins the leaves to nothing instead of trailing them down to the grass.
 */
export function buildWorld(scene, groundBytes, aboveBytes, under) {
  const { w, h, minH } = scene, n = w * h;
  const steps = unpack(groundBytes, w, h), above = unpack(aboveBytes, w, h), field = new Float32Array(n * 4);
  const flip = (i) => (h - 1 - ((i / w) | 0)) * w + (i % w);
  for (let i = 0; i < n; i++) {
    const g = steps[i] * 0.05 - minH, up = above[i] * 0.1, o = flip(i) * 4, leafy = under[i] > 0;
    field[o + GROUND] = g;
    field[o + SOLID] = !leafy && up > CLUTTER ? g + up : g;
    field[o + CROWN] = leafy ? g + up : NaN;
    field[o + UNDER] = leafy ? Math.min(g + up, g + under[i] * 0.25) : NaN;
  }
  // The scan saw the benches too, and whoever was on them. A seat must not stand in its own light.
  for (const { x, y } of scene.seats) for (let r = Math.floor(y - 2.5); r <= y + 2.5; r++) for (let c = Math.floor(x - 2.5); c <= x + 2.5; c++) {
    const o = (r * w + c) * 4;
    if (Math.hypot(c + 0.5 - x, r + 0.5 - y) < 2.5 && field[o + SOLID] - field[o + GROUND] < 1.6) field[o + SOLID] = field[o + GROUND];
  }
  fillGaps(field, w, h);
  const kerbs = layKerbs({ ...scene, field });
  // The trees that somebody has seen in leaf in winter, as the balls their crowns fill.
  const evergreens = (scene.trees ?? []).filter((t) => t[5] === 1 || t[5] === 9).map(([x, y, high, wide]) => { const heap = (scene.heaps ?? []).find((e) => Math.hypot(e.at[0] - x - 0.5, e.at[1] - y - 0.5) < 1)?.masses[0], o = (Math.floor(y + 0.5) * w + Math.floor(x + 0.5)) * 4; return { at: [heap?.[0] ?? x + 0.5, heap?.[1] ?? y + 0.5, field[o + GROUND] + high * 0.6], r: Math.max(wide * 0.75, high * 0.5) }; });
  return { ...scene, field, kerbs, evergreens, top: scene.maxH - minH, fences: [...(scene.rails ?? []), ...(scene.walls ?? []), ...(scene.beds ?? []), ...(scene.gates ?? []).flatMap(leaves)] };
}

/** What of a gate stands in the way: from post to post if it is shut, and otherwise its leaves, from the posts they hang on. */
export const leaves = (g) => (g.shut ? [{ k: "leaf", h: g.h, p: g.p }] : g.leaves.map(([hinge, tip]) => { const far = ([x, y]) => Math.hypot(x - hinge[0], y - hinge[1]), [a, b] = g.p; return { k: "leaf", h: g.h, p: [far(a) < far(b) ? a : b, tip] }; }));

/** One layer at a point, interpolated between cell centres exactly as the graphics card does it, but for the ground beside a kerb, which has a step in it. */
export function heightAt(world, x, y, layer = GROUND) { const v = layerAt(world, x, y, layer); return layer === GROUND && world.kerbs ? world.kerbs.height(x, y, v) : v; }
function layerAt({ field, w, h }, x, y, layer) {
  const u = Math.min(w - 1.001, Math.max(0, x - 0.5)), v = Math.min(h - 1.001, Math.max(0, y - 0.5));
  const c = u | 0, r = v | 0, fx = u - c, fy = v - r, o = (r * w + c) * 4 + layer, up = w * 4;
  return (field[o] * (1 - fx) + field[o + 4] * fx) * (1 - fy) + (field[o + up] * (1 - fx) + field[o + up + 4] * fx) * fy;
}

export const isLeafy = (world, x, y) => heightAt(world, x, y, 2) - heightAt(world, x, y, 3) > 0.5;

/** Whether a railing, a wall or the edge of a raised bed is within `room` metres. None of them is in the scan. */
export function fenced(world, x, y, room) {
  for (const { p } of world.fences ?? []) for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay;
    if (x < Math.min(ax, ax + dx) - room || x > Math.max(ax, ax + dx) + room || y < Math.min(ay, ay + dy) - room || y > Math.max(ay, ay + dy) + room) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < room) return true;
  }
  return false;
}

/** A file, or an error with `gone` in it if there is no such file any more. */
async function bring(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw Object.assign(new Error(`${url}: ${res.status}`), { gone: res.status === 404 || res.status === 410 });
  return res;
}
async function gunzip(url, tally, signal) {
  const res = await bring(url, signal);
  tally.add(+res.headers.get("content-length") || 0);
  const counted = res.body.pipeThrough(new TransformStream({ transform(chunk, out) { tally.got(chunk.byteLength); out.enqueue(chunk); } }));
  return new Uint8Array(await new Response(counted.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}

/** The map in a folder. `onProgress` is told how many bytes of it have come and how many there are, or 0 until that is known; `unfold` is waited for once all have. */
export async function loadWorld(folder, onProgress = () => {}, unfold = () => {}) {
  const LAYERS = ["ground", "above", "under"], stop = new AbortController(), { signal } = stop;
  let total = 0, got = 0, known = 0;
  const tally = { add: (n) => { total += n; if (n) known++; }, got: (n) => { got += n; if (!signal.aborted) onProgress(got, known === LAYERS.length ? Math.max(total, got) : 0); } };
  // Without one of them the rest are of no use, and nothing more is said of them.
  const [scene, names, ...layers] = await Promise.all([
    bring(`${folder}/scene.json`, signal).then((r) => r.json()), bring(`${folder}/names.json`, signal).then((r) => r.json()).catch(() => null), ...LAYERS.map((name) => gunzip(`${folder}/${name}.gz`, tally, signal)),
  ]).catch((error) => { stop.abort(); throw error; });
  await unfold();
  return buildWorld({ ...scene, names }, ...layers); // a map whose names went missing is still a map
}
