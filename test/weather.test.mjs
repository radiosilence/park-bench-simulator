import test from "node:test";
import assert from "node:assert/strict";
import { createSky, madeSky, onGround, HOUR, MADE, SPOT } from "../site/src/sim/weather.js";
import { sunDay, today } from "../site/src/sim/sun.js";

const DATE = { y: 1987, m: 10, d: 16 }, NOW = { y: 2026, m: 12, d: 30 };
const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) };
const { askFor, readAnswer, skyOf, lastSunny } = await import("../site/src/skies.js");

/** An answer in the service's shape, ten days of one weather, and as many hours of the next as are asked for. */
function answer(date, values = {}, after = 0) {
  const end = Date.UTC(date.y, date.m - 1, date.d), time = [], hourly = { time };
  for (let h = -9 * 24; h < 24 + after; h++) time.push(new Date(end + h * 36e5).toISOString().slice(0, 16));
  for (const [k, v] of Object.entries({ cloud_cover_low: 40, cloud_cover_mid: 5, cloud_cover_high: 0, direct_normal_irradiance: 300, rain: 0, snowfall: 0, wind_speed_10m: 40, wind_direction_10m: 200, wind_gusts_10m: 110, temperature_2m: 12, relative_humidity_2m: 80, ...values })) hourly[k] = time.map((_, i) => (typeof v === "function" ? v(i) : v));
  return { hourly };
}

test("the service is told one fixed place and the dates, and nothing else", () => {
  const url = new URL(askFor(DATE, NOW)), q = url.searchParams;
  assert.equal(url.host, "archive-api.open-meteo.com");
  assert.deepEqual([...q.keys()].sort(), ["end_date", "hourly", "latitude", "longitude", "start_date", "timezone"]);
  assert.equal(+q.get("latitude"), SPOT.lat);
  assert.equal(q.get("end_date"), "1987-10-17", "the night belongs to the day before it");
  assert.equal(q.get("start_date"), "1987-10-03");
  assert.equal(new URL(askFor({ y: 2027, m: 1, d: 8 }, NOW)).host, "api.open-meteo.com");
  for (const nobody of [{ y: 1939, m: 12, d: 31 }, { y: 2027, m: 1, d: 20 }, { y: 2150, m: 6, d: 1 }]) assert.equal(askFor(nobody, NOW), null);
  assert.equal(new URL(askFor({ y: 1940, m: 1, d: 3 }, NOW)).searchParams.get("start_date"), "1940-01-01");
});

test("an answer is boiled down to its day, and one that says too little is refused", () => {
  const { hours, before } = readAnswer(answer(DATE, { rain: (i) => (i < 9 * 24 ? 1 : 0), snowfall: null }), DATE);
  assert.deepEqual(Object.keys(hours).sort(), Object.keys(HOUR).sort());
  assert.ok(hours.gust.slice(0, 24).every((g) => g === 110) && hours.gust.slice(24).every((g) => g === null) && before.wet > 0.8);
  for (const bad of [null, {}, { hourly: {} }, { error: true }, answer(DATE, { cloud_cover_low: null })]) assert.equal(readAnswer(bad, DATE), null);
  assert.equal(readAnswer(answer(DATE), { y: 1988, m: 1, d: 1 }), null);
});

test("the night goes on into the next day's hours, or grows colder where nobody has them", () => {
  const known = readAnswer(answer(DATE, { temperature_2m: (i) => (i < 10 * 24 ? 12 : 4), rain: (i) => (i < 10 * 24 ? 0 : 1) }, 24), DATE), dry = readAnswer(answer(DATE, { rain: 0 }), DATE);
  assert.equal(known.before.wet, dry.before.wet, "what falls tomorrow does not lie there today");
  const night = createSky(DATE, known), guess = createSky(DATE, dry), before = createSky(DATE, { ...known, hours: Object.fromEntries(Object.entries(known.hours).map(([k, v]) => [k, v.slice(0, 24)])) });
  assert.ok(night.at(1440 + 180).temp < 5 && night.at(1440 + 180).rain > 0 && night.at(1440 + 180).wet > 0.5);
  assert.ok(guess.at(1440 + 300).temp < 11 && guess.at(1440 + 300).temp >= 9, `${guess.at(1440 + 300).temp} degrees`);
  assert.ok(guess.at(1440 + 300).goneEast !== guess.at(1440).goneEast, "the clouds do not stop at midnight");
  for (let t = 0; t < 1340; t += 7) assert.deepEqual(night.at(t), before.at(t), "and the day and the evening are as they were");
});

