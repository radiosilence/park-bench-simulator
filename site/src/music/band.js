// The instruments. Whatever is struck or plucked is worked out once as plain numbers and played back from memory, which
// is cheap; whatever is blown or held is made of oscillators while it lasts. There are no recordings.
const TAU = Math.PI * 2, sin = Math.sin, exp = Math.exp;
export const hz = (key) => 440 * 2 ** ((key - 69) / 12);
const noise = () => Math.random() * 2 - 1;
const low = (rate, f) => { const k = 1 - exp((-TAU * f) / rate); let y = 0; return (x) => (y += (x - y) * k); };
const high = (rate, f) => { const l = low(rate, f); return (x) => x - l(x); };
const both = (f, g) => (x) => g(f(x));
/** Six square waves that agree on nothing, which is what a cymbal is. */
const metal = (t) => { let s = 0; for (const f of [2093, 3141, 4207, 5431, 6793, 8219]) s += sin(TAU * f * t) > 0 ? 1 : -1; return s / 6; };

/** Seconds, and what makes the sample at each time `t`. */
const DRUMS = {
  kick: [0.36, () => (t) => sin(TAU * (54 * t + 3.1 * (1 - exp(-t * 34)))) * exp(-t * 8.5) * 1.05 + noise() * exp(-t * 420) * 0.25],
  thud: [0.42, () => (t) => sin(TAU * (57 * t + 1.7 * (1 - exp(-t * 28)))) * exp(-t * 7.5)],
  tight: [0.22, () => (t) => sin(TAU * (61 * t + 2.7 * (1 - exp(-t * 52)))) * exp(-t * 14) + noise() * exp(-t * 500) * 0.3],
  snare: [0.32, (rate) => { const h = high(rate, 1700); return (t) => sin(TAU * (184 * t + 1.1 * (1 - exp(-t * 40)))) * exp(-t * 21) * 0.6 + sin(TAU * 331 * t) * exp(-t * 30) * 0.25 + h(noise()) * exp(-t * 17) * 0.55; }],
  rim: [0.1, () => (t) => (sin(TAU * 1660 * t) * exp(-t * 85) + sin(TAU * 474 * t) * exp(-t * 55) * 0.8 + noise() * exp(-t * 260) * 0.35) * 0.7],
  clap: [0.34, (rate) => { const f = both(high(rate, 750), low(rate, 3600)); return (t) => f(noise()) * (t < 0.031 ? exp(-(t % 0.0105) * 170) : exp(-(t - 0.031) * 16)) * 1.5; }],
  hat: [0.09, (rate) => { const h = both(high(rate, 5600), high(rate, 5600)); return (t) => h(metal(t) * 0.6 + noise() * 0.6) * exp(-t * 62) * 1.3; }],
  open: [0.42, (rate) => { const h = both(high(rate, 6200), high(rate, 6200)); return (t) => h(metal(t) * 0.6 + noise() * 0.6) * exp(-t * 9.5) * Math.min(1, (0.42 - t) * 20); }],
  ride: [0.6, (rate) => { const h = both(high(rate, 4800), high(rate, 4800)); return (t) => (h(metal(t * 0.93)) * exp(-t * 7) * 0.6 + sin(TAU * 3270 * t) * exp(-t * 26) * 0.18) * Math.min(1, (0.6 - t) * 10); }],
  shaker: [0.13, (rate) => { const h = high(rate, 5200); return (t) => h(noise()) * (t < 0.022 ? t / 0.022 : exp(-(t - 0.022) * 36)) * 0.6; }],
  conga: [0.32, () => (t) => (sin(TAU * (208 * t + 0.55 * (1 - exp(-t * 55)))) * exp(-t * 13) + noise() * exp(-t * 170) * 0.16) * 0.8],
  brush: [0.26, (rate) => { const f = both(high(rate, 2200), low(rate, 7500)); return (t) => f(noise()) * sin((t / 0.26) * Math.PI) ** 1.5 * 0.5; }],
  block: [0.12, () => (t) => (sin(TAU * 932 * t) * exp(-t * 48) + 0.4 * sin(TAU * 1487 * t) * exp(-t * 70)) * 0.7],
  crash: [1.9, (rate) => { const h = high(rate, 3800); return (t) => h(noise() * 0.7 + metal(t) * 0.4) * exp(-t * 2.5) * Math.min(1, (1.9 - t) * 4) * 0.7; }],
};
const partials = (list) => (f, t) => { let s = 0; for (const [n, a, d] of list) s += sin(TAU * f * n * t) * a * exp(-t * d); return s; };
const HAMMER = partials([1, 2, 3, 4, 5, 6, 7].map((n) => [n * Math.sqrt(1 + 0.0004 * n * n), 0.5 / n ** 1.05, 1.4 + 0.95 * n])), DRAWBARS = partials([[0.5, 0.2, 0], [1, 0.42, 0], [2, 0.26, 0], [3, 0.14, 0], [4, 0.08, 0], [3, 0.2, 13]]);
const CHOP = partials([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, 0.55 / n, 15 + 2.2 * n])), REED = partials([1, 2, 3, 4, 5, 6, 7].map((n) => [n, 0.24 / n ** 0.75, 0])), BELL = partials([[1, 0.6, 4], [2.76, 0.28, 8], [5.4, 0.12, 15]]);
/** The same for whatever has a note: seconds, and what makes a sample of a pitch `f`. */
const KEYED = {
  piano: [1.5, (f) => (t) => HAMMER(f, t) + noise() * exp(-t * 190) * 0.05],
  tine: [2.4, (f) => { const top = f > 420 ? 7 : 14; return (t) => sin(TAU * f * t + sin(TAU * f * t) * 1.15 * exp(-t * 3.2)) * exp(-t * 1.9) * 0.55 + sin(TAU * f * top * t) * exp(-t * 20) * 0.06; }],
  organ: [0.7, (f) => (t) => DRAWBARS(f, t) * Math.min(1, t * 220)],
  chop: [0.26, (f) => (t) => CHOP(f, t)],
  squeeze: [0.6, (f) => (t) => (REED(f, t) + REED(f * 1.007, t) * 0.8) * Math.min(1, t * 38)],
  bell: [1.3, (f) => (t) => BELL(f, t)],
};
/** A plucked string: a burst of noise running round a loop of just the right length. */
function string(rate, f) {
  const n = Math.floor(rate * 2.1), d = new Float32Array(n), period = rate / f - 0.5, whole = Math.floor(period), part = period - whole, soft = low(rate, 2600);
  let before = 0;
  for (let i = 0; i < n; i++) {
    if (i <= whole + 1) { d[i] = soft(noise()) * 1.6; continue; }
    const a = d[i - whole] * (1 - part) + d[i - whole - 1] * part;
    d[i] = (a + before) * 0.5 * 0.9966;
    before = a;
  }
  for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (rate * 0.2));
  return d;
}

