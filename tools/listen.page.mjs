// What tools/listen.mjs has rendered: `only` names the parts to be heard, or all of them without it. `scene` is what site/src/sound.js is
// told five times a second and `near` ten times, either of them as it is after so many seconds. `play` is one sound, by its name.
const NOON = 780, NIGHT = 1620, calm = { wind: 1.5, gust: 3 }, breeze = { wind: 5, gust: 9 }, wet = (rain) => ({ ...calm, rain, wet: 1 });
const town = (more = {}) => ({ place: "catford", t: NOON, leaf: 0, sky: calm, light: 2, gust: 0.3, near: { walls: 0.8 }, ...more }), park = (more = {}) => town({ place: "park", near: { walls: 0 }, ...more });
const rain = (parts, much = 1) => ({ walls: 0.4, rain: Object.fromEntries(parts.split(" ").map((k) => [k, much])) });
/** A vehicle that comes along the kerb, `beside` metres off, at 8 metres a second, and stops in front if it is a bus. */
const passes = (bus, beside = 5) => (s) => { const at = s * 8 - 60; return { cars: [{ id: bus ? 4 : 7, bus, speed: 8, pull: 0, far: Math.hypot(at, beside), side: Math.max(-0.85, Math.min(0.85, at / 20)), shut: 0 }] }; };
const calls = (s) => { const stands = s > 5 && s < 13, speed = stands ? 0 : Math.min(8, s <= 5 ? (5 - s) * 2 : (s - 13) * 1.6), at = s <= 5 ? -((5 - s) ** 2) : stands ? 0 : 0.8 * (s - 13) ** 2; return { cars: [{ id: 4, bus: true, speed, pull: s < 5 ? -1.5 : stands ? 0 : 1.6, kneels: s > 5.4 && s < 12, opens: s > 6 && s < 11.3, far: Math.hypot(at, 4), side: Math.max(-0.85, Math.min(0.85, at / 8)), shut: 0 }] }; };
const once = (name, more = {}, seconds = 26) => ({ seconds, only: [name], scene: park({ often: { [name]: 60 }, soon: [name], birds: {}, near: { walls: 0, rail: { far: 360, from: -0.8, to: 0.8 } }, winter: true, ...more }) });
const step = (how) => ({ seconds: 6, only: [], scene: town(), play: "step", how, each: 0.6 });

export const CASES = {
  "high street, one in the afternoon": { scene: town() }, "high street, three in the morning": { scene: town({ t: NIGHT }) },
  "park, one in the afternoon": { scene: park() }, "park, three in the morning": { scene: park({ t: NIGHT }) },
  "road, by day": { only: ["road", "tyres"], scene: town() }, "road, by night": { only: ["road", "tyres"], scene: town({ t: NIGHT }) }, "road on wet tarmac": { only: ["hiss"], scene: town({ sky: wet(1) }) },
  "hum of the city": { only: ["hum"], scene: town({ t: NIGHT }) }, "hush of the park": { only: ["hush"], scene: park() },
  "air, calm": { only: ["air"], scene: park() }, "bare twigs, breeze": { only: ["twigs"], scene: park({ sky: breeze, gust: 0.8 }) }, "leaves, breeze": { only: ["leaves"], scene: park({ sky: breeze, gust: 0.8, leaf: 1 }) }, "gale": { only: ["wind"], scene: park({ sky: { wind: 17, gust: 32 }, gust: 0.8 }) },
  "rain, all of it, on slabs": { only: ["rain", "slabs", "hood"], scene: town({ near: rain("wash slabs hood", 0.6) }) },
  ...Object.fromEntries(["slabs", "grass", "leaves", "shelter", "awning", "hood", "bench"].map((k) => [`rain on ${k}`, { seconds: 8, only: [k], scene: town({ near: rain(`wash ${k}`, 0.6) }) }])),
  "drips": { only: [], scene: town({ near: rain("drips") }) },
  "lamp, two metres off": { only: [], seconds: 6, scene: town({ t: NIGHT }), near: { lamp: { far: 2, side: 0, shut: 0 } } }, "fryer, at the door": { only: [], seconds: 6, scene: town(), near: { motor: { far: 1.5, side: 0 } } }, "fridges, from a bench over the road": { only: [], seconds: 6, scene: town({ t: NIGHT }), near: { motor: { far: 29, side: 0.3, cool: true } } }, "in the shop": { only: [], seconds: 6, scene: town({ near: { inside: true } }), near: { inside: true } }, "in the shop with fridges": { only: [], seconds: 6, scene: town({ t: NIGHT, near: { inside: true } }), near: { inside: true, cool: true } }, "in the shop, frying": { only: [], seconds: 6, scene: town({ near: { inside: true } }), near: { inside: true, hot: true } },
  "car going by": { only: [], seconds: 15, scene: town(), near: passes(false) }, "bus going by": { only: [], seconds: 15, scene: town(), near: passes(true) }, "bus at a stop": { only: [], seconds: 18, scene: town(), near: calls }, "bus at a stop, no walls": { only: [], seconds: 18, scene: town({ near: { walls: 0 } }), near: calls },
  "shutter, ten metres off": { only: [], seconds: 14, scene: town(), near: (s) => ({ rolling: [{ id: "a", far: 10, side: 0.4, shut: 0, down: Math.min(0.99, s / 12) }] }) },
  "somebody walking by": { only: [], seconds: 10, scene: town(), near: (s) => ({ feet: [{ x: s * 1.3, y: 0, far: Math.hypot(s * 1.3 - 6, 2), side: 0, soft: false }] }) },
  "own steps, slabs": step({}), "own steps, grass": step({ soft: 1 }), "own steps, wet": step({ wet: 1 }), "own steps, snow": step({ snow: 3 }),
  "train": once("train"), "plane": once("plane", {}, 50), "siren": once("siren"), "one car, far off": once("car", {}, 16), "owl": once("owl", {}, 9), "vixen": once("vixen", {}, 16), "fox, in summer": once("vixen", { winter: false }, 12),
  "robin": once("robin", {}, 6), "wood pigeon": once("pigeon", {}, 9), "blackbird": once("blackbird", {}, 6), "wren": once("wren", {}, 6), "great tit": once("tit", {}, 6), "blackbird at dusk": once("chink", {}, 8),
  "dawn, all of them": { only: ["dawn blackbird", "dawn robin", "dawn wren", "dawn tit"], scene: park({ birds: { chorus: 1 } }) },
  "crossing, forty metres off": { only: ["crossing"], seconds: 6, scene: town({ soon: ["crossing"], near: { walls: 0.8, signal: { far: 40, side: 0.3 } } }) },
};

