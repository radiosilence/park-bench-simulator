import { heightAt, isLeafy, GROUND, SOLID } from "./world.js";
import { bustle } from "./routes.js";
import { coverAt } from "./afternoon.js";
import { closed, isLit, lightsAt } from "./hours.js";

// What can be heard from where, and how loudly, for site/src/sound.js to make. Levels are gains; nothing here makes a sound.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), eased = (v, from, to) => { const k = clamp((v - from) / (to - from)); return k * k * (3 - 2 * k); };
const DAY = 1440, rad = Math.PI / 180;
/** Minutes since a time of day, from half a day before it to half a day after. */
const since = (t, at) => ((((t - at + DAY / 2) % DAY) + DAY) % DAY) - DAY / 2;

/** What is left of something `far` metres off that carries as far as `reach`. */
export const carry = (far, reach = 14) => 1 / (1 + (Math.max(0, far) / reach) ** 1.5);

/** Something tall enough to be round the corner of: how much of it is on the line between two places, from 0 to 1. */
export function between(world, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  let hit = 0;
  for (let s = 1.5; s < d - 1.5 && hit < 4; s += 1.5) {
    const x = ax + ((bx - ax) * s) / d, y = ay + ((by - ay) * s) / d;
    if (x < 1 || y < 1 || x > world.w - 2 || y > world.h - 2) continue;
    if (heightAt(world, x, y, SOLID) - heightAt(world, x, y, GROUND) > 2.6) hit++;
  }
  return hit / 4;
}

/** Where a place is from somebody who faces `yaw` degrees: metres, which side from -1 on the left to 1, and how much is in the way. */
export function whereFrom(world, me, x, y) {
  const dx = x - me.x, dy = y - me.y, far = Math.hypot(dx, dy);
  // Nothing within arm's reach is on one side only.
  return { far, side: 0.85 * Math.sin(Math.atan2(dx, dy) - me.yaw * rad) * Math.min(1, far / 2.5), shut: far > 90 ? 0 : between(world, me.x, me.y, x, y) };
}

const RAYS = 16;
/** How much a street gives back of a sound made in it, from 0 for open grass to 1 between two rows of houses. */
export function walled(world, x, y) {
  const floor = heightAt(world, x, y, GROUND), met = [];
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * Math.PI * 2, dx = Math.sin(a), dy = Math.cos(a);
    let d = 1.5;
    for (; d < 34; d += 1.5) { const u = x + dx * d, v = y + dy * d; if (u < 1 || v < 1 || u > world.w - 2 || v > world.h - 2) { d = 34; break; } if (heightAt(world, u, v, SOLID) - floor > 3) break; }
    met.push(d >= 34 ? 0 : 1 - (d / 34) * 0.5);
  }
  let facing = 0;
  for (let i = 0; i < RAYS / 2; i++) facing += Math.min(met[i], met[i + RAYS / 2]);
  return clamp((facing / (RAYS / 2)) * 1.5 + (met.reduce((a, b) => a + b, 0) / RAYS) * 0.35);
}

/** What keeps the rain off a place, or null: a bus shelter, the awning of a shop, or a tree with leaves on it. */
export function coverOf(world, x, y, leaf = 1) {
  for (const s of world.north?.shelters ?? []) {
    const f = s.f * rad, dx = x - s.x, dy = y - s.y;
    if (Math.abs(dx * Math.cos(f) - dy * Math.sin(f)) < 2.2 && Math.abs(dx * Math.sin(f) + dy * Math.cos(f)) < 1) return "shelter";
  }
  for (const { awning, wall } of world.shops ?? []) {
    if (!awning) continue;
    const [ax, ay, bx, by] = wall;
    if (Math.abs(ax - x) + Math.abs(ay - y) > 40) continue;
    const l = Math.hypot(bx - ax, by - ay), u = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, out = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l;
    if (u > 0 && u < l && out > -0.2 && out < (awning.reach ?? 1.15) + 0.15) return "awning";
  }
  return isLeafy(world, x, y) && coverAt(world, x, y, leaf) > 0.45 ? "leaves" : null;
}

