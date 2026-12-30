// Feeds the birds for several afternoons in a row, to see how long it takes to be known.
//   node tools/feeder.mjs [people] [afternoons] [place]
import { createFlock } from "../site/src/sim/flock.js";

const people = +(process.argv[2] ?? 12), days = +(process.argv[3] ?? 8), place = process.argv[4] ?? "park";
const SEATS = 6, SIT = 60, R = 1 / 12;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const land = { height: () => 0, free: (x, y) => Math.hypot(x, y) > 0.6, perches: Array.from({ length: 14 }, (_, i) => ({ x: i * 2 - 14, y: 14 + (i * 7) % 9, z: 5 + (i % 4) })) };

/** Each throws a nut every so many seconds: `careful` ones at the edge of what the shyest crow there dares. */
const FEEDERS = {
  careful: { every: 6, at: (f) => { const b = f.birds.filter((b) => b.kind === "crow" && b.at !== "air").sort((p, q) => f.trust(p.id) - f.trust(q.id))[0]; return b ? f.comfort(b) * 1.08 : 5.5; } },
  casual: { every: 13, at: () => 2 + rnd() * 5 },
  "at their feet": { every: 8, at: () => 1.6 },
};
for (const [name, how] of Object.entries(FEEDERS)) {
  const rows = Array.from({ length: days }, () => ({ friends: [], met: [], gifts: [], first: [], events: {} })), army = [];
  for (let p = 0; p < people; p++) {
    const saved = {};
    let when = null;
    for (let d = 0; d < days; d++) {
      const f = createFlock({ place, saved, seed: p * 100 + d }), from = { x: 0.4, y: 0, z: 1 };
      let clock = 0;
      for (let s = 0; s < SEATS; s++) {
        f.settle({ x: 0, y: s * 0.2, z: 0, yaw: 0, end: 1, back: true }, land);
        for (let k = 0, last = 0; k < SIT / R; k++) {
          clock += R;
          f.step(R, { minute: 930 + clock * 0.45 });
          if ((k - last) * R > how.every && f.food.length < 5) { last = k; const far = Math.min(9, how.at(f)), a = (rnd() - 0.5) * 1.2; f.toss(rnd() < 0.2 ? "crumb" : rnd() < 0.15 ? "walnut" : "peanut", Math.sin(a) * far, Math.cos(a) * far, from); }
          if (f.gifts.length && rnd() < 0.02) f.take();
        }
      }
      const row = rows[d];
      row.friends.push(f.friends().length); row.met.push(Object.keys(saved.known).length); row.gifts.push(saved.tin.length);
      for (const e of f.events) row.events[e.type] = (row.events[e.type] ?? 0) + 1 / people;
      if (f.army && when === null) when = d + 1;
    }
    army.push(when);
  }
  console.log(`\n${name}: afternoon, crow friends, birds known, presents kept`);
  rows.forEach((r, d) => console.log(`${String(d + 1).padStart(3)} ${mean(r.friends).toFixed(1).padStart(6)} ${mean(r.met).toFixed(1).padStart(6)} ${mean(r.gifts).toFixed(1).padStart(6)}   ${Object.entries(r.events).filter(([k]) => !["flap", "peck", "landed", "dropped"].includes(k)).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(", ")}`));
  console.log(`an army on afternoon ${army.map((a) => a ?? "-").join(" ")}`);
}
