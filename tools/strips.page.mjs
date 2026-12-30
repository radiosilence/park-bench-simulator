// What each sheet of tools/strips.mjs shows. `run` is run in the page and gives what to do for every sixtieth of a second.
const PARK = "seat=26&t=15:44", TOWN = "place=catford&seat=65&t=14:30", PIGEONS = "place=catford&seat=67&t=14:30&pigeons=green";
/** Somebody from people.js crossing in front of the seat, seen from the side, or from `from`. */
const walker = (kind, more = {}) => ({
  at: PARK, cell: [240, 300], cols: 10, frames: 10, gap: 1 / 10, ...more,
  run: passer, args: [kind, more.set ?? {}],
});
async function passer({ stage, look, game }, kind, { turn = -Math.PI / 2, far = 4.2, stop = 0, beat = 0, warm = 1.5, high = 0.9 }) {
  const { createPerson, FIGURES } = await import("/src/draw/people.js"), { solidMaterial } = await import("/src/draw/plate.js"), { heightAt } = await import("/src/sim/world.js");
  const world = game.world, s = world.seats[game.round.state.seat], material = solidMaterial(stage.plate, { near: true }), ground = (x, z) => heightAt(world, x, -z);
  const p = createPerson(FIGURES[kind], { material, casts: stage.casts, ground });
  stage.scene.add(p.mesh); p.show();
  const f = (s.f * Math.PI) / 180, x = s.x + Math.sin(f) * 3, z = -(s.y + Math.cos(f) * 3), yaw = f + Math.PI / 2, to = [x + Math.sin(yaw) * 30, z - Math.cos(yaw) * 30];
  p.place(x, z, yaw);
  let t = 0;
  if (p.things.dog) { p.things.dog.place(x + Math.sin(yaw) * 0.9, z - Math.cos(yaw) * 0.9, yaw); }
  const step = (dt) => { t += dt; p.move(dt, stop && t > stop ? {} : beat ? { beat: { steps: t * 1.8, much: 1 } } : { to }); };
  for (let i = 0; i < warm * 60; i++) step(1 / 60);
  return (dt) => { step(dt); look([p.at[0], p.at[1] + high, p.at[2]], { far, from: yaw + turn, up: 0.25, fov: 32 }); };
}
async function dog({ stage, look, game }, who, script, { turn = -Math.PI / 2, far = 2.2 } = {}) {
  const { createDog } = await import("/src/draw/dogs.js"), { solidMaterial } = await import("/src/draw/plate.js"), { heightAt } = await import("/src/sim/world.js");
  const world = game.world, s = world.seats[game.round.state.seat], material = solidMaterial(stage.plate, { near: true }), d = createDog(who, { material, casts: stage.casts, ground: (x, z) => heightAt(world, x, -z) });
  stage.scene.add(d.mesh); d.show();
  const f = (s.f * Math.PI) / 180, x = s.x + Math.sin(f) * 3, z = -(s.y + Math.cos(f) * 3), yaw = f + Math.PI / 2;
  d.place(x, z, yaw);
  let t = 0;
  const step = (dt) => { t += dt; const [, n, want] = script.findLast(([from]) => t >= from); d.move(dt, { ...want, to: n === null ? undefined : [x + Math.sin(yaw) * n, z - Math.cos(yaw) * n] }); };
  for (let i = 0; i < 40; i++) step(1 / 60);
  return (dt) => { step(dt); look([d.at[0], d.at[1] + 0.25, d.at[2]], { far, from: yaw + turn, up: 0.25, fov: 32 }); };
}
/** The sofa: carried along, put down, sat on and carried off. */
async function carriers({ stage, look, game }, load, { rest = 2, up = 9, turn = 0.4, far = 5.5, warm = 1 } = {}) {
  const { createCarriers, HAULIERS } = await import("/src/draw/carriers.js"), { solidMaterial } = await import("/src/draw/plate.js"), { heightAt } = await import("/src/sim/world.js");
  const world = game.world, s = world.seats[game.round.state.seat], p = createCarriers(load, HAULIERS, { material: solidMaterial(stage.plate, { near: true }), casts: stage.casts, ground: (x, z) => heightAt(world, x, -z) });
  stage.scene.add(p.mesh); p.show();
  const f = (s.f * Math.PI) / 180, x = s.x + Math.sin(f) * 3, z = -(s.y + Math.cos(f) * 3), yaw = f + Math.PI / 2;
  p.place(x, z, yaw, f + Math.PI);
  let t = 0;
  const step = (dt) => { t += dt; p.move(dt, { to: [x + Math.sin(yaw) * 30, z - Math.cos(yaw) * 30], through: true, rest: t > rest && t < up, beat: { steps: t * 1.8, much: 0.6 } }); };
  for (let i = 0; i < warm * 60; i++) step(1 / 60);
  return (dt) => { step(dt); look([p.at[0], p.at[1] + 0.7, p.at[2]], { far, from: f + Math.PI + turn, up: 0.7, fov: 36 }); };
}
/** One bird, told what to do: [seconds, what, ...how], in whatever `air` gives, with places in metres to the side of and beyond where it starts. */
async function bird({ stage, look, game }, id, script, { turn = -Math.PI / 2, far = 1.1, up = 0.12, warm = 0.4, follow = true, high = 0.16, air = null } = {}) {
  const { createFlock } = await import("/src/sim/flock.js"), { heightAt } = await import("/src/sim/world.js"), world = game.world, s = world.seats[game.round.state.seat], f = (s.f * Math.PI) / 180, g = heightAt(world, s.x, s.y);
  const flock = createFlock({ place: world.place, seed: 3 }), show = stage.flock.show, o = { x: s.x + Math.sin(f) * 3, y: s.y + Math.cos(f) * 3 }, yaw = f + Math.PI / 2;
  const at = (side, on, z = 0) => { const x = o.x + Math.sin(yaw) * on + Math.cos(yaw) * side, y = o.y + Math.cos(yaw) * on - Math.sin(yaw) * side; return { x, y, z: heightAt(world, x, y) + z }; };
  stage.flock.show = () => {};
  flock.settle({ x: s.x, y: s.y, z: g, yaw: f, end: 1, back: s.back }, { height: (x, y) => heightAt(world, x, y), free: () => true, perches: [] });
  const b = flock.bid(id, "rest", 99);
  Object.assign(b, at(0, 0), { yaw, at: "ground" });
  const AIR = { gale: (t) => { const gust = Math.max(0, Math.sin(t * 2)); return { wind: 5 + 2.5 * gust, gust, to: 0.8, rain: 0, cold: 0 }; }, rain: () => ({ wind: 1, gust: 0, to: 0, rain: 2, cold: 0 }) };
  let t = 0, tick = 0, done = 0, was = null;
  const step = (dt) => {
    t += dt;
    while (script[done] && t >= script[done][0]) { const [, what, to, ...rest] = script[done++]; flock.bid(id, what, Array.isArray(to) ? at(...to) : to, ...rest); }
    while (tick < t) { stage.flock.note(flock); flock.step(1 / 12, { minute: 900, air: AIR[air]?.(tick) }); flock.birds = flock.birds.filter((x) => x === b); tick += 1 / 12; }
    show(flock, [], 1, 1 - (tick - t) * 12, dt);
  };
  for (let i = 0; i < warm * 60; i++) step(1 / 60);
  was = [b.x, b.z, -b.y];
  return (dt) => { step(dt); if (follow) { was = was.map((v, i) => v + ([b.x, b.z, -b.y][i] - v) * 0.2); } look([was[0], was[1] + high, was[2]], { far, from: yaw + turn, up, fov: 30 }); };
}
/** Whoever is by the seat in the game itself, from where they are looked at in it. */
async function company({ stage, wait, game }, script, { from = [-0.45, 1.35, 0.1], at = [1.1, 0.9, -1.4], fov = 60, warm = 0 } = {}) {
  const { heightAt } = await import("/src/sim/world.js"), { life } = { life: stage.company }, { round, world } = game, s = world.seats[round.state.seat], f = (s.f * Math.PI) / 180, side = round.state.end ? -1 : 1, g = heightAt(world, s.x, s.y);
  const local = ([x, y, z]) => [s.x + Math.cos(f) * x * side - Math.sin(f) * z, g + y, -(s.y - Math.sin(f) * x * side - Math.cos(f) * z)], eye = local(from), mid = local(at);
  let t = 0, done = 0;
  const step = (dt) => {
    t += dt;
    while (script[done] && t >= script[done][0]) { const [, what, ...rest] = script[done++]; if (what === "in") round.state.company = { until: 1e9, who: rest[0] }; else if (what === "out") { round.state.company = null; life.left(); } else if (what === "dogin") round.state.dog = true; else if (what === "dogout") round.state.dog = false; else life[what](...rest); }
    stage.camera.position.set(...eye); stage.camera.lookAt(...mid); stage.camera.fov = fov; stage.camera.updateProjectionMatrix();
  };
  for (let i = 0; i < warm * 60; i++) { wait(1 / 60); step(1 / 60); }
  return step;
}
/** A bus coming to the stop, or anything at all going by, seen from the pavement or following it. */
async function street({ stage, look, wait, game }, { bus = true, from = 40, warm = 0, side = 12, ahead = 6, turn = null, far = 9, up = 2.4, follow = false, at = null, wheels = 0 } = {}) {
  const { heightAt } = await import("/src/sim/world.js"), { world } = game, { traffic } = stage.town, { lanes } = traffic, s = world.seats[game.round.state.seat], tell = traffic.clock;
  const near = (v) => (v.calls ?? []).map((c, i) => { const [x, y] = traffic.on(lanes[v.way], c.s); return { i, s: c.s, d: Math.hypot(x - s.x, y - s.y) }; }).sort((a, b) => a.d - b.d)[0], v = bus ? traffic.pool.filter((o) => o.journey).sort((a, b) => near(a).d - near(b).d)[0] : lanes[0].traffic.find((o) => !o.bus), lane = lanes[v.way];
  const goal = at ?? (bus ? near(v).s : traffic.along(lane, s.x, s.y).s);
  // Everybody else keeps out of the way, and nobody puts it back where the timetable has it.
  traffic.clock = (t) => tell.call(traffic, t, () => false);
  for (const l of lanes) l.traffic.filter((o) => o !== v).forEach((o, i) => { o.s = o.was = (goal + 130 + i * 28) % l.length; o.speed = 0; });
  Object.assign(v, { s: goal - from, was: goal - from, speed: 8, at: null, wait: 0, stray: true, next: bus && at === null ? near(v).i : 99 });
  for (let i = 0; i < warm * 60; i++) wait(1 / 60);
  let hold = null;
  return () => { const p = v.shown, yaw = p.yaw; hold ??= follow ? null : { ...p, x: p.x, y: p.y }; const q = follow ? p : (() => { const c = lane.level[Math.round(goal / 4)], d = lane.level[Math.round(goal / 4) + 1]; return { x: c[0], y: c[1], yaw: Math.atan2(d[0] - c[0], d[1] - c[1]) }; })(); const cx = q.x + Math.sin(q.yaw) * ahead, cy = q.y + Math.cos(q.yaw) * ahead; look([cx, heightAt(world, cx, cy) + (wheels || 1.5), -cy], { far, from: q.yaw + (turn ?? -Math.PI / 2 + 0.5), up, fov: 46 }); };
}
/** Somebody comes, stops, turns to face the seat, sits down, sits a while and gets up again. */
async function sitter({ stage, look, game }, kind, { turn = 0.6, far = 4, warm = 0, seat = 10 } = {}) {
  const { createPerson, FIGURES } = await import("/src/draw/people.js"), { solidMaterial } = await import("/src/draw/plate.js"), { heightAt } = await import("/src/sim/world.js");
  const world = game.world, s = world.seats[game.round.state.seat], material = solidMaterial(stage.plate, { near: true }), p = createPerson(FIGURES[kind], { material, casts: stage.casts, ground: (x, z) => heightAt(world, x, -z) });
  stage.scene.add(p.mesh); p.show();
  const f = (s.f * Math.PI) / 180, side = 0.42 * (game.round.state.end ? -1 : 1), local = (x, z) => [s.x + Math.cos(f) * x - Math.sin(f) * z, -(s.y - Math.sin(f) * x - Math.cos(f) * z)], stand = local(side, -0.42), hips = local(side, 0.1), g = heightAt(world, s.x, s.y);
  const [x, z] = local(side * 7, -2.2);
  p.place(x, z, f + Math.PI / 2 * (side > 0 ? -1 : 1));
  let t = 0;
  const step = (dt) => { t += dt; p.move(dt, t < seat ? { to: stand, face: Math.hypot(p.at[0] - stand[0], p.at[2] - stand[1]) < 0.35 ? f : null, sit: { at: [hips[0], g + 0.53, hips[1]], yaw: f, stand } } : { to: local(side * 9, -3) }); };
  for (let i = 0; i < warm * 60; i++) step(1 / 60);
  return (dt) => { step(dt); look([(p.at[0] + stand[0]) / 2, p.at[1] + 0.8, (p.at[2] + stand[1]) / 2], { far, from: f + turn, up: 0.35, fov: 36 }); };
}
/** One of the regulars of Catford, in front of the seat: brought in from out of sight, or already `there`. */
async function regular({ stage, look, wait, game }, id, { there = true, rain = 0, music = false, can = false, crow = false, warm = 0, turn = 0.5, far = 3.6, high = 0.95, eyes = false, fov = 36, errand, open = false } = {}) {
  const all = stage.company.regulars, move = all.move, s = game.world.seats[game.round.state.seat], f = (s.f * Math.PI) / 180;
  let t = 0;
  all.move = (dt, sees) => {
    t += dt;
    const m = all.here.find((one) => one.id === id), [x, y] = m?.place ?? [0, 0];
    move(dt, { ...sees, quiet: true, rain, can, music: music ? { mood: "house", title: "", loud: 2, steps: t * 1.8, nod: 0.5 + 0.5 * Math.cos(t * 1.8 * Math.PI * 2) } : null, crows: crow ? [{ id: "len", x: x + Math.cos(f) * 1.9, y: y - Math.sin(f) * 1.9 }] : [] });
  };
  for (const m of all.here.splice(0)) m.p.show(false);
  if (!all.bring(id, there, errand)) throw new Error(`Nowhere for ${id} to stand.`);
  const { p } = all.here.at(-1);
  if (warm) wait(warm);
  let from = f + Math.PI + turn, seen = () => true;
  const about = () => [p.at[0], -p.at[2]];
  if (open) {
    // From wherever there is nothing in the way, nearest to his side and to where the sun is.
    const { solidsOf, gap } = await import("/src/sim/solid.js"), solids = solidsOf(game.world), { x: sx, z: sz } = stage.plate.uSunDir.value, sun = Math.atan2(sx, -sz);
    seen = (a) => { const [x, y] = about(); return Array.from({ length: 12 }, (_, i) => 0.7 + (i / 11) * far).every((d) => { const u = x + Math.sin(a) * d, v = y + Math.cos(a) * d; return solids.near(u, v).every((one) => gap(one, u, v)[0] > 0.35); }); };
    from = NaN;
    open = () => { const off = (a) => Math.abs(Math.abs(turned(a - p.body.yaw.x)) - 1.1) + 0.5 * Math.abs(turned(a - sun)); return Array.from({ length: 24 }, (_, i) => f + (i * Math.PI) / 12).filter(seen).sort((a, b) => off(a) - off(b))[0] ?? f + Math.PI + turn; };
  }
  const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  return () => { if (open && (Number.isNaN(from) || !seen(from))) from = open(); if (!eyes) look([p.at[0], p.at[1] + high, p.at[2]], { far, from, up: 0.3, fov }); };
}
const KINDS = ["coat", "stick", "jogger", "pram", "plank", "scooter", "dogwalker", "trolley", "plant", "bags", "post"];
/** The bicycle against each kind of thing that a bench has near it, along it and from its side. */
async function leaning({ game, stage, look }) {
  const { world } = game, { bike, trunks } = stage, seen = new Set(), spots = [], { x, y } = game.seat ?? world.seats[74];
  for (const seat of world.seats.filter((s) => !s.of).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))) {
    bike.settle(seat, trunks.stems.filter((t) => Math.hypot(t[0] - seat.x, t[1] - seat.y) < 24));
    const { on } = bike.parked;
    if (!seen.has(on)) spots.push([seat, 0.35], [seat, 1.9]);
    seen.add(on);
  }
  return (dt, i) => {
    const [seat, turn] = spots[i % spots.length];
    bike.settle(seat, trunks.stems.filter((t) => Math.hypot(t[0] - seat.x, t[1] - seat.y) < 24));
    const { f, lean } = bike.parked, { position: p } = bike.body;
    look([p.x, p.y + 0.5, p.z], { far: 2.6, from: (f * Math.PI) / 180 - Math.sign(lean) * turn, up: 0.6, fov: 42 });
  };
}
const LOW = { far: 4.2, high: 0.62, open: true }; // near enough to see what is on the ground beside them
const regulars = (id, { gap = 1 / 3, cell = [240, 280], cols = 10, frames = 20, ...more } = {}) => ({ at: TOWN, cell, cols, frames, gap, run: regular, args: [id, more] });
const wet = (id, more) => { const s = regulars(id, { rain: 2, ...more }); return { ...s, at: `${s.at}&sky=rain` }; };
/** The crowd of pigeons, put down `at` one of their places and perhaps sent up, seen from a `from`, or going along with one or all of them. */
async function crowd({ stage, look, wait }, { at = "green", up = null, aloft = 0, warm = 1, from = null, to = null, fov = 50, one = null, far = 1.4, high = 0.25, turn = 0.6 } = {}) {
  const { crowd: all } = stage.pigeons, eye = ([x, y, z], [u, v, w]) => { const { camera } = stage; camera.position.set(x, z, -y); camera.up.set(0, 1, 0); camera.lookAt(u, w, -v); camera.fov = fov; camera.updateProjectionMatrix(); };
  all.place(at);
  wait(warm);
  if (up) { all.lift(up[0], up[1], { home: false }); if (aloft === "settles") { for (let i = 0; i < 1200 && !all.birds.some((b) => b.at === "roof"); i++) wait(0.1); } else wait(aloft); }
  let mid = null;
  return (dt) => {
    const list = one === null ? all.birds : [all.birds[one]], now = ["x", "y", "z"].map((k) => list.reduce((s, b) => s + b[k] / list.length, 0));
    mid = mid ? mid.map((v, i) => v + (now[i] - v) * Math.min(1, dt * (one === null ? 4 : 14))) : now;
    if (from) eye(from, to ?? mid); else look([mid[0], mid[2] + high, -mid[1]], { far, from: turn, up: high, fov });
  };
}
export const STRIPS = {
  "pigeons-green": { at: PIGEONS, cell: [300, 200], cols: 6, frames: 18, gap: 1 / 4, run: crowd, args: [{ from: [928, 941.4, 7.1], to: [929.8, 945.6, 5.7], fov: 52 }] },
  "pigeon-walks": { at: PIGEONS, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 12, run: crowd, args: [{ one: 12, warm: 3, far: 1.3, high: 0.12, fov: 36 }] },
  "pigeons-rise": { at: PIGEONS, cell: [360, 240], cols: 5, frames: 20, gap: 1 / 6, run: crowd, args: [{ up: [929, 944], from: [927, 940.6, 7.2], to: [929.9, 946.5, 7.3], fov: 70 }] },
  "pigeon-rises": { at: PIGEONS, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: crowd, args: [{ up: [928, 962], one: 30, far: 2, high: 0.1, fov: 40 }] },
  "pigeons-wheel": { at: PIGEONS, cell: [360, 240], cols: 5, frames: 25, gap: 1 / 2, run: crowd, args: [{ up: [928, 955], aloft: 6, from: [953.5, 1000, 7.2], fov: 66 }] },
  "pigeon-wheels": { at: PIGEONS, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: crowd, args: [{ up: [928, 962], aloft: 6, one: 30, far: 2.2, high: 0.1, fov: 44 }] },
  "pigeons-land": { at: PIGEONS, cell: [360, 240], cols: 5, frames: 25, gap: 1 / 2, run: crowd, args: [{ up: [928, 955], aloft: "settles", from: [931, 1018.5, 7.4], to: [915.5, 1028, 13], fov: 62 }] },
  "pigeons-roof": { at: PIGEONS, cell: [360, 160], cols: 5, frames: 15, gap: 1 / 3, run: crowd, args: [{ at: "roof", from: [925, 1016.5, 15.2], to: [916.2, 1021.5, 12.9], fov: 40 }] },
  "pigeons-above": { at: `${PIGEONS}&view=up`, cell: [360, 300], cols: 5, frames: 15, gap: 1 / 2, run: crowd, args: [{ up: [928, 955], aloft: 1, from: [931, 950, 110], to: [931, 990, 5], fov: 55 }] },
  "dog-walks": { at: PARK, cell: [240, 200], cols: 10, frames: 10, gap: 1 / 12, run: dog, args: [0, [[0, 30, { through: true, speed: 0.8 }]]] },
  "dog-trots": { at: PARK, cell: [240, 200], cols: 10, frames: 10, gap: 1 / 15, run: dog, args: [1, [[0, 30, { through: true }]]] },
  "dog-sits": { at: PARK, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 6, run: dog, args: [0, [[0, 1.2, {}], [1.6, null, { sit: true, keen: 1 }], [3, null, { lie: true }]]] },
  "dog-long": { at: PARK, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 6, run: dog, args: [2, [[0, 1.2, {}], [1.6, null, { sit: true, keen: 1 }], [3, null, { lie: true }]]] },
  "bus-stops": { at: TOWN, cell: [300, 220], cols: 8, frames: 48, gap: 1 / 3, run: street, args: [{ warm: 3.2, far: 9, ahead: 1.5 }] },
  "bus-brakes": { at: TOWN, cell: [300, 200], cols: 8, frames: 16, gap: 1 / 4, run: street, args: [{ warm: 2.6, follow: true, ahead: 0, turn: -Math.PI / 2, far: 12, up: 0.4 }] },
  "car-bends": { at: TOWN, cell: [300, 200], cols: 8, frames: 16, gap: 1 / 4, run: street, args: [{ bus: false, at: 500, warm: 1, follow: true, ahead: 0, turn: -0.5, far: 6, up: 1, wheels: 0.6 }] },
  "crow-gale": { at: `${PARK}&sky=gale`, cell: [240, 200], cols: 10, frames: 40, gap: 1 / 10, run: bird, args: ["maureen", [[0, "rest", 99]], { warm: 2, air: "gale" }] },
  "crow-crabs": { at: `${PARK}&sky=gale`, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: bird, args: ["maureen", [[0.1, "fly", [0, 26, 1]]], { far: 2.6, warm: 1.2, turn: Math.PI, up: 0.9, air: "gale" }] },
  "crow-wet": { at: `${PARK}&sky=rain`, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 24, run: bird, args: ["maureen", [[0, "rest", 99]], { warm: 8.8, air: "rain" }] },
  "robin-gale": { at: `${PARK}&sky=gale`, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 10, run: bird, args: ["landlord", [[0, "rest", 99]], { far: 0.55, warm: 2, high: 0.09, air: "gale" }] },
  "robin-wet": { at: `${PARK}&sky=rain`, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 24, run: bird, args: ["landlord", [[0, "rest", 99]], { far: 0.55, warm: 8.8, high: 0.09, air: "rain" }] },
  "crow-walks": { at: PARK, cell: [240, 200], cols: 10, frames: 10, gap: 1 / 15, run: bird, args: ["maureen", [[0.1, "go", [0, 4]]], { warm: 1 }] },
  "crow-pecks": { at: PARK, cell: [240, 200], cols: 10, frames: 10, gap: 1 / 20, run: bird, args: ["maureen", [[0.3, "jab", 0.42]], { warm: 0.3 }] },
  "crow-flies": { at: PARK, cell: [240, 200], cols: 10, frames: 40, gap: 1 / 20, run: bird, args: ["maureen", [[0.1, "fly", [0, 6]]], { far: 1.9, warm: 0.1 }] },
  "crow-rows": { at: PARK, cell: [240, 200], cols: 10, frames: 10, gap: 1 / 30, run: bird, args: ["maureen", [[0.1, "fly", [0, 40, 5]]], { far: 2.4, warm: 1.3, turn: -2 }] },
  "magpie-bounds": { at: PARK, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: bird, args: ["give", [[0.1, "go", [0, 6]]], { warm: 0.6 }] },
  "magpie-flies": { at: PARK, cell: [240, 200], cols: 10, frames: 30, gap: 1 / 20, run: bird, args: ["give", [[0.1, "fly", [0, 5]]], { far: 1.9, warm: 0.1 }] },
  "robin-hops": { at: PARK, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: bird, args: ["landlord", [[0.1, "go", [0, 2]]], { far: 0.55, warm: 0.3, high: 0.09 }] },
  "robin-flies": { at: PARK, cell: [240, 200], cols: 10, frames: 20, gap: 1 / 20, run: bird, args: ["landlord", [[0.1, "fly", [0, 2.5]]], { far: 0.8, warm: 0.1, high: 0.09 }] },
  sofa: { at: PARK, cell: [300, 220], cols: 8, frames: 8, gap: 1 / 6, run: carriers, args: ["sofa", { rest: 99 }] },
  "sofa-down": { at: PARK, cell: [260, 200], cols: 9, frames: 45, gap: 1 / 3, run: carriers, args: ["sofa", {}] },
  asks: { at: PARK, cell: [300, 240], cols: 8, frames: 32, gap: 1 / 3, run: company, args: [[[0.1, "called", { type: "stranger", who: 1 }], [4, "in", 1], [4, "answered", { type: "stranger" }, true], [8, "out"]]] },
  refused: { at: PARK, cell: [300, 240], cols: 8, frames: 24, gap: 1 / 3, run: company, args: [[[0.1, "called", { type: "stranger", who: 4 }], [4, "answered", { type: "stranger" }, false]]] },
  "dog-asks": { at: PARK, cell: [300, 240], cols: 8, frames: 32, gap: 1 / 3, run: company, args: [[[0.1, "called", { type: "dog", who: 0 }], [4, "dogin"], [4, "answered", { type: "dog" }, true], [7.5, "dogout"]], { at: [0, 0.5, -1.6] }] },
  passes: { at: PARK, cell: [300, 220], cols: 8, frames: 32, gap: 1 / 4, run: company, args: [[[0.1, "send", "dogwalker", 1], [6, "send", "pram", -1]], { at: [0, 0.8, -2.6], from: [0, 1.3, 0], warm: 23 }] },
  sits: { at: PARK, cell: [260, 260], cols: 9, frames: 27, gap: 1 / 6, run: sitter, args: ["bags", { warm: 1.6, seat: 99 }] },
  rises: { at: PARK, cell: [260, 260], cols: 9, frames: 27, gap: 1 / 6, run: sitter, args: ["bags", { warm: 7.8, seat: 8 }] },
  "mags-rain": wet("mags", { warm: 4 }), "tony-rain": wet("tony", { warm: 3.5 }), "phils-rain": wet("phils", { warm: 4, far: 6 }), "dennis-rain": wet("dennis", { warm: 3.5 }), "colette-rain": wet("colette", { warm: 3.5 }), "doreen-rain": wet("doreen", { warm: 3 }), "doreen-hurries": wet("doreen", { warm: 16 }), "perry-rain": wet("perry", { warm: 3.5 }),
  "mags-conducts": regulars("mags"), "mags-leads": regulars("mags", { music: true, warm: 5 }),
  "lobs-afoot": { at: `${TOWN}&view=foot`, cell: [420, 300], cols: 4, frames: 16, gap: 0.13, run: ({ game, wait }) => {
    // The game goes by the wall clock while something is held, which here is the strip's own.
    let now = performance.now();
    performance.now = () => now;
    const key = (type) => window.dispatchEvent(Object.defineProperty(new KeyboardEvent(type, { key: "e" }), "timeStamp", { value: now })), { foot, world } = game, bin = world.bins.find((b) => !b.guess), { litter } = game.round.state;
    foot.place(bin.x, bin.y - 2.6);
    Object.assign(foot, { yaw: 0, pitch: -12 });
    litter.push({ k: "can", x: bin.x + 0.1, y: bin.y - 1.6, up: 0, turn: 0.4, on: null });
    wait(0.2);
    key("keydown"); key("keyup");
    wait(0.6);
    return (dt, i) => { const was = now; now += dt * 1000; if (i === 1 && !foot.held1) { foot.held1 = was; key("keydown"); } if (foot.held1 && now - foot.held1 > 780 && !foot.let) { foot.let = true; key("keyup"); } };
  } },
  "chafes": { at: PARK, cell: [320, 260], cols: 4, frames: 12, gap: 0.28, run: ({ stage }) => { stage.seats.hands.chafe(); return () => {}; } },
  "flags": { at: TOWN, cell: [300, 340], cols: 8, frames: 8, gap: 0.15, run: ({ game, stage, look }) => { const { x, y } = game.world.street.find((o) => o.k === "feather"), z = stage.ground.at?.(x, y) ?? stage.bike.body.position.y; return (dt, i) => { stage.plate.uBlow.value.set(0.6, 0.8, i < 4 ? 0.15 : 1.1, 0.3); look([x, z + 4.6, -y + 1], { far: 9, from: (320 * Math.PI) / 180, up: -1.6, fov: 44 }); }; } },
  "bike-leans": { at: TOWN, cell: [420, 380], cols: 4, frames: 8, gap: 0.1, run: leaning },
  "tony-walks": regulars("tony", { there: false, warm: 5 }), "tony-tidies": regulars("tony", { warm: 7, errand: 0, ...LOW }), "tony-dances": regulars("tony", { warm: 5, music: true, ...LOW }),
  "tony-comes": regulars("tony", { there: false, warm: 5.5, gap: 0.9, cell: [480, 420], cols: 4, frames: 8, ...LOW, far: 3.8 }), "tony-snow": { ...regulars("tony", { there: false, warm: 5.5, gap: 0.9, cell: [480, 420], cols: 4, frames: 4, ...LOW, far: 3.8 }), at: `${TOWN}&sky=frozen` }, "tony-pats": regulars("tony", { warm: 4.5, gap: 1 / 2, errand: 1, ...LOW }), "tony-tells": regulars("tony", { warm: 3.5, errand: 2, ...LOW }), "tony-throws": regulars("tony", { warm: 3, errand: 3, gap: 1 / 1.7, ...LOW, far: 6.5 }), "tony-offers": regulars("tony", { warm: 3.5, errand: 4, gap: 1 / 1.7, ...LOW }),
  "phils-walk": regulars("phils", { there: false, warm: 6, far: 6 }), "phils-rest": regulars("phils", { far: 6 }),
  "dennis-stares": regulars("dennis", { there: false, warm: 9, gap: 1 / 2 }), "dennis-warns": regulars("dennis", { can: true, warm: 4 }),
  "colette-walks": regulars("colette", { there: false, warm: 5 }), "colette-checks": regulars("colette"), "colette-hides": regulars("colette", { crow: true, warm: 3 }), "colette-dances": regulars("colette", { music: true, warm: 4 }),
  "doreen-writes": regulars("doreen", { warm: 5 }), "doreen-asks": regulars("doreen", { warm: 3, crow: true }), "doreen-advises": regulars("doreen", { warm: 4, can: true }),
  "perry-opens": regulars("perry", { gap: 1 / 1.6 }), "perry-toasts": regulars("perry", { warm: 4, can: true }), "perry-attends": regulars("perry", { warm: 4, music: true }),
  ...Object.fromEntries(KINDS.map((k) => [k, walker(k)])),
  ...Object.fromEntries(KINDS.map((k) => [`${k}-front`, walker(k, { set: { turn: 0.7 } })])),
};
