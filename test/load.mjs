import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { buildWorld } from "../site/src/sim/world.js";

export const DATA = path.join(import.meta.dirname, "../site/data");
export function loadPlace(place) {
  const read = (f) => fs.readFileSync(path.join(DATA, place, f)), gunzip = (f) => new Uint8Array(zlib.gunzipSync(read(f)));
  return buildWorld({ ...JSON.parse(read("scene.json")), names: JSON.parse(read("names.json")) }, gunzip("ground.gz"), gunzip("above.gz"), gunzip("under.gz"));
}
