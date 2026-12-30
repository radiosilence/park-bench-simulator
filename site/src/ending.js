import { SUN, DAPPLE } from "./sim/shade.js";
import { HELD, CLOUD, RAIN } from "./sim/things.js";
import { BEST_IN, STRIP } from "./skywords.js";
import { clockWords, listed, seatWords, tallyWords } from "./words.js";

const $ = (id) => document.getElementById(id);

/** The light a player sat in, minute by minute. */
export function paintStrip(ctx, strip, x, y, w, h) {
  const step = w / Math.max(1, strip.length);
  strip.forEach((s, i) => { ctx.fillStyle = s === "walk" ? "#d9d3c2" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#93a06a" : s === HELD ? "#d98a5b" : s === CLOUD ? "#aeb9bd" : s === RAIN ? "#5f86a6" : "#24384c"; ctx.fillRect(x + i * step, y, step + 0.6, h); });
}
/** The best afternoon, bench by bench. */
const routeWords = (world, { warm, steps }) => `${warm} minutes, by ${steps.map((s, i) => `${i ? "the" : "staying on the"} ${seatWords(world, world.seats[s.seat]).replace(/^\w/, (c) => c.toLowerCase())} ${i ? `from ${clockWords(s.start)}` : `till ${clockWords(s.end)}`}${s.can === null ? "" : `, with a can at ${clockWords(s.can)}`}`).join(", then ")}.`;

/** `reveal` draws the best route on the print; nobody is told how they might have done better unless they ask. */
export function showEnding({ round, afternoon, best: found, reveal }, { again, other, card, before = 0 }) {
  const { state } = round, best = found?.warm > state.warm ? found : null;
  const sat = [state.finished.length && `Finished: ${listed(state.finished)}.`, state.longest >= 1 && `Longest sit: ${Math.floor(state.longest)} minutes.`].filter(Boolean).join(" ") || "You never settled anywhere. Some would call that a walk.";
  const record = !before ? "" : state.warm > before ? ` That beats your ${before}.` : ` Your best here${BEST_IN[afternoon.kind]} is ${before}.`;
  $("ending").innerHTML = `<div><strong>${state.warm}</strong><p>minutes well spent</p></div>
    <div><p>${sat}${state.stayed ? " You were on the last bench in the sun when it went." : ""}${record}</p>
      ${best ? `<p class="soft" id="bettered" hidden><span class="key"></span>You. <span class="key dots"></span>The best found from there: ${routeWords(afternoon.world, best)}</p>` : ""}
      ${tallyWords(state) ? `<p class="soft">${tallyWords(state)}</p>` : ""}<canvas id="strip" height="1" width="${Math.max(1, afternoon.minutes, state.strip.length)}" role="img" aria-label="${STRIP}"></canvas></div>
    <div class="stack">${card ? `<button class="plain" id="card" type="button">Keep a postcard</button>` : ""}${best ? `<button class="line" id="better" type="button">Show a better one</button>` : ""}<button class="line" id="again" type="button">Same afternoon again</button><button class="line" id="other" type="button">Another afternoon</button></div>`;
  $("ending").hidden = false;
  paintStrip($("strip").getContext("2d"), state.strip, 0, 0, state.strip.length, 1);
  $("again").addEventListener("click", again);
  $("other").addEventListener("click", other);
  $("better")?.addEventListener("click", () => { $("bettered").hidden = false; $("better").remove(); $("again").focus({ preventScroll: true }); reveal(); });
  $("card")?.addEventListener("click", async () => { $("card").disabled = true; await card(); $("card").textContent = "In the shoebox"; });
  // The keyboard goes to the ending and not to its first button, which Space, still held from hurrying, would press.
  $("ending").focus({ preventScroll: true });
}