const TONES = { dub: [1, 0.42, 0.2, 0.08, 0.04], round: [1, 0.62, 0.42, 0.28, 0.18, 0.12, 0.08], sub: [1, 0.3, 0.12, 0.05], tuba: [1, 0.85, 0.6, 0.32, 0.18, 0.1, 0.05], upright: [1, 0.6, 0.34, 0.2, 0.1, 0.05], melodica: [1, 0.3, 0.62, 0.2, 0.34, 0.12, 0.18, 0.06, 0.08], flute: [1, 0.22, 0.09, 0.03], whistle: [1, 0.03], quack: [1, 0.9, 0.85, 0.7, 0.6, 0.55, 0.45, 0.4, 0.3, 0.25] };
/** How each held sound opens: attack, and where its filter starts and settles, in hertz. */
const SHAPES = { dub: [0.012, 480, 420], round: [0.005, 1500, 330], sub: [0.012, 700, 480], tuba: [0.028, 380, 640], upright: [0.006, 1500, 380], melodica: [0.045, 2600, 3400], flute: [0.06, 2400, 3200], whistle: [0.035, 6000, 6000], quack: [0.02, 1500, 900] };

/** How loud each stands beside the others, so that a tune's own levels can be thought of as how hard a thing is hit. */
const DESK = {
  kick: 0.8, thud: 0.72, tight: 0.85, snare: 1.4, rim: 2, clap: 1.5, hat: 2.6, open: 2.4, ride: 2.6, shaker: 2.4, conga: 1.3, brush: 1.9, block: 1.2, crash: 1.4,
  piano: 1.35, tine: 1.15, organ: 1.4, chop: 2.7, squeeze: 1.3, bell: 1.4, string: 1.5, pad: 1.3,
  dub: 0.62, round: 0.62, sub: 0.56, tuba: 0.72, upright: 0.66, melodica: 1.9, flute: 1.5, whistle: 0.72, quack: 1.5,
};