test("the sky is asked for once, kept, and clear when there is none to be had", async (t) => {
  let asked = 0, say = async () => ({ ok: true, json: async () => answer(DATE) });
  t.mock.method(globalThis, "fetch", (...a) => { asked++; return say(...a); });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const one = skyOf(DATE), clear = one.sky;
  const two = skyOf(DATE);
  await Promise.all([one.come, two.come]);
  assert.equal(asked, 1);
  assert.notEqual(one.sky, clear);
  assert.ok(one.sky.at(900).gust > 25);
  t.mock.timers.tick(1);
  await skyOf(DATE).come;
  assert.equal(asked, 1, "it came from the browser");
  assert.equal(kept.size, 1);

  for (const [y, fails] of [[1950, async () => { throw new TypeError("no network"); }], [1951, async () => ({ ok: false, status: 429 })], [1952, async () => ({ ok: true, json: async () => ({ hourly: null }) })]]) {
    say = fails;
    const holder = skyOf({ y, m: 7, d: 1 });
    await holder.come;
    const { cover, sun, rain } = holder.sky.at(800);
    assert.ok(cover < 0.05 && sun > 0.9 && rain === 0, `${y} is clear`);
    const was = asked;
    await skyOf({ y, m: 7, d: 1 }).come;
    assert.equal(asked, was, `${y} is left in peace`);
  }
  const was = asked;
  await skyOf({ y: 1920, m: 7, d: 1 }).come;
  assert.equal(asked, was);
  kept.set([...kept.keys()][0], '{"1987-10-16":{"v":2,"asked":"2026-12-30","sure":true,"hours":{},"before":{}}}');
  say = async () => ({ ok: true, json: async () => answer(DATE) });
  await skyOf(DATE).come;
  assert.equal(asked, was + 1, "a damaged record is asked for again");
});

test("the last sunny day comes with today's answer, or from further back when there was none", async (t) => {
  const now = today(), day = (back) => { const d = new Date(Date.UTC(now.y, now.m - 1, now.d - back)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }, asked = [];
  const sunnyFor = (days) => ({ cloud_cover_low: (i) => (i < days * 24 ? 0 : 100), direct_normal_irradiance: (i) => (i < days * 24 ? 700 : 0) });
  const say = (...replies) => { asked.length = 0; kept.clear(); t.mock.method(globalThis, "fetch", async (url) => { asked.push(new URL(url).searchParams); return { ok: true, json: async () => replies[asked.length - 1] }; }); };
  t.mock.timers.enable({ apis: ["setTimeout"] });
  say(answer(now, sunnyFor(7)));
  assert.deepEqual(await lastSunny(), day(3));
  assert.equal(asked.length, 1);
  t.mock.timers.tick(1);
  say(answer(now, sunnyFor(0)), answer(day(14), sunnyFor(6)));
  assert.deepEqual(await lastSunny(), day(18));
  assert.deepEqual([...asked[1].keys()].sort(), ["end_date", "hourly", "latitude", "longitude", "start_date", "timezone"]);
  assert.deepEqual(await lastSunny(), day(18));
  assert.equal(asked.length, 2, "and is remembered");
});

test("a sky is the same for everybody, runs on without a jump, and stays within its bounds", () => {
  const hours = readAnswer(answer(DATE, { rain: (i) => (i % 7 === 3 ? 2 : 0), cloud_cover_low: (i) => 50 + 50 * Math.sin(i * 0.8), snowfall: (i) => (i % 11 === 0 ? 0.4 : 0) }), DATE);
  for (const [name, a, b] of [["a record", createSky(DATE, hours), createSky(DATE, hours)], ...Object.keys(MADE).map((k) => [k, madeSky(DATE, k), madeSky(DATE, k)])]) {
    assert.deepEqual(a.strikes, b.strikes);
    let last = null;
    for (let t = 0; t < 2880; t += 0.5) {
      const now = a.at(t);
      if (t % 60 === 0) assert.deepEqual(now, b.at(t));
      for (const k of ["low", "mid", "high", "cover", "sun", "mist", "dark", "thunder", "wet", "pools", "drips"]) assert.ok(now[k] >= 0 && now[k] <= 1, `${name}: ${k} is ${now[k]}`);
      for (const [k, most] of [["cover", 0.05], ["sun", 0.05], ["wind", 0.4], ["mist", 0.02], ["rain", 0.8], ["wet", 0.03]]) if (last) assert.ok(Math.abs(now[k] - last[k]) <= most, `${name}: ${k} jumps by ${Math.abs(now[k] - last[k])} at ${t}`);
      last = now;
    }
  }
  assert.notDeepEqual(madeSky(DATE, "broken").field.ranks.slice(0, 50), madeSky({ ...DATE, d: 17 }, "broken").field.ranks.slice(0, 50));
});

test("about as much ground lies under cloud as the record says", () => {
  const sky = madeSky(DATE, "broken"), t = 840, sun = sunDay(SPOT, DATE).at(t), { cover, sun: strong } = sky.at(t);
  let under = 0, n = 0;
  for (let x = 0; x < 2100; x += 60) for (let y = 0; y < 2100; y += 60, n++) under += 1 - sky.through(t, x, y, sun) / strong;
  assert.ok(Math.abs(under / n / 0.92 - cover) < 0.05, `${under / n} under cloud of ${cover}`);
  const clear = madeSky(DATE, "clear");
  assert.ok(clear.through(t, 100, 100, sun) > 0.9);
  assert.ok(madeSky(DATE, "grey").through(t, 100, 100, sun) < 0.05);
});

test("snow lies and melts, and the wet dries", () => {
  let g = { lying: 0, wet: 0, pools: 0 };
  for (let h = 0; h < 6; h++) g = onGround(g, { rain: 0, snow: 1, temp: -1, wind: 3, humid: 90 }, 1);
  assert.ok(g.lying > 5.5);
  for (let h = 0; h < 48; h++) g = onGround(g, { rain: 0, snow: 0, temp: 9, wind: 5, humid: 65 }, 1, 0.7);
  assert.ok(g.lying === 0 && g.wet < 0.2, JSON.stringify(g));
});