/** Rain by what it falls on. `grass` is how much of the ground about is soft, `seated` whether there is a bench under them. */
export function rainOn({ rain = 0, drips = 0, lying = 0 }, { cover = null, grass = 0, leaf = 1, trees = 0, seated = false } = {}) {
  const wet = Math.min(1, Math.sqrt(rain / 6)), under = cover === "shelter" || cover === "awning", open = under ? 0.55 : cover ? 0.7 : 1, bare = 1 - 0.8 * Math.min(1, lying / 3);
  return {
    wash: wet * open,
    slabs: wet * open * (1 - grass) * bare, grass: wet * open * grass * bare,
    leaves: wet * leaf * (cover === "leaves" ? 1 : 0.6 * trees),
    shelter: cover === "shelter" ? wet : 0, awning: cover === "awning" ? wet : 0,
    bench: seated && !cover ? wet : 0, hood: cover ? 0 : wet,
    drips: Math.max(drips, under && rain > 0.05 ? 0.7 : 0),
  };
}

/** What never stops: the far roar of the roads, the hum that a city has at any hour, wind in twigs and in leaves, and the hush of a park. */
export function bedsOf({ town, t, sky: { wind = 2, lying = 0, wet = 0 } = {}, gust = 0.5, leaf = 1, above = false }) {
  const busy = bustle(t).cars, thick = 1 - 0.45 * Math.min(1, lying / 4), blows = clamp((wind - 0.6) / 9) ** 0.8 * (0.35 + 0.65 * gust);
  return {
    roar: thick * (town ? 0.012 + 0.21 * busy : 0.005 + 0.046 * busy) * (above ? 1.25 : 1),
    hiss: thick * wet * busy * (town ? 0.011 : 0.0016),
    hum: thick * (town ? 0.022 : 0.012),
    twigs: blows * (1 - 0.85 * leaf) * (town ? 0.35 : 1),
    leaves: blows * leaf * (town ? 0.4 : 1),
    air: (0.12 + 0.88 * blows) * (above ? 2.6 : 1),
    hush: town ? 0 : thick,
  };
}

/** Seconds from one to the next on the whole, or 0 when there are none, of what is heard now and then from far away. `m` is the month. */
export function often(t, { town, m, sunset, dawn }) {
  const h = (((t % DAY) + DAY) % DAY) / 60, busy = bustle(t).cars, dark = (((t - sunset) % DAY) + DAY) % DAY, night = dark > 40 && dark < dawn - sunset - 40, late = h >= 22.5 || h < 5;
  return {
    // The last train is home before one and the first is out after five.
    train: h > 0.7 && h < 5.4 ? 0 : h > 6.5 && h < 9.5 || h > 16 && h < 19.5 ? 150 : 260,
    plane: h > 23.4 || h < 4.7 ? 0 : 200,
    siren: late ? 540 : 380,
    // One car a long way off is the most there is to hear in the small hours.
    car: busy < 0.5 ? 34 + 60 * (1 - busy) : 0,
    owl: night && !town ? 70 : 0,
    vixen: night && (h >= 22 || h < 5) ? (m === 12 || m <= 2 ? 240 : 900) : 0,
  };
}

/** Birds by the light: all together before the sun is up, one robin at a time by day, and the blackbirds fussing at dusk. Numbers are from 0 to 1. */
export function birdsAt(t, { m, sunset, dawn, lamp = false, sky: { rain = 0, wind = 0 } = {} }) {
  const up = since(t, dawn), down = since(t, sunset), sings = [0.25, 0.45, 0.75, 1, 1, 0.9, 0.6, 0.25, 0.3, 0.35, 0.25, 0.2][m - 1], mind = 1 - Math.min(1, rain / 2 + Math.max(0, wind - 8) / 10), day = up > -45 && down < 15;
  return {
    chorus: mind * sings * eased(up, -55, -15) * (1 - eased(up, 25, 100)),
    dusk: mind * eased(down, -25, -2) * (1 - eased(down, 12, 34)),
    // By a lamp one goes on all night, with minutes between.
    robin: day ? mind : lamp ? 0.12 * mind : 0,
    pigeon: day ? mind : 0,
  };
}