/** Everything needed to play one tune once, into `out`. `rnd` gives the same accidents every time. */
export function createBand(ctx, out, { beat, echo = 0.75, wet = 0.35, stock = new Map() }) {
  const mix = new GainNode(ctx), pump = new GainNode(ctx), waves = {}, held = 24000;
  pump.connect(mix).connect(out);
  // A tape echo: each time round is duller, thinner and slightly out of tune.
  const loop = new DelayNode(ctx, { maxDelayTime: 3, delayTime: echo * beat }), back = new GainNode(ctx, { gain: 0.52 }), throws = new GainNode(ctx), drift = new OscillatorNode(ctx, { frequency: 0.37 }), wander = new GainNode(ctx, { gain: 0.0007 });
  throws.connect(loop);
  loop.connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 340, Q: 0.4 })).connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: 2300, Q: 0.4 })).connect(back).connect(loop);
  back.connect(new GainNode(ctx, { gain: 0.8 })).connect(mix);
  drift.connect(wander).connect(loop.delayTime);
  drift.start();
  // The room it was made in, which is nobody's.
  if (!stock.has("hall")) { const n = Math.floor(ctx.sampleRate * 1.5), b = new AudioBuffer({ length: n, sampleRate: ctx.sampleRate }), d = b.getChannelData(0), l = low(ctx.sampleRate, 3800); for (let i = 0; i < n; i++) d[i] = l(noise()) * (1 - i / n) ** 3.4 * Math.min(1, i / 300); stock.set("hall", b); }
  const hall = new ConvolverNode(ctx, { buffer: stock.get("hall") }), sends = new GainNode(ctx);
  sends.connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 260 })).connect(hall).connect(new GainNode(ctx, { gain: wet })).connect(mix);

  function buffer(name, key) {
    const id = key === undefined ? name : `${name} ${key}`;
    if (stock.has(id)) return stock.get(id);
    const rate = key === undefined ? ctx.sampleRate : held;
    let d;
    if (name === "string") d = string(rate, hz(key));
    else { const [long, make] = key === undefined ? DRUMS[name] : KEYED[name], n = Math.floor(long * rate), f = key === undefined ? make(rate) : make(hz(key)); d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = f(i / rate) * Math.min(1, (n - i) / (rate * 0.01)); }
    const b = new AudioBuffer({ length: d.length, sampleRate: rate });
    b.copyToChannel(d, 0);
    stock.set(id, b);
    return b;
  }
  function patch(node, { echo = 0, hall = 0, pumped = false }) {
    node.connect(pumped ? pump : mix);
    if (echo) node.connect(new GainNode(ctx, { gain: echo })).connect(throws);
    if (hall) node.connect(new GainNode(ctx, { gain: hall })).connect(sends);
  }
  function strike(b, t, level, { rate = 1, long, cut, ...how }) {
    const s = new AudioBufferSourceNode(ctx, { buffer: b, playbackRate: rate }), g = new GainNode(ctx, { gain: level });
    (cut ? s.connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: cut, Q: 0.5 })) : s).connect(g);
    patch(g, how);
    s.start(t);
    if (long) { g.gain.setValueAtTime(level, t + long); g.gain.linearRampToValueAtTime(0, t + long + 0.05); s.stop(t + long + 0.06); }
  }
  return {
    out: mix,
    hit(name, t, level = 1, how = {}) { strike(buffer(name), t, level * DESK[name], how); },
    /** One or more notes at once on something struck: piano, tine, organ, chop, squeeze, bell or string. */
    strike(name, t, keys, long, level = 0.5, how = {}) { for (const key of [keys].flat()) strike(buffer(name, key), t, level * DESK[name], { ...how, long }); },
    /** One held note: a bass, or something blown. `from` is a key to slide up or down from. */
    hold(name, t, key, long, level = 0.5, { from, shake = 0, ...how } = {}) {
      waves[name] ??= new PeriodicWave(ctx, { real: new Float32Array(TONES[name].length + 1), imag: new Float32Array([0, ...TONES[name]]) });
      level *= DESK[name];
      const [attack, open, settle] = SHAPES[name], o = new OscillatorNode(ctx, { type: "custom", periodicWave: waves[name], frequency: hz(from ?? key) }), f = new BiquadFilterNode(ctx, { type: name === "quack" ? "bandpass" : "lowpass", frequency: open, Q: name === "quack" ? 1.8 : 0.6 }), g = new GainNode(ctx, { gain: 0 }), end = t + long;
      if (from !== undefined) { o.frequency.setValueAtTime(hz(from), t); o.frequency.exponentialRampToValueAtTime(hz(key), t + Math.min(0.09, long * 0.4)); }
      if (name === "quack") { o.frequency.setValueAtTime(hz(key) * 1.08, t); o.frequency.exponentialRampToValueAtTime(hz(key) * 0.97, end); }
      if (shake) { const v = new OscillatorNode(ctx, { frequency: 5.3 }), depth = new GainNode(ctx, { gain: 0 }); depth.gain.setValueAtTime(0, t + 0.12); depth.gain.linearRampToValueAtTime(shake, t + 0.45); v.connect(depth).connect(o.detune); v.start(t); v.stop(end + 0.2); }
      f.frequency.setValueAtTime(open, t);
      f.frequency.setTargetAtTime(settle, t + attack, 0.06);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + attack);
      g.gain.setTargetAtTime(level * 0.72, t + attack, 0.22);
      g.gain.setTargetAtTime(0, Math.max(t + attack, end - 0.03), 0.022);
      o.connect(f).connect(g);
      patch(g, how);
      o.start(t);
      o.stop(end + 0.16);
    },
    /** A chord that comes up like a curtain, its filter opening from `cut` to `to`. */
    pad(t, keys, long, level = 0.1, { cut = 700, to = cut, ...how } = {}) {
      level *= DESK.pad;
      const f = new BiquadFilterNode(ctx, { type: "lowpass", frequency: cut, Q: 0.7 }), g = new GainNode(ctx, { gain: 0 });
      f.frequency.setValueAtTime(cut, t);
      f.frequency.exponentialRampToValueAtTime(to, t + long);
      const rise = Math.min(0.35, long * 0.3);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + rise);
      g.gain.setValueAtTime(level, t + long - 0.05);
      g.gain.linearRampToValueAtTime(0, t + long + 0.25);
      for (const key of keys) for (const detune of [-7, 6]) { const o = new OscillatorNode(ctx, { type: "sawtooth", frequency: hz(key), detune }); o.connect(f); o.start(t); o.stop(t + long + 0.3); }
      f.connect(g);
      patch(g, how);
    },
    /** Everything `pumped` makes way for the drum, and comes back. */
    dip(t, depth = 0.6, long = 0.24) { pump.gain.setTargetAtTime(1 - depth, t, 0.006); pump.gain.setTargetAtTime(1, t + 0.05, long / 2.5); },
    /** Has the echo feed on itself for a while, so that whatever is in it goes round and round, and sinks in pitch by `sink` of an octave or so if it is wound down. */
    feed(t, much, long, sink = 0) {
      back.gain.setTargetAtTime(much, t, 0.08);
      back.gain.setTargetAtTime(0.52, t + long, 0.25);
      if (!sink) return;
      const { value } = loop.delayTime;
      loop.delayTime.setValueAtTime(value, t + long * 0.5);
      loop.delayTime.linearRampToValueAtTime(value * (1 + sink), t + long);
      loop.delayTime.linearRampToValueAtTime(value, t + long + 1.5);
    },
    /** Ends it, over `seconds`, with whatever was still to come. */
    stop(seconds = 0.12) { const t = ctx.currentTime; mix.gain.setValueAtTime(1, t); mix.gain.linearRampToValueAtTime(0, t + seconds); setTimeout(() => { mix.disconnect(); loop.disconnect(); drift.stop(); }, seconds * 1000 + 120); },
  };
}
