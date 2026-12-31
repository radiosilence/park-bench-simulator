// Every sound is made here, in the browser, out of noise and a few plain waves. Nothing plays until it is asked for.
const RATE = 0.6; // seconds the tune is written ahead of the clock

import { createSpeaker } from "./speaker.js";
import { reply } from "./sim/acoustics.js";
import { createWeatherSound } from "./weathersound.js";
import { createFarSound } from "./farsound.js";
import { createNearSound } from "./nearsound.js";
import { bedsOf } from "./sim/heard.js";

/** Two rows of houses either side of a road, as sim/acoustics.js would find them, and a shop's tiles. */
const STREET = { met: [], hard: Array.from({ length: 72 }, (_, i) => Math.min(60, 9.5 / Math.max(0.05, Math.abs(Math.sin((i / 36) * Math.PI))))), trees: 0 };
STREET.hard.forEach((d, i) => { if (d < 40) STREET.met.push({ d, a: (i / 36) * Math.PI, soft: 0.12, size: 0.55 }); });

/** Everything the page can be heard doing. `context` makes what it is played through, and `only` names the parts to be heard, for tools/listen.mjs. `source` is what the little speaker plays, and `party` what somebody else's big one does; see music/tape.js for what one has to be. */
export function createSound(source, party, { context = () => new AudioContext(), only = null } = {}) {
  let ctx = null, on = false, master, speaker, stack = null, ears, opened = false, tone, dry, room, hiss, beds = {}, all = [], out, wall, mine, near, back, tiles, weather, far, close, mood = {}, timers = {};
  const now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), hz = (note) => 440 * 2 ** ((note - 69) / 12);

  function build() {
    ctx = context();
    const mix = new GainNode(ctx, { gain: 0.85 }), squash = new DynamicsCompressorNode(ctx, { threshold: -16, ratio: 5, attack: 0.004, release: 0.2 });
    // The last gate, which everything goes through, and a lid past which nothing is let out however many things happen at once.
    const lid = new Float32Array(1025).map((_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.2 * Math.tanh((a - 0.7) / 0.2)); });
    master = new GainNode(ctx, { gain: 0 });
    master.connect(new WaveShaperNode(ctx, { curve: lid })).connect(ctx.destination);
    tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 16000 }); // closed eyes and shade take the top off
    dry = new GainNode(ctx);
    dry.connect(tone).connect(mix).connect(squash).connect(master);
    ears = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 18000, Q: 0.4 });
    ears.connect(master);
    speaker = createSpeaker(ctx, ears);
    // A phone takes the sound away for a call or a locked screen, and does not always give it back by itself.
    for (const type of ["visibilitychange", "pointerup", "keydown"]) document.addEventListener(type, () => { if (on && ctx.state !== "running" && !document.hidden) ctx.resume(); });
    // A small wooden room for the tune, and for nothing else: outdoors has no walls.
    const length = ctx.sampleRate * 1.6, tail = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: ctx.sampleRate });
    for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); for (let i = 0; i < length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2; }
    room = new GainNode(ctx, { gain: 0.8 });
    const wet = new ConvolverNode(ctx, { buffer: tail }), damp = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 2600 });
    room.connect(mix);
    room.connect(damp).connect(wet).connect(new GainNode(ctx, { gain: 0.16 })).connect(mix);
    hiss = new AudioBuffer({ length: ctx.sampleRate * 7, sampleRate: ctx.sampleRate });
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Out of doors goes through one filter, which is open until there is a shop round whoever listens. What is close by, and what
    // they do themselves, comes back off the walls as well, or off the tiles.
    out = new GainNode(ctx); wall = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 18000, Q: 0.3 }); mine = new GainNode(ctx); near = new GainNode(ctx);
    out.connect(wall).connect(dry); mine.connect(dry); near.connect(out);
    const answer = (ears) => { const send = new GainNode(ctx, { gain: 0 }), buffer = new AudioBuffer({ length: ears[0].length, numberOfChannels: 2, sampleRate: ctx.sampleRate }); ears.forEach((ear, i) => buffer.copyToChannel(ear, i)); send.connect(new ConvolverNode(ctx, { disableNormalization: true, buffer })).connect(dry); mine.connect(send); return send; };
    back = answer(reply(STREET, 0, ctx.sampleRate)); near.connect(back);
    tiles = answer([0, 1].map(() => { const ear = new Float32Array(ctx.sampleRate * 0.4); for (let i = Math.round(ctx.sampleRate * 0.004); i < ear.length; i++) ear[i] = (Math.random() * 2 - 1) * 0.045 * Math.exp((-i / ctx.sampleRate) * 17); for (const ms of [7, 11, 16, 23]) ear[Math.round(ctx.sampleRate * (ms + rnd(0, 2)) / 1000)] += 0.22; return ear; }));

    beds.leaves = bed({ type: "bandpass", frequency: 3600, Q: 0.5 }, { name: "leaves" });
    beds.twigs = bed({ type: "bandpass", frequency: 1900, Q: 2.2 }, { name: "twigs" });
    beds.air = bed({ type: "lowpass", frequency: 260, Q: 0.4 }, { name: "air" });
    beds.road = bed({ type: "lowpass", frequency: 170, Q: 0.3 }, { name: "road" });
    beds.tyres = bed({ type: "bandpass", frequency: 760, Q: 0.5 }, { name: "tyres" });
    beds.hiss = bed({ type: "highpass", frequency: 2200, Q: 0.3 }, { name: "hiss" });
    beds.hum = bed({ type: "bandpass", frequency: 96, Q: 1.4 }, { name: "hum" });
    beds.hush = bed({ type: "bandpass", frequency: 640, Q: 0.35 }, { name: "hush" });
    beds.crowd = bed({ type: "bandpass", frequency: 1150, Q: 1.6 }, { into: mine, name: "crowd" });
    const tools = { ctx, now, rnd, glide, bed, towards, every, near, mine, noise: () => hiss, puff: (o) => puff({ into: out, ...o }), note: (o) => note({ into: out, ...o }) };
    weather = createWeatherSound(tools);
    far = createFarSound(tools);
    close = createNearSound(tools);
  }
  /**
   * A noise that never stops and never comes round again: two strands, one to each side, and each lets go every few seconds
   * and takes hold somewhere else in the same few seconds of noise. One that is not wanted has no strands.
   */
  function bed(filter, { buffer = hiss, into = out, name = null } = {}) {
    const f = new BiquadFilterNode(ctx, filter), g = new GainNode(ctx, { gain: 0 }), strands = [{ side: -0.65, one: null, until: 0 }, { side: 0.65, one: null, until: 0 }];
    let level = 0;
    f.connect(g).connect(into);
    const drop = (one, long) => { one.fade.gain.setValueAtTime(1, now()); one.fade.gain.linearRampToValueAtTime(0, now() + long); one.from.stop(now() + long + 0.1); one.from.onended = () => one.pan.disconnect(); };
    const it = {
      f, g,
      set(to, seconds = 0.6) { if (only && !only.includes(name)) return; level = to; glide(g.gain, to, seconds); if (to > 0.0002 && !strands[0].one) it.turn(); },
      turn() {
        for (const s of strands) {
          if (level <= 0.0002) { if (s.one && g.gain.value < 0.0004) { drop(s.one, 0.1); s.one = null; s.until = 0; } continue; }
          if (s.one && now() < s.until) continue;
          const from = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rnd(0.93, 1.07) }), fade = new GainNode(ctx, { gain: 0 }), pan = new StereoPannerNode(ctx, { pan: s.side + rnd(-0.2, 0.2) }), long = s.one ? 1.4 : 0.1;
          fade.gain.setValueAtTime(0, now()); fade.gain.linearRampToValueAtTime(1, now() + long);
          from.connect(fade).connect(pan).connect(f);
          from.start(now(), rnd(0, buffer.duration));
          if (s.one) drop(s.one, long);
          s.one = { from, fade, pan }; s.until = now() + rnd(4, 11);
        }
      },
    };
    all.push(it);
    return it;
  }
  const glide = (param, to, seconds = 0.5) => param.setTargetAtTime(to, now(), seconds);
  /** A short breath of noise through a filter that may sweep. */
  function puff({ at = 0, long = 0.1, level = 0.2, type = "bandpass", from = 2000, to = from, Q = 1, attack = 0.005, side = 0, into = mine }) {
    const t = now() + at, s = new AudioBufferSourceNode(ctx, { buffer: hiss }), f = new BiquadFilterNode(ctx, { type, Q }), g = new GainNode(ctx, { gain: 0 });
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    s.connect(f).connect(g).connect(side ? aside(side, into) : into);
    s.start(t, rnd(0, 3.5), long + 0.05);
  }
  function note({ at = 0, long = 0.3, level = 0.2, from = 440, to = from, wave = "sine", attack = 0.006, bend = "exponentialRampToValueAtTime", side = 0, into = mine, shake = 0 }) {
    const t = now() + at, o = new OscillatorNode(ctx, { type: wave }), g = new GainNode(ctx, { gain: 0 });
    o.frequency.setValueAtTime(from, t);
    o.frequency[bend](to, t + long * 0.9);
    if (shake) { const v = new OscillatorNode(ctx, { frequency: shake }), k = new GainNode(ctx, { gain: from * 0.03 }); v.connect(k).connect(o.frequency); v.start(t); v.stop(t + long); }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(g).connect(side ? aside(side, into) : into);
    o.start(t);
    o.stop(t + long + 0.02);
  }
  const aside = (side, into) => { const pan = new StereoPannerNode(ctx, { pan: side }); pan.connect(into); return pan; };
  /** A plucked string, by letting a burst of noise run round a short loop. */
  const strings = new Map();
  function pluck(key, { at = 0, level = 0.3, into = room, soft = 0.5 } = {}) {
    if (!strings.has(key)) {
      const rate = ctx.sampleRate, period = Math.round(rate / hz(key)), n = Math.floor(rate * 2.2), b = new AudioBuffer({ length: n, sampleRate: rate }), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < period; i++) d[i] = last += ((Math.random() * 2 - 1) - last) * (0.25 + 0.5 * (1 - soft));
      for (let i = period; i < n; i++) d[i] = (d[i - period] * 0.5 + d[i - period + (i > period ? -1 : 0)] * 0.5) * 0.9965;
      strings.set(key, b);
    }
    const s = new AudioBufferSourceNode(ctx, { buffer: strings.get(key) }), g = new GainNode(ctx, { gain: level });
    s.connect(g).connect(into);
    s.start(now() + at);
  }
  const step = (at, level = 0.1) => { puff({ at, long: 0.11, level, from: mood.place === "catford" ? 900 : 1900, to: 500, Q: 0.7, type: "bandpass" }); puff({ at: at + 0.05, long: 0.07, level: level * 0.6, from: 3200, to: 1500 }); };
  const gulp = (at) => { note({ at, long: 0.12, from: 170, to: 330, level: 0.3 }); note({ at: at + 0.07, long: 0.1, from: 420, to: 190, level: 0.13 }); };
  const crackle = (count, over, make) => { for (let i = 0; i < count; i++) make(rnd(0, over), i); };

  /** A few syllables from somebody across a room, each voice at its own pitch. */
  function murmur(much) {
    const deep = [104, 118, 176, 208][Math.floor(rnd(0, 4))], many = 2 + Math.floor(rnd(0, 6)), side = rnd(-0.7, 0.7), into = aside(side, mine);
    let at = 0;
    for (let i = 0; i < many; i++) { const long = rnd(0.09, 0.2), from = deep * rnd(0.92, 1.16); note({ at, long, from, to: from * rnd(0.86, 1.04), wave: "triangle", attack: 0.03, level: 0.028 * much, into }); puff({ at, long, attack: 0.03, from: rnd(420, 760), to: rnd(380, 900), Q: 3.5, level: 0.05 * much, into }); at += long * rnd(0.8, 1.25); }
  }
  const SOUNDS = {
    tea() { for (let i = 0; i < 26; i++) note({ at: 0.1 + i * 0.055, long: 0.07, from: 420 + i * 24 + rnd(-60, 60), to: 560 + i * 26, level: 0.05 }); puff({ at: 0.05, long: 1.6, attack: 0.2, from: 900, to: 2200, Q: 2, level: 0.1 }); },
    coffee() { puff({ long: 0.02, from: 1300, Q: 3, level: 0.4 }); note({ long: 0.05, from: 300, to: 180, level: 0.14 }); puff({ at: 0.32, long: 0.018, from: 2600, Q: 4, level: 0.3 }); },
    orange() { crackle(7, 0.7, (at) => puff({ at, long: 0.09, from: 1200, to: 2600, Q: 2.5, level: 0.14 })); },
    lager() { puff({ long: 0.03, from: 3800, Q: 3, level: 0.6 }); note({ at: 0.004, long: 0.05, from: 1900, to: 700, wave: "triangle", level: 0.2 }); puff({ at: 0.05, long: 0.7, type: "highpass", from: 5200, to: 7600, level: 0.3 }); crackle(16, 1.5, (at) => puff({ at: 0.4 + at, long: 0.012, type: "highpass", from: 6500, level: rnd(0.02, 0.07) })); },
    knitting() { for (const at of [0, 0.17, 0.42]) tick(at); },
    crossword() { SOUNDS.chapter(); },
    radio() { note({ long: 0.02, from: 1400, to: 500, level: 0.25, wave: "square" }); puff({ at: 0.06, long: 0.5, from: 700, to: 2900, Q: 4, level: 0.2 }); note({ at: 0.1, long: 0.42, from: 2600, to: 700, level: 0.03, wave: "sawtooth" }); },
    chapter() { puff({ long: 0.34, attack: 0.12, from: 1500, to: 5200, Q: 0.8, level: 0.2 }); puff({ at: 0.27, long: 0.1, from: 2500, to: 900, level: 0.14 }); },
    doze() { puff({ long: 1.7, attack: 0.7, from: 500, to: 320, Q: 1.5, level: 0.2 }); },
    wings() { puff({ long: 0.05, from: 900, to: 500, level: 0.24 }); crackle(5, 0.25, (at) => puff({ at: 0.06 + at, long: 0.04, from: 1800, Q: 1.5, level: 0.09 })); },
    burger() { crackle(16, 0.6, (at) => puff({ at, long: 0.03, from: rnd(2600, 5600), Q: 3, level: rnd(0.05, 0.2) })); },
    pop() { SOUNDS.lager(); },
    crisps() { crackle(22, 0.55, (at) => puff({ at, long: 0.025, from: rnd(2800, 7200), Q: 3, level: rnd(0.06, 0.26) })); puff({ at: 0.5, long: 0.05, from: 1500, to: 4200, level: 0.3 }); },
    pint() { SOUNDS.served(); },
    half() { SOUNDS.served(); },
    short() { SOUNDS.clink(); },
    soda() { SOUNDS.clink(); puff({ at: 0.1, long: 0.9, type: "highpass", from: 5200, to: 7600, level: 0.05 }); },
    nuts() { SOUNDS.crisps(); },
    roll() { SOUNDS.burger(); },
    cake() { SOUNDS.burger(); },
    /** Two glasses, and one of them put down. */
    clink({ level = 1 } = {}) { for (const [at, from] of [[0, rnd(2500, 3100)], [0.012, rnd(3900, 4600)], [0.07, rnd(2300, 2900)]]) note({ at, long: 0.35, from, wave: "sine", level: 0.05 * level }); puff({ at: 0.24, long: 0.05, from: 640, to: 320, level: 0.2 * level }); },
    /** A beer engine: the pull, the glass filling, and the pull again. */
    pours() { for (const at of [1.4, 2.5, 3.6]) { puff({ at, long: 0.95, attack: 0.25, from: 520, to: 1250, Q: 1.6, level: 0.14 }); puff({ at: at + 0.02, long: 0.06, from: 420, to: 240, level: 0.16 }); } },
    /** Milk under steam, and the jug knocked on the side. */
    steam() { puff({ at: 1.1, long: 2.3, attack: 0.18, from: 5200, to: 3100, Q: 0.7, level: 0.13 }); note({ at: 1.2, long: 2, from: 260, to: 420, wave: "sawtooth", level: 0.007 }); puff({ at: 3.6, long: 0.05, from: 900, to: 420, level: 0.3 }); },
    /** A heavy door, and the latch behind it. */
    door() { note({ long: 0.5, from: 96, to: 132, wave: "sawtooth", level: 0.012 }); puff({ long: 0.4, attack: 0.15, from: 300, to: 520, Q: 0.8, level: 0.12 }); puff({ at: 0.95, long: 0.09, from: 340, to: 160, level: 0.34 }); puff({ at: 1.02, long: 0.03, from: 1700, Q: 3, level: 0.12 }); },
    /** The bell behind a bar, rung by somebody who means it. */
    lastbell({ twice = false } = {}) { for (let i = 0; i < (twice ? 6 : 3); i++) for (const [from, level] of [[1180, 0.13], [2830, 0.05], [4410, 0.025]]) note({ at: i * 0.36 + (i > 2 ? 0.7 : 0), long: 1.5, from, wave: "sine", level }); },
    choc() { crackle(12, 0.45, (at) => puff({ at, long: 0.022, from: rnd(3600, 7600), Q: 4, level: rnd(0.04, 0.14) })); puff({ at: 0.62, long: 0.03, from: 2100, Q: 2.5, level: 0.4 }); },
    lolly() { SOUNDS.choc(); },
    cuppa() { puff({ long: 0.05, from: 900, to: 500, level: 0.18 }); puff({ at: 0.3, long: 0.9, attack: 0.15, from: 1300, to: 700, Q: 0.9, level: 0.1 }); },
    /** The two notes that a grocer's door gives, and heard from outside, `far` metres off on one `side`. */
    chime({ far = 0, side = 0 } = {}) { const much = far ? 1.3 * open(far) : 1, into = far ? towards(side, far) : undefined; for (const [at, from] of [[0, 988], [0.42, 784]]) { note({ at, long: 1.1, from, wave: "sine", level: 0.1 * much, into }); note({ at, long: 0.5, from: from * 3, wave: "sine", level: 0.02 * much, into }); } puff({ long: 0.14, from: 480, to: 250, level: 0.12 * much, into }); },
    /** The till reading the lines on a packet. */
    beep() { note({ long: 0.09, from: 2350, wave: "square", level: 0.03 }); },
    /** The bell over a shop door. */
    bell() { for (const [at, from] of [[0, 2093], [0.09, 1661], [0.34, 2093]]) note({ at, long: 0.9, from, wave: "triangle", level: at > 0.2 ? 0.035 : 0.07 }); puff({ long: 0.12, from: 500, to: 260, level: 0.1 }); },
    /** Something put down on a counter. */
    served() { puff({ long: 0.06, from: 700, to: 320, level: 0.3 }); puff({ at: 0.02, long: 0.12, from: 2600, to: 1500, level: 0.06 }); },
    lift() { puff({ long: 0.13, attack: 0.03, from: 900, to: 2400, level: 0.07 }); },
    swig() { gulp(0); gulp(0.33); if (Math.random() < 0.5) puff({ at: 0.75, long: 0.6, attack: 0.08, from: 900, to: 480, Q: 1.4, level: 0.14 }); },
    bite() { crackle(6, 0.2, (at) => puff({ at, long: 0.04, from: rnd(900, 2200), Q: 2, level: 0.18 })); },
    lighter() { for (const at of [0, 0.02]) puff({ at, long: 0.05, type: "highpass", from: 4200, level: 0.35 }); note({ at: 0.03, long: 0.02, from: 2400, to: 900, wave: "square", level: 0.08 }); puff({ at: 0.09, long: 0.75, attack: 0.05, from: 480, to: 900, Q: 0.6, level: 0.2 }); },
    breathe() { puff({ long: 1.5, attack: 0.18, from: 1500, to: 620, Q: 0.9, level: 0.13 }); },
    crush() { crackle(24, 0.55, (at) => { puff({ at, long: 0.03, from: rnd(1800, 5200), Q: 7, level: rnd(0.15, 0.5) }); }); note({ long: 0.16, from: 620, to: 210, wave: "triangle", level: 0.16 }); note({ at: 0.6, long: 0.09, from: 1500, to: 1350, wave: "triangle", level: 0.08 }); },
    twig() { puff({ long: 0.028, from: 2300, Q: 3, level: 0.6 }); puff({ at: 0.06, long: 0.09, from: 500, to: 260, level: 0.25 }); },
    right() { pluck(77, { into: mine, level: 0.3 }); pluck(84, { at: 0.13, into: mine, level: 0.32 }); },
    shuffle() { for (const at of [0, 0.24]) puff({ at, long: 0.22, attack: 0.06, from: 620, to: 1100, Q: 0.8, level: 0.2 }); note({ at: 0.36, long: 0.16, from: 210, to: 168, wave: "sawtooth", level: 0.025 }); },
    walk() { for (let i = 0; i < 6; i++) step(i * 0.36, 0.13 - i * 0.012); },
    /** One foot put down. */
step({ soft = 0, brisk = false, wet = 0, snow = 0 } = {}) {
      const much = brisk ? 1.4 : 1, turn = rnd(0.9, 1.12);
      if (snow > 0.5) { puff({ long: 0.2, attack: 0.03, from: 1500 * turn, to: 700, Q: 1.1, level: 0.11 * much }); for (let i = 0; i < 6; i++) puff({ at: rnd(0.02, 0.16), long: 0.02, from: rnd(1800, 3600), Q: 3, level: rnd(0.03, 0.1) * much }); return; }
      puff({ long: 0.11, level: 0.105 * much * (1 - 0.35 * soft), from: (1900 - 1000 * (1 - soft)) * turn, to: 500, Q: 0.7, type: "bandpass" });
      if (soft < 0.8) { note({ long: 0.045, from: 210 * turn, to: 120, level: 0.075 * much * (1 - soft) }); puff({ at: 0.055, long: 0.05, level: 0.058 * much * (1 - 0.6 * soft), from: 3000 * turn, to: 1500 }); } else puff({ at: 0.03, long: 0.16, attack: 0.05, level: 0.044 * much, from: 4200 * turn, to: 2600, Q: 0.6 });
      if (wet > 0.35) { puff({ at: 0.01, long: 0.09, type: "highpass", from: 2600, to: 4200, level: 0.035 * wet * much }); note({ at: 0.05, long: 0.05, from: rnd(500, 800), to: rnd(1100, 1500), level: 0.012 * wet }); }
    },
    /** Up off the ground, a hand on iron or on brick, and both feet down again. */
    leap() { puff({ long: 0.2, attack: 0.05, from: 520, to: 1300, Q: 0.8, level: 0.13 }); },
    rail({ iron = false } = {}) { puff({ long: 0.05, from: 900, to: 420, Q: 1.2, level: 0.16 }); if (iron) for (const [from, level, long] of [[486, 0.05, 0.5], [1312, 0.028, 0.34], [2570, 0.014, 0.2]]) note({ from, to: from * 0.995, long, level }); },
    land({ soft = 0, high = false } = {}) { const level = high ? 1 : 0.7; note({ long: 0.15, from: 118 - 26 * soft, to: 52, level: 0.2 * level }); for (const at of [0, 0.035]) puff({ at, long: 0.12, level: 0.15 * level * (1 - 0.3 * soft), from: 1900 - 1000 * (1 - soft), to: 420, Q: 0.7, type: "bandpass" }); puff({ at: 0.09, long: 0.13, level: 0.05 * level, from: 2800, to: 1300 }); },
    /** A driver who has waited long enough. */
    horn({ far = 8, side = 0, bus = false } = {}) { const into = towards(side, far), level = 0.11 * open(far); for (const at of bus ? [0] : [0, 0.22]) for (const from of bus ? [311, 370] : [415, 523]) note({ at, long: bus ? 0.55 : 0.13, attack: 0.012, from, wave: "sawtooth", level, into }); },
    crossing(how) { crossing(how); },
    pencil() { crackle(9, 0.6, (at) => puff({ at, long: 0.05, from: rnd(3000, 5200), to: 2600, Q: 1.5, level: 0.09 })); },
    done() { [65, 69, 72].forEach((k, i) => pluck(k, { at: i * 0.11, into: mine, level: 0.26 })); },
    lost() { pluck(68, { into: mine, level: 0.24 }); pluck(63, { at: 0.22, into: mine, level: 0.24 }); },
    "stranger-comes"() { for (let i = 0; i < 5; i++) step(i * 0.45, 0.04 + i * 0.02); },
    stranger() { puff({ at: 0.6, long: 0.3, from: 420, to: 260, level: 0.3 }); note({ at: 0.62, long: 0.3, from: 120, to: 92, wave: "sawtooth", level: 0.05 }); puff({ at: 0.9, long: 0.7, attack: 0.1, from: 800, to: 400, level: 0.12 }); },
    "dog-comes"() { for (let i = 0; i < 7; i++) note({ at: i * 0.14, long: 0.1, from: 3900 + (i % 2) * 500, to: 3800, level: 0.02 }); for (let i = 0; i < 6; i++) puff({ at: 1 + i * 0.21, long: 0.15, attack: 0.05, from: i % 2 ? 1500 : 900, Q: 1.6, level: 0.1 }); },
    dog() { crackle(5, 0.35, (at) => puff({ at, long: 0.06, from: 700, to: 300, level: 0.22 })); puff({ at: 1.1, long: 0.9, attack: 0.25, from: 380, to: 240, level: 0.24 }); },
    toss() { puff({ long: 0.16, attack: 0.05, from: 700, to: 2100, level: 0.06 }); },
    /** Something that has been thrown: `k` is what, and `hard` how fast it met whatever it met, in metres a second. */
    lob({ k, what, hard = 3, far = 3, side = 0 }) {
      const into = towards(side, far), much = nigh(far) * Math.min(1, hard / 6) * 2, metal = k === "can" || k === "tin", soft = k === "butt" || k === "stick" ? 0.16 : ["peel", "wrapper", "packet"].includes(k) ? 0.5 : 1;
      const ring = (at, tones, long, level) => { for (const f of tones) note({ at, long: long * rnd(0.8, 1.2), from: f, wave: "triangle", level: level * much, into }); }, knock = (at, from, level, long = 0.05) => puff({ at, long, from, to: from * 0.55, Q: 1.3, level: level * much * soft, into });
      if (what === "rim") { knock(0, metal ? 3200 : 1500, 0.3, 0.03); if (metal) ring(0, [1870, 2790, 4130], 0.34, 0.07); else ring(0, [410], 0.09, 0.05); }
      if (what === "side") { knock(0, 900, 0.34, 0.07); ring(0, metal ? [230, 1240] : [210], 0.16, 0.08 * soft); }
      if (what === "in") { knock(0.02, metal ? 1700 : 900, 0.42, 0.06); ring(0.02, metal ? [176, 640, 1580] : [168], 0.2, 0.09 * soft); if (metal) for (const at of [0.13, 0.21]) { knock(at, 2300, 0.16, 0.03); ring(at, [980], 0.07, 0.03); } }
      if (what === "ground") { knock(0, metal ? 2100 : 1100, 0.3, 0.05); if (metal) ring(0, [720, 1930], 0.09, 0.045); }
      if (what === "splash") puff({ long: 0.3, attack: 0.02, from: 1200, to: 500, Q: 0.8, level: 0.3 * much, into });
    },
    nut() { puff({ long: 0.03, from: 1500, Q: 3, level: 0.26 }); puff({ at: 0.09, long: 0.025, from: 1900, Q: 3, level: 0.12 }); },
    crumbs() { crackle(5, 0.09, (at) => puff({ at, long: 0.018, from: rnd(2600, 4200), Q: 2, level: 0.05 })); },
    peck({ far = 3 } = {}) { puff({ long: 0.02, from: 2100, Q: 4, level: 0.34 * nigh(far) }); },
    flap({ kind, far = 3 } = {}) { const n = kind === "robin" ? 7 : 5, gap = kind === "crow" ? 0.12 : kind === "magpie" ? 0.095 : 0.045; for (let i = 0; i < n; i++) puff({ at: i * gap, long: gap * 0.9, attack: gap * 0.3, type: "lowpass", from: kind === "robin" ? 1900 : 950, to: 420, level: (kind === "robin" ? 0.07 : 0.26) * nigh(far) * (1 - i / n) }); },
    /** A whole crowd of wings going up: claps running through it, over one long rush of air. */
    clatter({ far = 20, side = 0, long = 2 } = {}) {
      const into = towards(side, far), much = open(far), at = far / 340;
      for (let i = 0; i < 46; i++) { const k = Math.random(), t = at + k * long + rnd(0, 0.25); puff({ at: t, long: rnd(0.03, 0.06), from: rnd(900, 2300), to: 700, Q: 1.6, attack: 0.003, level: rnd(0.1, 0.32) * much * (1 - 0.5 * k), into }); }
      puff({ at, long: long + 2.2, attack: long * 0.6, type: "lowpass", from: 1500, to: 380, Q: 0.5, level: 0.5 * much, into });
      for (let i = 0; i < 16; i++) puff({ at: at + 0.4 + i * 0.13, long: 0.12, attack: 0.05, type: "lowpass", from: 800, to: 420, level: 0.24 * much * (1 - i / 17), into });
    },
    overhead({ far = 20, side = 0 } = {}) { puff({ long: 2.4, attack: 0.9, from: 700, to: 420, Q: 0.6, level: 0.42 * open(far), into: towards(side, far) }); },
    alights({ far = 20, side = 0 } = {}) { const into = towards(side, far); for (let i = 0; i < 4; i++) puff({ at: i * 0.07, long: 0.06, attack: 0.02, type: "lowpass", from: 1100, to: 500, level: 0.13 * open(far) * (1 - i / 5), into }); },
    caw({ times = 3, far = 5 } = {}) { const base = rnd(0.92, 1.08); for (let i = 0; i < times; i++) caw(i * 0.46, base, 0.2 * nigh(far)); },
    chatter({ far = 5 } = {}) { for (let i = 0; i < 9; i++) { puff({ at: i * 0.075, long: 0.055, from: 2900, to: 1900, Q: 2.2, level: 0.32 * nigh(far) }); note({ at: i * 0.075, long: 0.05, from: 1250, to: 900, wave: "sawtooth", level: 0.035 * nigh(far) }); } },
    song({ far: off = 2 } = {}) { far.FAR.robin({ level: 0.075 * nigh(off), far: off }); },
    button() { note({ long: 0.02, from: 1500, to: 900, wave: "square", level: 0.05 }); puff({ long: 0.02, from: 2600, Q: 3, level: 0.14 }); },
    wake() { [[0, 67], [0.12, 74], [0.24, 71], [0.36, 79]].forEach(([at, key]) => note({ at, long: 0.16, from: hz(key), wave: "triangle", level: 0.07 })); },
    howl() { for (let i = 0; i < 2; i++) { note({ at: i * 1.15, long: 0.42, attack: 0.08, from: 430, to: 690, wave: "triangle", level: 0.1 }); note({ at: 0.38 + i * 1.15, long: 0.72, attack: 0.05, from: 690, to: 540, wave: "triangle", level: 0.1, shake: 6 }); } },
    tut() { for (const at of [0, 0.26]) puff({ at, long: 0.035, from: 2500, Q: 4, level: 0.4 }); },
    no() { note({ long: 0.16, from: 196, to: 165, wave: "triangle", level: 0.12 }); },
  };
  const tick = (at = 0) => { note({ at, long: 0.03, from: rnd(2300, 2900), to: 1700, wave: "triangle", level: 0.05 }); puff({ at, long: 0.02, from: 5000, Q: 4, level: 0.09 }); };

  // --- who else is out
  const nigh = (metres) => 1 / (1 + (metres / 6) ** 1.6), open = (metres) => 1 / (1 + (metres / 22) ** 1.7);
  /** A way in to the ears from one side, duller for being further off. It is let go once whatever used it is over. */
  function towards(side, metres, seconds = 9) {
    const pan = new StereoPannerNode(ctx, { pan: side }), air = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 9000 / (1 + metres / 30) });
    air.connect(pan).connect(near);
    setTimeout(() => pan.disconnect(), seconds * 1000);
    return air;
  }
  /** One caw: a rough, reedy voice through a throat that opens and shuts, falling at the end. */
  function caw(at, pitch = 1, level = 0.2) {
    const t = now() + at, long = rnd(0.27, 0.33), g = new GainNode(ctx, { gain: 0 }), rough = new GainNode(ctx, { gain: 0.6 }), wobble = new OscillatorNode(ctx, { type: "square", frequency: 74 * pitch }), depth = new GainNode(ctx, { gain: 0.4 });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.035); g.gain.setValueAtTime(level, t + long * 0.6); g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    wobble.connect(depth).connect(rough.gain);
    for (const [f, q, l] of [[1180, 4, 1], [1750, 5, 0.8], [2900, 5, 0.3]]) { const throat = new BiquadFilterNode(ctx, { type: "bandpass", Q: q }); throat.frequency.setValueAtTime(f * 0.86 * pitch, t); throat.frequency.linearRampToValueAtTime(f * pitch, t + 0.07); throat.frequency.linearRampToValueAtTime(f * 0.8 * pitch, t + long); const part = new GainNode(ctx, { gain: l }); rough.connect(throat).connect(part).connect(g); }
    const voice = new OscillatorNode(ctx, { type: "sawtooth" }), air = new AudioBufferSourceNode(ctx, { buffer: hiss }), breath = new GainNode(ctx, { gain: 0.55 });
    voice.frequency.setValueAtTime(330 * pitch, t); voice.frequency.linearRampToValueAtTime(390 * pitch, t + 0.06); voice.frequency.linearRampToValueAtTime(285 * pitch, t + long);
    voice.connect(rough); air.connect(breath).connect(rough); g.connect(out);
    voice.start(t); wobble.start(t); air.start(t, rnd(0, 3)); voice.stop(t + long + 0.02); wobble.stop(t + long + 0.02); air.stop(t + long + 0.02);
  }
  function duck(level = 0.1) { for (let i = 0, n = 3 + Math.floor(rnd(0, 4)); i < n; i++) { const t = i * 0.23; const s = new OscillatorNode(ctx, { type: "sawtooth", frequency: 245 - i * 6 }), f = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1150, Q: 3.2 }), g = new GainNode(ctx, { gain: 0 }), at = now() + t; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * (1 - i * 0.12), at + 0.015); g.gain.exponentialRampToValueAtTime(0.0004, at + 0.17); s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + 0.2); } }
  function crossing({ far = 4, side = 0 } = {}) { const into = towards(side, far); for (let i = 0; i < 9; i++) note({ at: i * 0.17, long: 0.08, from: 2480, wave: "square", level: 0.022 * open(far), into }); }
