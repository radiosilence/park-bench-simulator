import { SUN, DAPPLE } from "./sim/shade.js";
import { HELD, CLOUD, RAIN, DARK, LAMP } from "./sim/things.js";
import { showCard } from "./shoebox.js";
import { BEST_IN, STRIP } from "./skywords.js";
import { clockWords, seatWords, tallyWords } from "./words.js";

const $ = (id) => document.getElementById(id);

/** The light a player sat in, minute by minute. */
export function paintStrip(ctx, strip, x, y, w, h) {
  const step = w / Math.max(1, strip.length);
  strip.forEach((s, i) => { ctx.fillStyle = s === "walk" ? "#d9d3c2" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#93a06a" : s === HELD ? "#d98a5b" : s === CLOUD ? "#aeb9bd" : s === RAIN ? "#5f86a6" : s === LAMP ? "#c98f3c" : s === DARK ? "#101a26" : "#24384c"; ctx.fillRect(x + i * step, y, step + 0.6, h); });
}
/** The best afternoon, bench by bench. */
const routeWords = (world, { warm, steps }) => `${warm} minutes, by ${steps.map((s, i) => `${i ? "the" : "staying on the"} ${seatWords(world, world.seats[s.seat]).replace(/^\w/, (c) => c.toLowerCase())} ${i ? `from ${clockWords(s.start)}` : `till ${clockWords(s.end)}`}${s.can === null ? "" : `, with a can at ${clockWords(s.can)}`}`).join(", then ")}.`;

/**
 * `reveal` draws the best route on the print; nobody is told how they might have done better unless they ask. `card` is the
 * postcard once it has been written, and is there to be turned over. `before` is the best there was, under a sky of that `kind`.
 */
export function showEnding({ round, afternoon, best: found, reveal }, { again, other, card, before = 0, kind = afternoon.kind }) {
  const { state } = round, best = found?.warm > state.warm ? found : null;
  const record = !before ? "" : state.warm > before ? `That beats your ${before}.` : state.warm === before ? `That's your best here${BEST_IN[kind]}.` : `Your best here${BEST_IN[kind]} is ${before}.`;
  const words = [!state.longest && "You never settled anywhere. Some would call that a walk.", state.stayed && "You were on the last bench in the sun when it went.", record].filter(Boolean).join(" ");
  $("ending").innerHTML = `<button id="card" type="button" aria-label="Your postcard" disabled></button><div id="result"><p><strong>${state.warm || !state.after ? state.warm : state.after}</strong> minutes well spent${!state.after ? "" : state.warm ? `, and <strong>${state.after}</strong> after dark` : " in the dark"}</p>
      ${words ? `<p>${words}</p>` : ""}
      ${best ? `<p class="soft" id="bettered" hidden><span class="key"></span>You. <span class="key dots"></span>The best found from there: ${routeWords(afternoon.world, best)}</p>` : ""}
      ${tallyWords(state) ? `<p class="soft">${tallyWords(state)}</p>` : ""}<canvas id="strip" height="1" width="${Math.max(1, afternoon.minutes, state.strip.length)}" role="img" aria-label="${STRIP}"></canvas></div>
    <div class="stack"><button class="plain" id="again" type="button">Same again</button><button class="line" id="other" type="button">Another afternoon</button>${best ? `<button class="line" id="better" type="button">Show a better one</button>` : ""}</div>`;
  $("ending").hidden = false;
  paintStrip($("strip").getContext("2d"), state.strip, 0, 0, state.strip.length, 1);
  $("again").addEventListener("click", again);
  $("other").addEventListener("click", other);
  $("better")?.addEventListener("click", () => { $("bettered").hidden = false; $("better").remove(); $("again").focus({ preventScroll: true }); reveal(); });
  const place = $("card");
  card.then((made) => {
    if (!made) return place.remove();
    const picture = new Image(), url = URL.createObjectURL(made.front);
    picture.onload = () => URL.revokeObjectURL(url);
    picture.alt = "";
    picture.src = url;
    place.append(picture);
    place.disabled = false;
    place.addEventListener("click", () => showCard(made));
  });
  // The keyboard goes to the ending and not to its first button, which Space, still held from hurrying, would press.
  $("ending").focus({ preventScroll: true });
}
