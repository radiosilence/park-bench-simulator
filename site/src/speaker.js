/**
 * The little speaker, from whatever is played into `input` to what reaches somebody's ears in the park. It is one small
 * cone in a tin: no real bottom, a proud lump where the box joins in, and more grit the harder it is driven. Then come
 * how far off you are and which way it is pointing, and then whatever the place sends back.
 */
export const LOUDNESS = [
  { name: "low", drive: 0.16, out: 0.056 }, { name: "fair", drive: 0.32, out: 0.1 }, { name: "loud", drive: 0.7, out: 0.133 }, { name: "blasting", drive: 2.1, out: 0.204 },
];
/** One that takes two people to carry: there is a bottom to it, it is not trying, and it goes a good deal further. */
const BIG = { drive: 0.22, out: 0.15, reach: 11 };
const EDGE = 1.2; // metres within which it is simply beside you

/** What `metres` do to one that carries as far as `reach`: how loud it still is, how loud the place's answer is, and what is left of the top and the bottom. */
export function distance(metres, reach = 3.2) {
  const d = Math.max(0, metres - EDGE);
  return { direct: 1 / (1 + (d / reach) ** 1.15), place: 1 / (1 + (d / 22) ** 1.2), top: 1500 + 13500 / (1 + d / 14), bottom: 30 + (740 / reach) * (d / (d + 30)) };
}

export function createSpeaker(ctx, out, { room = null, big = false } = {}) {
  const node = (Kind, options) => new Kind(ctx, options), input = node(GainNode, { channelCount: 1, channelCountMode: "explicit" }), drive = node(GainNode, { gain: 0 });
  const chain = (...nodes) => nodes.reduce((a, b) => a.connect(b)), filter = (type, frequency, gain = 0, Q = 0.7) => node(BiquadFilterNode, { type, frequency, gain, Q });
  // Soft at first and hard in the end, a little lopsided as a small cone is, which gives a small speaker its low notes back as overtones.
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) { const x = (i / 1024 - 1) * 3; curve[i] = (Math.tanh(x + 0.12 * x * x * Math.exp(-x * x)) / Math.tanh(3)) * 0.98; }
  const cone = node(WaveShaperNode, { curve, oversample: "2x" }), halve = node(GainNode, { gain: 1 / 3 }), box = node(GainNode, { gain: 0 }), meter = node(AnalyserNode, { fftSize: 1024, smoothingTimeConstant: 0 });
  // The box keeps its own peaks down, as they all do.
  const guard = node(DynamicsCompressorNode, { threshold: -11, knee: 8, ratio: 9, attack: 0.003, release: 0.12 });
  const voice = big ? [filter("highpass", 34), filter("peaking", 62, 4, 0.8), filter("peaking", 380, -2.5, 0.7), filter("peaking", 3400, 2, 0.6)] : [filter("highpass", 76), filter("highpass", 80), filter("peaking", 108, 4.5, 0.9), filter("peaking", 420, -2, 0.8), filter("peaking", 3000, 4, 0.6)];
  chain(input, ...voice, drive, halve, cone, guard, filter("lowpass", 11500, 0, 0.6), box);
  box.connect(meter);

  // On its way: which side it is on, how far off, and whether it faces you.
  const back = filter("highshelf", 2200), top = filter("lowpass", 15000, 0, 0.5), bottom = filter("highpass", 30, 0, 0.5), direct = node(GainNode), pan = node(StereoPannerNode);
  chain(box, back, top, bottom, direct, pan, out);
  const answer = node(GainNode, { gain: 1.25 }), dull = filter("lowpass", 9000, 0, 0.5);
  chain(box, dull, answer);
  let hall = null, loud = 0, on = false;
  const glide = (param, to, seconds = 0.12) => param.setTargetAtTime(to, ctx.currentTime, seconds), wave = new Float32Array(meter.fftSize);
  const set = () => { const { drive: driven, out: level } = big ? BIG : LOUDNESS[loud]; glide(drive.gain, on ? driven * 3 : 0, 0.03); glide(box.gain, on ? level : 0, 0.03); };
  const speaker = {
    input,
    set(level, going) { if (level === loud && going === on) return; loud = level; on = going; set(); },
    /** Puts it in a place: `ears` is what one clap there sounds like, left and right. */
    enter(ears) {
      const buffer = new AudioBuffer({ length: ears[0].length, numberOfChannels: 2, sampleRate: ctx.sampleRate }), next = node(ConvolverNode, { disableNormalization: true, buffer: null }), fade = node(GainNode, { gain: 0 }), last = hall;
      ears.forEach((ear, i) => buffer.copyToChannel(ear, i));
      next.buffer = buffer;
      chain(answer, next, fade, out);
      glide(fade.gain, 1, 0.2);
      if (last) { glide(last.fade.gain, 0, 0.2); setTimeout(() => { answer.disconnect(last.next); last.fade.disconnect(); }, 1500); }
      hall = { next, fade };
    },
    /** `metres` away, `side` from -1 on the left to 1, `off` from 0 in front of it to 1 behind, and `round` how much of a corner is in the way. */
    hear({ metres, side, off, round = 0 }, quick = 0.12) {
      const far = distance(metres, big ? BIG.reach : undefined);
      glide(direct.gain, far.direct * (1 - 0.35 * off) * (1 - 0.5 * round), quick);
      glide(answer.gain, 1.25 * far.place, quick);
      glide(top.frequency, far.top * (1 - round) + 420 * round, quick);
      glide(dull.frequency, Math.min(9000, far.top) * (1 - round) + 900 * round, quick);
      glide(bottom.frequency, far.bottom, quick);
      glide(back.gain, -11 * off, quick);
      glide(pan.pan, side, quick);
    },
    /** How hard the cone is being pushed this moment, about 0 to 1. */
    push() { if (!on) return 0; meter.getFloatTimeDomainData(wave); let sum = 0; for (const s of wave) sum += s * s; return Math.min(1, Math.sqrt(sum / wave.length) * 12); },
  };
  if (room) speaker.enter(room);
  return speaker;
}
