import { sunDay } from "./sun.js";
import { dice } from "./plan.js";

// The sky over the benches at any minute of one day, from the hours of a weather record. It draws nothing and asks nobody:
// skies.js fetches the hours, and draw/skylight.js draws what this describes.

/** The one spot the weather is asked for, about halfway between the two places. */
export const SPOT = { lat: 51.43, lon: -0.02, convergence: 0 };
export const CEILING = 900; // metres up to the clouds that cast shadows
export const SPAN = 2100; // metres before the clouds repeat
const TEXELS = 256, STEP = 5, LAST = 2880; // minutes between worked-out moments, and the last of them, counted from the midnight the day began with
const COOLS = { hour: 0.4, most: 3 }; // degrees that a night nobody has a record of loses by the hour, and altogether
/** How far the clouds go for each metre of wind. An afternoon passes some twenty times too fast, and they would flicker. */
const DRIFT = 0.22;

/** What an hour holds, and what is taken for a value that a year's record lacks. */
export const HOUR = { low: 0, mid: 0, high: 0, beam: null, rain: 0, snow: 0, wind: 8, from: 240, gust: null, temp: 12, humid: 70, sight: null, thunder: 0 };
const KEYS = Object.keys(HOUR);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Direct sunlight under a clear sky, in watts per square metre, by the sun's altitude. */
const beamAt = (altitude) => (altitude <= 0 ? 0 : 800 * (1 - Math.exp(-altitude / 0.2)));

/**
 * What is on the ground after an hour: centimetres of snow, how wet it is, and how full the puddles are, the last two
 * from 0 to 1. `hours` is how long it goes on, `sun` the share of the hour that the sun is out.
 */
export function onGround({ lying, wet, pools }, { rain, snow, temp, wind, humid }, hours, sun = 0) {
  const melt = Math.min(lying + snow * hours, Math.max(0, temp - 0.3) * 0.17 * hours + rain * hours * 0.12), thaw = melt * 0.9;
  const dry = (0.1 + 0.9 * sun + 0.05 * Math.min(wind, 12)) * (1.05 - humid / 100) * clamp((temp + 2) / 14, 0.1, 1.4) * hours * 1.6;
  return {
    lying: Math.min(60, lying + snow * hours * (temp < 2 ? 1 : 0.2) - Math.min(melt, lying + snow * hours * (temp < 2 ? 1 : 0.2))),
    wet: clamp(wet + (rain * 1.6 + thaw * 0.8) * hours - dry),
    pools: clamp(pools + (rain * 0.55 + thaw * 0.35) * hours - dry * 0.3),
  };
}

/**
 * How wet the top of a bench is after some hours, from 0 to 1. `open` is the share of the sky over it that rain comes from
 * and dew falls from, and `holds` the most water that stays on it, less of it the less is open; `sun` is how much sun is
 * on it. Wood has less in it to dry than the ground has, and the sun gets at it sooner.
 */
export function onBench(water, { rain, lying, temp, wind, humid, mist, cover, drips }, hours, { open, holds, sun, night }) {
  if (lying > 0.3) return Math.max(water, 0.9 * open);
  const dew = night || mist > 0.3 ? smooth(88, 97, humid) * smooth(5, 1, wind) * (1 - 0.7 * cover) * 0.25 : 0;
  const dry = (0.05 + 2 * sun + 0.05 * Math.min(wind, 12)) * (1.05 - humid / 100) * clamp((temp + 2) / 14, 0.1, 1.4) * 1.6;
  const full = Math.max(water, holds * open ** 1.1), next = Math.min(full, water + ((rain * 1.6 + dew) * open - dry) * hours);
  return clamp(Math.max(next, drips * 0.8 * open * holds), 0, holds);
}

/** The shapes of the day's clouds, repeating every SPAN metres. The values are ranks, so that a share `c` of them lies below `c`. */
export function cloudField(name) {
  const rnd = dice(`clouds ${name}`), n = TEXELS, out = new Float32Array(n * n);
  for (const [cells, weight] of [[3, 0.36], [6, 0.32], [13, 0.21], [27, 0.11]]) {
    const knots = Float32Array.from({ length: cells * cells }, rnd);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const u = (c / n) * cells, v = (r / n) * cells, i = u | 0, j = v | 0, fx = smooth(0, 1, u - i), fy = smooth(0, 1, v - j), k = (a, b) => knots[(b % cells) * cells + (a % cells)];
      out[r * n + c] += weight * mix(mix(k(i, j), k(i + 1, j), fx), mix(k(i, j + 1), k(i + 1, j + 1), fx), fy);
    }
  }
  const order = Array.from(out.keys()).sort((a, b) => out[a] - out[b]);
  order.forEach((at, rank) => { out[at] = rank / (n * n - 1); });
  return { size: n, ranks: out };
}

