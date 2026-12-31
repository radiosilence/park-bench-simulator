// The places for what people leave, tie, put up and dig along the high street, all of them guesses. site/src/sim/lived.js says which are in
// use on a day and at an hour. Nothing here is on a line that people walk along, by a bench or in the way of a door.
import { heightAt, SOLID } from "../site/src/sim/world.js";
import { roomFor, solidsOf, stood } from "../site/src/sim/solid.js";
import { kerbside } from "../site/src/sim/kerbside.js";
import { eased, laid } from "../site/src/sim/lived.js";
import { strolls } from "./strolls.mjs";

const PASS = 0.42, BENCH = 3, STOP = 5, DOOR = 1.1; // metres kept from the lines people walk along, and from a bench, a bus stop and a door
const EATS = ["kebabs", "doner", "pizza", "take away", "fried chicken", "chicken"], GROCERS = ["groceries", "convenience", "greengrocer", "food centre", "supermarket", "off licence", "halal food"], CAFES = ["cafe", "coffee", "smoothies", "sandwiches", "bakery", "desserts", "noodles", "restaurant", "inn"];
const QUIET = ["flats", "church", "church hall", "vacant", "offices", "security", "bank", "theatre"];

const round = (v) => Math.round(v * 100) / 100, turn = (f) => ((round(f) % 360) + 360) % 360, bearing = (dx, dy) => (Math.atan2(dx, dy) * 180) / Math.PI;
const nearest = ([x, y], p) => { let best = [Infinity]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l ** 2)), u = ax + dx * t, v = ay + dy * t, d = Math.hypot(u - x, v - y); if (d < best[0]) best = [d, u, v, dx / l, dy / l]; } return best; };

/** What the tools below need to know of a place. */
function about(world) {
  const solids = solidsOf(world), roads = world.lines.filter(({ k }) => k === "road" || k === "service"), taken = [], ends = world.signals.flatMap(({ walks }) => walks.flatMap(({ a, b }) => [a, b])).concat(world.crossings.flatMap(({ a, b }) => [a, b]));
  const from = (list, x, y) => Math.min(Infinity, ...list.map(([u, v]) => Math.hypot(u - x, v - y))), mapped = (x, y, some) => Math.min(Infinity, ...some.map(({ p, w }) => nearest([x, y], p)[0] - w / 2)), edge = (x, y, some = roads) => { const e = mapped(x, y, some); return e < 5 ? Math.min(e < -0.5 || some === roads ? e : Infinity, world.kerbs.close(x, y)) : e; }, walked = (x, y) => Math.min(...world.strolls.map((p) => nearest([x, y], p)[0]));
  const level = (x, y, r) => { const z = heightAt(world, x, y); return heightAt(world, x, y, SOLID) - z < 0.3 && [[r, 0], [-r, 0], [0, r], [0, -r]].every(([u, v]) => Math.abs(heightAt(world, x + u, y + v) - z) < 0.12); };
  const doors = world.doors.map(({ x, y }) => [x, y]), stops = world.buses.stops.map(({ x, y }) => [x, y]), gates = (world.gates ?? []).flatMap(({ p }) => p);
  /** Whether something `r` metres round may be put at a place. */
  const free = (x, y, r, { apart = 0.5, wall = 0.1 } = {}) => x > 30 && y > 30 && x < world.w - 30 && y < world.h - 30 && roomFor(solids, x, y, r + wall) && edge(x, y) > r + 0.08 && walked(x, y) > r + PASS && from(world.seats.map((s) => [s.x, s.y]), x, y) > r + BENCH && from(stops, x, y) > r + STOP && from(doors, x, y) > r + DOOR && from(ends, x, y) > r + 1.6 && from(gates, x, y) > r + 1.2
    && taken.every((o) => Math.hypot(o.x - x, o.y - y) > r + o.r + apart) && level(x, y, r);
  return { solids, roads, taken, edge, walked, from, free };
}

