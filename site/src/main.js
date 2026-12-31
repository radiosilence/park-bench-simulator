import { loadWorld } from "./sim/world.js";
import { worldOn } from "./sim/lived.js";
import { today, sunDay } from "./sim/sun.js";
import { createRenderer } from "./draw/stage.js";
import { createHeading } from "./draw/heading.js";
import { createPlay } from "./play.js";
import { createSound } from "./sound.js";
import { createTape } from "./music/tape.js";
import { STREET } from "./music/street.js";
import { showEnding } from "./ending.js";
import { afternoons, present, PLACES, PICKED, FIRST_AFTERNOON, sameDay, scoreKey, saysOf } from "./afternoons.js";
import { putAside, post, shoebox, tallyOf } from "./cards.js";
import { openShoebox } from "./shoebox.js";
import { recall, remember, latest } from "./store.js";
import { createSittings } from "./sittings.js";
import { skyOf, known, lastSunny } from "./skies.js";
import { kindOf, SUNNY, MADE } from "./sim/weather.js";
import { KIND, TODAY, ANY_DAY, NO_SUN, LAST_SUN } from "./skywords.js";
import { createPace, createBeat } from "./pace.js";
import { createMaking } from "./making.js";
import { shortDate, dateWords, clockWords, escaped, FIRST_COVER, COVER, LEFT, LEFT_BEFORE, GIVES_UP, BY_HAND, ELSEWHERE, MAKING } from "./words.js";
import * as N from "./nightwords.js";
import { RULES, SETTLE } from "./sim/things.js";
import { satDown } from "./sim/round.js";
import { dial } from "./dial.js";
import { dateIn, numberIn, oneOf } from "./address.js";

const $ = (id) => document.getElementById(id);
// One exact moment can be fixed from the address: ?place=park&d=2026-10-01&t=16:30&seat=26&end=1&yaw=0&pitch=-12&fov=64
// &view=up|end&thing=tea&done=0.4&back&still&bare. The README lists the rest.
const params = new URLSearchParams(location.search);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || params.has("calm"), phone = matchMedia("(pointer: coarse)").matches;
document.body.classList.toggle("bare", params.has("bare"));

const at = dateIn(params, "d"), date = at ?? { y: 2026, m: 10, d: 1 }, named = oneOf(params, "place", Object.keys(PLACES)), place = named ?? "park";
const moment = ["seat", "t", "view", "thing"].some((k) => params.has(k)), air = oneOf(params, "sky", Object.keys(MADE));
const noonOf = ({ y, m, d }) => Date.UTC(y, m - 1, d, 12), same = sameDay;
/** The sky of an afternoon: the one it was chosen with, or the day's own. One in the address goes with the afternoon there, or with all of them if there is none. */
const skyFor = ({ date, options = {} }) => skyOf(date, options.sky ?? (at && !moment ? null : air));
/** What of a clear sky goes on to another date. One that came with a hand-picked afternoon stays with that. */
const carried = (place, date, sky) => (sky && !PICKED.some((a) => a.place === place && same(a.date, date)) ? { sky } : {});

// The speaker plays what it is given here: anything with the methods described in music/tape.js.
const print = $("print"), renderer = createRenderer(print), sound = createSound(createTape(), createTape({ tunes: STREET })), worlds = new Map(), loading = new Map();
const making = createMaking({ calm }), LEFT_OFF = Symbol("the page has gone on to something else"), LOST = Symbol("the graphics have been taken away");
const sittings = createSittings({ latest, remember });
let scene = null, frames = 0, before = 0, screen = "", turn = 0, hold = null; // `hold` is what this tab has of the afternoon in the picture, if that is kept
let layout = null; // how the afternoon in the picture was laid, to lay it again

function fetchPlace(place, onProgress) {
  if (worlds.has(place)) return Promise.resolve(worlds.get(place));
  if (!loading.has(place)) {
    const job = { come: null, listeners: [] };
    job.world = loadWorld(`data/${place}`, (...come) => { job.come = come; for (const tell of job.listeners) tell(...come); }, () => (job.watched ? making.step("unfold") : null)).then((world) => {
      if (phone) worlds.clear(); // one place at a time is plenty for a phone to hold
      worlds.set(place, world);
      return world;
    }).finally(() => loading.delete(place));
    loading.set(place, job);
  }
  const job = loading.get(place);
  if (onProgress) { job.watched = true; job.listeners.push(onProgress); if (job.come) onProgress(...job.come); }
  return job.world;
}
/** The map of a place, or nothing if the page has gone on to something else in the meantime. */
async function openPlace(place, mine) {
  for (;;) {
    try {
      const world = await fetchPlace(place, (got, all) => { if (mine === turn) making.map(PLACES[place], got, all); });
      return mine === turn ? world : null;
    } catch (error) {
      if (mine !== turn) return null;
      console.warn(error);
      // The files of a version go when several newer ones have been published, and then only a new page can find any.
      await making.fail(error.gone ? MAKING.old(!!sittings.find()) : MAKING.shut(PLACES[place]), error.gone ? MAKING.afresh : undefined);
      if (error.gone) { location.reload(); return null; }
    }
  }
}

