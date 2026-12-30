import { MAKING } from "./words.js";

// About how far along the making is when each part of it begins, from 0 to 100. The map is the first of it.
const ALONG = { map: 0, unfold: 30, sky: 34, sun: 35, ways: 37, light: 38, ground: 40, trees: 46, benches: 52, road: 56, people: 60, greens: 64, railings: 66, bins: 68, birds: 70, houses: 73, weather: 76, blocks: 77, colours: 82, print: 90, bench: 99 };
const $ = (id) => document.getElementById(id);
const LONG = 24; // milliseconds of work before the screen is due a turn: a turn after every small part would take longer than the parts
/** Gives the screen a turn. A page that is out of sight has no frames to wait for. */
const turn = () => new Promise((done) => { setTimeout(done, 90); if (!document.hidden) requestAnimationFrame(() => setTimeout(done)); });

/** What is on the screen while a place is fetched and made: a picture laid down part by part, and under it a line about the part being done. */
export function createMaking({ calm }) {
  const sheet = $("making"), line = $("doing"), retry = $("retry");
  let part = null, town = false, since = 0, told = "";
  sheet.classList.toggle("calm", calm);
  function say(words, along) {
    line.textContent = words;
    line.setAttribute("aria-valuetext", words);
    line.setAttribute("aria-valuenow", Math.round(along));
  }
  /** A clean sheet. */
  function clean() {
    part = null;
    since = 0;
    sheet.hidden = false;
    retry.hidden = true;
    sheet.classList.remove("done");
    sheet.classList.toggle("town", town);
    sheet.style.setProperty("--mixed", 0);
    for (const g of sheet.querySelectorAll("[data-part]")) g.classList.remove("laid");
    if (told) $("told").textContent = told;
  }
  return {
    get on() { return !sheet.hidden; },
    /** Begins afresh. `name` is where, or nothing for the title, and is all that is read out. */
    begin(name, isTown = false) {
      town = isTown;
      told = name ? MAKING.to(name) : "";
      clean();
    },
    /** How much of the map has come. */
    map(name, got, all) { say(MAKING.map(name, got, all), all && (ALONG.unfold * got) / all); },
    /** Lays down the part that has been made, says what comes next, and gives the screen a turn before it does, if it has had to wait for one. */
    async step(next, n, of) {
      if (part !== next) sheet.querySelector(`[data-part="${part}"]`)?.classList.add("laid");
      part = next;
      performance.mark(`making ${next}${of ? ` ${n}` : ""}`);
      const share = of ? n / of : 0;
      if (next === "colours" || next === "print") sheet.style.setProperty("--mixed", next === "print" ? 1 : share);
      say(MAKING[next](of ? n : (n ?? 0), of ?? town), ALONG[next] + share * ({ colours: 8, blocks: 5 }[next] ?? 9));
      if (!(next === "colours" && n) && performance.now() - since < LONG) return;
      await turn();
      since = performance.now();
    },
    /** The place can be seen, and this goes. */
    done() {
      if (sheet.classList.contains("done") || sheet.hidden) return;
      performance.mark("making done");
      $("told").textContent = "";
      sheet.classList.add("done");
      if (calm) sheet.hidden = true;
      else setTimeout(() => { if (sheet.classList.contains("done")) sheet.hidden = true; }, 260);
    },
    /** Says that something did not come, waits for the button that offers what can be done about it, and begins the sheet again. */
    fail(words, button = MAKING.again) {
      retry.textContent = button;
      say(words, 0);
      $("told").textContent = words;
      retry.hidden = false;
      return new Promise((again) => { retry.onclick = () => { retry.onclick = null; clean(); again(); }; });
    },
  };
}
