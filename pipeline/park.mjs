// Repacks a bpp-sun data folder for the game. Fields are picked by name, so anything not listed here never reaches the
// site: some benches carry memorial inscriptions, and those must not be copied.
import fs from "node:fs";
import path from "node:path";
import { gunzip, unpackRows, pick, write } from "./pack.mjs";
import { bins } from "./bins.mjs";

const from = process.argv[2];
if (!from) throw new Error("usage: node pipeline/park.mjs <bpp-sun>/site/data");

const scene = JSON.parse(fs.readFileSync(path.join(from, "scene.json"), "utf8")), { w, h } = scene;
const ground = unpackRows(gunzip(path.join(from, "ground.u16.gz")), w, h), top = unpackRows(gunzip(path.join(from, "top.u16.gz")), w, h);
const steps = ground.map((g) => Math.round(g / 5));

// OpenStreetMap does not say which way these face, and the guess had each looking into a bush 1.5 m away.
const FACES_OUT = new Set([6610701247, 6610714795]);

const seats = scene.benches.map((b) => ({ ...pick(b, ["id", "kind", "x", "y", "f", "material"]), back: b.backrest !== "no", ...(FACES_OUT.has(b.id) && { f: Math.round(((b.f + 180) % 360) * 10) / 10 }) }));
write("park", {
  avoid: [6], // leaves hang in the sitter's face there, so it is nobody's first bench
  ...pick(scene, ["w", "h", "origin", "lat", "lon", "convergence", "minH", "maxH"]),
  outline: scene.park,
  seats, bins: bins("park", seats),
  buildings: scene.buildings.map((b) => pick(b, ["p", "h", "z", "name"])),
  ...pick(scene, ["trees", "water", "areas", "lines"]),
}, steps, top.map((t, i) => Math.max(0, Math.round((t - steps[i] * 5) / 10))), gunzip(path.join(from, "under.u8.gz")));
