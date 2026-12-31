// Bus stops, traffic lights, crossings and the other things that stand at the kerb. Places are OpenStreetMap's, in metres of the
// scene, and first-hand photographs, December 2026, for the stops and crossings that are in them. What is on a post is drawn in
// site/src/draw/signals.js, stops.js and street.js, and who has the green in site/src/sim/signals.js.

/**
 * The stops: the kerb by the flag, and the way the bus looks there, clockwise from north. `cover` is a shelter, by its own middle
 * where a photograph has it, and `bin` a bin guessed to be beside it. A stop with neither is a post.
 */
export const STOPS = {
  W: { at: [726.9, 172.9], f: 10 }, A: { at: [837, 536.8], f: 25, cover: 1, bin: 1 }, B: { at: [931.5, 766.8], f: 6, cover: 1, bin: 1 },
  HF: { at: [942.4, 1044], f: 3, cover: [940.5, 1040.4, 94], bin: 1 }, HH: { at: [968.3, 1217.8], f: 10, cover: [964.15, 1217, 99.5], bin: 1 }, HJ: { at: [996.8, 1380.8], f: 10, cover: 1, bin: 1 },
  HP: { at: [1001, 1326.6], f: 189, cover: 1, bin: 1 }, HR: { at: [976.9, 1185.7], f: 188, cover: 1, bin: 1 }, HS: { at: [950.5, 977.6], f: 183, cover: 1, bin: 1 },
  G: { at: [905.3, 645.3], f: 208, cover: 1, bin: 1 }, D: { at: [752.6, 262.8], f: 191, cover: 1, bin: 1 },
  Z: { at: [732, 116.4], f: 178 }, Y: { at: [732.5, 146.2], f: 184 }, H: { at: [763, 360.7], f: 15 }, C: { at: [774.4, 366.2], f: 195 }, T: { at: [677.3, 261.1], f: 267 }, V: { at: [699.5, 262.1], f: 267 },
};
const BEHIND = 3.6, INSET = 1.7; // metres from the flag back to the middle of a shelter, and from the kerb to it

/**
 * The traffic lights. A line to stop at is [x, y, the way the traffic goes, the stage that lets it go, metres to its left kerb], and a walk [x, y, x, y, stage]
 * from kerb to kerb. A site with `asks` has one stage for the traffic and one for whoever pushes the button. The others go round theirs, which last `stages` seconds.
 * `count` is a clock that says how long is left to cross, and `both` a figure at either side of the way across and not at one.
 */
