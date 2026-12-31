// Cuts the Catford level out of a rushey-sun checkout. Fields are picked by name, so no inscription, no pub's name and
// no shop's name reaches the site.
import fs from "node:fs";
import path from "node:path";
import { gunzip, unpackRows, unpackPlane, write } from "./pack.mjs";
import { street } from "./street.mjs";
import { shops } from "./shops.mjs";
import { hours } from "./hours.mjs";
import { south as southern } from "./south.mjs";
import { landmarks } from "./north.mjs";
import { between } from "./between.mjs";
import { strolls } from "./strolls.mjs";
import { lived, works } from "./lived.mjs";
import { kerbs } from "./kerbs.mjs";
import { furniture } from "./furniture.mjs";
import { DATA, loadPlace } from "../test/load.mjs";
import { bins } from "./bins.mjs";
import { greens } from "./greens.mjs";

const from = process.argv[2];
if (!from) throw new Error("usage: node pipeline/catford.mjs <rushey-sun>");
const X0 = 1300, Y0 = 350, W = 1050, H = 1620; // the crop, in metres of the source grid
const RIM = 45; // a seat nearer the edge than this would look out of the world

const data = (f) => path.join(from, "site/data", f), scene = JSON.parse(fs.readFileSync(data("scene.json"), "utf8"));
const osm = JSON.parse(fs.readFileSync(path.join(from, "pipeline/raw/osm.json"), "utf8")).elements;
const round = (v) => Math.round(v * 10) / 10, [gx, gy] = scene.geo;
const local = ({ lat, lon }) => { const u = lon - scene.lon, v = lat - scene.lat; return [round(gx[0] * u + gx[1] * v + gx[2] - X0), round(gy[0] * u + gy[1] * v + gy[2] - Y0)]; };
{
  const b = scene.benches[0], [x, y] = local(b);
  if (Math.hypot(x + X0 - b.x, y + Y0 - b.y) > 1) throw new Error("the source's grid is not what this expects");
}
const shift = (p) => p.map(([x, y]) => [round(x - X0), round(y - Y0)]);
const touches = (p, rim = 0) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return Math.max(...xs) > -rim && Math.min(...xs) < W + rim && Math.max(...ys) > -rim && Math.min(...ys) < H + rim; };

/** Distance from a point to a line, and the point on it. */
function toLine([x, y], p) {
  let best = [Infinity, 0, 0];
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(px - x, py - y);
    if (d < best[0]) best = [d, px, py];
  }
  return best;
}

// Roads keep a class and a width, and lose their names once the seats have been placed by them.
const ROADS = { trunk: 9.5, primary: 9, secondary: 7.5, tertiary: 7.5, unclassified: 6.5, residential: 6.5, service: 4 }, ways = osm.filter((e) => e.type === "way" && e.geometry);
const roads = [], lines = [];
for (const e of ways) {
  const t = e.tags ?? {}, p = e.geometry.map(local);
  if (!touches(p, 60) || t.tunnel || t.indoor) continue;
  if (ROADS[t.highway]) {
    // One carriageway of a pair is two lanes, or one.
    const wide = t.oneway === "yes" && t.highway !== "service" ? Math.min(ROADS[t.highway], 3.4 * (+t.lanes || 2)) : Math.max(ROADS[t.highway], 3.2 * (+t.lanes || 0));
    lines.push({ k: t.highway === "service" ? "service" : "road", p, w: wide, ...(["trunk", "primary"].includes(t.highway) ? { main: 1 } : {}), ...(t.oneway === "yes" ? { one: 1 } : {}) });
    if (t.name) roads.push({ name: t.name, class: t.highway, p });
  } else if (t.highway === "pedestrian") { lines.push({ k: "plaza", p, w: 8, ...(t.area === "yes" ? { area: 1 } : {}) }); if (t.name) roads.push({ name: t.name, class: "pedestrian", p }); }
  else if (["footway", "path", "cycleway", "track"].includes(t.highway) && t.footway !== "sidewalk" && t.footway !== "crossing") lines.push({ k: "path", p, w: t.highway === "cycleway" ? 3 : 2.2 });
  else if (t.railway === "rail") lines.push({ k: "rail", p, w: 3.4 });
}

