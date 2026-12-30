import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const types = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", gz: "application/gzip", svg: "image/svg+xml", png: "image/png" };
const root = path.join(import.meta.dirname, "../site");

export function serve(port = 8770) {
  const server = http.createServer((req, res) => {
    const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": types[file.split(".").pop()] ?? "application/octet-stream", "content-length": fs.statSync(file).size, "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
if (import.meta.main) { await serve(); console.log("http://localhost:8770"); }
