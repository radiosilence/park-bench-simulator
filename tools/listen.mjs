// How loud each part of the sound is against the others: node tools/listen.mjs [words in the name ...]
// Every case of tools/listen.page.mjs is rendered by the browser faster than it would play, and nothing is heard.
import { readFileSync } from "node:fs";
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";
import { CASES } from "./listen.page.mjs";

const asked = process.argv.slice(2), names = Object.keys(CASES).filter((name) => !asked.length || asked.some((a) => name.includes(a)));
const port = 8800 + (process.pid % 900), server = await serve(port), chrome = await openChrome({ width: 400, height: 300 });
try {
  await chrome.go(`http://127.0.0.1:${port}/style.css`, "true");
  await chrome.evaluate(`import(URL.createObjectURL(new Blob([${JSON.stringify(readFileSync(new URL("./listen.page.mjs", import.meta.url), "utf8"))}], { type: "text/javascript" }))).then((m) => { window.listen = m.listen; })`);
  console.log(`${"".padEnd(36)} LUFS  most  peak   63  125  250  500   1k   2k   4k   8k   ms`);
  for (const name of names) {
    const { whole, most, peak, octaves, script } = await chrome.evaluate(`listen(${JSON.stringify(name)})`);
    console.log(`${name.padEnd(36)}${[whole, most, peak].map((v) => v.toFixed(0).padStart(5)).join(" ")}${octaves.map((v) => String(v).padStart(5)).join("")} ${script.toFixed(2).padStart(5)}`);
  }
  if (chrome.messages.length) console.error([...new Set(chrome.messages)].join("\n"));
} finally {
  await chrome.close();
  server.close();
  server.closeAllConnections();
}
