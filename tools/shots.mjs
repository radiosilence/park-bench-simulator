// Photographs exact moments: node tools/shots.mjs <folder> name='seat=26&t=16:30&bare' ... ; each query is a page address.
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";

// With no queries it takes the reference set.
const REFERENCE = [
  "lake=seat=26&end=0&t=15:44&thing=tea&done=0.3&yaw=19&pitch=-18&fov=74&bare",
  "look-back=seat=8&t=15:50&thing=tea&done=0.8&pitch=-22&back",
  "above=seat=8&t=15:34&thing=tea&view=up",
  "replay=seat=8&t=18:00&view=end",
  ...["17:46", "18:00", "18:07", "18:14"].map((t) => `wall-${t.replace(":", "")}=seat=42&yaw=-24&pitch=9&fov=30&t=${t}&bare`),
  ...["15:47", "15:52", "15:58", "16:04"].map((t) => `shoes-${t.replace(":", "")}=seat=8&end=0&pitch=-30&fov=52&t=${t}&bare`),
];

const [folder = "shots", ...asked] = process.argv.slice(2), wanted = asked.length ? asked : REFERENCE;
mkdirSync(folder, { recursive: true });
const [width, height, dpr] = (process.env.SIZE ?? "1440x900x1").split("x").map(Number);
const port = 8800 + (process.pid % 900), server = await serve(port), chrome = await openChrome({ width, height, dpr });
try {
  for (const shot of wanted) {
    const cut = shot.indexOf("="), name = shot.slice(0, cut), query = shot.slice(cut + 1);
    await chrome.go(`http://127.0.0.1:${port}/?still&${query}`, "window.game?.frames > 4");
    if (/view=/.test(query)) await new Promise((r) => setTimeout(r, 3500));
    if (process.env.RUN) await chrome.evaluate(process.env.RUN), await new Promise((r) => setTimeout(r, 400));
    await chrome.shot(`${folder}/${name}.png`);
  }
  if (chrome.messages.length) console.error([...new Set(chrome.messages)].join("\n"));
} finally {
  await chrome.close();
  server.close();
  server.closeAllConnections();
}