/** Shows one screen's part of the margin and hides the others'. */
function show(name) {
  screen = name;
  for (const id of ["cover", "choose", "margin", "ending"]) $(id).hidden = id !== name;
  $("benches").hidden = $("scrap").hidden = true;
  $("leave").hidden = name === "cover";
  $("leave").textContent = name === "margin" ? "Pause" : "Back to the start";
  $("home").hidden = name !== "margin";
  if (name !== "ending") for (const id of ["yours", "best"]) $(id).setAttribute("d", "");
}
// The browser may take the graphics away at any time: when the computer sleeps, the graphics card is busy, or a phone has the page in the
// background. three.js sends again what the page still has once they are back, but much was only ever on the card, so the scene is made again.
let losses = 0;
const isLost = () => renderer.getContext().isContextLost(), given = () => new Promise((back) => { if (isLost()) renderer.domElement.addEventListener("webglcontextrestored", back, { once: true }); else back(); });
renderer.domElement.addEventListener("webglcontextlost", () => { losses++; });
renderer.domElement.addEventListener("webglcontextrestored", restore);
/** One scene at a time: the last has let go of the page before `make` builds the next, which it leaves off if something else is wanted meanwhile. */
async function use(make) {
  const mine = turn;
  for (;;) {
    await given();
    const had = losses;
    try {
      const made = await make((...part) => { if (mine !== turn) throw LEFT_OFF; if (losses !== had) throw LOST; return making.step(...part); });
      if (mine !== turn) { made.dispose(); return null; }
      if (losses !== had) { made.dispose(); continue; }
      scene = made;
      resize();
      return made;
    } catch (error) {
      if (error === LEFT_OFF || mine !== turn) return null;
      if (losses !== had || isLost()) continue;
      console.error(error);
      await making.fail(MAKING.spoilt);
    }
  }
}
/** Lets go of the scene there is, and has the making of another to look at. */
function clear(name, town) {
  scene?.dispose();
  scene = hold = layout = null;
  making.begin(name, town);
  return ++turn;
}

let news = "", sunless = ""; // what the cover says first, and what it says of a day without sun
/** Something else to sit down to from the cover, or nothing. */
function offer(words, act, how = "line") { $("sunny").className = how; $("sunny").textContent = words ?? ""; $("sunny").hidden = !words; $("sunny").onclick = act; }
/** What the cover says and offers, by what is on the device now. */
function cover() {
  const left = sittings.find(), played = latest("played", 0), { night } = present(recall("place", "park")), then = left && saysOf(left.date, left.round.t);
  $("go-on").hidden = !left;
  // There is nothing to open the shoebox for on a first visit.
  if (($("box").hidden = !played && !latest("birds"))) shoebox().then((cards) => { $("box").hidden = !cards.length; });
  $("sit").className = left ? "line" : "plain";
  $("sit").firstChild.textContent = left ? "Sit down afresh" : played ? "Sit down" : `Sit down on ${shortDate(FIRST_AFTERNOON.date)}`;
  const how = !left ? (news || sunless ? "" : played ? (night ? N.COVER : COVER) : FIRST_COVER(shortDate(FIRST_AFTERNOON.date))) : left.round.rules !== RULES ? LEFT_BEFORE(shortDate(left.date), PLACES[left.place]) : `It's ${clockWords(then.clock)} on ${shortDate(then.date)}, in ${PLACES[left.place]}. ${LEFT[left.round.out?.kind ?? "none"]} Sitting down afresh ends it.`;
  // Somebody's first bench is on a day that shows how it goes, and today is there as well.
  if (!played) offer(left ? null : night ? "Sit down tonight" : "Sit down today", () => begin(todayIn(recall("place", "park"))), "plain");
  $("cover").querySelector("p").textContent = [news, how, sunless].filter(Boolean).join(" ");
}
async function title() {
  clear();
  show("cover");
  sunless = "";
  offer(null);
  cover();
  if (latest("played", 0)) withoutSun();
  await use((step) => createHeading(renderer, { date: at ?? today(), phone, calm, at: numberIn(params, "title", null, -1, 59), step }));
  setTimeout(() => { if (screen === "cover") fetchPlace(recall("place", "park")).catch(() => {}); }, 900);
}

