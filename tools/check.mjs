// Holds the drawing to the calculation, seat by seat, in a real browser: node tools/check.mjs [place] [date]
// It looks from three hours before sunset until sunset, or between two hours of the clock: HOURS=6-15.
// Of a place with many seats it takes every other one; FROM=1 takes the ones between. SEATS=3,4 prints those seats in full.
//   1. the shade texture against lightAt, at the sitter's heart and on the ground around the seat;
//   2. the drawn scene against lightAt: looking from the sitter's heart straight at the sun, is there sky or something in the way?
//   3. the glide: how far the shade's edge moves between one frame and the next.
import { serve } from "./serve.mjs";
import { openChrome } from "./chrome.mjs";

const place = process.argv[2] ?? "park", date = process.argv[3] ?? "2026-10-01", port = 8800 + (process.pid % 900);
const server = await serve(port), chrome = await openChrome({ width: 900, height: 600 });

const inPage = async (from, hours) => {
  const { lightAt, SUN, SHADE, DAPPLE } = await import("./sim/shade.js".replace("./", new URL("src/", location.href).href));
  const { sitterAt } = await import(new URL("src/sim/afternoon.js", location.href).href);
  const { heightAt } = await import(new URL("src/sim/world.js", location.href).href);
  const THREE = await import("three");
  const { stage, world, afternoon } = window.game, { renderer, camera, shade } = stage, { day } = afternoon;
  renderer.setAnimationLoop(null);
  stage.seats.group.visible = false;
  for (const unscanned of [stage.town?.group, stage.greens, stage.railings?.group]) if (unscanned) unscanned.visible = false;
  const texture = { heart: [0, 0], ground: [0, 0] }, seats = [], size = 48, target = new THREE.WebGLRenderTarget(size, size), pixels = new Uint8Array(size * size * 4);
  const sky = stage.scene.children.find((c) => c.renderOrder === 10);
  const names = ["shade", "dapple", "sun"], times = [];
  if (hours) { stage.morning(0); while (stage.settling) stage.draw(0); }
  const [first, last] = hours ? hours.map((h) => h * 60) : [afternoon.start, afternoon.sunset];
  for (let t = Math.ceil(Math.max(first, afternoon.sunrise + 5) / 10) * 10; t < Math.min(last, afternoon.sunset - 5); t += 10) times.push(t);
  const { lightFrom } = { lightFrom: ([r, g, b], z) => (r > z ? SHADE : g + (b - g) * z > 0 ? DAPPLE : SUN) };
  renderer.setClearColor(0, 0);

  // A place with many seats is sampled, to keep this near a minute.
  const every = Math.ceil(world.seats.length / 55);
  for (const [i, seat] of world.seats.entries()) {
    if (i % every !== from % every) continue;
    stage.settle(seat);
    const seen = [];
    for (const t of times) {
      const sun = day.at(t);
      stage.light(t, t + 1, 0);
      // The texture is read at its own texel centres, where it owes the same answer as the simulation.
      const s = 512 / 96, snap = (v) => (Math.floor(v * s) + 0.5) / s;
      const spots = [[0, 0, 1], [2.3, 0.7, 0], [-1.9, 2.6, 0], [0.4, -3.1, 0]];
      for (const [dx, dy, z] of spots) {
        const x = snap(seat.x + dx), y = snap(seat.y + dy), [now] = await shade.read(x, y), tally = z ? texture.heart : texture.ground;
        tally[1]++;
        if (lightFrom(now, z) === lightAt(world, x, y, sun, z)) tally[0]++;
      }
      const p = sitterAt(seat, 1), truth = afternoon.at(i, 1, t, 0);
      camera.position.set(p.x, heightAt(world, p.x, p.y, 0) + 1, -p.y);
      camera.lookAt(p.x + sun.x * 50, camera.position.y + sun.rise * 50, -(p.y + sun.y * 50));
      camera.fov = 4; camera.aspect = 1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      sky.visible = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(stage.scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      renderer.setRenderTarget(null);
      let open = 0;
      for (let k = 3; k < pixels.length; k += 4) if (pixels[k] < 128) open++;
      seen.push([names[truth], open / (size * size)]);
    }
    seats.push([i, seen]);
  }

  if (world.place !== "park") return { texture, seats, line: [], times: times.length };
  // Follow the edge along a line across the path at the first seat, ten frames to the minute.
  const line = [], seat = world.seats[8], a = (seat.f * Math.PI) / 180;
  stage.settle(seat);
  for (let f = 0; f < 200; f++) {
    const t = afternoon.start + 4 + f / 10, m = Math.floor(t + 1e-9);
    stage.light(m, m + 1, t - m);
    let edge = null, before = null;
    for (let r = -1; r < 6; r += 0.1875) {
      const x = seat.x + Math.sin(a) * r, y = seat.y + Math.cos(a) * r, [p, q] = await shade.read(x, y), k = t - m;
      const v = Math.max(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k);
      if (before !== null && before > 0 && v <= 0) { edge = r - 0.1875 * (v / (v - before)); break; }
      before = v;
    }
    line.push(edge);
  }
  return { texture, seats, line, times: times.length };
};

try {
  await chrome.go(`http://127.0.0.1:${port}/?still&place=${place}&d=${date}&t=15:40`, "window.game?.frames > 1");
  const { texture, seats, line } = await chrome.evaluate(`(${inPage})(${+(process.env.FROM ?? 0)}, ${JSON.stringify(process.env.HOURS?.split("-").map(Number) ?? null)})`);
  const percent = ([a, b]) => `${a} of ${b} (${((100 * a) / b).toFixed(1)}%)`;
  console.log(`Shade texture agrees with the simulation at the heart ${percent(texture.heart)}, on the ground ${percent(texture.ground)}`);
  const all = seats.flatMap(([, s]) => s), share = (light, test) => { const of = all.filter(([l]) => l === light); return [of.filter(([, open]) => test(open)).length, of.length]; };
  console.log("Looking at the sun from each seat, as drawn:");
  console.log(`  in calculated sun, at least half of it is open sky:   ${percent(share("sun", (o) => o >= 0.5))}`);
  console.log(`  in calculated shade, at most half of it is open sky:  ${percent(share("shade", (o) => o <= 0.5))}`);
  console.log(`  in calculated dapple, at most half of it is open sky: ${percent(share("dapple", (o) => o <= 0.5))}`);
  const wrong = seats.map(([i, s]) => [i, s.filter(([l, o]) => (l === "sun" ? o < 0.5 : o > 0.5)).length, s.length]).filter(([, n]) => n);
  console.log(`  seats that contradict it more than a fifth of the time: ${wrong.filter(([, n, of]) => n > of / 5).map(([i, n, of]) => `${i} (${n}/${of})`).join(", ") || "none"}`);
  for (const [i, s] of seats) if (process.env.SEATS?.split(",").includes(String(i))) console.log(i, s.map(([l, o]) => `${l} ${o.toFixed(2)}`).join(", "));
  const steps = line.slice(1).map((v, i) => (v === null || line[i] === null ? null : Math.abs(v - line[i]))).filter((v) => v !== null).sort((a, b) => a - b);
  if (line.length) console.log(`Edge of the shade at seat 8 over 20 minutes: ${line[0]?.toFixed(2)} m to ${line.at(-1)?.toFixed(2)} m, by ${(steps[steps.length >> 1] * 100).toFixed(1)} cm a frame, at most ${(steps.at(-1) * 100).toFixed(1)} cm (ten frames a minute)`);
  if (chrome.messages.length) console.log([...new Set(chrome.messages)].join("\n"));
} finally {
  await chrome.close();
  server.close();
  server.closeAllConnections();
}
