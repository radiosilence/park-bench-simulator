import { stood } from "../sim/solid.js";
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial, thin } from "./plate.js";
import { END } from "./sitter.js";
import { heightAt, fenced, SOLID } from "../sim/world.js";
import { crosses, wayTo } from "../sim/gates.js";
import { linesOf, onward } from "../sim/strollers.js";
import { passing, WANTS, NEIGHBOURS as TASTES } from "../sim/taste.js";
import { createPerson, FIGURES, PASSERS, CALLERS } from "./people.js";
import { createCarriers, HAULIERS } from "./carriers.js";
import { createDog, DOGS } from "./dogs.js";
import { createRegulars, PHILS, REGULARS } from "./regulars.js";
import { createFriends } from "./friends.js";
import { standing } from "../sim/friends.js";
import { regularOf, WET } from "../sim/regulars.js";
import { underRoost } from "../sim/pigeons.js";
import { createUmbrellas } from "./umbrellas.js";
import { clamp } from "./motion.js";
import { blocksOf } from "../sim/hang.js";
import { air } from "./lead.js";

const NIGH = 8, FAINT = 60; // metres within which somebody out of the picture may still throw a shadow into it, and beyond which whoever turns up on a bench may do so by degrees
const GROUND = 2.2; // how much harder it blows along the ground than the smoke is let go
const c = (hex) => new THREE.Color(hex), v3 = (...p) => new THREE.Vector3(...p), rad = Math.PI / 180;
const ball = (b, x, y, z, sx, sy, sz, colour) => b.add(new THREE.SphereGeometry(1, 16, 12), colour, new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion(), v3(sx, sy, sz)));

// --- a cat, asleep in a ring.
export const CATS = [["#d98c3f", "#b86a2b", "#f3e3c4"], ["#59646b", "#434d54", "#f3ead6"], ["#3b434a", "#2f373d", "#3b434a"], ["#cfc4ad", "#a89a80", "#f3ead6"]];
export function catParts([coat, stripe, bib]) {
  const b = builder(), COAT = c(coat), STRIPE = c(stripe), ring = [];
  for (let i = 0; i <= 14; i++) { const a = -0.6 + (i / 14) * 4.6, r = 0.028 + 0.052 * Math.sin(Math.min(1, i / 9) * Math.PI * 0.62); ring.push([Math.cos(a) * 0.105, 0.07 - 0.012 * (i > 11), Math.sin(a) * 0.085, i > 11 ? 0.03 : r]); }
  b.tube(ring, COAT, { sides: 12 });
  ball(b, -0.01, 0.075, 0.0, 0.125, 0.06, 0.1, COAT);
  for (const [x, z] of [[-0.07, 0.05], [-0.015, 0.07], [0.045, 0.06]]) b.tube([[x, 0.131, z * 0.2, 0.012], [x * 1.25, 0.105, z * 1.05, 0.012]], STRIPE, { sides: 6 });
  ball(b, 0.09, 0.085, -0.055, 0.05, 0.044, 0.048, COAT);
  ball(b, 0.108, 0.072, -0.088, 0.024, 0.018, 0.016, c(bib));
  for (const k of [-1, 1]) { const x = 0.09 + k * 0.028; b.tri([x - 0.018, 0.115, -0.052], [x + 0.018, 0.115, -0.052], [x + k * 0.008, 0.155, -0.045], STRIPE); b.tri([x - 0.016, 0.115, -0.038], [x + 0.016, 0.115, -0.038], [x + k * 0.008, 0.155, -0.045], COAT); b.tube([[x - 0.01, 0.087, -0.1, 0.0022], [x, 0.083, -0.103, 0.0022], [x + 0.01, 0.087, -0.1, 0.0022]], c("#2f3b44"), { sides: 4 }); }
  b.tube([[-0.03, 0.05, 0.09, 0.022], [0.06, 0.045, 0.105, 0.019], [0.13, 0.05, 0.05, 0.016], [0.145, 0.055, -0.02, 0.011]], STRIPE, { sides: 9 });
  return b;
}

/** A hand held out towards a place, as far as is polite. */
function reachTo(b, spot) { const s = b.chestAt(0, 0.34, 0.05), d = [spot[0] - s[0], spot[1] - s[1], spot[2] - s[2]], k = 0.46 / Math.hypot(...d); return { at: [s[0] + d[0] * k, s[1] + d[1] * k, s[2] + d[2] * k], pole: [0, -1, -0.2] }; }

/** What the regulars do on the bench about a can being opened. */
const CHEERS = { perry: "toasts", doreen: "advises" };

