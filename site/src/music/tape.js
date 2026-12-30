import { createBand } from "./band.js";
import { TUNES } from "./tunes.js";
import { dice } from "../sim/plan.js";

const AHEAD = 1.2; // seconds before a bar that it is written

export const beatOf = (tune) => 60 / tune.bpm, barOf = (tune) => (beatOf(tune) * tune.steps) / 4;
/** Where a step falls in seconds: every other sixteenth comes late, by as much as the tune swings. */
export function stepAt(tune, step) {
  const pair = Math.floor(step / 2) * 2, r = step - pair, s = tune.swing * 2;
  return (pair + (r < 1 ? r * s : s + (r - 1) * (2 - s))) * (beatOf(tune) / 4);
}
/** Has the band play one bar at a time `at`. The tune thinks in steps and the band in seconds. */
export function perform(band, tune, bar, at) {
  const when = (step) => at + stepAt(tune, step), long = (steps) => (steps * beatOf(tune)) / 4, rnd = dice(`${tune.id} ${bar}`);
  tune.play({
    rnd,
    hit: (name, step, level, how) => band.hit(name, when(step), level, how),
    strike: (name, step, keys, steps, level, how) => band.strike(name, when(step) + rnd() * 0.006, keys, long(steps), level, how),
    hold: (name, step, key, steps, level, how) => band.hold(name, when(step), key, long(steps), level, how),
    pad: (step, keys, steps, level, how) => band.pad(when(step), keys, long(steps), level, how),
    dip: (step, depth, seconds) => band.dip(when(step), depth, seconds),
    feed: (step, much, steps, sink) => band.feed(when(step), much, long(steps), sink),
  }, bar);
}

/**
 * Something the speaker can play. This is the whole of what the game knows about where music comes from, and anything
 * that offers the same may be plugged in where main.js says so:
 *
 *   open(ctx, out)   called once, from a click, before anything else: whatever is played goes into the node `out`
 *   play() pause() next()
 *   cue(title)       puts that one on, to begin when it is played, if there is one of that name; it may be left out
 *   playing, title   whether it is going, and what is on
 *   mood             "dub", "house", "low", "jungle", "daft", or null when nobody can say
 *   beats()          beats since the tune began, for heads to nod to, or null, and then they go by how loud it is
 *
 * This one is a tape of the game's own `tunes`, one after another and round again. `turning` is whether somebody has their hand on the echo.
 */
export function createTape({ first = 0, tunes = TUNES } = {}) {
  let ctx = null, out = null, deck = null, n = first, bar = 0, zero = 0, playing = false, timer = null, level = null;
  const stock = new Map(), tune = () => tunes[n % tunes.length];
  function load() {
    level = new GainNode(ctx, { gain: tune().trim });
    level.connect(out);
    deck = createBand(ctx, level, { beat: beatOf(tune()), echo: tune().echo, wet: tune().wet, stock });
    zero = ctx.currentTime + 0.08 - bar * barOf(tune());
    write();
  }
  function eject(seconds) {
    if (!deck) return;
    deck.stop(seconds);
    deck = null;
    setTimeout((last) => last.disconnect(), seconds * 1000 + 200, level);
  }
  function turn() { n++; bar = 0; for (const key of stock.keys()) if (key.includes(" ")) stock.delete(key); }
  function write() {
    if (!playing || ctx.state !== "running") return;
    const now = ctx.currentTime, long = barOf(tune());
    // A page that was asleep picks the tune up where it should have got to, instead of playing what it missed all at once.
    if (zero + bar * long < now - 0.05) bar = Math.ceil((now - zero) / long);
    while (bar < tune().bars && zero + bar * long < now + AHEAD) perform(deck, tune(), bar, zero + bar++ * long);
    if (bar >= tune().bars && now > zero + tune().bars * long + 1.2) { eject(0.4); turn(); load(); }
  }
  return {
    open(context, into) { ctx = context; out = into; },
    play() { if (playing) return; playing = true; load(); timer = setInterval(write, 200); },
    pause() { if (!playing) return; playing = false; clearInterval(timer); bar = Math.max(0, Math.floor((ctx.currentTime - zero) / barOf(tune())) & ~3); eject(0.08); },
    next() { eject(0.06); turn(); if (playing) load(); },
    cue(title) { const at = tunes.findIndex((t) => t.title === title); if (at < 0 || playing) return; turn(); n = at; },
    get playing() { return playing; },
    get title() { return tune().title; },
    get mood() { return tune().mood; },
    get turning() { return playing && !!tune().turns?.includes(Math.floor((ctx.currentTime - zero) / barOf(tune()))); },
    beats: () => (playing ? (ctx.currentTime - (ctx.outputLatency || 0) - zero) / beatOf(tune()) : null),
  };
}
