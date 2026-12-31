import * as THREE from "three";
import { wayRound } from "../sim/footing.js";
import { packed } from "../sim/hours.js";
import { along, linesOf } from "../sim/strollers.js";
import { atPub, houseOf, outsideOf } from "../sim/trade.js";
import { createHands, handy, through, walk } from "./errands.js";
import { bobble, cap, felt, flatCap } from "./people.js";
import { holeOf } from "./pubfront.js";
import { INDOORS } from "./vehicles.js";

// The pub of an evening: who goes in and comes out, who stands before it with a glass or a smoke, and who is seen in its windows. How many there are of each is in sim/trade.js.

const c = (hex) => new THREE.Color(hex), REACH = 240, CLOSE = 60, MOST = 9; // metres that there is anybody, which is too far for them to be seen to turn up, and that there is anybody in the windows, and how many are out of doors at once
const THINGS = ["glass", "smoke"], LOOKS = [
  { manner: { speed: 1.2, build: 1.08, arms: 0.5 }, coat: "#3d5a52", legs: "#3e4650", hair: "#5a4236", skirt: 0.62 },
  { manner: { speed: 1.15, tall: 0.96, arms: 0.45, hips: 1.2 }, coat: "#a8485a", legs: "#33404a", hair: "#2f2622", skin: "#a8714e", skirt: 0.46, head: { long: 0.07 } },
  { manner: { speed: 1.05, build: 1.2, arms: 0.4, curious: 0.7 }, coat: "#7a6a52", legs: "#4a4f55", hair: "#c9c2b2", skirt: 0.66, head: { beard: "#c9c2b2", draw: flatCap("#59604f") } },
  { manner: { speed: 1.3, tall: 1.05, arms: 0.55 }, coat: "#2f4b63", legs: "#59646b", hair: "#2f2622", skin: "#6b4230", skirt: 0.8, head: { draw: bobble("#d9a441", "#d9a441") } },
  { manner: { speed: 1.2, tall: 0.94, arms: 0.5, hips: 1.2 }, coat: "#d0a24a", legs: "#4a3f4f", hair: "#c27a3c", skirt: 0.55, collar: "#efe2c4", head: { bun: true } },
  { manner: { speed: 1.25, arms: 0.5, build: 0.95 }, coat: "#59646b", legs: "#2f3b44", hair: "#8a5a34", skirt: 0.78, open: false, head: { draw: cap("#8f4a45") } },
  { manner: { speed: 1.1, tall: 0.98, arms: 0.45 }, coat: "#6a4f7a", legs: "#3e4c58", hair: "#e3d9c8", skin: "#d9a077", skirt: 0.42, head: { long: 0.04 } },
  { manner: { speed: 1.15, tall: 1.02, build: 1.12, arms: 0.45 }, coat: "#8a5a3c", legs: "#46525c", hair: "#3b322e", skin: "#8b5a3d", skirt: 0.6, head: { draw: felt("#4d4438", "#a8485a") } },
  { manner: { speed: 1.35, tall: 1.01, arms: 0.6 }, coat: "#4f7a86", legs: "#5a5348", hair: "#4a3a30", skirt: 0.84, open: false, collar: "#33404a" },
].map((look) => handy(look, THINGS));