// The bus runs up and down the high street, on the graph of its carriageways.
const links = new Map(), spots = new Map(), twoWay = new Set();
for (const e of ways) {
  const t = e.tags ?? {};
  if (!["trunk", "primary"].includes(t.highway)) continue;
  e.nodes.forEach((n, i) => spots.set(n, local(e.geometry[i])));
  for (let i = 0; i + 1 < e.nodes.length; i++) {
    const add = (a, b) => links.set(a, [...(links.get(a) ?? []), b]);
    add(e.nodes[i], e.nodes[i + 1]);
    if (t.oneway !== "yes") twoWay.add(e.nodes[i]).add(e.nodes[i + 1]);
    if (t.oneway !== "yes") add(e.nodes[i + 1], e.nodes[i]);
  }
}
const named = (name) => ways.filter((e) => e.tags?.name === name && e.tags.highway === "trunk").flatMap((e) => e.nodes);
const south = named("Bromley Road").filter((n) => spots.get(n)?.[1] < 60), north = named("Lewisham High Street").filter((n) => spots.get(n)?.[1] > H - 80);
/** Every four metres along a chain of nodes, on the left where the road is shared, with the corners taken wide. `against` holds the nodes where buses alone come the other way, along the far kerb. */
function lane(nodes, against = new Set()) {
  const raw = nodes.map((n, i) => {
    const [x, y] = spots.get(n), a = spots.get(nodes[Math.max(0, i - 1)]), b = spots.get(nodes[Math.min(nodes.length - 1, i + 1)]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = twoWay.has(n) ? (y > 1055 ? 3.4 : 1.9) : against.has(n) ? 3.1 : 0;
    return [x - ((b[1] - a[1]) / l) * off, y + ((b[0] - a[0]) / l) * off];
  });
  const even = [];
  for (let i = 0, carry = 0; i + 1 < raw.length; i++) {
    const [ax, ay] = raw[i], [bx, by] = raw[i + 1], l = Math.hypot(bx - ax, by - ay);
    for (; carry < l; carry += 4) even.push([ax + ((bx - ax) * carry) / l, ay + ((by - ay) * carry) / l]);
    carry -= l;
  }
  return even.map((_, i) => { const part = even.slice(Math.max(0, i - 3), i + 4); return [round(part.reduce((s, q) => s + q[0], 0) / part.length), round(part.reduce((s, q) => s + q[1], 0) / part.length)]; });
}
function drive(starts, ends) {
  let best = null;
  for (const s of starts) {
    const cost = new Map([[s, 0]]), via = new Map(), open = new Set([s]);
    while (open.size) {
      let at = null;
      for (const n of open) if (at === null || cost.get(n) < cost.get(at)) at = n;
      open.delete(at);
      for (const n of links.get(at) ?? []) {
        const [ax, ay] = spots.get(at), [bx, by] = spots.get(n), c = cost.get(at) + Math.hypot(ax - bx, ay - by);
        if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); via.set(n, at); open.add(n); }
      }
    }
    for (const e of ends) if (cost.has(e) && (!best || cost.get(e) > best.cost)) { const p = [e]; while (via.has(p[0])) p.unshift(via.get(p[0])); if (cost.get(e) < 2600) best = { cost: cost.get(e), p: lane(p) }; }
  }
  return best?.p;
}
const routes = [drive(south, north), drive(north, south)].filter(Boolean);
// Southbound buses go straight on through the middle of Catford, against the rest, over a link of their own, and those for Forest Hill leave and join there.
const against = new Set(ways.filter((e) => e.tags?.["busway:right:oneway"] === "-1").flatMap((e) => e.nodes)), reserved = new Map();
for (const e of ways) if (e.tags?.highway === "service" && e.tags.bus === "designated") e.nodes.forEach((n, i) => { spots.set(n, local(e.geometry[i])); if (i) reserved.set(e.nodes[i - 1], [...(reserved.get(e.nodes[i - 1]) ?? []), n]); });
function shortest(from, to) {
  const cost = new Map([[from, 0]]), via = new Map(), open = new Set([from]);
  while (open.size && !cost.has(to) || open.has(to)) {
    let at = null;
    for (const n of open) if (at === null || cost.get(n) < cost.get(at)) at = n;
    if (at === to) break;
    open.delete(at);
    for (const n of [...(links.get(at) ?? []), ...(reserved.get(at) ?? [])]) { const [ax, ay] = spots.get(at), [bx, by] = spots.get(n), c = cost.get(at) + Math.hypot(ax - bx, ay - by); if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); via.set(n, at); open.add(n); } }
  }
  const p = [to];
  while (via.has(p[0])) p.unshift(via.get(p[0]));
  return p;
}
const closest = (nodes, [x, y]) => nodes.filter((n) => spots.has(n)).sort((a, b) => Math.hypot(spots.get(a)[0] - x, spots.get(a)[1] - y) - Math.hypot(spots.get(b)[0] - x, spots.get(b)[1] - y))[0];
const [up, down] = routes, forest = named("Stanstead Road"), ends = { north: closest(north, down[0]), out: closest(north, up.at(-1)), south: closest(south, down.at(-1)), from: closest(forest, [-127, -76]), to: closest(forest, [-127, -76]) };
const timetable = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "buses.json"), "utf8"));
// The street's lanes are `routes` and then these `lines`: a bus northbound along the whole road shares its lane with the cars.
const buses = {
  date: timetable.date, lines: [lane(shortest(ends.north, ends.south), against), lane(shortest(ends.from, ends.out)), lane(shortest(ends.north, ends.to), against)],
  stops: timetable.stops.map((s) => { const [x, y] = local(s); return { name: s.name, letter: s.letter, x, y }; }),
  routes: timetable.routes.map((r) => ({ ...r, lane: ["75", "185"].includes(r.number) ? 3 + r.way : r.way * 2 })),
};

