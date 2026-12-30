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
 * and `why` how that is known: "photo", "scan", "map", or "guess" where it is only what the neighbours have. `p` is an
 * outline to use where the photographs have it otherwise than the map.
 *
 * `ways` are the ways through a railing. `side` is the side it is on, by the compass; `at` how far along that side, from 0 to
 * 1 going anticlockwise; `kind` a "gate" of `leaves` one or two, standing `open` by so many degrees, or a "gap" between two
 * taller posts; `wide` its metres, WAY_IN unless given; and `why` as above. Nobody has recorded any of them, so each is a
 * provisional guess, at the end nearest the benches. A green with benches needs one that is not shut.
 *
 * `bays` are paved bays let into the grass from the footway, each with its gate, its bin and two benches face to face. One
 * is laid out from its line here: `side` as above, `pair` the benches, the first of them looking north or east, `by` a
 * point beside its middle (else `at`, as above, or the middle of the pair as mapped), and `bin` which bench has it by its
 * end, or `beside` metres from the railing and from the middle. BAY has the measurements, any of which a line may change.
 * `rows` are benches side by side with a bin between them, or `beside` metres to their right, the middle of them `by` a
 * point and looking `f`, on brick if `patch`. `course` is a line of brick under the railing. `walk` is a path of red brick, `shrubs` and
 * `sapling` are planted, `spots` are benches on their own, `bin` a bin by one, and `lamps` are ones the map has not got, with the
 * way they lean. The numbers of the seats stay as they were, whatever moves.
 */