const SITES = [
  { name: "toucan", asks: 1, count: 1, both: 1, lines: [[945.1, 1001.7, 3, 0, 2.9], [949.3, 1008.5, 183, 0, 3.4]], walks: [[942.5, 1005, 952, 1005, 1]] },
  { name: "hospital west", asks: 1, lines: [[962, 1159.2, 8, 0, 4]], walks: [[959.2, 1162.2, 965, 1161.1, 1]] },
  { name: "hospital east", asks: 1, lines: [[971.9, 1168.6, 188, 0, 4.1]], walks: [[975.1, 1165.4, 969.2, 1166.5, 1]] },
  { name: "park west", asks: 1, lines: [[985.2, 1297.4, 7, 0, 4]], walks: [[982.5, 1301.3, 988.5, 1300.3, 1]] },
  { name: "park east", asks: 1, lines: [[995.5, 1309, 188, 0, 3.9]], walks: [[997.8, 1304.3, 992.3, 1305.3, 1]] },
  { name: "north", asks: 1, lines: [[1022.8, 1449.1, 32, 0, 3.8], [1033.5, 1453.1, 213, 0, 3.8]], walks: [[1023.4, 1454.6, 1033.3, 1448.1, 1]] },
  { name: "fork west", asks: 1, lines: [[856.2, 571.8, 25, 0, 4]], walks: [[854.6, 576.6, 860.3, 573.8, 1]] },
  { name: "fork east", asks: 1, lines: [[870, 581.3, 203, 0, 4.4]], walks: [[872.2, 576.6, 866.7, 579.4, 1]] },
  { name: "brownhill", stages: [34, 24], lines: [[777.4, 402.9, 15, 0, 2.7], [784, 424, 24, 0, 4], [791.9, 423.5, 195, 1, 1.7], [798.3, 428.9, 163, 1, 3.6]],
    walks: [[798.3, 420.8, 802.9, 423.8, 0], [788.6, 420.9, 793, 419.7, 0], [780.4, 429.1, 787.8, 426.8, 1], [795.6, 417.2, 795.3, 409.3, 1]] },
  { name: "catford road", stages: [30, 30], lines: [[749.9, 287.6, 7, 0, 3.5], [736.7, 257.5, 303, 0, 3.4], [761.8, 329, 193, 1, 2.9], [758.1, 297.5, 179, 1, 2.6], [725.3, 288.6, 56, 1, 3], [739.6, 290.5, 212, 1, 2.4], [728.3, 271.1, 227, 1, 3]],
    walks: [[727.3, 294.7, 733.6, 289.5, 0], [735.4, 288.1, 739.5, 285, 0], [757.5, 293.9, 762, 293.3, 0], [746.6, 291.9, 753.8, 290.7, 1], [735.7, 264.2, 730.6, 255.9, 1]] },
  { name: "sangley", stages: [40, 16], lines: [[733.8, 198.4, 11, 0, 3.9], [752.6, 197.6, 256, 0, 3.4], [743.4, 206.6, 200, 0, 2], [753.2, 204.9, 300, 1, 3.4]],
    walks: [[746.9, 202.1, 753.8, 211.2, 0], [731.1, 202.4, 737.7, 200.9, 1], [741.1, 203.4, 744.8, 202.6, 1], [746.9, 202.1, 751.4, 193.1, 1]] },
  // The one-way system to the east is OpenStreetMap's alone. Its lines are where the signals are mapped, and its stages a guess.
  { name: "plassy north", stages: [30, 22], lines: [[924.2, 389.4, 124, 0, 3.4], [930.4, 394.4, 100, 0, 1.7], [941.6, 386, 250, 1, 3.4]],
    walks: [[940.1, 381.8, 936.4, 387.7, 0], [927.4, 383.3, 931.7, 388.5, 1], [934.2, 395.7, 933.4, 391.6, 1]] },
  { name: "plassy south", stages: [44, 14], lines: [[915.6, 286.8, 190, 0, 3.4], [889.9, 267.4, 100, 1, 2]], walks: [[893.6, 264.6, 894.4, 268.8, 0], [911.2, 282.4, 918.2, 281.2, 1]] },
];
/** Crossings with stripes, where whoever is on foot goes first. */
const ZEBRAS = [{ a: [928, 730], b: [936.8, 728.7], wide: 3 }];

/** What else the map and the photographs have at the kerb. */
const THINGS = [
  // On the islands, to be passed on the left.
  { k: "keep", x: 947.35, y: 1009, f: 3 }, { k: "keep", x: 947.35, y: 1001.1, f: 183 }, { k: "keep", x: 747.6, y: 262.3, f: 10 }, { k: "keep", x: 760.6, y: 332.5, f: 193 }, { k: "keep", x: 778.9, y: 399.4, f: 200 },
  { k: "pillar", x: 719.6, y: 84.3, f: 90 }, { k: "pillar", x: 758.6, y: 264.7, f: 280 },
  { k: "bin", x: 768.6, y: 393, f: 15 }, { k: "bin", x: 949.9, y: 841.5, f: 0 }, { k: "bin", x: 950.6, y: 869.1, f: 0 },
  { k: "sign", x: 938.1, y: 389.9, f: 75, high: 2.75, no: 2.4 },
];
/** Telephone kiosks of glass, which turn their open side from the road. */
const KIOSKS = [[757.3, 258.2], [757, 256.3], [949.8, 846.2], [923.5, 794.5], [918.7, 770.5], [764.2, 378.3], [764, 377.5], [827, 453], [795.9, 462.4], [843.7, 496.3], [824.4, 522.2], [794.4, 383], [771.9, 341.1]];
/** Lamps south and east of what pipeline/rushey-green.overpassql asks for. */
const LAMPS = [[810, 192.3], [780.8, 190.9], [747.4, 191.9], [757.3, 208], [739.6, 165], [723.8, 168.5], [737.8, 192.9], [719.9, 132.9], [722.1, 96.4], [724.1, 66.5], [750.9, 326.3], [772.4, 328.9], [747.2, 294.1], [743.4, 273.7], [734.2, 265.7], [736.6, 236.8], [732.3, 210.8], [756, 248], [726.9, 282.7], [696.8, 258.2], [696.8, 277.8],
  [888.4, 157.1], [900.5, 170.5], [864.9, 175.5], [888.1, 179.5], [841.6, 184.4], [903.9, 191.8], [896.2, 206.7], [909.2, 220.7], [905.1, 249.4], [917.7, 264.8], [910.4, 277.8], [923.8, 299], [920.9, 329.9], [932.2, 344.4], [927.5, 375.5], [915.1, 387.6], [854.6, 395.6], [940.8, 396.2], [885.9, 406.3]];
