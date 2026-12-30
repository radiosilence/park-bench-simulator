import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { buildWorld } from "../site/src/sim/world.js";

export const DATA = path.join(import.meta.dirname, "../site/data/park");
const gunzip = (f) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(path.join(DATA, f))));
export const loadPark = () => buildWorld(JSON.parse(fs.readFileSync(path.join(DATA, "scene.json"), "utf8")), gunzip("ground.gz"), gunzip("above.gz"), gunzip("under.gz"));