/** Does something once in a while. What has not been wanted for some time begins again as if it were new, and what is in `soon` comes at once and often. */
  function every(name, least, most, act) {
    if (only && !only.includes(name)) return;
    const o = (timers[name] ??= { asked: -99, next: 0 }), hurry = mood.soon?.includes(name);
    if (now() - o.asked > 5) o.next = now() + (hurry ? 1 : rnd(least * 0.3, most * 0.7));
    o.asked = now();
    if (now() < o.next) return;
    o.next = now() + (hurry ? 28 : rnd(least, most));
    act();
  }

  // --- the tune: four parts in F, eight bars round, for a bench rather than a stage
  const BEAT = 60 / 84, CHORDS = [[41, 57, 60, 65], [46, 58, 62, 65], [43, 58, 62, 67], [36, 58, 60, 64], [45, 57, 60, 64], [38, 57, 62, 65], [43, 58, 62, 65], [36, 55, 60, 64]];
  const AIR = [[[0, 72], [1.5, 74], [2, 77]], [[0.5, 74], [2, 70]], [[0, 70], [1, 72], [1.5, 74], [2.5, 79]], [[0, 76], [2, 72]], [[0, 72], [1.5, 76], [2, 81]], [[0, 77], [1, 74], [2.5, 72]], [[0, 70], [1, 74], [2, 72], [2.5, 70]], [[0, 67], [1.5, 69]]];
  const ANSWER = [[[2.5, 69]], [[1, 65], [1.5, 67]], [[2, 70]], [[0.5, 67], [2.5, 70]], [[2.5, 69]], [[1.5, 69]], [[2.5, 65]], [[2.5, 65]]];
  let bar = 0, barAt = null;
  function tune(playing) {
    if (!playing) { barAt = null; return; }
    if (barAt === null || barAt < now() - 0.5) { bar = 0; barAt = now() + 0.3; }
    while (barAt < now() + RATE + 0.1) {
      const k = bar % 8, round = Math.floor(bar / 8) % 4, at = barAt - now(), chord = CHORDS[k], put = (beat, key, level, soft) => pluck(key, { at: at + beat * BEAT + rnd(0, 0.012), level, soft });
      put(0, chord[0], 0.42, 0.85);
      if (k % 2) put(2, chord[0] + 7, 0.22, 0.85);
      for (const b of [1, 2]) chord.slice(1).forEach((key, i) => put(b + i * 0.02, key, 0.1, 0.8));
      if (round > 0) for (const [b, key] of AIR[k]) put(b, key, 0.27, 0.45);
      if (round > 1) for (const [b, key] of ANSWER[k]) { const t = at + b * BEAT; note({ at: t, long: 0.55, from: hz(key), wave: "triangle", attack: 0.05, level: 0.05, into: room }); }
      if (round === 3) for (const [b, key] of AIR[(k + 2) % 8].slice(0, 1)) put(b + 0.5, (key - 12), 0.12, 0.7);
      bar++;
      barAt += BEAT * 3;
    }
  }

  let breath = 0, last = -1;
  return {
    get on() { return on; },
    async toggle(want = !on) {
      if (want && !ctx) build();
      on = want;
      if (!ctx) return;
      if (on) await ctx.resume();
      master.gain.setTargetAtTime(on ? 1 : 0, now(), 0.08);
      if (!on) setTimeout(() => { if (!on) ctx.suspend(); }, 500);
    },
    /** The little speaker on the bench. It is silent, like everything else, unless sound has been asked for. */
    speaker: {
      get playing() { return on && source.playing; },
      get title() { return source.title; },
      get mood() { return source.mood; },
      beats: () => source.beats(),
      /** How hard its cone is being pushed, from 0 to 1. */
      push: () => (on && speaker ? speaker.push() : 0),
      play(level) {
        if (!on) return;
        if (!opened) { source.open(ctx, speaker.input); opened = true; }
        speaker.set(level, true);
        source.play();
      },
      pause(level = 0) { source.pause(); speaker?.set(level, false); },
      next() { source.next(); },
      cue(title) { if (title !== source.title) source.cue?.(title); },
      set(level) { if (speaker) speaker.set(level, source.playing); },
      /** Stands it somewhere: `place` is what sim/acoustics.js found round the bench. */
      enter(place, yaw) { speaker?.enter(reply(place, yaw, ctx.sampleRate)); },
      hear(how) { speaker?.hear(how); },
    },
    /** The big speaker that other people have brought, which plays whether or not anybody here has asked for sound, and is heard if they have. */
    party: {
      get title() { return party.title; },
      get turning() { return on && party.turning; },
      beats: () => (on ? party.beats() : null),
      push: () => (on && stack ? stack.push() : 0),
      /** Has it going, or not. `echoes` gives what sim/acoustics.js finds round it, and is asked once for each `place`, by its name. */
      set(going, place, echoes, yaw) {
        if (!going) { if (stack && party.playing) { party.pause(); stack.set(0, false); } return; }
        if (!on || party.playing) return;
        if (!stack) { stack = createSpeaker(ctx, ears, { big: true }); party.open(ctx, stack.input); }
        if (stack.place !== place) { stack.place = place; stack.enter(reply(echoes(), yaw, ctx.sampleRate)); }
        stack.set(0, true);
        party.play();
      },
      hear(how) { stack?.hear(how); },
    },
    play(name, how) { if (on && SOUNDS[name]) SOUNDS[name](how); },
    /** What is close by, from site/src/hearing.js, ten times a second, and nothing once a scene is left, with the sound on or off. */
    near(what) { if (ctx) close.scene(what); },
    /** What the place sounds like now. Called every frame; it only turns knobs, and now and then sets off a bird. */
    scene(m) {
      if (!on) return;
      if (m.strike) weather.thunder(m.strike, m.waiting || m.over ? 0.4 : 1);
      if (Math.abs(now() - last) < 0.2) return;
      last = now();
      mood = m;
      const { light = 2, asleep = 0, above = false, t = 0, place, leaf = 1, water = 0, out: has = null, sky = {}, gust = 0, near: by = {}, soon = [] } = m, town = place === "catford", music = !place || m.waiting || m.over, hush = music ? 0.35 : 1, shop = !!by.inside;
      const swell = 0.5 + 0.35 * Math.sin(now() * 0.31) + 0.15 * Math.sin(now() * 1.07 + 2), blown = Math.max(gust, 0.55 * swell), flutter = 0.72 + 0.28 * Math.sin(now() * 2.3 + 3 * Math.sin(now() * 0.7)), level = bedsOf({ town, t, sky, gust: blown, leaf, above });
      weather.scene(sky, { gust, loud: hush, above, rain: by.rain });
      glide(ears.frequency, asleep > 0.3 ? 900 : shop ? 520 : 18000, 0.4);
      glide(tone.frequency, asleep > 0.3 ? 700 : light === 0 ? 8000 : 16000, 0.4);
      // From inside a shop the street is what gets round the edges of the door.
      glide(wall.frequency, shop ? 480 : 18000, 0.15); glide(out.gain, shop ? 0.5 : 1, 0.15);
      glide(tiles.gain, shop ? 0.6 : 0, 0.1); glide(back.gain, shop || above ? 0 : (by.walls ?? 0) * 3, 0.5);
      const heave = 0.82 + 0.18 * Math.sin(now() * 0.17 + 1.5 * Math.sin(now() * 0.061));
      beds.road.set(hush * level.roar * heave, 1.5);
      beds.tyres.set(hush * level.roar * 0.05 * heave, 1.5);
      beds.hiss.set(hush * level.hiss * heave, 1.5);
      beds.hum.set(hush * level.hum, 2);
      beds.hush.set(hush * level.hush * 0.0035, 2);
      beds.air.set(hush * level.air * 0.13 * (0.5 + 0.5 * swell), 0.6);
      beds.leaves.set(hush * level.leaves * 0.06 * flutter, 0.25);
      beds.twigs.set(hush * level.twigs * 0.075 * flutter, 0.3); glide(beds.twigs.f.frequency, 1300 + 1500 * blown, 0.5);
      beds.crowd.set(has === "radio" ? 0.035 + 0.03 * Math.max(0, Math.sin(now() * 0.7) * Math.sin(now() * 0.23)) : 0.02 * (by.talk ?? 0) * (0.7 + 0.3 * Math.sin(now() * 0.9) * Math.sin(now() * 0.37)), 0.3);
      // Talk that comes and goes, with no words in it, and what else is going on at the tables.
      if (by.talk > 0) {
        every("murmur", 0.5, 2.6, () => murmur(by.talk));
        if (by.talk > 0.3) every("glasses", 5, 17, () => SOUNDS.clink({ level: 0.35 * by.talk }));
        if (by.talk === 1) every("logs", 0.25, 1.9, () => puff({ long: 0.018, from: rnd(900, 3600), Q: 3, level: rnd(0.02, 0.1) }));
      }
      for (const one of all) one.turn();
      if (!music) {
        far.scene({ often: m.often, birds: above ? {} : m.birds, rail: by.rail, winter: m.winter, town });
        if (soon.length) for (const name of soon) if (far.FAR[name]) every(name, 28, 28, () => far.FAR[name](name === "train" ? by.rail ?? {} : { winter: m.winter }));
        if (water > 0.1) every("duck", (m.birds?.pigeon ?? 0) < 0.4 ? 60 : 9, (m.birds?.pigeon ?? 0) < 0.4 ? 200 : 30, () => duck(0.09 * water));
        if (by.signal) every("crossing", 25, 70, () => crossing(by.signal));
      }
      if (has === "knitting") every("needles", 0.35, 1.1, () => { tick(); tick(0.13); });
      if (has === "radio") every("voice", 0.25, 0.9, () => note({ long: rnd(0.08, 0.2), from: rnd(180, 260) * 4, to: rnd(170, 240) * 4, wave: "sawtooth", level: 0.007 }));
      if (asleep > 0.5 && now() > breath) { breath = now() + 4.6; puff({ long: 1.8, attack: 0.9, from: 380, to: 560, Q: 1.2, level: 0.3 }); puff({ at: 2.1, long: 1.9, attack: 0.5, from: 520, to: 260, Q: 1.2, level: 0.24 }); }
      tune(music);
    },
  };
}
