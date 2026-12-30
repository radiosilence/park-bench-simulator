import { SUN, DAPPLE } from "./sim/shade.js";
import { NAMES, clockWords, listed, tallyWords } from "./words.js";

const $ = (id) => document.getElementById(id);

/** The light a player sat in, minute by minute. */
export function paintStrip(ctx, strip, x, y, w, h) {
  const step = w / Math.max(1, strip.length);
  strip.forEach((s, i) => { ctx.fillStyle = s === "walk" ? "#d9d3c2" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#93a06a" : "#24384c"; ctx.fillRect(x + i * step, y, step + 0.6, h); });
}

export function showEnding({ round, afternoon, best }, { again, other, card, before = 0 }) {
  const { state } = round, kept = state.packed.filter((p) => p.minutes);
  const fates = [state.finished.length && `Finished: ${listed(state.finished)}.`, kept.length && `Cut short: ${listed(kept)}.`, state.spoiled.length && `Spoiled: ${listed(state.spoiled)}.`].filter(Boolean).join(" ") || "You sat and did nothing at all. Some would call that winning.";
  const record = !before ? "" : state.warm > before ? ` That beats your ${before}.` : ` Your best here is ${before}.`;
  $("ending").innerHTML = `<div><strong>${state.warm}</strong><p>minutes well spent</p></div>
    <div><p>${fates}${state.stayed ? " You were on the last bench in the sun when it went." : ""}${record}</p>
      ${best ? `<p class="soft"><span class="key"></span>You. <span class="key dots"></span>The best afternoon found from there, ${best.warm} minutes: ${best.steps.map((s) => `${NAMES[s.kind].toLowerCase()} ${clockWords(s.start)}`).join(", ")}.</p>` : ""}
      ${tallyWords(state) ? `<p class="soft">${tallyWords(state)}</p>` : ""}<canvas id="strip" height="1" width="${Math.max(1, afternoon.minutes, state.strip.length)}" role="img" aria-label="The light you sat in, minute by minute"></canvas></div>
    <div class="stack">${card ? `<button class="plain" id="card" type="button">Keep a postcard</button>` : ""}<button class="line" id="again" type="button">Same afternoon again</button><button class="line" id="other" type="button">Another afternoon</button></div>`;
  $("ending").hidden = false;
  paintStrip($("strip").getContext("2d"), state.strip, 0, 0, state.strip.length, 1);
  $("again").addEventListener("click", again);
  $("other").addEventListener("click", other);
  $("card")?.addEventListener("click", async () => { $("card").disabled = true; await card(); $("card").textContent = "In the shoebox"; });
  ($("card") ?? $("again")).focus({ preventScroll: true });
}