/** Says so on the cover when today has no sun, and offers the last day that had. The first afternoon is always a sunny one, so nobody is told before that. */
async function withoutSun() {
  const mine = turn, { date, night } = present(recall("place", "park")), sky = skyFor({ date });
  await sky.come;
  const kind = kindOf(sky.sky), light = !night && SUNNY.includes(kind), sun = light ? null : await lastSunny();
  if (mine !== turn || light) return;
  sunless = `${night ? N.NO_SUN : NO_SUN[kind]}${sun ? ` ${LAST_SUN(sun)}` : ""}`;
  cover();
  if (sun) offer(`Sit down on ${shortDate(sun)}`, () => begin({ place: recall("place", "park"), date: sun, options: {} }));
}

/** Writes the card of an afternoon that is over. What goes on it is kept until it is in the shoebox, in case the page goes first. */
async function send(card, spare) {
  remember("unsent", card);
  const sent = await post(card, spare);
  if (latest("unsent")?.at === card.at) remember("unsent", null);
  return sent;
}
const cardOf = ({ place, date, sky }, { warm, after, strip, units, cans, rollups }, back) => ({ place, date, sky, at: Date.now(), warm, after, strip: [...strip], back, tally: tallyOf({ units, cans, rollups }) });
/** Another afternoon has been begun over this one, which ends it. One in which nobody could have settled yet leaves nothing. */
function giveUp({ place, date, options, round, back }) { if (back && round.gone >= SETTLE) send(cardOf({ place, date, sky: options?.sky }, { ...round, warm: Math.floor(round.well + 1e-6), after: Math.floor((round.late ?? 0) + 1e-6) }, back)); }

/** Back at the title, because the afternoon in the picture has gone on in another tab, or was ended there. */
function elsewhere() {
  news = hold.over ? ELSEWHERE.over : ELSEWHERE.on;
  title();
  $("told").textContent = news;
}
/** Looks at the device again, where another tab may have been. */
function lookAgain() {
  if (document.hidden) return;
  if (hold?.lost) return elsewhere();
  if (screen === "cover") cover();
  if (screen === "choose" && picked) setStart(picked.options.start);
}
addEventListener("storage", lookAgain);
addEventListener("pageshow", lookAgain);
document.addEventListener("visibilitychange", lookAgain);

/**
 * An afternoon of the list, or one from an address. With `hover` it goes round and round from above until it is begun. One that is
 * `plain` is kept, `left` is one broken off, and `held` is what this tab has of it already if it is only the day, the sky or the picture
 * that changes. `exact` is whether it is at the moment that the address gives.
 */
