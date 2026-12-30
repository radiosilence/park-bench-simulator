// The little greens along Rushey Green and Lewisham High Street, which the main road's bulk of data says nothing about:
// what stands round each, where the paving is let into it, and which way its benches look. Shapes, trees, lamps, fences
// and flowerbeds are OpenStreetMap's (rushey-green.osm.json, fetched with rushey-green.overpassql). What stands round a
// green is not mapped, so it comes from openly licensed photographs, looked at and not copied, and from the scan.
import fs from "node:fs";
import path from "node:path";
import { outline } from "../site/src/sim/roofs.js";

const osm = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "rushey-green.osm.json"), "utf8")).elements;

/**
 * North to south, by OpenStreetMap way. `edge` is "rail" (black, upright bars with a finial) or "brick" (a raised bed),
 * and `why` how that is known: "photo", "scan", "map", or "guess" where it is only what the neighbours have.
 */
export const GREENS = [
  { way: 753958764, edge: "rail", why: "photo", source: "Geograph 315855, 2007" },
  { way: 753958763, edge: "rail", why: "guess" },
  { way: 753958762, edge: "rail", why: "guess", pair: [11388830291, 11388830292] },
  { way: 753958761, edge: "rail", why: "guess" },
  { way: 580349399, edge: "rail", why: "guess", pair: [11388830294, 11388830293] },
  { way: 580349398, edge: "rail", why: "guess", pair: [11388830295, 11388830296] },
  { way: 584182703, edge: "rail", why: "guess" },
  { way: 580349397, edge: "rail", why: "guess" },
  { way: 580349396, edge: "rail", why: "guess" },
  // Before the almshouses: paving let into the grass along the west rail, with two benches face to face on it.
  { way: 580349394, edge: "rail", why: "photo", source: "Commons 9178131632, 2013; Geograph 7456130, 2023", add: [{ id: 5000000000000, x: 923.4, y: 914.2, f: 0 }, { id: 5000000000001, x: 923.4, y: 917, f: 180 }], pad: [[922.4, 913.4], [925.2, 913.4], [925.2, 917.8], [922.4, 917.8]] },
  { way: 580349393, edge: "rail", why: "guess" },
  { way: 580349390, edge: "rail", why: "guess" },
  { way: 580349391, edge: "rail", why: "guess" },
  { way: 580976326, edge: "brick", why: "photo", source: "Geograph 349178, 2007" },
  { way: 580349388, edge: "rail", why: "photo", source: "Geograph 349178, 2007" },
  { way: 580976325, edge: "brick", why: "photo", source: "Geograph 349178, 2007" },
  // The scan has a flat top half a metre up here, two metres west of the mapped shape.
  { way: 580976324, edge: "brick", why: "scan", source: "Environment Agency LIDAR", move: [-2, 0] },
  { way: 580325248, edge: "rail", why: "guess" },
  { way: 580349387, edge: "rail", why: "guess" },
  { way: 580349386, edge: "rail", why: "guess" },
  { way: 580349385, edge: "rail", why: "guess" },
  { way: 580349384, edge: "rail", why: "photo", source: "OpenStreetMap way 767079331; Geograph 3850906, 2014", fence: 767079331 },
  { way: 580333632, edge: "rail", why: "photo", source: "OpenStreetMap way 767079331; Geograph 3850906, 2014", fence: 767079331 },
  { way: 580333630, edge: "rail", why: "photo", source: "Geograph 4209050, 2014" },
  { way: 770837139, edge: "rail", why: "guess" },
  { way: 580333631, edge: "rail", why: "guess" },
];
/** Where the pigeons live: the green and the roof that hold these points, and where on the green somebody puts seed down. */
export const PIGEONS = { green: { at: [927, 962], feed: [930.5, 946.5] }, roof: { at: [913.5, 1028] } };
// The house under them: two storeys of red brick with a wing at each end and a hipped roof, and something lower behind it.
// The footprint and the scan say where it is and how high, and photographs what shape. See sim/roofs.js.
const HIPPED = { a: [916.9, 1019.5], b: [918.8, 1037], deep: 8.6, wing: 5.6, out: 0.6, eave: 6.2, ridge: 9.1 }, BEHIND = 4.4;
const RAIL = 0.95, BRICK = 0.45, GUARD = 1.05, WAY_IN = 1.7; // metres
const GUARDS = [767079328, 767079329, 767079330, 767079332, 767079333]; // pedestrian barrier at the Brownhill Road lights