/** Hoops for bicycles: the middle of the row, how many there are, and the way that each one runs. */
const HOOPS = [[737.8, 153.6, 4, 93], [740.7, 169.2, 4, 93], [757.7, 252.2, 4, 101], [747.6, 316, 5, 105], [751, 329.8, 5, 105], [789, 369.7, 5, 105], [752, 383.7, 5, 105], [834.4, 468.9, 2, 117], [846.6, 499.2, 2, 115], [848.7, 568.5, 3, 115], [862.5, 593.5, 3, 117], [892, 616.3, 1, 117], [927.2, 776.4, 4, 96], [950.3, 852.1, 5, 92], [958.6, 1260.2, 6, 99], [1000.8, 1424.6, 4, 105]];
/** The side roads: where each meets the high street, a point further along it, and for one way whether it comes "out" here or goes "in". */
const TURNINGS = [
  ["RINGSTEAD ROAD", 820.2, 490.7, 829.5, 487.5], ["HONLEY ROAD", 880.2, 607.5, 887.8, 607.3], ["WILDFELL ROAD", 880.2, 607.5, 869, 608.5, "in"], ["PATROL PLACE", 905.4, 655.9, 897.5, 656.3], ["ROSENTHAL ROAD", 929.8, 719.5, 938.1, 718.6, "out"],
  ["BRADGATE ROAD", 933.7, 737.9, 926.5, 738.2], ["DAVENPORT ROAD", 940.9, 816.4, 948.2, 816.1], ["HAWSTEAD ROAD", 941.1, 820.2, 932.6, 819.8], ["GEORGE LANE", 943.2, 909.2, 950.7, 909.3], ["FELDAY ROAD", 944, 935.9, 937.4, 935.9, "out"], ["ROXLEY ROAD", 944.7, 959.8, 956.3, 959.5, "out"],
  ["MOUNT PLEASANT ROAD", 948.5, 1027.7, 956.6, 1027.6, "out"], ["ALBACORE CRESCENT", 951.2, 1063.2, 944.7, 1063.7], ["LEWISHAM PARK", 963.7, 1145.5, 971.6, 1143.4, "out"], ["ENGLEHEART ROAD", 900.8, 206.2, 908.7, 204.7, "in"],
];