const HIGH = new Set(["Rushey Green", "Lewisham High Street", "Catford Broadway", "Winslade Way", "Catford Road", "Bromley Road", "Sangley Road"]);
const fronts = roads.filter((r) => HIGH.has(r.name)), side = roads.filter((r) => ["residential", "tertiary", "unclassified"].includes(r.class) && !HIGH.has(r.name));
const cat = scene.labels.find((l) => l.k === "art"), catAt = [round(cat.x - X0), round(cat.y - Y0)];
const nearest = (at, list) => list.map((r) => [toLine(at, r.p)[0], r.name]).sort((a, b) => a[0] - b[0])[0] ?? [Infinity];

function near(b) {
  const at = [b.x - X0, b.y - Y0], [far, corner] = nearest(at, side), [, main] = nearest(at, fronts);
  if (Math.hypot(at[0] - catAt[0], at[1] - catAt[1]) < 45) return "under the cat";
  if (b.g === "Ladywell Fields") {
    return at[1] > 1330 ? "at the top of Ladywell Fields" : at[1] > 1080 ? "in the middle of Ladywell Fields" : "at the bottom of Ladywell Fields";
  }
  const place = b.g ?? main;
  return far < 70 && corner !== place ? `on ${place} by ${corner}` : `on ${place}`;
}
// Benches under something solid, such as the canopy over the shopping street, never see the sun the picture would show.
const high0 = unpackRows(gunzip(data("above.u16.gz")), scene.w, scene.h), leafy = gunzip(data("under.u8.gz"));
const roofed = (b) => { const r = b.kind === "pub" ? 0 : 2; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const i = (scene.h - 1 - Math.floor(b.y + y)) * scene.w + Math.floor(b.x + x); if (!leafy[i] && high0[i] > 250) return true; } return false; };
// Seats where tools/check.mjs found the drawing and the calculation too often at odds about the sun.
const DOUBTED = new Set([5792839170, 7716683551]);
// OpenStreetMap does not say which way this one faces, and the guess had it with its back to the road, looking at an office wall 3 m away.
const FACES_OUT = new Set([9576137971]);
// Mapped by hand beside a green, so they are there, whatever the scan has overhead or the check makes of their branches.
// Postcards and saves know a seat by its place in the list, so these follow the rest; no afternoon opens on one, or the
// openings of days already played would change.
const LATE = [4000000000021, 4000000000023, 4000000000028], late = (id) => LATE.indexOf(id);
const seats = scene.benches.filter((b) => (late(b.id) >= 0 || !roofed(b)) && !DOUBTED.has(b.id) && b.x - X0 >= 180 && b.x - X0 <= W - RIM && b.y - Y0 >= RIM && b.y - Y0 <= H - RIM).sort((a, b) => late(a.id) - late(b.id)).map((b) => ({
  id: b.id, kind: b.kind === "pub" ? (b.where === "out front" ? "front" : "garden") : b.kind, x: round(b.x - X0), y: round(b.y - Y0), f: FACES_OUT.has(b.id) ? round((b.f + 180) % 360) : b.f, back: b.kind === "bench" && b.backrest !== "no", near: near(b),
}));

