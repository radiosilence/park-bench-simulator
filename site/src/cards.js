import { paintWord } from "./draw/letters.js";
import { SUN, DAPPLE } from "./sim/shade.js";
import { HELD, CLOUD, RAIN } from "./sim/things.js";
import { CARD } from "./skywords.js";
import { PLACES } from "./afternoons.js";
import { cardLine } from "./birdwords.js";
import { isDate } from "./sim/sun.js";
import { clockWords, dateWords, seatWords, listed, tallyWords } from "./words.js";

const W = 1500, H = 1000, INK = "#24384c", PAPER = "#fbf7ec", SOFT = "#6d7b86";
export const CREDIT = "© OpenStreetMap contributors, ODbL. Contains public sector information licensed under the Open Government Licence v3.0: LIDAR © Environment Agency.";
const LIGHT = (s) => (s === "walk" ? "#e2d8c0" : s === SUN ? "#ffd23e" : s === DAPPLE ? "#9fb06a" : s === HELD ? "#d98a5b" : s === CLOUD ? "#b7c1c4" : s === RAIN ? "#6d92b0" : "#3d5672");
const face = (size, weight = 500) => `${weight} ${size}px Cabin, sans-serif`;

/** What was drunk and smoked, for the bottom of the card. */
export const tallyOf = ({ units, cans, rollups }) => ({ units, cans, rollups });
/** What somebody would write on the back of it. */
export function message({ round, afternoon, world, best, made = [] }) {
  const { state } = round, done = state.finished, cold = state.log.filter((e) => e.type === "cold"), went = cold.some((e) => !e.wet), first = done.find((f) => f.kind === "doze") ?? done.find((f) => f.kind === "chapter") ?? done.at(-1);
  const lines = [];
  if (!done.length) lines.push(state.warm ? `Sat still for ${state.longest >= 60 ? "ages" : "a bit"} and finished nothing. Lovely.` : "Sat down. Got up again. Lovely.");
  else lines.push(`Got through: ${listed(done)}.`);
  if (first?.kind === "doze") lines.push("Slept on a bench in broad daylight and nobody rang the council.");
  else if (cold.some((e) => e.wet)) lines.push(CARD.wet);
  else if (went) lines.push("The shade got me once, which is quicker than it looks.");
  else if (!afternoon.sunny) lines.push(afternoon.kind === "wet" ? CARD.dry : CARD.still);
  if (state.stayed) lines.push("Had the very last of the sun, on the last bench it left.");
  else if (best && state.warm >= best.warm * 0.9) lines.push("Couldn't have done it much better, though I'd never say so out loud.");
  if (cardLine(made)) lines.push(cardLine(made));
  lines.push("Wish you'd been here. There was room, if you'd budged up.");
  return { lines, to: ["Whoever's next", seatWords(world, world.seats[afternoon.last.seat]).replace(/^(\w)/, (c) => c.toUpperCase()), PLACES[world.place]] };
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
  ctx.drawImage(picture, (picture.width - w) / 2, (picture.height - h) * 0.6, w, h, edge, edge, W - 2 * edge, tall);
  ctx.fillStyle = INK;
  paintWord(ctx, PLACES[place], edge, 930, 62);
  ctx.textAlign = "right";
  ctx.font = face(30, 600);
  ctx.fillText(`${dateWords(date)}, ${clockWords(t)}`, W - edge, 892);
  ctx.font = face(17);
  ctx.fillStyle = SOFT;
  ctx.textAlign = "left";
  ctx.fillText(CREDIT, edge, 976);
  return canvas;
}

export function paintBack({ place, date, warm, strip, back, tally }) {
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
  ctx.fillText(String(warm), ix + iw / 2, iy + ih - 19);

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
  return { ...card, warm: whole(warm), strip: Array.isArray(strip) ? strip : [], back: { lines: strings(back?.lines), to: strings(back?.to) }, tally: tally ? { units: whole(tally.units), cans: whole(tally.cans), rollups: whole(tally.rollups) } : undefined };
}
let memory = null; // cards of this visit, where the browser keeps nothing
const open = () => new Promise((done, fail) => { const r = indexedDB.open("park-bench-shoebox", 1); r.onupgradeneeded = () => r.result.createObjectStore("cards", { keyPath: "id" }); r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); });
async function ask(kind, work) {
  const db = await open();
  try { return await new Promise((done, fail) => { const t = db.transaction("cards", kind), r = work(t.objectStore("cards")); t.oncomplete = () => done(r.result); t.onerror = t.onabort = () => fail(t.error); }); } finally { db.close(); }
}
export async function keep(moment) {
  await document.fonts.load(face(38));
  const { picture, ...rest } = moment, card = { ...rest, id: Date.now(), front: await blobOf(paintFront(moment)) };
  try { await ask("readwrite", (s) => s.put(card)); } catch { (memory ??= []).push(card); }
  return card;
}
export async function shoebox() { let cards = []; try { cards = await ask("readonly", (s) => s.getAll()); } catch { /* A private window: only this visit's cards. */ } return [...cards.map(checkedCard).filter(Boolean), ...(memory ?? [])].sort((a, b) => b.id - a.id); }
export async function bin(id) { memory = memory?.filter((c) => c.id !== id) ?? null; try { await ask("readwrite", (s) => s.delete(id)); } catch { /* It was never kept. */ } }