/** Where a line towards `dir` (east, up, south) meets the clouds, in metres for each metre of ceiling. It stops short of the horizon. The shader does the same. */
const aloft = (x, up, z) => { const k = 1 / (Math.max(up, 0) + 0.05 / (1 + 20 * Math.max(up, 0))); return [x * k, z * k]; };

/**
 * A day's sky and that of the night after it. `hours` holds a list of 24 values for each name in HOUR, by London time, or
 * 48 with the next day's; without those the last hour goes on, and grows colder. `before` is what lay on the ground at midnight. `fixed` overrides anything worked out, for skies made up by hand.
 */
export function createSky(date, { hours, before = {}, fixed = {} }, name = `${date.y}-${date.m}-${date.d}`) {
  const day = sunDay(SPOT, date), rnd = dice(`weather ${name}`);
  let field = null;
  const list = Object.fromEntries(KEYS.map((k) => {
    let last = null;
    const line = Array.from({ length: 24 }, (_, h) => { const v = hours[k]?.[h]; return Number.isFinite(v) ? (last = v) : HOUR[k] ?? last; });
    for (let h = 24; h < 48; h++) { const v = hours[k]?.[h]; line.push(Number.isFinite(v) ? v : line[23] === null ? null : line[23] - (k === "temp" ? Math.min(COOLS.most, (h - 23) * COOLS.hour) : 0)); }
    return [k, line];
  }));
  /** A value between two hours, which are those of the clock. Sums and means belong to the middle of the hour before. */
  const read = (k, t, late = 0) => { const h = clamp(day.clock(t) / 60 + late, 0, 47), i = Math.min(46, h | 0), a = list[k][i], b = list[k][i + 1]; return a === null || b === null ? a ?? b : mix(a, b, h - i); };
  // Showers come and go within an hour, by the same dice for everybody.
  const knots = Array.from({ length: 200 }, rnd), wave = (u) => { const i = Math.floor(u); return mix(knots[i % 200], knots[(i + 1) % 200], smooth(0, 1, u - i)); };

  const steps = [];
  let ground = { lying: 0, wet: 0, pools: 0, ...before }, gone = [0, 0], lastRain = 1e9;
  for (let t = 0; t <= LAST; t += STEP) {
    const low = read("low", t) / 100, mid = read("mid", t) / 100, high = read("high", t) / 100, { altitude } = day.at(t), middle = day.at(t).altitude;
    const beam = read("beam", t, 0.5), sure = beam === null ? 0 : smooth(0.12, 0.32, middle), layers = (1 - 0.72 * mid ** 1.5) * (1 - 0.5 * high ** 2);
    const share = mix((1 - low) * layers, clamp((beam ?? 0) / Math.max(1, beamAt(middle))), sure);
    let cover = clamp(low, 0, 1 - 0.5 * share);
    const hourly = read("rain", t, 0.5), showery = 1 - smooth(0.6, 0.97, Math.max(low, mid)), rain = hourly < 0.05 ? 0 : hourly * mix(0.75 + 0.5 * wave(t / 14), Math.max(0, wave(t / 9) - 0.42) * 4.6, showery), falls = read("snow", t, 0.5);
    const snow = falls < 0.02 ? 0 : falls * (0.6 + 0.8 * wave(t / 14 + 60)), wet = rain > 0.05 || snow > 0.03;
    if (wet) cover = Math.max(cover, mix(0.8, 1, smooth(0.1, 1.5, rain + snow * 2)));
    const temp = read("temp", t), humid = read("humid", t), wind = read("wind", t) / 3.6, gust = Math.max(wind * 1.25, (read("gust", t, 0.5) ?? read("wind", t) * 1.8) / 3.6);
    // The way it blows, turned the short way round from hour to hour.
    const hour = day.clock(t) / 60, i = Math.min(46, hour | 0), a = list.from[i], turn = ((((list.from[i + 1] - a) % 360) + 540) % 360) - 180, to = ((a + turn * (hour - i) + 180) * Math.PI) / 180;
    const sight = read("sight", t), damp = smooth(91, 100, humid) * smooth(5.5, 1.5, wind) * 0.75;
    // A still, damp night lays mist along the ground until the sun is well up, and so does a shower once it is over.
    const still = smooth(3.6, 0.8, wind), layer = Math.max(still * smooth(88, 98, humid) * (1 - 0.6 * low) * smooth(0.24, 0.06, middle), 0.6 * still * smooth(84, 95, humid) * smooth(150, 30, lastRain) * smooth(0, 15, lastRain));
    const haze = sight === null ? 0.7 * smooth(68, 98, humid) : smooth(32000, 6000, sight);
    const now = {
      low: Math.max(low, wet ? cover : 0), mid, high, cover, humid, sun: clamp(cover > 0.93 ? share : share / (1 - cover)), rain, snow, temp, wind, gust, east: Math.sin(to), north: Math.cos(to),
      mist: Math.max(sight === null ? damp : smooth(7000, 700, sight), 0), lies: layer, haze, dark: clamp(0.22 * smooth(0.55, 1, cover) * smooth(0.4, 0.05, share) + 0.12 * mid * smooth(0.5, 1, cover) + 0.66 * smooth(0.4, 5.5, rain)),
      thunder: Math.max(smooth(2.8, 5, rain) * smooth(11, 15, temp), read("thunder", t)), ...ground, drips: 0, ...fixed,
    };
    lastRain = rain > 0.05 ? 0 : lastRain + STEP;
    if (fixed.drips === undefined) now.drips = now.rain > 0.05 ? 0 : smooth(0.25, 0.7, now.wet) * smooth(75, 10, lastRain);
    now.goneEast = gone[0]; now.goneNorth = gone[1];
    steps.push(now);
    const far = STEP * 60 * now.wind * DRIFT + STEP * 6;
    gone = [gone[0] + now.east * far, gone[1] + now.north * far];
    ground = onGround(ground, { rain: now.rain, snow: now.snow, temp, wind, humid }, STEP / 60, altitude > 0 ? share : 0);
  }
  const names = Object.keys(steps[0]);
  // Corners of the hours are rounded off, except in what has only been added up.
  const eased = steps.map((s, i) => { const [a, b] = [steps[Math.max(0, i - 1)], steps[Math.min(steps.length - 1, i + 1)]]; return Object.fromEntries(names.map((k) => [k, k.startsWith("gone") ? s[k] : (a[k] + s[k] * 2 + b[k]) / 4])); });

  const strikes = [];
  for (let t = 0; t < LAST; t += 3 + rnd() * 9) { const { thunder } = eased[Math.floor(t / STEP)]; if (rnd() < thunder * 0.9) strikes.push({ t, far: 2 + rnd() * 7, side: rnd() }); }

  return {
    name, date, strikes,
    /** The clouds take a moment to work out, so nobody who does without them waits for them. */
    get field() { return (field ??= cloudField(name)); },
    /** The sky at a London minute, which may be fractional. */
    at(t) { const u = clamp(t / STEP, 0, eased.length - 1.0001), i = u | 0, a = eased[i], b = eased[i + 1], k = u - i, out = {}; for (const n of names) out[n] = a[n] + (b[n] - a[n]) * k; return out; },
    /**
     * How much of the sun gets through the clouds to a point on the ground, from 0 to 1. `sun` is the sun of sim/sun.js.
     * The picture is lit by the same sum in draw/skylight.js, which must be kept in step with it.
     */
    through(t, x, y, sun) {
      const now = this.at(t), l = Math.hypot(1, sun.rise), [east, south] = aloft(sun.x / l, sun.rise / l, -sun.y / l), soft = 0.09;
      const n = rankAt(this.field, (x + east * CEILING - now.goneEast) / SPAN, (-y + south * CEILING + now.goneNorth) / SPAN), line = mix(-soft, 1 + soft, now.cover);
      return now.sun * (1 - 0.92 * (1 - smooth(line - soft, line + soft, n)));
    },
  };
}