// A wall is a shopfront when it stands along the high street and faces it.
const shapes = ways.filter((e) => e.tags?.building).map((e) => { const p = e.geometry.map(local); return { x: p.reduce((a, q) => a + q[0], 0) / p.length, y: p.reduce((a, q) => a + q[1], 0) / p.length, t: e.tags }; }).filter((s) => s.x > -60 && s.x < W + 60 && s.y > -60 && s.y < H + 60);
const buildings = scene.buildings.map((b) => ({ p: shift(b.p), h: b.h, z: b.z })).filter((b) => touches(b.p));
for (const b of buildings) {
  const x = b.p.reduce((a, q) => a + q[0], 0) / b.p.length, y = b.p.reduce((a, q) => a + q[1], 0) / b.p.length;
  let area = 0;
  b.p.forEach(([ax, ay], i) => { const [u, v] = b.p[(i + 1) % b.p.length]; area += (ax * v - u * ay) / 2; });
  const is = shapes.map((s) => [Math.hypot(s.x - x, s.y - y), s.t]).sort((p, q) => p[0] - q[0])[0], t = is?.[0] < 4 ? is[1] : {};
  const shop = [];
  b.p.forEach((a, i) => {
    const c = b.p[(i + 1) % b.p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 2.6) return;
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], turn = Math.sign(area) || 1, out = [((c[1] - a[1]) / l) * turn, (-(c[0] - a[0]) / l) * turn];
    for (const r of fronts) {
      const [d, px, py] = toLine(mid, r.p);
      if (d < 24 && ((px - mid[0]) * out[0] + (py - mid[1]) * out[1]) / (d || 1) > 0.8 && !buildings.some((o) => o !== b && inside([mid[0] + out[0] * 3, mid[1] + out[1] * 3], o.p))) { shop.push(i); break; }
    }
  });
  const name = t.building;
  b.t = shop.length && !["church", "school", "house", "semidetached_house", "detached", "hospital"].includes(name) ? "shop" : name === "church" || name === "chapel" ? "church"
    : ["apartments", "hospital", "school", "college", "office", "commercial", "retail", "industrial", "warehouse", "train_station"].includes(name) || Math.abs(area) > 420 ? "block" : Math.abs(area) < 26 ? "shed" : "house";
  if (b.t === "shop") b.s = shop;
}
function inside([x, y], p) {
  let odd = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd;
  return odd;
}