/** The windows, with whoever is behind them as shapes against the light: `inside(n)` says how many there are. */
function createWindows({ shop }, material, ground) {
  const [ax, ay, bx, by] = shop.wall, l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], z = ground((ax + bx) / 2 + u[1], (ay + by) / 2 - u[0]), bays = shop.bays.map(holeOf).filter((hole, i) => hole && shop.bays[i][0] === "window"), base = INDOORS + packed(shop.hours);
  const MANY = 16, EACH = 7 * 6, g = new THREE.BufferGeometry(), make = (name, n, fill) => { const a = new THREE.BufferAttribute(new Float32Array(MANY * EACH * n), n); fill?.(a); g.setAttribute(name, a); return a; };
  const position = make("position", 3).setUsage(THREE.DynamicDrawUsage), tint = make("tint", 3), INKS = ["#3b2a26", "#4a332a", "#33282c", "#54392b"].map(c);
  make("normal", 3, (a) => { for (let i = 0; i < a.count; i++) a.setXYZ(i, u[1], 0, u[0]); }); make("base", 1, (a) => a.array.fill(base));
  for (let i = 0; i < tint.count; i++) { const n = Math.floor(i / EACH), one = INKS[n % 4]; if (i % EACH >= 6 * 6) tint.setXYZ(i, 0.86, 0.6, 0.24); else tint.setXYZ(i, one.r, one.g, one.b); }
  const mesh = new THREE.Mesh(g, material), folk = Array.from({ length: MANY }, (_, i) => ({ hole: bays[(i * 3 + 1) % bays.length], at: ((i * 0.618) % 1) * 0.8 + 0.1, sits: i % 3 !== 0, seed: i * 2.7 }));
  mesh.frustumCulled = mesh.visible = false;
  let since = 1, n = 0;
  return {
    mesh,
    move(dt, many, clock) {
      mesh.visible = many > 0;
      if (!many || (since += dt) < 0.08) return;
      since = 0; n = 0;
      for (const one of folk.slice(0, many)) {
        const { hole, seed } = one, a = hole.s - hole.wide / 2 + 0.03, e = a + hole.wide - 0.06, d = 0.047 + (one.sits ? 0.004 : 0);
        // Whoever is on their feet has somewhere to be now and then, and those at the tables lean in to hear.
        const s = one.sits ? hole.s + (one.at - 0.5) * hole.wide + 0.02 * Math.sin(clock * 0.7 + seed) : hole.s + hole.wide * 0.62 * Math.sin(clock * 0.11 + seed + 0.8 * Math.sin(clock * 0.23 + seed)), top = (one.sits ? 1.5 : 1.86) + 0.012 * Math.sin(clock * 1.3 + seed), nod = 0.018 * Math.sin(clock * 0.9 + seed * 2), sip = Math.max(0, Math.sin(clock * 0.35 + seed) - 0.8) * 5;
        const quad = (p) => { for (const i of [0, 1, 2, 0, 2, 3]) { const x = Math.max(a, Math.min(e, p[i][0])), y = Math.max(hole.sill, p[i][1]); position.setXYZ(n++, ax + u[0] * x + u[1] * d, z + y, -(ay + u[1] * x - u[0] * d)); } };
        const w = 0.21 + 0.02 * Math.sin(seed), y = top - 0.27, hx = s + nod;
        quad([[s - w, hole.sill], [s + w, hole.sill], [s + w * 0.98, y - 0.08], [s - w * 0.98, y - 0.08]]); quad([[s - w * 0.98, y - 0.08], [s + w * 0.98, y - 0.08], [s + w * 0.5, y], [s - w * 0.5, y]]); quad([[s - 0.05, y - 0.02], [s + 0.05, y - 0.02], [hx + 0.05, y + 0.08], [hx - 0.05, y + 0.08]]);
        quad([[hx - 0.05, y + 0.04], [hx + 0.05, y + 0.04], [hx + 0.095, y + 0.12], [hx - 0.095, y + 0.12]]); quad([[hx - 0.095, y + 0.12], [hx + 0.095, y + 0.12], [hx + 0.09, y + 0.2], [hx - 0.09, y + 0.2]]); quad([[hx - 0.09, y + 0.2], [hx + 0.09, y + 0.2], [hx + 0.045, top], [hx - 0.045, top]]);
        const side = Math.sin(seed * 3) > 0 ? 1 : -1, gx = s + side * (0.27 - 0.2 * sip), gy = y - 0.24 + 0.3 * sip; quad([[gx - 0.035, gy], [gx + 0.035, gy], [gx + 0.04, gy + 0.13], [gx - 0.04, gy + 0.13]]);
      }
      position.clearUpdateRanges(); position.addUpdateRange(0, n * 3); position.needsUpdate = true; g.setDrawRange(0, n);
    },
  };
}