const WALK = "first-hand photographs, December 2026";
export const GREENS = [
  // Round the telephone box, which has its back to the road.
  { way: 753958764, edge: "rail", why: "photo", source: WALK, course: 1, p: [[961.2, 1225.8], [967.1, 1224.6], [976.9, 1283.7], [974.8, 1284.1], [961.2, 1225.8]],
    bays: [{ side: "west", by: [967.4, 1253.1], pair: [4000000000022, 4000000000023], near: "on Lewisham High Street by the telephone box", wide: 7.4, deep: 4.2, apart: 5.2, off: 1.75, gate: { up: 0.5, open: 82 }, bin: 0, beside: [0.45, 2.45], why: "photo" }],
    rows: [{ by: [964.5, 1224.6], f: 189, pair: [4000000000024], apart: 0, bin: true, beside: 1.75, near: "on Lewisham High Street by the bus shelter", why: "photo" }] },
  // The benches on either side of the shelter have their backs to a railing: two on this green's, one on the next one's.
  { way: 753958763, edge: "rail", why: "photo", source: WALK, course: 1, p: [[956.2, 1194.6], [959.4, 1194.7], [962.4, 1196], [964.3, 1198.8], [967.3, 1212.1], [962.4, 1213.1], [961.1, 1213], [960.1, 1212.3], [959.5, 1211.2], [956.2, 1194.6]],
    rows: [{ by: [963.6, 1213.4], f: 9, pair: [4000000000032, 4000000000033], apart: 2.3, bin: true, beside: 2.75, near: "on Lewisham High Street by the bus shelter", why: "photo" }] },
  { way: 753958762, edge: "rail", why: "photo", source: WALK, course: 1, bays: [{ side: "west", pair: [11388830291, 11388830292], bin: 0, why: "photo" }] },
  { way: 753958761, edge: "rail", why: "photo", source: WALK, course: 1, bays: [{ side: "west", by: [945.4, 1137.4], pair: [4000000000030, 4000000000031], bin: 0, why: "photo" }] },
  { way: 580349399, edge: "rail", why: "photo", source: WALK, course: 1, bays: [{ side: "west", pair: [11388830294, 11388830293], bin: 0, why: "photo" }] },
  { way: 580349398, edge: "rail", why: "photo", source: WALK, course: 1, bays: [{ side: "west", pair: [11388830295, 11388830296], bin: 0, gate: { hinge: 1 }, why: "photo" }] },
  { way: 584182703, edge: "rail", why: "photo", source: WALK, course: 1, add: [{ id: 5000000000010, x: 940, y: 1033, f: 94, near: "on Lewisham High Street by Albacore Crescent" }],
    ways: [{ side: "west", by: [931.6, 1045], kind: "gate", leaves: 1, open: 88, hinge: 1, wide: 1.4, why: "photo" }], rows: [{ by: [939.25, 1033.9], f: 94, pair: [4000000000025, 5000000000010], apart: 2.05, near: "on Lewisham High Street by Albacore Crescent", why: "photo" }],
    spots: [{ id: 4000000000019, x: 939.5, y: 1037.4, f: 94, near: "on Lewisham High Street by Albacore Crescent" }] },
  // The bay by the gate, and one bench at the foot of the big evergreen.
  { way: 580349397, edge: "rail", why: "photo", source: WALK, bays: [{ side: "west", by: [929, 1009.8], pair: [4000000000020, 4000000000021], bin: 0, why: "photo" }],
    ways: [{ side: "west", by: [925.4, 1002.4], kind: "gap", why: "guess" }], walk: { wide: 1.2, p: [[925.2, 1002.5], [932, 1002.1]] },
    spots: [{ id: 4000000000018, x: 932.7, y: 999.7, f: 0 }], bin: [930.95, 999.6, 0], lamps: [[926.3, 1015.7, 270]] },
  // The pigeons' green, which has a winding path in place of a bay.
  { way: 580349396, edge: "rail", why: "photo", source: WALK, add: [{ id: 5000000000002, x: 926, y: 978, f: 90, near: "on Lewisham High Street by Roxley Road" }, { id: 5000000000003, x: 926, y: 975, f: 90, near: "on Lewisham High Street by Roxley Road" }],
    ways: [{ side: "west", by: [921.5, 943.9], kind: "gate", leaves: 1, open: 75, hinge: 1, wide: 1.5, why: "photo" }, { side: "north", by: [927.2, 983], kind: "gap", why: "guess" }],
    walk: { wide: 1.7, p: [[927.2, 983.4], [927.1, 976], [927.6, 966], [927.1, 958], [927, 952.4], [927.4, 948.8], [926.2, 946], [923.9, 944.5], [921.1, 943.9]] },
    rows: [{ by: [925.8, 976.5], f: 90, pair: [5000000000002, 5000000000003], bin: true, patch: true, why: "photo" }, { by: [925.6, 952.4], f: 90, pair: [4000000000017, 4000000000016], bin: true, patch: true, why: "photo" }],
    shrubs: [[929.8, 950.6], [931, 951.8], [930.9, 953], [930.6, 967.2], [930.4, 970.6]], sapling: [922.5, 948.3], lamps: [[917.9, 980.5, 90]] },
  // Before the almshouses.
  { way: 580349394, edge: "rail", why: "photo", source: "Commons 9178131632, 2013; Geograph 7456130, 2023", add: [{ id: 5000000000000, x: 923.4, y: 914.2, f: 0, near: "in front of the almshouses" }, { id: 5000000000001, x: 923.4, y: 917, f: 180, near: "in front of the almshouses" }], bays: [{ side: "west", pair: [5000000000000, 5000000000001], bin: 0, why: "photo" }] },
  // Three alike, with traffic going through between them.
  { way: 580349393, edge: "rail", why: "photo", source: WALK, bays: [{ side: "west", by: [923, 887.5], pair: [4000000000014, 4000000000015], bin: 0, why: "photo" }] },
  { way: 580349390, edge: "rail", why: "photo", source: WALK, bays: [{ side: "west", by: [923, 860.6], pair: [4000000000012, 4000000000013], bin: 0, why: "photo" }], lamps: [[922.6, 867.6, 270], [922.2, 877, 270]] },
  { way: 580349391, edge: "rail", why: "photo", source: WALK, bays: [{ side: "west", by: [923, 839], pair: [4000000000011, 4000000000010], bin: 0, tin: 1.45, why: "photo" }], lamps: [[923.4, 846, 270]] },
  { way: 580976326, edge: "brick", why: "photo", source: "Geograph 349178, 2007" },
  { way: 580349388, edge: "rail", why: "photo", source: "Geograph 349178, 2007" },
  { way: 580976325, edge: "brick", why: "photo", source: "Geograph 349178, 2007" },
  // The scan has a flat top half a metre up here, two metres west of the mapped shape.
  { way: 580976324, edge: "brick", why: "scan", source: "Environment Agency LIDAR", move: [-2, 0] },
  { way: 580325248, edge: "rail", why: "guess" },
  { way: 580349387, edge: "rail", why: "guess", bays: [{ side: "east", at: 0.5, pair: [4000000000001, 4000000000000], bin: 0, why: "guess" }] },
  { way: 580349386, edge: "rail", why: "guess", bays: [{ side: "east", at: 0.5, pair: [4000000000008, 4000000000009], bin: 0, why: "guess" }] },
  { way: 580349385, edge: "rail", why: "guess", bays: [{ side: "east", at: 0.7, pair: [4000000000006, 4000000000007], bin: 0, why: "guess" }] },
  { way: 580349384, edge: "rail", why: "photo", source: "OpenStreetMap way 767079331; Geograph 3850906, 2014", fence: 767079331 },
  { way: 580333632, edge: "rail", why: "photo", source: "OpenStreetMap way 767079331; Geograph 3850906, 2014", fence: 767079331 },
  { way: 580333630, edge: "rail", why: "photo", source: "Geograph 4209050, 2014" },
  { way: 770837139, edge: "rail", why: "guess" },
  { way: 580333631, edge: "rail", why: "guess" },
];
/** Where the pigeons live: the green and the roof that hold these points, and where on the green somebody puts seed down. */
export const PIGEONS = { green: { at: [927, 962], feed: [930, 945] }, roof: { at: [913.5, 1028] } };
// The house under them: two storeys of red brick with a wing at each end and a hipped roof, and something lower behind it.
// The footprint and the scan say where it is and how high, and photographs what shape. See sim/roofs.js.
const HIPPED = { a: [916.9, 1019.5], b: [918.8, 1037], deep: 8.6, wing: 5.6, out: 0.6, eave: 6.2, ridge: 9.1 }, BEHIND = 4.4;
const RAIL = 0.95, BRICK = 0.45, GUARD = 1.05, WAY_IN = 1.7; // metres
/** Measured in the photographs from the height of the railing: the paving, how far the benches are from each other and from the railing, how far the bin is from the middle, and the gate, `up` from the middle towards the second bench. */
const BAY = { wide: 4.7, deep: 4.5, apart: 3.2, off: 2.6, tin: 0.55, gate: { kind: "gate", leaves: 1, open: 74, wide: 1.35, up: 0.72 } }, ROW = { apart: 3.1 };
/**
 * The stretch in the photographs and every tree on its greens, as [x, y, kind, spread, height]: 1 an evergreen, 2 a plane,
 * 3 many stems leaning over the paving, 4 one hung with pods, 5 a young one like a vase, 6 a lime with burrs up its trunk,
 * 7 an old one with a swollen foot, 10 the same with pale bark, 0 any other. They stand where the photographs have the trunks, which the scan can only
 * guess at from the crowns, and are as high as the scan has the crown above them unless a height is given.
 */