async function lay({ place, date, options = {}, again = () => begin({ place, date, options }) }, { hover = false, plain = false, left = null, held = null, exact = !plain } = {}) {
  const mine = clear(PLACES[place], place === "catford"), sky = skyFor({ date, options }), own = (hold = plain ? held ?? sittings.take(left, giveUp) : null), world = worldOn(await openPlace(place, mine), date);
  if (!world) return null;
  // The weather is waited for a little, so that neither the picture nor the rules often change under anybody.
  let come = false;
  sky.come.then(() => { come = true; });
  await making.step("sky");
  if (!come) await Promise.race([sky.come, new Promise((r) => setTimeout(r, 3000))]);
  if (mine !== turn) return null;
  // What it was settled as, under which sky, and the best there was before it.
  let card = null, settled = left?.settled ?? (left && !left.moved && left.round.rules === RULES && satDown(left.round, sunDay(world, date).sunset) ? { last: 0 } : null);
  /** The best of an afternoon is settled as its sun goes down, however long anybody stays after it, and once, whatever the sky is by the time that it is gone on with. */
  function settle({ warm, byHand }, kind) {
    if (settled || !plain) return;
    const key = scoreKey(place, date, options, kind), scores = latest("well", {}), last = byHand ? 0 : (scores[key] ?? 0);
    settled = { kind, last };
    if (!byHand && warm) remember("well", { ...scores, [key]: Math.max(last, warm) });
  }
  const away = () => setTimeout(() => { if (hold === own) elsewhere(); });
  layout = { place, date, options, again, plain, held: own, get settled() { return settled; } };
  return use((step) => createPlay({
    step, renderer, world, date, options: { ...options, hover }, params: exact ? params : new URLSearchParams(plain ? [] : [...params].filter(([k]) => LOOKS.includes(k))), sky, calm, phone, sound, hear, left,
    // An afternoon from an address is somebody's photograph, and is not kept.
    keep: plain ? (sitting) => {
      if (!sitting) own.end();
      else if (!own.keep({ place, date, options, settled, ...sitting })) away();
    } : undefined,
    onPicture: (moment) => putAside({ place, date, sky: options.sky, ...moment }, plain),
    onDay: async (day, kept, { sky, ...seated }) => {
      const air = day === date ? sky && { sky } : carried(place, date, sky), next = await lay({ place, date: day, options: { ...seated, ...air, ...(options.now !== undefined && day === date && { now: options.now }) }, again: () => begin({ place, date: day, options: { ...air } }) }, { plain: true, left: kept, held: own });
      if (!next) return;
      show("margin");
      next.start();
      next.clock(true);
      $("day").focus({ preventScroll: true });
    },
    // The night has run into the next day, or somebody has gone back to the present, which is `seated.now`. It is on the device at once. What comes back lays it, when the frame that it is called in is over.
    onDawn(day, next, seated) {
      if (own?.lost) return;
      const air = seated.now === undefined ? carried(place, date, options.sky) : {}, then = { now: 0, ...seated, ...air }, held = !plain ? null : next.moved === "sky" ? own : sittings.take(null, giveUp);
      if (held !== own) held.keep({ place, date: day, options: then, ...next });
      return () => setTimeout(async () => {
        if (mine !== turn) return;
        const laid = await lay({ place, date: day, options: then, again: () => begin({ place, date: day, options: { ...air } }) }, { plain, left: next, held });
        if (!laid) return;
        show("margin");
        laid.start();
      });
    },
    // Nor does it count: only what was sat through from its beginning is a score.
    onSunset({ state }, kind) { if (!own?.lost) settle(state, kind); },
    onScore({ state, back, spare }, kind) {
      // One that another tab has taken up is counted there.
      if (own?.lost) return away();
      card = send(cardOf({ place, date, sky: options.sky }, state, back), spare);
      if (!plain) return;
      settle(state, kind);
      remember("played", latest("played", 0) + 1);
    },
    onOver(result) {
      if (own?.lost) return;
      $("leave").textContent = "Back to the start";
      $("home").hidden = true;
      screen = "ending";
      sound.play("pencil");
      showEnding(result, { again, other: () => choose(place), card, before: settled?.last, kind: settled?.kind });
    },
  }));
}
const LOOKS = ["bare", "still", "fov"]; // what of an address is about the picture and not about the moment
/** Makes the picture again, once the browser has given the graphics back, and goes on from where it was. */
async function restore() {
  if (!scene) return; // one that is being made begins again by itself
  if (hold?.lost) return elsewhere();
  if (screen === "cover") return title();
  if (screen === "choose") return pick(picked);
  const { settled, held, ...as } = layout, here = scene.here(), { left, over } = here;
  if (!left && !over) return title();
  const next = await lay({ ...as, options: as.plain ? as.options : { ...as.options, ...here.seated } }, { plain: as.plain && !over, exact: false, held, left: left && { ...left, settled } });
  if (!next) return;
  show(over ? "ending" : "margin");
  if (!over) next.start();
  next.goOn(here);
}
async function begin(afternoon, left = null) {
  news = "";
  remember("place", afternoon.place);
  const ready = await lay(afternoon, { hover: true, plain: true, left });
  if (!ready) return;
  show("margin");
  ready.start();
  print.focus({ preventScroll: true });
}