export function createInn({ world, doors, ...made }) {
  const house = houseOf(world), NOBODY = { shapes: [], move() {} };
  if (!house?.door) return NOBODY;
  const { shop, door } = house, { date } = world.today, spots = outsideOf(world, house).map((spot) => ({ ...spot, who: null })), way = { door, from: [door.at[0] + door.out[0] * 0.9, door.at[1] + door.out[1] * 0.9] }, windows = createWindows(house, made.material, made.ground), crew = createHands(made, LOOKS, 810), lines = linesOf(world);
  made.group.add(windows.mesh);
  // The line of the pavement that goes by the door, and how far along it that is.
  const by = lines.flatMap((line) => line.p.map(([x, y], i) => ({ line, u: line.at[i], far: Math.hypot(x - way.from[0], y - way.from[1]) }))).sort((a, b) => a.far - b.far)[0];
  let others = () => [], hides = () => false, clock = 0, checks = 0, comes = 4, was = null, near = false, now = { inside: 0, outside: 0, smoke: 0, hour: 0 };
  const inside = [door.at[0] - door.out[0] * 0.9, door.at[1] - door.out[1] * 0.9], opens = { doors, get others() { return others; } };

  /** Stands about with whoever else is there, looking at one of them or at the road, until there is a reason to go. */
  function* stands(who, spot, until) {
    let look = null, turns = 0;
    for (let t = 0; t < until && !who.calls;) {
      if (turns <= t) { turns = t + 2.5 + Math.random() * 5; const friends = spots.filter((o) => o !== spot && o.who && o.group === spot.group); const one = friends[Math.floor(Math.random() * friends.length)]; look = one && Math.random() < 0.75 ? one.who.p : null; }
      const [x, y, z] = look?.at ?? [0, 0, 0];
      t += yield { to: [spot.x, -spot.y], face: spot.yaw + 0.12 * Math.sin(t * 0.3 + spot.x), speed: 0.6, ...(look && { look: [x, y + 1.5, z] }) };
    }
  }
  function* out(who, spot, load, here) {
    const path = wayRound(world, way.from, [spot.x, spot.y], {}) ?? [[spot.x, spot.y]];
    who.p.things.load = load;
    if (!here) { yield* through(who, way, true, opens); yield* walk(who, path, { others, speed: 0.95 }); }
    yield* stands(who, spot, load === "smoke" ? 70 + Math.random() * 110 : 200 + Math.random() * 400);
    if (load === "smoke") who.p.things.load = null;
    spot.who = null;
    yield* walk(who, [...path].reverse().slice(1), { others });
    yield* through(who, way, false, opens);
  }
  /** The places on the pavement between the door and `far` metres off, `dir` 1 or -1 along the line, somewhat to one side of it. */
  const pavement = (dir, far) => { const list = []; for (let d = 0; d <= far; d += 3) { const u = by.u + dir * d; if (u < 1 || u > by.line.long - 1) break; const { x, y } = along(by.line, u, 0.35 * dir); list.push([x, y]); } return list; };
  function* arrives(who, places) { const last = wayRound(world, places.at(-1), way.from, {}); if (!last) return; yield* walk(who, [...places.slice(1), ...last], { others }); yield* through(who, way, false, opens); }
  function* leaves(who, dir) {
    yield* through(who, way, true, opens);
    const places = pavement(dir, 240), first = wayRound(world, way.from, places[2] ?? places[0], {});
    if (!first) { yield* through(who, way, false, opens); return; }
    yield* walk(who, first, { others });
    for (const [i, place] of places.slice(3).entries()) { yield* walk(who, [place], { others, stop: 0.4 }); if (i > 5 && hides(who.p.at[0], -who.p.at[2])) return; }
    while (!hides(who.p.at[0], -who.p.at[2])) yield {};
  }
  const hire = () => crew.free(MOST);
  /** Has somebody take one of the places outside, or finds them there already. */
  function send(load, here) {
    const free = spots.filter((o) => !o.who), beside = free.filter((o) => spots.some((p) => p.who && p.group === o.group)), list = beside.length && Math.random() < 0.8 ? beside : free, spot = list[Math.floor(Math.random() * list.length)], who = spot && hire();
    if (!who) return;
    spot.who = who; who.calls = false; who.stands = spot; who.load = load;
    crew.start(who, here ? [spot.x, spot.y] : inside, here ? spot.yaw : door.yaw, out(who, spot, load, here));
  }
  const clear = () => { for (const who of crew.all) if (who.on) crew.stop(who); for (const spot of spots) spot.who = null; };

  return {
    get shapes() { return crew.shapes; },
    get about() { return crew.about; },
    get now() { return now; },
    move(dt, { at, t, now: air, cut, seen, hides: unseen, about, within }) {
      others = about; hides = unseen; clock += dt;
      const far = Math.hypot(at.x - door.at[0], at.y - door.at[1]), here = far < REACH, jumped = was === null || cut || Math.abs(t - was) > 2 || (here && !near), indoors = within === shop;
      was = t; near = here;
      if (!here) { if (crew.all.some((o) => o.on)) clear(); windows.mesh.visible = false; return; }
      if (jumped) { clear(); checks = 0; }
      if ((checks -= dt) <= 0) {
        checks = 1;
        now = atPub(shop, date, t, air);
        const there = spots.filter((o) => o.who);
        if (jumped) for (let i = 0; i < now.outside; i++) send(i < now.smoke ? "smoke" : "glass", true);
        else if (there.length > now.outside) { if (Math.random() < 0.15) there[Math.floor(Math.random() * there.length)].who.calls = true; }
        else if (there.length < now.outside && !indoors && Math.random() < 0.12) send(there.filter((o) => o.who.load === "smoke").length < now.smoke ? "smoke" : "glass", false);
      }
      if (!indoors && now.hour && (comes -= dt) < 0) {
        comes = (3600 / now.hour) * (0.35 + Math.random() * 0.9);
        const dir = Math.random() < 0.5 ? 1 : -1, goes = Math.random() < (now.full > 0.6 || t % 1440 < 1230 ? 0.4 : 0.7), who = hire();
        if (who && goes) crew.start(who, inside, door.yaw, leaves(who, dir));
        else if (who) { const places = pavement(dir, 24 + Math.random() * 50).reverse(); if (places.length > 4 && hides(...places[0])) crew.start(who, places[0], Math.atan2(places[1][0] - places[0][0], places[1][1] - places[0][1]), arrives(who, places)); }
      }
      crew.move(dt, seen);
      windows.move(dt, indoors || far > CLOSE ? 0 : now.inside, clock);
    },
  };
}