const SEEN = [915, 820, 945, 1050], TREES = [
  [935.5, 1017.3, 4, 6.5, 15], [934.9, 1007.4, 2, 5, 11], [929, 1006.9, 3, 5.5, 8], [932.9, 997, 1, 8.2, 14.6], [930.2, 981.2, 2, 3.6, 10],
  [925.4, 981.3, 10, 8, 14], [922.9, 967.5, 0, 4, 6.5], [933.9, 973.6, 2, 3.8], [933.9, 965.9, 0, 4], [933.9, 957.3, 0, 3, 6.5], [922.3, 952.3, 5, 3.4, 5.8], [933.8, 946, 4, 6.5],
  [932, 923, 4, 4.5], [925.5, 926, 0, 4], [933.4, 910, 7, 6.5], [932.4, 893.6, 2, 3, 9], [932.6, 883.4, 2, 10],
  [932.3, 869, 6, 5.5], [932.3, 857, 6, 5.5], [932.4, 846, 6, 5.5], [932.2, 834.3, 6, 5.5],
];
/** The footways along that stretch, which the photographs show without a tree or a bush. The scan has the vans and the stalls of one morning on them. */
const FOOTWAYS = [[944, 822, 963, 1060, true], [894, 822, 918, 1062, true], [918, 822, 921.4, 1062, false], [921, 985, 925, 1030, false]];
/** Nothing solid stands on the greens along there but what is drawn, so whatever else the scan has was somebody passing. */
const TIDY = [918, 822, 936, 1030];
/** Where the crowns start well above anybody's head, as [x, y, x, y, metres]. What the scan has under that is vans, stalls and a branch or two. */
const LIFTED = [[915, 822, 945, 876, 5], [915, 876, 945, 1062, 3]];
/** Trees planted since the scan, as [x, y, height, clear height, spread]. Their shade goes in with them. */
const GROWN = [[935.5, 1017.3, 15, 4, 6.3], [922.3, 952.3, 6.6, 2.6, 3.3]];
/**
 * A crown that is not a ball but a heap of masses of leaves, each [x, y, height of its middle, radius], on a trunk that leans
 * `lean` metres by the time it divides at `fork`. The first of them have limbs going up into them. Their shade is that of the masses.
 */