/** Everything but the works: `comes` with the hours, `stays` for days, and the `board`s that were always out, now with a shop to go in to. */
export function lived(world) {
  const { solids, roads, taken, edge, walked, free } = about(world), mains = roads.filter(({ main }) => main), comes = [], stays = [];
  const put = (list, one, r) => { list.push({ ...one, x: round(one.x), y: round(one.y), f: turn(one.f) }); taken.push({ x: one.x, y: one.y, r }); return one; };
  const shops = world.shops.filter(({ wall: [ax, ay, bx, by] }) => Math.hypot(bx - ax, by - ay) > 2.4).map((shop) => { const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], out = [u[1], -u[0]]; return { shop, l, out, f: bearing(...out), at: (s, d) => [ax + u[0] * s + out[0] * d, ay + u[1] * s + out[1] * d] }; });
  /** The middles of the doors in a front, as metres from its left: the shop's own, and the one to the flats over it. */
  const waysIn = ({ entry, door, panes }, l) => { const from = 0.15 + (entry?.wide ?? 0), n = door?.pane ?? door; return [...(entry ? [0.1 + entry.wide / 2] : []), ...(door?.s ? [door.s] : n > 0 && n < 1 ? [l * n] : n < panes ? [from + ((l - 0.15 - from) / panes) * (n + 0.5)] : [])]; };
  /** The first free place before a shop: by its "wall", clear of its doors, or by the "kerb". */
  const before = ({ shop, l, at }, by, r, more) => {
    const doors = waysIn(shop, l);
    for (const s of [0.12, 0.88, 0.25, 0.75, 0.38, 0.62, 0.5].map((k) => k * l)) for (const d of by === "kerb" ? Array.from({ length: 45 }, (_, i) => 1.4 + i * 0.25) : [r + 0.24, r + 0.45, r + 0.8]) {
      const [x, y] = at(s, d);
      if (by === "kerb") { const e = edge(x, y, mains); if (e < r + 0.1) break; if (e > r + 0.75) continue; } else if (s < r || s > l - r || doors.some((d) => Math.abs(s - d) < r + 0.55)) continue;
      if (free(x, y, r, more)) return [x, y];
    }
    return null;
  };
  const hours = ({ hours: h }) => (h ? { opens: h.opens, shuts: h.shuts, always: h.always } : { opens: 540, shuts: 1080 }), of = (...trades) => shops.filter(({ shop }) => trades.includes(shop.trade) && shop.open !== "shutter");

  // The boards of the photographs stay where they are and go in with the shop that is nearest.
  const boards = world.street.filter(({ k }) => k === "board");
  for (const { k, x, y, f, ...look } of boards) { const near = shops.map((s) => [Math.hypot(...s.at(s.l / 2, 0).map((v, i) => v - [x, y][i])), s]).sort((a, b) => a[0] - b[0])[0][1]; put(comes, { k: "menu", x, y, f, ...hours(near.shop), look }, 0.42); }
  for (const s of of(...CAFES, "barber")) { if (comes.filter(({ k }) => k === "menu").length > 15 || (s.shop.trade === "barber" && comes.length % 3)) continue; const q = before(s, "wall", 0.42) ?? before(s, "kerb", 0.42); if (q) put(comes, { k: "menu", x: q[0], y: q[1], f: s.f + 90, ...hours(s.shop), for: s.shop.trade === "inn" ? "pub" : s.shop.trade === "barber" ? "barber" : "cafe" }, 0.42); }
  for (const s of of(...EATS)) for (let n = 0; n < 2; n++) { const q = before(s, "kerb", 0.5, { apart: 0.25 }); if (q) put(comes, { k: "moped", x: q[0], y: q[1], f: s.f + 90 + (n ? 8 : -6), ...hours(s.shop) }, 0.7); }
  for (const s of of(...GROCERS)) {
    const q = before(s, "wall", 0.4); if (q) put(comes, { k: "crates", x: q[0], y: q[1], f: s.f, ...hours(s.shop) }, 0.4);
    const t = before(s, "wall", 0.55) ?? before(s, "kerb", 0.55); if (t) put(comes, { k: "trolley", x: t[0], y: t[1], f: s.f + 78, ...hours(s.shop) }, 0.55);
  }
  for (const s of of("cafe", "groceries", "convenience", "bakery", "newsagent")) { if (s.shop.hours?.always) continue; const q = before(s, "wall", 0.36); if (q) put(comes, { k: "trays", x: q[0], y: q[1], f: s.f, ...hours(s.shop) }, 0.36); }
  for (const s of shops.filter(({ shop }) => !QUIET.includes(shop.trade)).sort((a, b) => EATS.concat(GROCERS, CAFES).includes(b.shop.trade) - EATS.concat(GROCERS, CAFES).includes(a.shop.trade))) {
    if (comes.some((o) => o.k === "bags" && Math.hypot(...s.at(s.l / 2, 3).map((v, i) => v - [o.x, o.y][i])) < 9)) continue;
    const q = before(s, "kerb", 0.62) ?? before(s, "wall", 0.62);
    if (q) put(comes, { k: "bags", x: q[0], y: q[1], f: s.f, ...hours(s.shop), ...(EATS.concat(GROCERS).includes(s.shop.trade) && { food: 1 }) }, 0.62);
  }
  // A bin fills up, and a broken umbrella ends in it or beside it.
  for (const { x, y } of world.bins) if (walked(x, y) < 14 && walked(x, y) > 0.95) stays.push({ k: "umbrella", x: round(x), y: round(y), f: turn(x * 97) });

  // Boards of estate agents stick out from the wall over the shops, and stand on a post before a house in a side road.
  const tall = ([x, y]) => world.buildings.some(({ p, h, t }) => t !== "shed" && h > 6.4 && p.some((q, i) => nearest([x, y], [q, p[(i + 1) % p.length]])[0] < 0.4));
  let last = null;
  for (const s of shops.sort((a, b) => a.shop.wall[1] - b.shop.wall[1])) { const e = 0.3, q = s.at(e, 0); if ((last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 7) || s.shop.top > 4 || !tall(q)) continue; last = q; stays.push({ k: "agent", x: round(q[0]), y: round(q[1]), f: turn(s.f), up: 4.75 }); }
  for (const { wall: [ax, ay, bx, by] } of world.sides) {
    const l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], mid = [(ax + bx) / 2, (ay + by) / 2];
    if (walked(...mid) > 60 || stays.some((o) => o.k === "agent" && Math.hypot(o.x - mid[0], o.y - mid[1]) < 9)) continue;
    spot: for (const d of [1.6, 1.2, 2.2, 0.9]) for (const s of [0.3, 0.7]) { const [x, y] = [ax + u[0] * l * s + u[1] * d, ay + u[1] * l * s - u[0] * d]; if (!free(x, y, 0.12)) continue; put(stays, { k: "agent", x, y, f: bearing(u[1], -u[0]) + 90 }, 0.12); break spot; }
  }
  // Places on the railings that somebody going by would see, looking out at them.
  for (const { p, k, h } of world.rails) if (k === "rail") for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], l = Math.hypot(p[i][0] - ax, p[i][1] - ay), u = [(p[i][0] - ax) / l, (p[i][1] - ay) / l];
    for (let s = 1.2; s < l - 1; s += 2.4) {
      const x = ax + u[0] * s, y = ay + u[1] * s, side = walked(x + u[1], y - u[0]) < walked(x - u[1], y + u[0]) ? 1 : -1, n = [u[1] * side, -u[0] * side];
      if (walked(x, y) > 5 || stays.some((o) => o.k === "rail" && Math.hypot(o.x - x, o.y - y) < 7) || world.seats.some((o) => Math.hypot(o.x - x, o.y - y) < 1.4)) continue;
      stays.push({ k: "rail", x: round(x), y: round(y), f: turn(bearing(...n)), h });
    }
  }
  // Something big that nobody has room for any more, against a wall round a corner.
  for (const { wall: [ax, ay, bx, by] } of world.sides) {
    const l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], [x, y] = [(ax + bx) / 2 + u[1] * 0.45, (ay + by) / 2 - u[0] * 0.45];
    if (l < 3 || walked(x, y) > 28 || shops.some((o) => nearest([x, y], [o.at(0, 0), o.at(o.l, 0)])[0] < 3) || stays.some((o) => o.k === "mattress" && Math.hypot(o.x - x, o.y - y) < 45) || ![-0.6, 0, 0.6].every((s) => free(x + u[0] * s, y + u[1] * s, 0.28, { wall: 0.02 }))) continue;
    put(stays, { k: "mattress", x, y, f: bearing(u[1], -u[0]) }, 0.8);
  }
  for (const { x, y, f, no, arrow, panels, disc } of world.street.filter(({ k }) => k === "sign")) { const at = no ?? arrow ?? panels?.[0]?.y; if (at && !(disc && !panels)) stays.push({ k: "stickers", x, y, f, at, wide: no ? 0.17 : arrow ? 0.18 : Math.min(0.4, panels[0].wide * 0.4) }); }

  // Where the paving has been up and what went back was tarmac: a strip out from a front, or a square round something in the ground.
  const patches = [], paved = (x, y) => edge(x, y) > 0.15 && roomFor(solids, x, y, 0.1);
  shops.forEach((s, i) => { const v = (n) => { const r = Math.sin(i * 91.7 + n * 13.1) * 43758.5453; return r - Math.floor(r); }; if (v(1) > 0.3) return; const at = s.l * (0.2 + 0.6 * v(2)), from = 0.5 + v(3) * 1.5, to = from + 0.7 + v(4) * 2.4, p = [s.at(at, from), s.at(at, to)]; if ([0, 0.25, 0.5, 0.75, 1].every((t) => paved(p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t))) patches.push({ p: p.map((q) => q.map(round)), w: round(0.45 + v(5) * 0.5), on: v(6) > 0.5 ? "tar" : "tarred" }); });
  return { comes, stays, patches };
}

