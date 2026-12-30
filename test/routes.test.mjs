import test from "node:test";
import assert from "node:assert/strict";
import { ROUTES, bustle, running } from "../site/src/sim/routes.js";
import { createTraffic } from "../site/src/sim/traffic.js";

const line = Array.from({ length: 640 }, (_, i) => [0, i * 4]), create = () => createTraffic([line, line], () => 0), names = (t, way) => running(t, way).map((i) => ROUTES[i].number);
const kinds = ({ traffic }) => [traffic.filter((v) => v.bus).length, traffic.filter((v) => !v.bus).length];

test("the day has its five routes, the small hours have three, and no hour has none", () => {
  for (const way of [0, 1]) {
    assert.deepEqual(names(960, way), ["54", "136", "199", "208", "47"]);
    for (const t of [120, 1440 + 180]) assert.deepEqual(names(t, way), ["47", "N136", "N199"]);
    for (let t = 0; t < 2880; t += 5) assert.ok(running(t, way).length);
  }
  assert.ok(names(1440 + 80, 0).includes("136") && !names(1440 + 80, 1).includes("136"), "the last one north is an hour behind the last one south");
});

test("by day the whole street is out, and by two in the morning hardly any of it", () => {
  for (const t of [480, 960, 1080]) assert.deepEqual([bustle(t).cars, bustle(t).buses], [1, 1]);
  const day = create(), night = create(), all = day.lanes.map(kinds);
  day.clock(960); night.clock(1440 + 120);
  assert.deepEqual(day.lanes.map(kinds), all);
  night.lanes.forEach((lane, i) => { const [buses, cars] = kinds(lane); assert.ok(buses >= 1 && buses <= all[i][0] / 2 && cars >= 1 && cars <= all[i][1] / 3, `${buses} buses and ${cars} cars`); for (const v of lane.traffic) if (v.bus) assert.ok(names(1560, i).includes(ROUTES[v.route].number)); });
});

test("nothing goes or comes where it can be seen, and nobody drives into whoever joins", () => {
  const street = create(), was = new Map(), counts = [];
  let minute = 1380;
  // Six real seconds to the minute, through the night and into the morning.
  for (let i = 0; i < 12 * 6 * 560; i++) {
    street.clock(minute += 1 / 72);
    street.advance(1 / 12);
    for (const lane of street.lanes) {
      for (const v of lane.fleet) {
        const on = lane.traffic.includes(v), before = was.get(v);
        if (before && before.on !== on) { const s = on ? v.s : before.s; assert.ok(s < 30 || s > lane.length - 30, `at ${s.toFixed(0)}`); }
        was.set(v, { on, s: v.s });
      }
      const { traffic, length } = lane;
      if (traffic.length > 1) traffic.forEach((v, k) => { const next = traffic[(k + 1) % traffic.length], gap = (next.s - v.s + length) % length; assert.ok(gap > 6, `${gap.toFixed(1)} m`); });
    }
    if (i % 720 === 0) counts.push(street.lanes[0].traffic.length);
  }
  assert.ok(Math.min(...counts) < counts[0] / 2 && counts.at(-1) > Math.min(...counts) * 2, counts.join(" "));
});