const HEAPS = [{ at: [932.9, 997], fork: 3.4, lean: [0.95, -0.8], limbs: 12, masses: [
  [932.8, 994, 11, 3.6], [929.9, 991.2, 9.9, 3.1], [935, 990.7, 9.6, 3], [936.4, 995.6, 9.4, 3], [930.4, 997.7, 9.6, 3], [933.7, 998.9, 8.8, 2.8], [938.1, 992.6, 6.9, 2.5], [938.4, 997.9, 6.3, 2.5], [927.2, 992.2, 6.8, 2.6], [927.5, 997, 6.6, 2.6], [929.2, 987.7, 7, 2.7], [933.4, 987.1, 6.8, 2.6],
  [935.2, 1001.4, 5, 2.1], [930.6, 1000.8, 4.7, 2], [933, 1000.4, 5.4, 1.7], [937.3, 989.6, 5.3, 2], [940, 995.6, 4.9, 1.6], [936.9, 1000.6, 3.8, 1.4], [931.4, 1002.3, 3.9, 1.4], [927.7, 999.6, 4.1, 1.5], [939.7, 999.2, 4, 1.3], [926.2, 994.7, 4.1, 1.5], [935.3, 986.9, 4.2, 1.6], [939.2, 991.6, 4.2, 1.5]] }];
const GUARDS = [767079328, 767079329, 767079330, 767079332, 767079333]; // pedestrian barrier at the Brownhill Road lights

