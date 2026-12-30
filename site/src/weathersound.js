// Rain, wind and thunder, out of the same noise as everything else in sound.js, which hands over its tools.

/** Turns what the sky is doing into sound. `bed` makes a noise that never stops, `puff` and `note` ones that do. */
export function createWeatherSound({ now, rnd, glide, bed, puff, note }) {
  const fine = bed({ type: "highpass", frequency: 3800, Q: 0.2 }), patter = bed({ type: "bandpass", frequency: 1300, Q: 0.5 }), roar = bed({ type: "lowpass", frequency: 480, Q: 0.3 }), blow = bed({ type: "lowpass", frequency: 340, Q: 0.7 }), howl = bed({ type: "bandpass", frequency: 460, Q: 5 });
  let drop = 0;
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
    /** `sky` is what sim/weather.js says of this minute, `gust` how much of a gust there is, `loud` how much of any of it is let through. */
    scene(sky, { gust = 0, loud = 1, above = false, leaf = 1, town = false }) {
      const { rain = 0, snow = 0, wind = 0, gust: most = wind, drips = 0, lying = 0 } = sky, wet = Math.min(1, Math.sqrt(rain / 6)), blows = wind + (most - wind) * gust, hard = Math.min(1, Math.max(0, (blows - 3) / 22)), muffled = 1 - 0.35 * Math.min(1, lying / 4);
      glide(fine.g.gain, loud * wet * 0.05, 0.8);
      glide(patter.g.gain, loud * wet * (town ? 0.09 : 0.06 + 0.08 * leaf), 0.8);
      glide(roar.g.gain, loud * wet ** 3 * 0.3, 1.2);
      glide(blow.g.gain, loud * muffled * hard ** 1.4 * (above ? 0.9 : 0.6), 0.7);
      glide(blow.f.frequency, 240 + 420 * hard, 0.7);
      glide(howl.g.gain, loud * Math.max(0, hard - 0.35) * 0.16, 0.8);
      glide(howl.f.frequency, 330 + 330 * hard, 0.9);
      if (above || loud < 0.5) return muffled;
      // Single drops nearby, and those that fall off the trees afterwards.
      for (let n = rain > 0.05 ? wet * 5 * Math.random() : 0; n > 0.5; n--) puff({ at: rnd(0, 0.2), long: rnd(0.012, 0.03), from: rnd(1400, 4200), Q: 2.5, level: rnd(0.02, 0.07) });
      if (drips > 0.05 && now() > drop) { drop = now() + rnd(0.25, 1.6) / drips; const f = rnd(700, 1500); note({ long: 0.07, from: f, to: f * 1.7, level: 0.035 * drips }); puff({ long: 0.02, from: 3000, Q: 2, level: 0.03 }); }
      return snow > 0.05 ? muffled * 0.7 : muffled;
    },
  };
}
