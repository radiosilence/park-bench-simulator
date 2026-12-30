import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHOPS } from "../pipeline/shops.mjs";
import { boards } from "../site/src/draw/letters.js";

const scene = JSON.parse(readFileSync(new URL("../site/data/catford/scene.json", import.meta.url)));
const said = (shop) => [shop.sign, shop.strip, shop.awning, ...(shop.boards ?? [])].filter(Boolean).flatMap((s) => [...(s.says ?? []), ...(s.sub ?? []), ...(s.over ?? [])]).map(([words]) => words);

test("every front is on a wall of a building, and says how it is known", () => {
  for (const shop of SHOPS) assert.ok(shop.trade && ["photo", "map"].includes(shop.known), JSON.stringify(shop.at));
  assert.ok(scene.shops.length >= SHOPS.length);
  const off = ([x, y], [ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l ** 2)); return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); };
  for (const { trade, wall: [ax, ay, bx, by] } of scene.shops) {
    const on = [[ax, ay], [(ax + bx) / 2, (ay + by) / 2], [bx, by]].every((q) => scene.buildings.some(({ p }) => p.some((a, i) => off(q, a, p[(i + 1) % p.length]) < 0.2)));
    assert.ok(on && Math.hypot(bx - ax, by - ay) > 2, `${trade} at ${ax}, ${ay}`);
  }
});
test("no two shops of the table have the same front", () => {
  const fronts = SHOPS.filter((s) => s.sign?.says).map((s) => JSON.stringify([s.sign, s.front, s.goods]));
  assert.equal(new Set(fronts).size, fronts.length);
});
test("a sign has no number to ring and no address to visit, and there is a letter for all of it", () => {
  for (const shop of scene.shops) for (const words of said(shop)) {
    assert.ok(!/\d[\d\s]{5,}\d/.test(words) && !/WWW|\.CO|\.UK|HTTP|@/i.test(words), words);
    for (const letter of words.replaceAll(" ", "")) assert.ok(boards(letter, 1).boards.length, `${letter} in ${words}`);
  }
});