// Thackeray's Almshouses, behind the railings: homes of yellow brick, with a garden wall two metres high and a gate in
// the middle of it. The scan has the wall; the photographs of 2013 and 2023 say what it is.
const ALMSHOUSES = { at: [905.5, 915.9], wall: { h: 2, p: [[909.4, 905.6], [912.6, 905.6], [912.6, 916.3]] }, rest: { h: 2, p: [[912.6, 917.5], [912.6, 929.2], [909.4, 929.2]] } };

const round = (v) => Math.round(v * 10) / 10, middle = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
const bearing = ([ax, ay], [bx, by]) => ((Math.atan2(bx - ax, by - ay) * 180) / Math.PI + 360) % 360;

/** A closed outline drawn in by `by` metres, going anticlockwise. */
function inset(p, by) {
  let ring = p.slice(0, -1);
  if (ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0) < 0) ring = ring.reverse();
  return ring.map((b, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], n = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
    const [u, v] = [n(a, b), n(b, c)], k = by / Math.max(0.4, 1 + u[0] * v[0] + u[1] * v[1]);
    return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k];
  });
}
/** A ring of railing with a way in at the point of it nearest `door`, or none. */
function railing(ring, door) {
  if (!door) return [[...ring, ring[0]]];
  const at = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.max(0, Math.min(1, ((door[0] - a[0]) * (b[0] - a[0]) + (door[1] - a[1]) * (b[1] - a[1])) / l ** 2)); return { i, l, t, d: Math.hypot(a[0] + (b[0] - a[0]) * t - door[0], a[1] + (b[1] - a[1]) * t - door[1]) }; });
  const { i, l, t } = at.filter((e) => e.l > WAY_IN + 1).sort((p, q) => p.d - q.d)[0], a = ring[i], b = ring[(i + 1) % ring.length], half = WAY_IN / 2 / l, k = Math.max(half + 0.3 / l, Math.min(1 - half - 0.3 / l, t)), on = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  return [[on(k + half), ...ring.slice(i + 1), ...ring.slice(0, i + 1), on(k - half)]];
}

