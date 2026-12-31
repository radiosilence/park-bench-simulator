import * as THREE from "three";
import { heightAt, fenced } from "./sim/world.js";
import { EMPTIES, binFor, binNear, createLob, emptyBy, handAt, powerOf, thrown, HAND, HOLD, SHELTER, stirred } from "./sim/lob.js";
import { blocksOf } from "./sim/hang.js";
import { armed, sideOf, twoWay, footing } from "./sim/sides.js";
import { LENGTH, createAfternoon, sitterAt, SUN, DAPPLE, SHADE } from "./sim/afternoon.js";
import { createRound, satThrough } from "./sim/round.js";
import { planDay, dice } from "./sim/plan.js";
import { bestRoute } from "./sim/route.js";
import { lightAt } from "./sim/shade.js";
import { THINGS, KINDS, FARES, ALL, stockOf, COUNTERS, RULES, SETTLE, PACE, BACK, AHEAD, TWIG, CAN, unitsOf, CHILL, DAMP, STORY, CLUES as CLUE_COUNT } from "./sim/things.js";
import { EATEN } from "./draw/hands.js";
import { SERVED } from "./draw/glass.js";
import { createStage } from "./draw/stage.js";
import { groundAlong } from "./draw/twig.js";
import { present, sameDay } from "./afternoons.js";
import { layNames } from "./draw/lettering.js";
import { createNames } from "./draw/names.js";
import { ICONS } from "./icons.js";
import { called, isLit, closed } from "./sim/hours.js";
import { NOVEL, FOOTBALL, KNITTING, DOZE, CLUES, BOOK } from "./reading.js";
import * as W from "./words.js";
import * as S from "./skywords.js";
import { STORIES, CUT_SHORT } from "./stories.js";
import { recall, remember, latest, joinBirds } from "./store.js";
import { createFlock, scout, scouts, ESCORT, LONG_WALK, FOODS, OVER_TABLE } from "./sim/flock.js";
import { byId, CAST } from "./sim/cast.js";
import * as B from "./birdwords.js";
import * as L from "./speakerwords.js";
import * as E from "./emptywords.js";
import { surroundings } from "./sim/acoustics.js";
import { between as inTheWay } from "./sim/heard.js";
import { createHearing } from "./hearing.js";
import { overBy, onWay, landed, lasts, gripOn, LANDING } from "./sim/over.js";
import { createWalker, doorBy, seatBy, upFrom, EYE } from "./sim/walk.js";
import { solidsOf } from "./sim/solid.js";
import { createListener } from "./sim/taste.js";
import { speakerSpot } from "./sim/things.js";
import { dial } from "./dial.js";
import { message } from "./cards.js";
import * as N from "./nightwords.js";
import { createFox } from "./sim/fox.js";
import { standing, eveningOut, outside, heardFrom, NOD, FAR } from "./sim/friends.js";
import { sunDay } from "./sim/sun.js";
import { share } from "./sim/weather.js";
import { known } from "./skies.js";
import { numberIn, clockIn, companyIn, oneOf } from "./address.js";
import { createTalk } from "./regulartalk.js";
import { lineOf } from "./regularwords.js";
import { WET, regular, regularOf } from "./sim/regulars.js";

const $ = (id) => document.getElementById(id);
const rad = Math.PI / 180, TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const REACH = 9; // metres a twig can be thrown
const GLIMPSE = 4.5; // seconds that a tap shows another time for

/**
 * One afternoon at one place, from the first bench to the replay. `options` fixes any part of it: the date, the plan of
 * the day, and with `params` one exact moment. `left` is an afternoon broken off, to go on with, and `keep` is given what it
 * takes to go on with this one: now and then as it goes along, and nothing once it is over. `onDay` is given another date
 * and the same, when the date is changed on the bench. `onScore` hears of the end as soon as it comes,
 * `onSunset` of the sun going down on the way there, `onDawn` of the next day with what is on the bench, and `onOver` once it
 * is to be shown. `onPicture` is given the best picture of it so far, whenever there is a better one. `step` is told of each
 * part of the place before it is made, as in draw/stage.js.
 */