const round = (v) => Math.round(v * 100) / 100, turn = (f) => ((round(f) % 360) + 360) % 360, way = (f) => [Math.sin((f * Math.PI) / 180), Math.cos((f * Math.PI) / 180)], bearing = ([ax, ay], [bx, by]) => turn((Math.atan2(bx - ax, by - ay) * 180) / Math.PI);
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
const reach = ([x, y], p) => Math.min(...p.slice(1).map(([bx, by], i) => { const [ax, ay] = p[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

/**
 * The posts of a site: one at either side of the way across at each end, and one by each line that has none near it. `cars` are the heads for the traffic as
 * [the way they look, stage], `men` the figures for whoever crosses, and `asks` the way each box with a button looks.
 */
function posts({ lines, walks, both }) {
  const all = [], put = (x, y) => { let one = all.find((p) => Math.hypot(p.x - x, p.y - y) < 1.3); if (!one) all.push((one = { x: round(x), y: round(y), cars: [], men: [], asks: [] })); return one; };
  for (const [ax, ay, bx, by, stage] of walks) for (const [p, q] of [[[ax, ay], [bx, by]], [[bx, by], [ax, ay]]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], spots = [1, -1].map((s) => put(p[0] - u[0] * 0.45 + u[1] * s * 1.85, p[1] - u[1] * 0.45 - u[0] * s * 1.85));
    for (const one of both ? spots : spots.slice(0, 1)) { one.men.push([bearing(p, q), stage]); one.asks.push(bearing(q, p)); }
  }
  for (const [x, y, f, stage, left] of lines) {
    const [e, n] = way(f), seen = (p) => ({ p, on: (p.x - x) * e + (p.y - y) * n, off: -(p.x - x) * n + (p.y - y) * e }), found = all.map(seen);
    const first = found.filter(({ on, off }) => on > -0.5 && on < 5.5 && off > left - 0.4 && off < left + 2).sort((a, b) => a.on - b.on)[0]?.p ?? put(x + e * 0.9 - n * (left + 0.55), y + n * 0.9 + e * (left + 0.55));
    const right = found.filter(({ p, on, off }) => p !== first && on > -0.5 && on < 5.5 && off < -1 && off > -7).sort((a, b) => a.on - b.on || b.off - a.off)[0]?.p, over = found.filter(({ p, on, off }) => p !== first && p !== right && on > 3.5 && on < 26 && Math.abs(off) < 9 && Math.abs(off) > 1.4).sort((a, b) => a.on + (a.off > 0 ? 3 : 0) - b.on - (b.off > 0 ? 3 : 0))[0]?.p;
    for (const p of [first, right, over]) if (p && !p.cars.some(([g]) => Math.cos(((g - f - 180) * Math.PI) / 180) > 0.8)) p.cars.push([turn(f + 180), stage]);
  }
  return all.filter((p) => p.cars.length || p.men.length);
}

/** Puts all of it into the scene, and moves the stops to where they are. */
export function furniture({ scene, w, h, above, under: leaves }) {
  const roads = scene.lines.filter(({ k }) => k === "road" || k === "service"), onRoad = (q, room = 0) => roads.some((l) => reach(q, l.p) < l.w / 2 + room), built = (q) => scene.buildings.some(({ p }) => inside(q, p));
  const stops = Object.entries(STOPS).map(([letter, { at, f, cover, bin }]) => {
    const [e, n] = way(f), back = (d, out) => [round(at[0] - e * d - n * out), round(at[1] - n * d + e * out)], [x, y] = back(BEHIND, INSET);
    const stop = scene.buses.stops.find((s) => s.letter === letter);
    if (!stop) throw new Error(`No stop ${letter}`);
    Object.assign(stop, { x: at[0], y: at[1], f });
    const own = Array.isArray(cover) ? { x: cover[0], y: cover[1], f: cover[2] } : { x, y, f: turn(f + 90) };
    return { letter, at, own: cover ? { ...own, stop: letter } : null, bin: bin && back(BEHIND + 3.3, INSET - 0.4), f };
  });
  const shelters = stops.flatMap(({ own }) => own ?? []), signals = SITES.map(({ both, walks, lines, ...site }) => ({ ...site, lines, walks: walks.map(([ax, ay, bx, by, stage]) => ({ a: [ax, ay], b: [bx, by], wide: 3.2, stage })), posts: posts({ lines, walks, both }) }));
  scene.north.shelters = shelters;
  scene.halts = stops.map(({ at, own }) => (own ? [own.x, own.y] : at));
  scene.signals = signals;
  scene.crossings = ZEBRAS.map((z) => { const l = Math.hypot(z.b[0] - z.a[0], z.b[1] - z.a[1]), u = [(z.b[0] - z.a[0]) / l, (z.b[1] - z.a[1]) / l]; return { ...z, beacons: [[z.a, 1], [z.b, -1]].map(([[x, y], s]) => [round(x - u[0] * s * 0.6 - u[1] * s * -(z.wide / 2 + 0.3)), round(y - u[1] * s * 0.6 + u[0] * s * -(z.wide / 2 + 0.3))]) }; });

  const held = [...signals.flatMap((s) => s.posts), ...scene.crossings.flatMap((c) => c.beacons.map(([x, y]) => ({ x, y }))), ...stops.map(({ at: [x, y] }) => ({ x, y }))], under = (q) => shelters.some((s) => { const [e, n] = way(s.f), u = q[0] - s.x, v = q[1] - s.y; return Math.abs(u * n - v * e) < 3 && Math.abs(u * e + v * n) < 1.6; });
  const free = ({ x, y }, room) => held.every((o) => Math.hypot(o.x - x, o.y - y) > room) && !under([x, y]);
  // What the scan has where a shelter stands is people, buses and the shelter itself.
  for (const s of shelters) for (let y = Math.floor(s.y - 3); y <= s.y + 3; y++) for (let x = Math.floor(s.x - 3); x <= s.x + 3; x++) { const i = (h - 1 - y) * w + x; if (above[i] && above[i] < 45 && !built([x + 0.5, y + 0.5])) above[i] = leaves[i] = 0; }
  // Whatever is by the kerb gives way.
  const loose = new Set(["bollard", "bin", "cabinet", "keep"]);
  for (const list of [scene.street, scene.north.kerb]) list.splice(0, list.length, ...list.filter((o) => !loose.has(o.k) || free(o, 0.55)));
  scene.bins = scene.bins.filter((b) => free(b, 0.7));
  const clear = (q, room) => !onRoad(q, 0.25) && !built(q) && free({ x: q[0], y: q[1] }, room) && [...scene.street, ...scene.north.kerb, ...scene.bins].every((o) => Math.hypot(o.x - q[0], o.y - q[1]) > room) && scene.lamps.every(([x, y]) => Math.hypot(x - q[0], y - q[1]) > room) && scene.trees.every(([x, y]) => Math.hypot(x + 0.5 - q[0], y + 0.5 - q[1]) > room) && scene.seats.every((s) => Math.hypot(s.x - q[0], s.y - q[1]) > room + 0.8);
  scene.lamps.push(...LAMPS.filter(([x, y]) => free({ x, y }, 0.9)));
  const count = { stops: stops.length, shelters: shelters.length, posts: signals.reduce((n, s) => n + s.posts.length, 0), bins: 0, hoops: 0, plates: 0, signs: 0, kiosks: 0, other: 0 };
  for (const { bin, f } of stops) if (bin && [...scene.bins, ...scene.street.filter((o) => o.k === "bin")].every((b) => Math.hypot(b.x - bin[0], b.y - bin[1]) > 6) && clear(bin, 0.6)) { scene.bins.push({ k: "liner", x: bin[0], y: bin[1], f: turn(f + 90), guess: 1 }); count.bins++; }
  for (const one of THINGS) if (one.k === "keep" || clear([one.x, one.y], 0.7)) { scene.street.push(one); count.other++; }
  for (const q of KIOSKS) {
    const main = roads.filter((l) => l.main).flatMap(({ p }) => p.slice(1).map((b, i) => [p[i], b])).sort((s, t) => reach(q, s) - reach(q, t))[0], along = bearing(...main), side = Math.sign((q[0] - main[0][0]) * (main[1][1] - main[0][1]) - (q[1] - main[0][1]) * (main[1][0] - main[0][0]));
    if (clear(q, 1.05)) { scene.street.push({ k: "kiosk", x: q[0], y: q[1], f: turn(along + 90 * side) }); count.kiosks++; }
  }
  for (const [x, y, many, f] of HOOPS) { const [e, n] = way(f); for (let i = 0; i < many; i++) { const d = (i - (many - 1) / 2) * 1, q = [round(x - n * d), round(y + e * d)]; if (clear(q, 0.75) && !onRoad([q[0] + e * 0.45, q[1] + n * 0.45], 0.2) && !onRoad([q[0] - e * 0.45, q[1] - n * 0.45], 0.2)) { scene.street.push({ k: "hoop", x: q[0], y: q[1], f }); count.hoops++; } } }
  // A plate stands on the corner, two or three metres into the side road, and faces across it.
  for (const [name, x, y, u, v, one] of TURNINGS) {
    const f = bearing([x, y], [u, v]), [e, n] = way(f), side = roads.filter((l) => !l.main && reach([u, v], l.p) < 1)[0]?.w ?? 5;
    done: for (const into of [7.5, 9, 10.5, 12, 6.5]) for (const s of [1, -1]) for (const off of [0.6, 1, 1.5]) { const q = [round(x + e * into - n * s * (side / 2 + off)), round(y + n * into + e * s * (side / 2 + off))]; if (!clear(q, 1)) continue; scene.street.push({ k: "plate", x: q[0], y: q[1], f: turn(f + 90 * s), says: name }); count.plates++; break done; }
    // What tells the high street that a road is one way looks at it from either side of the mouth, or from the left where it may be gone into.
    if (one) for (const t of one === "out" ? [1, -1] : [1]) spot: for (const into of [6.5, 7.5, 8.5, 9.5, 11]) for (const off of [0.45, 0.8]) { const q = [round(x + e * into - n * t * (side / 2 + off)), round(y + n * into + e * t * (side / 2 + off))]; if (!clear(q, 1.4)) continue; scene.street.push({ k: "sign", x: q[0], y: q[1], f: turn(f + 180), high: 2.75, [one === "out" ? "no" : "arrow"]: 2.4 }); count.signs++; break spot; }
  }
  return count;
}
