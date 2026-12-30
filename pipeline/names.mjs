// Picks the names for the view from above out of the raw OpenStreetMap answer in a bpp-sun or rushey-sun checkout. Only
// roads, paths and the public places listed here are named: a shop, a pub or somebody's house never is.
import fs from "node:fs";
import path from "node:path";

const PLACES = {
  park: { source: "bpp-sun", x: 0, y: 0, spots: [117627420, 620369404, 886669917, 1349262958, 553534350, 599465659] },
  catford: { source: "rushey-sun", x: 1300, y: 350, spots: ["Ladywell Fields", "Pool River Linear Park", "Ravensbourne Park Gardens", "Brockley and Ladywell Cemeteries", "Catford", "Catford Bridge", "Broadway Theatre"] },
};
// The most important first. A smaller road is named only as the picture comes closer.
const RANK = { trunk: 0, primary: 0, secondary: 1, tertiary: 1, residential: 2, unclassified: 2, pedestrian: 2, footway: 3, path: 3, cycleway: 3 };
const CALLED = { "Catford": "Catford station", "Catford Bridge": "Catford Bridge station", "Beckenham Hill": "Beckenham Hill station", "The Summer Pavilion": "Summer Pavilion" };

const LEFT_OUT = new Set(["Mountain Bike / BMX track", "Ravensbourne Green Way"]); // both are there again under a better name

const parent = process.argv[2];
if (!parent) throw new Error("usage: node pipeline/names.mjs <the folder with bpp-sun and rushey-sun in it>");
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The same line with fewer points, nowhere more than `off` metres from where it was. */
function thin(p, off = 0.8) {
  const [a, b] = [p[0], p.at(-1)], l = far(a, b);
  let most = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l ? Math.abs((b[0] - a[0]) * (p[i][1] - a[1]) - (b[1] - a[1]) * (p[i][0] - a[0])) / l : far(p[i], a); if (d > most) { most = d; at = i; } }
  return most > off ? [...thin(p.slice(0, at + 1), off).slice(0, -1), ...thin(p.slice(at), off)] : [a, b];
}
/** Pieces of a road put end to end for as long as they go on more or less straight. */
function chain(pieces) {
  const left = pieces.map((p) => p.slice()), out = [];
  const turn = (p, q) => { const [a, b, c, d] = [p.at(-2), p.at(-1), q[0], q[1]], s = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(s), Math.cos(s))); };
  while (left.length) {
    let line = left.pop();
    for (let grown = true; grown;) {
      grown = false;
      for (const back of [false, true]) {
        const here = back ? line.slice().reverse() : line, next = left.flatMap((q, i) => [q, q.slice().reverse()].map((r) => [i, r])).filter(([, r]) => far(here.at(-1), r[0]) < 0.5).map(([i, r]) => [turn(here, r), i, r]).sort((a, b) => a[0] - b[0])[0];
        if (!next || next[0] > 1) continue;
        left.splice(next[1], 1);
        const joined = [...here, ...next[2].slice(1)];
        line = back ? joined.reverse() : joined;
        grown = true;
      }
    }
    out.push(line);
  }
  return out;
}

for (const [place, { source, x: x0, y: y0, spots }] of Object.entries(PLACES)) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(parent, source, f), "utf8")), { lat, lon, geo: [gx, gy] } = read("site/data/scene.json"), to = path.join(import.meta.dirname, "../site/data", place), { w, h } = JSON.parse(fs.readFileSync(path.join(to, "scene.json"), "utf8"));
  const round = (v) => Math.round(v * 10) / 10, local = (q) => { const u = q.lon - lon, v = q.lat - lat; return [round(gx[0] * u + gx[1] * v + gx[2] - x0), round(gy[0] * u + gy[1] * v + gy[2] - y0)]; };
  const within = ([x, y]) => x >= 0 && y >= 0 && x <= w && y <= h, roads = new Map(), places = [];
  for (const e of read("pipeline/raw/osm.json").elements) {
    const t = e.tags ?? {};
    if (!t.name || LEFT_OUT.has(t.name)) continue;
    if (t.highway in RANK && e.geometry && !t.tunnel) {
      const one = roads.get(t.name) ?? { rank: 9, pieces: [] };
      // A pavement goes by the name of its road, and is not named beside it.
      if (RANK[t.highway] > one.rank && RANK[t.highway] === 3) continue;
      if (RANK[t.highway] < 3 && one.rank === 3) one.pieces = [];
      one.rank = Math.min(one.rank, RANK[t.highway]);
      // As much of it as is inside the picture.
      let piece = [];
      for (const p of [...e.geometry.map(local), null]) if (p && within(p)) piece.push(p); else { if (piece.length > 1) one.pieces.push(piece); piece = []; }
      roads.set(t.name, one);
    }
    if (spots.includes(e.id) || (spots.includes(t.name) && (t.leisure === "park" || t.landuse || t.building))) {
      const p = (e.geometry ?? e.members?.flatMap((m) => m.geometry ?? []) ?? [e]).map(local).filter(within);
      if (p.length) places.push({ n: CALLED[t.name] ?? t.name, at: [0, 1].map((k) => round((Math.min(...p.map((q) => q[k])) + Math.max(...p.map((q) => q[k]))) / 2)), ...(t.leisure === "park" || t.landuse ? { wide: 1 } : {}) });
    }
  }
  const lines = [...roads].sort(([a, p], [b, q]) => p.rank - q.rank || a.localeCompare(b)).map(([n, { rank, pieces }]) => ({ n, rank, p: chain(pieces).map((p) => thin(p)).filter((p) => p.reduce((s, q, i) => s + (i ? far(q, p[i - 1]) : 0), 0) > 12) })).filter(({ p }) => p.length);
  fs.writeFileSync(path.join(to, "names.json"), `${JSON.stringify({ roads: lines, places })}\n`);
  console.log(place, lines.length, "roads,", places.map((p) => p.n).join(", "), fs.statSync(path.join(to, "names.json")).size);
}
