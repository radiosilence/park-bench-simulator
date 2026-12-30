// What the two repackers share: reading the sun projects' height files, and writing the game's.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export const gunzip = (file) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(file)));

/** Low bytes then high bytes, each cell as a difference from its left neighbour. */
export function unpackRows(bytes, w, h) {
  const n = w * h, out = new Uint16Array(n);
  for (let r = 0; r < h; r++) for (let i = r * w, acc = 0; i < (r + 1) * w; i++) out[i] = acc = (acc + (bytes[i] | (bytes[n + i] << 8))) & 0xffff;
  return out;
}

/** The same planes as residuals from left + up - upper-left. */
export function unpackPlane(bytes, w, h) {
  const n = w * h, out = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const c = i % w, up = i >= w;
    out[i] = (c ? out[i - 1] : 0) + (up ? out[i - w] : 0) - (c && up ? out[i - w - 1] : 0) + (bytes[i] | (bytes[n + i] << 8));
  }
  return out;
}

function packPlane(values, w) {
  const n = values.length, out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    const c = i % w, up = i >= w;
    const d = (values[i] - ((c ? values[i - 1] : 0) + (up ? values[i - w] : 0) - (c && up ? values[i - w - 1] : 0))) & 0xffff;
    out[i] = d & 255;
    out[n + i] = d >> 8;
  }
  return zlib.gzipSync(out, { level: 9 });
}

export const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

/** Heights go out as ground in 5 cm steps, whatever stands on it in 10 cm steps and the underside of leaves in 25 cm steps. */
export function write(place, scene, ground, above, under) {
  const to = path.join(import.meta.dirname, "../site/data", place);
  fs.mkdirSync(to, { recursive: true });
  fs.writeFileSync(path.join(to, "ground.gz"), packPlane(ground, scene.w));
  fs.writeFileSync(path.join(to, "above.gz"), packPlane(above, scene.w));
  fs.writeFileSync(path.join(to, "under.gz"), zlib.gzipSync(under, { level: 9 }));
  fs.writeFileSync(path.join(to, "scene.json"), JSON.stringify({ place, ...scene }));
  for (const f of fs.readdirSync(to)) console.log(place, f, fs.statSync(path.join(to, f)).size);
}
