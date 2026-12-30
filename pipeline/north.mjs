// What stands between y 1050 and 1300 that a table of shops cannot describe. The map has the outlines and the scan the
// heights; shapes, colours and what the map leaves out are from first-hand photographs, December 2026. Places were
// worked out from pictures of the same thing taken from different sides. site/src/draw/north.js draws it.
import { shops } from "./shops.mjs";

const round = (v) => Math.round(v * 100) / 100;
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/**
 * Three towers of flats, one shape put down three times 62 m apart: two bowed slabs back to back with the lifts between
 * them. The map has them traced from their roofs in a picture taken at a slant, `move` metres from where the scan has
 * them. `h` is up to the roof and `cap` to the top of the drum in the middle.
 */
const TOWERS = { at: [[1030, 1173], [1040.6, 1234.3], [1051.6, 1295.8]], move: [-2.6, -0.35], h: 49.4, cap: 52.3, masts: [0, 1, 2] };

/**
 * The petrol station. The roof over the pumps stands on two rows of columns, `lo` to `hi` metres up, with a name at the
 * south end of the side to the road. There is a low wall along the footway between the ways in and out, a tall one on the
 * north side, and the shop at the back.
 */
const FUEL = {
  canopy: { p: [[960.2, 1068.4], [976.6, 1067.4], [977.6, 1084.6], [961.2, 1086]], lo: 4.9, hi: 6 }, says: "OSSO", pumps: "SINERGY",
  columns: [[965.3, 1080.9], [972.8, 1080.4], [964.7, 1072.5], [972.2, 1072]], kerb: [[963.9, 1085], [963, 1068.8]], tall: [[985.6, 1090.4], [963.9, 1093.6]], totem: [961.4, 1066.2],
};
const SHOP = [995, 1080], FRONT = [987.95, 1090, 986.75, 1076.8], BESIDE = [980, 1060], WHITE = "#f3efe4";
/** Signs over the shop, as in shops.mjs, each on a `part` of the wall. */
const SHOPS = [
  { at: SHOP, part: [0, 0.2], trade: "sandwiches", known: "photo", sign: { on: "#6b1f33", says: [["FRET A MANGLER", WHITE]] }, front: "#3d434a", open: "glass", panes: 2, door: 9, sill: 0.6 },
  { at: SHOP, part: [0.2, 0.42], trade: "sandwiches", known: "photo", sign: { on: "#2f8a44", says: [["SUB", "#f4cf3a"], ["AWAY", WHITE]] }, front: "#3d434a", open: "glass", panes: 2, door: 9, sill: 0.6, goods: ["#6fb84f", "#e8c23a", "#c94c3c"] },
  { at: SHOP, part: [0.42, 0.6], trade: "coffee", known: "photo", sign: { on: "#cbb58e", says: [["COFFEE", "#4a3426"]] }, front: "#3d434a", open: "glass", panes: 2, door: 1, sill: 0.3 },
  { at: SHOP, part: [0.6, 1], trade: "groceries", known: "photo", sign: { on: "#3f9a4a", says: [["LUNDIS", WHITE, 1.2]] }, front: "#3d434a", piers: "#4fae5c", open: "glass", panes: 4, door: 1, sill: 0.4, goods: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441"] },
];
/** What is sold round the back, on boards at the road end of the long wall to the south of the pumps. */
const BOARDS = [["#3f8fd0", "CAR WASH"], ["#5aa7dc", "JET WASH"], ["#7a2438", "FRET A MANGLER"], ["#4f7a3a", "SUBAWAY"], ["#3a2f52", "OFF LICENCE"]];

/** The telephone box, which has a grey cabinet against its south side, and looks at the footway with its back to the road. */
const PHONE = { x: 969.97, y: 1252.67, f: 284 }, CABINET = { x: 969.68, y: 1251.99, f: 194 }, PLATE = { x: 969.12, y: 1252.95, f: 284 };

/** The blocks of flats behind the footway: `eave` metres of brown brick, and what is on the walls that are seen. */
const FLATS = { at: [984, 1105], h: 14, wing: 17 };

/** The middle of the road, and how wide it is from there on. The map has two lanes, and there are four with a strip between them. */
const ROAD = [[950.6, 1055], [952.2, 1071.2], [956.3, 1099.9], [960.8, 1129.1], [964.8, 1151.9], [968.8, 1175.6], [973.2, 1201.6], [985, 1270.6], [988.5, 1291.7], [990.9, 1306]], WIDE = [[1055, 13.5], [1175, 15]];
/**
 * What the scan has between the fronts on the west side and the back of the far footway is the traffic and the crowd of one
 * morning, so it is taken out, `CLEAR` metres to either side of the road. The trees are put back, as [x, y, height, height
 * of the lowest branches, spread, kind], with the kinds of greens.mjs and two more: 8 a plane whose trunk has swollen, 9 a cedar.
 */
const CLEAR = [-27, 12.5], TREES = [
  [939.5, 1073.5, 9, 2.4, 3.6, 0], [946.4, 1094.8, 11, 2.8, 4.6, 0], [942.4, 1098.3, 7, 2.2, 2.6, 0],
  [943.4, 1108.8, 6, 2, 2.8, 0], [944.4, 1122, 9.5, 1.7, 4.3, 1], [948.7, 1118.5, 12.5, 3.6, 3.8, 2],
  [952, 1144.2, 14, 3.4, 6.4, 0], [946.8, 1146.5, 5.5, 1.9, 2.6, 0], [948, 1150, 5.5, 1.9, 2.8, 0], [950.4, 1136.2, 6, 2, 2.4, 0],
  [955.2, 1181.3, 14, 3.6, 6, 8], [952.8, 1168.5, 6.5, 2.2, 2.6, 0], [958.9, 1201.8, 7, 2.2, 3, 0], [963.9, 1221, 4.9, 1.7, 2.1, 0],
  [965.7, 1229.5, 11, 3, 4.2, 0], [967.4, 1245.2, 14.5, 4.2, 6.6, 8], [956.5, 1262, 8.5, 2, 3, 5],
];
/** Trees across the road, beyond what is cleared, that keep their leaves; the rest there are bare. */
const GREEN = [[994.5, 1212.6, 9, 0.8, 2.7, 1], [994.5, 1207.4, 9, 0.8, 2.7, 1], [986.5, 1151.2, 14, 1.4, 6.5, 9], [984, 1160.4, 8, 0.6, 2.7, 1]], SAPLINGS = [[945.9, 1081.3]];
/** Bus shelters, by the middle of each, looking at the road. */
const SHELTERS = [{ x: 964.15, y: 1217, f: 99.5 }, { x: 940.5, y: 1040.4, f: 94 }];
/** How deep the leaves lie on a green at the end of the year, from 0 to 1, by its way in greens.mjs. */
const LEAVES = { 753958764: 0.95, 753958763: 0.2, 753958762: 0.45, 753958761: 0.6, 580349399: 0.12, 580349398: 0.12 };
/** Hedges cut square, as [x0, y0, x1, y1, height]. */
const HEDGES = [[997, 1224.6, 999, 1230, 1.7], [997, 1218.4, 999, 1224, 1.6]];

/** The heights of a cell are changed through this, so that the shade is worked out from what is drawn. */
const planes = ({ w, h, above, under }) => ({
  each([x0, y0, x1, y1], change) {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x1); x++) {
      const i = (h - 1 - y) * w + x, to = change([x + 0.5, y + 0.5], above[i] / 10, under[i] / 4);
      if (to) { above[i] = Math.round(to[0] * 10); under[i] = Math.round((to[1] ?? 0) * 4); }
    }
  },
});
const about = (p, by) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs) - by, Math.min(...ys) - by, Math.max(...xs) + by, Math.max(...ys) + by]; };
const beside = ([x, y], p) => Math.min(...p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

/** Adds all of it to a cut of the map, and puts what the scan has right. */
export function landmarks(cut) {
  const { scene } = cut, { each } = planes(cut), at = (point) => { const house = scene.buildings.find((b) => inside(point, b.p)); if (!house) throw new Error(`No building at ${point}`); return house; };
  const out = (scene.north = {});

  const towers = TOWERS.at.map(at), first = towers[0].p, corner = (p) => p.reduce((a, q) => (q[1] < a[1] ? q : a));
  out.towers = { ring: first.map(([x, y]) => [round(x + TOWERS.move[0]), round(y + TOWERS.move[1])]), h: TOWERS.h, cap: TOWERS.cap, at: towers.map((t, i) => { const [a, b] = [corner(t.p), corner(first)]; return { by: [round(a[0] - b[0]), round(a[1] - b[1])], z: t.z, mast: TOWERS.masts[i] }; }) };
  towers.forEach((tower, i) => {
    const p = out.towers.ring.map(([x, y]) => [round(x + out.towers.at[i].by[0]), round(y + out.towers.at[i].by[1])]);
    Object.assign(tower, { p, h: TOWERS.h, own: 1 });
    // The balconies came out of the scan as leaves, and the trees guessed from those stood against the walls.
    each(about(p, 7), (q, top, leaf) => (inside(q, p) ? [Math.max(TOWERS.h, leaf ? 0 : top)] : beside(q, p) < 7 && top > (leaf ? 11 : 6) ? [0] : null));
    scene.trees = scene.trees.filter(([x, y, tall]) => tall < 20 || (!inside([x + 0.5, y + 0.5], p) && beside([x + 0.5, y + 0.5], p) > 7));
  });

  for (const point of [[968, 1078], SHOP, BESIDE, FLATS.at]) at(point).own = 1;
  const road = (point) => { const { p, z } = at(point); return { p, z }; };
  out.fuel = { ...FUEL, z: at([968, 1078]).z, shop: { ...road(SHOP), h: 4.4 }, wall: { ...road(BESIDE), h: 6.1 }, boards: BOARDS };
  out.flats = { ...road(FLATS.at), h: FLATS.h, wing: FLATS.wing };
  out.phone = { box: PHONE, cabinet: CABINET, plate: PLATE };
  out.road = { p: ROAD, wide: WIDE };
  out.shelters = SHELTERS;
  scene.halts = SHELTERS.map(({ x, y }) => [x, y]);
  const from = scene.shops.length;
  shops(scene, SHOPS);
  for (const s of scene.shops.slice(from)) if (s.part) { const [ax, ay, bx, by] = FRONT, on = (u) => [round(ax + (bx - ax) * u), round(ay + (by - ay) * u)]; s.wall = [...on(s.part[0]), ...on(s.part[1])]; delete s.part; }
  const off = ([x, y]) => { let best = Infinity, side = 0; for (let i = 0; i + 1 < ROAD.length; i++) { const [ax, ay] = ROAD[i], [bx, by] = ROAD[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y); if (d < best) [best, side] = [d, Math.sign((x - ax) * dy - (y - ay) * dx)]; } return best * side; };
  const cleared = (q) => { const d = off(q); return q[1] > 1066 && q[1] < 1300 && d > CLEAR[0] && d < CLEAR[1]; }, houses = scene.buildings.filter((b) => b.p.some(([x, y]) => x > 900 && x < 1030 && y > 1040 && y < 1330));
  each([900, 1060, 1010, 1300], (q, top) => (top && cleared(q) && !houses.some((b) => inside(q, b.p) || beside(q, b.p) < 0.8) ? [0] : null));
  const lawn = scene.courses.find((c) => c.way === 584182703).p;
  each([924, 1022, 950, 1064], (q, top, leaf) => (top && !leaf && inside(q, lawn) ? [0] : null));
  // The great plane by the side road stands two metres north of where it is mapped.
  for (const t of scene.trees) if (Math.hypot(t[0] - 935.2, t[1] - 1052.7) < 2) [t[0], t[1], t[5]] = [935.8, 1054.2, 2];
  scene.trees = scene.trees.filter(([x, y]) => !cleared([x + 0.5, y + 0.5]) && !GREEN.some(([u, v, , , wide]) => Math.hypot(x + 0.5 - u, y + 0.5 - v) < wide * 0.7));
  for (const [x, y, top, foot, wide, kind] of [...TREES, ...GREEN]) {
    scene.trees.push([round(x - 0.5), round(y - 0.5), top, wide, 1, kind]);
    each([x - wide, y - wide, x + wide + 1, y + wide + 1], (q, was, leaf) => { const d = Math.hypot(q[0] - x, q[1] - y) / wide, high = top - d * d * Math.min(top - foot - 1, wide * (kind === 1 ? 0.9 : 0.55)); return d < 1 && !(leaf && was > high) && !houses.some((b) => inside(q, b.p)) ? [high, Math.min(high - 0.8, foot + d * (kind === 1 ? 0.2 : 1.2))] : null; });
  }
  for (const [x0, y0, x1, y1, high] of HEDGES) each([x0, y0, x1, y1], () => [high]);
  scene.saplings.push(...SAPLINGS);
  scene.litter = [...(scene.litter ?? []), ...scene.courses.filter((c) => LEAVES[c.way]).map(({ way, p }) => ({ p, deep: LEAVES[way] }))];
  for (const c of scene.courses) delete c.way;
  for (const l of scene.lines) if (l.main && l.w > 9 && l.p.every(([, y]) => y > 1062)) for (const [y, w] of WIDE) if (l.p[0][1] >= y || l.p.at(-1)[1] >= y) l.w = w;
  // Trees that nobody has looked at are bare in winter here: there are few evergreens, and the photographs have them all.
  for (const t of scene.trees) if (t[1] > 1050 && t[0] > 890) { t[4] ??= 0; t[5] ??= 0; }
  return { towers: towers.length, shops: scene.shops.length - from };
}