/** Between the texels, as the graphics card reads it, wrapping round. */
function rankAt({ size, ranks }, u, v) {
  const a = u * size - 0.5, b = v * size - 0.5, i = Math.floor(a), j = Math.floor(b), wrap = (k) => ((k % size) + size) % size, at = (c, r) => ranks[wrap(r) * size + wrap(c)];
  return mix(mix(at(i, j), at(i + 1, j), a - i), mix(at(i, j + 1), at(i + 1, j + 1), a - i), b - j);
}

/** How much of the sun gets through on the whole, from 0 to 1, whichever patch of cloud is overhead. */
export const share = (now) => now.sun * (1 - 0.92 * now.cover);
/** Millimetres of rain in an hour that anybody would notice. */
export const DROPS = 0.1;
const AFTERNOON = 180; // minutes before sunset that a day is judged by
const sums = new WeakMap();
/** The last three hours of a day as shares of the time: how much sun, and how long it rained, snowed or was misty. */
function summed(sky) {
  if (!sums.has(sky)) {
    const { sunset } = sunDay(SPOT, sky.date), all = { sun: 0, rain: 0, snow: 0, mist: 0 };
    let n = 0;
    for (let t = sunset - AFTERNOON; t <= sunset; t += STEP, n++) { const now = sky.at(t); all.sun += share(now); all.rain += now.rain > DROPS; all.snow += now.snow > 0.05; all.mist += now.mist; }
    sums.set(sky, Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v / n])));
  }
  return sums.get(sky);
}
/**
 * What kind of day it is to sit out in: `clear`, `broken`, `grey`, `mist`, `snow` or `wet`. Bests are kept for each, and it
 * says which words are true. It is the same for everybody who has the same record, whenever they begin.
 */
