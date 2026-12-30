// What lies between the photographs: the parts of the high street that nobody has a picture of, made in the manner of what
// stands next to them. All of it is a guess and is marked as one in the data. It is laid down after everything else, and
// gives way to whatever is there.

import { doors } from "./shops.mjs";

const round = (v) => Math.round(v * 100) / 100;
/** A number from 0 to 1 that belongs to a place, so that the same data comes out every time. */
const chance = (a, b = 0, k = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/** The middle of the high street from its northern end to beyond the cat, and how far from it somebody on foot can see that something is missing. */
export const ROAD = [[995.9, 1309.6], [988.5, 1291.7], [970.1, 1186.9], [958.3, 1114.4], [950.2, 1071.2], [947, 1013], [944.2, 935], [943.2, 909.2], [940.9, 816.4], [929.8, 719.5], [913.5, 671.6], [870.1, 589.7], [820.2, 490.7], [778.7, 409.7], [756.2, 313.2], [744.6, 246.9]];
const SEEN = 95;
/** How far a point is from the middle of the road. */
const off = ([x, y]) => Math.min(...ROAD.slice(1).map(([bx, by], i) => { const [ax, ay] = ROAD[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/** Crowns that the scan has without a tree under them: `least` squares of them make a tree, and `low` metres is still a bush. */
const CROWN = { least: 9, low: 4, seats: 45 };

/**
 * Puts a trunk under every crown that has none, or its twigs would hang in the air. What is too small to be a tree is taken
 * out, but not near a bench, where the shade has been looked at.
 */
function trunks({ scene, w, h, above, under }) {
  const at = (x, y) => (h - 1 - y) * w + x, wide = (t) => Math.max(2.5, t[3] * 1.35 + 0.7), covered = new Uint8Array(w * h), before = scene.trees.length;
  const cover = (t) => { const r = wide(t); for (let y = Math.max(0, Math.floor(t[1] - r)); y <= Math.min(h - 1, t[1] + r); y++) for (let x = Math.max(0, Math.floor(t[0] - r)); x <= Math.min(w - 1, t[0] + r); x++) if (Math.hypot(t[0] - x, t[1] - y) < r) covered[at(x, y)] = 1; };
  scene.trees.forEach(cover);
  const bare = (x, y) => x >= 0 && y >= 0 && x < w && y < h && under[at(x, y)] && !covered[at(x, y)] && off([x, y]) < SEEN, seen = new Uint8Array(w * h);
  let gone = 0;
  const free = ([x, y]) => !scene.buildings.some(({ p }) => inside([x + 0.5, y + 0.5], p)) && !scene.lines.some(({ k, p, w: wide }) => (k === "road" || k === "service") && p.some(([bx, by], i) => { if (!i) return false; const [ax, ay] = p[i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x - 0.5, ay + dy * t - y - 0.5) < wide / 2 + 0.5; }));
  scene.trees[0][5] ??= 0; // leaves that belong to no tree further out go by the first one
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (seen[at(c, r)] || !bare(c, r)) continue;
    const patch = [], next = [[c, r]];
    seen[at(c, r)] = 1;
    while (next.length) { const [x, y] = next.pop(); patch.push([x, y]); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (bare(x + u, y + v) && !seen[at(x + u, y + v)]) { seen[at(x + u, y + v)] = 1; next.push([x + u, y + v]); } }
    for (let left = patch; ;) {
      left = left.filter(([x, y]) => !covered[at(x, y)]);
      // The middle of the thickest part, and not its highest leaf, which may be out at the edge.
      const [best] = left.filter(free).map(([x, y]) => [left.filter(([u, v]) => Math.hypot(u - x, v - y) < 3).length + above[at(x, y)] / 50, x, y]).sort((a, b) => b[0] - a[0]), top = best ? Math.max(...left.filter(([u, v]) => Math.hypot(u - best[1], v - best[2]) < 3).map(([u, v]) => above[at(u, v)])) / 10 : 0;
      if (left.length >= CROWN.least && top >= CROWN.low) { const t = [best[1], best[2], round(top), round(Math.max(1.6, Math.min(5.5, top * 0.32))), 0, 0]; scene.trees.push(t); cover(t); continue; }
      for (const [x, y] of left) if (scene.seats.every((s) => Math.hypot(s.x - x, s.y - y) > CROWN.seats)) { above[at(x, y)] = under[at(x, y)] = 0; gone++; }
      break;
    }
  }
  // A tree that nobody has looked at is bare by the winter, as its shade is.
  for (const t of scene.trees) if (t[5] === undefined && off(t) < SEEN) { t[4] ??= 0; t[5] = 0; }
  return { trunks: scene.trees.length - before, gone };
}

const WHITE = "#f3efe4", BLACK = "#24272b", GOLD = "#d9b45c", NAVY = "#26356f", RED = "#a83028", GREEN = "#2f6f4a";
/** The boards of the shops whose trade comes round a second time. */
const BOARDS = [RED, NAVY, GREEN, BLACK, "#5a3a8a", "#2f6f8f", "#7a4a30"];
/**
 * Plain shops for the fronts that no photograph, and nothing on the map, says anything of. Each is the words on the board, one
 * for every time the trade comes round again, a second line, the colours of the board and of the words, and what is in the window. A place that sells nothing has
 * `blinds`, and one that has closed has its shutter down.
 */
const TRADES = [
  { says: ["NEWS & BOOZE", "CORNER NEWS", "THE DAILY PINT", "PAPER ROUND", "SIX TILL TEN", "LAST ORDERS WINES"], sub: "PAPERS  SWEETS  OFF LICENCE", trade: "convenience", on: RED, goods: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441"], shelves: 2 },
  { says: ["SUDS LAW", "SOAP OPERA", "ROUND AND ROUND", "THE CLEAN SWEEP", "WARM SOCKS", "TUMBLE TOWN"], sub: "LAUNDERETTE  SERVICE WASHES", on: "#2f78b8", goods: ["#dfe5e8", "#cfd8dc", "#f1ede2"] },
  { says: ["KUTZ BY DESIGN", "SHORT BACK AND SIDES", "FADE AWAY", "THE CLOSE SHAVE", "A CUT ABOVE", "NUMBER ONE BARBERS"], sub: "BARBERS", on: BLACK, goods: ["#e9e4d6", "#33373b", "#c94c3c"] },
  { says: ["HEEL BAR", "SOLE TRADER", "WELL HEELED", "THE COBBLERS", "LAST AND AWL", "COUNTER HEELS"], sub: "SHOE REPAIRS  KEYS CUT", on: "#5a3f2c", ink: GOLD, goods: ["#6a4a34", "#2b2622", "#a8763e"] },
  { says: ["THE CROSSED KEYS", "LOCK STOCK", "THE KEY WORKER", "LATCH AND BOLT", "SECURE DOORS", "SPARE KEYS"], sub: "LOCKSMITH", on: "#e6c42a", ink: BLACK, goods: ["#8d979a", "#c9ced0", "#5f6a6e"] },
  { says: ["NOTHING OVER A FIVER", "POUND FOOLISH", "ALL SORTS", "THE BARGAIN BIN", "HOME AND A BIT", "POTS AND PANS"], sub: "HOUSEHOLD  TOYS  LUGGAGE", on: "#c22a7c", goods: ["#3f7fc4", "#e6c42a", "#4fa23f", "#e9e4d6"], shelves: 3 },
  { says: ["GOLDEN PLAICE", "THE CODFATHER", "FRYER TUCK", "OH MY COD", "THE HAPPY HADDOCK", "SALT AND BATTERY"], sub: "FISH AND CHIPS", on: "#2f6f8f", goods: ["#d9a441", "#efe0c0", "#c94c3c"] },
  { says: ["BEAUTIFUL SOUTH NAILS", "TIPS AND TOES", "NAILED IT", "POLISH EMBASSY", "TEN FINGERS", "THE LASH RESORT"], sub: "NAILS  LASHES  BROWS", on: "#e9d3d1", ink: "#8f2a5a", goods: ["#e8b9c4", "#c94c7c", "#f1ede2"] },
  { says: ["FONE HOSPITAL", "CRACKED SCREENS", "GOOD RECEPTION", "THE FONE BOX", "CHARGED UP", "BARS AND SIGNAL"], sub: "REPAIRS  UNLOCKING  CASES", on: "#2b3fc0", goods: ["#3f7fc4", "#e9e4d6", "#d94a3a"], shelves: 2 },
  { says: ["CROFT & CROFT", "LADYWELL LAW", "PENNY AND POUND", "ORDER AND ORDER", "MARSH AND SONS", "RUSHEY LEGAL"], sub: "SOLICITORS", on: NAVY, blinds: "#c9c6ba" },
  { says: ["RYE LANE PATTIES", "ISLAND BAKES", "HARD DOUGH", "THE BUN HOUSE", "GINGER AND SPICE", "SUNSHINE BAKERY"], sub: "CARIBBEAN BAKERY", on: "#2f7f4a", ink: "#f0c23a", goods: ["#d9a765", "#efe0c0", "#a8653c"], shelves: 2 },
  { says: ["SPARE ROOM", "LET AND LIVE", "SOUTH OF THE RIVER", "TWO BED FLATS", "KEYS IN HAND", "HOME STRAIGHT"], sub: "LETTINGS", on: "#3f8f8a", goods: ["#f1ede2", "#dfe5e8", "#c9d8c0"], shelves: 3 },
  { says: ["THE PAINT POT", "GLOSS AND MATT", "WATCH IT DRY", "BRUSH STROKES", "ONE MORE COAT", "OFF WHITE"], sub: "TRADE AND RETAIL", on: "#e8762a", goods: ["#c94c3c", "#3f6fa8", "#e6c42a", "#e9e4d6"], shelves: 2 },
  { says: ["WELL READ", "SECOND CHAPTER", "THE BACK PAGE", "DOG EARED", "SPINES", "FOXED"], sub: "BOOKS BOUGHT AND SOLD", on: "#46583f", goods: ["#7a3f38", "#3f5f58", "#c9a35c", "#e9dcb8"], shelves: 3 },
  { says: ["TOOTH AND CLAW", "WALKIES", "PAWS FOR THOUGHT", "BIRD AND BASKET", "THE FISH TANK", "GOOD BOY"], sub: "PET SUPPLIES", on: "#7a4a30", goods: ["#c9a35c", "#4fa06a", "#c94c3c"] },
  { says: ["STITCH IN TIME", "SEW WHAT", "TAKEN IN", "ON THE HEM", "BUTTON HOLE", "PINS AND NEEDLES"], sub: "ALTERATIONS  ZIPS  HEMS", on: "#7a3f6a", goods: ["#e9d9cf", "#c9a7a0", "#8fa0ad"] },
  { says: ["BRIGHT SPARKS", "LIGHT WORK", "WATTS UP", "THE LAMP SHOP", "LIVE AND NEUTRAL", "BULB AND FUSE"], sub: "LAMPS  FUSES  WIRE", on: "#e6c42a", ink: BLACK, goods: ["#f3efe4", "#8d979a", "#e8b23a"], shelves: 2 },
  { says: ["MIND YOUR HEAD", "CROWNING GLORY", "TWIST AND CURL", "ROOTS AND ENDS", "HAIR WE ARE", "THE PARTING"], sub: "HAIR  BRAIDS  COSMETICS", on: "#5a3a8a", goods: ["#4a3426", "#c94c7c", "#e9e4d6"], shelves: 2 },
  { says: ["CHEQUERS CAFE", "THE STRONG BREW", "MUGS CAFE", "EGG AND CO", "THE SUNNY SIDE", "TWO SUGARS"], sub: "BREAKFAST ALL DAY", on: "#3a7a5a", goods: ["#d9a765", "#efe0c0", "#c94c3c"] },
  { says: ["SOUTH CIRCULAR SPARES", "THE BIG END", "PLUGS AND POINTS", "BRAKE EVEN", "SPARE PARTS", "TREAD LIGHTLY"], sub: "CAR PARTS", on: "#2b3036", ink: "#f0c23a", goods: ["#5f6a6e", "#c94c3c", "#33373b"] },
  { says: ["SECOND WIND", "SPOKES", "THE BELL AND BASKET", "FREE WHEEL", "PUNCTURE CLUB", "LOW GEAR"], sub: "BICYCLES", on: "#c8302a", goods: ["#2b3238", "#3f7fc4", "#8d979a"] },
  { says: ["DEEP PAN ALLEY", "A PIZZA THE ACTION", "THE HOT STONE", "MIDNIGHT KEBAB", "GRILL SEEKERS", "FLAMES GRILL"], sub: "PIZZA  KEBAB  BURGERS", on: "#8f2a2a", ink: "#f0c86a", goods: ["#d9a441", "#c94c3c", "#4fa06a"] },
];
/** The styles whose ground floor is not a row of shops, or is drawn already. */
const OTHER = new Set(["render", "villa", "store", "office", "showroom", "theatre", "church", "towers", "flats", "tower"]);

/** A shop for every front near the road that has none, one to each of the widths the wall is divided into, so that all of them are drawn in one way. */
function fronts({ scene }) {
  const have = scene.shops.map(({ wall: [a, b, c, d] }) => [(a + c) / 2, (b + d) / 2]), before = scene.shops.length, held = scene.buildings.filter(({ p }) => off(p[0]) < 140);
  for (const house of held) for (const k of house.s ?? []) {
    if (house.own || OTHER.has(house.look?.style) || (house.look && !house.look.sign)) continue;
    const turn = Math.sign(house.p.reduce((s, [x, y], i) => { const [u, v] = house.p[(i + 1) % house.p.length]; return s + x * v - u * y; }, 0)), ends = [house.p[k], house.p[(k + 1) % house.p.length]], [[ax, ay], [bx, by]] = turn > 0 ? ends : ends.reverse();
    const l = Math.hypot(bx - ax, by - ay), m = [(ax + bx) / 2, (ay + by) / 2], out = [m[0] + ((by - ay) / l) * 1.2, m[1] - ((bx - ax) / l) * 1.2];
    if (l < 2.8 || off(m) > 75 || m[1] > 1320 || have.some(([x, y]) => Math.hypot(x - m[0], y - m[1]) < 1.2 + l / 2) || held.some((b) => b !== house && inside(out, b.p))) continue;
    const many = Math.max(1, Math.floor(l / 5.6 + 0.5));
    for (let i = 0; i < many; i++) {
      const [p, q] = [i, i + 1].map((n) => [round(ax + ((bx - ax) * n) / many), round(ay + ((by - ay) * n) / many)]), n = scene.shops.length, { says: names, sub, on: usual, ink: letters, ...inside } = TRADES[(n * 7) % TRADES.length], again = Math.floor((n - before) / TRADES.length), wide = l / many;
      const says = names[again % names.length], on = again ? BOARDS[(n + again) % BOARDS.length] : usual, ink = (!again && letters) || WHITE;
      const own = house.look?.sign && house.look.sign !== "#5f6a6e" && many === 1 ? house.look.sign : on, shut = chance(p[0], p[1]) < 0.14, pale = parseInt(own.slice(1, 3), 16) + parseInt(own.slice(3, 5), 16) > 330;
      const words = own === on ? ink : pale ? BLACK : WHITE;
      scene.shops.push({ wall: [...p, ...q], z: house.z, guess: 1, sign: { on: own, says: [[says, words]], sub: [[sub, words]] }, front: chance(p[1], p[0]) < 0.5 ? "#e6e3da" : own, ...(shut ? { open: "shutter", metal: "#8f9a94" } : { open: "glass", panes: Math.max(2, Math.round(wide / 1.5)), door: chance(p[0], n) < 0.5 ? 0 : 1, sill: 0.45, ...inside }) });
    }
  }
  doors(scene);
  return scene.shops.length - before;
}

/** The front that looks at the road, counted as houses.js counts it, and the styles that have windows on all sides. */
const ROUND = new Set(["flats", "towers", "tower", "render", "panels", "strips", "fins"]), SHOPPING = new Set([undefined, "plain", "arch", "band", "single"]), GREENS = 938;
const ahead = (p, look) => { const cx = p.reduce((s, q) => s + q[0], 0) / p.length, score = (k) => { const [x, y] = p[k], [u, v] = p[(k + 1) % p.length]; return look.side ? -Math.hypot((x + u) / 2 - look.side[0], (y + v) / 2 - look.side[1]) : (v - y) * Math.sign(GREENS - cx); }; return p.reduce((b, _, k) => (score(k) > score(b) ? k : b), 0); };
const DOORS = ["#3f5a4a", "#46525e", "#6a4034", "#2f3a52", "#7d7f7a"];

/**
 * What the sides and backs of the buildings have on them, where they would be bare: a few windows, the pipes, a back door,
 * and what people screw to a wall. Each `on` is a kind and its metres along the wall and up it, seen from outside. Only the
 * part of a wall that stands clear of the house next to it is used.
 */
function sides({ scene }) {
  const held = scene.buildings.filter(({ p }) => off(p[0]) < 170), out = [], taken = scene.shops.map((s) => s.wall);
  const eaves = ({ h, look, t }) => (look ? look.eave ?? h * (look.flat ? 1 : 0.76) : h * (t === "block" || t === "shop" ? 0.92 : 0.7));
  for (const house of held) {
    const { look, t, z, own, hip } = house, front = new Set(house.s ?? []);
    if (own || hip || t === "church" || t === "house" || look?.around || ROUND.has(look?.style) || (!look && t === "block")) continue;
    let p = house.p, turn = 0;
    p.forEach(([x, y], k) => { const [u, v] = p[(k + 1) % p.length]; turn += x * v - u * y; });
    if (Math.abs(turn) < 40) continue;
    const n = p.length, face = look && !SHOPPING.has(look.style) ? ahead(p, look) : -1, high = eaves(house);
    for (let k = 0; k < n; k++) {
      const [[ax, ay], [bx, by]] = turn > 0 ? [p[k], p[(k + 1) % n]] : [p[(k + 1) % n], p[k]], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, m = [(ax + bx) / 2, (ay + by) / 2];
      if (l < 3 || front.has(k) || k === face || off(m) > 62 || m[1] < 240 || m[1] > 1330 || (!look && l < 9 && t === "shop")) continue;
      if (taken.some(([a, b, c, d]) => Math.hypot((a + c) / 2 - m[0], (b + d) / 2 - m[1]) < l / 2 + 0.6 && Math.abs((c - a) * dy - (d - b) * dx) < 0.5)) continue;
      // How high the wall is hidden, every half metre along it, and the longest piece of it that shows from the same height.
      const step = 0.5, many = Math.floor(l / step), foot = Array.from({ length: many }, (_, i) => { const s = (i + 0.5) * step, q = [ax + dx * s + dy * 0.5, ay + dy * s - dx * 0.5]; return Math.max(0, ...held.filter((b) => b !== house && inside(q, b.p)).map((b) => b.z + eaves(b) + 1.2 - z)); });
      let best = [0, 0, 0];
      for (let i = 0; i < many; i++) for (let j = i, low = 0; j < many; j++) { low = Math.max(low, foot[j]); if (high - low < 2.6) break; const room = (j - i + 1) * step * (high - low); if (room > best[2] * 1.02) best = [i, j + 1, room, low]; }
      const [i0, i1, room, low = 0] = best, s0 = i0 * step, s1 = i1 * step, wide = s1 - s0;
      if (room < 12 || wide < 2.4) continue;
      const luck = (k) => chance(ax + k * 3.1, ay, k), on = [], floors = [];
      for (let h = 4.5; h + 1.9 < high; h += 3.05) if (h > low + 0.5) floors.push(round(h));
      // The side of a house has a window on the stairs and perhaps one more; a long wall has a row, wider apart than those of a front.
      const rows = wide < 6 ? [0.55] : wide < 16 ? (luck(1) < 0.5 ? [0.3, 0.72] : [0.62]) : Array.from({ length: Math.floor(wide / 4.6) }, (_, i) => (i + 0.5) / Math.floor(wide / 4.6));
      const sort = luck(2) < 0.5 ? "sash" : "plain", least = rows.length > 2 ? 0.12 : 0.18;
      for (const [r, h] of floors.entries()) for (const [c, part] of rows.entries()) { const roll = luck(10 + r * 7 + c); if (roll > least) on.push([roll > 0.86 ? "bricked" : roll < least + 0.16 ? "small" : sort, round(s0 + wide * part), h]); }
      if (low < 0.3) {
        const doors = wide > 26 ? 3 : wide > 6 ? 1 : 0;
        for (let d = 0; d < doors; d++) { const s = round(s0 + wide * ((d + 0.2 + luck(30 + d) * 0.6) / doors)); on.push([wide > 26 && d === 1 ? "shutter" : "door", s, 0, DOORS[Math.floor(luck(33 + d) * DOORS.length)]]); on.push(["light", s, wide > 26 && d === 1 ? 3.35 : 2.55]); }
        if (wide > 4) on.push(["meter", round(s0 + wide * (0.06 + luck(40) * 0.1)), 0.55]);
        for (let s = s0 + 2.2; s < s1 - 1.5; s += 5.5 + luck(s) * 4) on.push([luck(s + 1) < 0.5 ? "vent" : "brick", round(s), round(0.35 + (luck(s + 2) > 0.6 ? 2.1 : 0))]);
      }
      const pipes = wide > 20 ? Math.round(wide / 13) : 1;
      for (let d = 0; d < pipes; d++) on.push(["pipe", round(pipes > 1 ? s0 + (wide * (d + 0.08)) / (pipes - 0.84) : luck(50) < 0.5 ? s0 + 0.35 : s1 - 0.35), round(low), round(high - 0.35)]);
      if (floors.length && luck(60) < 0.45) on.push(["dish", round(s0 + wide * (0.15 + 0.7 * luck(61))), round(high - 1)]);
      if (floors.length && luck(62) < 0.4) on.push(["unit", round(s0 + wide * (0.2 + 0.25 * luck(63))), round(Math.max(low + 0.4, 3))]);
      if (luck(64) < 0.4) on.push(["alarm", round(s0 + wide * 0.86), round(Math.max(low + 0.8, high - 2.2))]);
      out.push({ wall: [ax, ay, bx, by], z, guess: 1, band: floors.length ? [round(s0), round(s1), round(Math.max(low + 0.2, floors[0] - 0.75))] : undefined, on });
    }
  }
  // A front that has nothing but windows gets its pipes, at the joints between the shops, and a box or a dish over some of the signs.
  for (const { p, z, h, look, t, s = [], own } of held) if (!look && !own && t === "shop") {
    const turn = p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0);
    for (const k of s) {
      const [[ax, ay], [bx, by]] = turn > 0 ? [p[k], p[(k + 1) % p.length]] : [p[(k + 1) % p.length], p[k]], l = Math.hypot(bx - ax, by - ay), m = [(ax + bx) / 2, (ay + by) / 2], luck = (n) => chance(ax, ay, n), on = [], high = h * 0.9;
      if (l < 4 || h < 6 || off(m) > 75 || m[1] < 230 || held.some((b) => b.p !== p && inside([m[0] + ((by - ay) / l) * 1.2, m[1] - ((bx - ax) / l) * 1.2], b.p))) continue;
      if (luck(1) < 0.6) on.push(["pipe", 0.12, 4, round(high - 0.3)]);
      if (luck(2) < 0.5) on.push(["alarm", round(l * 0.94 - 0.3), 4.05]);
      if (luck(3) < 0.25) on.push(["dish", round(l * 0.5), round(high - 0.9)]);
      if (on.length) out.push({ wall: [ax, ay, bx, by], z, guess: 1, on });
    }
  }
  scene.sides = out;
  return out.length;
}

/** Garden walls, fences of boards, bins and lamps along the first sixty metres of every side road, where the back of its footway is open. */
function lanes({ scene, w, h, above, under }) {
  const at = (x, y) => (h - 1 - Math.floor(y)) * w + Math.floor(x), roads = scene.lines.filter(({ k }) => k !== "rail"), near = scene.buildings.filter(({ p }) => off(p[0]) < 170);
  const reach = ([x, y], p) => Math.min(...p.slice(1).map(([bx, by], i) => { const [ax, ay] = p[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));
  const things = [...scene.street, ...scene.seats, ...scene.bins], points = [...scene.walls, ...scene.rails].flatMap(({ p }) => p.slice(1).map((q, i) => [p[i], q])), doors = scene.shops.map((s) => [s.wall.slice(0, 2), s.wall.slice(2)]);
  const round2 = ([x, y]) => [round(x), round(y)], start = scene.walls.length;
  let bins = 0, lamps = 0;
  for (const line of scene.lines) {
    if (line.k !== "road" || line.main) continue;
    for (const side of [1, -1]) {
      const back = line.w / 2 + 2.2, run = [];
      const flush = () => {
        const long = run.length * 0.5, luck = (k) => chance(run[0]?.[0] ?? 0, run[0]?.[1] ?? 0, k);
        if (long >= 5) {
          // The yard of a shop on the corner has a fence of boards; the houses after it have low walls, each with its gate.
          const yard = off(run[0]) < 40 || off(run.at(-1)) < 40, piece = yard ? 9 : 5.6;
          for (let s = 0; s + 2 < run.length; s += Math.round(piece / 0.5)) {
            const part = run.slice(s, Math.min(run.length, s + Math.round((piece - 1.1) / 0.5) + 1));
            if (part.length < 4) break;
            const p = part.filter((_, i) => i === 0 || i === part.length - 1 || i % 8 === 0).map(round2);
            scene.walls.push(yard ? (luck(1) < 0.6 ? { h: 1.8, board: luck(3) < 0.5 ? "#a08560" : "#8d8a78", p, guess: 1 } : { h: 1.7, on: luck(3) < 0.5 ? "#96604a" : "#a9977a", p, guess: 1 }) : { h: 0.75 + Math.round(luck(s) * 3) / 10, on: ["#8a5542", "#a08a6c", "#7a4a3c"][Math.floor(luck(2) * 3)], p, guess: 1 });
            const [[x, y], [u, v]] = [part.at(-2), part.at(-1)], l = Math.hypot(u - x, v - y), [nx, ny] = [(-(v - y) / l) * side, ((u - x) / l) * side], f = round((Math.atan2(-nx, -ny) * 180) / Math.PI);
            if (chance(x, y, 4) < 0.55) { scene.street.push({ k: "wheelie", x: round(x - nx * 0.5), y: round(y - ny * 0.5), f, on: ["#2c3135", "#3f6a4a", "#2f4f7a"][Math.floor(chance(y, x) * 3)], guess: 1 }); bins++; }
          }
        }
        run.length = 0;
      };
      let carry = 0, since = 20;
      for (let i = 0; i + 1 < line.p.length; i++) {
        const [ax, ay] = line.p[i], [bx, by] = line.p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
        for (; carry < l; carry += 0.5) {
          const q = [ax + dx * carry - dy * side * back, ay + dy * carry + dx * side * back], from = off(q), [x, y] = q;
          since += 0.5;
          const inTown = x > 5 && y > 240 && x < w - 5 && y < 1330 && from > 24 && from < 74, beyond = (d) => [ax + dx * carry - dy * side * (back + d), ay + dy * carry + dx * side * (back + d)];
          const other = !inTown || reach(q, line.p) < back - 0.3 || roads.some((o) => o !== line && !(o.k === "road" && o.w === line.w && !o.main && reach(q, o.p) > line.w / 2 + 1.9) && reach(q, o.p) < (o.k === "plaza" ? 6 : o.w / 2 + 1.6));
          const cell = inTown ? at(x, y) : 0, built = other || near.some((b) => inside(q, b.p) || reach(q, [...b.p, b.p[0]]) < 0.7) || (above[cell] / 10 > 0.9 && !under[cell]) || [2, 4, 6].some((d) => near.some((b) => inside(beyond(d), b.p))); // where a wall is as near as this the footway goes up to it
          const busy = built || doors.some((d) => reach(q, d) < 3.2) || points.some((d) => reach(q, d) < 2) || things.some((o) => Math.hypot(o.x - x, o.y - y) < 2.2) || scene.trees.some((o) => Math.hypot(o[0] - x, o[1] - y) < 1) || scene.gates?.some?.((o) => Math.hypot((o.x ?? o[0]) - x, (o.y ?? o[1]) - y) < 3);
          if (busy) flush(); else run.push(q);
          const kerb = [ax + dx * carry - dy * side * (line.w / 2 + 0.5), ay + dy * carry + dx * side * (line.w / 2 + 0.5)];
          // The lamps of the main road keep thirty metres from any that is listed, so these begin further in.
          if (side > 0 && !other && since >= 27 && from > 38 && scene.lamps.every((o) => Math.hypot(o[0] - kerb[0], o[1] - kerb[1]) > 20) && things.every((o) => Math.hypot(o.x - kerb[0], o.y - kerb[1]) > 2) && !near.some((b) => inside(kerb, b.p))) { scene.lamps.push(round2(kerb)); lamps++; since = 0; }
        }
        carry -= l;
      }
      flush();
    }
  }
  return { walls: scene.walls.length - start, bins, lamps };
}

/** Litter bins, cabinets, posts with plates, young trees and bands of brick along the two footways south of the bookshop, spaced as they are north of it. */
const PAVED = { from: 300, to: 1058, bin: 46, cabinet: 62, plate: 38, tree: 34, band: 23, seats: 9 };
function footways({ scene, w, h, above, under }) {
  const at = (x, y) => (h - 1 - Math.floor(y)) * w + Math.floor(x), near = scene.buildings.filter(({ p }) => off(p[0]) < 120), count = { bins: 0, cabinets: 0, plates: 0, young: 0, bands: 0 };
  const reach = ([x, y], p) => Math.min(...p.slice(1).map(([bx, by], i) => { const [ax, ay] = p[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));
  const lines = scene.lines.filter(({ k }) => k !== "rail" && k !== "path" && k !== "plaza"), stands = [...scene.walls, ...scene.rails].map(({ p }) => p), mains = lines.filter(({ main, p }) => main && p.some((q) => off(q) < 8));
  const bins = scene.bins.map((b) => [b.x, b.y]), things = [...scene.street, ...scene.bins, ...scene.halts.map(([x, y]) => ({ x, y, r: 6 }))], solid = (q) => near.some((b) => inside(q, b.p)), last = {};
  const paved = (q, room = 0.5) => !solid(q) && lines.every((o) => reach(q, o.p) > o.w / 2 + room) && !stands.some((p) => reach(q, p) < 0.8) && above[at(...q)] / 10 < 0.9;
  const clear = (q, room) => paved(q) && things.every((o) => Math.hypot(o.x - q[0], o.y - q[1]) > (o.r ?? room)) && scene.lamps.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 1.4) && scene.trees.every((o) => Math.hypot(o[0] + 0.5 - q[0], o[1] + 0.5 - q[1]) > 1.6) && scene.seats.every((o) => Math.hypot(o.x - q[0], o.y - q[1]) > PAVED.seats);
  const due = (side, k, q) => (last[side + k] ?? []).every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > PAVED[k] * (0.85 + chance(o[0], o[1]) * 0.4)), note = (side, k, q) => (last[side + k] ??= []).push(q);
  const add = (thing) => { scene.street.push({ ...thing, guess: 1 }); things.push(thing); };
  for (const line of mains) for (let i = 0; i + 1 < line.p.length; i++) {
    const [ax, ay] = line.p[i], [bx, by] = line.p[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
    for (let s = 1; s < l; s += 1) for (const side of [1, -1]) {
      const [nx, ny] = [-dy * side, dx * side], out = (d) => [round(ax + dx * s + nx * (line.w / 2 + d)), round(ay + dy * s + ny * (line.w / 2 + d))], q = out(0.75), key = nx < 0 ? "w" : "e", faces = round((Math.atan2(nx, ny) * 180) / Math.PI);
      if (q[1] < PAVED.from || q[1] > PAVED.to || off(q) > 14 || !paved(q)) continue;
      let wide = 1;
      while (wide < 11 && paved(out(wide), 0)) wide += 0.5;
      if (wide < 2.6) continue;
      if (wide < 10.5 && due(key, "band", q) && clear(q, 0.5)) { scene.bands.push([...out(0.1), ...out(wide - 0.1)]); note(key, "band", q); count.bands++; }
      if (due(key, "bin", q) && bins.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 38) && clear(q, 2.5)) { scene.bins.push({ k: "liner", x: q[0], y: q[1], f: (faces + 180) % 360, guess: 1 }); things.push({ x: q[0], y: q[1] }); note(key, "bin", q); count.bins++; continue; }
      if (wide > 3 && due(key, "cabinet", q) && clear(q, 3)) { const two = chance(q[0], q[1], 7) < 0.4 && clear([q[0] + dx * 1.7, q[1] + dy * 1.7], 1.6); add({ k: "cabinet", x: q[0], y: q[1], f: faces, wide: 1.1, on: "#33393d" }); if (two) add({ k: "cabinet", x: round(q[0] + dx * 1.7), y: round(q[1] + dy * 1.7), f: faces, wide: 0.75, tall: 1.2, on: "#4d5c50" }); note(key, "cabinet", q); count.cabinets++; continue; }
      if (due(key, "plate", q) && clear(q, 3)) { add({ k: "sign", x: q[0], y: q[1], f: faces, high: 2.75, panels: [{ y: 2.4, wide: 0.32, high: 0.46, on: "#f1ede2", says: [["P", 0.4], ["30 MINS", 0.2]] }] }); note(key, "plate", q); count.plates++; continue; }
      const t = out(1.1);
      if (wide > 4.6 && due(key, "tree", t) && clear(t, 3.4) && scene.trees.every((o) => Math.hypot(o[0] - t[0], o[1] - t[1]) > 9)) { scene.saplings.push(t); things.push({ x: t[0], y: t[1] }); note(key, "tree", t); count.young++; }
    }
  }
  return count;
}

/** Adds all of it to a cut of the map. Places that are only numbers cannot be marked, so `guesses` says from which one on each of those lists is invented. */
export function between(cut) {
  const { scene } = cut;
  scene.guesses = Object.fromEntries(["lamps", "saplings", "bands"].map((k) => [k, scene[k].length]));
  return { ...trunks(cut), fronts: fronts(cut), sides: sides(cut), lanes: lanes(cut), footways: footways(cut) };
}
