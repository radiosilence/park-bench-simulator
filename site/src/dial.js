// The clock's hands: a slider over the hours that the sun is up, with the date beside it. It is the same one whether an
// afternoon is still being chosen or is under way, and whoever opens it is told what is done with it.
import { clockWords } from "./words.js";
import { isDate } from "./sim/sun.js";

const $ = (id) => document.getElementById(id), two = (n) => String(n).padStart(2, "0");
const TYPING = 700; // ms a date is left alone for, since a year is typed a figure at a time
let told = null, date = null, typing = 0;

const text = ({ y, m, d }) => `${y}-${two(m)}-${two(d)}`;
function show(t) {
  const at = Math.floor(t);
  if ($("sweep").valueAsNumber !== at) $("sweep").value = at;
  if ($("hour").textContent !== clockWords(at)) { $("hour").textContent = clockWords(at); $("sweep").setAttribute("aria-valuetext", clockWords(at)); }
}
function newDay() {
  clearTimeout(typing);
  const [y, m, d] = $("day").value.split("-").map(Number), day = { y, m, d };
  if (!told || !isDate(day) || text(day) === text(date)) return;
  date = day;
  told.day(day);
}

export const dial = {
  get open() { return !!told; },
  /**
   * Puts it out for a day. `turn` is given each minute it is turned to, `day` a new date, `clear` whether the sky is to be
   * clear, and `hold` hears that somebody has taken hold of it. `fair` says that it is clear by choice or for want of a
   * record, and `choice` that there is one to go back to.
   */
  show(at, { t, sunrise, sunset }, how) {
    told = how;
    date = at;
    $("sweep").min = sunrise;
    $("sweep").max = sunset - 1;
    $("dawn").textContent = clockWords(sunrise);
    $("dusk").textContent = clockWords(sunset);
    if ($("day").value !== text(at)) $("day").value = text(at);
    this.sky(how);
    $("hour").textContent = "";
    show(t);
    $("dial").hidden = false;
  },
  sky({ fair, choice }) { $("fair").checked = fair; $("fair").disabled = !choice; },
  /** Moves the hands to a time that has come about by itself. */
  at(t) { if (told) show(t); },
  away() { clearTimeout(typing); told = null; $("dial").hidden = true; },
};

// Safari takes the keyboard away from a slider that is dragged with the mouse.
$("sweep").addEventListener("input", () => { if (document.activeElement !== $("sweep")) $("sweep").focus({ preventScroll: true }); });
$("sweep").addEventListener("input", () => { const t = $("sweep").valueAsNumber; show(t); told?.turn(t); });
for (const type of ["pointerdown", "focus"]) $("sweep").addEventListener(type, () => told?.hold?.(true));
$("sweep").addEventListener("blur", () => told?.hold?.(false));
$("day").addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(newDay, TYPING); });
$("day").addEventListener("blur", newDay);
$("fair").addEventListener("change", () => told?.clear($("fair").checked));
// The arrows turn the slider and the figures are for the date, so neither goes on to the bench.
$("dial").addEventListener("keydown", (ev) => {
  if (ev.target.id === "day" && ev.key === "Enter") newDay();
  if (ev.key !== "Escape" && (ev.target.id === "day" || /^(Arrow|Page|Home|End)/.test(ev.key))) ev.stopPropagation();
});