export function kindOf(sky) {
  const { sun, rain, snow, mist } = summed(sky);
  return rain > 0.3 ? "wet" : snow > 0.3 ? "snow" : mist > 0.4 ? "mist" : sun > 0.8 ? "clear" : sun > 0.12 ? "broken" : "grey";
}
export const KINDS = ["wet", "snow", "mist", "clear", "broken", "grey"];
/** The kinds of day that have sun in them to follow. */
export const SUNNY = ["clear", "broken", "mist"];
/** Whether somebody would remember a day as a sunny one. */
export const fine = (sky) => { const { sun, rain, snow } = summed(sky); return sun > 0.45 && rain + snow < 0.15; };

const all = (more) => Object.fromEntries(Object.entries(more).map(([k, v]) => [k, Array(24).fill(v)]));
/** Skies made up by hand, for photographs, for tests, and for whenever there is no record. */
export const MADE = {
  clear: { hours: all({ high: 6, wind: 7, gust: 13 }) },
  broken: { hours: all({ low: 48, high: 10, wind: 15, gust: 30 }) },
  veiled: { hours: all({ mid: 30, high: 92, beam: 260, wind: 6, gust: 12 }) },
  grey: { hours: all({ low: 100, mid: 60, beam: 0, wind: 11, gust: 22 }) },
  rain: { hours: all({ low: 100, mid: 80, beam: 0, rain: 1.6, wind: 14, gust: 28, temp: 11, humid: 92 }), before: { wet: 1, pools: 0.75 } },
  storm: { hours: all({ low: 100, mid: 100, beam: 0, rain: 7, wind: 32, gust: 66, temp: 18, humid: 94, thunder: 1 }), before: { wet: 1, pools: 1 } },
  after: { hours: all({ low: 42, high: 20, wind: 9, gust: 18, temp: 13, humid: 88 }), before: { wet: 1, pools: 0.8 }, fixed: { wet: 1, pools: 0.8, drips: 1 } },
  damp: { hours: all({ low: 38, high: 20, wind: 6, gust: 11, temp: 5, humid: 93 }), before: { wet: 0.4 } },
  mist: { hours: all({ low: 25, mid: 10, beam: 210, wind: 3, gust: 5, temp: 6, humid: 99, sight: 900 }), before: { wet: 0.5 } },
  snow: { hours: all({ low: 100, mid: 70, beam: 0, snow: 0.8, wind: 9, gust: 16, temp: -1, humid: 92 }), before: { lying: 7 } },
  frozen: { hours: all({ low: 12, high: 15, wind: 5, gust: 9, temp: -3, humid: 80 }), before: { lying: 9 } },
  gale: { hours: all({ low: 55, mid: 20, wind: 62, gust: 118, from: 215, temp: 13, humid: 72 }) },
};
export const madeSky = (date, kind) => createSky(date, MADE[kind], `${kind} ${date.y}-${date.m}-${date.d}`);
