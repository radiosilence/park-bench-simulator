// Lays out what is published: node tools/publish.mjs <folder>
// GitHub Pages lets a browser keep each file for ten minutes, so files at fixed addresses can meet others of another
// version. Every version's files therefore stand in a folder named after its commit, and the page names its own folder.
// The last few versions stay up for pages that were kept, and the plain addresses still answer for older ones.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const KEPT = 5, root = path.join(import.meta.dirname, ".."), out = path.resolve(process.argv[2] ?? "public");
const git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 2 ** 28 });
const versions = git("log", `-${KEPT}`, "--format=%h", "--abbrev=12", "--", "site").toString().trim().split("\n");
if (fs.existsSync(out)) throw new Error(`${out} is there already`);

const lay = (commit, to) => { fs.mkdirSync(to, { recursive: true }); execFileSync("tar", ["-x", "-C", to, "--strip-components=1"], { input: git("archive", commit, "site") }); };
lay(versions[0], out);
for (const v of versions) lay(v, path.join(out, "v", v));

const page = path.join(out, "index.html"), html = fs.readFileSync(page, "utf8"), first = '<meta charset="utf-8">\n';
if (html.split(first).length !== 2) throw new Error("index.html has no place for the folder's name");
fs.writeFileSync(page, html.replace(first, `${first}<base href="v/${versions[0]}/">\n`));
console.log(`${versions[0]}, with ${versions.slice(1).join(", ")} kept`);