/** Renders one case and measures it: loudness as ITU-R BS.1770 has it, on the whole and in the loudest 0.4 seconds, and the shares of eight octaves in decibels. */
export async function listen(name) {
  const { createSound } = await import(`${location.origin}/src/sound.js`), { only, scene, near, play, how, each = 1, seconds = 12 } = CASES[name], rate = 44100, late = window.setTimeout;
  const ctx = new OfflineAudioContext(2, seconds * rate, rate), go = ctx.resume.bind(ctx), box = { playing: false, title: null, pause() {}, open() {} };
  ctx.resume = async () => {};
  // The clock of the page has nothing to do with the seconds that are rendered.
  window.setTimeout = (act, ms, ...rest) => (ms >= 1000 ? 0 : late(act, ms, ...rest));
  const sound = createSound(box, box, { context: () => ctx, only }), at = (what, s) => (typeof what === "function" ? what(s) : what);
  let spent = 0, turns = 0, next = 0;
  await sound.toggle(true);
  const turn = (s) => { const t = performance.now(); sound.scene(at(scene, s)); sound.near(at(near, s) ?? {}); if (play && s >= next) { next += each; sound.play(play, how); } spent += performance.now() - t; turns++; };
  turn(0);
  for (let s = 0.1; s < seconds - 0.05; s += 0.1) ctx.suspend(s).then(() => { turn(s); go(); });
  const made = await ctx.startRendering();
  window.setTimeout = late;
  const filter = async (chain) => { const c = new OfflineAudioContext(2, made.length, rate), src = new AudioBufferSourceNode(c, { buffer: made }); chain.map((f) => new BiquadFilterNode(c, f)).reduce((a, b) => a.connect(b), src).connect(c.destination); src.start(); return c.startRendering(); };
  const power = (b, from = 0, to = b.length) => { let sum = 0; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = from; i < to; i++) sum += d[i] ** 2; } return sum / (to - from); }, db = (p) => 10 * Math.log10(p + 1e-12);
  const heard = await filter([{ type: "highshelf", frequency: 1682, gain: 4 }, { type: "highpass", frequency: 38, Q: -6 }]), skip = Math.floor(rate * 1.5), blocks = [];
  for (let i = skip; i + rate * 0.4 < heard.length; i += rate * 0.1) blocks.push(power(heard, Math.floor(i), Math.floor(i + rate * 0.4)));
  let peak = 0;
  for (let c = 0; c < 2; c++) for (const v of made.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
  const octaves = [];
  for (const f of [63, 125, 250, 500, 1000, 2000, 4000, 8000]) octaves.push(Math.round(db(power(await filter([{ type: "bandpass", frequency: f, Q: 1.41 }]), skip))));
  return { name, whole: db(power(heard, skip)) - 0.7, most: db(Math.max(...blocks)) - 0.7, peak: db(peak * peak), octaves, script: spent / turns, first: spent };
}