/** The places for works, of which one at most is in use: what stands there, what it does to the traffic, and the way that people walk round it. */
export function works(world) {
  const { edge, from, solids } = about(world), mains = world.lines.filter(({ main, w }) => main && w >= 9), { parked, posts } = kerbside(world), out = [], stops = world.buses.stops.map(({ x, y }) => [x, y]), seats = world.seats.map(({ x, y }) => [x, y]);
  const lines = world.signals.flatMap((s) => [...s.lines, ...s.walks.flatMap(({ a, b }) => [a, b])]).concat(world.crossings.flatMap(({ a, b }) => [a, b])), others = world.lines.filter(({ k, main }) => !main && (k === "road" || k === "service"));
  /** Nobody digs before the war memorial. */
  const solemn = (x, y) => Math.hypot(world.north.obelisk.x - x, world.north.obelisk.y - y) < 60;
  const apart = (x, y, far) => out.every((o) => Math.hypot(o.x - x, o.y - y) > far), empty = (list) => list.every((one) => stood(one).every((s) => { const pts = s.a ? [s.a, s.b] : s.w ? [-1, 0, 1].flatMap((i) => [-1, 1].map((j) => { const t = (s.f * Math.PI) / 180, u = (i * s.w) / 2, v = (j * s.d) / 2; return [s.x + Math.cos(t) * u + Math.sin(t) * v, s.y - Math.sin(t) * u + Math.cos(t) * v]; })) : [[s.x, s.y]]; return pts.every(([x, y]) => roomFor(solids, x, y, 0.1)); }));
  /** How much further out than the map has it the kerb is, or nothing where it does not go straight on for as long as the works do. */
  const inset = (mx, my, u, w) => { const [a, b, c] = [-4, 0, 4].map((n) => { const t = w / 2 - 0.3, k = world.kerbs.near(mx + u[0] * n - u[1] * t, my + u[1] * n + u[0] * t); return k ? -k.d - 0.3 : NaN; }); return Math.max(a, b, c) - Math.min(a, b, c) < 0.25 && Math.abs(b) < 1.5 ? b : NaN; };
  // At the kerb of the high street, on either side.
  for (const { p, w } of mains) for (const s of [1, -1]) for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], l = Math.hypot(p[i][0] - ax, p[i][1] - ay), u = [((p[i][0] - ax) / l) * s, ((p[i][1] - ay) / l) * s], f = bearing(...u);
    for (let d = 6; d < l - 6; d += 4) {
      const on = s > 0 ? d : l - d, [mx, my] = [ax + (p[i][0] - ax) * (on / l), ay + (p[i][1] - ay) * (on / l)], left = w / 2 - 0.97 + inset(mx, my, u, w), x = mx - u[1] * left, y = my + u[0] * left;
      if (left !== left) continue;
      const near = (side) => from(world.buses.stops.filter((o) => (u[0] * (o.y - my) - u[1] * (o.x - mx) > 0) === side).map((o) => [o.x, o.y]), x, y);
      if (y < 230 || y > 1240 || solemn(x, y) || !apart(x, y, 90) || near(true) < 50 || near(false) < 22 || from(lines, x, y) < 38 || from(seats, x, y) < 9 || from(seats, x, y) > 75 || edge(x, y, others) < 9 || [...parked, ...posts].some((o) => Math.hypot(o.x - x, o.y - y) < 2.2)) continue;
      const site = { x: round(x), y: round(y), f: turn(f), road: 1 }, kinds = ["hole", "skip"].filter((kind) => { const things = laid({ ...site, kind }); return things.every((o) => world.kerbs.on(o.x, o.y)) && empty(things.filter(({ k }) => k !== "lamp")); });
      if (kinds.length && [...world.routes, ...world.buses.lines].filter((q) => eased(q, site) !== q).length > 2) out.push({ ...site, kinds });
    }
  }
  // On the footway, where the way people walk is worked out again with the works in it.
  const around = (things) => {
    const lines2 = strolls({ ...world, today: { stays: things } });
    if (lines2.length !== world.strolls.length) return null;
    const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], ways = [];
    for (const [n, p] of world.strolls.entries()) { const q = lines2[n]; let a = 0, b = 0; while (a < p.length && same(p[a], q[a])) a++; if (a === p.length && a === q.length) continue; while (b < p.length - a && b < q.length - a && same(p.at(-1 - b), q.at(-1 - b))) b++; ways.push({ line: n, from: a, to: p.length - b, p: q.slice(a, q.length - b) }); }
    return ways.length && ways.every(({ p, line, from: a, to }) => [...p, ...world.strolls[line].slice(a, to)].every(([x, y]) => Math.hypot(x - things[0].x, y - things[0].y) < 70)) ? ways : null;
  };
  let tried = 0;
  const footway = out.length;
  for (const p of world.strolls) for (let i = 12; i + 12 < p.length && out.length < footway + 4 && tried < 12; i += 9) {
    const [x, y] = p[i], [dx, dy] = [p[i + 2][0] - p[i - 2][0], p[i + 2][1] - p[i - 2][1]], f = bearing(dx, dy);
    if (solemn(x, y) || !apart(x, y, 130) || from(stops, x, y) < 16 || from(lines, x, y) < 14 || from(seats, x, y) < 7 || from(seats, x, y) > 40 || edge(x, y) < 1.3) continue;
    const site = { x: round(x), y: round(y), f: turn(f), kinds: ["trench"] }, things = laid({ ...site, kind: "trench" });
    if (!empty(things)) continue;
    tried++;
    const ways = around(things);
    if (ways) out.push({ ...site, ways });
  }
  // Scaffolding against a front, for people to walk under or past.
  const before = out.length;
  tried = 0;
  for (const shop of world.shops) {
    const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], n = [u[1], -u[0]], [x, y] = [(ax + bx) / 2, (ay + by) / 2], b = world.buildings.find(({ p }) => p.some((q, i) => nearest([x, y], [q, p[(i + 1) % p.length]])[0] < 0.3));
    if (l < 4.4 || l > 10.5 || shop.awning || shop.room || shop.top > 4 || !(b?.h > 7) || solemn(x, y) || !apart(x, y, 70) || out.length >= before + 4 || tried >= 12 || from(stops, x, y) < 11 || from(seats, x, y) < 9 || from(seats, x, y) > 70) continue;
    const site = { x: round(x), y: round(y), f: turn(bearing(...n)), kinds: ["scaffold"], wide: round(l - 0.1), high: Math.min(9.5, round(b.h - 0.6)) }, things = laid({ ...site, kind: "scaffold" });
    if (!empty(things)) continue;
    tried++;
    const same = around(things), clear = stood(things[0]).every((s) => world.strolls.every((p) => nearest([s.x, s.y], p)[0] - s.r > 0.3));
    if (same || clear) out.push({ ...site, ...(same && { ways: same }) });
  }
  return out;
}