// Thackeray's Almshouses, behind the railings: homes of yellow brick, with a garden wall and a gate in the middle of it.
// The scan has the wall and the photographs say how high it is, and that the south end of it is low and painted white.
const ALMSHOUSES = { at: [905.5, 915.9], walls: [
  { h: 1, on: "#e9e7e0", p: [[909.6, 902.8], [912.6, 903], [912.6, 906.8]] }, { h: 1.6, on: "#b09468", p: [[912.6, 907.2], [912.6, 916.3]] }, { h: 1.6, on: "#b09468", p: [[912.6, 917.5], [912.6, 929.2], [909.4, 929.2]] }] };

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
const SIDES = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0] };
/** A ring of railing going anticlockwise, cut open at each of its `ways`: what is left of it, and what stands in the gaps. */
export function railing(ring, ways) {
  const edges = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }), on = ({ a, d }, u) => [a[0] + d[0] * u, a[1] + d[1] * u];
  const cuts = ways.map((way) => {
    const { side, at, wide = WAY_IN } = way, [x, y] = SIDES[side], faces = ({ d }) => d[1] * x - d[0] * y;
    const fit = edges.filter((e) => e.l > wide + 0.6 && faces(e) > 0.7), along = ({ a, d }) => (way.by ? (way.by[0] - a[0]) * d[0] + (way.by[1] - a[1]) * d[1] : 0);
    // On the longest edge of that side, or on the one that has the point it is to be `by`.
    const edge = way.by ? fit.sort((p, q) => Math.max(-along(p), along(p) - p.l) - Math.max(-along(q), along(q) - q.l))[0] : fit.sort((p, q) => q.l - p.l)[0];
    if (!edge) throw new Error(`No room for a way in on the ${side} side`);
    return { way, i: edges.indexOf(edge), edge, wide, u: Math.max(0.3, Math.min(edge.l - wide - 0.3, (way.by ? along(edge) : edge.l * at) - wide / 2)) };
  }).sort((p, q) => p.i - q.i || p.u - q.u);
  if (!cuts.length) return { lines: [[...ring, ring[0]]], gates: [] };
  const lines = cuts.map((c, n) => {
    const next = cuts[(n + 1) % cuts.length], line = [on(c.edge, c.u + c.wide)], turns = next.i === c.i && next.u > c.u ? 0 : (next.i - c.i + ring.length) % ring.length || ring.length;
    for (let k = 1; k <= turns; k++) line.push(ring[(c.i + k) % ring.length]);
    return [...line, on(next.edge, next.u)];
  });
  const gates = cuts.map(({ way, edge, u, wide }) => {
    const p = [on(edge, u), on(edge, u + wide)], [dx, dy] = edge.d, mid = on(edge, u + wide / 2), beyond = (by) => [mid[0] - dy * by, mid[1] + dx * by], turn = ((way.open ?? 0) * Math.PI) / 180, long = wide / (way.leaves ?? 1) - 0.1;
    // A leaf hangs from its post and swings into the green.
    const leaf = (from, s) => { const hinge = [from[0] + dx * s * 0.07, from[1] + dy * s * 0.07]; return [hinge, [hinge[0] + (dx * s * Math.cos(turn) - dy * Math.sin(turn)) * long, hinge[1] + (dy * s * Math.cos(turn) + dx * Math.sin(turn)) * long]]; };
    return { k: way.kind, h: RAIL, p, in: beyond(1), out: beyond(-1), leaves: way.kind === "gate" ? [way.hinge ? leaf(p[1], -1) : leaf(p[0], 1), ...(way.leaves === 2 ? [leaf(p[1], -1)] : [])].slice(0, way.leaves) : [], ...(way.kind === "gate" && !(way.open > 60) ? { shut: 1 } : {}), ...(way.why === "guess" ? { guess: 1 } : {}) };
  });
  return { lines, gates };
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
  const rails = [], gates = [], fine = (q) => q.map((v) => Math.round(v * 100) / 100), beds = [], pads = [];
  // The areas already hold these greens as they were mapped, or nearly so; the ones here take their place.
  const mine = GREENS.map((g) => ({ ...g, p: (g.p ?? grass.get(g.way)).map(([x, y]) => [round(x + (g.move?.[0] ?? 0)), round(y + (g.move?.[1] ?? 0))]) }));
  scene.areas = scene.areas.filter((a) => a.k !== "grass" || !mine.some((g) => { const [x, y] = middle(a.p), [u, v] = middle(g.p); return Math.hypot(x - u, y - v) < 7; }));
  const courses = [], edging = [], drifts = [], stubs = [], bricks = [], shrubs = [], saplings = [], lamps = [];
  // A seat is known by its place in the list, so one that is found later goes at the end.
  for (const s of mine.flatMap((g) => g.add ?? []).sort((a, b) => a.id - b.id)) scene.avoid.push(scene.seats.length), scene.seats.push({ kind: "bench", back: true, ...s });
  for (const g of mine) {
    const ring = inset(g.p, 0.2), ways = [...(g.ways ?? [])], sat = (ids) => ids.map(seat);
    for (const { side, at: along, by, bin, beside, near, why, pair, ...own } of g.bays ?? []) {
      const { wide, deep, apart, off: inwards, tin, gate: { up, ...gate } } = { ...BAY, ...own, gate: { ...BAY.gate, ...own.gate } }, [a, b] = sat(pair);
      const point = by ?? (along === undefined ? middle([[a.x, a.y], [b.x, b.y]]) : null), [{ p: [from, to] }] = railing(ring, [{ side, at: along, by: point, kind: "gap", wide: 0.5 }]).gates, l = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], m = middle([from, to]), into = (x, on) => [m[0] - d[1] * x + d[0] * on, m[1] + d[0] * x + d[1] * on];
      // `k` is which way along the railing the first bench is from the middle: behind it, as it looks.
      const f = bearing([0, 0], d), k = Math.cos(((a.f - f) * Math.PI) / 180) > 0 ? -1 : 1;
      ways.push({ hinge: k > 0 ? 0 : 1, ...gate, side, by: into(0, -k * up), why });
      [a, b].forEach((s, i) => { const on = i ? -k : k, [x, y] = into(inwards, (on * apart) / 2); Object.assign(s, { x: round(x), y: round(y), f: round((f + (on > 0 ? 180 : 0)) % 360), make: "plank", ...(near && { near }) }); });
      pads.push([into(-0.2, -wide / 2), into(deep, -wide / 2), into(deep, wide / 2), into(-0.2, wide / 2)].map(fine));
      edging.push([into(0.1, -wide / 2), into(deep, -wide / 2), into(deep, wide / 2), into(0.1, wide / 2)].map(fine));
      stubs.push(fine(into(1.25, -k * 1.45)));
      const [deepIn, upTo] = beside ?? [0.62, tin], [x, y] = fine(into(deepIn, (bin ? -k : k) * upTo));
      scene.bins.push({ k: "liner", x, y, f: round((f + 90) % 360), ...(why === "guess" && { guess: 1 }) });
    }
    for (const { by: [x, y], f, pair, bin, beside = 0, near, patch, why, apart = ROW.apart } of g.rows ?? []) {
      const t = (f * Math.PI) / 180, on = (right, ahead) => [x + Math.cos(t) * right + Math.sin(t) * ahead, y - Math.sin(t) * right + Math.cos(t) * ahead];
      sat(pair).forEach((s, i) => { const [u, v] = on(((i ? 1 : -1) * apart) / 2, 0); Object.assign(s, { x: round(u), y: round(v), f, make: "plank", ...(near && { near }) }); });
      if (bin) { const [u, v] = fine(on(beside, 0.05)); scene.bins.push({ k: "liner", x: u, y: v, f, ...(why === "guess" && { guess: 1 }) }); }
      if (patch) bricks.push({ p: [on(-3, -0.75), on(3.4, -0.75), on(3.4, 1.2), on(-3, 1.2)].map(fine) });
    }
    for (const { id, ...at } of g.spots ?? []) Object.assign(seat(id), at, { make: "plank" });
    if (g.bin) scene.bins.push({ k: "liner", x: g.bin[0], y: g.bin[1], f: g.bin[2] });
    if (g.walk) bricks.push({ p: g.walk.p, w: g.walk.wide });
    shrubs.push(...(g.shrubs ?? []));
    if (g.sapling) saplings.push(g.sapling);
    lamps.push(...(g.lamps ?? []));
    if (g.source === WALK && !g.course) drifts.push(ring.map(fine));
    if (g.course) courses.push({ way: g.way, p: [...ring, ring[0]].map(fine) });
    scene.areas.push({ k: "grass", p: g.p });
    if (g.edge === "brick") {
      beds.push({ p: g.p, h: BRICK });
      // The soil is raised too, clear of the wall, and whatever leans over it stays where it was.
      const ring = inset(g.p, 1.0), lift = Math.round((BRICK - 0.06) / 0.05), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (inside([x + 0.5, y + 0.5], ring)) { const i = (h - 1 - y) * w + x; ground[i] += lift; above[i] = above[i] > 10 ? above[i] - Math.round(lift / 2) : 0; if (under[i] > 3) under[i] -= Math.round(lift / 5); }
    } else {
      const { lines, gates: through } = railing(ring, ways);
      gates.push(...through.map((q) => ({ ...q, p: q.p.map(fine), in: fine(q.in), out: fine(q.out), leaves: q.leaves.map((l) => l.map(fine)) })));
      // Where the railing by the kerb is mapped, the green has no other on that side.
      const line = g.fence && fences.get(g.fence), sides = lines.flatMap((p) => { if (!line) return [p]; const runs = [[]]; for (let i = 0; i + 1 < p.length; i++) { const [x, y] = middle([p[i], p[i + 1]]); if (Math.min(...line.slice(1).map((b, k) => off([x, y], line[k], b))) < 6) { if (runs.at(-1).length) runs.push([]); } else { if (!runs.at(-1).length) runs.at(-1).push(p[i]); runs.at(-1).push(p[i + 1]); } } return runs.filter((r) => r.length); });
      for (const p of sides) rails.push({ k: "rail", h: RAIL, p: p.map(fine), ...(g.why === "guess" ? { guess: 1 } : {}) });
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
  for (const [x0, y0, x1, y1, crowns] of FOOTWAYS) {
    for (let y = y0; y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
      const i = (h - 1 - y) * w + x;
      if ((under[i] ? !crowns : above[i] > 45) || scene.buildings.some((b) => Math.abs(b.p[0][0] - x) < 60 && Math.abs(b.p[0][1] - y) < 60 && [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b1]) => inside([x + a, y + b1], b.p)))) continue;
      above[i] = under[i] = 0;
    }
    if (crowns) scene.trees = scene.trees.filter(([x, y]) => x < x0 || x > x1 || y < y0 || y > y1);
  }
  for (let y = TIDY[1]; y < TIDY[3]; y++) for (let x = TIDY[0]; x < TIDY[2]; x++) { const i = (h - 1 - y) * w + x; if (!under[i]) above[i] = 0; }
  // The palms before the hipped house are drawn as palms.
  for (let y = 1015; y < 1050; y++) for (let x = 922; x < 930; x++) { const i = (h - 1 - y) * w + x; above[i] = under[i] = 0; }
  // Nor is there a bush by the kerb, only lights and lamps.
  for (let y = TIDY[1]; y < SEEN[3]; y++) for (let x = TIDY[2]; x < FOOTWAYS[0][0]; x++) { const i = (h - 1 - y) * w + x; if (above[i] < 45) above[i] = under[i] = 0; }
  for (const [x0, y0, x1, y1, foot] of LIFTED) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (h - 1 - y) * w + x;
    if (under[i] && above[i] < (foot + 1) * 10) above[i] = under[i] = 0;
    else if (under[i]) under[i] = Math.max(under[i], foot * 4);
  }
  for (const [x, y, top, foot, wide] of GROWN) for (let v = Math.floor(y - wide); v <= y + wide; v++) for (let u = Math.floor(x - wide); u <= x + wide; u++) {
    const d = Math.hypot(u + 0.5 - x, v + 0.5 - y) / wide, i = (h - 1 - v) * w + u;
    if (d < 1 && (!under[i] || above[i] < 10 * (top - d * d * wide * 0.5))) above[i] = Math.round(10 * (top - d * d * wide * 0.5)), under[i] = Math.max(1, Math.round(4 * (foot + d)));
  }
  for (const { at: [x, y], masses } of HEAPS) for (let v = Math.floor(y - 14); v <= y + 6; v++) for (let u = Math.floor(x - 10); u <= x + 10; u++) {
    const i = (h - 1 - v) * w + u, over = masses.map(([a, b, z, r]) => [z, r * r - (a - u - 0.5) ** 2 - (b - v - 0.5) ** 2]).filter(([, d]) => d > 0);
    if (over.length) above[i] = Math.round(10 * Math.max(...over.map(([z, d]) => z + Math.sqrt(d)))), under[i] = Math.max(1, Math.round(4 * Math.min(...over.map(([z, d]) => z - Math.sqrt(d)))));
    else if (under[i] && v > 985 && Math.hypot(u - x, v - y) < 12 && v < 1001) above[i] = under[i] = 0;
  }
  scene.heaps = HEAPS;
  // What a tree is comes sixth, where somebody has looked.
  const top = (x, y) => { let best = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) best = Math.max(best, above[(h - 1 - Math.floor(y + v)) * w + Math.floor(x + u)] / 10); return best; };
  scene.trees = scene.trees.filter(([x, y]) => x < SEEN[0] || y < SEEN[1] || x > SEEN[2] || y > SEEN[3]);
  scene.trees.push(...TREES.map(([x, y, kind, spread, high = top(x, y)]) => [round(x - 0.5), round(y - 0.5), Math.max(5, high), spread, 1, kind]));
  const homes = scene.buildings.find((b) => inside(ALMSHOUSES.at, b.p));
  homes.t = "house"; homes.brick = 1; delete homes.s;
  pigeons(scene);
  scene.walls = [...ALMSHOUSES.walls];
  scene.rails = rails;
  scene.gates = gates;
  scene.beds = beds;
  scene.pads = pads;
  scene.edging = edging;
  scene.drifts = drifts;
  Object.assign(scene, { courses, stubs, bricks, shrubs, saplings });
  scene.flowers = all((t) => t.landuse === "flowerbed").map((e) => e.p);
  scene.lamps = [...all((t) => t.highway === "street_lamp").map((e) => e.p[0]), ...lamps];
  return { rails: rails.length, gates: gates.length, metres: Math.round(rails.reduce((s, r) => s + r.p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - r.p[i][0], q[1] - r.p[i][1]), 0), 0)), beds: beds.length, trees: kept.length, of: planted.length, lamps: scene.lamps.length, flowers: scene.flowers.length };
}
