import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { layNames, lettering, RANKS } from "../site/src/draw/lettering.js";
import { boards } from "../site/src/draw/letters.js";

const rad = Math.PI / 180, TILT = 46;
/** The picture from above as arithmetic: a camera `high` up over a place, looking down at 46 degrees. */
function viewFrom(x, y, { yaw = 0, high = 160, wide = 1200, tall = 760 } = {}) {
  const a = yaw * rad, t = TILT * rad, away = high / Math.tan(t), eye = [x - Math.sin(a) * away, y - Math.cos(a) * away, high], f = tall / 2 / Math.tan(25 * rad);
  const at = (px, py) => {
    const dx = px - eye[0], dy = py - eye[1], dz = -eye[2], right = dx * Math.cos(a) - dy * Math.sin(a), ahead = dx * Math.sin(a) + dy * Math.cos(a), deep = ahead * Math.cos(t) - dz * Math.sin(t), up = ahead * Math.sin(t) + dz * Math.cos(t);
    const u = wide / 2 + (right / deep) * f, v = tall / 2 - (up / deep) * f;
    return { x: u, y: v, shown: deep > 0 && u > 20 && v > 30 && u < wide - 20 && v < tall - 20 };
  };
  return { at, yaw, eye, wide, tall };
}
const catford = loadPlace("catford"), park = loadPlace("park"), street = catford.names.roads.find((r) => r.rank === 0 && r.n === "Rushey Green").p[0];
/** The bench nearest to the middle of the high street. */
const high = catford.seats.map((s) => [Math.hypot(s.x - street[street.length >> 1][0], s.y - street[street.length >> 1][1]), s]).sort((a, b) => a[0] - b[0])[0][1];
const spread = (list) => list.flatMap((one) => one.letters.map(([, w, x, y]) => ({ n: one.n, x, y, r: (w * one.size) / 2 })));

test("every road and place in the data is one the alphabet can letter, and none is a shop or a house", () => {
  for (const world of [catford, park]) {
    const { roads, places } = world.names;
    assert.ok(roads.length > 50 && places.length > 3);
    for (const { n } of [...roads, ...places]) for (const ch of n.replaceAll(" ", "").replaceAll("/", "")) assert.ok(boards(ch).boards.length, `${ch} of ${n}`);
    for (const r of roads) { assert.ok(RANKS[r.rank], r.n); for (const p of r.p) for (const [x, y] of p) assert.ok(x >= 0 && y >= 0 && x <= world.w && y <= world.h, r.n); }
  }
  assert.ok(park.names.places.some((p) => /Mansion/.test(p.n)) && park.names.places.some((p) => /Pond/.test(p.n)));
});

test("whichever way the picture is turned, names read from left to right, on their own road, and apart", () => {
  for (const world of [catford, park]) for (let yaw = 0; yaw < 360; yaw += 30) {
    const { x, y } = world === catford ? high : { x: 600, y: 800 }, view = viewFrom(x, y, { yaw, high: 260 }), laid = layNames(world, view);
    assert.ok(laid.length > 0, `${world.place} at ${yaw}`);
    for (const { n, letters, size } of laid) {
      const [p, q] = [letters[0], letters.at(-1)].map(([, , x, y]) => view.at(x, y));
      assert.ok(q.x > p.x - 0.2 * Math.abs(q.y - p.y), `${n} at ${yaw}`);
      const road = world.names.roads.find((r) => r.n === n);
      if (road) for (const [, , x, y] of letters) assert.ok(road.p.some((l) => l.some(([u, v], i) => { if (!i) return false; const [a, b] = l[i - 1], k = Math.max(0, Math.min(1, ((x - a) * (u - a) + (y - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2 || 1))); return Math.hypot(a + (u - a) * k - x, b + (v - b) * k - y) < size; })), n);
    }
    const all = spread(laid);
    for (const a of all) for (const b of all) if (a.n !== b.n) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r, `${a.n} over ${b.n}`);
  }
});

test("side streets lose their names as the picture goes up, and the main road never does", () => {
  const main = catford.names.roads.filter((r) => r.rank === 0).map((r) => r.n), counts = [60, 120, 200, 300, 420].map((up) => {
    const laid = layNames(catford, viewFrom(high.x, high.y, { high: up, wide: 390, tall: 620 }));
    assert.ok(laid.some((l) => main.includes(l.n)), `from ${up} m`);
    assert.ok(laid.length <= 14, `${laid.length} on a phone from ${up} m`);
    return laid.filter((l) => l.rank >= 2).length;
  });
  assert.ok(Math.max(...counts.slice(0, 3)) > 0);
  assert.equal(counts.at(-1), 0);
});

test("names keep off whatever has been put down already", () => {
  const view = viewFrom(high.x, high.y), taken = catford.seats.map((s) => view.at(s.x, s.y)).filter((p) => p.shown).map((p) => [p.x - 14, p.y - 48, p.x + 14, p.y]);
  assert.ok(taken.length);
  for (const { n, letters } of layNames(catford, view, { taken })) for (const [, , x, y] of letters) { const p = view.at(x, y); assert.ok(!taken.some(([l, t, r, b]) => p.x > l && p.x < r && p.y > t && p.y < b), n); }
  assert.ok(lettering("Rushey Green", 0.2).width > 6);
});
