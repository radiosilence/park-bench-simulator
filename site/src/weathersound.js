// Rain by what it falls on, wind and thunder, out of the same noise as everything else in sound.js, which hands over its tools.

const POOL = 7; // seconds of single drops that are made before they are looked for again somewhere else
/** One drop on each thing: `rate` a second, how high it rings, for how long in seconds, and how much of it is only noise. */
const FALLS = {
  slabs: { rate: 120, tone: [1700, 5200], long: [0.0025, 0.007], noise: 0.85 },
  grass: { rate: 80, tone: [600, 2200], long: [0.002, 0.004], noise: 1 },
  leaves: { rate: 65, tone: [420, 1500], long: [0.005, 0.013], noise: 0.7 },
  shelter: { rate: 46, tone: [300, 1050], long: [0.012, 0.03], noise: 0.22 },
  awning: { rate: 42, tone: [120, 380], long: [0.014, 0.03], noise: 0.45 },
  hood: { rate: 24, tone: [260, 820], long: [0.007, 0.015], noise: 0.55 },
  bench: { rate: 7, tone: [400, 880], long: [0.008, 0.016], noise: 0.3 },
};
/** How loud each is with the rain at its hardest. */
const LOUD = { slabs: 0.2, grass: 0.12, leaves: 0.3, shelter: 0.34, awning: 0.4, hood: 0.26, bench: 0.3 };

/** A few seconds of drops, few and separate or running together. */
function pool(ctx, { rate, tone, long, noise }, thin) {
  const { sampleRate: hz } = ctx, n = POOL * hz, b = new AudioBuffer({ length: n, sampleRate: hz }), d = b.getChannelData(0), some = (a, z) => a + Math.random() * (z - a);
  for (let i = Math.round(rate * POOL * thin); i > 0; i--) {
    const at = Math.floor(Math.random() * n), f = (some(...tone) * Math.PI * 2) / hz, fall = Math.exp(-1 / (some(...long) * hz)), last = Math.min(n - at, 3200);
    let level = 0.15 + 0.85 * Math.random() ** 3;
    for (let k = 0; k < last && level > 0.002; k++, level *= fall) d[at + k] += level * (Math.sin(f * k) * (1 - noise) + (Math.random() * 2 - 1) * noise);
  }
  return b;
}

/** Turns what the sky is doing into sound. `bed` makes a noise that never stops, `puff` and `note` ones that do. */
export function createWeatherSound({ ctx, now, rnd, glide, bed, puff, note }) {
  const wash = bed({ type: "highpass", frequency: 3200, Q: 0.2 }, { name: "rain" }), roar = bed({ type: "lowpass", frequency: 480, Q: 0.3 }, { name: "rain" }), blow = bed({ type: "lowpass", frequency: 300, Q: 0.6 }, { name: "wind" }), howl = bed({ type: "bandpass", frequency: 460, Q: 5 }, { name: "wind" });
  const falls = new Map();
  let drop = 0, filled = false;
  /** Has the bed of one thing that rain falls on as loud as it is to be. It is made the first time that any does, and no two in the same frame. */
  function fall(name, thin, level) {
    const key = `${name}${thin ? " thin" : ""}`;
    if (!falls.has(key) && (filled || level < 0.002)) return;
    filled ||= !falls.has(key);
    if (!falls.has(key)) falls.set(key, bed({ type: "lowpass", frequency: 12000, Q: 0.3 }, { buffer: pool(ctx, FALLS[name], thin ? 0.22 : 1), name }));
    falls.get(key).set(level, 0.8);
  }
  /** Thunder is several long swells, the first the loudest. It has no crack, and comes as long after the light as it is far off. */
  function thunder({ far = 5 }, loud) {
    const wait = far / 0.34, level = (loud * 0.9) / (1 + far * 0.28);
    let at = wait;
    for (let i = 0, n = 4 + Math.floor(rnd(0, 3)); i < n; i++) {
      const long = rnd(1.6, 3.4), k = level * (i ? rnd(0.3, 0.8) : 1);
      puff({ at, long, attack: rnd(0.12, 0.5), type: "lowpass", from: rnd(110, 210), to: 45, Q: 0.8, level: k });
      puff({ at: at + 0.1, long: long * 0.7, attack: 0.4, from: 260, to: 90, Q: 0.6, level: k * 0.35 });
      at += long * rnd(0.3, 0.6);
    }
  }
  return {
    thunder,
    /** `sky` is what sim/weather.js says of this minute, `gust` how much of a gust there is, `rain` what `rainOn` in sim/heard.js makes of it, and `loud` how much of any of it is let through. */
    scene(sky, { gust = 0, loud = 1, above = false, rain = {} }) {
      const { wind = 0, gust: most = wind } = sky, blows = wind + (most - wind) * gust, hard = Math.min(1, Math.max(0, (blows - 3) / 22)), { wash: much = 0, drips = 0 } = rain;
      wash.set(loud * much * 0.028, 0.8);
      roar.set(loud * much ** 3 * 0.26, 1.2);
      blow.set(loud * hard ** 1.4 * (above ? 0.55 : 0.36), 0.7);
      glide(blow.f.frequency, 200 + 420 * hard, 0.7);
      howl.set(loud * Math.max(0, hard - 0.35) * 0.11, 0.8);
      glide(howl.f.frequency, 330 + 330 * hard, 0.9);
      // Light rain is separate drops, and hard rain is all of them at once.
      filled = false;
      for (const name of Object.keys(FALLS)) {
        const level = above ? 0 : loud * (rain[name] ?? 0) * LOUD[name], thick = Math.min(1, Math.max(0, (much - 0.3) / 0.35));
        fall(name, false, level * thick);
        fall(name, true, level * (1 - 0.7 * thick) * 1.3);
      }
      if (above || loud < 0.5) return;
      // What falls off the trees, the gutters and the roof of the shelter afterwards, each from its own side.
      if (drips > 0.05 && now() > drop) { drop = now() + rnd(0.2, 1.7) / drips; const f = rnd(620, 1600), side = rnd(-0.8, 0.8), k = rnd(0.35, 1) * drips; note({ long: 0.07, from: f, to: f * 1.75, level: 0.032 * k, side }); puff({ long: 0.02, from: 3000, Q: 2, level: 0.028 * k, side }); }
    },
  };
}
