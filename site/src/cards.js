import { paintWord } from "./draw/letters.js";
import { SUN, DAPPLE } from "./sim/shade.js";
import { HELD, CLOUD, RAIN, DARK, LAMP } from "./sim/things.js";
import { CARD } from "./skywords.js";
import { CARD as NIGHT, DOZED_CARD } from "./nightwords.js";
import { PLACES, saysOf } from "./afternoons.js";
import { cardLine } from "./birdwords.js";
import { isDate } from "./sim/sun.js";
import { clockWords, dateWords, spokenTime, seatWords, listed, tallyWords, MET } from "./words.js";

const W = 1500, H = 1000, INK = "#24384c", PAPER = "#fbf7ec", SOFT = "#6d7b86";
export const CREDIT = "© OpenStreetMap contributors, ODbL. Contains public sector information licensed under the Open Government Licence v3.0: LIDAR © Environment Agency.";
const LIGHT = (s) => (s === "walk" ? "#e2d8c0" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#9fb06a" : s === HELD ? "#d98a5b" : s === CLOUD ? "#b7c1c4" : s === RAIN ? "#6d92b0" : s === LAMP ? "#c98f3c" : s === DARK ? "#182432" : "#3d5672");
const face = (size, weight = 500) => `${weight} ${size}px Cabin, sans-serif`;

/** What was drunk and smoked, for the bottom of the card. */
export const tallyOf = ({ units, cans, rollups }) => ({ units, cans, rollups });
const HOURS = ["", "An hour", "Two hours", "Three hours"];
const long = (n) => { const h = Math.floor(n / 60), m = n % 60, minutes = `${m} minute${m === 1 ? "" : "s"}`; return !h ? minutes : `${HOURS[h] ?? `${h} hours`}${m ? ` and ${minutes}` : ""}`; };
const joined = (words) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0]);
/** Whether the sun will be out again there before it sets. */
const more = (afternoon, { seat, t }) => { for (; t < afternoon.sunset - 1; t += 3) if (afternoon.shines(seat, t)) return true; return false; };
/** What somebody would write on the back of it: the longest sit, who came, what they did and how the light went. It can be written before the end. */
export function message({ state, afternoon, world, made = [] }) {
  const sat = Math.floor(state.longest), at = world.seats[state.longestAt ?? state.seat], bench = seatWords(world, at), dozed = state.finished.filter((f) => f.kind === "doze"), clock = (t) => spokenTime(afternoon.wall(t)), night = afternoon.dark(state.t), began = state.log[0].t, lines = [];
  lines.push(sat ? `${long(sat)} on the ${bench.replace(/^./, (c) => c.toLowerCase())}, without moving.` : "Sat down. Got up again. Lovely.");
  if (state.met.length) lines.push(`Shared it with ${joined([...new Set(state.met.map(({ type, who }) => MET[type][who % MET[type].length]))].slice(0, 4))}.`);
  if (state.finished.length) lines.push(`Got through: ${listed(state.finished)}.`);
  if (dozed.some((f) => afternoon.dark(f.t))) lines.push(DOZED_CARD);
  else if (dozed.length) lines.push("Slept on a bench in broad daylight and nobody rang the council.");
  if (cardLine(made)) lines.push(cardLine(made));
  if (state.log.some((e) => e.type === "cold" && e.wet)) lines.push(CARD.soaked);
  else if (!afternoon.sunny) lines.push(afternoon.kind === "wet" ? CARD.rain : CARD.still);
  if (night && afternoon.dark(began)) lines.push(NIGHT.dark);
  else if (state.stayed) lines.push("Had the very last of the sun, on the last bench it left.");
  else if (night) lines.push(afternoon.shines(state.seat, afternoon.sunset - 2) ? `Saw the sun off at ${clockWords(afternoon.sunset)}.` : CARD.sunset(clockWords(afternoon.sunset)));
  else lines.push(more(afternoon, state) ? `Went home at ${clockWords(state.t)} and left the rest of the sun for you.` : CARD.left(clockWords(state.t), afternoon.rains(state.t)));
  if (night && state.warm && state.after) lines.push(NIGHT.both(state.warm, state.after));
  if (state.over === "dawn") lines.push(NIGHT.dawn);
  else if (state.after) {
    // The light by the bench has to have gone out while it was being sat on.
    const shut = afternoon.litTill(state.seat), since = state.log.findLast((e) => e.type === "sit")?.t ?? began;
    lines.push(NIGHT.stayed(clock(state.t), Math.max(since, afternoon.sunset) < shut && shut < state.t - 5 ? clock(shut) : null));
  }
  lines.push("Wish you'd been here. There was room, if you'd budged up.");
  return { lines, to: ["Whoever's next", bench, PLACES[world.place]] };
}

