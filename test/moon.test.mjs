import test from "node:test";
import assert from "node:assert/strict";
import { moonDay } from "../site/src/sim/moon.js";
import { sunDay } from "../site/src/sim/sun.js";

const LONDON = { lat: 51.43, lon: -0.02, convergence: 0 }, rad = Math.PI / 180;

test("the moon is in front of the sun when there is an eclipse, and full and new when the almanac says so", () => {
  // 12 August 2026, at its greatest over London at 19:13 by the clock.
  assert.ok(moonDay(LONDON, { y: 2026, m: 8, d: 12 }).at(19 * 60 + 13).apart < 0.5 * rad);
  for (const [y, m, d, t] of [[2026, 12, 24, 88], [2026, 6, 30, 57], [2025, 9, 7, 19 * 60 + 9]]) assert.ok(moonDay(LONDON, { y, m, d }).at(t).full > 0.995, `${y}-${m}-${d}`);
  for (const [y, m, d, t] of [[2026, 12, 9, 52], [2026, 6, 15, 3 * 60 + 54]]) assert.ok(moonDay(LONDON, { y, m, d }).at(t).full < 0.01, `${y}-${m}-${d}`);
});

test("a full moon rises as the sun sets and is high at midnight in winter, and low in summer", () => {
  const winter = { y: 2026, m: 12, d: 23 }, summer = { y: 2026, m: 6, d: 29 }, { sunset } = sunDay(LONDON, winter);
  const moon = moonDay(LONDON, winter), high = moon.at(1440).altitude / rad;
  assert.ok(moon.at(sunset - 90).altitude < 0 && moon.at(sunset + 60).altitude > 0);
  assert.ok(high > 55, `${high} degrees up`);
  assert.ok(moonDay(LONDON, summer).at(1500).altitude < 20 * rad);
  for (let t = 900; t < 2300; t += 10) assert.ok(Math.abs(moon.at(t + 10).altitude - moon.at(t).altitude) < 0.05, "it does not jump at midnight");
});