const { w, h } = scene, cut = (a) => { const out = new a.constructor(W * H); for (let r = 0; r < H; r++) out.set(a.subarray((h - Y0 - H + r) * w + X0, (h - Y0 - H + r) * w + X0 + W), r * W); return out; };
const ground = cut(unpackPlane(gunzip(data("ground.u16.gz")), w, h)), above = cut(high0).map((v) => Math.round(v / 10)), under = cut(leafy);
// The scan caught the traffic of one morning, which would stand in the road all year. Bridges are higher and stay.
let cleared = 0;
const clear = (x, y, top) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (H - 1 - Math.floor(y)) * W + Math.floor(x); if (!under[i] && above[i] && above[i] <= top) { above[i] = 0; cleared++; } };
for (const l of lines) if (l.k !== "path" && l.k !== "plaza") for (let i = 0; i + 1 < l.p.length; i++) {
  const [ax, ay] = l.p[i], [bx, by] = l.p[i + 1], pair = [l.p[i], l.p[i + 1]], reach = l.w / 2 + 1.2;
  for (let y = Math.floor(Math.min(ay, by) - reach); y <= Math.max(ay, by) + reach; y++) for (let x = Math.floor(Math.min(ax, bx) - reach); x <= Math.max(ax, bx) + reach; x++) if (toLine([x + 0.5, y + 0.5], pair)[0] < reach) clear(x, y, 46);
}
// Bins, bollards and stalls on the pavements would come out as bushes, having no building's outline to say otherwise.
for (const l of lines) if (l.k === "road" || l.k === "plaza") for (let i = 0; i + 1 < l.p.length; i++) {
  const [ax, ay] = l.p[i], [bx, by] = l.p[i + 1], pair = [l.p[i], l.p[i + 1]], reach = l.w / 2 + (l.main ? 7 : l.k === "plaza" ? 3 : 2);
  for (let y = Math.floor(Math.min(ay, by) - reach); y <= Math.max(ay, by) + reach; y++) for (let x = Math.floor(Math.min(ax, bx) - reach); x <= Math.max(ax, bx) + reach; x++) if (toLine([x + 0.5, y + 0.5], pair)[0] < reach) clear(x, y, 24);
}
for (const a of scene.areas) if (a.k === "parking") { const p = shift(a.p); if (touches(p)) for (let y = Math.floor(Math.min(...p.map((q) => q[1]))); y <= Math.max(...p.map((q) => q[1])); y++) for (let x = Math.floor(Math.min(...p.map((q) => q[0]))); x <= Math.max(...p.map((q) => q[0])); x++) if (inside([x + 0.5, y + 0.5], p)) clear(x, y, 30); }
const map = {
  avoid: seats.flatMap((s, i) => (late(s.id) >= 0 ? [i] : [])), town: true, w: W, h: H, origin: [scene.origin[0] + X0, scene.origin[1] + Y0],
  lat: scene.lat + (Y0 + H / 2 - h / 2) / 111200, lon: scene.lon + (X0 + W / 2 - w / 2) / 69500, convergence: scene.convergence,
  outline: [], seats, bins: [], buildings, cat: catAt, routes, buses,
  trees: scene.trees.map(([x, y, t, s]) => [x - X0, y - Y0, t, s]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H),
  water: [], lines,
  areas: [...scene.parks.map((p) => ({ k: "park", p: shift(p.p) })), ...scene.areas.map((a) => ({ k: a.k, p: shift(a.p) }))].filter((a) => touches(a.p)),
};
console.log("greens", JSON.stringify(greens({ local, scene: map, w: W, h: H, ground, above, under })));
map.bins.push(...bins("catford", map.seats));
// What shows between the towers and at the ends of the side roads, beyond the eastern edge of the crop: walls and roofs, to be looked at and no more.
map.beyond = scene.buildings.map((b) => ({ p: shift(b.p).map((q) => q.map(Math.round)), h: b.h, z: b.z })).filter(({ p, h }) => h > 5 && p.every(([x]) => x > W) && p.some(([x, y]) => x < W + 180 && y > 250 && y < H));
console.log("looks", street(map), "shops", shops(map), "landmarks", JSON.stringify(landmarks({ scene: map, w: W, h: H, above, under })), "south", southern({ scene: map, w: W, h: H, ground, above, under }), "furniture", JSON.stringify(furniture({ scene: map, w: W, h: H, above, under })), "between", JSON.stringify(between({ scene: map, w: W, h: H, ground, above, under })), "hours", hours(map));
let low = Infinity, high = 0;
for (let i = 0; i < ground.length; i++) { low = Math.min(low, ground[i] * 0.05); high = Math.max(high, ground[i] * 0.05 + above[i] * 0.1); }
const whole = { ...map, minH: round(low - 0.1), maxH: round(high) };
write("catford", whole, ground, above, under);
// Where people walk depends on all that stands there, as the game itself reads it, once it is back behind the kerbs. Those are then dropped where people cross.
const save = () => fs.writeFileSync(path.join(DATA, "catford/scene.json"), JSON.stringify({ place: "catford", ...whole }));
console.log("kerbs", JSON.stringify(kerbs(whole, () => { save(); return strolls(loadPlace("catford")); })));
save();
// What is left out and dug up goes by all of that. The boards of the shops go in with them at night, and the lines are painted over what has been filled in.
const kerbed = loadPlace("catford"), walked = { ...kerbed, strolls: strolls(kerbed) }, { patches, ...left } = lived(walked), dug = works(walked);
Object.assign(whole, { strolls: walked.strolls, street: whole.street.filter(({ k }) => k !== "board"), paint: [...patches, ...whole.paint], lived: { ...left, works: dug } });
save();
console.log("lived", patches.length, "patches", JSON.stringify([...left.comes, ...left.stays].reduce((a, { k }) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})), "works", dug.map(({ kinds, x, y, road }) => `${kinds.join(" or ")}${road ? " in the road" : ""} ${x},${y}`).join("; "));
const count = (list) => JSON.stringify(list.reduce((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {}));
console.log(seats.length, "seats", count(seats.map((s) => s.kind)), "\n", count(seats.map((s) => s.near)), "\n", buildings.length, "buildings", count(buildings.map((b) => b.t)), "\n routes", routes.map((r) => r.length), buses.lines.map((r) => r.length), "low", low, "high", high, "cells of traffic", cleared);
