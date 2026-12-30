import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { openChrome, BINARY } from "../tools/chrome.mjs";
import { serve } from "../tools/serve.mjs";
import { hands } from "./hands.mjs";

const PORT = 9341, skip = !fs.existsSync(BINARY) && "no Chrome here";
let server, chrome, h;
before(async () => { if (skip) return; server = await serve(PORT); chrome = await openChrome({ width: 1300, height: 820 }); h = hands(chrome); });
after(async () => { await chrome?.close(); server?.close(); });

test("the mouse reaches the picture from the bench and from above, every time round", { skip, timeout: 60000 }, async () => {
  await chrome.go(`http://127.0.0.1:${PORT}/?d=2026-10-01&seat=8&t=15:40`, "window.game?.frames > 5 && game.mode === 'seat'");
  assert.ok(await h.drag() > 5, "dragging looks around");

  await h.getUp();
  assert.ok(await h.drag() > 1, "dragging moves over the park");
  const signs = await h.signs(), sat = await h.seat();
  assert.deepEqual(signs.filter((s) => !s.clear).map((s) => s.seat), [], "nothing covers a sign");
  const sign = signs.find((s) => s.seat !== sat);
  await h.click(sign.x, sign.y);
  await h.seated();
  assert.equal(await h.seat(), sign.seat, "clicking a sign sits there");
  assert.ok(await h.drag() > 5, "dragging still looks around after sitting down again");

  await h.getUp();
  const bench = (await h.benches()).find((b) => b.seat !== sign.seat);
  await chrome.mouse.move(bench.x, bench.y);
  await h.until(`getComputedStyle(document.getElementById("print")).cursor === "pointer" && document.querySelector("#benches .chosen")?.dataset.seat === "${bench.seat}"`, 1000);
  await h.click(bench.x, bench.y);
  await h.seated();
  assert.equal(await h.seat(), bench.seat, "clicking the bench itself sits there");
  assert.ok(await h.drag() > 5);

  // The button is let go where the page cannot see it.
  const b = await h.box(), x = b.x + b.w / 2, y = b.y + b.h / 3;
  await chrome.mouse.down(x, y);
  await chrome.mouse.move(x - 40, y);
  await chrome.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x - 200, y, button: "none", buttons: 0 });
  await chrome.mouse.up(x - 200, y);
  assert.ok(await h.drag() > 5, "a lost release leaves nothing stuck");
  assert.deepEqual(chrome.messages, []);
});