export async function createPlay({ renderer, world, date, options = {}, params = new URLSearchParams(), sky, calm, phone, sound, hear = () => {}, left = null, keep, onDay, onPicture = () => {}, onScore = () => {}, onSunset = () => {}, onDawn = () => {}, onOver = () => {}, onLeave = () => {}, step = () => {} }) {
  const number = (k, otherwise, least = 0, most = 1) => numberIn(params, k, otherwise, least, most), has = (k) => params.has(k), still = has("still");
  await step("sun");
  const afternoon = createAfternoon(world, date, { start: options.start ?? options.now, sky }), print = $("print");
  await step("ways");
  solidsOf(world);
  // Whoever has shared your bench before is to be found on one of theirs.
  const met = still ? [] : Object.entries(latest("regulars", {})).filter(([, k]) => k.n).map(([id]) => id);
  const plan = planDay(afternoon, { name: world.place, avoid: world.avoid, known: met, soon: options.now !== undefined, ...options });
  const asked = number("seat", null, 0, world.seats.length - 1);
  if (asked !== null) { const i = Math.round(asked), side = twoWay(world.seats[i]) ? number("side", afternoon.sides[i]) : 0; Object.assign(plan, { seat: i, end: number("end", 1) > 0 ? 1 : 0, side: side ? 1 : 0 }); }
  const stage = await createStage(renderer, afternoon, { phone, seed: plan.seed, sky, calm, still, step }), { hands, things } = stage.seats, startAt = clockIn(params, "t"), round = createRound(afternoon, plan, left?.round, { byHand: startAt !== null || options.start !== undefined }), { state } = round;
  if (startAt !== null) { state.t = clamp(startAt, afternoon.sunrise, afternoon.dawn - 1); state.gone = Math.max(0, state.t - afternoon.start); }
  if (left?.moved) round.setClock(state.t, { now: true }); // to the minute that it was kept at, as it would be if it were opened from the device
  stage.morning(state.t);
  await stage.warmUp(step, sideOf(world.seats[state.seat], state.side));
  const stop = new AbortController(), listen = (el, type, fn, more = {}) => el.addEventListener(type, fn, { signal: stop.signal, ...more });
  const chance = dice(`words ${plan.seed}`), any = (list) => list[Math.floor(chance() * list.length)];

  /** The sitter's own hand that the end of the bench is at: 1 for the right. */
  function handOf() { return (state.end * 2 - 1) * (state.side ? -1 : 1); }
  let mode = "opening", look = { yaw: number("yaw", 0, -180, 180), pitch: number("pitch", -14, -89, 89) }, slide = handOf(), lids = 0, flight = null, hover = options.hover ? { t: afternoon.start, held: null } : null, wanted = null, taken = left?.moved ? null : (left?.worth ?? null); // what the next picture and the last one are worth
  // Birds made up for a test or a photograph are not remembered.
  const pretend = oneOf(params, "flock", ["new", "friends", "army"]), birds = pretend ? { known: Object.fromEntries(CAST.filter((b) => b.place === world.place && (pretend === "army" || (pretend === "friends" && b.kind !== "magpie"))).map((b, i) => [b.id, { t: pretend === "army" || i < 2 || b.kind !== "crow" ? 0.9 : 0.35, n: 5, g: 1 }])) } : recall("birds", {});
  let before = structuredClone(birds);
  const flock = createFlock({ place: world.place, saved: birds, seed: still || pretend ? plan.seed : plan.seed + (Date.now() % 1e6) }), made = [];
  let feeding = null, empty = null, sent = [], stepped = null, murmured = 0, named = null, march = null;
  const countOf = {};
  let setting = null, going = 0, touching = null; // the clock's hands while they are held, and what the mouse is on that a hand could use
  let back = 0, shift = 0, held = null, chalk = 0, hurry = false, aiming = null, over = null, replay = null, chosen = null, settled = null, meant = null, shownTip = null, heard = state.log.length, line = -1, solving = null, quiet = 0, showing = 0;
  let wayWanted = null; // the side asked for of a bench that is not sat on yet
  let foot = null; // whoever is up and about, as sim/walk.js has them, with the way they look
  let spin = 0, heading = null; // from above: the way the picture is being turned, 1 for clockwise, and the bearing it is on its way to
  const dark = (t = state.t) => afternoon.dark(t);
  /** Whether there is any edge of shade to look at: where you sit or, from above, anywhere. Cloud hides it, and it moves on behind. After sunset there is none. */
  const edges = (t = state.t) => !dark(t) && (mode === "up" || foot ? share(sky.sky.at(t)) > 0.12 : afternoon.shines(state.seat, t));
  /** By when what is shown from above has been through all there is: sunset, or a few hours on where it was dark to begin with. */
  const closes = afternoon.minutes ? afternoon.sunset : Math.min(afternoon.dawn, afternoon.start + LENGTH);
  const seat = () => sideOf(world.seats[state.seat], state.side), seatName = (i) => W.seatWords(world, world.seats[i]);
  // What is worth reading is held for a while. Remarks in passing wait for it, and what cannot wait gives it back after.
  // What was asked for, by pressing something, is always held for as long as it takes to read, and nothing the game has
  // to say of its own accord cuts that short.
  const about = () => mode === "seat" || mode === "foot"; // where there is time to read, and lines wait for one another
  const READ = 7000, reading = (words) => 2500 + words.length * 45;
  let said = "", saidAt = 0, until = 0, later = null, bidden = false, unbidden = false, passing = false, question = ""; // `unbidden` while the afternoon itself is what is talking, `passing` for a line that broke in on another, `question` what the last to come up asked
  const holding = () => performance.now() < until, waits = () => unbidden && bidden && holding();
  const show = (words, hold, next) => { passing = false; said = words; saidAt = state.t; murmured = performance.now(); until = murmured + hold; later = next; $("says").textContent = words; $("says").classList.remove("gone"); };
  const owing = () => (later?.owed ? later : null);
  /** Lines wait in the order they came, except that somebody who is standing there goes first. */
  const behind = (line, one) => ({ ...line, next: line.next ? behind(line.next, one) : one });
  /** Of the lines that wait, those that have never been shown. Pressing something does away with the rest. */
  const unseen = (line) => line && (line.fresh ? { ...line, next: unseen(line.next) } : unseen(line.next));
  const queue = (words, hold = READ, asks = false) => { const first = owing(), one = { words, hold, by: performance.now() + 25000, owed: true, fresh: true, asks, next: asks ? first : null }; later = first && !asks ? behind(first, one) : one; };
  const say = (words, hold = 0, next = null) => {
    if (waits()) return queue(words, hold || READ);
    bidden = !unbidden;
    show(words, bidden && words ? Math.max(hold, reading(words)) : hold, next ?? (!about() ? null : bidden ? unseen(owing()) ?? null : owing()));
  };
  /** Whether what is there has not been up for long enough to be read, whatever it is. */
  const unread = () => said && performance.now() - murmured < reading(said);
  const mutter = (words) => { if (!holding() && !owing() && !unread()) { bidden = false; show(words, 0, null); } else if (!later) later = { words, by: performance.now() + 12000 }; };
  const cut = (words, asks = false) => {
    // Whoever comes asks at once, except that how the minutes count is only ever said the one time.
    if (waits() || (asks && said === W.SETTLED.first && unread())) return queue(words, READ, asks);
    const owed = holding() && !passing ? { words: said, by: performance.now() + 25000, owed: true, next: owing() } : owing();
    say(words, owed ? 5000 : 0, owed);
    passing = true;
  };
  /** Takes a line away once there has been time to read it, or sooner if the afternoon has left it behind. One that is still the thing to do stays. */
  function hush() {
    if (!said || holding() || still || state.caller || aiming || feeding || empty || held || setting || !about()) return;
    const old = performance.now() - murmured, needs = reading(said);
    if (old < (Math.abs(state.t - saidAt) > 12 ? needs : needs + 4000)) return;
    said = "";
    $("says").classList.add("gone");
  }
  function sayLater() {
    // Whoever is standing there goes on asking, whatever has been said meanwhile. It may be all that tells who they are.
    const busy = aiming || feeding || held || setting;
    if (state.caller && question && said !== question && !later?.asks && !busy && mode === "seat" && !holding() && performance.now() - murmured > reading(said)) { bidden = false; return show(question, 0, later); }
    // Whoever is standing there has been asking since before the line that they are waiting for was read.
    if (!later || holding() || (!later.owed && unread()) || (state.caller && !later.asks) || !about()) return;
    const { words, by, owed, asks, hold = READ, next } = later;
    later = null;
    if ((asks && !state.caller) || performance.now() >= by) later = next ?? null;
    else { bidden = false; show(words, owed ? hold : 0, next); }
  }

  // --- the camera
  const pose = (position, yaw, pitch, fov) => ({ position, yaw, pitch, fov });
  /** The print is wider or taller than the view was composed for, so the shorter side keeps its angle. */
  const spread = (fov) => (stage.camera.aspect >= 1.2 ? fov : 2 * Math.atan(Math.tan((fov * rad) / 2) * Math.min(1.35, 1.2 / stage.camera.aspect)) / rad);
  const seated = () => pose(stage.seats.eye(seat(), slide), seat().f + look.yaw, look.pitch + (calm ? 0 : hands.nod * 17) + (recall("steady") ? 0 : trembles * 0.13), number("fov", 64, 5, 120));
  const footed = () => pose(foot.in ? foot.in.eye.clone() : new THREE.Vector3(foot.x, foot.z + EYE + foot.bob, -foot.y), foot.yaw, foot.pitch - foot.nod, number("fov", 64, 5, 120));
  function above() {
    const { x, y, yaw, high, tilt = 46 } = over, away = high / Math.tan(tilt * rad);
    return pose(new THREE.Vector3(x - Math.sin(yaw * rad) * away, heightAt(world, clamp(x, 1, world.w - 2), clamp(y, 1, world.h - 2)) + high, -(y - Math.cos(yaw * rad) * away)), yaw, -tilt, 50);
  }
  function aim(p) {
    const { camera } = stage, fov = spread(p.fov);
    camera.position.copy(p.position);
    camera.rotation.set(p.pitch * rad, -p.yaw * rad, 0, "YXZ");
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  function between(a, b, k) {
    const turn = ((((b.yaw - a.yaw) % 360) + 540) % 360) - 180;
    return pose(a.position.clone().lerp(b.position, k), a.yaw + turn * k, a.pitch + (b.pitch - a.pitch) * k, a.fov + (b.fov - a.fov) * k);
  }
  /** Raises the view from above until some places all fit on the print, whatever its shape. */
  function rise(places, most) {
    const fits = () => { aim(above()); stage.camera.updateMatrixWorld(); return places.every((p) => { const q = project(p.x, p.y, 3); return q.x > 24 && q.y > 40 && q.x < print.clientWidth - 24 && q.y < print.clientHeight - 24 && q.shown; }); };
    while (!fits() && over.high < most) over.high *= 1.08;
  }
  /** Moves the camera, and the hands of the clock with it, then calls `then`. Cuts instead when motion is unwelcome. */
  const RISES = 2; // seconds up to where the whole place is seen from, or down again
  function fly(from, to, seconds, then, clock = [state.t, state.t]) {
    flight = { from, to, k: 0, seconds: calm ? 0.01 : seconds, then, clock };
    if (!calm && Math.abs(from.position.y - to.position.y) > 10) stage.way(from.position, to.position);
  }

  // --- decisions
  const free = () => mode === "seat" && !aiming && !flight;
  /** Brings something out of the bag, whatever is out already: food and drink are had alongside it, and anything else takes its place. */
  function takeOut(kind) {
    if (!free()) return;
    if (state.out?.kind === "doze") { round.packUp(); if (kind === "doze") return react(); }
    if (kind === "lager") return lager();
    if (!round.has(kind)) return;
    if (state.out && ALL[kind].endless) return nip(kind);
    if (state.out?.kind === kind) return packUp();
    const begun = state.bag[kind]?.done > 0, noted = state.log.length;
    round.takeOut(kind);
    line = -1;
    sound?.play(kind);
    const words = state.log.slice(noted).some((e) => e.type === "paper") ? S.PAPER : round.feel() === "dark" && N.NO_LIGHT[kind] ? (lamplit() ? N.BY_LAMP : N.NO_LIGHT)[kind] ?? W.OUT[kind] : begun ? W.GO_ON[kind] : kind === "coffee" && W.byCafe(seat()) ? any(W.CORNER) : (W.OUT[kind] ?? "");
    say(words, words ? 2500 : 0);
    snap(ALL[kind].minutes * 0.6);
    solving = null;
    if (kind === "crossword") nextClue();
    heard = state.log.length;
    drawBag();
  }

  // --- the hands: a drink, and something to smoke. Neither runs out.
  const handsFree = () => mode === "seat" && !flight && !aiming && !empty && !hands.flinging && state.out?.kind !== "doze";
  /** Drinks from the can while it is worth drinking from, and otherwise opens another. */
  function lager() {
    if (state.can?.left && round.fresh()) return swig();
    if (!handsFree() || hands.drinking) return;
    round.open();
    heard = state.log.length;
    sound?.play("lager");
    const felt = round.feel(), is = round.damp && felt !== "rain" ? "damp" : felt;
    say(state.cool && is === "dark" ? N.CAN : !state.cool ? (S.CAN[is] ? S.ANOTHER : W.ANOTHER) : is === "sun" ? W.SUNNY : S.CAN[is] ?? W.OUT.lager, 2500);
    drawBag();
  }
  const temp = () => stage.skylight.now?.temp ?? 12, chilly = () => temp() < 11;
  /** How much a hot drink steams: more the colder it is, and less as the coffee cools. A flask keeps tea as it was. */
  const steaming = () => clamp((17 - temp()) / 14, 0, 1) * (state.out?.kind === "tea" || state.out?.kind === "cuppa" ? 1 : round.heat(temp()) ?? 0);
  /** A sip or a bite, from the bench beside you or straight out of the bag. */
  function nip(kind) {
    if (!handsFree() || hands.drinking) return;
    const { out } = state, mine = out?.kind === kind;
    const cup = kind === "coffee" || SERVED.includes(kind) ? (mine ? out : state.bag[kind]) : null, left = cup ? 1 - cup.done / cup.minutes : mine ? 1 - out.done / out.minutes : kind === "coffee" ? 1 : 0.8;
    hands.swig(kind, { left, loose: !mine, cosy: (kind === "coffee" || kind === "cuppa") && chilly() }, (what) => {
      if (what !== "drunk") return;
      sound?.play(EATEN.includes(kind) ? "bite" : "swig");
      if (SERVED.includes(kind)) return tastes(kind);
      if (kind !== "coffee") return say(any(W.EATS[kind] ?? (kind === "tea" ? W.SIPS : W.BITS)));
      const hot = round.heat(temp()) ?? 1;
      // The last of it has its own words, which come with the end of anything.
      if (round.sip() && round.heat(temp()) !== null) { say(any(hot > 0.5 && chilly() ? W.COFFEE.cold : hot > 0.7 ? W.COFFEE.hot : hot > 0.4 ? W.COFFEE.warm : W.COFFEE.luke)); heard = state.log.length; }
      drawBag();
    });
    sound?.play("lift");
  }
  /** A mouthful of what came from the pub or a cafe goes down, wherever that is. Returns how much is left, from 0 to 1. */
  function tastes(kind) {
    const before = state.units, thing = round.sup(kind);
    if (!thing) return 0;
    const left = 1 - thing.done / thing.minutes, first = state.units > before && !recall("counted");
    if (first) remember("counted", 1);
    if (left > 0.001) { say(first ? W.UNITS_IN(kind, unitsOf(kind)) : any(W.EATS[kind] ?? W.COFFEE.hot), first ? READ : 0); heard = state.log.length; }
    drawBag();
    return left > 0.001 ? left : 0;
  }
  /** A pull at the can, which is opened first if it has to be. */
  function swig() {
    if (!handsFree() || hands.drinking) return;
    if (!state.can?.left && round.open()) sound?.play("lager");
    const last = state.can.left <= CAN.swig;
    things.can(state.can.left / CAN.ml);
    hands.swig("lager", { left: state.can.left / CAN.ml, last }, (what) => {
      if (what === "drunk") {
        const can = round.swig(), heat = can?.heat / CHILL;
        // The afternoon may have ended with the can on its way up.
        if (!can) return;
        sound?.play("swig");
        const counted = recall("counted");
        if (!counted) remember("counted", 1);
        say(!counted ? W.UNITS : last ? W.SWIGS.last : any(heat < 0.2 ? W.SWIGS.cold : heat < 0.55 ? W.SWIGS.cool : W.SWIGS.warm));
        heard = state.log.length;
      } else if (last) { sound?.play("crush"); say(W.SWIGS.empty); }
      drawBag();
    });
    sound?.play("lift");
    drawBag();
  }
  function exhale(...how) { const a = (seat().f + look.yaw * 0.7) * rad; stage.smoke.breathe(hands.mouth(new THREE.Vector3()), new THREE.Vector3(Math.sin(a), 0.12 + Math.sin(look.pitch * rad) * 0.4, -Math.cos(a)), ...how); }
  let shivers = 0, trembles = 0, breath = 2, rub = 0; // how cold the sitter is, from 0 to 1, how far a shiver has the picture just now, and the seconds till a breath shows and till the hands are rubbed
  /** The cold as it shows: hands that are rubbed while the last of the warmth goes, breath in cold air, and fits of shivering in the hands and the picture as it gets to somebody. */
  function shiver(dt, clock) {
    const temp = stage.skylight.now?.temp ?? 20, here = mode === "seat" && !flight && !still && !calm;
    shivers += ((here ? (state.cold ? 1 : clamp(state.chill / CHILL, 0, 1) * 0.4) * clamp((13 - temp) / 9, 0, 1) : 0) - shivers) * Math.min(1, dt * 1.5);
    const fit = clamp(Math.sin(clock * 1.15) + 0.5 * Math.sin(clock * 2.9 + 1) + 0.1, 0, 1), beat = Math.sin(clock * 63) * 0.6 + Math.sin(clock * 81 + 1) * 0.4;
    trembles = shivers < 0.02 ? 0 : shivers * fit * beat;
    stage.seats.shiver(trembles);
    if ((rub -= dt) < 0) {
      const { is, left } = mode === "seat" ? round.mood() : {}, soon = is === "cold" || (is === "chilly" && left <= SOON);
      rub = soon && handsFree() && !still && !stage.seats.things.onLap && !feeding && hands.chafe() ? 11 + Math.random() * 7 : soon ? 1.5 : 0.5;
    }
    if (!here || temp >= 8 || hands.drinking || hands.smoking?.act || (breath -= dt) > 0) return;
    breath = 4.4 - 1.8 * shivers + Math.random() * 0.8;
    exhale(0.3, 0.16 + 0.2 * clamp((8 - temp) / 8, 0, 1));
  }
  function smoke() {
    const s = hands.smoking;
    if (!handsFree() || s?.act) return;
    const breathe = () => { exhale(calm ? 0.6 : 1); sound?.play("breathe"); };
    if (!s) round.roll();
    if (s?.lit) hands.toke((what) => { if (what === "puff") { s.burnt += 0.085; quiet = 0; breathe(); say(any(W.ROLLUP.toke)); } });
    else {
      const first = !s;
      hands.light((what) => { if (what === "lit") { quiet = 0; sound?.play("lighter"); say(first ? W.ROLLUP.lit[(state.rollups - 1) % W.ROLLUP.lit.length] : W.ROLLUP.relit); drawBag(); } if (what === "puff") breathe(); });
    }
    drawBag();
  }
  /** A rollup burns whether or not anybody smokes it, and goes out if nobody does. */
  function smoulder(dt) {
    const s = hands.smoking;
    state.smoking = !!s?.lit;
    if (!s?.lit || s.act) return;
    s.burnt += dt / 130;
    if ((quiet += dt) > 24) { s.lit = false; mutter(W.ROLLUP.out); drawBag(); }
    if (s.burnt > 0.8) { hands.putOut(); round.stub(); mutter(W.ROLLUP.end); drawBag(); }
  }
  // --- the speaker. It is good for nothing but listening to, and nobody is any worse off for having it on.
  const HALVED = { jungle: 2, daft: 3 }; // beats to a nod, where the tune goes too quickly for a neck
  const box = { out: false, on: false, loud: recall("loud", 1), where: null, listener: null, who: null, heard: 0, told: new Set(), title: "", wants: 0 };
  const tunes = sound?.speaker, playing = () => box.out && box.on && (still || tunes.playing), begins = (tell = say) => { box.title = tunes.title; tell(`${tunes.title}. ${L.STARTS[tunes.mood] ?? ""}`); };
  /** Where it stands, or where you are if you have it under your arm. */
  function boxAt(to) { const [x, z, h] = speakerSpot({ back: armed(seat()), table: seat().kind === "table" }, Math.sign(slide) || 1), a = seat().f * rad; return to.set(seat().x + Math.cos(a) * x - Math.sin(a) * z, footing(world, seat()) + h + 0.07, -(seat().y - Math.sin(a) * x - Math.cos(a) * z)); }
  async function listen1(on = !(playing() && sound.on), hush = false) {
    if (!box.out || mode === "end") return;
    // Pressing play is asking for sound.
    if (on && !sound.on) await hear(true);
    if (stop.signal.aborted) return;
    box.on = on;
    showDeck();
    sound.play("button");
    if (on) { stand(); tunes.play(box.loud); box.title = tunes.title; if (!hush) begins(); } else { tunes.pause(box.loud); say(L.STOPPED); }
  }
  /** Lets the place answer it: every bench has an echo of its own. */
  function stand(place = surroundings(world, seat().x, seat().y)) { if (box.where === state.seat) return; box.where = state.seat; box.next = null; tunes.enter(place, seat().f * rad); }
  async function speaker(out = !box.out) {
    if (!handsFree()) return;
    box.out = out;
    stage.seats.box.show(out, calm);
    if (!out) { sound.play("button"); box.on = false; tunes.pause(box.loud); say(L.AWAY); return drawBag(); }
    if (!sound.on) await hear(true);
    if (stop.signal.aborted) return;
    sound.play("wake");
    say(recall("speaker") ? L.TAKEN_OUT.again : L.TAKEN_OUT.first);
    remember("speaker", 1);
    // It stands lower than anybody looks, so the first thing is a glance at it and back.
    glance = calm ? null : { left: 2.6, yaw: look.yaw, pitch: look.pitch };
    drawBag();
    setTimeout(() => { if (box.out && !box.on && !stop.signal.aborted) listen1(true, true); }, 900);
  }
  let glance = null;
  function skip() { if (!box.out) return; showDeck(); sound.play("button"); tunes.next(); if (box.on) begins(); }
  function louder() {
    if (!box.out) return;
    showDeck();
    box.loud = (box.loud + 1) % 4;
    remember("loud", box.loud);
    tunes.set(box.loud);
    say(L.LOUDER[box.loud]);
  }
  for (const [id, act] of [["play", () => listen1()], ["skip", skip], ["louder", louder], ["away", () => speaker(false)]]) listen($(id), "click", act);
  // Its buttons are out for a while after it has been touched, and put themselves away.
  let decked = 0;
  const showDeck = () => { decked = performance.now() + 8000; drawDeck(); };
  function drawDeck() {
    const shown = box.out && mode === "seat" && $("bag").hidden && (still || performance.now() < decked || $("deck").matches(":hover, :focus-within")), words = `${shown}|${playing()}|${box.loud}|${tunes?.title}`;
    if ($("deck").dataset.words === words && $("deck").hidden === !shown) return;
    $("deck").dataset.words = words;
    if (($("deck").hidden = !shown)) return;
    $("tune").textContent = tunes.title;
    $("play").firstChild.textContent = playing() ? "Stop" : "Play";
    $("louder").firstChild.textContent = box.loud === 3 ? "Turn down" : "Turn up";
    $("level").setAttribute("aria-label", L.LEVELS[box.loud]);
    [...$("level").children].forEach((i, k) => i.classList.toggle("on", k <= box.loud));
  }
  /** The music as everybody else in the park has it: how loud, and where in the beat, whoever is making it. */
  function musicNow(clock) {
    if (!playing()) return null;
    const { mood, title } = tunes, beats = still ? 0 : tunes.beats(), steps = beats === null ? clock * 1.6 : Math.max(0, beats / (HALVED[mood] ?? 1)), { last } = box, since = clock - (last?.clock ?? 0);
    // The tempo is read off the beats as they go by, so that nothing plugged in has to know its own.
    if (last?.title !== title || steps < last.steps || since > 4) box.last = { title, steps, clock, beat: null };
    else if (since > 1) box.last = { title, steps, clock, beat: beats === null ? null : since / (steps - last.steps) };
    return { mood, title, loud: box.loud, steps, beat: box.last.beat, nod: calm ? 0 : beats === null ? tunes.push() : (0.5 + 0.5 * Math.cos(steps * Math.PI * 2)) ** 1.5, calm };
  }
  /** Whether there is room for a remark about something going on. */
  const room = () => mode === "seat" && !flight && !state.caller && state.out?.kind !== "doze" && !holding() && performance.now() - murmured > 3800;
  /** The regulars, who are only in Catford. A photograph is not remembered. */
  const posed = still ? {} : null, talk = createTalk(() => posed ?? latest("regulars", {}), (saved) => { if (!posed) remember("regulars", saved); }, afternoon.date.m === 12 && afternoon.date.d === 25);
  function hearRegulars(dt) {
    const words = talk.step(dt, stage.company?.regulars?.events.splice(0) ?? [], { who: state.company?.who, can: !!state.can?.left, crow: flock.birds.some((b) => b.kind === "crow" && b.at === "ground"), rain: (stage.skylight.now?.rain ?? 0) > WET, sun: edges() }, room);
    if (words) mutter(words);
  }
  /** Who has something to say about it, one at a time and none of them twice. */
  function hearPark(dt, music) {
    if (!tunes) return;
    const passed = stage.company.events.splice(0);
    if (!music || mode !== "seat") { box.listener = null; return; }
    if (music.title !== box.title && !still && !holding()) begins(mutter);
    const once = (key, words, after) => { if (!words || box.told.has(key) || !room()) return false; box.told.add(key); mutter(words); after?.(); return true; };
    for (const { kind, what } of passed) if (what !== "thanks" || box.told.has(`${kind} asks`)) once(`${kind} ${what}`, kind === "coat" && what === "waits" && !edges() ? S.COAT_WAITS : L.PASSING[kind]?.[what]);
    if (state.company && box.who !== state.company) { box.who = state.company; box.listener = createListener(state.company.who); }
    if (!state.company) box.who = box.listener = null;
    const what = box.listener?.step(dt, music), words = state.company && (L.BESIDE[state.company.who] ?? lineOf(state.company.who, "beside"))[what];
    if (what === "leaves") { round.excuse(); heard = state.log.length; stage.company.left(); mutter(words); drawBag(); } else if (words) { mutter(words); if (what === "tuts") sound.play("tut"); }
    box.heard += dt;
    const dog = stage.company.dog;
    if (dog === 1 && music.loud > 0 && state.t > 0 && performance.now() > (box.sang ?? 0) && (state.dog || state.caller)) { box.sang = performance.now() + 9000 + Math.random() * 6000; sound.play("howl"); stage.company.sing(); }
    if (dog !== null && state.dog) once(`dog ${dog}`, L.DOG[dog]);
    if (round.cat() && music.loud > 1 && box.heard > 9) once("cat", L.CAT);
    if (box.heard > 26 && !calm) once("foot", L.FOOT);
  }
  /** Turns the speaker's sound to where it is from here, and moves its cone. */
  const eye = new THREE.Vector3(), aside = new THREE.Vector3(), facing = new THREE.Vector3();
  function placeSound(dt, clock, music) {
    const { box: model, sitter } = stage.seats;
    if (!box.out) { model.update(dt); return; }
    // A new bench takes a moment to listen to, so it waits until the bench is drawn, and does it in two frames.
    if (box.on && box.where !== state.seat && !stage.settling && !foot) { if (box.next?.seat === state.seat) stand(box.next.place); else box.next = { seat: state.seat, place: surroundings(world, seat().x, seat().y) }; }
    const carried = foot || flight?.path || (march && !march.ends);
    boxAt(eye).sub(stage.camera.position);
    const metres = carried ? 0.6 : eye.length();
    eye.normalize();
    aside.setFromMatrixColumn(stage.camera.matrixWorld, 0);
    model.face(facing).transformDirection(sitter.matrixWorld);
    tunes.hear({ metres, side: carried ? 0.25 : clamp(aside.dot(eye) * 0.75 * clamp(metres / 0.8, 0, 1), -0.75, 0.75), off: carried ? 0.5 : (1 + facing.dot(eye)) / 2 }, flight ? 0.05 : 0.12);
    model.update(dt, { push: calm ? 0 : still ? number("push", 0.6) : tunes.push(), on: playing(), loud: calm ? 0 : box.loud }, clock);
    stage.seats.tap(music && box.heard > 24 && !calm && mode === "seat" ? 1 - music.nod : 0, handOf());
  }

  /** Whether the other end of the bench is free to slide along to, and where it is. */
  const asks = (type) => (state.caller?.type === type ? state.caller : null);
  const slides = () => mode === "seat" && !flight && !asks("stranger") && !aiming && !state.company && state.out?.kind !== "doze" && !round.cat();
  const endAt = () => { const { x, y } = sitterAt(seat(), -handOf()); return spot.set(x, footing(world, seat()) + 0.55, -y); };
  let better = false;
  /** Whether there is less harm there, by enough to be worth a shuffle. */
  const sunnier = () => slides() && afternoon.harm(state.seat, 1 - state.end, state.t, state.side) < afternoon.harm(state.seat, state.end, state.t, state.side) - 0.05;
  const apart = new THREE.Vector3();
  /** The labels hang over what they name, or at the edge of the picture nearest to it. */
  function hangTags() {
    const does = mode === "foot" && !flight && !still && !setting && !foot.in ? foot.does ?? foot.shut : null, ready = handsFree() && !still && $("bag").hidden, hang = (tag, on, at) => {
      if ((tag.hidden = !on)) return;
      at();
      const wide = print.clientWidth, tall = print.clientHeight, half = tag.offsetWidth / 2, { x: aside, z } = apart.copy(spot).applyMatrix4(stage.camera.matrixWorldInverse);
      spot.project(stage.camera);
      const out = z > -0.05 || Math.abs(spot.x) > 0.97, left = aside < 0;
      tag.classList.toggle("left", out && left);
      tag.classList.toggle("right", out && !left);
      const x = out ? (left ? half + 24 : wide - half - 24) : clamp(((spot.x + 1) / 2) * wide, half + 6, wide - half - 6), y = out ? tall * 0.6 : clamp(((1 - spot.y) / 2) * tall, 74, tall - 14) - 22;
      tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      return out ? null : { tag, x, y };
    };
    stage.camera.updateMatrixWorld();
    if (does) { put($("tag-foot"), does.words); $("tag-foot").disabled = !does.act; }
    hang($("tag-foot"), !!does, does?.at);
    hangGoods(hang);
    // One that is behind somebody does not call after them, though the keyboard finds it.
    $("tag-foot").classList.toggle("quiet", ["left", "right"].some((side) => $("tag-foot").classList.contains(side)));
    hang($("tag-you"), mode === "up" && !!foot && !flight && !near(state.seat), () => spot.set(foot.x, foot.z + 1.7, -foot.y));
    const on = ready && touching?.words && touching.there() && !hands.drinking;
    if (on) put($("tag-thing"), touching.words);
    hang($("tag-thing"), on, () => touching?.at());
    // Shown while there is something to be had from it. Otherwise it is there for the keyboard, and for whoever points at it.
    const room = asks("stranger");
    put($("tag-end"), room ? W.ASK.stranger.yes : W.SHUFFLE);
    $("tag-end").classList.toggle("quiet", !room && !better && !touching?.end);
    hang($("tag-end"), ready && (room || (!feeding && slides())), endAt);
    hang($("tag-dog"), ready && !!asks("dog") && !!stage.company.asking, () => askerAt(spot, 0.75));
    $("tag-twig").classList.toggle("quiet", !touching?.twig);
    hang($("tag-twig"), ready && twigs(), () => twigAt(spot));
    const [spare] = ready || canStoop() ? toThrow() : [];
    if (spare) put($("tag-empty"), E[foot ? "PICK" : "TAKE"][spare.k]);
    $("tag-empty").classList.toggle("quiet", !foot && !!recall("threw") && !touching?.empty);
    hang($("tag-empty"), !!spare && !feeding && !hands.drinking, () => emptyAt(touching?.empty ?? spare));
    const g = flock.gifts[0];
    hang($("tag-gift"), ready && !!g, () => spot.set(g.x, g.z + 0.04, -g.y));
  }
  /** Along to the other end, or up a bit for whoever would like it. */
  function shuffle() {
    if (!free()) return;
    if (asks("stranger")) return answer();
    if (round.cat()) return say(W.CAT);
    if (state.company) return say(W.TAKEN);
    if (!round.shuffle()) return;
    flock.slide(handOf());
    sound?.play("shuffle");
    say(dark() && round.feel() === "dark" ? N.SHUFFLED[lamplit() ? "lamp" : "dark"] : S.SHUFFLED[round.feel()]);
    drawBag();
  }
  /** Swings the legs over, or goes round to the other side of the table. Whoever is there does the same. */
  function turnRound() {
    if (!free() || state.out?.kind === "doze") return;
    letGo();
    const from = seated();
    if (!round.turn()) return;
    round.answer(false);
    heard = state.log.length;
    feed(false);
    slide = handOf();
    look = { yaw: 0, pitch: -14 };
    glance = null;
    mode = "moving";
    stage.settle(seat(), !calm);
    rejoin(0);
    sound?.play("shuffle");
    say(W.TURNED(seat()));
    fly(from, seated(), 1, () => { mode = "seat"; settleBirds(); flock.startle(0.5); drawBag(); });
    drawBag();
  }
  function packUp() { if (free() && round.packUp()) { react(); drawBag(); } }
  /** Whatever was going on at the bench is over, whether it is to walk or to look from above. */
  function leaveOff() {
    const { caller } = state;
    letGo();
    release();
    if (caller) { round.answer(false); stage.company?.answered(caller, false); }
    heard = state.log.length;
    touching = null;
    print.classList.remove("handy");
    pressed.clear();
    feed(false);
    bag(false);
    $("note").hidden = true;
  }
  /** Stands up beside the bench, to walk about. */
  function getUp() {
    if (!free()) return;
    leaveOff();
    const from = seated(), { shape } = stage.bike, me = upFrom(solids, seat(), handOf(), shape ? [shape] : []);
    foot = Object.assign(createWalker(world, solids, me), { yaw: seat().f + look.yaw, pitch: clamp(look.pitch * 0.4, -20, 10), turn: 0, bob: 0, sway: 0, nod: 0, trod: 0, by: null, does: null, over: null, fence: null, lands: null, near: { x: seat().x, y: seat().y }, edged: 0, clear: false, honked: 0, hint: recall("walked") ? 0 : 14 });
    round.getUp(foot);
    heard = state.log.length;
    if (hands.smoking) hands.smoking.lit = false;
    mode = "moving";
    glance = null;
    flock.startle(1.2);
    sound?.play("shuffle");
    say("");
    if (foot.hint) { $("note").textContent = W.FOOT.how[phone ? "finger" : "mouse"]; $("note").hidden = params.has("bare"); }
    fly(from, footed(), 0.9, () => { mode = "foot"; drawBag(); });
    flight.level = true;
    drawBag();
  }
  /** Looks at the whole place from above, from the bench or on foot. */
  function goUp() {
    if (!free() && !(mode === "foot" && !flight)) return;
    stepOut();
    if (foot?.over) comeOver();
    const from = foot ? footed() : seated();
    leaveOff();
    unlock();
    wayWanted = heading = null;
    mode = "moving";
    if (!foot) flock.startle(1.2);
    send();
    // A bench that somebody has spoken of, or that a crow or somebody you know is on, is straight ahead and in the picture.
    const { x, y } = foot ?? seat(), tip = state.tips.findLast((t) => t.until > state.t && t.seat !== state.seat && !!t.dry === afternoon.rains(state.t)), told = world.seats[tip?.seat ?? sent[0]?.seat ?? round.sitters()[0]?.seat];
    over = { x, y, yaw: told ? Math.atan2(told.x - x, told.y - y) / rad : from.yaw, high: 95 };
    if (told) rise([{ x, y }, told], 420);
    meant = tip?.seat ?? null;
    const news = meant !== null && tip !== shownTip ? W.MEANT(walkTo(meant)) : null;
    if (news) shownTip = tip;
    look.pitch = clamp(look.pitch, -40, 10);
    fly(from, above(), RISES, () => { mode = "up"; drawBag(); drawBenches(); const first = !recall("above"); remember("above", 1); say(news ?? ((!first && goneAhead()) || lie())); choose(near(state.seat) ? state.seat : null); });
    drawBag();
  }
  /** Back to where the view from above was called up from. */
  function comeDown() {
    if (mode !== "up" || flight) return;
    if (!foot) return sitDown(state.seat);
    letGo();
    release();
    const from = above();
    $("benches").hidden = $("ways").hidden = $("note").hidden = true;
    print.classList.remove("handy");
    mode = "moving";
    sent = [];
    say("");
    fly(from, footed(), RISES, () => { mode = "foot"; drawBag(); });
    drawBag();
  }
  /** What there is to choose a bench by. */
  const lie = () => `${dark() && !afternoon.rains(state.t) ? (world.place === "park" ? N.PICK_PARK : N.PICK) : edges() && !afternoon.rains(state.t) ? W.PICK : S.PICK[afternoon.rains(state.t) ? "rain" : afternoon.sunny ? "cloud" : "still"]}${world.seats.some((_, i) => !near(i) && !round.knows(i)) ? ` ${S.HIDDEN}` : ""}`;
  /** The side a bench would be sat on: the one asked for, the one just left, or the one with the view. */
  const sideFor = (i) => (wayWanted?.seat === i ? wayWanted.side : i === state.seat ? state.side : afternoon.sides[i]);
  /** Whether a bench is the one that was left, and no walk away. */
  const near = (i) => i === state.seat && (!foot || Math.hypot(foot.x - world.seats[i].x, foot.y - world.seats[i].y) < 4);
  /** Greets whoever is on a bench already, and gives what there is to do once sat there. */
  function joining(moved, { waiting } = {}) {
    const there = moved && state.company ? regular[regularOf(state.company.who)].name : null;
    if (state.company) { stage.company.called({ type: "stranger", who: state.company.who }); stage.company.answered({ type: "stranger" }, true); }
    if (there) talk.answered(state.company.who, true);
    return () => {
      mode = "seat";
      settleBirds({ waiting, from: march?.ends });
      march = null;
      const inBag = [...bought].filter((k) => !FARES.includes(k) || round.has(k));
      say(`${seatName(state.seat)}.${round.cat() ? " There's a cat on it, asleep." : ""}${there ? W.JOINED(there) : ""}${waiting ? ` ${byId[waiting].name} was here first.` : ""}${inBag.length ? W.COUNTER.warm(inBag.map((k) => (W.NAMES[k] ?? k).toLowerCase())) : ""}`, 3000);
      bought.clear();
      react();
      drawBag();
    };
  }
  /** Sits down on a bench that has been walked up to, at the nearer end of it. */
  function sitHere({ seat: next, side }) {
    if (mode !== "foot" || flight) return;
    const from = footed(), own = world.seats[next], a = own.f * rad, moved = next !== state.seat;
    leaveOff();
    unlock();
    round.sitDown(next, { side, end: (foot.x - own.x) * Math.cos(a) - (foot.y - own.y) * Math.sin(a) > 0 ? 1 : 0 });
    foot = null;
    putBeside();
    ended();
    mode = "moving";
    slide = handOf();
    look = { yaw: 0, pitch: -14 };
    sound?.play("shuffle");
    stage.settle(seat(), !calm);
    fly(from, seated(), 1, joining(moved));
    flight.level = true;
    drawBag();
  }
  function sitDown(next, side = sideFor(next)) {
    if (mode !== "up" || flight || next === null) return;
    letGo();
    release();
    const back = near(next);
    if (!back && !round.knows(next)) return say(S.TOO_FAR);
    const from = above(), t = state.t;
    $("benches").hidden = $("ways").hidden = $("note").hidden = true;
    print.classList.remove("handy");
    mode = "moving";
    const escort = !back && flock.army && walkTo(next) >= LONG_WALK - ESCORT, turned = side !== state.side;
    if (!back) { round.walkTo(next, { escort: saved(next), side }); sound?.play("walk"); }
    else if (foot) round.sitDown(next, { side });
    else if (turned) round.turn();
    foot = null;
    putBeside();
    ended();
    if (!back || turned) { slide = handOf(); look = { yaw: 0, pitch: -14 }; }
    stage.settle(seat(), !calm);
    const waiting = sent.find((s) => s.seat === state.seat)?.id, sat = joining(!back, { waiting });
    sent = [];
    const walk = escort && !calm && state.phase === "sitting" && lane();
    if (walk) {
      march = { ...walk, k: 0, ends: null };
      say(any(B.ARMY.walk));
      fly(from, march.at(0), 2.2, () => { flight = { from: march.at(0), to: march.at(1), k: 0, seconds: 4.4, then: () => { march.ends = escortAt(1); fly(march.at(1), seated(), 1.1, sat); }, clock: [state.t, state.t], path: march.at }; }, [t, state.t]);
    } else fly(from, seated(), t === state.t ? RISES : 2.6, sat, [t, state.t]);
    drawBag();
  }

  // --- on foot
  const solids = solidsOf(world), STRIDE = 0.72, AWAY = 14; // metres to a step, and how far somebody goes before those about them hear of it
  const counters = stage.town?.counters ?? [];
  const stock = (counter) => stockOf(counter.shop.room, afternoon.dateAt(state.t).m), small = () => afternoon.wall(state.t) < 300;
  /** What has been called in a pub by now, and whether a place still lets anybody in. */
  const rung = (c) => (c.bell ? called(c.shop, afternoon.clock(state.t)) : null), opens = (c) => { const t = afternoon.clock(state.t); return isLit(c.shop, t) && closed(c.shop, t) < 0.3 && rung(c) !== "time"; };
  /** What there is to do at each of the scene's `doors`: { words, act }. */
  const DOINGS = new Map((world.doors ?? []).map((door) => [door, counters.find(({ shop }) => shop.room === door.does && Math.hypot(shop.door.x - door.x, shop.door.y - door.y) < 1)]).filter(([, c]) => c).map(([door, c]) => [door, { words: W.SHOPS[c.shop.room].go, act: () => goIn(c), open: () => { return opens(c); }, shut: () => rung(c) === "time" && isLit(c.shop, afternoon.clock(state.t)) ? W.SHOPS[c.shop.room].shut : W.COUNTER.shut(W.spokenTime(c.shop.hours.opens)) }]));
  const gossip = new Set(); // what whoever is behind a counter has said already
  hands.lights(recall("lighter", 0));
  const bought = new Set(); // what has been had over a counter since somebody last sat down
  $("goods").innerHTML = counters.length ? [...Array(Math.max(...counters.map((c) => stock(c).length)))].map((_, i) => `<button class="tag" type="button" hidden><b></b><kbd>${i + 1}</kbd></button>`).join("") + [...Array(Math.max(...counters.map((c) => c.seats.length)))].map(() => '<button class="tag" type="button" data-seat hidden><b></b><kbd></kbd></button>').join("") : "";
  const goods = [...$("goods").children].filter((b) => !b.hasAttribute("data-seat")), places = [...$("goods").querySelectorAll("[data-seat]")];
  /** The way between the pavement and the counter, which is by the door. */
  function through(from, to, counter, inwards) {
    const { shop: { door }, eye } = counter;
    if (counter.way) return along(from, to, inwards ? [new THREE.Vector3(door.x, from.position.y, -door.y), ...counter.way] : [...counter.way].reverse().concat(new THREE.Vector3(door.x, to.position.y, -door.y)));
    const sill = new THREE.Vector3(door.x, 0, -door.y), step = sill.clone().lerp(eye, 0.45), out = inwards ? from.position : to.position;
    sill.y = out.y; step.y = out.y + 0.04;
    const way = new THREE.CatmullRomCurve3(inwards ? [from.position, sill, step, to.position] : [from.position, step, sill, to.position], false, "centripetal"), at = new THREE.Vector3();
    return (k) => { const p = between(from, to, ease(k)); p.position.copy(way.getPoint(ease(k), at)); return p; };
  }
  /** A walk by way of some places, looking where it goes until it is nearly there. */
  function along(from, to, by) {
    const way = new THREE.CatmullRomCurve3([from.position, ...by, to.position], false, "centripetal"), at = new THREE.Vector3(), long = way.getLength(), turn = (a, b) => ((((b - a) % 360) + 540) % 360) - 180, STEPS = 40;
    // Which way it goes at each step, as a turn from the one before, and then evened out so that a bend is looked round and not snapped to.
    const goes = [];
    for (let i = 0; i <= STEPS; i++) { const p = way.getPointAt(i / STEPS), on = way.getPointAt(Math.min(1, i / STEPS + 1.1 / long)).sub(p), was = goes.at(-1) ?? from.yaw; goes.push(Math.hypot(on.x, on.z) > 0.25 ? was + turn(was, Math.atan2(on.x, -on.z) / rad) : was); }
    const looks = goes.map((_, i) => { const some = goes.slice(Math.max(0, i - 6), i + 7); return some.reduce((sum, v) => sum + v, 0) / some.length; }), last = looks.at(-1) + turn(looks.at(-1), to.yaw);
    const walk = (k) => {
      const e = ease(k), i = Math.min(STEPS - 1, Math.floor(e * STEPS)), going = looks[i] + (looks[i + 1] - looks[i]) * (e * STEPS - i), yaw = from.yaw + (going - from.yaw) * ease(k / 0.3), p = pose(way.getPointAt(e, at).clone(), yaw + (last - yaw) * ease((k - 0.55) / 0.45), from.pitch + (to.pitch - from.pitch) * e, to.fov);
      if (!calm) p.position.y += 0.018 * Math.sin(Math.PI * Math.min(1, k * 1.02)) * (Math.abs(Math.sin((e * long * Math.PI) / STRIDE)) - 0.5);
      return p;
    };
    walk.long = long;
    return walk;
  }
  /** How long somebody takes over a walk indoors, who is in no hurry. */
  const strolls = (path, least) => Math.max(least, 0.6 + path.long / 1.7);
  /** In at the door of a shop and up to its counter. Whoever is on foot stays where they are as far as the street and the afternoon know. */
  function goIn(counter, seconds = 1.7) {
    if (mode !== "foot" || flight || foot.in) return;
    const from = footed(), { door } = counter.shop, words = W.SHOPS[counter.shop.room];
    unlock();
    pressed.clear();
    print.classList.remove("handy");
    foot.place(door.x, door.y);
    foot.chat = counter.hum ? 9 : 16;
    Object.assign(foot, { in: counter, rung: rung(counter), leaves: null, does: null, by: null, yaw: counter.faces, pitch: -8, turn: 0, bob: 0, sway: 0, hint: 0 });
    $("note").hidden = true;
    counter.show(true, calm || seconds < 0.1);
    sound?.play(counter.bell ? "door" : counter.aisle ? "chime" : "bell");
    mode = "moving";
    say("");
    const to = footed(), path = through(from, to, counter, true);
    fly(from, to, path.long && seconds > 0.1 ? strolls(path, seconds) : seconds, () => { mode = "foot"; say(greeting(counter, words), READ); drawBag(); });
    Object.assign(flight, { path, level: true });
    drawBag();
  }
  /** What is said to somebody who has come in: how it goes to whoever has never been in one, and to anybody else what they usually have, or that it is good to see somebody. */
  function greeting({ aisle, seats }, words) {
    if (seats.length) { const known = recall("sat"); remember("sat", 1); return `${any(words.hello)}${known ? "" : ` ${W.COUNTER.table}`}`; }
    const first = !recall(aisle ? "helped" : "served"), hello = words.late && small() ? any(words.late) : words.usual?.[recall("usual")] && Math.random() < 0.7 ? words.usual[recall("usual")] : first ? words.hello[0] : any(words.hello);
    return first ? `${hello} ${aisle ? W.COUNTER.aisle[phone ? "finger" : "mouse"] : W.COUNTER.how}` : hello;
  }
  /** Back out of the door, facing the street. What is left in front of them comes too, unless it is all gone. */
  function goOut(said) {
    if (mode !== "foot" || flight || !foot.in) return;
    const from = footed(), counter = foot.in;
    letGo();
    pressed.clear();
    thumbs.clear();
    print.classList.remove("handy");
    Object.assign(foot, { in: null, yaw: counter.faces + 180, pitch: -4, turn: 0 });
    mode = "moving";
    const words = W.SHOPS[counter.shop.room];
    if (typeof said !== "string") say(counter.mine.length ? words.keep : any(words.bye));
    sound?.play(counter.bell ? "door" : counter.aisle ? "chime" : "bell");
    const to = footed(), path = through(from, to, counter, false), least = 1.5 + 0.2 * from.position.distanceTo(to.position);
    fly(from, to, path.long ? strolls(path, least) : least, () => { counter.show(false); mode = "foot"; drawBag(); });
    Object.assign(flight, { path, level: true });
    drawBag();
  }
  /** Is outside at once, for whatever else happens next. */
  function stepOut() { for (const c of counters) c.show(false, true); if (foot?.in) Object.assign(foot, { yaw: foot.in.faces, in: null }); }
  /** Asks for something at the counter. It is in the bag from then on, though it takes whoever is serving a moment to bring it. */
  function askFor(kind) {
    const counter = foot?.in;
    if (mode !== "foot" || flight || !counter || !kind || counter.sat !== null) return;
    const words = W.SHOPS[counter.shop.room];
    if (rung(counter) === "time") return say(words.after);
    const again = bought.has(kind) || (FARES.includes(kind) && round.has(kind)), colour = kind === "lighter" ? recall("lighter", 0) + 1 : 0;
    if (!round.fetch(kind)) return;
    heard = state.log.length;
    bought.add(kind);
    if (counter.aisle) { remember("helped", 1); remember("usual", kind); } else if (!counter.seats.length) remember("served", 1);
    if (colour) { remember("lighter", colour); hands.lights(colour); }
    sound?.play("button");
    foot.chat = 11;
    if (!counter.busy && !counter.helps(kind)) say(any(words.soon));
    if (counter.seats.length) sound?.play({ pint: "pours", half: "pours", short: "clink", soda: "clink", coffee: "steam", cuppa: "tea" }[kind] ?? "lift");
    counter.ask(kind, ({ last, many }) => { sound?.play("served"); if (counter.aisle) sound?.play("beep"); drawBag(); if (last && foot?.in === counter && mode === "foot") say(counter.seats.length ? (again ? words.more : words.here)[kind] : many > 1 ? `${words.lot} ${W.COUNTER.lot}` : `${(again ? words.more : words.here)[kind]} ${W.COUNTER.bagged(again)}`); }, colour);
    store();
  }
  /** Sits down at one of the tables with whatever they have, or goes back to the counter with nothing. */
  function sitIn(i) {
    const counter = foot?.in;
    if (mode !== "foot" || flight || !counter?.seats.length || counter.busy || counter.supping || (i === null) === (counter.sat === null)) return;
    const from = footed();
    pressed.clear();
    const { bearing, pitch } = counter.sits(i), high = Math.max(from.position.y, counter.eye.y);
    Object.assign(foot, { yaw: counter.faces + bearing, pitch, turn: 0 });
    const to = footed(), out = new THREE.Vector3(Math.sin((counter.faces + 180) * rad), 0, -Math.cos((counter.faces + 180) * rad)), by = [0.35, 0.72].map((k) => { const p = from.position.clone().lerp(to.position, k).addScaledVector(out, 0.5 * Math.min(1, from.position.distanceTo(to.position) / 3)); p.y = high; return p; }), path = along(from, to, by);
    mode = "moving";
    counter.carry(1);
    fly(from, to, strolls(path, 1.6), () => { mode = "foot"; counter.carry(0); if (counter.mine.length) sound?.play("served"); drawBag(); });
    Object.assign(flight, { path: (k) => { counter.carry(clamp(Math.min(k / 0.24, (1 - k) / 0.24), 0, 1)); return path(k); }, level: true });
    sound?.play("shuffle");
    drawBag();
  }
  /** A mouthful of one of the things in front of them, or of the last that they asked for. */
  function supHere(kind = foot?.in?.mine[0]?.kind) {
    if (mode !== "foot" || flight || !kind || foot.in.supping) return;
    if (foot.in.sup(kind, () => { sound?.play(EATEN.includes(kind) ? "bite" : "swig"); return tastes(kind); })) sound?.play("lift");
    drawBag();
  }
  /** What of theirs is at a place on the picture. */
  function mineAt({ x, y }) {
    const near = (kind) => { spot.copy(foot.in.place(kind)).project(stage.camera); return spot.z < 1 ? Math.hypot(((spot.x + 1) / 2) * print.clientWidth - x, ((1 - spot.y) / 2) * print.clientHeight - y) : Infinity; };
    return foot.in.mine.map(({ kind }) => [near(kind), kind]).filter(([far]) => far < print.clientHeight * 0.13).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
  }
  /** What is on offer at a place on the picture, in pixels: taking hold of the thing itself is as good as its label. */
  function goodAt({ x, y }) {
    if (foot.in.sat !== null) return null;
    const near = (kind) => { spot.copy(foot.in.at(kind)).project(stage.camera); return spot.z < 1 ? Math.hypot(((spot.x + 1) / 2) * print.clientWidth - x, ((1 - spot.y) / 2) * print.clientHeight - y) : Infinity; };
    return stock(foot.in).map((kind) => [near(kind), kind]).filter(([far]) => far < print.clientHeight * 0.12).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
  }
  /** The labels over what there is at the counter. */
  function hangGoods(hang) {
    const counter = mode === "foot" && !flight && !still && !setting ? foot.in : null, kinds = counter ? stock(counter) : [];
    const aside = { left: 0, right: 0 }, up = [];
    goods.forEach((tag, i) => {
      const kind = kinds[i];
      if (kind) { put(tag.firstChild, W.SHOPS[counter.shop.room].sells[kind]); tag.dataset.kind = kind; }
      const hung = hang(tag, !!kind && (counter.helps(kind) || counter.near) && counter.sat === null, () => spot.copy(counter.at(kind)));
      if (!kind) return;
      // Those that are off to the same side stand one over the other, and none calls from behind.
      const side = ["left", "right"].find((s) => tag.classList.contains(s)), behind = !!side && apart.z > -0.05;
      tag.classList.toggle("quiet", behind);
      tag.style.translate = side && !behind ? `0 ${-46 * aside[side]++}px` : "";
      if (hung) up.push(hung);
    });
    // Two that would cover each other stand one over the other, the nearer to the floor first.
    const clear = [];
    for (const { tag, x, y } of up.sort((a, b) => b.y - a.y)) {
      const w = tag.offsetWidth + 6, h = tag.offsetHeight + 3;
      let at = y;
      for (const o of clear) if (Math.abs(o.x - x) < (o.w + w) / 2 && at > o.y - h && at - h < o.y) at = o.y - h;
      clear.push({ x, y: at, w });
      if (at !== y) tag.style.translate = `0 ${(at - y).toFixed(1)}px`;
    }
    places.forEach((tag, i) => {
      const seat = counter?.seats[i], up = !!seat && counter.sat !== null;
      if (seat) { put(tag.firstChild, up ? W.SHOPS[counter.shop.room].stands : seat.words); put(tag.lastChild, up ? "S" : `${kinds.length + i + 1}`); }
      hang(tag, !!seat && !counter.busy && (!up || !i), () => (up ? spot.set(counter.eye.x, counter.eye.y - 0.35, counter.eye.z).addScaledVector(stage.camera.getWorldDirection(apart), -1).setY(counter.eye.y) : spot.copy(seat.at)));
      if (seat) tag.style.translate = !up && ["left", "right"].some((s) => tag.classList.contains(s)) ? `0 ${92 + 46 * i}px` : "";
    });
  }
  const pushed = (...keys) => (keys.some((k) => pressed.has(k)) ? 1 : 0), WALKS = ["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Shift"];
  const gaze = (yaw, pitch) => { foot.yaw += yaw; foot.pitch = clamp(foot.pitch + pitch, -75, 60); };
  /** Everything within reach that will be somewhere else in a moment. */
  function movers() {
    const { company, town, bike } = stage, close = (p) => Math.hypot(p.x - foot.x, p.y - foot.y) < 6;
    return [...(town?.shapes(foot.x, foot.y) ?? []), ...company.folk.filter(close), ...company.dogs.filter((d) => d.drawn && close(d)).map(({ x, y }) => ({ x, y, r: 0.18 })), ...(bike.shape ? [bike.shape] : [])];
  }
  const thumbs = new Map(), REACH1 = 44, OUT = 76; // on a phone, each thumb on the picture, and how many pixels the one that walks is pushed for an ordinary pace, and to go quicker
  function thumb() {
    for (const t of thumbs.values()) if (t.walks) { const dx = t.x - t.x0, dy = t.y - t.y0, l = Math.hypot(dx, dy), k = l < 7 ? 0 : Math.min(1, l / REACH1) / l; return { right: dx * k, ahead: -dy * k, brisk: l > OUT, at: t, l }; }
    return null;
  }
  function drawStick(t) {
    if (($("stick").hidden = !t)) return;
    const k = Math.min(1, 52 / (t.l || 1));
    $("stick").style.transform = `translate(${t.at.x0}px, ${t.at.y0}px)`;
    $("stick").firstChild.style.transform = `translate(${(t.at.x - t.at.x0) * k}px, ${(t.at.y - t.at.y0) * k}px)`;
  }
  /** Tells passers-by, the buses and the weather where whoever is on foot has got to. What is drawn closely follows them in every frame. */
  function comesTo() {
    const { x, y, yaw: f } = foot, here = (foot.near = { x, y, f, kind: "foot", of: world.seats[state.seat] });
    stage.company.settle(here);
    stage.weather.settle(here, []);
  }
  /** Moves whoever is on foot, and lets the afternoon go on as it does on a bench. */
  function walkOn(dt) {
    // At a counter there is nowhere to walk to but back out.
    if (foot.in && !foot.in.aisle && pushed("s", "ArrowDown")) { if (foot.in.sat === null) goOut(); return; }
    if (foot.in) isIn(dt, foot.in);
    if (mode !== "foot" || !foot || flight) return;
    const t = thumb(), stands = foot.in ? 0 : 1, ahead = stands * clamp(pushed("w", "ArrowUp") - pushed("s", "ArrowDown") + (t?.ahead ?? 0), -1, 1), right = stands * clamp(pushed("d") - pushed("a") + (t?.right ?? 0), -1, 1), about1 = foot.in ? [] : movers();
    drawStick(t);
    if (foot.in?.aisle && upAisle(dt, clamp(pushed("w", "ArrowUp") - pushed("s", "ArrowDown") + (t?.ahead ?? 0), -1, 1))) return goOut();
    foot.turn += ((pushed("ArrowRight") - pushed("ArrowLeft")) * 95 - foot.turn) * Math.min(1, dt * 9);
    gaze(foot.turn * dt, (pushed("PageUp") - pushed("PageDown")) * 45 * dt);
    if (foot.over) goOver(dt);
    else {
      foot.go(dt, { ahead, right, yaw: foot.yaw, brisk: pressed.has("Shift") || !!t?.brisk }, about1);
      Object.assign(state.afoot, { x: foot.x, y: foot.y });
    }
    // The eyes go up and down with each step, and come to rest with the feet.
    const pace = clamp(foot.speed / 1.5, 0, 1.4), steps = foot.far / STRIDE;
    foot.sway += (pace - foot.sway) * Math.min(1, dt * 7);
    if (!foot.over) foot.bob = calm ? 0 : 0.026 * foot.sway * (Math.abs(Math.sin(steps * Math.PI)) - 0.5);
    if (foot.lands) { foot.lands.t += dt; if (!calm) foot.bob += landed(foot.lands.t, foot.lands.by); if (foot.lands.t > LANDING) foot.lands = null; }
    if (foot.over) foot.trod = Math.floor(steps);
    else if (Math.floor(steps) !== foot.trod) { foot.trod = Math.floor(steps); const on = stage.ground.kind(foot.x, foot.y); sound?.play("step", { soft: on === "grass" || on === "bed" ? 1 : on === "path" ? 0.5 : 0, brisk: pace > 1.1, wet: stage.skylight.now?.wet, snow: stage.skylight.now?.lying }); }
    if (Math.hypot(foot.x - foot.near.x, foot.y - foot.near.y) > AWAY) comesTo();
    // A bench that can be sat on, a door with something to be had at it, or a fence that can be got over.
    const door = foot.in || foot.over ? null : doorBy(world, foot, foot.yaw), behind = door && DOINGS.get(door), doing = behind?.open() ? behind : null, above1 = (door) => () => spot.set(door.x, heightAt(world, door.x, door.y) + 1.5, -door.y), by = doing || foot.in || foot.over ? null : seatBy(world, foot, foot.yaw, { sideOf, twoWay });
    const over = (foot.fence = doing || foot.in || foot.over || hands.flinging ? null : overBy(world, solids, foot, foot.yaw, about1));
    foot.shut = behind && !doing ? { words: behind.shut(), at: above1(door) } : null;
    if (doing) foot.does = { words: doing.words, at: above1(door), act: () => doing.act(door) };
    else if (!by) foot.does = over ? { words: W.FOOT.over[over.by], at: () => spot.set(over.at[0], heightAt(world, ...over.at) + over.high + 0.05, -over.at[1]), act: () => climb(over), fence: true } : null;
    else if (foot.by?.seat !== by.seat || foot.by.side !== by.side || !foot.does) { const s = sideOf(world.seats[by.seat], by.side); foot.does = { words: W.FOOT.sit, at: () => spot.set(s.x, footing(world, s) + 0.95, -s.y), act: () => sitHere(by) }; }
    foot.by = by;
    foot.edged = foot.held ? foot.edged + dt : 0;
    if (foot.edged > 0.7 && !foot.told) { foot.told = true; say(any(W.FOOT.edge)); } else if (!foot.held && foot.speed > 1) foot.told = false;
    if (foot.hint && ((foot.hint -= dt) <= 0 || foot.far > 5)) { if (foot.far > 1) remember("walked", 1); foot.hint = 0; $("note").hidden = true; }
    unbidden = true;
    round.pass(dt * usual());
    if (state.log.length > heard || state.phase === "over") react();
    const left = `${Math.floor(state.t * 2)}`;
    if (left !== counted) { counted = left; drawBag(); }
    unbidden = false;
    if (performance.now() - storedAt > 2000) { storedAt = performance.now(); store(); }
  }
  /** Listens to whoever is in there, hears the bells of a pub, and is seen out when it shuts. */
  function isIn(dt, shop) {
    const words = W.SHOPS[shop.shop.room], now = rung(shop), had = shop.mine.map(({ kind }) => kind).join();
    if (had !== foot.had) { foot.had = had; drawBag(); }
    if (now !== foot.rung) { foot.rung = now; if (now) { sound?.play("lastbell", { twice: now === "time" }); say(words[now], READ); foot.chat = 14; } }
    if (!isLit(shop.shop, afternoon.clock(state.t))) {
      if (foot.leaves === null) { foot.leaves = 9; say(words.closing ?? W.COUNTER.closing, READ); } else if ((foot.leaves -= dt) < 0 && !shop.busy && !shop.supping) goOut("");
      return;
    }
    if (!words.chat || shop.busy || shop.supping || (foot.chat -= dt) > 0) return;
    foot.chat = 17 + Math.random() * 12;
    const lines = small() && words.small ? [...words.small, ...words.chat] : words.chat, fresh = lines.filter((l) => !gossip.has(l)), line = any(fresh.length ? fresh : lines);
    if (!fresh.length) for (const l of lines) gossip.delete(l);
    gossip.add(line);
    say(line, READ);
  }
  /** Walks up and down a shop that has an aisle. Says so when somebody walks back out of the door. */
  function upAisle(dt, ahead) {
    const shop = foot.in, facing = Math.cos((foot.yaw - shop.faces) * rad) < -0.2 ? -1 : 1, trod = Math.floor(shop.far / STRIDE);
    if (trod !== foot.trod) { foot.trod = trod; sound?.play("step"); }
    if (!drag && !thumbs.size) shop.turn(dt, foot);
    return shop.stroll(dt, ahead * facing);
  }
  /** Goes over a fence that is low enough, from sim/over.js. As far as the walk that is kept knows, they are already on the other side. */
  function climb(way) {
    if (mode !== "foot" || flight || foot.in || foot.over) return;
    const run = foot.speed, [x, y] = gripOn(way, -hands.side);
    foot.over = { ...way, run, start: [foot.x, foot.y], z: foot.z, down: heightAt(world, ...way.to), t: 0, seconds: lasts(way, run, calm), grip: new THREE.Vector3(x, heightAt(world, x, y) + way.high, -y), held: false };
    foot.does = foot.fence = foot.shut = null;
    Object.assign(state.afoot, { x: way.to[0], y: way.to[1] });
    sound?.play("leap");
  }
  function goOver(dt) {
    const o = foot.over, k = Math.min(1, (o.t += dt / o.seconds)), { at: [x, y], lift, nod, hand } = onWay(o, o.start, k, calm);
    foot.far += Math.hypot(x - foot.x, y - foot.y);
    Object.assign(foot, { x, y, z: o.z + (o.down - o.z) * k, bob: lift, nod, vx: 0, vy: 0 });
    hands.lean(hand > 0 ? o.grip : null, hand);
    if (hand > 0.95 && !o.held) { o.held = true; sound?.play("rail", { iron: !!o.s.barred }); }
    if (k < 1) return;
    const on = stage.ground.kind(x, y);
    comeOver();
    sound?.play("land", { soft: on === "grass" || on === "bed" ? 1 : on === "path" ? 0.5 : 0, high: o.by === "hand" });
    foot.lands = { t: 0, by: o.by };
    // Now and then somebody who saw it has something to say.
    if (performance.now() > remarked && Math.random() < 0.3 && [...stage.company.folk, ...(stage.town?.folk ?? [])].some((p) => Math.hypot(p.x - x, p.y - y) < 8)) { remarked = performance.now() + 120000; mutter(any(W.FOOT.seen)); }
  }
  let remarked = 0;
  /** Is on the other side at once, still going as quickly as before. */
  function comeOver() {
    const { to, n, run } = foot.over, going = Math.min(run, 1.5);
    foot.place(...to);
    Object.assign(foot, { over: null, bob: 0, nod: 0, vx: n[0] * going, vy: n[1] * going });
    hands.lean(null);
  }
  /** Tells the drivers who is about, and hears what they think of it. */
  function minds() {
    const traffic = stage.town?.traffic;
    if (!traffic) return;
    traffic.see(foot);
    for (const { v } of traffic.heard()) {
      if (!foot || mode !== "foot") continue;
      const p = v.shown ?? foot, dx = p.x - foot.x, dy = p.y - foot.y;
      sound?.play("horn", { far: Math.hypot(dx, dy), side: clamp(Math.sin(Math.atan2(dx, dy) - foot.yaw * rad), -0.9, 0.9), bus: v.bus });
      if (!foot.honked++) say(any(W.FOOT.horn));
    }
    if (!foot) return;
    if (traffic.goes && !foot.goes) sound?.play("crossing");
    foot.goes = traffic.goes;
  }
  /** The mouse looks round by itself once the picture has been clicked. Everything can be done without. */
  function takeMouse() { if (!still) Promise.resolve(print.requestPointerLock?.()).catch(() => {}); }
  function unlock() { thumbs.clear(); drawStick(null); if (document.pointerLockElement === print) document.exitPointerLock(); }
  listen($("goods"), "click", (ev) => { const b = ev.target.closest("button"); if (b?.hasAttribute("data-seat")) sitIn(foot?.in?.sat === null ? places.indexOf(b) : null); else askFor(b?.dataset.kind); print.focus({ preventScroll: true }); });
  listen($("outside"), "click", () => { goOut(); print.focus({ preventScroll: true }); });
  listen($("tag-foot"), "click", () => { foot?.does?.act(); print.focus({ preventScroll: true }); });

  // --- the birds
  const seatAt = () => ({ x: seat().x, y: seat().y, z: footing(world, seat()), yaw: seat().f * rad, end: handOf(), back: !!seat().back && seat().kind !== "table", arms: armed(seat()), table: seat().kind === "table", bike: () => stage.bike.perch });
  const settleBirds = (how) => { fox.settle(seat()); flock.settle(seatAt(), stage.flock.land(seat()), how); };
  /** Minutes on foot, less what an escort saves. */
  const saved = (i) => (flock.army && afternoon.walk(state.afoot ?? state.seat, i) >= LONG_WALK ? ESCORT : 0), walkTo = (i) => afternoon.walk(state.afoot ?? state.seat, i) - saved(i);
  /** Friends go and find a bench with sun left in it while you are looking for one. */
  function send() {
    const friends = flock.friends(), late = !dark() && afternoon.sunset - state.t < 50, seats = scout(afternoon, { seat: state.seat, t: state.t, used: new Set(), n: scouts(friends.length) });
    // The last sun of the day is the army's business, whether or not anybody asks.
    if (flock.army && late && lastLit() && afternoon.last.seat !== state.seat && !seats.includes(afternoon.last.seat)) seats.splice(-1, 1, afternoon.last.seat);
    sent = seats.map((s, i) => ({ seat: s, id: friends[(i + state.log.length) % friends.length] }));
  }
  /** Whether the last bench of the day to have the sun is going to have it, and can be seen from here. */
  const lastLit = () => afternoon.sunny && !afternoon.rains(state.t) && afternoon.shines(afternoon.last.seat, afternoon.last.t) && round.knows(afternoon.last.seat);
  /** What there is to be said, from above, of whoever is on a bench already. */
  function goneAhead() {
    const [one] = round.sitters(), wet = afternoon.rains(state.t), lower = (i) => seatName(i).replace(/^./, (c) => c.toLowerCase());
    if (!sent.length) {
      if (!one || recall("knows") || pretend) return null;
      remember("knows", 1);
      return W.KNOWS(regular[regularOf(one.who)].name, lower(one.seat), wet);
    }
    const [{ seat: i, id }] = sent;
    if (!recall("scouted") && !pretend) { remember("scouted", 1); return (wet ? S.SCOUT_DRY : B.SCOUT.first)(byId[id].name); }
    if (flock.army && lastLit() && sent.some((s) => s.seat === afternoon.last.seat) && afternoon.sunset - state.t < 50) return B.ARMY.last;
    return `${lie()} ${byId[id].name} is on the ${lower(i)}, ${walkTo(i)} min.`;
  }
  /** Birds seen from above: scouts on their benches, and an army round yours. */
  function fromAbove(clock) {
    const list = sent.map(({ seat: i, id }, k) => { const s = world.seats[i], f = s.f * rad, side = (k % 2 ? 1 : -1) * 1.1, across = s.back ? -0.96 : 0; return { id, x: s.x + Math.cos(f) * side + Math.sin(f) * across, y: s.y - Math.sin(f) * side + Math.cos(f) * across, z: heightAt(world, s.x, s.y) + (s.back ? 2.7 : 1.4), yaw: f + 0.5 * side, pose: { turn: Math.sin(Math.floor(clock * 0.7 + k * 3) * 12.9) * 1.1, nod: 0.1 } }; });
    if (flock.army) flock.friends().filter((id) => !sent.some((s) => s.id === id)).slice(0, 8).forEach((id, k, all) => {
      // Each stands, then walks a little way, then stands.
      const a = (k / all.length) * Math.PI * 2 + 0.3, r = 7.5 + (k % 3) * 1.6, u = clock * 0.5 + k * 1.7, step = Math.floor(u), going = clamp((u - step) / 0.45, 0, 1), on = ease(going), blend = (f) => f(step - 1) + (f(step) - f(step - 1)) * on;
      const x = clamp(seat().x + Math.cos(a) * r + blend((s) => Math.sin(s * 7.3)), 2, world.w - 3), y = clamp(seat().y + Math.sin(a) * r + blend((s) => Math.cos(s * 5.1)), 2, world.h - 3), walks = going < 1 ? Math.sin(clock * 14 + k) : 0;
      list.push({ id, x, y, z: heightAt(world, x, y), yaw: Math.PI / 2 - a + blend((s) => Math.sin(s * 3.7)), pose: { turn: Math.sin(step * 12.9), step: walks, roll: walks * 0.12, lean: step % 5 || going < 1 ? 0.42 : -0.2, nod: step % 5 || going < 1 ? 0 : -0.8 } });
    });
    return list;
  }
  /** The last few metres to a bench on foot: a clear way in from the front, if there is one. */
  function lane() {
    const land = stage.flock.land(seat()), f = seat().f * rad, s = sitterAt(seat(), slide);
    for (const turn of [0, 0.45, -0.45, 0.9, -0.9]) {
      const a = f + turn, dir = [Math.sin(a), Math.cos(a)], at = (d) => [s.x + dir[0] * d, s.y + dir[1] * d];
      let far = 1.5;
      while (far < 10 && [-1, 0, 1].every((w) => { const [x, y] = at(far); const [u, v] = [x - dir[1] * w, y + dir[0] * w]; return land.free(u, v) && !fenced(world, u, v, 0.4); })) far += 0.4;
      if (far < 6) continue;
      const point = (k) => at(far - 0.4 - (far - 2.1) * k), yaw = a / rad + 180;
      return { dir: [-dir[0], -dir[1]], long: far - 2.1, point, at: (k) => { const [x, y] = point(k), stride = k * (far - 2.1) * 4.4; return pose(new THREE.Vector3(x, heightAt(world, x, y) + 1.58 + 0.028 * Math.abs(Math.sin(stride)), -y), yaw + Math.sin(stride) * 0.35, -19, 64); } };
    }
    return null;
  }
  /** Crows on either side of whoever is walking, keeping step. */
  function escortAt(k) {
    const [x, y] = march.point(k), [u, v] = march.dir, gone = march.long * k;
    return flock.friends().slice(0, 8).map((id, i) => { const side = i % 2 ? 1 : -1, wide = 0.72 + 0.3 * ((i >> 1) % 2), ahead = 1.35 + (i >> 1) * 0.72, px = x + u * ahead + v * side * wide, py = y + v * ahead - u * side * wide, step = (gone / 0.17) * Math.PI + i; return { id, x: px, y: py, z: heightAt(world, px, py), yaw: Math.atan2(u, v), pose: { step: Math.sin(step), roll: 0.13 * Math.sin(step), nod: 0.1 * Math.cos(step * 2), turn: i === 3 && k > 0.5 && k < 0.75 ? side * -2 : 0.25 * Math.sin(step * 0.13 + i) } }; });
  }

  function feed(on = !feeding) {
    if (!foot) keepEmpty();
    if (!!on === !!feeding || (on && (mode !== "seat" || flight || aiming || state.out?.kind === "doze"))) return;
    feeding = on ? { u: 0, v: -0.3, spot: null, kind: recall("food", "peanut"), last: 0 } : null;
    if (on) { bag(false); say(recall("fed") ? B.FEED.on : B.FEED.first); }
    else stage.twig.point(null);
    choice();
    drawBag();
  }
  $("foods").innerHTML = FOODS.map((k) => `<button type="button" data-food="${k}">${ICONS[k]}${B.FOOD_NAMES[k]}</button>`).join("");
  const choice = () => { for (const b of $("foods").children) b.setAttribute("aria-pressed", feeding?.kind === b.dataset.food); };
  function choose1(kind) { if (!feeding) return; feeding.kind = kind; remember("food", kind); choice(); }
  listen($("foods"), "click", (ev) => { const b = ev.target.closest("button"); if (b) { choose1(b.dataset.food); print.focus({ preventScroll: true }); } });
  const CATCHES = 1.2; // metres from a dog, within which no bird has a chance
  function throwFood() {
    if (!feeding || !handsFree() || hands.drinking) return;
    const { spot, kind } = feeding, now = performance.now();
    if (!spot || spot.distance > REACH) return say(B.FEED.far);
    if (now - feeding.last < 380) return;
    feeding.last = now;
    const { x, y } = spot, dog = asks("dog") && stage.company.asking;
    if (dog && Math.hypot(dog[0] - x, dog[2] + y) < CATCHES) return feedDog();
    hands.toss(() => { const from = stage.seats.sitter.localToWorld(new THREE.Vector3(hands.side * 0.15, 1, -0.45)); flock.toss(kind, x, y, { x: from.x, y: -from.z, z: from.y }); sound?.play("toss"); });
    remember("fed", 1);
  }
  // --- empties, and a bin that is near enough to be thrown at
  const ADRIFT = 30; // metres round whoever is there that the wind is let at what lies about
  const lies = { floor: (u, w) => heightAt(world, u, w), kind: stage.ground.kind, blocks: blocksOf(world), bins: world.bins ?? [] };
  const flying = [], reachable = new Map(); // what is in the air, and the bin there is from each end of each bench
  const binFrom = (k, s = seat(), end = handOf()) => { const key = `${world.seats.indexOf(s.of ?? s)} ${s.f} ${end} ${k}`; if (!reachable.has(key)) reachable.set(key, binFor(world, s, end, k)); return reachable.get(key); };
  /** Whether somebody on foot has a hand to pick something up with. */
  const canStoop = () => mode === "foot" && !foot.in && !foot.over && !flight && !still && !setting && !empty && !hands.flinging;
  /** What there is to throw: from a bench, if there is anything to throw it at, and on foot whatever is before you. */
  const toThrow = () => { if (!foot) return round.spare().filter(({ k }) => binFrom(k)); const from = emptyBy(state.litter, foot, foot.yaw); return from ? [{ k: from.k, from }] : []; };
  const emptyAt = ({ from }) => (from === "hand" ? stage.seats.sitter.localToWorld(spot.copy(things.anchor("lager")).add(apart.set(0, 0.04, 0))) : spot.set(from.x, (from.on === null ? heightAt(world, from.x, from.y) : footing(world, world.seats[from.on])) + from.up + 0.03, -from.y));
  function takeEmpty(which = toThrow()[0]) {
    if (!which || !(foot ? canStoop() : handsFree()) || hands.drinking) return;
    feed(false);
    empty = { ...which, bin: foot ? binNear(world, foot, foot.yaw, which.k) : binFrom(which.k), since: null, key: false, thumb: null };
    hands.take(which.k, stage.empties.make(which.k), stage.empties.stands(which.k));
    if (which.from === "hand") things.hold("lager", true);
    sound?.play("lift");
    if (empty.bin) say(E.ASK[recall("threw") ? "again" : "first"](empty.bin.aside), READ);
    else if (!recall("threw")) say(E.ASK.nowhere, READ);
    drawBag();
  }
  /** Puts it back where it was. */
  function keepEmpty() {
    if (!empty) return;
    things.hold("lager", false);
    empty = null;
    hands.take(null);
    stage.twig.point(null);
    say("");
    drawBag();
  }
  /** Sits down with whatever was carried there, and puts it to one side. */
  function putBeside() {
    if (!empty) return;
    round.beside(empty);
    keepEmpty();
  }
  const RESTS = 300; // milliseconds on foot before a press is holding, and not looking round or a click
  /** Draws the arm back for as long as it is held, and shows on the ground where the eyes are. */
  function holdEmpty() {
    if (!foot && (mode !== "seat" || flight || state.out?.kind === "doze")) return keepEmpty();
    if (foot?.in) return void (empty.since = null); // nothing is thrown about in a shop
    const now = performance.now();
    if (!drag && !empty.key && !thumbs.has(empty.thumb)) empty.since = null;
    if (empty.since === null) for (const [id, t] of thumbs) if (!t.walks && t.far < 8 && now - t.since > RESTS) Object.assign(empty, { since: t.since, thumb: id });
    if (empty.since === null && drag && !drag.spent && drag.far < 8 && now - drag.since > (foot ? RESTS : HOLD.least * 1000)) empty.since = drag.since;
    hands.draw(empty.since === null ? 0 : powerOf((now - empty.since) / 1000), foot ? 0 : look.yaw);
    stage.camera.updateMatrixWorld();
    stage.twig.point(groundAlong(world, stage.camera, 0, 0));
  }
  /** Lets go. Hardly held at all, it is dropped in front of whoever has it. */
  function letFly(now) {
    const { k, since } = empty, which = empty, power = since === null ? 0 : powerOf((now - since) / 1000), { x, z } = stage.camera.position;
    const from = hands.group.localToWorld(new THREE.Vector3(...handAt(HAND.loose, hands.side, foot ? 0 : look.yaw))), hand = [from.x, -from.z], eye = [x, -z], yaw = foot?.yaw ?? seat().f + look.yaw;
    const bin = (foot ? binNear(world, foot, yaw, k) : empty.bin)?.bin, v = thrown({ power, hand, eye, yaw, far: bin ? Math.hypot(bin.x - eye[0], bin.y - eye[1]) : 4 }), air = airNow(), wind = air ? [Math.sin(air.to), Math.cos(air.to)].map((u) => u * air.wind * SHELTER) : [0, 0];
    // Thrown by somebody who is walking, it has their own speed as well.
    if (foot) { v[0] += foot.vx; v[1] += foot.vy; }
    empty = null;
    stage.twig.point(null);
    hands.fling(() => {
      things.hold("lager", false);
      if (!round.letFly(which)) return;
      const lob = createLob({ k, at: [...hand, from.y], v, wind, ...lies });
      flying.push(Object.assign(lob, { way: -yaw * rad, spin: 3 + power * 9, meant: power > 0.08 }));
      sound?.play("toss");
      drawBag();
    });
    if (power) remember("threw", 1);
    say("");
    drawBag();
  }
  /** Sets going what the wind is strong enough to shift, of all that lies about near whoever is there. */
  function drift() {
    const air = calm || still ? null : airNow(), { x, y } = foot ?? seat();
    if (!air || air.wind < 2) return;
    const wind = [Math.sin(air.to) * air.wind, Math.cos(air.to) * air.wind];
    for (const lob of flying) if (lob.adrift) lob.wind = wind;
    for (const l of state.litter.filter((l) => l.on === null && l !== empty?.from && Math.hypot(l.x - x, l.y - y) < ADRIFT && !(Math.abs(l.lodged - air.to) < 0.4) && stirred(l.k, wind, stage.ground.kind(l.x, l.y)))) {
      state.litter.splice(state.litter.indexOf(l), 1);
      flying.push(Object.assign(createLob({ k: l.k, at: [l.x, l.y, heightAt(world, l.x, l.y) + l.up + EMPTIES[l.k].r], v: [0, 0, 0], wind, ...lies }), { adrift: true, way: l.turn, turn: l.roll ?? 0 }));
    }
  }
  function fall(dt) {
    drift();
    for (const lob of [...flying]) {
      lob.move(dt);
      const [x, y, z] = lob.at, me = foot ?? seat(), far = Math.hypot(x - me.x, y - me.y), a = Math.atan2(x - me.x, y - me.y) - (foot?.yaw ?? seat().f + look.yaw) * rad;
      if (lob.touched && !lob.rolls) stage.empties.lay(lob, Math.min(1, dt * 9));
      for (const { type, hard } of lob.events.splice(0)) if (type !== "rest") sound?.play("lob", { k: lob.k, what: type, hard, far, side: clamp(Math.sin(a), -0.9, 0.9) });
      if (!lob.still) continue;
      flying.splice(flying.indexOf(lob), 1);
      if (!lob.in && !lob.gone) { round.lies({ k: lob.k, x, y, up: Math.max(0, z - EMPTIES[lob.k].r - heightAt(world, x, y)), turn: lob.way, ...(lob.rolls && { roll: ((lob.turn % TAU) + TAU) % TAU }), ...(lob.lodged && { lodged: Math.atan2(...lob.wind) }) }); if (!lob.adrift) flock.curious({ x, y }, E.NAMES[lob.k]); }
      if (lob.adrift) continue;
      $("near").textContent = told = lob.in ? E.WENT.in : lob.gone ? E.WENT.gone : E.WENT.out;
      // Whoever is beside you says something about the first that goes in, and the first that does not.
      const which = lob.in ? "in" : "out", { company } = state;
      if (company && lob.meant && mode === "seat" && !company[which]) { company[which] = true; mutter(E.BESIDE[company.who]?.[which]); }
    }
    stage.empties.show(state.litter.filter((l) => l !== empty?.from), flying);
  }

  function pickUp() {
    const g = flock.gifts[0];
    if (!g || !handsFree()) return;
    flock.take(g);
    sound?.play("lift");
    say(B.pickedUp(g));
    keepBirds();
    drawTin();
  }
  /** Another tab may have fed them too, so what has changed here is added to what is there now. */
  function keepBirds() {
    if (pretend || still) return;
    joinBirds(before, birds, latest("birds", {}));
    remember("birds", birds);
    before = structuredClone(birds);
  }
  const drawTin = () => { const g = flock.gifts[0]; if (g) $("tag-gift").textContent = `Pick up ${B.giftWords(g.kind)}`; };
  listen($("tag-gift"), "click", pickUp);
  /** What the birds have been doing: the most telling of it in words, and all of it in sound. */
  function hearBirds() {
    const all = flock.events.splice(0), now = performance.now();
    // Nobody who has walked off hears what goes on round the bench.
    if (!all.length || (foot && Math.hypot(foot.x - seat().x, foot.y - seat().y) > 25)) return;
    let best = null, keep = false;
    for (const e of all) {
      if (e.type === "caw") sound?.play("caw", { times: e.times, far: e.far });
      else if (["chatter", "song", "peck", "flap"].includes(e.type)) sound?.play(e.type, e);
      else if (e.type === "landed" || e.type === "dropped") sound?.play(e.food === "crumb" ? "crumbs" : "nut");
      else if (e.type === "squabble") sound?.play("chatter", { far: 3 });
      if (["meal", "gift", "lost", "stolen", "returned", "fetched"].includes(e.type)) keep = true;
      if (e.type === "friend") { made.push(e.who); sound?.play("right"); snap(40); }
      if (e.type === "named") named = { id: e.who, until: now + 6000 };
      if (e.type === "gift" || e.type === "fetched") drawTin();
      const weight = B.WEIGHT[e.type] ?? 0;
      if (!weight || (countOf[e.type] ?? 0) >= (B.TIMES[e.type] ?? 99)) continue;
      if (!best || weight > B.WEIGHT[best.type]) best = e;
    }
    if (keep) keepBirds();
    // Small doings do not talk over anything that matters.
    if (!best || state.caller || mode !== "seat" || state.out?.kind === "doze" || (holding() && B.WEIGHT[best.type] <= 6) || now - murmured < (B.WEIGHT[best.type] > 6 ? 1500 : 4500)) return;
    countOf[best.type] = (countOf[best.type] ?? 0) + 1;
    mutter(B.TELL[best.type]({ ...best, kind: byId[best.who]?.kind, known: birds.known, any }));
  }
  /** The crowd of pigeons, which goes by the seconds that pass on the bench and not by the clock. After a jump of the clock they are wherever they would have got to. */
  const crowd = stage.pigeons?.crowd, street = { t: startAt ?? afternoon.start, far: 0, near: false };
  const wished = crowd && oneOf(params, "pigeons", ["green", "roof", "up"]), ROOST = 14; // minutes before the sun is gone
  if (crowd) { crowd.place(wished ? (wished === "roof" ? "roof" : "green") : undefined, seat()); if (wished === "up") { crowd.lift(...crowd.middle, { home: false }); for (let i = 0; i < number("aloft", 7, 0, 60) * 60; i++) crowd.step(1 / 60); } }
  function movePigeons(dt, t) {
    if (!crowd) return;
    const late = afternoon.sunset - t < ROOST && t < afternoon.dawn - 20;
    if (!wished && Math.abs(t - street.t) > 6 && crowd.state === "down") crowd.place(late ? "roof" : undefined, seat());
    street.t = t;
    stage.pigeons.move(still ? 0 : dt, { late, air: airNow(), dogs: stage.company.dogs, folk: foot ? [...stage.company.folk, foot] : stage.company.folk, sitter: foot ? null : seat(), buses: stage.town.buses, food: flock.food.filter((f) => f.state === "ground") });
    // Heard from where it happens, and once more if they come over.
    const from = (x, y, z) => { eye.set(x, z, -y).sub(stage.camera.position); const far = eye.length(); aside.setFromMatrixColumn(stage.camera.matrixWorld, 0); return { far, side: clamp(aside.dot(eye) / (far || 1), -0.9, 0.9) }; };
    for (const e of crowd.events.splice(0)) if (e.type === "lift") sound?.play("clatter", { ...from(e.x, e.y, e.z), long: e.long }); else if (sound && Math.random() < 0.3) sound.play("alights", from(e.x, e.y, e.z));
    const g = crowd.guide, now = g && from(g.x, g.y, g.z);
    if (now && g.age > 4 && now.far > street.far && !street.near && now.far < 45) { street.near = true; sound?.play("overhead", now); }
    if (!now || now.far > 50 || now.far < street.far) street.near = false;
    street.far = now ? now.far : Infinity;
  }
  /** Moves the birds on, in twelfths of a second, and draws them wherever the view is from. */
  function moveBirds(clock, t, dt) {
    const beat = Math.floor(clock * 12), steps = stepped === null ? 0 : Math.min(3, beat - stepped);
    stepped = beat;
    if (march) { const k = flight?.path ? flight.k : march.ends ? 1 : 0; return stage.flock.show(null, march.ends ?? escortAt(k), 1, dt); }
    if (mode === "opening") return stage.flock.show(null);
    if (!still && mode !== "end") for (let i = 0; i < steps; i++) { stage.flock.note(flock); flock.step(1 / 12, birdsKnow(t)); }
    if (steps) hearBirds();
    if (afternoon.sunset - t > 30) countOf.roost = 0;
    if (flock.army && !countOf.roost && afternoon.sunset - t < 3.5 && mode === "seat") { countOf.roost = 1; mutter(B.ARMY.roost); }
    stage.flock.show(flock, mode === "up" ? fromAbove(clock) : [], still ? 1 : clock * 12 - beat, still ? 0 : dt);
  }
  // --- the fox, once it is dark
  const fox = createFox({ free: stage.company.open });
  function moveFox(dt, t) {
    if (still || mode === "end" || mode === "opening") return;
    fox.step(dt, { night: dark(t) && t > afternoon.sunset + 45 && t < afternoon.dawn - 40, food: flock.food, dog: !!state.dog || state.caller?.type === "dog", stir: Math.max(flock.alarm, music1?.loud > 2 ? 1 : 0), foot });
    const { x, y, z } = stage.camera.position;
    stage.company.fox(dt, fox.about ? fox : null, foot ? [x, -z, y] : [seat().x, seat().y, footing(world, seat()) + 1.1]);
    for (const e of fox.events.splice(0)) if (N.FOX[e] && about() && !state.caller && Math.hypot(fox.x - (foot?.x ?? seat().x), fox.y - (foot?.y ?? seat().y)) < 14) { mutter(any(N.FOX[e])); if (e === "looks" && !foot) snap(38); }
  }
  const hearing = createHearing({ world, stage, sound, afternoon, soon: (params.get("hear") ?? "").split(",") });
  // --- the friends outside the cafe, who are there whether or not anybody comes
  const there = standing(world), evening = there && eveningOut(afternoon.date, afternoon.sunset), party = { is: null, metres: Infinity, from: null, told: new Set(), reach: { x: NaN, y: NaN, metres: Infinity } };
  const echoes = () => surroundings(world, there.box.x, there.box.y);
  function moveFriends(dt, t) {
    if (!there || mode === "opening") return;
    const { camera } = stage, { x, y, z } = camera.position, { box: big } = there, high = mode === "up" || mode === "end", heard = sound?.party;
    party.is = mode === "end" ? null : outside(evening, t, afternoon.air(t));
    if (!party.from || Math.hypot(party.from[0] - x, party.from[1] + z) > 0.8) { party.from = [x, -z]; party.metres = heardFrom(world, big, x, -z); party.straight = Math.hypot(big.x - x, big.y + z); party.round = inTheWay(world, big.x, big.y, x, -z); }
    // Whether it keeps anybody warm goes by where they are, and not by where it is looked at from.
    const { x: u, y: v } = foot ?? seat();
    if (!(Math.hypot(party.reach.x - u, party.reach.y - v) < 0.8)) party.reach = { x: u, y: v, metres: heardFrom(world, big, u, v) };
    const plays = party.is === "music" && !still && party.straight < FAR;
    heard?.set(plays, world.place, echoes, big.yaw);
    if (plays && heard) {
      eye.set(big.x, footing(world, seat()) + 1, -big.y).sub(camera.position).setY(0).normalize();
      aside.setFromMatrixColumn(camera.matrixWorld, 0);
      // Round a corner it is the bass that arrives, and it comes from everywhere.
      const round = high ? 0 : party.round, metres = high ? Math.max(40, party.straight) : party.straight * (1 + 0.35 * round);
      heard.hear({ metres, round, side: clamp(aside.dot(eye) * 0.75, -0.75, 0.75) * clamp(metres / 3, 0, 1) * (1 - 0.7 * round), off: (1 + Math.sin(big.yaw) * eye.x - Math.cos(big.yaw) * eye.z) / 2 });
    }
    stage.company.party(still ? 0 : dt, { is: party.is, t, beats: still ? 1.5 : plays ? heard?.beats() ?? null : null, push: still ? 0.5 : heard?.push() ?? 0, turning: !!heard?.turning, foot, eyes: [x, y, z] });
    const once = (what, words) => { if (party.told.has(what)) return; party.told.add(what); mutter(any(words)); };
    if (!about() || still || party.metres > 28 || flight || state.caller || state.out?.kind === "doze" || holding() || performance.now() - murmured < 3800) return;
    if (party.is === "music") {
      once("there", foot ? N.FRIENDS.there : [...N.FRIENDS.there, ...N.FRIENDS.felt]);
      if (foot && Math.hypot(foot.x - there.middle.x, foot.y - there.middle.y) < 3.4) once("over", N.FRIENDS.over);
      if (music1?.loud > 0 && party.metres < NOD) once("ours", N.FRIENDS.ours);
    } else if (party.is && party.told.has("there")) once("goodbyes", N.FRIENDS.goodbyes);
  }
  const birdsKnow = (t) => ({ minute: t, can: !!state.can?.left, cup: ["tea", "coffee", "cuppa"].includes(state.out?.kind), busy: hands.drinking, dog: state.dog || state.caller?.type === "dog", roosting: afternoon.sunset - t < 3.5 && t < afternoon.dawn - 25, lamp: dark(t) && lamplit(), speaker: box.out, music: music1, quiet: afternoon.kind === "grey", air: airNow() });
  /** The weather as it is near the ground, where the wind is less than half of what it is up above. */
  function airNow() {
    const { now, gust: most } = stage.skylight, gust = calm ? 0 : most;
    return now ? { wind: (now.wind + (now.gust - now.wind) * gust) * 0.42, gust, to: Math.atan2(now.east, now.north), rain: now.rain, cold: clamp((4 - now.temp) / 6, 0, 1) } : undefined;
  }
  let music1 = null;
  /** The name of a bird that is being looked at, or has just been given one. */
  function hangNames() {
    const tag = $("tag-bird"), id = pointed ?? (named && performance.now() < named.until ? named.id : null), p = id && mode === "seat" && !flight && !still && stage.flock.find(id, spot);
    if ((tag.hidden = !p || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1)) return;
    const words = `${B.Name(id, birds.known)}|${birds.known[id]?.n ? B.standing(birds.known[id].t) : byId[id].seen.replace(`a ${byId[id].kind}, `, "")}`;
    if (tag.dataset.words !== words) { tag.dataset.words = words; [tag.firstChild.textContent, tag.lastChild.textContent] = words.split("|"); }
    const wide = print.clientWidth, long = tag.offsetWidth / 2, x = clamp(((p.x + 1) / 2) * wide, long + 6, wide - long - 6), tall = tag.offsetHeight;
    let y = Math.max(70, ((1 - p.y) / 2) * print.clientHeight - 30);
    // It goes under or over whatever else is written on the picture.
    for (const { hidden, offsetLeft: a, offsetTop: b, offsetWidth: w, offsetHeight: h } of [$("note"), $("deck")]) if (!hidden && x + long > a && x - long < a + w && y > b && y - tall < b + h) y = b < 40 ? b + h + tall + 8 : b - 8;
    tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  // A bird does not wait to be clicked on, so a click counts where one was drawn a moment ago as well as where it is.
  const MOMENT = 800, BY = 64; // milliseconds, and how near in pixels is near enough
  let pointed = null, lately = [];
  function noteBirds() {
    const now = performance.now();
    lately = mode === "seat" && !flight ? lately.filter((l) => now - l.at < MOMENT) : [];
    if (mode === "seat" && !flight) for (const b of flock.birds) { const p = !b.hidden && stage.flock.find(b.id, spot); if (p && p.z < 1) lately.push({ id: b.id, x: p.x, y: p.y, at: now }); }
  }
  /** The bird at a place in the picture. `back` also looks where they have just been, though not as readily as where they are. */
  function birdAt(ev, back = false) {
    if (mode !== "seat" || !lately.length) return null;
    const [u, v] = inPrint(ev), last = lately.at(-1).at;
    let best = null, near = BY;
    for (const { id, x, y, at } of lately) { if (at < last && !back) continue; const d = Math.hypot((x - u) * print.clientWidth, (y - v) * print.clientHeight) / 2 + (last - at) * 0.03; if (d < near) { near = d; best = id; } }
    birdAt.far = near;
    return best;
  }

  const gone = new Set(); // who has given up waiting, which is remarked on once
  /** Makes room for whoever is standing there, or lets the dog have it. With `yes` false it is they who have given up waiting. */
  function answer(yes = true, told = round.answer(yes)) {
    if (!told) return;
    const { type } = told.caller;
    const guarded = type === "stranger" && flock.army, known = type === "stranger" ? talk.answered(told.caller.who, yes) : null;
    if (guarded) flock.stareAt(standsAt());
    stage.company?.answered(told.caller, yes);
    sound?.play(yes ? type : "no");
    const owed = later?.owed ? { ...later, by: performance.now() + 25000 } : null;
    if (!yes) { const words = guarded ? B.ARMY.refuse : state.out?.kind === "doze" ? "" : known ?? (gone.has(type) ? "" : W.NO[type]); gone.add(type); if (!words) { if (owed) later = owed; return; } if (unbidden && !owed) return mutter(words); say(words, owed ? 5000 : 0, owed); passing = !!owed; return; }
    const where = told.tip && (told.tip.lit ? N.TOLD(seatName(told.tip.seat), lastOut(told.tip)) : (told.tip.dry ? S.TOLD_DRY : W.TOLD)(seatName(told.tip.seat), W.spokenTime(told.tip.until)));
    // Somebody you know sits down first, and then says where the sun will be, or where it is dry.
    if (where && known && !guarded) say(known, 3200, { words: where, by: performance.now() + 25000, owed: true, fresh: true, next: owed });
    else say(guarded && !told.tip ? B.ARMY.accept : type === "dog" ? W.FED : told.tip ? where : known ?? "They sit down with a noise like a sofa.", told.tip ? READ : owed ? 5000 : 0, owed);
    heard = state.log.length;
    snap(30);
    drawBag();
    if (document.activeElement === document.body) print.focus({ preventScroll: true });
  }
  /** About where somebody asking to sit down is standing. */
  const standsAt = () => { const f = seat().f * rad, side = -Math.sign(slide) || 1; return { x: seat().x + Math.cos(f) * side * 1.05 + Math.sin(f) * 2.35, y: seat().y - Math.sin(f) * side * 1.05 + Math.cos(f) * 2.35 }; };
  const feedDog = () => { if (asks("dog") && handsFree() && !hands.drinking) hands.toss(() => answer()); };
  /** Where whoever is waiting has got to, so high off the ground. */
  const askerAt = (to, high) => { const [x, , z] = stage.company.asking; return to.set(x, heightAt(world, x, -z) + high, z); };
  /** A hand that was hurrying the afternoon along lets go of it, so that nobody has come and gone before they are seen. */
  function unhurried() { hurry = false; if (drag) drag.spent = true; }

  // --- the clock's hands. While they are held nothing goes by; letting go, or doing anything else, sets the time.
  const shownAt = () => setting?.t ?? state.t, clockAt = (t) => W.clockWords(afternoon.wall(t));
  function clock(open = !setting) {
    if (!open) return letGo();
    if (setting || flight || aiming || still || (!about() && mode !== "up")) return;
    release();
    feed(false);
    bag(false);
    setting = { t: null, from: state.t };
    dial.show(date, { t: state.t, sunrise: afternoon.sunrise, sunset: afternoon.sunset, dawn: afternoon.dawn, wall: afternoon.wall }, { turn: turnTo, day: otherDay, ...clearing(), clear: (on) => otherDay(date, on ? "clear" : null) });
    $("when").setAttribute("aria-expanded", "true");
    $("sweep").focus({ preventScroll: true, focusVisible: false });
  }
  function turnTo(t) {
    if (!setting) return;
    setting.t = t;
    stage.morning(t);
    // Turning the hands shows what is coming, so it counts from the first touch, whether or not they are put back.
    if (state.byHand) return;
    state.byHand = true;
    say(W.BY_HAND, READ);
  }
  /** Lets go of the hands where they are, or puts them `back`. */
  function letGo(back = false) {
    if (!setting) return;
    const { t, from } = setting, to = back ? from : t;
    setting = null;
    if ($("dial").contains(document.activeElement)) print.focus({ preventScroll: true });
    dial.away();
    $("when").setAttribute("aria-expanded", "false");
    if (to === null || to === state.t) return;
    moveTo(to);
    if (round.had) queue(W.HAD(clockAt(round.had)));
  }
  function moveTo(t, how) {
    const { caller } = state;
    round.setClock(t, how);
    if (caller && !state.caller) stage.company?.answered(caller, false);
    heard = state.log.length;
    toldAt = 0;
    flock.slide(handOf());
    if (mode === "up") { send(); drawBenches(); }
    drawBag();
  }
  let late = 0; // minutes that a sitting of today is behind the time outside, or ahead of it if less than nothing
  /** Minutes to a second of play when nothing hurries it. A slow frame or a look at the clock loses a little, which is made up unnoticed. */
  const usual = () => PACE.real * (Math.abs(late) > 0.05 && Math.abs(late) < 1.5 ? 1 + Math.sign(late) / 4 : 1);
  /** What the time is outside, for a sitting of today that has got more than a minute and a half away from it, or null. */
  function outThere() {
    late = 0;
    if (options.now === undefined || still || setting || state.phase !== "sitting") return null;
    const now = present(world.place);
    if (!sameDay(now.date, date)) return now;
    late = now.t - state.t;
    return Math.abs(late) < 1.5 ? null : now;
  }
  /** Back to the present on the same bench, from ahead of it or behind. Nothing counts for the time between. */
  function toNow() {
    const now = outThere(), today = now && sameDay(now.date, date), sits = { seat: state.seat, end: state.end, side: state.side, now: now && Math.floor(now.t) };
    if (!now || flight || !(about() || mode === "up")) return;
    if (today && !options.sky) {
      stage.morning(now.t);
      moveTo(now.t, { now: true });
      return say(round.had ? W.HAD(clockAt(round.had)) : "", READ);
    }
    // Another day, or a sky that was made up for this one, is laid out afresh; what was sat through of another day is over.
    if (today) round.setClock(now.t, { now: true });
    const next = today ? { round: { ...structuredClone(round.keep()), tips: [], byHand: true }, ...besides(), moved: "sky" } : { round: round.tomorrow(now.t), ...besides(), moved: "now" };
    if (!today) { if (state.gone >= SETTLE) { round.goHome(); ended(); } else keep?.(null); }
    release();
    unlock();
    mode = "moving";
    onDawn(now.date, next, sits)?.();
  }
  listen($("now"), "click", toNow);
  /** Whether the sky is clear by choice, and whether there is any other to be had. */
  const clearing = () => ({ fair: !sky.real && afternoon.kind === "clear", choice: sky.real || (!!options.sky && known(date)) });
  /** The same bench with everything on it, on another day or under another sky. */
  function otherDay(day, air = options.sky) {
    const { sunrise, dawn } = sunDay(world, day), t = Math.floor(clamp(shownAt(), sunrise, dawn - 1));
    letGo();
    if (state.phase === "sitting") onDay?.(day, { round: round.moved(day, t), ...besides(), moved: day === date ? "sky" : "day" }, { seat: state.seat, end: state.end, side: state.side, ...(air && { sky: air }) });
  }
  listen($("when"), "click", () => clock());
  listen($("let-go"), "click", () => letGo());
  // Whatever else is pressed lets go of the hands first.
  for (const type of ["pointerdown", "click"]) listen($("margin"), type, (ev) => { if (ev.target.closest("#moves button")) letGo(); }, { capture: true });

  // --- looking back, and ahead
  function look1(way, on) {
    if (on && state.out?.kind === "doze" && way === "back" && mode === "seat") { held = "peek"; return drawBag(); }
    if (on) {
      if (held || aiming || flight || (mode !== "seat" && mode !== "up") || state.out?.kind === "doze" || !edges()) return;
      held = way;
      shift = -(mode === "up" ? BACK.above : BACK.seat);
      say(`${mode === "up" ? "Half an hour" : "Ten minutes"} ago the shade was here. The chalk is where it is now.`);
    } else if (held === way || held === "peek") {
      if (held !== "peek") say(held === "ahead" ? "That's what's coming." : `That's ${shift === -BACK.above ? "half an hour" : "ten minutes"} of shade.`);
      held = null;
    }
    drawBag();
  }
  const release = () => { showing = 0; if (held) look1(held === "peek" ? "back" : held, false); };
  // Held, it lasts as long as it is held. A click gives a few seconds of it, and another ends that.
  let lookedAt = 0;
  const press = (way) => { if (showing > 0) { const again = way === (held === "peek" ? "back" : held); release(); if (again) return; } lookedAt = performance.now(); look1(way, true); };
  const unpress = (way) => { if (showing > 0 || !held) return; if (performance.now() - lookedAt < 350) showing = GLIMPSE; else look1(way, false); };
  // On the bench both are keys. Asleep, looking back is opening one eye, which has a button.
  listen($("back"), "pointerdown", (ev) => { $("back").setPointerCapture(ev.pointerId); press("back"); });
  listen($("back"), "pointerup", () => unpress("back"));
  listen($("back"), "pointercancel", () => look1("back", false));
  listen($("back"), "contextmenu", (ev) => ev.preventDefault());
  // Assistive technology clicks without a pointer, and a click cannot be held, so there it switches.
  listen($("back"), "click", (ev) => { if (ev.detail === 0) look1("back", !held); });

  // --- reckoning: a twig where the edge will be
  /** The twig lies in front of the middle of the bench, by one boot or the other, or on the table if that would hide it. */
  function twigLies() {
    const { x, y, f, kind } = seat(), a = f * rad, table = kind === "table", out = table ? 0.72 : 1.05;
    const spot = { x: x + Math.sin(a) * out, y: y + Math.cos(a) * out };
    return { ...spot, z: table ? footing(world, seat()) + 0.76 : heightAt(world, spot.x, spot.y) + 0.04 };
  }
  const twigAt = (v) => { const { x, y, z } = twigLies(); return v.set(x, z, -y); };
  /** Whether it is worth picking up. */
  const twigs = () => handsFree() && !feeding && !state.twig && edges() && edgeNear();
  function drawTwig() {
    if (aiming) return;
    if (state.twig && mode !== "end") stage.twig.show(state.twig);
    else if (mode === "seat" || mode === "opening") stage.twig.show(twigLies(), seat().f * rad + 0.95);
    else stage.twig.show(null);
  }
  let edge = { key: "", near: false };
  /** Whether any edge of the shade is within reach of a twig, now or in the ten minutes it is planted for. */
  function edgeNear() {
    const key = `${state.seat} ${Math.floor(state.t / 2)}`;
    if (edge.key === key) return edge.near;
    const mixed = (t) => {
      const sun = afternoon.day.at(Math.min(t, afternoon.sunset - 1));
      let first = null;
      for (let r = 2; r < REACH; r += 1.4) for (let a = 0; a < 360; a += 24) {
        const g = a * rad, lit = lightAt(world, seat().x + Math.sin(g) * r, seat().y + Math.cos(g) * r, sun, 0.05) === SUN;
        if (lit !== (first ??= lit)) return true;
      }
      return false;
    };
    edge = { key, near: mixed(state.t) || mixed(state.t + TWIG) };
    return edge.near;
  }
  function reckon(on = !aiming) {
    if (on && (!free() || state.twig || state.out?.kind === "doze" || !edges() || !edgeNear())) return;
    feed(false);
    bag(false);
    aiming = on ? { u: 0, v: -0.35, spot: null } : null;
    const first = on && !recall("reckoned");
    $("note").hidden = !first;
    if (first) $("note").textContent = W.TWIGS.first;
    say(on ? W.TWIGS.ask : "");
    if (!on) stage.twig.point(null);
    drawBag();
  }
  function plant() {
    const { spot } = aiming;
    if (!spot || spot.distance > REACH) return say(W.TWIGS.far);
    const why = round.plant(spot.x, spot.y);
    if (why === "own") return say(W.TWIGS.own);
    aiming = null;
    remember("reckoned", 1);
    $("note").hidden = true;
    stage.twig.point(null);
    heard = state.log.length;
    sound?.play("twig");
    say(W.TWIGS.in);
    drawBag();
  }

  // --- the crossword
  let clue = left?.clue && left.clue.n < CLUES.length ? { ...left.clue, since: Math.min(left.clue.since, state.t) } : null; // the one being puzzled over, which waits while the paper is in the bag
  function nextClue() {
    if (state.out?.kind !== "crossword" || state.out.solved >= CLUE_COUNT) { solving = null; return drawBag(); }
    if (!clue) { const done = latest("clues", 0); clue = { n: (plan.seed + done) % CLUES.length, typed: "", given: 0, since: state.t }; remember("clues", done + 1); }
    const [words, reply] = CLUES[clue.n];
    solving = Object.assign(clue, { reply });
    $("clue").textContent = `${words} (${reply.length})`;
    $("letters").value = clue.typed = clue.typed.slice(0, reply.length);
    $("letters").maxLength = reply.length;
    $("letters").style.width = `calc(${reply.length} * 1.002em - 2px)`;
    letterHints();
    $("letters").setAttribute("aria-label", `${words}, ${reply.length} letters`);
    drawBag();
  }
  listen($("letters"), "input", () => {
    if (!solving) return;
    const typed = $("letters").value.toUpperCase().replace(/[^A-Z]/g, "");
    $("letters").value = solving.typed = typed;
    if (typed !== solving.reply) return;
    clue = null;
    round.solve();
    heard = state.log.length;
    sound?.play("pencil");
    say(state.out.solved < CLUE_COUNT ? "That's in. Four minutes quicker." : "That's the corner done. The rest fills itself in.");
    nextClue();
  });
  listen($("letters"), "keydown", (ev) => { ev.stopPropagation(); if (ev.key === "Escape" || ev.key === "Enter") print.focus({ preventScroll: true }); });
  const letterHints = () => { $("letters").placeholder = solving.reply.slice(0, solving.given) + "·".repeat(solving.reply.length - solving.given); };
  /** Hints come by themselves, a letter at a time, for anyone stuck. */
  function hint() {
    if (!solving || state.t - solving.since < solving.given + 1 || solving.given >= solving.reply.length - 1) return;
    solving.given++;
    letterHints();
  }

  // --- the margin
  $("bag").innerHTML = [...FARES, ...KINDS].map((k) => `<button type="button" data-kind="${k}">${ICONS[k]}<b></b><span></span></button>`).concat([["rollup", "rollup"], ["speaker", "speaker"], ["feed", "peanut"]].map(([errand, icon]) => `<button type="button" data-errand="${errand}">${ICONS[icon]}<b>${W.ERRANDS[errand]}</b><span></span></button>`)).join("");
  const bagButtons = Object.fromEntries([...$("bag").children].map((b) => [b.dataset.kind ?? b.dataset.errand, b]));
  for (const [id, icon] of [["swig", "lager"], ["toke", "rollup"], ["open", "bag"], ["high", "high"]]) if (!$(id).querySelector("svg")) $(id).insertAdjacentHTML("afterbegin", ICONS[icon]);
  /** Opens the bag over the foot of the picture, or closes it. It closes by itself once something has been chosen. */
  function bag(open = $("bag").hidden, byKey = false) {
    if (open === !$("bag").hidden) return;
    if (open) { if (!free() || state.out?.kind === "doze") return; letGo(); feed(false); }
    const inside = $("bag").contains(document.activeElement);
    $("bag").hidden = !open;
    $("open").setAttribute("aria-expanded", open);
    drawBag();
    if (open && byKey) $("bag").querySelector("button:not(:disabled, [hidden])").focus({ preventScroll: true });
    if (!open && inside) print.focus({ preventScroll: true });
  }
  const put = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  const SOON = 8; // minutes off being cold that are worth a warning
  let tallied = null, shaded = false, overcast = false, pours = null; // whether the last to be felt was no sun at all, and the minute the rain began
  const early = left?.moved === "dawn" ? afternoon.sunrise + 20 : 0; // until when whoever has sat through the night knows what there is of the sun
  /** What there is to be done about it. */
  const wayOut = (wet) => { const can = state.cool > 0; return dark() && !wet ? N.FIND(can, world.place !== "park") : wet ? (sunnier() ? S.OTHER_END : can ? S.FIND_DRY : S.FIND_DRIER) : sunnier() ? W.OTHER_END : can ? W.FIND_SUN : W.FIND_MORE; };
  let advised = { t: -99, words: "" };
  /** The same, unless it has only just been said, and with a space before it. */
  function advice(wet) {
    const words = wayOut(wet), again = advised.words === words && state.t - advised.t < 15;
    advised = { t: state.t, words };
    // Until somebody has been told to get up and look for the sun, they go on being told what there is.
    if (words === W.FIND_SUN || words === W.FIND_MORE) remember("find", 1);
    return again ? "" : ` ${words}`;
  }
  /** Says once for each time the shade or the rain comes how long it can be sat in; the margin goes on saying so. */
  function warn() {
    if (!afternoon.rains(state.t)) { if (pours !== null && state.t - pours > 12) mutter(S.STOPPED[world.place] ?? S.STOPPED.town); pours = null; } else pours ??= state.t;
    const { is, left, chilly = left, wet, damp } = round.mood(), felt = round.feel(), back = overcast;
    overcast = felt === "cloud" || (overcast && felt === "shade" && !state.chill);
    const night = dark() && !wet;
    if (is === "cold") shaded = true;
    if (!state.chill) shaded = false;
    if (state.t < early && !wet) shaded = true;
    // A wet bench has been remarked on, and the margin counts it down.
    if (damp || shaded || is === "held" || !state.chill || chilly > SOON) return;
    shaded = true;
    const knows = wet ? "drenched" : night ? "nipped" : "shaded", words = wet ? S.SHADED_WET : night ? N.CHILLY : W.SHADED;
    if (!wet && !night && back) cut(S.SHADED_BACK(chilly)); else if (recall(knows)) cut(words.again(chilly)); else say(`${words.first(chilly)}${advice(wet)}`, READ);
    remember(knows, 1);
  }
  function drawBag() {
    const asleep = state.out?.kind === "doze", ready = mode === "seat" && !aiming, mood = round.mood(), up = mode === "up", proof = afternoon.kind === "wet" || afternoon.rains(state.t) ? S.RAIN_PROOF : mood.damp || (round.damp && !afternoon.sunny) ? S.DAMP_PROOF : dark() ? (afternoon.nip(state.t) ? N.PROOF : "") : afternoon.sunny ? W.BAG.shade : "";
    for (const kind of FARES) bagButtons[kind].hidden = !round.has(kind);
    const count = KINDS.length + 3 + state.got.length;
    $("bag").style.setProperty("--things", count > 14 ? Math.ceil(count / 2) : count);
    for (const kind of [...FARES, ...KINDS]) {
      const b = bagButtons[kind], can = kind === "lager" && state.can?.left ? state.can : null, thing = state.out?.kind === kind ? state.out : (state.bag[kind] ?? null), isOut = !!can || (!!thing && thing === state.out), warm = can && !round.fresh();
      b.className = isOut ? `out${warm ? " wrong" : ""}` : thing ? "begun" : "";
      b.disabled = !ready;
      b.style.setProperty("--done", (can ? 1 - can.left / CAN.ml : thing ? thing.done / thing.minutes : 0).toFixed(3));
      const words = warm ? "Another" : isOut ? (W.HANDS[kind] ?? W.STOP[kind]) : W.NAMES[kind];
      put(b.querySelector("b"), words);
      put(b.querySelector("span"), kind !== "lager" ? "" : warm ? W.BAG.soup : state.cool > 0 ? proof : "");
      if (thing) b.setAttribute("aria-label", W.BAG.left(words, Math.ceil(thing.minutes - thing.done))); else b.removeAttribute("aria-label");
    }
    const s = hands.smoking, rolls = W.ROLLUP.names[s?.lit ? "toke" : s ? "relight" : "roll"];
    for (const el of [bagButtons.rollup, $("toke")]) put(el.querySelector("b"), rolls);
    bagButtons.speaker.className = box.out ? "out" : "";
    for (const errand of ["rollup", "speaker", "feed"]) bagButtons[errand].disabled = !handsFree();
    // The buttons are whatever there is to do about how things are, and otherwise the bag and a way to get up.
    const mine = !up && foot?.in?.mine[0]?.kind, sups = !!mine;
    if ($("swig").dataset.kind !== (mine || "lager")) { $("swig").dataset.kind = mine || "lager"; $("swig").querySelector("svg").outerHTML = ICONS[mine || "lager"]; put($("swig").querySelector("b"), W.HANDS[mine || "lager"]); }
    const now = up ? "up" : foot ? "foot" : feeding ? "feeding" : aiming || empty ? "aiming" : asleep ? "asleep" : "rest", rest = now === "rest";
    const shown = { foods: now === "feeding", done: now === "feeding" || now === "aiming", back: now === "asleep", wake: now === "asleep", swig: (rest && !!state.can?.left) || sups, toke: rest && !!s, open: rest, up: rest || (up && walks()), high: rest || up || now === "foot", outside: !!foot?.in && !up }, was = document.activeElement;
    for (const [id, on] of Object.entries(shown)) $(id).hidden = !on;
    if (was?.closest("#moves") && !was.getClientRects().length) print.focus({ preventScroll: true });
    put($("done"), aiming || empty ? "Never mind" : "Done");
    $("back").classList.toggle("held", held === "peek");
    $("toke").disabled = !handsFree();
    $("swig").disabled = sups ? !!flight : !handsFree();
    $("open").disabled = !ready;
    $("up").disabled = !(ready || (up && !flight && settled !== null));
    put($("up").firstChild, up ? "Sit" : W.FOOT.up);
    $("outside").disabled = !!flight || mode !== "foot";
    $("high").disabled = !!flight || !(ready || up || mode === "foot");
    $("high").setAttribute("aria-pressed", up);
    put($("high").querySelector("b"), W.FOOT[up ? "down" : "high"]);
    $("high").setAttribute("aria-label", W.FOOT[up ? "down" : "high"]);
    const all = state.warm + state.after;
    if (tallied !== all) { $("tally").classList.toggle("up", tallied !== null && all > tallied); tallied = all; $("tally").firstChild.textContent = N.TALLY(state.warm, state.after); }
    $("tally").firstChild.hidden = !all;
    $("tally").classList.toggle("stopped", mode !== "seat" || round.had || mood.is === "cold" || mood.is === "settling");
    // The night comes on slowly, and there is no counting it down till it is nearly there.
    put($("mood"), mode === "seat" ? ((mood.wet && S.MOOD_WET[mood.is]) || W.MOOD[mood.is === "chilly" && dark() && mood.left > SOON ? "fine" : mood.is])(mood.left) : "");
    $("mood").className = mood.is === "cold" || (mood.is === "chilly" && mood.left <= SOON) ? "bad" : "";
    $("now").hidden = !outThere();
    $("units").textContent = state.units ? W.unitWords(state.units) : "";
    better = sunnier();
    $("compass").hidden = mode !== "up" || params.has("bare");
    print.setAttribute("aria-label", mode === "up" ? W.VIEW.above : foot?.in ? W.VIEW[foot.in.seats.length ? "table" : "counter"] : foot ? W.VIEW.foot : W.VIEW.bench);
    $("round").hidden = !rest || !ready || !twoWay(seat()) || params.has("bare");
    put($("round").firstChild, seat().kind === "table" ? "Other side" : "Turn round");
    $("scrap").hidden = !solving || state.out?.kind !== "crossword" || mode !== "seat";
    if (!hands.drinking) { things.show(state.out?.kind, state.out ? state.out.done / state.out.minutes : 1); things.can(state.can ? state.can.left / CAN.ml : null); }
  }
  const errands = { rollup: smoke, speaker: () => (box.out ? showDeck() : speaker()), feed: () => feed(true) };
  listen($("open"), "click", (ev) => bag(undefined, ev.detail === 0));
  listen($("bag"), "click", (ev) => { const b = ev.target.closest("button"); if (!b) return; bag(false); if (b.dataset.kind) takeOut(b.dataset.kind); else errands[b.dataset.errand](); });
  listen($("swig"), "click", () => { if (foot?.in) { supHere(); print.focus({ preventScroll: true }); } else swig(); });
  listen($("toke"), "click", smoke);
  listen($("tag-end"), "click", shuffle);
  $("tag-dog").textContent = W.ASK.dog.yes;
  listen($("tag-dog"), "click", feedDog);
  listen($("tag-twig"), "click", () => reckon(true));
  listen($("tag-empty"), "click", () => { takeEmpty(); print.focus({ preventScroll: true }); });
  listen($("wake"), "click", packUp);
  listen($("done"), "click", () => { if (empty) keepEmpty(); else if (aiming) reckon(false); else feed(false); });
  listen($("round"), "click", turnRound);
  listen($("up"), "click", () => (mode === "up" ? sitDown(settled) : getUp()));
  listen($("high"), "click", () => (mode === "up" ? comeDown() : goUp()));

  /** Asks for a photograph of the next clear frame, if this moment is worth more than the one already kept. */
  const snap = (worth) => { if (worth >= (wanted ?? taken ?? 0)) wanted = worth; };
  function photograph() {
    const from = renderer.domElement, wide = Math.min(1500, from.width), canvas = Object.assign(document.createElement("canvas"), { width: wide, height: Math.round((wide * from.height) / from.width) });
    canvas.getContext("2d").drawImage(from, 0, 0, canvas.width, canvas.height);
    return { picture: canvas, t: state.t, seat: state.seat, night: dark() };
  }

  const doneWords = (kind) => { if (foot?.in) return W.DONE[kind]; const is = round.feel(), wet = state.cold ? state.wet : is === "rain" && state.peace > 0; return (wet && S.DONE_WET[kind]) || (state.cold && !state.wet && W.DONE_COLD[kind]) || (kind === "doze" && is === "dark" ? N.DOZED : kind === "doze" && is !== "sun" && is !== "leaves" ? S.DOZED : W.DONE[kind]); };
  /** What has made it comfortable again. */
  const warmWords = ({ wet, is, by }) => is === "dark" && !wet ? (state.cool > 0 && round.fresh() ? W.WARM : N.WARM[by ?? "none"]) : is !== "rain" && !wet && state.log.findLast((e) => e.type === "cold")?.damp ? (round.damp || state.paper ? W.WARM : S.WARM.bench) : S.WARM[is === "rain" ? (round.fresh() && state.cool > 0 ? "can" : "soaked") : wet && (is === "sun" || is === "leaves") ? "sun" : is === "dry" ? "dry" : is !== "cloud" ? null : wet ? "dried" : "cloud"] ?? W.WARM;
  /** Tells the player what has happened since it was last asked. */
  function react() {
    const book = recall("book", 0);
    for (; heard < state.log.length; heard++) {
      const e = state.log[heard];
      if (e.type === "finished") {
        // Finishing something in the cold waits for what is being said of the cold, which would otherwise be said twice.
        const words = doneWords(e.kind);
        if (state.cold && words !== W.DONE[e.kind]) mutter(words);
        else cut(e.kind === "chapter" ? NOVEL[book % NOVEL.length].at(-1) : words);
        if (e.kind === "chapter") remember("book", book + 1);
        if (e.kind !== "doze") snap(ALL[e.kind].minutes);
        if (!foot) jot(e.seat, `${W.NAMES[e.kind].toLowerCase()} till ${clockAt(e.t)}`);
        sound?.play("done");
      }
      if (e.type === "packed" && e.why === "early") cut(W.PACKED[e.kind]);
      if (e.type === "settled") { if (recall("settled")) mutter(round.feel() === "dark" && !round.damp ? any(N.SETTLED) : S.SETTLED[{ rain: "rain", dry: "dry" }[round.feel()] ?? (round.damp ? "damp" : afternoon.sunny || afternoon.kind === "wet" ? "" : "still")] ?? any(W.SETTLED.again)); else if (round.mood().is === "fine" || round.mood().left > SOON / 2) { remember("settled", 1); (holding() || owing() ? queue : say)(W.SETTLED.first, READ); } }
      if (e.type === "cold") {
        const words = state.log[heard - 1]?.type === "spent" ? (e.wet ? S.SPENT_WET : e.damp ? S.SPENT_DAMP : e.night ? N.SPENT : W.SPENT) : ((e.wet ? S.WET : e.damp ? S.DAMP_COLD : e.night ? N.COLD : W.COLD)[e.kind ?? "none"] ?? N.COLD.none), knows = e.wet ? "soaked" : e.night ? "frozen" : "cold";
        if (!recall(knows)) { remember(knows, 1); say(`${words} ${e.wet ? S.WET_FIRST : W.COLD_FIRST}${e.damp ? ` ${S.DRIES}` : advice(e.wet)}`, READ); }
        else if (!recall("find") && !e.wet && !e.damp && !e.night) say(`${words}${advice(false)}`, READ);
        else cut(words);
        jot(e.seat, `${e.wet ? "soaked" : "cold"} by ${clockAt(e.t)}`);
        sound?.play("lost");
      }
      if (e.type === "damp") { cut(`${S.DAMP[round.feel() === "rain" ? "raining" : e.why]}${recall("damp") ? "" : ` ${S.DRIES}`}`); remember("damp", 1); }
      if (e.type === "warm") mutter(any(warmWords(e)));
      if (e.type === "spent" && state.log[heard + 1]?.type !== "cold") cut(round.feel() === "rain" ? S.SPENT_WET : round.mood().damp ? S.SPENT_DAMP : dark() ? N.SPENT : W.SPENT);
      if (e.type === "sunset") goesDown();
      if (e.type === "soup") mutter(W.SOUP);
      if (e.type === "caller" && state.caller) { cut((question = (e.who === "stranger" && talk.asks(state.caller.who)) || W.ASK[e.who].words(state.caller)), true); stage.company?.called(state.caller); sound?.play(`${e.who}-comes`); flock.startle(e.who === "dog" ? 1.1 : 0.4); unhurried(); }
      if (e.type === "answer" && !e.yes) answer(false, { caller: e.caller });
      if (e.type === "putoff") { if (e.caller) stage.company?.answered(e.caller, false); mutter(W.ROLLUP.putoff); }
      if (e.type === "alone") { mutter(lineOf(e.company, "leaves") ?? (e.told && e.told < STORY.parts ? CUT_SHORT : W.ALONE)); stage.company?.left(); }
      if (e.type === "story") mutter(STORIES[e.who][e.part]);
      if (e.type === "reckoned") {
        // One that comes right shows at once what it has earned.
        const shows = e.right && state.phase === "sitting" && edges(), hidden = !edges() && S.TWIG_HIDDEN;
        say(e.right && hidden ? hidden.right : e.right ? `${any(W.TWIGS.right)}${shows ? ` ${W.TWIGS.shown}` : ""}` : e.after === null ? (hidden || W.TWIGS).late : (hidden || W.TWIGS).early(Math.max(1, Math.round(e.after))), READ);
        if (e.right) sound?.play("right");
        if (shows) { showing = GLIMPSE; held = "ahead"; shift = clamp(afternoon.sunset - 1 - Math.ceil(state.t), 0, AHEAD); }
      }
    }
    drawBag();
    if (state.phase === "over") finish();
  }
  /** A pencilled note on the map, there next time you look. */
  function jot(at, words) {
    const all = latest("notes", {}), here = (all[world.place] ??= {});
    here[world.seats[at].id] = `${words}, ${W.shortDate(date)}`;
    remember("notes", all);
  }
  /** What the book says, or the match, or the head of whoever is only knitting or asleep, as it goes along. */
  function readOn() {
    const { out } = state;
    if (!out || state.caller || holding()) return;
    if (out.kind === "knitting" || out.kind === "doze") {
      const lines = out.kind === "doze" ? DOZE : KNITTING, n = Math.floor((out.done / out.minutes) * (lines.length + 1)) - 1;
      if (n >= 0 && n !== line && n < lines.length && held !== "peek") say(lines[(line = n)]);
      return;
    }
    if (out.kind !== "chapter" && out.kind !== "radio") return;
    const lines = out.kind === "radio" ? FOOTBALL : NOVEL[recall("book", 0) % NOVEL.length], n = Math.min(lines.length - (out.kind === "chapter" ? 2 : 1), Math.floor((out.done / out.minutes) * (lines.length - (out.kind === "chapter" ? 1 : 0))));
    if (n === line) return;
    line = n;
    say(out.kind === "chapter" && n === 0 ? `${BOOK}, chapter ${(recall("book", 0) % NOVEL.length) + 1}. ${lines[0]}` : lines[n]);
  }

  // --- benches seen from above
  $("benches").innerHTML = world.seats.map((s, i) => `<button type="button" data-seat="${i}"><i></i>${ICONS.bench}<b></b><em>${ICONS.crow}</em></button>`).join("");
  $("benches").hidden = true;
  const benchButtons = [...$("benches").children], projected = world.seats.map(() => ({ x: 0, y: 0, shown: false }));
  function drawBenches() {
    $("benches").hidden = false;
    const notes = recall("notes", {})[world.place] ?? {}, wet = afternoon.rains(state.t), sign = dark() ? N.SIGN : S.SIGN[wet ? "dry" : afternoon.kind === "clear" ? "sun" : "cloud"], damp = world.seats.map((_, i) => afternoon.damp(i, state.t)), why = Math.max(...damp) > DAMP.felt && afternoon.wetted(state.t);
    benchButtons.forEach((b, i) => {
      const walk = walkTo(i), here = near(i), one = here ? null : round.sitter(i), sitting = sent.filter((s) => s.seat === i).map((s) => byId[s.id].name), on = one ? [...sitting, regular[regularOf(one.who)].name] : sitting, told = state.tips.find((t) => t.seat === i && (dark() ? t.lit : !t.lit && !!t.dry === wet)), note = !here && notes[world.seats[i].id];
      b.classList.toggle("told", !!told);
      b.classList.toggle("scouted", !!sitting.length);
      b.querySelector("b").innerHTML = `${here ? "Sit back down" : `${seatName(i)}, ${walk} min${round.cat(i) ? ", with a cat on it" : ""}${on.length ? B.SCOUT.on(on.join(" and ")) : ""}`}${told ? `<small>${sign(told.lit ? lastOut(told) : W.spokenTime(told.until))}</small>` : ""}${why && !here ? `<small>${S.WOOD(damp[i], why)}</small>` : ""}${note ? `<small>${W.escaped(note)}</small>` : ""}`;
    });
  }
  /** Whether a bench is marked other than the one that Back down goes back to. */
  const walks = () => settled !== null && !near(settled);
  /** Marks a bench. One the mouse is only passing over is marked until it leaves the picture. */
  function choose(i, passing = false) {
    chosen = i;
    // It is as good as decided, and there is time to draw it closely before anybody gets there.
    if (i !== null && mode === "up" && !flight) stage.prepare(sideOf(world.seats[i], sideFor(i)));
    if (!passing) { settled = i; if (mode === "up") { $("up").hidden = !walks(); $("up").disabled = i === null; } }
    // The one that somebody spoke of keeps its name and its walk in sight until another is pointed at, since several may be called the same.
    benchButtons.forEach((b, k) => { b.classList.toggle("chosen", k === i); b.classList.toggle("meant", k === meant && (i === null || i === state.seat)); });
    if (document.activeElement?.closest("#benches") && i !== null) benchButtons[i].focus({ preventScroll: true });
  }
  const wayButtons = [...$("ways").children];
  /** A bench without a back has a button for each way it can be sat on, the one it would be sat on filled in. */
  function placeWays() {
    const i = chosen, open = i !== null && projected[i].shown && twoWay(world.seats[i]);
    $("ways").hidden = !open;
    benchButtons.forEach((b, k) => b.classList.toggle("either", open && k === i));
    if (!open) return;
    const s = world.seats[i], side = sideFor(i), [x, y] = projected[i].at, base = projected[i], up = y >= 90;
    wayButtons.forEach((b, k) => {
      const { f } = sideOf(s, k), tip = project(s.x + Math.sin(f * rad) * 4, s.y + Math.cos(f * rad) * 4, 2), words = `Face ${W.compass(f)}`;
      if (b.dataset.words !== words) { b.dataset.words = words; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>${words}`; }
      b.firstChild.style.transform = `rotate(${Math.atan2(tip.x - base.x, base.y - tip.y).toFixed(3)}rad)`;
      b.setAttribute("aria-pressed", k === side);
    });
    const wide = $("ways").offsetWidth / 2 + 6;
    $("ways").style.transform = `translate(${clamp(x, wide, print.clientWidth - wide).toFixed(1)}px, ${(up ? y - 19 : y + 19).toFixed(1)}px) translate(-50%, ${up ? -100 : 0}%)`;
  }
  wayButtons.forEach((b, side) => listen(b, "click", () => { if (chosen !== null) sitDown(chosen, side); }));
  function otherWay() {
    if (chosen === null || !twoWay(world.seats[chosen])) return;
    wayWanted = { seat: chosen, side: 1 - sideFor(chosen) };
    say(`${seatName(chosen)}, facing ${W.compass(sideOf(world.seats[chosen], wayWanted.side).f)}.`);
  }
  /** The next bench on screen in a direction. */
  function nearestTo(direction) {
    const from = projected[chosen ?? state.seat];
    let best = chosen, near = Infinity;
    projected.forEach((p, i) => {
      if (!p.shown || i === chosen) return;
      const dx = p.x - from.x, dy = p.y - from.y, along = dx * direction[0] + dy * direction[1], aside = Math.abs(dx * direction[1] - dy * direction[0]);
      if (along > 4 && along + aside * 2.2 < near) { near = along + aside * 2.2; best = i; }
    });
    return best;
  }
  listen($("benches"), "click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    pick(+b.dataset.seat, ev.detail && phone);
  });
  listen($("benches"), "pointerover", (ev) => { const b = ev.target.closest("button"); if (b && ev.pointerType === "mouse") choose(+b.dataset.seat, true); });
  listen(print, "pointerleave", (ev) => { if (mode === "up" && !flight && ev.pointerType === "mouse") choose(settled); });
  // Only the keyboard chooses by focus: a finger moves it too, just before its click, and the first tap would then count as the second.
  listen($("benches"), "focusin", (ev) => { const b = ev.target.closest("button:focus-visible"); if (b) choose(+b.dataset.seat); });
  const spot = new THREE.Vector3();
  /** From above: turns the picture that many degrees clockwise, about its middle. */
  const swing = (degrees) => { heading = null; over.yaw -= degrees; };
  /** Turns it by itself until that bearing is at the top. */
  const face = (yaw) => { if (mode !== "up") return; if (calm) over.yaw = yaw; else heading = yaw; };
  listen($("anticlockwise"), "click", () => face((heading ?? over.yaw) + 45));
  listen($("clockwise"), "click", () => face((heading ?? over.yaw) - 45));
  listen($("north"), "click", () => face(0));
  const SLIDES = 620; // pixels a second that the ground goes by under a key, so it is quicker the further out
  function turnOver(dt) {
    if (spin) swing(spin * 80 * dt);
    const right = pushed("d") - pushed("a"), ahead = pushed("w") - pushed("s"), far = (SLIDES * dt) / (Math.hypot(right, ahead) || 1);
    if (right || ahead) pan(right * far, ahead * far);
    if (heading !== null) {
      const left = ((((heading - over.yaw) % 360) + 540) % 360) - 180;
      over.yaw += left * Math.min(1, dt * 8);
      if (Math.abs(left) < 0.2) { over.yaw = heading; heading = null; }
    }
    $("north").firstChild.style.transform = `rotate(${(-over.yaw).toFixed(1)}deg)`;
  }
  /** The ground at a place on the picture, taken as level and at that height. */
  function groundAt(x, y, level) {
    aim(above());
    const { camera } = stage;
    camera.updateMatrixWorld();
    spot.set((x / print.clientWidth) * 2 - 1, 1 - (y / print.clientHeight) * 2, 0.5).unproject(camera).sub(camera.position);
    const k = (level - camera.position.y) / Math.min(spot.y, -0.05 * spot.length());
    return { x: camera.position.x + spot.x * k, y: -(camera.position.z + spot.z * k) };
  }
  /** Two fingers move, turn and draw out the picture, with the ground between them staying there. */
  function pinch(a, b, c, d, level) {
    const angle = (p, q) => Math.atan2(q.y - p.y, q.x - p.x), size = (p, q) => Math.max(20, Math.hypot(q.x - p.x, q.y - p.y)), at = (p, q) => groundAt((p.x + q.x) / 2, (p.y + q.y) / 2, level);
    const held = at(a, b);
    swing(((((angle(c, d) - angle(a, b)) / rad) + 540) % 360) - 180);
    over.high = clamp((over.high * size(a, b)) / size(c, d), 45, 420);
    // Moving over a slope raises or lowers the eye, so each step is a little out and the next makes it good.
    for (let i = 0; i < 6; i++) {
      const now = at(c, d);
      over.x = clamp(over.x + held.x - now.x, 0, world.w);
      over.y = clamp(over.y + held.y - now.y, 0, world.h);
    }
  }
  function project(x, y, up = 0) {
    spot.set(x, heightAt(world, x, y) + up, -y).project(stage.camera);
    return { x: ((spot.x + 1) / 2) * print.clientWidth, y: ((1 - spot.y) / 2) * print.clientHeight, shown: spot.z < 1 && Math.abs(spot.x) < 0.98 && Math.abs(spot.y) < 0.96 };
  }
  function placeBenches() {
    const pins = [];
    world.seats.forEach((s, i) => { const p = (projected[i] = project(s.x, s.y, 0.9)); p.shown &&= round.knows(i); p.at = [p.x, p.y - 34]; if (p.shown) pins.push(p); });
    // Benches stand in rows, so their signs shuffle apart until each can be read, on a line back to its bench.
    const wide = print.clientWidth, tall = print.clientHeight, corner = $("compass").hidden ? null : [$("compass").offsetLeft - 18, $("compass").offsetTop - 18];
    for (let pass = 0, still = false; pass < 48 && !still; pass++) {
      still = true;
      for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i].at, b = pins[j].at, dx = b[0] - a[0] || 0.01 * (j - i), dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l >= 30.5) continue;
        still = false;
        const push = (31 - l) / 2 / Math.max(l, 0.01), px = dx * push, py = dy * push * 0.6;
        a[0] -= px; a[1] -= py; b[0] += px; b[1] += py;
      }
      // None of them is pushed off the picture, or under the compass.
      for (const { at } of pins) { at[0] = clamp(at[0], 16, wide - 16); at[1] = clamp(at[1], 16, tall - 16); if (corner && at[0] > corner[0] && at[1] > corner[1]) at[1] = corner[1]; }
    }
    benchButtons.forEach((b, i) => {
      const p = projected[i];
      b.style.visibility = p.shown ? "" : "hidden";
      if (!p.shown) return;
      const [x, y] = p.at, dx = p.x - x, dy = p.y - y;
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      // The nearer sign covers the stem of the one behind it.
      b.style.zIndex = Math.max(0, Math.round(y));
      b.firstChild.style.height = `${Math.hypot(dx, dy).toFixed(1)}px`;
      b.firstChild.style.transform = `rotate(${(-Math.atan2(dx, dy)).toFixed(3)}rad)`;
      b.classList.toggle("low", y < 90);
      b.style.setProperty("--slip", `${clamp(0, 130 - x, print.clientWidth - 130 - x).toFixed(0)}px`);
    });
  }

  const names = createNames($("names"));
  let lettered = null, resting = 0; // the names there are, and the view that they were laid out for
  /** Names the roads from above. Each keeps its place along the road until the view has changed enough to matter, or has come to rest. */
  function nameRoads(dt) {
    if (mode !== "up" || flight) { if (lettered) names.clear(); lettered = null; return; }
    const { x, y, yaw, high } = over, wide = print.clientWidth, tall = print.clientHeight, was = lettered, night = dark(), seen = `${x} ${y} ${yaw} ${high} ${wide} ${tall} ${chosen} ${night} ${devicePixelRatio}`;
    if (was?.laidFor === seen) return;
    const { camera } = stage, at = (u, v) => project(u, v), { left, top } = print.getBoundingClientRect();
    const far = !was || Math.abs(Math.atan2(Math.sin((yaw - was.yaw) * rad), Math.cos((yaw - was.yaw) * rad))) > 0.3 || Math.abs(Math.log(high / was.high)) > 0.14 || Math.hypot(x - was.x, y - was.y) > high * 0.3;
    resting = was?.seen === seen ? resting + dt : 0;
    if (!far && resting < 0.18) { if (was.seen !== seen) names.write(was.laid, at, { wide, tall, dark: night }); was.seen = seen; return; }
    // The benches come first, with their signs and the lines back to them, and so does whatever else is on the picture.
    const taken = projected.filter((p) => p.shown).map((p) => [Math.min(p.at[0] - 14, p.x), Math.min(p.at[1] - 14, p.y), Math.max(p.at[0] + 14, p.x), Math.max(p.at[1] + 14, p.y)]);
    for (const el of [...[chosen, meant].map((i) => i !== null && projected[i].shown && benchButtons[i].querySelector("b")), $("tag-you"), $("ways"), $("compass")]) { const r = el && el.getClientRects()[0]; if (r) taken.push([r.left - left, r.top - top, r.right - left, r.bottom - top]); }
    const laid = layNames(world, { at, yaw, eye: [camera.position.x, -camera.position.z, camera.position.y], wide, tall }, { taken, before: was?.laid ?? [], most: Math.min(24, Math.round((wide * tall) / 24000)), letter: names.letter });
    names.write(laid, at, { wide, tall, dark: night });
    lettered = { x, y, yaw, high, laid, seen, laidFor: seen };
  }

  // --- the end of the afternoon, which is not the end of the sitting
  /** When the lights go out by a bench that somebody has told of, or nothing if they never do. */
  const lastOut = ({ until }) => (until >= afternoon.dawn ? null : W.spokenTime(afternoon.wall(until)));
  const lamplit = () => afternoon.lamplit(state.seat, state.end, state.t, state.side);
  /** The sun goes down. The afternoon is settled there, however long anybody stays after it, and nothing else happens. */
  function goesDown() {
    // Whatever was still waiting to be said of the shade is no longer true.
    if (!later?.asks) later = null;
    const words = any(N.SUNSET[afternoon.sunny ? "seen" : "hidden"]);
    if (recall("night")) cut(words); else say(`${words} ${N.FROM_HERE}`, READ);
    remember("night", 1);
    // The night has a picture of its own to look for.
    taken = wanted = null;
    snap(1);
    store();
    keepBirds();
    drawBag();
  }
  /** It is light again: the card of the day that is over is written, and the next begins on the same bench. */
  function tomorrow() {
    ended();
    if (!morrow) return;
    release();
    unlock();
    mode = "moving";
    morrow();
    morrow = null;
  }
  /** Ends it early, asked twice. */
  function goHome() {
    const now = performance.now();
    if (flight || state.phase !== "sitting" || (!about() && mode !== "up")) return;
    if (!going) { going = now; $("home").classList.add("sure"); return say(state.after ? N.GOING(state.warm, state.after) : W.GOING(state.warm), 5000); }
    if (now - going < 450) return;
    stay();
    letGo();
    round.goHome();
    react();
  }
  const stay = () => { going = 0; $("home").classList.remove("sure"); };
  listen($("home"), "click", goHome);
  const written = () => message({ state, afternoon, world, made });
  let scored = false, morrow = null; // `morrow` lays the next day, once the one that is over has been seen off
  /** It is over as soon as the rules say so, whatever is still being shown and whether or not the page lasts that long. */
  function ended() {
    if (scored || state.phase !== "over") return;
    scored = true;
    // An afternoon can be over before anything has been seen of it, and then its last minute has still to be lit.
    if (!stage.skylight.now) { const t = Math.floor(state.t); aim(seated()); stage.seats.sit(seat(), slide); stage.light(t, t, 0); }
    // Drawn again, because what is on the screen can only be copied as it is drawn.
    stage.draw(performance.now() / 1000, 0);
    onScore({ state, back: written(), spare: photograph() }, afternoon.kind);
    keep?.(null);
    keepBirds();
    if (state.over !== "dawn") return;
    const morning = sunDay(world, afternoon.day.next).sunrise;
    morrow = onDawn(afternoon.day.next, { round: round.tomorrow(morning), ...besides(), moved: "dawn" }, { seat: state.seat, end: state.end, side: state.side, start: morning });
  }
  /** Shows the afternoon again from above, once it is over. `shown` is how far that had got, if it is only the picture that is made again. */
  function finish(shown = null) {
    if (state.over === "dawn") return tomorrow();
    if (mode === "end") return;
    ended();
    release();
    bag(false);
    const high = mode === "up";
    stepOut();
    mode = "end";
    $("near").textContent = told = "";
    feed(false);
    letGo();
    if (box.out) { box.out = box.on = false; tunes.pause(box.loud); stage.seats.box.show(false, true); drawDeck(); }
    aiming = solving = march = null;
    const best = state.byHand || options.now !== undefined || !afternoon.minutes ? null : bestRoute(afternoon, plan.seat), sits = state.log.filter((e) => e.type === "sit").map((e) => e.seat), places = [plan.seat, ...sits, ...(best?.steps ?? []).map((s) => s.seat)].map((s) => world.seats[s]);
    const mid = (key) => (Math.min(...places.map((p) => p[key])) + Math.max(...places.map((p) => p[key]))) / 2, from = high ? above() : foot ? footed() : seated();
    unlock();
    foot = null;
    keepEmpty();
    over = { x: mid("x"), y: mid("y"), yaw: 0, high: 130, tilt: 62 };
    rise(places, 1500);
    over.high *= 1.06;
    const from1 = Math.min(afternoon.start, ...state.log.filter((e) => e.type === "sit").map((e) => Math.floor(e.t)));
    replay = { t: from1, from: from1, to: Math.max(afternoon.sunset - 1, state.t), best: null, done: false };
    lids = 0;
    $("margin").hidden = true;
    $("benches").hidden = $("ways").hidden = $("compass").hidden = $("round").hidden = $("scrap").hidden = $("note").hidden = true;
    stage.twig.show(null);
    if (shown) replay = shown;
    fly(from, above(), shown ? 0.01 : 2.2, () => { stage.seats.sit(null); }, [shown ? replay.t : state.t, replay.t]);
    if (!shown) onOver({ round, afternoon, plan, best, date, world, reveal: () => { replay.best = best; } });
  }
  function drawRoutes() {
    const path = (stops) => stops.map((s, i) => { const p = project(world.seats[s].x, world.seats[s].y, 3); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("");
    const mine = state.log.filter((e) => e.type === "sit" && e.t <= replay.t + 1).map((e) => e.seat);
    $("yours").setAttribute("d", path(mine.length > 1 ? mine : [plan.seat, plan.seat]));
    $("best").setAttribute("d", !replay.best ? "" : path([plan.seat, ...replay.best.steps.filter((s) => s.start <= replay.t + 1).map((s) => s.seat)]));
  }

  // --- hands
  let drag = null;
  const fingers = new Map(), where = (ev) => { const box = print.getBoundingClientRect(); return { x: ev.clientX - box.left, y: ev.clientY - box.top }; };
  const inPrint = (ev) => { const box = print.getBoundingClientRect(); return [((ev.clientX - box.left) / box.width) * 2 - 1, 1 - ((ev.clientY - box.top) / box.height) * 2]; };
  /** The bench under the pointer, seen from above, as well as its sign. */
  function benchAt(ev) {
    const box = print.getBoundingClientRect(), x = ev.clientX - box.left, y = ev.clientY - box.top, reach = Math.max(ev.pointerType === "mouse" ? 22 : 32, (print.clientHeight / over.high) * 2);
    let best = null, near = reach;
    projected.forEach((p, i) => { const d = p.shown ? Math.hypot(p.x - x, p.y - y) : Infinity; if (d < near) { near = d; best = i; } });
    return best;
  }
  /** A finger cannot hover, so its first tap names the bench and its second sits on it. */
  const pick = (i, finger) => (finger && settled !== i ? choose(i) : sitDown(i));
  listen(print, "pointerdown", (ev) => {
    if (mode === "foot" && ev.pointerType === "touch") {
      if (ev.target.closest("button, #dial")) return;
      const { x, y } = where(ev);
      thumbs.set(ev.pointerId, { walks: (!foot.in || foot.in.aisle) && x < print.clientWidth / 2 && ![...thumbs.values()].some((t) => t.walks), x0: x, y0: y, x, y, since: ev.timeStamp, far: 0 });
      return print.setPointerCapture(ev.pointerId);
    }
    // A bench's sign may be the start of a drag, but the pointer is only taken from it once it has moved, or it would never be clicked.
    const sign = !!ev.target.closest("#benches button");
    if (!sign && ev.target.closest("button, #making, #scrap, #dial, #bag")) return;
    if (ev.pointerType === "mouse" ? ev.button && !(ev.button === 2 && mode === "up") : drag && !ev.isPrimary && mode !== "up") return;
    if (ev.pointerType === "touch") {
      if (ev.isPrimary) fingers.clear();
      fingers.set(ev.pointerId, where(ev));
      if (mode === "up" && fingers.size > 1) { for (const id of fingers.keys()) print.setPointerCapture(id); aim(above()); drag = { two: true, level: stage.camera.position.y - over.high }; return; }
    }
    // The right button turns the picture from above, and so does the left with any key held.
    const other = ev.button === 2, turning = mode === "up" && ev.pointerType === "mouse" && (other || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey);
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, far: 0, since: ev.timeStamp, sign, spent: !$("bag").hidden, turning, mask: other ? 2 : 1 };
    // Touching the picture closes the bag, and does nothing more.
    bag(false);
    const aim1 = aiming ?? feeding;
    if (aim1) [aim1.u, aim1.v] = inPrint(ev);
    if (!sign && !document.pointerLockElement) print.setPointerCapture(ev.pointerId);
  });
  listen(print, "pointermove", (ev) => {
    const finger = thumbs.get(ev.pointerId);
    if (finger) {
      const { x, y } = where(ev), l = Math.hypot(x - finger.x0, y - finger.y0);
      finger.far += Math.hypot(x - finger.x, y - finger.y);
      if (!finger.walks) gaze(-(x - finger.x) * 0.24, (y - finger.y) * 0.24);
      // The middle comes along behind, so that turning back is as quick from anywhere.
      else if (l > OUT + 14) { const k = (l - OUT - 14) / l; finger.x0 += (x - finger.x0) * k; finger.y0 += (y - finger.y0) * k; }
      Object.assign(finger, { x, y });
      return;
    }
    if (mode === "foot" && document.pointerLockElement === print) return gaze(ev.movementX * 0.12, -ev.movementY * 0.12);
    const aim1 = aiming ?? feeding;
    if (aim1 && (ev.pointerType === "mouse" || drag)) [aim1.u, aim1.v] = inPrint(ev);
    if (ev.pointerType === "mouse") pointed = drag || ev.target.closest("button") ? null : birdAt(ev);
    // A release outside the window may never arrive.
    if (drag && ev.pointerType === "mouse" && !(ev.buttons & drag.mask)) drag = null;
    if (mode === "up" && !drag && ev.pointerType === "mouse") { const i = ev.target.closest("button") ? null : benchAt(ev); print.classList.toggle("handy", i !== null); if (i !== null && i !== chosen) choose(i, true); }
    if (mode === "foot" && foot.in && !drag && ev.pointerType === "mouse") print.classList.toggle("handy", !ev.target.closest("button") && !!(mineAt(where(ev)) ?? goodAt(where(ev))));
    if (mode === "seat" && !drag && !aiming && ev.pointerType === "mouse") { touching = (!feeding && !empty && under(ev)) || null; print.classList.toggle("handy", !!touching); }
    if (drag?.two) {
      if (!fingers.has(ev.pointerId) || mode !== "up") return;
      const [a, b] = fingers.keys(), from = [fingers.get(a), fingers.get(b)];
      fingers.set(ev.pointerId, where(ev));
      if (fingers.size > 1) pinch(...from, fingers.get(a), fingers.get(b), drag.level);
      return;
    }
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    Object.assign(drag, { x: ev.clientX, y: ev.clientY, far: drag.far + Math.hypot(dx, dy) });
    if (drag.sign) { if (drag.far < 8) return; drag.sign = false; print.setPointerCapture(ev.pointerId); }
    if (aim1 && ev.pointerType !== "mouse") return;
    if (mode === "seat") turn(-dx * 0.13, dy * 0.13);
    if (mode === "foot") gaze(-dx * 0.16, dy * 0.16);
    if (mode === "up") { if (drag.turning) swing(dx * 0.3); else pan(-dx, dy); }
  });
  /** What a hand could pick up under the pointer: taking hold of the thing itself is as good as its button. */
  function under(ev) {
    if (!handsFree() || hands.drinking) return null;
    const [u, v] = inPrint(ev), id = birdAt(ev, true), within = id ? Math.min(55, birdAt.far) : 55;
    // A bird that is nearer to the pointer than a thing is has the better claim to it.
    const near = (p) => { p.project(stage.camera); return p.z < 1 && Math.hypot((p.x - u) * print.clientWidth, (p.y - v) * print.clientHeight) / 2 < within; };
    const rests = (kind) => stage.seats.sitter.localToWorld(spot.copy(things.anchor(kind)).add(apart.set(0, 0.08, 0))), stands = (kind) => near(rests(kind)), { can, out } = state;
    const thing = (kind, act, there) => ({ act, there, words: W.HANDS[kind] ?? W.STOP[kind], at: () => rests(kind) });
    if (hands.smoking && near(hands.tip(new THREE.Vector3()))) return { act: smoke, words: W.ROLLUP.names[hands.smoking.lit ? "toke" : "relight"], there: () => hands.smoking, at: () => hands.tip(spot) };
    if (can?.left && stands("lager")) return thing("lager", swig, () => state.can?.left);
    const spare = toThrow().find((one) => near(emptyAt(one).clone()));
    if (spare) return { act: () => takeEmpty(spare), empty: spare };
    if (box.out && near(boxAt(new THREE.Vector3()))) return { act: showDeck, words: W.ERRANDS.speaker, there: () => box.out, at: () => boxAt(spot) };
    if (out && stands(out.kind)) return thing(out.kind, W.HANDS[out.kind] ? () => nip(out.kind) : packUp, () => state.out === out);
    if (asks("dog") && stage.company.asking && [0.25, 0.6].some((high) => near(askerAt(new THREE.Vector3(), high)))) return { act: feedDog };
    if (asks("stranger") && ((stage.company.asking && [0.5, 1, 1.5].some((high) => near(askerAt(new THREE.Vector3(), high)))) || near(endAt()))) return { act: () => answer() };
    if (slides() && near(endAt())) return { act: shuffle, end: true };
    if (twigs() && near(twigAt(new THREE.Vector3()))) return { act: () => reckon(true), twig: true };
    if (stage.bike.places().some(near)) return { act: () => say(W.BIKE[stage.bike.parked.on], READ) };
    return id && { act: () => { named = { id, until: performance.now() + 5000 }; say(B.about(id, birds.known), READ); } };
  }
  /** Whether the eyes of somebody on foot are on what they could pick up, and not only on the bench it is on. */
  function atEmpty() {
    const [one] = canStoop() ? toThrow() : [];
    if (!one) return false;
    stage.camera.updateMatrixWorld();
    const p = emptyAt(one).project(stage.camera);
    return p.z < 1 && (!foot.does || Math.hypot(p.x * stage.camera.aspect, p.y) < 0.2);
  }
  listen(print, "contextmenu", (ev) => { if (mode === "up") ev.preventDefault(); });
  // Of two fingers, the one that stays goes on moving the picture, and is not a tap when it goes.
  const lift = (ev) => { const thumb1 = thumbs.get(ev.pointerId); if (thumbs.delete(ev.pointerId)) { if (foot?.in && ev.type === "pointerup" && ev.timeStamp - thumb1.since < 350 && Math.hypot(thumb1.x - thumb1.x0, thumb1.y - thumb1.y0) < 8) askFor(goodAt(thumb1)); return true; } if (!fingers.delete(ev.pointerId) || !drag?.two) return false; const [left] = fingers; drag = fingers.size > 1 ? drag : null; if (left && !drag) { const box = print.getBoundingClientRect(); drag = { id: left[0], x: left[1].x + box.left, y: left[1].y + box.top, far: 99, since: 0 }; } return true; };
  /** Lets go of a thing that is carried on foot, by a thumb that was held still or only touched the picture. */
  function liftThumb(ev) {
    const t = thumbs.get(ev.pointerId);
    if (!t || t.walks || !empty || empty.key || mode !== "foot" || foot.in) return;
    if (empty.thumb === ev.pointerId ? empty.since !== null : t.far < 8 && ev.timeStamp - t.since < RESTS) letFly(ev.timeStamp);
  }
  listen(print, "pointerup", (ev) => { liftThumb(ev); if (lift(ev) || (drag && ev.pointerId !== drag.id)) return; if (empty && drag && (mode === "seat" || (mode === "foot" && (empty.since !== null || (document.pointerLockElement === print && (!foot.does || foot.does.fence)))))) { const { spent, far, since } = drag; drag = null; if (!empty.key && (empty.since !== null || (!spent && far < 8 && ev.timeStamp - since < 350))) letFly(ev.timeStamp); return; } const tap = drag && !drag.sign && !drag.spent && !drag.turning && drag.far < 8 && ev.timeStamp - drag.since < 350; drag = null; if (tap && mode === "up") { const i = benchAt(ev); if (i !== null) pick(i, ev.pointerType !== "mouse"); } if (tap && mode === "foot" && ev.pointerType === "mouse") { if (foot.in) askFor(goodAt(where(ev))); else if (document.pointerLockElement !== print) takeMouse(); else if (atEmpty()) takeEmpty(); else foot.does?.act(); } if (tap && flight?.path) flight.k = 1; if (tap && feeding && mode === "seat") { stage.camera.updateMatrixWorld(); findSpot(feeding); throwFood(); } else if (tap && !aiming && mode === "seat") { const on = under(ev); if (on) { touching = null; letGo(); on.act(); } } else if (aiming && tap) { stage.camera.updateMatrixWorld(); findSpot(); plant(); } });
  listen(print, "pointercancel", lift);
  for (const type of ["pointercancel", "lostpointercapture"]) listen(print, type, (ev) => { if (ev.target === print && ev.pointerId === drag?.id) drag = null; });
  listen(print, "wheel", (ev) => { if (mode === "up") { ev.preventDefault(); over.high = clamp(over.high * Math.exp(ev.deltaY * 0.0012), 45, 420); } }, { passive: false });
  const turn = (yaw, pitch) => { look.yaw = clamp(look.yaw + yaw, -125, 125); look.pitch = clamp(look.pitch + pitch, -62, 38); };
  function pan(right, ahead) {
    const k = over.high * 0.0022, a = over.yaw * rad;
    over.x = clamp(over.x + (Math.cos(a) * right + Math.sin(a) * ahead) * k, 0, world.w);
    over.y = clamp(over.y + (-Math.sin(a) * right + Math.cos(a) * ahead) * k, 0, world.h);
  }
  /** The key for what is finished with: it picks one up, and then draws the arm back. */
  const grip = () => { if (foot?.in) return; if (!empty) takeEmpty(); else if (empty.since === null) Object.assign(empty, { since: performance.now(), key: true }); };
  const pressed = new Set(), ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, MOVES = { w: [0, 1], a: [-1, 0], s: [0, -1], d: [1, 0] };
  listen(window, "keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || mode === "opening" || mode === "end" || document.querySelector("dialog[open]")) return;
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, onButton = ev.target.closest?.("button");
    if (mode === "up" && (key === "q" || key === "e" || (ev.shiftKey && ARROWS[key]?.[0]))) { ev.preventDefault(); if (!ev.repeat) { spin = key === "e" || key === "ArrowRight" ? 1 : -1; swing(spin * 3); } return; }
    if (mode === "up" && key === "Home") { ev.preventDefault(); return face(0); }
    if (mode === "up" && MOVES[key]) { ev.preventDefault(); if (setting) letGo(); pressed.add(key); return; }
    if (mode === "foot") {
      if (foot.in && foot.in.sat !== null && (key === "s" || key === "ArrowDown")) { ev.preventDefault(); if (!ev.repeat) sitIn(null); return; }
      if (key === "w" && foot.in?.seats.length) { ev.preventDefault(); if (!ev.repeat) supHere(); return; }
      if (WALKS.includes(key)) { ev.preventDefault(); if (setting) letGo(); pressed.add(key); return; }
      if (ev.repeat) return;
      if (foot.in && key >= "1" && key <= "9") { const kinds = stock(foot.in); if (+key > kinds.length) { if (foot.in.sat === null && foot.in.seats[key - 1 - kinds.length]) sitIn(key - 1 - kinds.length); } else askFor(kinds[key - 1]); return ev.preventDefault(); }
      const act = { h: goUp, e: grip, u: () => (foot.in ? goOut() : foot.does?.act()), c: () => clock(), j: () => listen1(), k: skip, v: louder }[key];
      if (act) act(); else if (key === "Enter" && !onButton) foot.does?.act(); else if (key === " " && !onButton) { if (foot.fence) climb(foot.fence); } else if (key === "Escape" && setting) letGo(true); else if (key === "Escape" && foot.in) { if (foot.in.sat === null) goOut(); else sitIn(null); } else if (key === "Escape" && empty) { empty.since = null; letFly(ev.timeStamp); } else return;
      return ev.preventDefault();
    }
    if (ARROWS[key]) { ev.preventDefault(); if (mode === "up") choose(nearestTo(ARROWS[key])); else pressed.add(key); return; }
    if (ev.repeat) return void (key === " " && ev.preventDefault());
    if (setting && key.length === 1 && "123456789owtsrfljkvgpbux ".includes(key) && !onButton) letGo();
    if (flight?.path && (key === " " || key === "Enter" || key === "Escape")) { ev.preventDefault(); flight.k = 1; return; }
    if (key === "o") return bag(undefined, true);
    if (!$("bag").hidden && key.length === 1 && key !== " ") bag(false);
    if (feeding && key >= "1" && key <= "3") choose1(FOODS[key - 1]);
    else if (key >= "1" && key <= String(KINDS.length)) takeOut(KINDS[key - 1]);
    else if (key === "w") takeOut("lager");
    else if (key === "t") smoke();
    else if (key === "s") shuffle();
    else if (key === "x") { if (mode === "up") otherWay(); else turnRound(); }
    else if (key === "r") reckon();
    else if (key === "f") { if (asks("dog") && !feeding) feedDog(); else feed(); }
    else if (key === "e") grip();
    else if (key === "l") speaker();
    else if (key === "j") listen1();
    else if (key === "k") skip();
    else if (key === "v") louder();
    else if (key === "g") pickUp();
    else if (key === "p") packUp();
    else if (key === "b") press("back");
    else if (key === "u") { if (mode === "up") sitDown(settled); else getUp(); }
    else if (key === "h") { if (mode === "up") comeDown(); else goUp(); }
    else if (key === "c") clock();
    else if (key === "Escape") { if (!$("bag").hidden) { bag(false); $("open").focus({ preventScroll: true }); } else if (setting) letGo(true); else if (empty && !foot) keepEmpty(); else if (aiming) reckon(false); else if (feeding) feed(false); else if (mode === "up") comeDown(); else return; ev.preventDefault(); }
    else if (key === "Enter" && !onButton) { if (aiming) plant(); else if (feeding) throwFood(); else if (mode === "up") sitDown(chosen); }
    else if (key === " " && !onButton) { ev.preventDefault(); hurry = true; }
  });
  // A button that was clicked keeps the keyboard, and the space bar would press it again.
  listen(document, "click", (ev) => { const b = ev.target.closest("#margin button, #print button, footer button"); if (b && ev.detail && document.activeElement === b && (about() || mode === "up")) print.focus({ preventScroll: true }); });
  listen(window, "keyup", (ev) => { pressed.delete(ev.key); const key = ev.key.toLowerCase(); pressed.delete(key); if (key === "q" || key === "e" || ARROWS[ev.key]) spin = 0; if (key === " ") hurry = false; if (key === "e" && empty?.key) letFly(ev.timeStamp); if (key === "b") unpress("back"); });
  listen(window, "blur", () => { if (empty) Object.assign(empty, { since: null, key: false }); pressed.clear(); thumbs.clear(); spin = 0; hurry = false; release(); });

  function findSpot(aim = aiming) {
    const g = groundAlong(world, stage.camera, aim.u, aim.v);
    if (g && aim === feeding && seat().kind === "table") {
      // Over the table: food thrown at it, or under it, lands on the grass beyond.
      const f = seat().f * rad, dx = g.x - seat().x, dy = g.y - seat().y, ahead = dx * Math.sin(f) + dy * Math.cos(f), across = dx * Math.cos(f) - dy * Math.sin(f);
      if (Math.abs(across) < 1.1 && ahead < OVER_TABLE) { const more = OVER_TABLE + 0.1 - ahead; g.x += Math.sin(f) * more; g.y += Math.cos(f) * more; g.distance += more; }
    }
    aim.spot = g;
    const within = g && g.distance <= REACH ? g : null;
    stage.twig.point(within);
    if (aim === aiming) stage.twig.show(within);
  }

  /** Where the nearest shade lies, in words, for anyone who would rather not or cannot look for it. */
  let told = "";
  function tellShade() {
    if (mode !== "seat") return;
    // Under cloud there is no edge to tell of, and in the rain it is what is overhead that matters.
    const felt = round.feel(), other = felt === "dark" ? N.HERE[round.warmth() === "window" ? "window" : lamplit() ? "lamp" : "dark"] : felt === "cloud" && !afternoon.sunny ? S.HERE.still : S.HERE[felt];
    const bench = round.damp ? ` ${S.HERE.damp}` : "";
    if (other) { if (told !== other + bench) $("near").textContent = told = other + bench; return; }
    // What the sitter is in is what the rules say, and the ground round about is compared with that.
    const p = sitterAt(seat(), slide), sun = afternoon.day.at(state.t), light = round.light(), here = light === SUN;
    let words = here ? "No shade within ten metres" : "No sun within ten metres";
    search: for (let r = 0.5; r <= 10; r += 0.5) for (let a = 0; a < 360; a += 30) {
      const g = (seat().f + a) * rad;
      if ((lightAt(world, p.x + Math.sin(g) * r, p.y + Math.cos(g) * r, sun, 0.05) === SUN) === here) continue;
      const side = a < 30 || a > 330 ? "ahead of you" : a < 150 ? "to your right" : a <= 210 ? "behind you" : "to your left";
      words = `${here ? "Shade" : "Sun"} ${Math.round(r)} metre${Math.round(r) === 1 ? "" : "s"} ${side}`;
      break search;
    }
    const full = `${light === SUN ? "You are in the sun." : light === DAPPLE ? "You are in dappled shade." : "You are in the shade."} ${words}.${bench}`;
    if (full !== told) $("near").textContent = told = full;
  }

  /** How close the lake is, from 0 to 1, for the ducks. */
  const lapping = () => { const { x, y } = seat(); return world.water.length ? clamp(1.3 - Math.min(...world.water[0].map(([u, v]) => Math.hypot(u - x, v - y))) / 70, 0, 1) : 0; };

  /** Nobody finds out by themselves that time can be hurried, so the first long sit mentions it. */
  let sat = 0, hurried = 0, telling = 0, tells = 2;
  function tellHurry(dt, rush) {
    if (rush && !recall("hurried") && (hurried += dt) > 0.7) { remember("hurried", 1); if (telling) telling = 1e-3; }
    if (telling) {
      if (!Object.values(W.HURRY).includes($("note").textContent)) return void (telling = 0);
      if ((telling = Math.max(0, telling - dt)) === 0) { telling = 0; $("note").hidden = true; }
      return;
    }
    sat += dt;
    if (!tells || sat < 10 || ((unread() || state.caller) && sat < 60) || empty || feeding || !$("note").hidden || still || params.has("bare") || recall("hurried") || (state.out && state.out.minutes - state.out.done < 6)) return;
    sat = -180;
    tells--;
    telling = 14;
    $("note").textContent = phone ? W.HURRY.finger : W.HURRY.mouse;
    $("note").hidden = false;
  }

  // --- an afternoon that is broken off can be gone on with
  let storedAt = 0, stored = "";
  /** What the round does not know of: the birds of the day, the speaker and what is on it, the clue in hand and its letters, and what is left of a rollup. */
  function besides() {
    const { smoking: s } = hands;
    return { made, speaker: box.out, tune: tunes?.title, ...(clue && { clue: { n: clue.n, typed: clue.typed, given: clue.given, since: clue.since } }), ...(s && { rollup: { burnt: s.burnt, lit: s.lit } }) };
  }
  function store() {
    if (!keep || mode === "opening" || mode === "end" || state.phase !== "sitting") return;
    const sitting = { round: round.keep(), ...besides() }, now = JSON.stringify(sitting);
    if (now === stored) return;
    stored = now;
    // Before anything is kept of the evening, whether or not anybody has been told that the sun is down.
    if (satThrough(state, afternoon.sunset)) onSunset({ state }, afternoon.kind);
    keep({ ...sitting, back: written(), worth: taken ?? undefined });
    keepBirds();
  }
  /** The page may never come back, so a time that is being set counts as set. */
  const leaving = () => { if (setting?.t) moveTo(setting.t); store(); };
  listen(document, "visibilitychange", () => { if (document.hidden) leaving(); else if (mode !== "opening" && mode !== "end") drawBag(); });
  listen(window, "pagehide", leaving);
  /** Whoever was there, and whatever was out, as it was. */
  function rejoin(moves = 90) {
    if (state.company) { stage.company.called({ type: "stranger", who: state.company.who }); stage.company.answered({ type: "stranger" }, true); }
    if (state.dog) { stage.company.called({ type: "dog", who: plan.callers.find((c) => c.type === "dog")?.who ?? 0 }); stage.company.answered({ type: "dog" }, true); }
    for (let i = 1; i < moves; i++) stage.company.move(i / 12, { t: state.t, seat: seat(), round, slide, from: "seat" });
  }
  function resume() {
    rejoin();
    if (left.speaker) { box.out = true; stage.seats.box.show(true, true); }
    if (left.tune) tunes?.cue(left.tune); // it says nothing until it is asked to
    if (left.rollup) hands.smoking = { ...left.rollup, t: 0, act: null };
    made.push(...left.made);
    if (state.out?.kind === "crossword") nextClue();
  }

  /** On foot at a place at once, for somebody who has just got up. */
  function standAt({ x, y, yaw, pitch }) {
    foot.place(x, y);
    Object.assign(foot, { yaw, pitch, hint: 0 });
    $("note").hidden = true;
    flight.seconds = 0.01; flight.to = footed();
    comesTo();
  }
  /** At a counter at once, for the same. */
  function beIn(counter, { yaw, pitch }) {
    flight = null;
    mode = "foot";
    goIn(counter, 0.01);
    Object.assign(foot, { yaw, pitch });
    counter.show(true, true);
    flight.path = null;
    flight.to = footed();
    comesTo();
  }

  let toldAt = 0, counted = "", low = false;
  function frame(now, dt) {
    let t = shownAt();
    if (flight) {
      flight.k = Math.min(1, flight.k + dt / flight.seconds);
      const k = ease(flight.k);
      aim(flight.path ? flight.path(flight.k) : between(flight.from, flight.to, k));
      t = flight.clock[0] + (flight.clock[1] - flight.clock[0]) * k;
      if (flight.k === 1) { const { then } = flight; flight = null; stage.way(); then(); }
    } else if (mode === "seat") {
      if (glance) {
        const { yaw, pitch } = glance, down = glance.left > 1.1, ease = Math.min(1, dt * 5);
        look.pitch += ((down ? Math.min(pitch, -27) : pitch) - look.pitch) * ease;
        look.yaw += ((down ? clamp(yaw, ...(stage.seats.box.group.position.x < 0 ? [-60, -22] : [22, 60])) : yaw) - look.yaw) * ease;
        if ((glance.left -= dt) <= 0 || pressed.size || drag) glance = null;
      }
      for (const k of pressed) if (ARROWS[k]) turn(ARROWS[k][0] * 55 * dt, -ARROWS[k][1] * 40 * dt);
      slide += clamp(handOf() - slide, -dt * 4, dt * 4);
      const looking = held === "back" || held === "ahead" || (held === null && back > 0.02);
      if (!still && !looking && !aiming && !setting) {
        unbidden = true;
        const rush = !empty && (hurry || (drag && !drag.spent && drag.far < 6 && performance.now() - drag.since > 350));
        tellHurry(dt, rush);
        const quick = rush ? PACE.hurry : state.out?.kind === "doze" ? PACE.doze : usual();
        round.pass(dt * (state.caller ? Math.min(quick, PACE.asked) : quick), { peeking: held === "peek" });
        if (state.log.length > heard || state.phase === "over") react();
        else if (state.out && !hands.drinking) things.show(state.out.kind, state.out.done / state.out.minutes);
        // The margin counts by the half minute, as the rules do.
        const left = `${Math.floor(state.t * 2)} ${Math.ceil((state.out?.minutes ?? 0) - (state.out?.done ?? 0))}`;
        if (left !== counted) { counted = left; drawBag(); }
        smoulder(dt);
        warn();
        // The last of the sun is worth a picture.
        if (!low && !dark() && afternoon.sunset - state.t < 8 && round.light() === SUN) { low = true; snap(45); }
        readOn();
        hint();
        unbidden = false;
        if (now - storedAt > 2000) { storedAt = now; store(); }
      }
      t = shownAt();
      if (mode === "seat") aim(seated());
      if (empty) holdEmpty();
      if (aiming || feeding) { stage.camera.updateMatrixWorld(); findSpot(aiming ?? feeding); }
      sayLater();
      hush();
    } else if (mode === "foot") {
      if (!still && !setting) walkOn(dt);
      t = shownAt();
      if (mode === "foot") aim(footed());
      if (empty) holdEmpty();
      sayLater();
      hush();
    } else if (mode === "up") {
      turnOver(dt);
      aim(above());
      // The world goes on below. What there is to be said of it waits until somebody is down there again.
      if (!still && !setting) {
        round.pass(dt * usual(), { away: true });
        const left = `${Math.floor(state.t * 2)}`;
        if (left !== counted) { counted = left; drawBag(); drawBenches(); }
        if (state.phase === "over") react();
        else if (now - storedAt > 2000) { storedAt = now; store(); }
      }
      t = shownAt();
    }
    else if (mode === "opening" && hover) {
      // Waiting to be chosen: the whole afternoon goes over, again and again.
      if (hover.held === null) {
        // The hands go round to show what there is of an afternoon, but tonight is from this minute.
        if (options.now === undefined) hover.t += dt * ((closes - afternoon.start) / 16);
        if (hover.t > closes + 14) hover.t = afternoon.start;
        if (!calm) over.yaw += dt * 1.6;
      }
      aim(above());
      t = hover.held ?? (calm && options.now === undefined ? Math.min(closes - 1, afternoon.start + 60) : Math.min(closes - 1, hover.t));
      dial.at(t);
    } else if (mode === "opening") aim(seated());
    else if (mode === "end" && !replay.done) {
      replay.t = Math.min(replay.to, replay.t + dt * ((replay.to - replay.from) / 12));
      if (still) replay.t = startAt ?? replay.t;
      replay.done = replay.t >= replay.to;
      aim(above());
    }
    if (mode === "end" && !flight) t = replay.t;

    if (going && performance.now() - going > 5000) stay();
    // Shade is marched at whole steps and blended between them.
    const looking = held === "back" || held === "ahead";
    if (showing > 0 && (showing -= dt) <= 0) { if (holding()) { held = null; drawBag(); } else release(); }
    back = clamp(back + (looking ? dt : -dt) * (calm ? 100 : 2.2), 0, 1);
    chalk = looking ? 1 : Math.max(0, chalk - dt * 0.5);
    stage.plate.uChalk.value = chalk;
    stage.plate.uChalkFar.value = mode === "up" ? 1 : 0;
    const step = mode === "end" || (mode === "opening" && hover) ? 4 : 1, floor = Math.floor(t / step) * step;
    if (back > 0) stage.light(t + shift, t, 1 - ease(back));
    else if (setting || hover?.held != null) stage.light(Math.floor(t), Math.floor(t), 0);
    else stage.light(floor, floor + step, calm ? 0 : (t - floor) / step, still ? undefined : floor + step * 2);

    // Seen from above the air is clear; it thickens again on the way down.
    const { x, y, z } = stage.camera.position, lift = y - heightAt(world, clamp(x, 1, world.w - 2), clamp(-z, 1, world.h - 2));
    stage.plate.uAir.value = 1 - 0.72 * THREE.MathUtils.smoothstep(lift, 8, 90);

    const lid = stage.press.uniforms, asleep = state.out?.kind === "doze" && mode === "seat" && !setting;
    lids = clamp(lids + (asleep ? dt * (held === "peek" ? -3 : 0.9) : -dt * 1.8), asleep && held === "peek" ? 0.62 : 0, 1);
    lid.uLids.value = ease(lids);
    lid.uTime.value = now / 1000;
    const swims = calm || still || mode !== "seat" ? 0 : clamp((state.units - 1) / 9, 0, 1);
    $("steady").hidden = !swims;
    lid.uSway.value += ((recall("steady") ? 0 : swims) - lid.uSway.value) * Math.min(1, dt);
    const light = afternoon.shines(state.seat, t) ? round.light(t) : SHADE;
    lid.uLidLight.value += ((light === SUN ? 1 : light === DAPPLE ? 0.9 - 0.35 * afternoon.leaf : 0) - lid.uLidLight.value) * Math.min(1, dt * 2.5);

    if (mode !== "end") stage.seats.sit(seat(), slide);
    if (foot || (march && !march.ends)) stage.seats.sitter.visible = false;
    hands.group.visible = !foot?.in;
    if (mode === "foot" && !flight && (empty || hands.flinging || foot.over)) stage.seats.carry(stage.camera.position, foot.yaw, foot.pitch);
    minds();
    const clock = now / 1000;
    music1 = tunes ? musicNow(clock) : null;
    round.music = !!music1 || (party.is === "music" && party.reach.metres < NOD);
    if (tunes) { placeSound(dt, clock, music1); hearPark(dt, music1); drawDeck(); }
    stage.company?.move(clock, { t, seat: mode === "end" ? null : seat(), round, slide, from: flight?.level || mode === "foot" ? "foot" : mode, foot: flight?.level || mode === "foot" ? { x: stage.camera.position.x, y: -stage.camera.position.z, z: stage.camera.position.y - 0.08 } : null, music: music1, can: !!state.can?.left, crows: flock.birds.filter((b) => b.kind === "crow" && b.at === "ground") });
    hearRegulars(dt);
    moveBirds(clock, t, dt);
    movePigeons(dt, t);
    moveFox(dt, t);
    moveFriends(dt, t);
    shiver(dt, clock);
    fall(still ? 0 : dt);
    stage.fidget(still ? 0 : dt, steaming());
    if (foot && mode !== "up") stage.follow(foot.x, foot.y);
    for (const c of counters) c.move(still ? 0 : dt, stage.camera.position, foot?.in === c && flight ? { yaw: Math.atan2(stage.camera.getWorldDirection(eye).x, -eye.z) / rad, pitch: 0 } : foot);
    // Leaves on the tree and the grass change on twos, as drawings do. Whoever is going somewhere moves in every frame.
    stage.draw(Math.floor(clock * 12) / 12, dt);
    if (wanted !== null && mode === "seat" && !flight && !setting && lids < 0.02 && !hands.drinking) {
      taken = wanted;
      wanted = null;
      onPicture(photograph());
    }
    if (mode === "up") { placeBenches(); placeWays(); }
    nameRoads(dt);
    drawTwig();
    noteBirds();
    hangTags();
    hangNames();
    if (mode === "end" && !flight) drawRoutes();
    const strike = stage.weather.strike();
    if (sound?.on) {
      const high = mode === "up" || mode === "end", { x, z } = stage.camera.position, ahead = stage.camera.getWorldDirection(eye), me = { x, y: -z, yaw: Math.atan2(ahead.x, -ahead.z) / rad }, sky = stage.skylight.now, how = { t, clock: afternoon.clock(t), sky, above: high, inside: foot?.in ?? null, foot: !!foot };
      if (mode !== "opening") hearing.move(dt, me, how);
      sound.scene({ light: mode === "end" ? SHADE : light, asleep: lids, above: high, t: how.clock, place: world.place, leaf: afternoon.leaf, water: lapping(), out: mode === "seat" ? state.out?.kind : null, waiting: mode === "opening", over: mode === "end", sky, strike, gust: stage.skylight.gust, ...hearing.about(me, how) });
    }
    if (now - toldAt > 4000) { toldAt = now; tellShade(); }
    $("clock").textContent = clockAt(t);
    put($("place"), W.dayWords(afternoon.dateAt(t)));
  }

  // --- begin
  if (hover) { over = { x: seat().x, y: seat().y, yaw: seat().f - 25, high: 120, tilt: 40 }; }
  $("ending").hidden = $("scrap").hidden = $("note").hidden = $("bag").hidden = true;
  const steady = () => { $("steady").textContent = recall("steady") ? "Let the picture swim" : "Hold the picture still"; };
  listen($("steady"), "click", () => { remember("steady", recall("steady") ? 0 : 1); steady(); });
  steady();
  $("yours").setAttribute("d", "");
  $("best").setAttribute("d", "");
  stage.settle(seat());
  say("");
  const thing = oneOf(params, "thing", [...KINDS, ...FARES]) ?? options.out;
  if (!round.has(thing)) state.got.push(thing);
  if (thing) {
    if (round.takeOut(thing) && state.out) state.out.done = number("done", 0) * state.out.minutes;
    if (state.can) state.can.left = Math.round((1 - number("done", 0)) * 10) * CAN.swig;
    heard = state.log.length;
    say(options.says ?? (thing === "coffee" && W.byCafe(seat()) ? W.CORNER[0] : W.OUT[thing]) ?? "");
    if (thing === "crossword") nextClue();
    snap(1);
  } else if (round.resumed) say(left.says !== undefined ? left.says : left.moved === "sky" ? (options.sky ? S.CLEARED : S.PUT_BACK) : left.moved === "dawn" ? N.DAWN : left.moved ? W.OTHER_DAY(date) : W.BACK_AGAIN(seatName(state.seat)));
  else {
    const opens = left && !left.moved ? (left.round.rules === RULES ? W.MOVED : W.AFRESH) : options.says ?? `${seatName(state.seat)}.`, first = dark() && !still && !recall("night");
    say(first ? `${opens} ${N.FIRST_NIGHT}` : opens, first ? READ : 0);
  }
  drawBag();

  return {
    stage, afternoon, world, round, plan, frame, flock, fox,
    get mode() { return mode; },
    /** Whoever is up and about, or nothing. */
    get foot() { return foot; },
    get replaying() { return mode === "end" && !replay.done; },
    /** Ends the opening pause and lets the clock run. */
    start() {
      // The page may have been open for a while by now, unless it is to begin at an hour that somebody has set.
      if (options.now !== undefined && options.start === undefined && !round.resumed) { const { date: on, t } = present(world.place); if (sameDay(on, date) && t > state.t) state.t = t; }
      snap(0.5);
      dial.away();
      $("margin").hidden = false;
      mode = "seat";
      if (dark() && !still) remember("night", 1);
      if (hover) {
        const from = above(), t = hover.held ?? Math.min(closes - 1, hover.t);
        hover = null;
        mode = "moving";
        look.yaw = 0;
        fly(from, seated(), 2.6, () => { mode = "seat"; murmured = performance.now(); drawBag(); print.focus({ preventScroll: true }); }, [t, state.t]);
      }
      if (round.resumed) resume();
      drawBag();
      settleBirds();
      until = performance.now() + Math.max(5500, reading(said));
      bidden = false; // nobody asked for what an afternoon opens with
      store();
      // Birds that have been there for a while already, for a photograph; `fed` throws them something as well.
      if (pretend) for (let i = 0; i < number("flockfor", 14, 0, 300) * 12; i++) { if (has("fed") && i % 60 === 30) { const f = seat().f * rad + Math.sin(i) * 0.5, d = 2.2 + (i % 7) * 0.25; flock.toss(FOODS[Math.floor(number("fed", 0, 0, FOODS.length - 1))], seat().x + Math.sin(f) * d, seat().y + Math.cos(f) * d, { x: seat().x, y: seat().y, z: heightAt(world, seat().x, seat().y) + 1 }); } flock.step(1 / 12, birdsKnow(state.t)); }
      if (pretend) flock.events.length = 0;
      // One moment of the arms and the smoke, for a photograph.
      if (has("lit")) { round.roll(); hands.smoking = { burnt: number("lit", 0.2), lit: true, act: null }; stage.seats.sit(seat(), slide); aim(seated()); for (let i = 0; i < 160; i++) { if (i === 90 && has("puff")) stage.smoke.breathe(hands.mouth(new THREE.Vector3()), new THREE.Vector3(Math.sin(seat().f * rad), 0.05, -Math.cos(seat().f * rad))); stage.fidget(0.033); } }
      if (has("swig") && (state.can?.left || W.HANDS[state.out?.kind])) { stage.seats.sit(seat(), slide); const cosy = ["coffee", "cuppa"].includes(state.out?.kind) && chilly(); hands.swig(state.out?.kind ?? "lager", { left: 1 - number("done", 0), cosy }); for (let k = 0; k < number("swig", 0.5) * (cosy ? 5.4 : 2.7); k += 0.05) stage.fidget(0.05, steaming()); }
      for (const { type, who } of companyIn(params, "with", { dog: W.DOGS.length, stranger: W.STRANGERS.length })) { stage.company.called({ type, who }); if (type === "dog") state.dog = true; else state.company = { until: 1e9, who }; if (!has("asking")) stage.company.answered({ type }, true); }
      if (has("with")) for (let i = 1; i < 90; i++) stage.company.move(i / 12, { t: state.t, seat: seat(), round, slide, from: "seat" });
      if (has("speaker")) { box.out = box.on = true; showDeck(); box.loud = Math.round(number("speaker", 1, 0, 3)); stage.seats.box.show(true, true); stage.seats.box.update(0); drawBag(); }
      if (has("back")) { look1("back", true); back = 1; }
      if (params.get("view") === "up") goUp();
      if (params.get("view") === "foot") { getUp(); standAt({ x: has("x") && has("y") ? number("x", foot.x, 1, world.w - 1) : foot.x, y: has("x") && has("y") ? number("y", foot.y, 1, world.h - 1) : foot.y, yaw: number("yaw", foot.yaw, -360, 360), pitch: number("pitch", -6, -75, 60) }); }
      const at = number("shop", -1, -1, world.shops?.length ?? 0), counter = params.get("view") === "counter" ? counters.find(({ shop }) => world.shops.indexOf(shop) === at) ?? counters.find(({ shop }) => shop.room === "chicken") ?? counters[0] : null;
      if (counter) {
        getUp();
        beIn(counter, { yaw: counter.faces + number("yaw", 0, -180, 180), pitch: number("pitch", -8, -75, 60) });
        if (has("ask")) { counter.ask(oneOf(params, "ask", COUNTERS[counter.shop.room]) ?? stock(counter)[0], () => {}); for (let t = 0; t < number("asked", 4.5, 0, 60); t += 1 / 30) { counter.turn(1 / 30, foot); counter.move(1 / 30, counter.eye, foot); } }
        if (has("sat") && counter.seats.length) { const { bearing, pitch } = counter.sits(number("sat", 0, 0, counter.seats.length - 1)); Object.assign(foot, { yaw: counter.faces + bearing + number("yaw", 0, -180, 180), pitch: number("pitch", pitch, -75, 60) }); flight.to = footed(); for (let i = 0; i < 40; i++) counter.move(1 / 30, counter.eye, foot); }
      }
      if (params.get("view") === "end") { round.goHome(); finish(); }
    },
    resize: (w, h, dpr) => stage.resize(w, h, dpr),
    /** All that it takes to be back here at once in another scene of the same afternoon: `left` to begin that with, and the rest for `goOn`. */
    here() {
      letGo();
      if (foot?.over) comeOver();
      const { in: inside } = foot ?? {}, { seat, end, side } = plan;
      return {
        left: state.phase === "sitting" ? { round: structuredClone(round.keep()), ...besides(), tune: undefined, worth: taken ?? undefined, says: said } : null, seated: { seat, end, side },
        over: mode === "end" ? { state, replay } : null, look: { ...look }, above: mode === "up" ? { ...over } : null, plays: box.out && box.on,
        foot: foot && { x: foot.x, y: foot.y, yaw: foot.yaw, pitch: foot.pitch, inside: inside ? { n: counters.indexOf(inside), sat: inside.sat, mine: inside.mine } : null, bought: [...bought] },
      };
    },
    /** Is back where `here` was, once this has started, or in the middle of the look back at an afternoon that is over. */
    goOn({ over: ended, look: looks, above: high, plays, foot: was }) {
      if (ended) { const { warm, after, ...rest } = ended.state; Object.assign(state, rest); scored = true; return finish(ended.replay); }
      const words = said;
      Object.assign(look, looks);
      if (plays && box.out) { box.on = true; stand(); tunes.play(box.loud); box.title = tunes.title; }
      if (was) {
        getUp();
        for (const kind of was.bought) bought.add(kind);
        if (was.inside) {
          const counter = counters[was.inside.n];
          beIn(counter, was);
          for (const { kind, left } of was.inside.mine.toReversed()) counter.stand(kind, left);
          if (was.inside.sat !== null) { counter.sits(was.inside.sat); flight.to = footed(); }
        } else standAt(was);
      }
      const { then = () => {} } = flight ?? {}, arrive = () => { then(); if (high) { goUp(); Object.assign(over, high); flight.seconds = 0.01; flight.to = above(); } say(words); };
      if (flight) flight.then = arrive; else arrive();
    },
    /** Opens the clock on the bench. */
    clock,
    /** Shows one minute from above while an afternoon is being chosen, or with null all of them in turn again. */
    hold(t) { if (!hover) return; if (t === null && hover.held !== null) hover.t = Math.max(afternoon.start, hover.held); hover.held = t; if (t !== null) stage.morning(t); },
    dispose() { $("goods").replaceChildren(); letGo(); stay(); unlock(); dial.away(); store(); stop.abort(); tunes?.pause(); sound?.party.set(false); sound?.near({}); print.classList.remove("handy"); for (const id of ["deck", "bag", "note", "steady", "tag-gift", "tag-empty", "tag-thing", "tag-end", "tag-dog", "tag-twig", "tag-bird", "tag-foot", "tag-you", "outside", "round", "ways", "compass"]) $(id).hidden = true; $("near").textContent = ""; stage.dispose(); onLeave(); },
  };
}