/** Everybody but the sitter: who walks by, who sits down, the dog, the cats, and the leaves coming off the trees. */
export function createLife({ world, plate, casts, ground, seats, wind, camera, palette, date, lanes, sky, calm = false, sight }) {
  const group = new THREE.Group(), near = new THREE.Group(), material = solidMaterial(plate, { near: true, fades: true }), lines = linesOf(world), at = (x, y) => heightAt(world, Math.min(world.w - 2, Math.max(1, x)), Math.min(world.h - 2, Math.max(1, y)));
  const mesh = (b) => { const m = new THREE.Mesh(b.geometry(), material); m.frustumCulled = false; return m; };
  // Nobody's way is through a place where something may be put out while they are on it.
  const left = [...(world.lived?.comes ?? []), ...(world.today?.stays ?? [])].filter((o) => stood(o).length);
  const free = (x, y) => x > 2 && y > 2 && x < world.w - 2 && y < world.h - 2 && heightAt(world, x, y, SOLID) - at(x, y) < 0.45 && !fenced(world, x, y, 0.45) && !left.some((o) => Math.abs(o.x - x) < 0.95 && Math.abs(o.y - y) < 0.95);
  const umbrellas = createUmbrellas({ material, casts, sky, calm });
  let walks = [];
  let here = null, strolls = null, trodden = false; // where people come and go at present, whoever is on foot and looks on, as { x, y, z }, and whether they walked here
  let seat = null, lane = null, due = 4, beat = 0, seed = 1, call = null, guest = null, hound = null, turn = Math.floor(Math.random() * PASSERS.length);

  const local = (x, z, s = seat) => { const a = s.f * rad; return [s.x + Math.cos(a) * x - Math.sin(a) * z, s.y - Math.sin(a) * x - Math.cos(a) * z]; };
  /** The line people take past a seat: along the path in front of it, as far as it is clear each way. */
  function findLane() {
    let best = null, most = 0.42;
    // A railed green keeps people off, so from inside one they are seen going by beyond it.
    for (let d = 2.3; d < (world.town ? 24 : 10); d += 0.35) for (const tilt of [0, -0.12, 0.12, -0.25, 0.25]) {
      let good = 0, n = 0, blocked = false;
      for (let u = -8; u <= 8; u += 0.8) { const [x, y] = local(u, -(d + u * tilt)); if (!free(x, y) || fenced(world, x, y, 0.95)) { blocked = true; break; } const kind = ground.kind(x, y); if (kind === "water" || kind === "road") { blocked = true; break; } good += kind === "path" || kind === "paving" ? 1 : 0.4; n++; }
      if (blocked) continue;
      const score = good / n - d * 0.012;
      if (score > most) { most = score; best = { d, tilt }; }
    }
    if (!best) return null;
    const reach = (s) => { let u = 8; for (; u < 34; u += 0.8) { const [x, y] = local(s * u, -(best.d + s * u * best.tilt)), kind = ground.kind(x, y); if (!free(x, y) || kind === "water" || kind === "road") break; } return u - 1; };
    return { ...best, left: -reach(-1), right: reach(1) };
  }
  /** Whoever came while the sitter was somewhere else goes on as if they still were. */
  function within(home, act) { [seat, lane] = [home.seat, home.lane]; const gives = act(); [seat, lane] = [here.seat, here.lane]; return gives; }
  const onLane = (u, back = 0) => local(u, -(lane.d + u * lane.tilt + back)), look = new THREE.Vector3();
  /** Well inside the picture, where what somebody does can be watched. */
  const watched = (x, y) => { look.set(x, at(x, y) + 1, -y).project(camera); return look.z < 1 && Math.abs(look.x) < 0.5 && look.y > -1 && look.y < 0.55; };
  const seen = (x, y) => (sight.looks(x, y) || distant(x, y) < NIGH) && !sight.hides(x, y), distant = (x, y) => Math.hypot(x - sight.eye.x, y - sight.eye.y);
  /** Where somebody goes on to who has come to the end of their way in full view. */
  const away = (p) => onward(world, lines, p, [sight.eye.x, sight.eye.y]);

  // --- everybody there is, made the first time they are wanted and kept
  const folk = new Map(), kit = () => ({ material, casts, ground: (x, z) => at(x, -z), seed: (seed += 7), calm });
  function person(kind) {
    if (!folk.has(kind)) {
      const p = kind === "sofa" ? createCarriers("sofa", HAULIERS, kit()) : kind === "phils" ? createCarriers("armchair", PHILS, kit()) : createPerson(FIGURES[kind] ?? REGULARS[kind], kit());
      if (kind === "dogwalker") { p.things.dog = createDog(0, kit()); p.mesh.add(p.things.dog.mesh); p.things.dog.show(); p.things.lead.where = lies; p.things.nose = { left: 5, on: false }; }
      if (kind === "tony") p.things.duke.where = lies;
      group.add(p.mesh);
      folk.set(kind, p);
    }
    return folk.get(kind);
  }
  /** What a thing that is dragged or thrown lies on and against. */
  const lies = { floor: at, kind: (x, y) => ground.kind(x, y), blocks: (x, y) => (about ??= blocksOf(world))(x, y) };
  let about = null;
  const kennel = new Map(), dogOf = (who) => { if (!kennel.has(who)) { const d = createDog(who, kit()); near.add(d.mesh); kennel.set(who, d); } return kennel.get(who); };
  /** What a dog looks at when Duke is by: where he would be, then Tony, and then there again. */
  function wonders({ at: [x, , z] }) {
    const tony = regulars?.here.find((m) => m.id === "tony")?.p, duke = tony?.things.duke.at;
    if (!duke || Math.hypot(duke[0] - x, duke[2] - z) > 5) return null;
    return beat % 5.5 < 3 ? [duke[0], duke[1] + 0.4, duke[2]] : tony.body.eyes ?? null;
  }
  /** The dog on the lead goes along by its walker, stops for a smell and catches up. */
  function heel(p, dt) {
    const { dog, nose } = p.things, { yaw, at: [x, , z], speed } = p.body, a = yaw.x, [s, k] = [Math.sin(a), Math.cos(a)], on = 0.85 + speed * 0.5;
    if ((nose.left -= dt) < 0) { nose.on = !nose.on; nose.left = nose.on ? 0.9 + Math.random() * 0.8 : 5 + Math.random() * 8; }
    const gone = Math.hypot(dog.at[0] - x, dog.at[2] - z) > 4;
    if (gone) dog.place(x + s * 0.9 + k * 0.3, z - k * 0.9 + s * 0.3, a);
    dog.move(dt, { look: wonders(dog), ...(speed < 0.15 ? { sit: true, keen: 0.6 } : nose.on ? { sniff: true, keen: 0.9 } : { to: [x + s * on + k * 0.3, z - k * on + s * 0.3], speed: 2.1, keen: 0.7 }) });
  }
  // The big things are lit from the map of the whole surroundings; whoever is by the bench is in the small one as well.
  function go(p, dt, want) {
    p.move(dt, umbrellas.want(p, want));
    umbrellas.follow(p, dt);
    if (p.things?.dog) heel(p, dt);
    const home = Math.hypot(p.at[0] - seat.x, p.at[2] + seat.y) < 4.5 ? near : group;
    if (p.mesh.parent !== home) home.add(p.mesh);
  }
  /**
   * The next place to walk to on the way to `to`, which is by a gate if a railing is between. `b` keeps the rest of the way.
   * Whoever cannot get there, as when a bench is fenced right round, goes straight.
   */
  function towards(b, to) {
    if (!world.fences?.length) return to;
    const here = [b.at[0], -b.at[2]], goal = [to[0], -to[1]];
    if (!b.way || Math.hypot(b.way.goal[0] - goal[0], b.way.goal[1] - goal[1]) > 1.5) { const way = crosses(world, here, goal) ? wayTo(world, here, goal) : [goal]; b.way = { goal, left: way ?? [goal], lost: !way }; }
    const { left } = b.way;
    // A corner is only cut where nothing stands in it.
    while (left.length > 1) { const d = Math.hypot(left[0][0] - here[0], left[0][1] - here[1]); if (d > 0.4 || (d > 0.12 && crosses(world, here, left[1]))) break; left.shift(); }
    return left.length > 1 ? [left[0][0], -left[0][1]] : to;
  }
  /** Moves somebody who has come to the bench, or is going from it, and stops them at a railing rather than let them turn through it. */
  function keepOut(b, move) {
    const [x, , z] = b.at;
    move();
    if (world.fences?.length && b.way && !b.way.lost && crosses(world, [x, -z], [b.at[0], -b.at[2]])) { b.at[0] = x; b.at[2] = z; }
  }
  /** Where somebody stands to ask: at the front corner of the seat, or nearer to it if a railing is in the way. */
  function askingSpot(side) {
    const at = [[1.05, -2.2], [0.75, -1.9], [0.55, -1.5]].map(([u, v]) => local(side * u, v));
    return at.find((q) => !fenced(world, ...q, 0.4) && !crosses(world, [seat.x, seat.y], q)) ?? at[0];
  }
  const flat = ([x, y]) => [x, -y], ALONG = () => seat.f * rad + Math.PI / 2;
  /** How far along the lane somebody is, and how far beyond it. */
  const placeOf = (p) => { const dx = p.at[0] - seat.x, dy = -p.at[2] - seat.y, a = seat.f * rad, u = dx * Math.cos(a) - dy * Math.sin(a), far = dx * Math.sin(a) + dy * Math.cos(a); return { u, far, back: lane ? far - lane.d - u * lane.tilt : 0 }; };
  function stand(p, x, y, yaw) { const facing = p.stage && seat.f * rad + Math.PI; p.place(x, -y, yaw, facing || undefined); if (p.things?.dog) p.things.dog.place(x + Math.sin(yaw) * 0.9, -y - Math.cos(yaw) * 0.9, yaw); p.show(); return p; }
  const sets = (kind, dir, u) => walks.push({ kind, dir, u, home: here, back: 0, p: stand(person(kind), ...onLane(u, 0.28 * dir), ALONG() + (dir > 0 ? 0 : Math.PI)), looks: Math.random() < 0.55 });
  /** The nearest place along the lane, or beside the seat, that is out of the picture. */
  function hidden(side, from, depth) { let u = from; for (; u < 12; u += 0.8) { const [x, y] = local(side * u, -depth); if (!seen(x, y) || !free(x, y)) break; } return u; }
  /** Where somebody who is coming to `spot` starts from: beside the seat, or out on the footway if it is behind a railing. */
  function outside(side, from, depth, spot) {
    const beside = local(side * hidden(side, from, depth), -depth), clear = (q) => free(...q) && !["road", "water"].includes(ground.kind(...q));
    // Nobody waits about on a railed green: whoever comes to a bench on one comes in from the street.
    const railed = (world.gates ?? []).some((g) => !g.shut && Math.hypot(g.in[0] - spot[0], g.in[1] - spot[1]) < 25 && !crosses(world, g.in, spot) && crosses(world, g.out, spot)) || (lane && crosses(world, spot, onLane(side * 3)));
    if (!railed && free(...beside) && !crosses(world, beside, spot)) return beside;
    if (lane && !railed) for (const s of [side, -side]) { const end = s > 0 ? lane.right : -lane.left; for (let u = 5; u < end; u += 0.8) if (!seen(...onLane(s * u)) && wayTo(world, onLane(s * u), spot)) return onLane(s * u); }
    const gate = (world.gates ?? []).filter((g) => !g.shut && wayTo(world, g.out, spot)).sort((p, q) => Math.hypot(p.out[0] - spot[0], p.out[1] - spot[1]) - Math.hypot(q.out[0] - spot[0], q.out[1] - spot[1]))[0];
    if (!gate) return beside;
    // Along the footway from the gate, from whichever side is nearer to where nobody on the seat is looking.
    const [ox, oy] = gate.out.map((v, i) => (v - gate.in[i]) / 2);
    for (let u = 4; u < 18; u += 0.8) for (const s of [side, -side]) { const q = [gate.out[0] + ox * 0.6 - oy * s * u, gate.out[1] + oy * 0.6 + ox * s * u]; if (clear(q) && !seen(...q) && wayTo(world, q, spot)) return q; }
    const go = (k) => gate.out.map((v, i) => v + ((v - gate.in[i]) / 2) * k);
    let k = 0;
    while (k < 6 && clear(go(k + 0.5)) && seen(...go(k))) k += 0.5;
    return go(k);
  }
  /** Where the sitter's face is, for whoever looks at it. */
  const face = (slide) => { const [x, y] = local(slide * END, 0.05); return [x, at(seat.x, seat.y) + 1.2, -y]; };
  /** The free half of the seat: the hips go there, and before that the feet. Nobody can stand where a table is. */
  function placeBeside(side, s = seat) {
    const hips = local(side * END * 1.08, 0.1, s), table = s.kind === "table";
    return { at: [hips[0], at(s.x, s.y) + 0.535, -hips[1]], yaw: s.f * rad, stand: flat(table ? local(side * 1.3, -0.25, s) : local(side * END * 1.08, -0.42, s)) };
  }

  // --- those who are on benches of their own
  const benched = new Map();
  let arrived = true;
  function getsUp(kind) { const one = benched.get(kind); benched.delete(kind); if (one) { thin(plate, one.p.mesh, 1); one.p.show(false); } return one; }
  /** Has something come or go by degrees where it is seen from a long way off, and at once where it is not seen at all. Nearer than that it waits. Gives how much of it there is. */
  const turnsUp = (k, on, { x, y }, dt) => (!seen(x, y) ? +on : k > 0 && k < 1 || distant(x, y) > FAINT ? clamp(k + (on ? dt : -dt) / 0.8, 0, 1) : k);
  /** Puts them on their benches. */
  function occupy(dt, list) {
    const now = new Map(list.map((one) => [callerOf(one.who), one])), stays = ({ kind, key }) => now.has(kind) && key === `${now.get(kind).seat}`;
    for (const [kind, { seat: i, end }] of now) {
      const s = world.seats[i];
      if (benched.has(kind) || [...walks, call, guest].some((o) => o?.kind === kind) || regulars?.here.some((m) => m.id === kind)) continue;
      const there = arrived ? 1 : turnsUp(0, true, s, dt);
      if (!there) continue;
      const p = person(kind), sit = placeBeside(end ? 1 : -1, s);
      group.add(p.mesh);
      benched.set(kind, { p: p.sitDown(sit), kind, s, sit, key: `${i}`, there });
    }
    arrived = false;
    for (const one of [...benched.values()]) {
      const { p, s, sit, kind } = one;
      one.there = turnsUp(one.there, stays(one), s, dt);
      if (!one.there) { getsUp(kind); continue; }
      thin(plate, p.mesh, one.there);
      p.show();
      if (seen(s.x, s.y)) { p.move(dt, umbrellas.want(p, { doing: "beside", since: 9, sit, to: sit.stand })); umbrellas.follow(p, dt); }
    }
  }

  // --- the cats
  const cats = [0, 1].map((i) => { const m = mesh(catParts(CATS[(date.d + i * 2 + date.m) % CATS.length])); m.matrixAutoUpdate = false; m.visible = false; near.add(m); return { m, k: 0, nap: null }; });

  // --- falling leaves
  const FALL = Math.round(16 * Math.min(1, Math.max(0, 1 - Math.abs((date.m - 1) * 30.4 + date.d - 300) / 48))), fall = builder();
  fall.quad([-0.028, 0, 0], [0, 0, -0.045], [0.028, 0, 0], [0, 0, 0.045], c("#ffffff"));
  const leaves = new THREE.InstancedMesh(fall.geometry(), material, Math.max(1, FALL)), flakes = Array.from({ length: FALL }, (_, i) => ({ p: null, spin: i, wait: i * 1.7 }));
  leaves.frustumCulled = false;
  leaves.visible = FALL > 0;
  flakes.forEach((_, i) => leaves.setColorAt(i, palette.leaves[[3, 5, 1, 5][i % 4]]));
  group.add(leaves);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = v3(1, 1, 1), SIZE = v3();

  const plainOf = (w) => { const m = w.p.look.manner, haste = w.haste ?? 1; return { speed: (m.speed ?? 1.25) * haste, cycle: (m.cycle ?? 1.05) * haste ** -0.45 }; };
  /**
   * What the music does to somebody going by: their steps fall in with it, and some of them stop. Gives how fast they go,
   * the stride they keep and the point of it they should be at, and whether they are standing or dancing.
   */
  function listens(w, music, dt) {
    const plain = plainOf(w);
    if (!music) { w.act = null; return { speed: plain.speed }; }
    if (w.act) {
      const { act } = w;
      act.left -= dt;
      if (act.what === "asks" && music.mood === WANTS[w.kind]) { Object.assign(act, { what: "dances", left: 9 }); events.push({ kind: w.kind, what: "thanks" }); }
      if (act.left <= 0) w.act = null;
      else return { still: true, rest: act.what === "sits", beat: (act.what === "dances" || act.what === "sits") && !music.calm ? { steps: music.steps, much: act.what === "sits" ? 0.6 : 0.75 + 0.15 * music.loud } : null };
    } else if (!w.heard && !(w.done ??= {})[music.title] && Math.abs(w.u) < 6 && watched(...onLane(w.u)) && !walks.some((o) => o.act && Math.abs(o.u - w.u) < 2.4)) {
      w.done[music.title] = true;
      const what = Math.random() < 0.8 ? passing(w.kind, music) : null;
      if (what) {
        events.push({ kind: w.kind, what });
        if (what === "leaves") Object.assign(w, { dir: -w.dir, haste: 1.35, heard: true });
        else w.act = { what, left: { dances: 10, sits: 16, waits: 8, asks: 12 }[what] };
      }
    }
    if (!music.beat) return { speed: plain.speed };
    // Two feet to a stride, so a stride is some doubling of the beat, whichever is nearest their own.
    const cycle = music.beat * 2 ** Math.round(Math.log2(plain.cycle / music.beat));
    return { speed: (plain.speed * plain.cycle) / cycle, cycle, keep: ((music.steps * music.beat) / cycle) % 1 };
  }
  /** Takes somebody along the way that they have to go on by. */
  function leads(w, dt, how) {
    const { p, on } = w, d = p ?? w.d;
    while (on.length > 1 && Math.hypot(on[0][0] - d.at[0], on[0][1] + d.at[2]) < 1.1) on.shift();
    if (p) go(p, dt, { to: flat(on[0]), through: true, ...how }); else d.move(dt, { to: flat(on[0]), through: true, ...how });
  }
  /** How far off the line somebody steps, to be clear of everybody else: over to one side, and more so for whoever is standing. */
  function berth(w, still) {
    let back = still && free(...onLane(w.u, 0.75)) && ground.kind(...onLane(w.u, 0.75)) !== "water" ? 0.75 : 0.28 * w.dir;
    const others = walks.filter((o) => o !== w && o.home === w.home).map((o) => ({ u: o.u, back: o.back, wide: o.kind === "sofa" ? 1.9 : 0.6 }));
    if (call?.p) { const o = placeOf(call.p); others.push({ ...o, wide: 0.6 }); }
    // Some of them step round nobody.
    if (w.looks) for (const { p } of regulars?.here ?? []) if (p.things?.duke?.at) others.push({ ...placeOf(p.things.duke), wide: 0.5 });
    if (strolls) others.push({ ...placeOf({ at: [strolls.x, 0, -strolls.y] }), wide: 0.7 });
    for (const o of others) {
      const on = (o.u - w.u) * w.dir;
      if (still || on < -1 - o.wide || on > 2.6 + o.wide || Math.abs(o.back - back) > 0.75) continue;
      back = o.back + (back >= o.back ? 0.8 : -0.8);
    }
    return back < 0 && lane.d + back < 2 ? Math.max(back, 2 - lane.d) : back;
  }
  const events = [], you = { at: [0, 0, 0] }, WIDE = { sofa: 1, phils: 0.6 };
  const things = [...(world.bins ?? []).map((b) => [b.x, b.y]), ...(world.shrubs ?? []), ...(world.saplings ?? [])], clear = (x, y) => free(x, y) && !things.some(([u, v]) => Math.hypot(u - x, v - y) < 0.6) && !["water", "road"].includes(ground.kind(x, y)) && !underRoost(world, x, y);
  const regulars = world.place === "catford" ? createRegulars({ date, person, go, free: clear, parted: (x, y) => crosses(world, [seat.x, seat.y], [x, y]), seen, onward: away, heightOf: at, lanes, plate, casts, ground: (x, z) => at(x, -z), group: near, seats: world.seats, calm }) : null;
  // The friends outside the cafe are not made until the first evening that they are out.
  const there = standing(world);
  let friends = null;
  /** Everybody the callers in words.js may be. */
  const callerOf = (who) => regularOf(who) ?? CALLERS[who % CALLERS.length];

  group.add(near);
  return {
    group, near,
    /** What people going by have made of the music since this was last emptied: { kind, what }. */
    events,
    /** The regulars of the place, if it has any. */
    regulars,
    /** What the friends' speaker throws on the pavement. */
    get glows() { return friends?.glows ?? []; },
    /** Has the friends out, or not: see `move` in draw/friends.js. */
    party(dt, how) {
      if (!friends && !how.is) return;
      friends ??= createFriends({ there, person: (look) => createPerson(look, kit()), plate, casts, ground: (x, z) => at(x, -z), group, seen, calm });
      friends.move(dt, how);
    },
    /** Everybody who is drawn, on foot or on paws, by a name of their own, and how much of them there is. For whoever checks that none comes from nowhere. */
    get about() { return group.visible ? [...folk, ...kennel].filter(([, p]) => p.mesh.visible).map(([kind, p]) => ({ id: `${kind}`, x: p.at[0], y: -p.at[2], much: benched.get(kind)?.there ?? 1 })) : []; },
    /** Where people go by: metres in front of the seat, and how far to either side. */
    get lane() { return lane; },
    /** Points along that line, from one end to the other, or none if somebody walked here and saw who has been by. */
    get path() { return trodden ? [] : lane && Array.from({ length: 41 }, (_, i) => onLane(lane.left + ((lane.right - lane.left) * i) / 40)); },
    /** Whoever is about on foot, or on paws, and what is dragged along behind anybody. */
    get walkers() { return [...walks, ...(regulars?.here ?? []), call].flatMap((w) => (w?.p?.body ? [{ who: w.p }, ...(w.p.things?.dog ? [{ who: w.p.things.dog, paws: true }] : []), ...(w.p.things?.duke?.at ? [{ who: w.p.things.duke, drags: true }] : [])] : [])).concat(hound ? [{ who: hound.d, paws: true }] : [], strolls ? [{ who: you }] : []); },
    /** Sends somebody by from one side or the other, now. */
    send(kind, dir = 1) { if (lane && ![...walks, call, guest].some((o) => o?.kind === kind)) sets(kind, dir, dir > 0 ? lane.left : lane.right); },
    settle(to) {
      if (strolls || to.kind === "foot") return this.follow(to);
      trodden = false;
      seat = to;
      lane = findLane();
      here = { seat, lane };
      for (const p of folk.values()) p.show(false);
      for (const d of kennel.values()) d.show(false);
      for (const kind of [...benched.keys()]) getsUp(kind);
      arrived = true;
      walks = [];
      call = guest = hound = null;
      regulars?.settle(to, lane);
      friends?.settle();
      for (const f of flakes) { f.p = null; f.lies = 0; }
    },
    /** Somebody has got as far as this, or looks on from here. Those who are about go on with what they are doing, and the next to come go by here. */
    follow(to, walked = true) {
      const same = seat && Math.hypot(to.x - seat.x, to.y - seat.y) < 1;
      trodden = walked;
      seat = to;
      lane = findLane();
      here = { seat, lane };
      if (same && hound) hound.home = here;
      regulars?.follow(to, lane);
    },
    /** Somebody has come up and is waiting for an answer. */
    called(caller) {
      if (caller.type === "dog") { const who = caller.who % DOGS.length; if (hound) hound.d.show(false); hound = { who, home: here, d: dogOf(who), state: "comes", new: true, sings: 0 }; return; }
      if (call?.p) { const on = away([call.p.at[0], -call.p.at[2]]); if (lane || on.length) walks.push({ kind: call.kind, home: here, p: call.p, dir: call.side, leaving: true, heard: true, u: 0, back: 0, ...(!lane && { on }) }); else call.p.show(false); }
      call = { state: "comes", home: here, kind: callerOf(caller.who), who: caller.who, new: true, since: 0 };
    },
    /** Whether there is room for an animal at a place, off the road. */
    open: (x, y) => free(x, y) && !["water", "road"].includes(ground.kind(x, y)),
    /** Has the fox where sim/fox.js says that it is, or nowhere. */
    fox(dt, fox, eyes) {
      const d = fox || kennel.has("fox") ? dogOf("fox") : null;
      if (!d) return;
      if (!fox) return void d.show(false);
      if (!d.mesh.visible) { d.place(fox.x, -fox.y, fox.to ? Math.atan2(fox.to.x - fox.x, fox.to.y - fox.y) : 0); d.show(); }
      const [x, y, z] = eyes;
      d.move(dt, { to: [fox.x, -fox.y], through: true, speed: Math.min(4, Math.hypot(fox.x - d.at[0], fox.y + d.at[2]) * 5), look: fox.doing === "goes" || fox.sniffs ? null : [x, z, -y], sniff: fox.sniffs, keen: 0 });
    },
    /** The dog here puts its head back, if it is the kind that does. */
    sing() { if (hound) hound.sings = 2.2; },
    /** Where everybody on their feet is, and how much room they take up to either side. */
    get folk() { return [...walks, call, guest].filter((o) => o?.p && !o.p.body.seated).map(({ kind, p }) => ({ x: p.at[0], y: -p.at[2], r: WIDE[kind] ?? 0.24 })).concat((regulars?.here ?? []).map(({ id, p }) => ({ x: p.at[0], y: -p.at[2], r: WIDE[id] ?? 0.24 })), friends?.folk ?? []); },
    /** Whether a leaf is on its way down. */
    get falls() { return leaves.visible && flakes.some((f) => f.p && !(f.lies > 0)); },
    /** Where every dog about is, and whether it is drawn. */
    get dogs() { return [...walks.map((w) => [w.kind, w.p.things?.dog]), ["caller", hound?.d]].filter(([, d]) => d).map(([id, d]) => ({ id, x: d.at[0], y: -d.at[2], drawn: d.mesh.visible })); },
    get dog() { return hound && hound.state !== "goes" ? hound.who : null; },
    /** Where whoever is waiting for an answer has got to, or nothing. */
    get asking() { return hound?.state === "comes" ? hound.d.at : call?.state === "comes" ? call.p?.at : null; },
    answered(caller, yes) {
      if (caller.type === "dog") { if (hound) hound.state = yes ? "lies" : "goes"; return; }
      if (call) { call.state = yes ? "sits" : "goes"; call.since = 0; }
    },
    /** The neighbour has got up. */
    left() { if (guest) { call = { ...guest, state: "goes", since: 0 }; guest = null; } },
    /** Moves everybody on to the time of `now`, in seconds. `foot` is where the eyes are of whoever is up and about. */
    move(now, { t, seat: where, round, slide, from, foot = null, music = null, can = false, crows = [] }) {
      const dt = clamp(now - beat, 0, 0.25);
      beat = now;
      const about = from !== "opening" && !!seat;
      strolls = from === "foot" ? foot : null;
      group.visible = from !== "opening" || !!where;
      cats.forEach((cat, i) => {
        const nap = (from !== "end" && round.plan.naps[i]?.find((n) => t >= n.from && t < n.to)) || null, spot = world.seats[cat.nap?.seat ?? nap?.seat], { m } = cat;
        if (!spot) return;
        // One that is asleep somewhere else by now has gone from here first.
        if (!cat.k || !cat.nap) cat.nap = nap;
        cat.k = arrived ? +!!nap : turnsUp(cat.k, !!nap && nap === cat.nap, spot, dt);
        m.visible = cat.k > 0;
        if (!m.visible) return void (cat.nap = null);
        thin(plate, m, cat.k);
        const { end, seat: on } = cat.nap, s = world.seats[on];
        m.matrix.copy(seats.place(s)).multiply(M.compose(v3((end ? 1 : -1) * 0.46, 0.45, s.kind === "table" ? 0 : -0.02), Q.setFromEuler(E.set(0, end ? 2.6 : 0.6, 0)), v3(1.25, 1.25 * (1 + 0.025 * Math.sin(now * 1.7)), 1.25)));
      });
      occupy(dt, from === "end" || !where ? [] : round.sitters(t));
      if (!about || dt <= 0) return;

      const { state } = round, rain = sky()?.rain ?? 0, eyes = foot ? [foot.x, foot.z, -foot.y] : face(slide), side0 = -Math.sign(slide) || 1;
      // Passers-by.
      due -= dt;
      if (lane && due <= 0) {
        if (walks.filter((w) => !w.leaving).length < 2) {
          let dir = Math.random() > 0.5 ? 1 : -1;
          if (seen(...onLane(dir > 0 ? lane.left : lane.right))) dir = -dir;
          const start = dir > 0 ? lane.left : lane.right, kind = PASSERS[(turn += 1 + Math.floor(Math.random() * 3)) % PASSERS.length];
          if (!seen(...onLane(start)) && ![...walks, call, guest].some((o) => o?.kind === kind)) sets(kind, dir, start);
        }
        due = (7 + Math.random() * 15) * (music?.loud > 1 ? 0.6 : 1); // word gets about
      }
      [you.at[0], you.at[2]] = [eyes[0], eyes[2]];
      walks = walks.filter((w) => within(w.home, () => {
        if (w.on) { leads(w, dt, plainOf(w)); if (seen(w.p.at[0], -w.p.at[2])) return true; w.p.show(false); return false; }
        Object.assign(w, placeOf(w.p));
        const { still, rest, beat: dance, ...pace } = listens(w, music, dt), out = w.u * w.dir > (w.dir > 0 ? lane.right : -lane.left);
        if (out) {
          if (!seen(w.p.at[0], -w.p.at[2])) { w.p.show(false); return false; }
          const on = away([w.p.at[0], -w.p.at[2]]);
          if (on.length) { w.on = on; return true; }
          w.dir = -w.dir; // forgot something
        }
        // Whoever stops steps back off the path, so that others can get by, and turns to where the music is.
        const goal = still || w.p.resting ? flat(onLane((w.at ??= w.u + w.dir * 0.5), berth(w, true))) : flat(onLane(w.u + w.dir * 1.6, berth(w)));
        if (!still && !w.p.resting) w.at = null;
        const near = Math.hypot(w.p.at[0] - goal[0], w.p.at[2] - goal[1]) < 0.3, glad = w.looks && w.u * w.dir < 0.6 && Math.abs(w.u) < 4.5 && w.far < 6;
        go(w.p, dt, { to: goal, through: !still, face: still && near && !w.p.stage ? Math.atan2(eyes[0] - w.p.at[0], w.p.at[2] - eyes[2]) : null, look: still || glad ? eyes : null, rest, beat: dance, ...pace });
        return true;
      }));

      // Somebody asking.
      if (call) within(call.home, () => {
        const { state: what } = call, side = (call.side ??= side0);
        call.since += dt;
        if (call.new) {
          call.new = false;
          const met = walks.find((w) => w.kind === call.kind) ?? (regulars?.release(call.kind) || getsUp(call.kind) ? { p: person(call.kind) } : null), answered = what === "sits", far = met && Math.hypot(met.p.at[0] - seat.x, met.p.at[2] + seat.y);
          walks = walks.filter((w) => w !== met);
          call.p = person(call.kind);
          if (answered) { call.p.sitDown(placeBeside(side)); call.p.show(); } else if (!met || far > FAINT || !seen(met.p.at[0], -met.p.at[2])) { const spot = askingSpot(side), from = outside(side, 4.6, 2.35, spot); stand(call.p, ...from, Math.atan2(spot[0] - from[0], spot[1] - from[1])); }
        }
        const { p } = call, walk = (want) => keepOut(p, () => go(p, dt, want)), spot = flat(call.spot ??= askingSpot(side)), there = Math.hypot(p.at[0] - spot[0], p.at[2] - spot[1]) < 0.35, quick = Math.max(1.7, p.look.manner.speed), about = placeOf(p);
        if (what === "goes" && !p.body.seated && regularOf(call.who) && call.home === here && regulars?.leaves(call.kind, p)) call = null;
        else if (what === "goes" && !p.body.seated) {
          // Off along the lane like anybody else, if there is one.
          const u = side * Math.min(3, Math.abs(about.u) + 1.2), off = (call.off ??= flat(local(lane ? side * 3 : side * 10, -(lane ? Math.max(2.2, lane.d + side * 3 * lane.tilt) : 2.4)))), step = towards(p, off);
          if (lane && about.far > 1.7 && about.far > lane.d - 1.2) { walks.push({ kind: call.kind, home: call.home, p, dir: side, u: about.u, back: about.back, leaving: true, heard: true }); call = null; }
          else if (!lane && (Math.abs(about.u) > 9 || call.since > 12)) { const on = away([p.at[0], -p.at[2]]); if (on.length) { walks.push({ kind: call.kind, home: call.home, p, dir: side, u: about.u, back: 0, on }); call = null; } else if (!seen(p.at[0], -p.at[2]) || call.since > 40) { p.show(false); call = null; } }
          else if (step !== off) walk({ to: step, through: true });
          else walk({ to: flat(local(lane ? u : side * 10, -(lane ? Math.max(2.2, lane.d + u * lane.tilt) : 2.4))), through: true });
        } else if (what === "sits") {
          const sit = placeBeside(side), close = Math.hypot(p.at[0] - sit.stand[0], p.at[2] - sit.stand[1]) < 0.55;
          walk({ to: sit.stand, face: close ? sit.yaw : null, sit, look: close || p.body.seated ? null : [sit.at[0], sit.at[1], sit.at[2]], speed: 1.15, nod: call.since < 0.5 ? 0.25 : 0 });
          if (p.body.seated > 2.2) { guest = { p, who: call.who, home: call.home, kind: call.kind, side, nod: 0, turn: 0 }; call = null; }
        } else {
          // A hand towards the empty half of the seat says most of it.
          const asks = there && what === "comes" ? clamp((call.asked = (call.asked ?? 0) + dt) - 0.5, 0, 1) * clamp(2.6 - call.asked, 0, 1) : 0, hand = side > 0 ? 0 : 1, empty = placeBeside(side).at, step = towards(p, spot), points = asks > 0 && !["bags", "plant"].includes(call.kind) && !regularOf(call.who) ? { hands: hand ? [null, () => reachTo(p.body, empty)] : [() => reachTo(p.body, empty), null] } : null;
          walk({ to: what === "goes" ? undefined : step, through: step !== spot, face: there ? Math.atan2(eyes[0] - p.at[0], p.at[2] - eyes[2]) : null, doing: there ? "stands" : "comes", look: asks > 0.5 ? empty : eyes, speed: quick, tilt: there ? 0.12 * side : 0, ...points });
        }
      });
      if (guest) within(guest.home, () => {
        if (!state.company) this.left();
        else {
          // Whoever likes it nods, and whoever does not looks at where it is coming from.
          const { p, side } = guest, likes = music && (!music.mood || TASTES[guest.who].likes.includes(music.mood)), cross = music && !likes && music.loud > 0;
          guest.nod += ((likes ? 1 : 0) - guest.nod) * Math.min(1, dt * 1.5);
          if (can && !guest.can) guest.cheer = 6.5;
          guest.can = can;
          guest.cheer = Math.max(0, (guest.cheer ?? 0) - dt);
          const chat = guest.cheer > 0 || ((guest.time = (guest.time ?? 0) + dt) % 19) < 2.4;
          go(p, dt, { doing: guest.cheer > 0 ? CHEERS[guest.kind] ?? "beside" : "beside", wet: rain > WET, since: 6.5 - guest.cheer, sit: p.body.seat, to: p.body.seat.stand, look: cross ? [...flat(local(slide * END, -0.3)).toSpliced(1, 0, eyes[1] - 0.6)] : chat ? eyes : null, nod: 0.2 * guest.nod * (music?.nod ?? 0), beat: likes && music.loud > 1 && !music.calm ? { steps: music.steps, much: 0.3 * guest.nod } : null, list: cross ? -0.05 * side : 0 });
        }
      });
      wind(now).forEach((w, i) => { air[i] = w * GROUND; });
      regulars?.move(dt, { t, you: eyes, wind: air, music, can, crows, rain, busy: [call?.kind, guest?.kind, ...benched.keys()].filter(Boolean), quiet: !!call });
      if (hound) within(hound.home, () => {
        const { d } = hound, a = seat.f * rad, front = local(0.12 + slide * END * 0.8, -1.62), lap = local(slide * END, -1.05), beatOf = music && hound.who !== 2 ? music : null;
        hound.sings = Math.max(0, hound.sings - dt);
        if (hound.new) {
          hound.new = false;
          if (hound.state === "lies") { d.place(...flat(lap), a + Math.PI / 2); for (let i = 0; i < 40; i++) d.move(0.1, { lie: true, face: a + Math.PI / 2, over: 0.07 }); } else { const from = outside(1, 4.5, 1.9, front); d.place(...flat(from), Math.atan2(front[0] - from[0], front[1] - from[1])); }
          d.show();
        }
        d.show();
        if (hound.state === "lies" && !state.dog) hound.state = "goes";
        const there = Math.hypot(d.at[0] - front[0], d.at[2] + front[1]) < 0.25;
        if (hound.state === "comes") keepOut(d, () => d.move(dt, { to: towards(d, flat(front)), speed: 2.4, face: there ? a + Math.PI : null, look: wonders(d) ?? eyes, sit: there, keen: 1, sing: hound.sings > 0, beat: there ? beatOf : null }));
        else if (hound.state === "lies") keepOut(d, () => d.move(dt, { to: flat(lap), speed: 0.8, face: Math.hypot(d.at[0] - lap[0], d.at[2] + lap[1]) < 0.2 ? a + Math.PI / 2 : null, lie: Math.hypot(d.at[0] - lap[0], d.at[2] + lap[1]) < 0.2, over: 0.07, keen: 0.15, sing: hound.sings > 0, beat: beatOf }));
        else if (hound.on?.length) { leads(hound, dt, { speed: 1.7, keen: 0.4 }); if (!seen(d.at[0], -d.at[2])) { d.show(false); hound = null; } }
        else {
          const u = placeOf(d), out = (hound.out ??= { spot: flat(outside(1, 4.5, 1.9, front)), for: 0 }), by = towards(d, out.spot), far = Math.hypot(d.at[0] - out.spot[0], d.at[2] - out.spot[1]);
          out.for += dt;
          keepOut(d, () => d.move(dt, { to: by !== out.spot || out.round ? ((out.round = true), by) : flat(local(Math.max(u.u, 0) + 2, -Math.min(2.4, u.far + 0.8))), through: true, speed: 1.7, keen: 0.4 }));
          if (u.u > 5 || (out.round && (far < 0.6 || out.for > 8))) { if (!seen(d.at[0], -d.at[2]) || out.for > 60) { d.show(false); hound = null; } else if (!hound.on && (u.u > 9 || far < 0.6)) hound.on = away([d.at[0], -d.at[2]]); } }
      });

      // Leaves, one at a time, going where the smoke goes.
      const [wx, wy] = wind(now);
      flakes.forEach((f, i) => {
        if ((f.wait -= dt) > 0) return M.makeScale(0, 0, 0), leaves.setMatrixAt(i, M);
        if (!f.p) { const [x, y] = local((Math.random() - 0.5) * 12, -1 - Math.random() * 9), ground = at(x, y), under = heightAt(world, x, y, 3); f.p = v3(x, Math.max(ground + 2.8, Math.min(under, ground + 7)), -y); }
        // It lies a while where it has come down, and is blown on from there or trodden in.
        if (f.lies > 0) {
          if ((f.lies -= dt) <= 0) { f.p = null; f.wait = 2 + Math.random() * 9; }
          else leaves.setMatrixAt(i, M.compose(f.p, Q.setFromEuler(E.set(0.05, f.spin * 0.7, 0.06)), SIZE.setScalar(Math.min(1, f.lies))));
          return;
        }
        f.spin += dt * 3;
        f.p.x += (wx * 1.3 + 0.35 * Math.sin(f.spin)) * dt;
        f.p.z += (-wy * 1.3 + 0.35 * Math.cos(f.spin * 0.8)) * dt;
        f.p.y -= 0.72 * dt;
        if (f.p.y < at(f.p.x, -f.p.z) + 0.02) { f.p.y = at(f.p.x, -f.p.z) + 0.015; f.lies = 14 + Math.random() * 20; return; }
        leaves.setMatrixAt(i, M.compose(f.p, Q.setFromEuler(E.set(Math.sin(f.spin) * 0.9, f.spin * 0.7, Math.cos(f.spin * 1.3) * 0.7)), ONE));
      });
      leaves.instanceMatrix.needsUpdate = true;
    },
  };
}