/** The railway nearest a place, if the map has one: where it is closest, and which way it runs there. */
export function railwayBy(world, x, y) {
  let best = null, near = Infinity;
  for (const { k, p } of world.lines ?? []) if (k === "rail") for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    const u = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, l), at = [ax + ((bx - ax) * u) / l, ay + ((by - ay) * u) / l], d = Math.hypot(at[0] - x, at[1] - y);
    if (d < near) { near = d; best = { at, along: [(bx - ax) / l, (by - ay) / l], far: d }; }
  }
  return best;
}

/** The lamp close enough to be heard humming when nothing else is, or null. `lit` says whether lamps are on. */
export function lampBy(world, x, y, lit) {
  let best = null, near = 9;
  if (lit) for (const one of lightsAt(world, x, y)) if (one.kind !== "front") { const d = Math.hypot(one.x - x, one.y - y); if (d < near) { near = d; best = { x: one.x, y: one.y, far: d, cold: one.kind === "cold" }; } }
  return best;
}

const wallsOf = new WeakMap();
/** Every shutter within `reach` metres that is on its way up or down, with how far down it is. */
export function rollingBy(world, x, y, t, reach = 45) {
  if (!wallsOf.has(world)) wallsOf.set(world, (world.shops ?? []).filter(({ hours }) => hours?.roller).map((shop) => ({ shop, x: (shop.wall[0] + shop.wall[2]) / 2, y: (shop.wall[1] + shop.wall[3]) / 2 })));
  return wallsOf.get(world).filter((s) => Math.hypot(s.x - x, s.y - y) < reach).map((s) => ({ ...s, down: closed(s.shop, t) })).filter(({ down }) => down > 0 && down < 1);
}

const FRIDGES = 44; // metres off that the fridges of a grocer's are heard in the middle of the night
/** The shop that is loudest at its door, if it is open and close enough: a fryer within thirteen metres, or `cool` fridges, which carry further the fewer cars there are. */
export function motorBy(world, x, y, t) {
  let best = null, near = 1;
  for (const door of world.doors ?? []) { if (door.does === "pub" || door.does === "cafe") continue; const cool = door.does === "grocer", d = Math.hypot(door.x - x, door.y - y) / (cool ? 9 + (FRIDGES - 9) * (1 - Math.min(1, 1.6 * bustle(t).cars)) : 13); if (d < near && isLit(world.shops.find((s) => s.room && Math.hypot(s.door.x - door.x, s.door.y - door.y) < 1) ?? {}, t)) { near = d; best = { x: door.x, y: door.y, far: Math.hypot(door.x - x, door.y - y), cool }; } }
  return best;
}

/** How much of the talk in a pub gets out to somebody on the pavement by it while it is open, from 0 to 1. */
export function talkBy(world, x, y, t) {
  const door = (world.doors ?? []).find((d) => d.does === "pub" && Math.hypot(d.x - x, d.y - y) < 11);
  return door && isLit(world.shops.find((s) => s.room && Math.hypot(s.door.x - door.x, s.door.y - door.y) < 1), t) ? 0.4 * (1 - Math.hypot(door.x - x, door.y - y) / 11) : 0;
}

/** The seconds between one person and the next at the door of a grocer's: a minute or so in the afternoon, and seven of them at three in the morning. */
export const comings = (t) => 55 + 380 * (1 - Math.min(1, bustle(t).cars * 1.3));