// --- choosing an afternoon
let picked = null, offered = [], usually = null; // `usually` is when the one that is picked begins if nobody sets a time
async function choose(place = recall("place", "park"), sent = null) {
  const list = afternoons().flatMap((a) => (sent && a.id === `today-${sent.place}` ? [sent, a] : [a])), scores = latest("well", {});
  show("choose");
  offered = list;
  $("list").innerHTML = Object.keys(PLACES).map((p) => `<div role="group" aria-label="${PLACES[p]}"><h2>${PLACES[p]}</h2>${list.filter((a) => a.place === p).map((a) => {
    return `<button type="button" data-id="${a.id}"><b>${a.name}</b><span>${a.daily ? dateWords(a.date) : shortDate(a.date)}</span></button>`;
  }).join("")}</div>`).join("");
  // The best of an afternoon is the best under its sky, which may have to be asked for.
  for (const a of list) {
    const b = $("list").querySelector(`[data-id="${a.id}"]`), sky = skyFor(a);
    sky.come.then(() => {
      const kind = kindOf(sky.sky), best = Math.max(...[a.options, { ...a.options, now: undefined }].map((o) => scores[scoreKey(a.place, a.date, o, kind)] ?? 0)); // one of the same day that began three hours before sunset is shown as well
      if (kind !== "clear") b.querySelector("span").textContent += `, ${KIND[kind]}`;
      if (best) b.insertAdjacentHTML("beforeend", `<em>${escaped(best)}</em>`);
    });
  }
  pick(list.find((a) => a.id === picked?.id && a.place === place) ?? list.find((a) => a.place === place));
}
async function pick(afternoon) {
  picked = afternoon;
  for (const b of $("list").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.id === afternoon.id);
  const { start, ...options } = afternoon.options, base = { ...afternoon, options }, typed = ["day", "fair"].find((id) => document.activeElement === $(id)), sky = skyFor(afternoon), cleared = afternoon.options.sky === "clear";
  if (!afternoon.words) picked.words = "";
  dial.away();
  usually = null;
  setStart(start);
  const laid = await lay(base, { hover: true, plain: true });
  if (!laid || screen !== "choose") return;
  const air = () => ({ fair: !sky.real && kindOf(sky.sky) === "clear", choice: sky.real || (!!afternoon.options.sky && known(afternoon.date)) });
  /** What is said of it, once its sky is known. A record that comes late is told of when it does. */
  const about = () => {
    if (scene !== laid) return;
    const how = cleared ? "cleared" : !sky.real ? "unknown" : noonOf(afternoon.date) < noonOf(today()) ? "past" : "coming";
    if (!afternoon.words) picked.words = afternoon.daily ? TODAY(kindOf(sky.sky), cleared) : ANY_DAY(afternoon.date, how);
    setStart(picked.options.start);
    dial.sky(air());
  };
  const { sunrise, sunset, dawn, wall, start: usual } = laid.afternoon;
  // The clock goes round over the picture, so the button says what time it will be.
  usually = afternoon.options.now === undefined ? usual : null;
  setStart(picked.options.start);
  // The hands go round by themselves until somebody takes hold of them, and stay where they are put.
  dial.show(afternoon.date, { t: usual, sunrise, sunset, dawn, wall }, {
    ...air(),
    hold: (on) => { if (picked.options.start === undefined) laid.hold(on ? $("sweep").valueAsNumber : null); },
    turn: (t) => { laid.hold(t); setStart(t === usual ? undefined : t); },
    day: (date) => { const options = { start: picked.options.start, ...carried(picked.place, picked.date, picked.options.sky) }, listed = offered.find((a) => a.daily && a.place === picked.place && same(a.date, date)); pick(listed ? { ...listed, options: { ...listed.options, ...options } } : { id: "any", place: picked.place, date, options }); },
    clear: (on) => {
      const { start } = picked.options, listed = offered.find((a) => a.id === picked.id), { sky, says, ...rest } = picked.options;
      pick(on && listed?.options.sky ? { ...listed, options: { ...listed.options, start } } : { ...picked, words: undefined, options: { ...rest, ...(on && { sky: "clear" }) } });
    },
  });
  sky.come.then(about);
  if (picked.options.start !== undefined) { setStart(Math.min(dawn - 1, Math.max(sunrise, picked.options.start))); laid.hold(picked.options.start); dial.at(picked.options.start); }
  $(typed ?? "begin").focus({ preventScroll: true });
}
/** The time an afternoon is to begin at, if somebody has set one, and three hours before sunset if not. */
function setStart(start) {
  picked = { ...picked, options: { ...picked.options, start } };
  if (start === undefined) delete picked.options.start;
  const at = start ?? usually;
  $("begin").textContent = at === null ? "Sit down" : `Sit down at ${clockWords(saysOf(picked.date, at).clock)}`;
  const left = sittings.find();
  $("about").textContent = `${start === undefined ? picked.words : BY_HAND}${left ? ` ${GIVES_UP(clockWords(saysOf(left.date, left.round.t).clock))}` : ""}`;
}
$("list").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b && (b.dataset.id !== picked?.id || picked.options.start !== undefined || picked.options.sky !== offered.find((a) => a.id === picked.id)?.options.sky)) pick(offered.find((a) => a.id === b.dataset.id)); });
/** Today in a place, from this minute. */
const todayIn = (place) => afternoons().find((a) => a.daily && a.place === place);
$("begin").addEventListener("click", () => {
  if (!picked) return;
  // The list may have been open since yesterday.
  if (picked.options.now !== undefined && !same(picked.date, present(picked.place).date)) return void begin(todayIn(picked.place));
  remember("place", picked.place);
  if (scene?.mode !== "opening" || scene.world?.place !== picked.place || picked.options.start !== undefined) return void begin(picked);
  show("margin");
  scene.start();
});

