import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { DATA, loadPlace } from "./load.mjs";

const world = loadPlace("catford"), under = zlib.gunzipSync(fs.readFileSync(path.join(DATA, "catford/under.gz"))), { w, h } = world, at = (x, y) => (h - 1 - y) * w + x;
/** The middle of the high street, as far as it is walked. */
const ROAD = [[995.9, 1309.6], [970.1, 1186.9], [950.2, 1071.2], [944.2, 935], [940.9, 816.4], [929.8, 719.5], [913.5, 671.6], [870.1, 589.7], [820.2, 490.7], [778.7, 409.7], [756.2, 313.2]];
const off = (x, y) => Math.min(...ROAD.slice(1).map(([bx, by], i) => { const [ax, ay] = ROAD[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

test("no crown along the high street hangs without a trunk", () => {
  const covered = new Uint8Array(w * h);
  for (const t of world.trees) { const r = Math.max(2.5, t[3] * 1.35 + 0.7) + 1; for (let y = Math.max(0, Math.ceil(t[1] - r)); y <= Math.min(h - 1, t[1] + r); y++) for (let x = Math.max(0, Math.ceil(t[0] - r)); x <= Math.min(w - 1, t[0] + r); x++) if (Math.hypot(t[0] - x, t[1] - y) < r) covered[at(x, y)] = 1; }
  let crowns = 0, bare = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (under[at(x, y)] && off(x, y) < 80) { crowns++; if (!covered[at(x, y)]) bare++; }
  assert.ok(crowns > 1000 && bare / crowns < 0.01, `${bare} of ${crowns}`);
});

test("an invented shop is marked as a guess, has words on its board, and stands in nobody's place", () => {
  const guesses = world.shops.filter((s) => s.guess && !s.trade), middle = ({ wall: [a, b, c, d] }) => [(a + c) / 2, (b + d) / 2];
  assert.ok(guesses.length > 100);
  for (const s of guesses) {
    assert.ok(s.sign.says[0][0].length > 3, JSON.stringify(s.wall));
    for (const other of world.shops) if (other !== s) assert.ok(Math.hypot(middle(s)[0] - middle(other)[0], middle(s)[1] - middle(other)[1]) > 1, `${s.sign.says[0][0]} and ${other.sign?.says?.[0]?.[0]} at ${middle(s)}`);
  }
  for (const [i, s] of guesses.entries()) for (const other of guesses.slice(i + 1)) if (s.sign.says[0][0] === other.sign.says[0][0]) assert.ok(Math.hypot(middle(s)[0] - middle(other)[0], middle(s)[1] - middle(other)[1]) > 25, `${s.sign.says[0][0]} twice at ${middle(s)}`);
});
