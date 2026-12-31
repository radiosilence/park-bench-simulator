import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openChrome, BINARY } from "../tools/chrome.mjs";
import { serve } from "../tools/serve.mjs";
import { loadPlace } from "./load.mjs";
import { along, linesOf } from "../site/src/sim/strollers.js";

/**
 * How many pixels that touch one another may change at once, of the 400,000 of a picture 800 wide, without the eye having caused it: a patch 20 pixels square.
 * A person is as large as that at 25 metres. Before there was a limit, shadows and trees changed 3,783 at once.
 */
const LIMIT = 400;
const PORT = 10100 + (process.pid % 900), skip = !fs.existsSync(BINARY) && "no Chrome here", world = loadPlace("catford"), lines = linesOf(world), street = lines.reduce((a, b) => (b.long > a.long ? b : a));
let server, chrome;
before(async () => { if (skip) return; server = await serve(PORT); chrome = await openChrome({ width: 900, height: 600 }); });
after(async () => { await chrome?.close(); server?.close(); });

/** The way along the west footway of the high street, or another line, from so many metres on to so many. */
const part = (from, to, line = street) => Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, i) => { const { x, y } = along(line, from + i * 2); return [x, y]; });
/** The pavement past the front of the pub, and how far along it that is. */
const pub = world.shops.find((s) => s.room === "pub")?.door, past = pub && lines.flatMap((line) => Array.from({ length: Math.floor(line.long) }, (_, u) => { const { x, y } = along(line, u); return { line, u, far: Math.hypot(x - pub.x, y - pub.y) }; })).reduce((a, b) => (b.far < a.far ? b : a));
const round = pub ? [{ p: part(Math.max(0, past.u - 45), Math.min(past.line.long, past.u + 25), past.line), speed: 2.5 }] : [];
const file = fs.readFileSync(new URL("./steady.page.mjs", import.meta.url), "utf8");
async function ask(query, what, how) {
  const { x, y } = along(street, 100);
  await chrome.go(`http://127.0.0.1:${PORT}/?place=catford&d=2026-12-30&bare&view=foot&seat=51&x=${x}&y=${y}&yaw=0&${query}`, "window.game?.frames > 5");
  return JSON.parse(await chrome.evaluate(`import(URL.createObjectURL(new Blob([${JSON.stringify(file)}], { type: "text/javascript" }))).then((m) => m.${what}(${JSON.stringify(how)}))`));
}
const said = ({ worst }) => worst.slice(0, 4).map(({ n, x, y, leg, where }) => `${n} pixels round ${where} of the picture from ${x}, ${y} on way ${leg}`).join("; ");

for (const [name, query, legs] of [
  ["by day, ahead, aside and turning", "t=13:45&sky=fair", [{ p: part(560, 640), speed: 3 }, { p: part(80, 120), back: true, speed: 1.5 }, { p: part(300, 360), look: -70, speed: 3 }, { p: part(430, 480), turn: 80, speed: 2.5 }]],
  ["past the pub, by day", "t=13:45&sky=fair", [...round, { p: part(5, 60), look: 40, speed: 2.5 }]],
  ["past the pub, at night", "t=21:00&sky=clear", round],
  ["at night", "t=21:00&sky=clear", [{ p: part(560, 620), speed: 3 }, { p: part(320, 370), back: true, speed: 2.5, turn: 60 }, { p: part(206, 236), speed: 3 }, { p: part(784, 806), speed: 3 }]],
  ["in rain", "t=13:45&sky=rain", [{ p: part(560, 620), speed: 3 }, { p: part(120, 170), back: true, speed: 2.5, look: 60 }]],
]) test(`nothing appears, vanishes or changes shape on a walk along the high street ${name}`, { skip, timeout: 120000 }, async (t) => {
  const got = await ask(query, "steady", { legs, dt: 1 / 30 });
  t.diagnostic(`${got.steps} steps, ${got.ms.average.toFixed(1)} ms a frame, ${got.ms.longest.toFixed(1)} the longest, ${got.heap} MB; ${said(got)}`);
  assert.ok(got.worst[0].n <= LIMIT, said(got));
});

test("nothing is changed for something else on the way from above to a bench and up again", { skip, timeout: 90000 }, async (t) => {
  const seats = [51, 88].filter((i) => world.seats[i]), legs = seats.flatMap((seat) => [{ seat }, { seat, up: true }]);
  for (const query of ["t=13:45&sky=fair", "t=21:00&sky=clear"]) {
    const got = await ask(query, "steady", { legs, dt: 1 / 60, dots: 5 }); // the crowns open and close dot by dot
    t.diagnostic(`${query}: ${got.steps} steps, ${got.ms.longest.toFixed(1)} ms the longest; ${said(got)}`);
    assert.ok(got.worst[0].n <= LIMIT, `${query}: ${said(got)}`);
  }
});

for (const [name, cases] of [
  ["by day", [["t=13:45&sky=fair", { p: part(60, 420), turn: 70 }], ["t=17:30&sky=fair", { p: part(420, 760), back: true, turn: 70 }]]],
  ["with a van that brings things to a shop", [["t=09:53&sky=fair", { p: part(480, 660), back: true, turn: 70 }]]],
  ["with the lorry of the morning, or at the pub of an evening", [["t=05:12&sky=fair", { p: part(420, 700), turn: 70 }], ...(pub ? [["t=20:00&sky=clear", { p: part(Math.max(0, past.u - 130), Math.min(past.line.long, past.u + 60), past.line), turn: 50 }]] : [])]],
]) test(`nobody and no vehicle comes from nowhere, or goes there, in plain sight, ${name}`, { skip, timeout: 120000 }, async (t) => {
  for (const [query, how] of cases) {
    const { steps, most, odd } = await ask(query, "comings", how);
    t.diagnostic(`${query}: ${steps} steps, ${most} about at once`);
    assert.ok(most > 8, "there are people and cars about");
    assert.deepEqual(odd, []);
  }
});
