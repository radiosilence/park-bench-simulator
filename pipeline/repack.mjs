// Repacks a bpp-sun data folder for the game: surface heights in 10cm steps, ground in 5cm steps, and only the
// OpenStreetMap fields the game uses. Fields are picked by name, so anything not listed here never reaches the site:
// some benches carry memorial inscriptions, and those must not be copied.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const from = process.argv[2], to = path.join(import.meta.dirname, "../site/data/park");
if (!from) throw new Error("usage: node pipeline/repack.mjs <bpp-sun>/site/data");

const gunzip = (name) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(path.join(from, name))));
const scene = JSON.parse(fs.readFileSync(path.join(from, "scene.json"), "utf8"));
const { w, h } = scene, n = w * h;

/** bpp-sun stores low bytes then high bytes, each cell as a difference from its left neighbour. */
function unpack(bytes) {
  const out = new Uint16Array(n);
  for (let r = 0; r < h; r++) {
    let acc = 0;
    for (let i = r * w; i < (r + 1) * w; i++) out[i] = acc = (acc + (bytes[i] | (bytes[n + i] << 8))) & 0xffff;
  }
  return out;
}

/** Residual from left + up - upper-left, split into byte planes. */
function pack(values) {
  const out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    const c = i % w, up = i >= w;
    const guess = (c ? values[i - 1] : 0) + (up ? values[i - w] : 0) - (c && up ? values[i - w - 1] : 0);
    const d = (values[i] - guess) & 0xffff;
    out[i] = d & 255;
    out[n + i] = d >> 8;
  }
  return zlib.gzipSync(out, { level: 9 });
}

const ground = unpack(gunzip("ground.u16.gz")), top = unpack(gunzip("top.u16.gz"));
const steps = Uint16Array.from(ground, (g) => Math.round(g / 5));
const above = Uint16Array.from(top, (t, i) => Math.max(0, Math.round((t - steps[i] * 5) / 10)));

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const packed = {
  place: "park",
  avoid: [6], // leaves hang in the sitter's face there, so it is nobody's first bench
  ...pick(scene, ["w", "h", "origin", "lat", "lon", "convergence", "minH", "maxH"]),
  outline: scene.park,
  seats: scene.benches.map((b) => ({ ...pick(b, ["id", "kind", "x", "y", "f", "material"]), back: b.backrest !== "no" })),
  buildings: scene.buildings.map((b) => pick(b, ["p", "h", "z", "name"])),
  ...pick(scene, ["trees", "water", "areas", "lines"]),
};

fs.mkdirSync(to, { recursive: true });
fs.writeFileSync(path.join(to, "ground.gz"), pack(steps));
fs.writeFileSync(path.join(to, "above.gz"), pack(above));
fs.writeFileSync(path.join(to, "under.gz"), zlib.gzipSync(gunzip("under.u8.gz"), { level: 9 }));
fs.writeFileSync(path.join(to, "scene.json"), JSON.stringify(packed));
for (const f of fs.readdirSync(to)) console.log(f, fs.statSync(path.join(to, f)).size);