function wrap(ctx, text, x, y, wide, step) {
  let line = "";
  for (const word of text.split(" ")) { if (line && ctx.measureText(`${line} ${word}`).width > wide) { ctx.fillText(line, x, y); y += step; line = word; } else line = line ? `${line} ${word}` : word; }
  ctx.fillText(line, x, y);
  return y + step;
}
function sheet() { const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H }), ctx = canvas.getContext("2d"); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); return [canvas, ctx]; }

export function paintFront({ place, date, t, picture }) {
  const [canvas, ctx] = sheet(), edge = 42, tall = 790, scale = Math.max((W - 2 * edge) / picture.width, tall / picture.height), w = (W - 2 * edge) / scale, h = tall / scale;
  ctx.drawImage(picture, (picture.width - w) / 2, (picture.height - h) * 0.4, w, h, edge, edge, W - 2 * edge, tall);
  ctx.fillStyle = INK;
  paintWord(ctx, PLACES[place], edge, 930, 62);
  ctx.textAlign = "right";
  ctx.font = face(30, 600);
  const says = saysOf(date, t);
  ctx.fillText(`${dateWords(says.date)}, ${clockWords(says.clock)}`, W - edge, 892);
  ctx.font = face(17);
  ctx.fillStyle = SOFT;
  ctx.textAlign = "left";
  ctx.fillText(CREDIT, edge, 976);
  return canvas;
}

export function paintBack({ place, date, warm, after, strip, back, tally }) {
  const [canvas, ctx] = sheet(), mid = 800;
  ctx.fillStyle = "#d9d3c2";
  ctx.fillRect(mid, 70, 2.5, H - 180);
  ctx.fillStyle = INK;
  ctx.font = face(38);
  let y = 130;
  for (const line of back.lines) y = wrap(ctx, line, 66, y, mid - 130, 50) + 22;
  if (tallyWords(tally)) { ctx.fillStyle = SOFT; ctx.font = face(28); ctx.fillText(tallyWords(tally), 66, H - 122); }
  back.to.forEach((line, i) => { ctx.font = face(36, i ? 500 : 600); ctx.fillStyle = INK; ctx.fillText(line, mid + 66, 590 + i * 92, W - mid - 130); ctx.fillStyle = "#d9d3c2"; ctx.fillRect(mid + 60, 608 + i * 92, W - mid - 120, 2.5); });

  // The stamp is the afternoon: its light, minute by minute from left to right, and what it was worth.
  const sx = 1205, sy = 72, sw = 232, sh = 286;
  ctx.save();
  ctx.fillStyle = "#fffdf6";
  ctx.shadowColor = "rgb(36 56 76 / 0.35)";
  ctx.shadowBlur = 5;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();
  ctx.fillStyle = PAPER;
  const hole = (x, y0) => { ctx.beginPath(); ctx.arc(x, y0, 6.2, 0, 7); ctx.fill(); };
  for (let i = 0; i <= 12; i++) { hole(sx + (i * sw) / 12, sy); hole(sx + (i * sw) / 12, sy + sh); }
  for (let i = 0; i <= 15; i++) { hole(sx, sy + (i * sh) / 15); hole(sx + sw, sy + (i * sh) / 15); }
  const ix = sx + 20, iy = sy + 20, iw = sw - 40, ih = sh - 40, step = iw / Math.max(1, strip.length);
  strip.forEach((s, i) => { ctx.fillStyle = LIGHT(s); ctx.fillRect(ix + i * step, iy, step + 0.7, ih); });
  ctx.fillStyle = INK;
  ctx.fillRect(ix, iy + ih - 82, iw, 82);
  ctx.fillStyle = PAPER;
  ctx.font = face(66, 700);
  ctx.textAlign = "center";
  ctx.fillText(String(warm + after), ix + iw / 2, iy + ih - 19);

  // The postmark goes round the place and the day.
  ctx.save();
  ctx.translate(1128, 230);
  ctx.rotate(-0.16);
  ctx.strokeStyle = ctx.fillStyle = "rgb(36 56 76 / 0.72)";
  ctx.lineWidth = 3.5;
  for (const r of [104, 68]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 108; x < 330; x += 6) ctx.lineTo(x, -52 + i * 25 + 6 * Math.sin(x * 0.06)); ctx.stroke(); }
  ctx.font = face(24, 700);
  const around = (text, from, turn) => { const wide = [...text].reduce((n, c) => n + ctx.measureText(c).width + 2.5, 0); let a = from - (turn * wide) / 2 / 86; for (const c of text) { const l = ctx.measureText(c).width + 2.5; a += (turn * l) / 2 / 86; ctx.save(); ctx.rotate(a); ctx.translate(0, turn > 0 ? -86 : 86); ctx.fillText(c, 0, 8); ctx.restore(); a += (turn * l) / 2 / 86; } };
  around(PLACES[place].toUpperCase(), 0, 1);
  around("SAT OUT", 0, -1);
  ctx.font = face(27, 700);
  ctx.fillText(`${date.d}.${date.m}`, 0, -4);
  ctx.fillText(String(date.y), 0, 26);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = SOFT;
  ctx.font = face(19);
  ctx.fillText("Park Bench Simulator. The shadows are the real ones.", 66, H - 66);
  ctx.font = face(17);
  ctx.fillText(CREDIT, 66, H - 38);
  return canvas;
}

