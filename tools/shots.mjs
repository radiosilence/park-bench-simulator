// Photographs exact moments: node tools/shots.mjs <folder> name='seat=26&t=16:30&bare' ... ; each query is a page address.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";

const [folder, ...wanted] = process.argv.slice(2);
if (!wanted.length) { console.error("usage: shots.mjs <folder> name='query' ..."); process.exit(1); }
mkdirSync(folder, { recursive: true });
const [width, height, dpr] = (process.env.SIZE ?? "1440x900x1").split("x").map(Number);
const port = 8800 + (process.pid % 900), server = await serve(port), chrome = await openChrome({ width, height, dpr });
try {
  for (const shot of wanted) {
    const cut = shot.indexOf("="), name = shot.slice(0, cut), query = shot.slice(cut + 1);
    await chrome.go(`http://127.0.0.1:${port}/?still&${query}`, "window.game?.frames > 4");
    if (/view=/.test(query)) await new Promise((r) => setTimeout(r, 3500));
    await chrome.shot(`${folder}/${name}.png`);
  }
  if (chrome.messages.length) console.error([...new Set(chrome.messages)].join("\n"));
} finally {
  await chrome.close();
  server.close();
}