$("sit").addEventListener("click", () => { const places = recall("place", "park"); begin(latest("played", 0) ? todayIn(places) : FIRST_AFTERNOON); });
$("go-on").addEventListener("click", () => { const left = sittings.find(); if (left) return begin(left, left); news = ELSEWHERE.over; cover(); $("sit").focus(); });
$("other-one").addEventListener("click", () => choose());
$("box").addEventListener("click", openShoebox);
$("leave").addEventListener("click", () => { news = ""; title(); });
async function hear(want) { await sound.toggle(want); $("sound").textContent = sound.on ? "Turn sound off" : "Turn sound on"; }
$("sound").addEventListener("click", () => hear());
addEventListener("keydown", (ev) => { if (ev.key.toLowerCase() === "m" && !ev.metaKey && !ev.ctrlKey && !ev.repeat && ev.target.tagName !== "INPUT") hear(); });

const LYING = "(max-height: 480px) and (orientation: landscape)"; // a phone on its side has the picture beside the margin
const pace = createPace(), beat = createBeat();
for (const type of ["pointerdown", "pointermove", "pointerup", "wheel", "keydown", "keyup"]) addEventListener(type, beat.wake, { capture: true, passive: true });
function resize() {
  const sheet = $("sheet"), box = print.getBoundingClientRect(), { paddingLeft, paddingRight } = getComputedStyle(sheet);
  const wide = document.body.classList.contains("bare") ? box.width : Math.min(sheet.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - (matchMedia(LYING).matches ? 344 : 0), box.height * 1.62);
  sheet.style.setProperty("--wide", `${Math.round(wide)}px`);
  const w = Math.max(200, Math.round(wide)), h = Math.max(200, Math.round(print.clientHeight)), limit = phone ? 1.0e6 : 4.2e6;
  scene?.resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h))));
  beat.wake(); // a sheet of another size is blank
}
for (const el of [document.body, $("margin"), $("ending"), $("choose"), $("cover")]) new ResizeObserver(resize).observe(el);

renderer.setAnimationLoop((now) => {
  const since = Math.min(0.1, (now - before) / 1000 || 0);
  before = now;
  // Nothing passes unseen while the browser has taken the graphics away, which it gives back by itself, or while the page is hidden.
  if (!scene || document.hidden || renderer.getContext().isContextLost()) return;
  const dt = Math.min(0.1, beat.next(since, scene.stage.stir));
  if (!dt) return;
  scene.frame(now, dt);
  if (making.on) making.done();
  scene.stage.press.refine(pace(dt, beat.due));
  if (screen === "cover") sound.scene({});
  game.frames = ++frames;
});

const game = (window.game = {
  renderer, frames: 0, sound, title, choose, begin,
  playAt: (place, date, options) => lay({ place, date, options }).then((s) => { if (!s) return; show("margin"); s.start(); }),
  get scene() { return scene; }, get stage() { return scene?.stage; }, get afternoon() { return scene?.afternoon; }, get world() { return scene?.world; }, get round() { return scene?.round; }, get flock() { return scene?.flock; }, get mode() { return scene?.mode; }, get foot() { return scene?.foot; }, get screen() { return screen; },
});

const unsent = recall("unsent");
if (unsent) send(unsent);

/** Opens the page at whatever its address asks for. */
export async function open() {
  if (moment) {
    // A fixed moment starts there, with nothing in the way.
    const laid = await lay({ place, date });
    if (laid) { show("margin"); laid.start(); }
  } else if (params.has("title")) await title();
  else if (params.has("choose")) await choose(place);
  else if (at || named) {
    // Somebody sent this: the same afternoon they had, waiting to be begun.
    picked = at && { id: "sent", name: "Sent to you", place, date, words: "Somebody else sat through this one. Same sky, same seat, same cats.", options: air ? { sky: air } : {} };
    await choose(place, picked);
  } else await title();
  window.ready = true;
}
