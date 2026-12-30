import test from "node:test";
import assert from "node:assert/strict";
import { bustle } from "../site/src/sim/routes.js";
import { createTraffic } from "../site/src/sim/traffic.js";

const line = Array.from({ length: 640 }, (_, i) => [0, i * 4]), across = line.map(([x, y]) => [x + 9, y]), create = () => createTraffic([line, across], () => 0);

test("by day every car is out, and by two in the morning hardly any of them", () => {
  for (const t of [480, 960, 1080]) assert.equal(bustle(t).cars, 1);
  const day = create(), night = create(), all = day.lanes.map(({ traffic }) => traffic.length);
  day.clock(960); night.clock(1440 + 120);
  assert.deepEqual(day.lanes.map(({ traffic }) => traffic.length), all);
  night.lanes.forEach(({ traffic }, i) => assert.ok(traffic.length >= 1 && traffic.length <= all[i] / 3, `${traffic.length} cars`));
});

test("nothing goes or comes where it can be seen, and nobody drives into whoever joins", () => {
  const street = create(), was = new Map(), counts = [];
  let minute = 1380;
  // Six real seconds to the minute, through the night and into the morning.
  for (let i = 0; i < 12 * 6 * 560; i++) {
    street.clock(minute += 1 / 72);
    street.advance(1 / 12);
    for (const { traffic, fleet, length } of street.lanes) {
      for (const v of fleet) {
        const on = traffic.includes(v), before = was.get(v);
        if (before && before.on !== on) { const s = on ? v.s : before.s; assert.ok(s < 30 || s > length - 30, `at ${s.toFixed(0)}`); }
        was.set(v, { on, s: v.s });
      }
      const row = traffic.toSorted((a, b) => a.s - b.s);
      if (row.length > 1) row.forEach((v, k) => { const next = row[(k + 1) % row.length], gap = (next.s - v.s + length) % length; assert.ok(gap > 6, `${gap.toFixed(1)} m`); });
    }
    if (i % 720 === 0) counts.push(street.lanes[0].traffic.length);
  }
  assert.ok(Math.min(...counts) < counts[0] / 2 && counts.at(-1) > Math.min(...counts) * 2, counts.join(" "));
});
