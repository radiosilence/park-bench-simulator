import { SUN, DAPPLE } from "./sim/shade.js";
import { NAMES, clockWords, listed } from "./words.js";

const $ = (id) => document.getElementById(id);

/** The light a player sat in, minute by minute. */
export function paintStrip(ctx, strip, x, y, w, h) {
  const step = w / Math.max(1, strip.length);
  strip.forEach((s, i) => { ctx.fillStyle = s === "walk" ? "#d9d3c2" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#93a06a" : "#24384c"; ctx.fillRect(x + i * step, y, step + 0.6, h); });
}

export function showEnding({ round, afternoon, best }, { again }) {
  const { state } = round, kept = state.packed.filter((p) => p.minutes);
  const fates = [state.finished.length && `Finished: ${listed(state.finished)}.`, kept.length && `Cut short: ${listed(kept)}.`, state.spoiled.length && `Spoiled: ${listed(state.spoiled)}.`].filter(Boolean).join(" ") || "You sat and did nothing at all. Some would call that winning.";
  $("ending").innerHTML = `<div><strong>${state.warm}</strong><p>minutes well spent</p></div>
    <div><p>${fates}${state.stayed ? " You were on the last bench in the sun when it went." : ""}</p>
      <p class="soft"><span class="key"></span>You. <span class="key dots"></span>The best afternoon found from there, ${best.warm} minutes: ${best.steps.map((s) => `${NAMES[s.kind].toLowerCase()} ${clockWords(s.start)}`).join(", ")}.</p>
      <canvas id="strip" height="1" width="${Math.max(1, afternoon.minutes)}" role="img" aria-label="The light you sat in, minute by minute"></canvas></div>
    <div><button class="plain" id="again" type="button">Same afternoon again</button></div>`;
  $("ending").hidden = false;
  paintStrip($("strip").getContext("2d"), state.strip, 0, 0, state.strip.length, 1);
  $("again").addEventListener("click", again);
  $("again").focus({ preventScroll: true });
}
