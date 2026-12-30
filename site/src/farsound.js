// What is heard now and then from a long way off, and the birds: out of the tools of sound.js.

/** `towards(side, metres)` is a way in to the ears from there, and `every` does something once in a while. */
export function createFarSound({ ctx, now, rnd, puff, note, towards, noise, every }) {
  const swell = (param, from, points) => { param.setValueAtTime(0.0001, from); for (const [at, to] of points) param.linearRampToValueAtTime(to, from + at); };
  /** Something that goes past: noise and nodes into one level and one side, which both move. Returns the way in, and when it is over. */
  function past(long, level, { from = -0.8, to = 0.8, top = 900, peak = 0.5 } = {}) {
    const t = now() + 0.05, g = new GainNode(ctx, { gain: 0 }), pan = new StereoPannerNode(ctx, { pan: from }), air = new BiquadFilterNode(ctx, { type: "lowpass", frequency: top, Q: 0.3 });
    swell(g.gain, t, [[long * peak * 0.6, level * 0.35], [long * peak, level], [long * (peak + (1 - peak) * 0.45), level * 0.4], [long, 0]]);
    pan.pan.setValueAtTime(from, t); pan.pan.linearRampToValueAtTime(to, t + long);
    air.connect(g).connect(pan).connect(towards(0, 0, long + 2));
    return { into: air, t, end: t + long };
  }
  function rush({ into, t, end }, type, points, Q = 0.5, level = 1) {
    const s = new AudioBufferSourceNode(ctx, { buffer: noise(), loop: true }), f = new BiquadFilterNode(ctx, { type, Q, frequency: points[0] }), g = new GainNode(ctx, { gain: level });
    points.forEach((v, i) => { if (i) f.frequency.linearRampToValueAtTime(v, t + ((end - t) * i) / (points.length - 1)); else f.frequency.setValueAtTime(v, t); });
    s.connect(f).connect(g).connect(into);
    s.start(t, rnd(0, 5)); s.stop(end);
  }
  function tone({ into, t, end }, wave, points, level) {
    const o = new OscillatorNode(ctx, { type: wave }), g = new GainNode(ctx, { gain: level });
    points.forEach(([at, v], i) => (i ? o.frequency.linearRampToValueAtTime(v, t + at) : o.frequency.setValueAtTime(v, t + at)));
    o.connect(g).connect(into);
    o.start(t); o.stop(end);
  }

  const FAR = {
    /** Wheels on rail joints in fours, a motor under them, and a lot of air. `far` is how far off the line is, and it runs from `from` to `to`. */
    train({ far = 360, from = -0.8, to = 0.8 } = {}) {
      const long = rnd(17, 25), p = past(long, 0.34 / (1 + (far / 160) ** 1.2), { from, to, top: 1500 / (1 + far / 500) });
      rush(p, "lowpass", [160, 330, 170], 0.6, 1.4);
      rush(p, "bandpass", [620, 860, 560], 1.2, 0.22);
      const pitch = rnd(150, 210);
      tone(p, "triangle", [[0, pitch * 1.03], [long * 0.45, pitch * 1.02], [long * 0.6, pitch * 0.96], [long, pitch * 0.94]], 0.05);
      const gap = rnd(1.25, 1.6);
      for (let at = 1; at < long - 1.5; at += gap) for (const k of [0, 0.13, 0.5, 0.63]) puff({ at: at + k * gap + rnd(0, 0.012), long: 0.07, from: 520, to: 210, Q: 1.4, level: 0.5, into: p.into });
    },
    /** A jet high up, lower as it goes away than as it came. */
    plane() {
      const long = rnd(34, 52), dir = Math.random() < 0.5 ? -1 : 1, p = past(long, 0.052, { from: -0.5 * dir, to: 0.6 * dir, top: 1100, peak: 0.45 });
      rush(p, "bandpass", [430, 520, 300, 190], 0.5, 1.2);
      rush(p, "lowpass", [150, 170, 120], 0.4, 1.3);
      const pitch = rnd(300, 380);
      tone(p, "sine", [[0, pitch * 1.1], [long * 0.35, pitch * 1.08], [long * 0.6, pitch * 0.92], [long, pitch * 0.88]], 0.02);
    },
    /** Several streets away, going up and down, and never coming here. */
    siren() {
      const long = rnd(15, 26), p = past(long, 0.017, { from: rnd(-0.8, 0.8), to: rnd(-0.8, 0.8), top: 1250, peak: rnd(0.35, 0.65) }), points = [];
      const yelps = rnd(0.3, 0.6) * long;
      for (let at = 0, up = false; at < long; at += at > yelps && at < yelps + 5 ? 0.17 : 2.1) { const near = 1.02 - 0.05 * (at / long); points.push([at, (up ? 1270 : 640) * near]); up = !up; }
      tone(p, "triangle", points, 0.8);
      tone(p, "sine", points.map(([at, f]) => [Math.min(long, at + 0.34), f]), 0.3);
    },
    /** One car, streets off, at an hour when there is only the one. */
    car() { const long = rnd(8, 14), dir = Math.random() < 0.5 ? -1 : 1, p = past(long, 0.06, { from: -0.8 * dir, to: 0.8 * dir, top: 800 }); rush(p, "bandpass", [340, 520, 300], 0.5, 1); rush(p, "lowpass", [120, 160, 110], 0.5, 0.8); },
    /** A tawny owl some way off: one long note, a wait, and then a shaken one. Now and then another says two sharp ones back. */
    owl() {
      const base = rnd(690, 760), side = rnd(-0.8, 0.8), into = towards(side, 45), level = 0.026;
      note({ long: 0.7, attack: 0.12, from: base * 0.97, to: base, level, into }); note({ at: 2.6, long: 0.16, attack: 0.05, from: base * 0.95, to: base * 0.96, level: level * 0.6, into }); note({ at: 2.95, long: 1.3, attack: 0.1, from: base, to: base * 0.94, level, shake: 13, into });
      if (Math.random() < 0.4) { const back = towards(-side, 80); for (const at of [5.2, 5.75]) { note({ at, long: 0.2, attack: 0.03, from: 1150, to: 1720, level: 0.012, into: back }); note({ at: at + 0.18, long: 0.14, from: 1720, to: 1300, level: 0.009, into: back }); } }
    },
    /** A vixen in midwinter screams, a few times over; at any other time of year a fox barks in threes. */
    vixen({ winter = true } = {}) {
      const into = towards(rnd(-0.9, 0.9), 70, 24);
      if (winter) for (let i = 0, at = 0, n = 3 + Math.floor(rnd(0, 3)); i < n; i++, at += rnd(2.4, 4.5)) for (const [k, wave, level] of [[1, "sawtooth", 0.03], [1.51, "sawtooth", 0.014], [2.02, "triangle", 0.012]]) { const f = rnd(560, 640) * k; note({ at, long: 0.24, attack: 0.05, from: f, to: f * 1.5, wave, level, into, shake: 38 }); note({ at: at + 0.2, long: 0.6, attack: 0.03, from: f * 1.5, to: f * 0.95, wave, level, into, shake: 31 }); if (k === 1) puff({ at: at + 0.05, long: 0.75, attack: 0.1, from: 1500, to: 1000, Q: 1.5, level: 0.09, into }); }
      else for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const at = r * 3.1 + i * 0.34; note({ at, long: 0.13, attack: 0.015, from: 620, to: 390, wave: "sawtooth", level: 0.022, into }); puff({ at, long: 0.12, from: 900, to: 600, Q: 1.5, level: 0.07, into }); }
    },
    /** A robin: thin, quick, falling, and never the same twice. */
    robin({ level = 0.035, far = 14 } = {}) { const into = towards(rnd(-0.8, 0.8), far); let at = 0, f = rnd(4200, 6200); for (let i = 0, n = 6 + Math.floor(rnd(0, 9)); i < n; i++) { const l = rnd(0.05, 0.24), to = f * rnd(0.72, 1.22); note({ at, long: l, from: f, to: Math.min(7600, Math.max(2500, to)), level: level * rnd(0.5, 1), attack: 0.012, shake: Math.random() < 0.35 ? rnd(24, 38) : 0, into }); at += l * rnd(0.8, 1.3); f = Math.min(7200, Math.max(2700, to * rnd(0.85, 1.15))); } },
    /** A wood pigeon says the same five notes all its life: one, two long ones, two short. */
    pigeon({ level = 0.034 } = {}) { const into = towards(rnd(-0.8, 0.8), 20, 16); let at = 0; const base = rnd(430, 470); for (let r = 0; r < 3; r++) for (const [p, l, gap] of [[0.93, 0.28, 0.1], [1.06, 0.56, 0.1], [1, 0.5, 0.2], [0.97, 0.24, 0.1], [0.95, 0.26, 0.32]]) { note({ at, long: l, from: base * p, to: base * p * 0.97, attack: 0.07, level, shake: 21, into }); note({ at, long: l, from: base * p * 0.5, attack: 0.08, level: level * 0.5, into }); at += l + gap; } },
    /** A blackbird: a few round notes, slowly, and then something scribbled on the end. */
    blackbird({ level = 0.04 } = {}) { const into = towards(rnd(-0.9, 0.9), rnd(15, 60)); let at = 0; for (let i = 0, n = 3 + Math.floor(rnd(0, 4)); i < n; i++) { const f = rnd(1650, 2700), l = rnd(0.12, 0.34); note({ at, long: l, attack: 0.03, from: f, to: f * rnd(0.82, 1.2), level, into }); at += l * rnd(0.9, 1.3); } for (let i = 0; i < 5; i++) note({ at: at + i * 0.05, long: 0.045, from: rnd(3600, 6200), to: rnd(3200, 5200), level: level * 0.3, into }); },
    /** The same two notes, one high and one low, like a small pump. */
    tit({ level = 0.025 } = {}) { const into = towards(rnd(-0.9, 0.9), rnd(15, 50)), f = rnd(3900, 4500); for (let i = 0, n = 4 + Math.floor(rnd(0, 5)); i < n; i++) { note({ at: i * 0.36, long: 0.15, attack: 0.015, from: f, level, into }); note({ at: i * 0.36 + 0.17, long: 0.15, attack: 0.015, from: f * 0.76, level, into }); } },
    /** A wren, which is all trill and far too loud for its size. */
    wren({ level = 0.022 } = {}) { const into = towards(rnd(-0.9, 0.9), rnd(12, 40)); let at = 0; for (const [n, gap] of [[7, 0.09], [16, 0.035], [6, 0.1], [22, 0.03]]) { const f = rnd(4600, 6600); for (let i = 0; i < n; i++) { note({ at, long: gap * 0.8, from: f * (i % 2 ? 1.12 : 1), to: f * 0.92, level, into }); at += gap; } } },
    /** Blackbirds going to bed: a hard note over and over, and quicker. */
    chink({ level = 0.035 } = {}) { const into = towards(rnd(-0.9, 0.9), rnd(12, 35)); let at = 0, gap = 0.5; for (let i = 0, n = 7 + Math.floor(rnd(0, 9)); i < n; i++) { note({ at, long: 0.045, attack: 0.003, from: 2950, to: 2500, wave: "triangle", level, into }); at += gap; gap = Math.max(0.15, gap * 0.88); } },
  };
  return {
    FAR,
    /** What there is to hear at this hour. `often` and `birds` are from sim/heard.js, and `rail` is the train's way past. */
    scene({ often = {}, birds = {}, rail = null, winter = true, town = false, gone = 1 }) {
      for (const name of ["train", "plane", "siren", "car", "owl", "vixen"]) if (often[name] && (name !== "train" || rail)) every(name, often[name] * 0.5, often[name] * 1.5, () => FAR[name](name === "train" ? rail : { winter }));
      const { chorus = 0, dusk = 0, robin = 0, pigeon = 0 } = birds, quiet = (town ? 0.5 : 1) * gone;
      if (chorus > 0.05) for (const [name, least] of [["blackbird", 2.5], ["robin", 3.5], ["wren", 7], ["tit", 6]]) every(`dawn ${name}`, least / chorus, (least * 2.4) / chorus, () => FAR[name]());
      if (dusk > 0.05) { every("chink", 3 / dusk, 9 / dusk, () => FAR.chink({ level: 0.035 * quiet })); every("last robin", 5 / dusk, 13 / dusk, () => FAR.robin({ level: 0.05 * quiet })); }
      if (robin > 0.1) every("robin", 7 / robin, 26 / robin, () => FAR.robin({ level: 0.05 * quiet }));
      if (pigeon > 0.4) every("pigeon", 16, 50, () => FAR.pigeon({ level: 0.034 * quiet * pigeon }));
    },
  };
}
