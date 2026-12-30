import { carry } from "./sim/heard.js";

// What makes a sound where it stands or as it goes by: vehicles, the doors of a bus, shutters, a lamp, a fryer, somebody's feet.
// Out of the tools of sound.js.

const VOICES = 4, HEARD = 62; // vehicles heard at once, and metres off that they are let go
const hash = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
/** What has to come through a wall loses its top first. */
const dulled = (far, shut) => (9000 / (1 + far / 26)) * (1 - 0.93 * shut) + 120;

export function createNearSound({ ctx, now, rnd, glide, puff, note, towards, noise, near, mine }) {
  const voices = new Map();
  let beat = null, fry = null, hum = null, room = null, steps = [], rolled = new Map();
  const node = (Kind, options) => new Kind(ctx, options);

  /** Two bars of what somebody in a car is listening to, as far as it gets out through the doors. */
  function thump() {
    if (beat) return beat;
    const hz = ctx.sampleRate, one = Math.round((hz * 60) / 104), n = one * 8, d = (beat = new AudioBuffer({ length: n, sampleRate: hz })).getChannelData(0), bass = [41, 41, 49, 41, 36, 36, 46, 44];
    for (let b = 0; b < 8; b++) for (let i = 0; i < one; i++) { const s = i / hz, late = i - one / 2; d[b * one + i] = 0.8 * Math.sin(2 * Math.PI * (46 * s + 5 * (1 - Math.exp(-s * 26)))) * Math.exp(-s * 9) + (late > 0 ? 0.45 * Math.sin((2 * Math.PI * bass[b] * 1.5 * late) / hz) * Math.min(1, late / 400) * Math.exp(-late / hz / 0.2) : 0); }
    return beat;
  }
  /** The engine and tyres of one vehicle, for as long as it is close enough. */
  function voice(id, bus) {
    const kind = hash(id), quiet = !bus && kind > 0.72, plays = !bus && kind < 0.13;
    const out = node(GainNode, { gain: 0 }), air = node(BiquadFilterNode, { type: "lowpass", frequency: 800, Q: 0.3 }), pan = node(StereoPannerNode), t = now(), made = [];
    air.connect(out).connect(pan).connect(near);
    const start = (source, at = 0) => { source.start(t, at); made.push(source); return source; };
    const engine = start(node(OscillatorNode, { type: "sawtooth", frequency: 30 })), under = start(node(OscillatorNode, { type: "triangle", frequency: 60 })), throat = node(BiquadFilterNode, { type: "lowpass", frequency: 200, Q: 1 }), push = node(GainNode, { gain: 0 });
    engine.connect(throat); under.connect(throat); throat.connect(push).connect(air);
    const wind = start(node(AudioBufferSourceNode, { buffer: noise(), loop: true, playbackRate: 0.85 + 0.3 * kind }), rnd(0, 5)), tyre = node(BiquadFilterNode, { type: "bandpass", frequency: 700, Q: 0.6 }), roll = node(GainNode, { gain: 0 }), spray = node(BiquadFilterNode, { type: "highpass", frequency: 2600 }), hiss = node(GainNode, { gain: 0 });
    wind.connect(tyre).connect(roll).connect(air); wind.connect(spray).connect(hiss).connect(air);
    if (plays) start(node(AudioBufferSourceNode, { buffer: thump(), loop: true })).connect(node(BiquadFilterNode, { type: "lowpass", frequency: 170, Q: 0.8 })).connect(node(GainNode, { gain: 0.75 })).connect(air);
    let was = null;
    return {
      /** Every tenth of a second. `far`, `side` and `shut` are from sim/heard.js, `speed` in metres a second. */
      follow(v, wet) {
        const { far, side, shut, speed, pull = 0 } = v, level = carry(far, bus ? 13 : 10) * (1 - 0.6 * shut), gear = (speed % 3.1) / 3.1, turns = bus ? 27 + (speed > 0.4 ? 10 + 24 * gear : 0) : 33 + (speed > 0.4 ? 12 + 34 * gear : 0), works = Math.max(0, Math.min(1, pull / 1.7));
        glide(out.gain, level, 0.12); glide(pan.pan, side, 0.1); glide(air.frequency, dulled(far, shut), 0.15);
        glide(engine.frequency, turns, 0.12); glide(under.frequency, turns * 2.01, 0.12); glide(throat.frequency, (bus ? 330 : 300) + 460 * works, 0.2);
        glide(push.gain, quiet ? 0 : (bus ? 0.066 : 0.034) * (1 + 0.9 * works), 0.2);
        glide(roll.gain, (bus ? 0.2 : 0.16) * (speed / 8.5) ** 1.3, 0.15); glide(tyre.frequency, 420 + 60 * speed, 0.2);
        glide(hiss.gain, wet * 0.1 * (speed / 8.5) ** 1.2, 0.2);
        if (!bus) return;
        // A bus says what it is doing: brakes, air let out as it leans to the kerb, doors, and three pips before they shut.
        const into = air, tell = (o) => puff({ ...o, into });
        if (was) {
          if (was.speed > 1.3 && speed <= 1.3 && pull < -0.2) { note({ long: 0.75, attack: 0.2, from: 1890, to: 1640, level: 0.02, into }); tell({ long: 0.6, attack: 0.15, from: 2400, to: 1500, Q: 3, level: 0.06 }); }
          if (!was.kneels && v.kneels) { tell({ long: 1.25, attack: 0.04, type: "highpass", from: 2600, to: 1300, level: 0.22 }); tell({ long: 0.2, from: 260, to: 130, level: 0.3 }); }
          if (!was.opens && v.opens) { tell({ long: 0.4, attack: 0.02, type: "highpass", from: 1900, to: 3300, level: 0.2 }); tell({ at: 0.08, long: 0.9, attack: 0.2, from: 480, to: 900, Q: 1.2, level: 0.16 }); tell({ at: 0.92, long: 0.09, from: 420, to: 190, level: 0.4 }); }
          if (was.opens && !v.opens) { for (const at of [0, 0.24, 0.48]) note({ at, long: 0.13, attack: 0.008, from: 1318, level: 0.05, into }); tell({ at: 0.55, long: 0.8, attack: 0.2, from: 900, to: 460, Q: 1.2, level: 0.16 }); tell({ at: 1.32, long: 0.1, from: 360, to: 160, level: 0.45 }); tell({ at: 1.36, long: 0.5, type: "highpass", from: 3200, to: 1900, level: 0.12 }); }
          if (was.kneels && !v.kneels) tell({ long: 0.8, attack: 0.3, from: 700, to: 1200, Q: 0.8, level: 0.1 });
        }
        was = { speed, kneels: v.kneels, opens: v.opens };
      },
      end() { glide(out.gain, 0, 0.15); for (const s of made) s.stop(now() + 0.8); made[0].onended = () => pan.disconnect(); },
    };
  }
  /** Something that goes on for as long as it is wanted, and is made only then. */
  function steady(make) {
    let one = null;
    return (level, more = {}) => {
      if (level > 0.0002) { one ??= make(); one.set(more); glide(one.g.gain, level, 0.25); } else if (one) { const { g, stop } = one; glide(g.gain, 0, 0.15); one = null; for (const s of stop) s.stop(now() + 1); stop[0].onended = () => g.disconnect(); }
    };
  }
  const running = (level = 0) => { const g = node(GainNode, { gain: level }), pan = node(StereoPannerNode), air = node(BiquadFilterNode, { type: "lowpass", frequency: 9000, Q: 0.3 }); return { g, pan, air, set: ({ far = 1, side = 0, shut = 0, top = 1 }) => { glide(pan.pan, side, 0.1); glide(air.frequency, dulled(far, shut) * top, 0.2); } }; };
  /** The current in a lamp: a hum with an edge to it, and a faint fizz. */
  hum = steady(() => {
    const one = running(), t = now(), stop = [];
    for (const [f, level] of [[100, 0.6], [200.4, 0.5], [299.7, 0.3], [600.5, 0.12], [1199, 0.05]]) { const o = node(OscillatorNode, { frequency: f }); o.connect(node(GainNode, { gain: level })).connect(one.air); o.start(t); stop.push(o); }
    const fizz = node(AudioBufferSourceNode, { buffer: noise(), loop: true }); fizz.connect(node(BiquadFilterNode, { type: "bandpass", frequency: 4800, Q: 2 })).connect(node(GainNode, { gain: 0.12 })).connect(one.air); fizz.start(t); stop.push(fizz);
    one.air.connect(one.g).connect(one.pan).connect(near);
    return { ...one, stop };
  });
  /** Hot fat, a fan over it and the motor of the drinks fridge, which rests now and then; or in a `cool` shop only the fridges, of which there is always one going. */
  const frying = (into) => steady(() => {
    const one = running(), t = now(), stop = [], hz = ctx.sampleRate, spit = new AudioBuffer({ length: hz * 5, sampleRate: hz }), d = spit.getChannelData(0);
    for (let i = 0; i < 2600; i++) { const at = Math.floor(Math.random() * (d.length - 700)), level = 0.12 + 0.88 * Math.random() ** 5, fall = Math.exp(-1 / (rnd(0.0006, 0.003) * hz)); for (let k = 0, a = level; a > 0.004 && k < 700; k++, a *= fall) d[at + k] += a * (Math.random() * 2 - 1); }
    const run = (buffer, type, frequency, Q, level) => { const s = node(AudioBufferSourceNode, { buffer, loop: true }), g = node(GainNode, { gain: level }); s.connect(node(BiquadFilterNode, { type, frequency, Q })).connect(g).connect(one.air); s.start(t, rnd(0, 4)); stop.push(s); return g; };
    const fat = run(spit, "highpass", 1500, 0.4, 0), fan = run(noise(), "bandpass", 330, 0.7, 0.3), air = run(noise(), "highpass", 3800, 0.3, 0.018);
    const motor = node(GainNode, { gain: 0.16 });
    for (const [f, level] of [[49.6, 1], [99.1, 0.7], [148.9, 0.25], [247, 0.1]]) { const o = node(OscillatorNode, { frequency: f }); o.connect(node(GainNode, { gain: level })).connect(motor); o.start(t); stop.push(o); }
    motor.connect(one.air);
    one.air.connect(one.g).connect(one.pan).connect(into);
    let turn = t + rnd(12, 30), on = true, last = 0.16;
    return { ...one, stop, set(more) { one.set(more); glide(fat.gain, more.cool ? 0 : more.hot ? 1.1 : 0.5, 0.5); glide(fan.gain, more.cool ? 0.1 : 0.3, 0.5); glide(air.gain, more.cool ? 0.006 : 0.018, 0.5); if (now() > turn) { on = !on; turn = now() + rnd(14, 45); } const full = more.cool ? (on ? 0.5 : 0.3) : on ? 0.16 : 0; if (full !== last) { glide(motor.gain, full, 0.12); if (full < last) puff({ long: 0.12, from: 190, to: 80, Q: 1, level: 0.12, into: one.air }); last = full; } } };
  });
  // The one by the counter is in the room with them, and the one behind a door is out in the street.
  room = frying(mine); fry = frying(near);

  return {
    /** Everything near enough, as sim/heard.js has it: `cars`, `lamp`, `motor` behind the door of a shop, `inside` one, `rolling` shutters and `feet`. */
    scene({ cars = [], wet = 0, lamp = null, motor = null, inside = false, cool = false, hot = false, rolling = [], feet = [], calm = 1 } = {}) {
      const kept = cars.filter(({ far, id }) => far < (voices.has(id) ? HEARD + 8 : HEARD)).sort((a, b) => a.far - b.far).slice(0, VOICES), ids = new Set(kept.map(({ id }) => id));
      for (const [id, one] of voices) if (!ids.has(id)) { one.end(); voices.delete(id); }
      for (const v of kept) { if (!voices.has(v.id)) voices.set(v.id, voice(v.id, v.bus)); voices.get(v.id).follow(v, wet); }
      hum(lamp ? (lamp.cold ? 0.017 : 0.013) * carry(lamp.far, 3.2) * calm : 0, lamp ?? undefined);
      room(inside ? (cool ? 0.045 : 0.075) : 0, { hot, cool });
      fry(motor && !inside ? (motor.cool ? 0.036 : 0.075) * carry(motor.far, motor.cool ? 9 : 3) : 0, { ...motor, shut: motor?.cool ? 0.5 : 0.72, hot });
      // Slats running over a roller, in fits and starts, and a bang when one is down.
      for (const { id, far, side, shut, down } of rolling) {
        const last = rolled.get(id) ?? { next: 0, down };
        if (now() > last.next) { const into = towards(side, far + 60 * shut), much = carry(far, 12), n = 5 + Math.floor(rnd(0, 12)); for (let i = 0; i < n; i++) puff({ at: i * 0.085 + rnd(0, 0.012), long: 0.06, from: rnd(1500, 2600), to: 900, Q: 2.5, level: 0.26 * much, into }); puff({ long: n * 0.085, attack: 0.05, from: 420, to: 330, Q: 1, level: 0.2 * much, into }); last.next = now() + n * 0.085 + rnd(1.5, 9); }
        if (down > last.down && down > 0.97 && !last.shut) { last.shut = true; const into = towards(side, far), much = carry(far, 16); puff({ long: 0.35, from: 330, to: 90, Q: 0.8, level: 0.9 * much, into }); puff({ long: 0.18, from: 1900, to: 700, Q: 1.5, level: 0.4 * much, into }); }
        last.down = down;
        rolled.set(id, last);
      }
      if (rolled.size > 40) rolled.clear();
      // The feet of whoever walks by, one after the other, by how far each has gone.
      steps = feet.map((f, i) => { const o = steps[i], gone = o ? Math.hypot(f.x - o.x, f.y - o.y) : 9, sum = gone > 1 ? 0 : o.sum + gone; if (sum < 0.72) return { x: f.x, y: f.y, sum }; const much = carry(f.far, 3.5), into = towards(f.side, f.far, 1.5); puff({ long: 0.09, from: f.soft ? 900 : 1700, to: 480, Q: 0.7, level: 0.19 * much, into }); if (!f.soft) puff({ at: 0.05, long: 0.05, from: 3100, to: 1700, level: 0.08 * much, into }); return { x: f.x, y: f.y, sum: sum - 0.72 }; });
    },
    stop() { for (const one of voices.values()) one.end(); voices.clear(); },
  };
}