/** The address of an afternoon, with its sky if that was not the day's own. */
export const linkTo = ({ place, date, sky }) => { const u = new URL(location.pathname, location.href); u.search = new URLSearchParams({ place, d: `${date.y}-${date.m}-${date.d}`, ...(sky && { sky }) }); return u.href; };
export const fileName = ({ place, date }) => `park-bench-${place}-${date.y}-${date.m}-${date.d}.jpg`;
const blobOf = (canvas) => new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.9));
export async function bothSides(card) {
  const front = await createImageBitmap(card.front), canvas = Object.assign(document.createElement("canvas"), { width: W, height: H * 2 + 40 }), ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e9e0ca";
  ctx.fillRect(0, 0, W, H * 2 + 40);
  ctx.drawImage(front, 0, 0);
  front.close();
  ctx.drawImage(paintBack(card), 0, H + 40);
  return blobOf(canvas);
}

// --- the shoebox: every postcard kept, on this device only
const strings = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === "string") : []), whole = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
/** A card as it was kept, with whatever has been lost of it left out, or null where there is no telling what it was. */
export function checkedCard(card) {
  const { id, place, date, front, warm, strip, back, tally } = card ?? {};
  if (!Number.isFinite(id) || !Object.hasOwn(PLACES, place) || !isDate(date) || !(front instanceof Blob)) return null;
  return { ...card, warm: whole(warm), after: whole(card.after), strip: Array.isArray(strip) ? strip : [], back: { lines: strings(back?.lines), to: strings(back?.to) }, tally: tally ? { units: whole(tally.units), cans: whole(tally.cans), rollups: whole(tally.rollups) } : undefined };
}
let memory = null; // cards of this visit, where the browser keeps nothing
const open = () => new Promise((done, fail) => { const r = indexedDB.open("park-bench-shoebox", 1); r.onupgradeneeded = () => r.result.createObjectStore("cards", { keyPath: "id" }); r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); });
async function ask(kind, work) {
  const db = await open();
  try { return await new Promise((done, fail) => { const t = db.transaction("cards", kind), r = work(t.objectStore("cards")); t.oncomplete = () => done(r.result); t.onerror = t.onabort = () => fail(t.error); }); } finally { db.close(); }
}
// The best picture of an afternoon under way is put aside with its front already printed, since the afternoon may be
// ended by a page that never comes back. There is another for the night after it, and the card has the one of whichever was
// the longer sit. Everything to do with it happens in the order it was asked for.
const ASIDE = ["aside", "aside night"], aside = [null, null];
let turn = Promise.resolve();
const inTurn = (work) => (turn = turn.then(work, work));
const printed = async ({ place, date, sky, t, seat, picture }) => { await document.fonts.load(face(38)); return { place, date, sky, t, seat, front: await blobOf(paintFront({ place, date, t, picture })) }; };
/** Puts a picture aside for the card, over the last one, or over the last one taken after dark if it is `night`. One that is not to be `kept` is forgotten with the page. */
export const putAside = (moment, kept) => inTurn(async () => {
  const half = moment.night ? 1 : 0, print = (aside[half] = await printed(moment));
  if (kept) try { await ask("readwrite", (s) => s.put({ ...print, id: ASIDE[half] })); } catch { /* A private window: it lasts as long as the page. */ }
});
/** Makes the card of an afternoon that is over out of the picture put aside for it, or out of the `spare` one. Gives nothing where there is neither. */
export const post = ({ place, date, sky, ...rest }, spare) => inTurn(async () => {
  let from = null;
  const same = (a) => a?.front instanceof Blob && a.place === place && a.sky === sky && ["y", "m", "d"].every((k) => a.date?.[k] === date[k]);
  const first = rest.after > rest.warm ? 1 : 0;
  for (const half of [first, 1 - first]) from ??= [same(aside[half]) ? aside[half] : await ask("readonly", (s) => s.get(ASIDE[half])).catch(() => null)].find(same) ?? null;
  from ??= spare ? await printed({ place, date, sky, ...spare }) : null;
  aside.fill(null);
  if (!from) return null;
  const card = { ...from, ...rest, id: Date.now() };
  try { await ask("readwrite", (s) => { for (const id of ASIDE) s.delete(id); return s.put(card); }); } catch { (memory ??= []).push(card); }
  return card;
});
export async function shoebox() { let cards = []; try { cards = await ask("readonly", (s) => s.getAll()); } catch { /* A private window: only this visit's cards. */ } return [...cards.map(checkedCard).filter(Boolean), ...(memory ?? [])].sort((a, b) => b.id - a.id); }
export async function bin(id) { memory = memory?.filter((c) => c.id !== id) ?? null; try { await ask("readwrite", (s) => s.delete(id)); } catch { /* It was never kept. */ } }