/** Says where the pigeons live, and gives the house they settle on its shape. */
export function pigeons(scene) {
  scene.pigeons = PIGEONS;
  const roost = scene.buildings.find((b) => inside(PIGEONS.roof.at, b.p));
  if (roost.hip) return;
  const front = outline(HIPPED), whole = roost.p, far = whole.filter((p) => !front.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3));
  scene.buildings.push({ p: [front[7], front[6], ...far.sort((p, q) => q[1] - p[1])].map((p) => p.map(round)), h: BEHIND, z: roost.z, t: "shed", brick: 2 });
  Object.assign(roost, { p: front.map((p) => p.map(round)), h: HIPPED.ridge, t: "house", brick: 2, hip: HIPPED });
  delete roost.s;
}
/** Adds the greens to a cut of the map. `local` turns { lat, lon } into its metres; `scene` and `planes` are changed. */
export function greens({ local, scene, w, h, ground, above, under }) {
  const point = ([lat, lon]) => local({ lat, lon }), all = (test) => osm.filter((e) => test(e.tags)).map((e) => ({ ...e, p: (e.line ?? [e.at]).map(point) }));
  const grass = new Map(all((t) => t.landuse === "grass").map((e) => [e.id, e.p])), seat = (id) => scene.seats.find((s) => s.id === id);
  const fences = new Map(all((t) => t.barrier === "fence").map((e) => [e.id, e.p])), off = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
  const rails = [], beds = [], pads = [];
  // The areas already hold these greens as they were mapped, or nearly so; the ones here take their place.
  const mine = GREENS.map((g) => ({ ...g, p: grass.get(g.way).map(([x, y]) => [round(x + (g.move?.[0] ?? 0)), round(y + (g.move?.[1] ?? 0))]) }));
  scene.areas = scene.areas.filter((a) => a.k !== "grass" || !mine.some((g) => { const [x, y] = middle(a.p), [u, v] = middle(g.p); return Math.hypot(x - u, y - v) < 7; }));
  for (const g of mine) {
    scene.areas.push({ k: "grass", p: g.p });
    for (const s of g.add ?? []) scene.avoid.push(scene.seats.length), scene.seats.push({ kind: "bench", back: true, near: "in front of the almshouses", ...s });
    if (g.pad) pads.push(g.pad);
    // Two benches three metres apart on a green look at each other, as the ones before the almshouses do.
    if (g.pair) {
      const [a, b] = g.pair.map(seat), f = bearing([a.x, a.y], [b.x, b.y]), rad = (f * Math.PI) / 180, m = [(a.x + b.x) / 2, (a.y + b.y) / 2], at = (u, v) => [round(m[0] + Math.sin(rad) * u + Math.cos(rad) * v), round(m[1] + Math.cos(rad) * u - Math.sin(rad) * v)];
      a.f = round(f); b.f = round((f + 180) % 360);
      pads.push([at(-2.3, -1.4), at(2.3, -1.4), at(2.3, 1.4), at(-2.3, 1.4)]);
    }
    if (g.edge === "brick") {
      beds.push({ p: g.p, h: BRICK });
      // The soil is raised too, clear of the wall, and whatever leans over it stays where it was.
      const ring = inset(g.p, 1.0), lift = Math.round((BRICK - 0.06) / 0.05), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (inside([x + 0.5, y + 0.5], ring)) { const i = (h - 1 - y) * w + x; ground[i] += lift; above[i] = above[i] > 10 ? above[i] - Math.round(lift / 2) : 0; if (under[i] > 3) under[i] -= Math.round(lift / 5); }
    } else {
      // Nobody has recorded where the ways in are. A green with benches must have one, and the end nearest them is likely.
      const own = scene.seats.filter((s) => inside([s.x, s.y], g.p)), centre = middle(g.p);
      const ends = g.p.slice(0, -1).map((a, i) => [a, g.p[i + 1]]).sort((p, q) => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) - Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1])).slice(0, 2).map(middle), to = own.length ? middle(own.map((s) => [s.x, s.y])) : centre;
      const door = own.length ? ends.sort((p, q) => Math.hypot(p[0] - to[0], p[1] - to[1]) - Math.hypot(q[0] - to[0], q[1] - to[1]))[0] : null;
      // Where the railing by the kerb is mapped, the green has no other on that side.
      const line = g.fence && fences.get(g.fence), sides = railing(inset(g.p, 0.2), door).flatMap((p) => { if (!line) return [p]; const runs = [[]]; for (let i = 0; i + 1 < p.length; i++) { const [x, y] = middle([p[i], p[i + 1]]); if (Math.min(...line.slice(1).map((b, k) => off([x, y], line[k], b))) < 6) { if (runs.at(-1).length) runs.push([]); } else { if (!runs.at(-1).length) runs.at(-1).push(p[i]); runs.at(-1).push(p[i + 1]); } } return runs.filter((r) => r.length); });
      for (const p of sides) rails.push({ k: "rail", h: RAIL, p: p.map((q) => q.map(round)), ...(g.why === "guess" ? { guess: 1 } : {}) });
    }
  }
  for (const id of new Set(mine.map((g) => g.fence).filter(Boolean))) rails.push({ k: "rail", h: RAIL, p: fences.get(id) });
  for (const id of GUARDS) rails.push({ k: "guard", h: GUARD, p: fences.get(id) });
  // Trunks where they are mapped, in place of the scan's guesses under the same crown.
  const planted = all((t) => t.natural === "tree").map((e) => e.p[0]), kept = [];
  for (const [x, y] of planted) {
    const i = (h - 1 - Math.floor(y)) * w + Math.floor(x), mates = scene.trees.filter(([u, v]) => Math.hypot(u + 0.5 - x, v + 0.5 - y) < 4.5), top = under[i] ? above[i] / 10 : 0;
    if (top < 2.5 && !mates.length) continue; // felled since, or planted since
    kept.push([round(x - 0.5), round(y - 0.5), Math.max(top, ...mates.map((t) => t[2])), Math.max(2, ...mates.map((t) => t[3])), 1]);
  }
  scene.trees = [...scene.trees.filter(([u, v]) => !planted.some(([x, y]) => Math.hypot(u + 0.5 - x, v + 0.5 - y) < 4.5)), ...kept];
  const homes = scene.buildings.find((b) => inside(ALMSHOUSES.at, b.p));
  homes.t = "house"; homes.brick = 1; delete homes.s;
  pigeons(scene);
  scene.walls = [ALMSHOUSES.wall, ALMSHOUSES.rest];
  scene.rails = rails;
  scene.beds = beds;
  scene.pads = pads;
  scene.flowers = all((t) => t.landuse === "flowerbed").map((e) => e.p);
  scene.lamps = all((t) => t.highway === "street_lamp").map((e) => e.p[0]);
  return { rails: rails.length, metres: Math.round(rails.reduce((s, r) => s + r.p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - r.p[i][0], q[1] - r.p[i][1]), 0), 0)), beds: beds.length, trees: kept.length, of: planted.length, lamps: scene.lamps.length, flowers: scene.flowers.length };
}
