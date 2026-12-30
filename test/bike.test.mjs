import test from "node:test";
import assert from "node:assert/strict";
import { loadPlace } from "./load.mjs";
import { THREE, triangles, meet } from "./solids.mjs";
import { parkBike, LOCK, LONG, LEANS } from "../site/src/sim/bike.js";
import { footing, sideOf, twoWay } from "../site/src/sim/sides.js";
import { heightAt, fenced, SOLID } from "../site/src/sim/world.js";
import { BENCHES, makeOf } from "../site/src/sim/benches.js";
import { BIKE } from "../site/src/words.js";

const [{ builder, createTrunks }, { bikeParts, lock, poseOf }, { benchMakes }, { bench, BENCH, EYES }] = await Promise.all(["solids", "bike", "sitter", "heading"].map((name) => import(`../site/src/draw/${name}.js`)));

const rad = Math.PI / 180, turned = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / rad;
const PLACES = [["catford", () => "paving"], ["park", () => "grass"]].map(([place, kind]) => { const world = loadPlace(place); return { world, kind, trunks: world.trees.map(([x, y, h]) => [x + 0.5, y + 0.5, Math.max(0.13, Math.min(0.55, h / 40))]) }; });
const parked = PLACES.flatMap(({ world, kind, trunks }) => world.seats.map((seat, i) => { const near = trunks.filter(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < 24 && Math.hypot(x - seat.x, y - seat.y) > 3.6); return [parkBike(world, seat, { kind, trunks: near }), { world, seat, kind, trunks: near, name: `${world.place} ${i}` }]; }));
const each = (check) => parked.forEach((one) => check(...one));

test("the bicycle is a few steps from every bench, against something, and there is a line about each", () => {
  const seen = new Set();
  each((bike, { seat, name }) => {
    seen.add(bike.on);
    assert.ok(BIKE[bike.on], `${name}: ${bike.on}`);
    const d = Math.hypot(bike.x - seat.x, bike.y - seat.y);
    assert.ok(d > 0.9 && d < (bike.on === "stand" ? 25.5 : 9), `${name} is ${d.toFixed(1)} m off`);
    assert.ok([bike.x, bike.y, bike.f, bike.lean].every(Number.isFinite) && bike.lean !== 0, name);
  });
  assert.ok(seen.has("rail") && seen.size > 2, [...seen].join());
});

test("it is not between a sitter and the shade, nor in a gate, a wall or anybody's way through a railing", () => {
  each((bike, { world, seat, name }) => {
    if (!twoWay(seat) && Math.hypot(bike.x - seat.x, bike.y - seat.y) > 1.5) assert.ok(turned(seat.f * rad, Math.atan2(bike.x - seat.x, bike.y - seat.y)) > 30, `${name} has it in front`);
    for (const g of world.gates ?? []) for (const [x, y] of g.p) assert.ok(Math.hypot(x - bike.x, y - bike.y) > LONG, `${name} has it in a gate`);
    if (bike.on !== "rail") return;
    for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const x = bike.x + Math.sin(bike.f * rad) * u, y = bike.y + Math.cos(bike.f * rad) * u;
      assert.ok(heightAt(world, x, y, SOLID) - heightAt(world, x, y) < 0.6 && !fenced(world, x, y, 0.05), `${name} has it in something`);
    }
    assert.ok(fenced(world, bike.x, bike.y, 0.4), `${name} has it locked to nothing`);
  });
});

test("turning round on a bench leaves the bicycle where it is", () => {
  each((bike, { world, seat, kind, trunks, name }) => { if (twoWay(seat)) assert.deepEqual(parkBike(world, sideOf(seat, 1), { kind, trunks }), bike, name); });
});

test("a bicycle stand near a bench is used before anything else", () => {
  const { world, kind } = PLACES[1], seat = world.seats[0], a = (seat.f + 100) * rad;
  const spots = [4, 6, 8, 10].map((d) => ({ k: "stand", x: seat.x + Math.sin(a) * d, y: seat.y + Math.cos(a) * d, f: 20 })), bikes = spots.map((stand) => [stand, parkBike({ ...world, street: [stand] }, seat, { kind })]), used = bikes.filter(([, b]) => b.on === "stand");
  assert.ok(used.length > 1, bikes.map(([, b]) => b.on).join());
  for (const [stand, b] of used) { assert.ok(Math.hypot(b.x - stand.x, b.y - stand.y) < 0.3); assert.ok(Math.abs(Math.sin((b.f - stand.f) * rad)) < 1e-6); }
  const [[stand]] = used, taken = (...sides) => parkBike({ ...world, street: [{ ...stand, bikes: sides.map((side) => ({ side })) }] }, seat, { kind }), right = (b) => Math.sign((b.x - stand.x) * Math.cos(stand.f * rad) - (b.y - stand.y) * Math.sin(stand.f * rad));
  for (const side of [-1, 1]) assert.ok(taken(side).on !== "stand" || right(taken(side)) === -side, "somebody else's bicycle is on that side");
  assert.notEqual(taken(-1, 1).on, "stand");
});

test("a stand further off is used if it is walked past on the way, and not one over the road", () => {
  const { world, kind } = PLACES[1], uses = (seat, d, on) => [100, 140, 180, 220, 260].some((turn) => { const a = (seat.f + turn) * rad, stand = { k: "stand", x: seat.x + Math.sin(a) * d, y: seat.y + Math.cos(a) * d, f: 20 }; return parkBike({ ...world, street: [stand] }, seat, { kind: on(seat, a) }).on === "stand"; });
  const open = () => kind, road = (seat, a) => (x, y) => { const s = (x - seat.x) * Math.sin(a) + (y - seat.y) * Math.cos(a); return s > 8 && s < 14 ? "road" : kind(x, y); };
  assert.ok(world.seats.some((seat) => uses(seat, 20, open)));
  assert.ok(!world.seats.some((seat) => uses(seat, 20, road) || uses(seat, 28, open)));
});

const bicycle = bikeParts(builder()).geometry(), title = bench(), makes = { ...Object.fromEntries(Object.entries(benchMakes()).map(([make, b]) => [make, b.geometry()])), title: title.geometry }, ONE = new THREE.Vector3(1, 1, 1);
/** The bicycle where it is left by a bench, in the bench's own frame. */
function beside(world, seat, bike) {
  const { position, rotation } = poseOf(world, bike), a = seat.f * rad;
  const own = new THREE.Matrix4().compose(new THREE.Vector3(seat.x, footing(world, seat), -seat.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a), ONE).invert();
  return triangles(bicycle, own.multiply(new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(rotation), ONE)));
}
const FLAT = { place: "title", w: 240, h: 240, field: new Float32Array(240 * 240 * 4), seats: [] };

test("each make of bench is made of the parts that the rules have it made of", () => {
  for (const [make, geometry] of Object.entries(makes)) {
    const p = geometry.attributes.position.array, SPARE = 0.02;
    const outside = (x, y, z) => !BENCHES[make].some(([u, v, w, d, low, high]) => Math.abs(x - u) < w / 2 + SPARE && Math.abs(-z - v) < d / 2 + SPARE && y > low - SPARE && y < high + SPARE);
    const lost = []; for (let i = 0; i < p.length; i += 3) if (outside(p[i], p[i + 1], p[i + 2])) lost.push([p[i], p[i + 1], p[i + 2]].map((v) => v.toFixed(2)).join());
    assert.deepEqual([...new Set(lost)].slice(0, 12), [], make);
  }
});

test("leant on the end of a bench it touches it, and goes through no slat, leg or arm of it", () => {
  const wood = Object.fromEntries(Object.entries(makes).map(([make, b]) => [make, triangles(b)])), rests = (world, seat, bike, make, name) => {
    assert.equal(meet(beside(world, seat, bike), wood[make]), null, name);
    assert.ok(meet(beside(world, seat, { ...bike, lean: bike.lean + Math.sign(bike.lean) * 4 * rad }), wood[make]), `${name}: it leans on nothing`);
  };
  for (const make of Object.keys(LEANS)) {
    const seat = { x: 120, y: 70, f: 0, back: make !== "stool", make: make === "stool" ? undefined : make, kind: make === "table" ? "table" : undefined };
    rests(FLAT, seat, parkBike(FLAT, seat, { kind: () => "road" }), make, make);
  }
  for (const [bike, { world, seat, name }] of parked) if (bike.on === "bench") rests(world, seat, bike, makeOf(seat), name);
});

/** The bars, rails and posts of the railings near a place, as draw/railings.js has them. */
function railings(world, { x, y }) {
  const b = builder(), put = (px, py, up, yaw, w, h, d) => b.add(new THREE.BoxGeometry(w, h, d), new THREE.Color("#000"), new THREE.Matrix4().makeRotationY(-yaw).setPosition(px, heightAt(world, px, py) + up + h / 2, -py));
  for (const { h, p } of world.rails) for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], l = Math.hypot(p[i + 1][0] - ax, p[i + 1][1] - ay), dx = (p[i + 1][0] - ax) / l, dy = (p[i + 1][1] - ay) / l, yaw = Math.atan2(dx, dy), spans = Math.max(1, Math.round(l / 2.4)), pitch = l / spans / Math.max(1, Math.round(l / spans / 0.11)), mid = (x - ax) * dx + (y - ay) * dy;
    if (mid < -1.5 || mid > l + 1.5 || Math.abs((x - ax) * dy - (y - ay) * dx) > 1.2) continue;
    for (let u = pitch / 2; u < l; u += pitch) if (Math.abs(u - mid) < 1.2) { put(ax + dx * u, ay + dy * u, 0, yaw, 0.021, h - 0.12, 0.021); put(ax + dx * u, ay + dy * u, h - 0.12, yaw, 0.026, 0.12, 0.026); }
    for (let n = 0; n <= spans; n++) if (Math.abs((n * l) / spans - mid) < 1.2) put(ax + (dx * n * l) / spans, ay + (dy * n * l) / spans, 0, yaw, 0.036, 1.05, 0.036);
    for (const up of [0.123, h - 0.177]) put(ax + dx * mid, ay + dy * mid, up, yaw, 0.04, 0.014, 2.4);
  }
  return triangles(b.geometry());
}
const own = (world, bike) => { const { position, rotation } = poseOf(world, bike); return new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(rotation), ONE); };
const shackle = builder(); lock(shackle);

test("leant on a railing or a tree it goes through none of it, and rests on it, and its lock goes round a bar", () => {
  const { world } = PLACES[0], seen = new Set(), over = (bike) => ({ ...bike, lean: bike.lean + Math.sign(bike.lean) * 8 * rad });
  for (const { world, bike, name } of parked.filter(([bike, { world }]) => bike.on === "rail" && !seen.has(`${bike.x} ${bike.y}`) && seen.add(`${bike.x} ${bike.y}`) && world.rails).map(([bike, more]) => ({ bike, ...more }))) {
    const bars = railings(world, bike), side = Math.sign(bike.lean), a = bike.turn * rad;
    assert.equal(meet(triangles(bicycle, own(world, bike)), bars), null, name);
    assert.ok(meet(triangles(bicycle, own(world, over(bike))), bars), `${name}: it leans on nothing`);
    const at = own(world, bike).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, a, (side * Math.PI) / 2, "YXZ")).setPosition(side * 0.238 * Math.cos(a), LOCK.up, -LOCK.along - side * 0.238 * Math.sin(a)));
    assert.equal(meet(triangles(shackle.geometry(), at), bars), null, `${name}: the lock is in a bar`);
    // What is inside the loop of it, as two triangles.
    const [p, q, r, t] = [[0.02, -0.044], [0.02, 0.044], [0.19, 0.044], [0.19, -0.044]].map(([y, z]) => new THREE.Vector3(0, y, z)), inside = new THREE.BufferGeometry().setFromPoints([p, q, r, p, r, t]);
    assert.ok(meet(triangles(inside, at), bars), `${name}: the lock is round nothing`);
  }
  assert.ok(seen.size > 5 && world.rails.length);
  for (const { world, kind } of PLACES) {
    const trunks = createTrunks(world, {}, { bark: new THREE.Color("#665544") }), done = new Set();
    for (const [i, seat] of world.seats.entries()) {
      const bike = parkBike(world, seat, { kind, trunks: trunks.stems.filter(([x, y]) => Math.hypot(x - seat.x, y - seat.y) < 24) });
      if (bike.on !== "tree" || done.has(`${bike.x} ${bike.y}`)) continue;
      done.add(`${bike.x} ${bike.y}`);
      trunks.settle(bike.x, bike.y);
      const wood = trunks.group.children[0].children.filter(({ geometry: { boundingSphere: { center: c } } }) => Math.hypot(c.x - bike.x, c.z + bike.y) < 9).flatMap(({ geometry }) => triangles(geometry)).filter(({ low, high }) => high[0] > bike.x - 1.2 && low[0] < bike.x + 1.2 && high[2] > -bike.y - 1.2 && low[2] < -bike.y + 1.2);
      assert.equal(meet(triangles(bicycle, own(world, bike)), wood), null, `${world.place} ${i}`);
    }
    assert.ok(done.size > 2, `${world.place}: ${done.size} against trees`);
  }
});

test("on the title it is not seen through the letters, in a window of any shape", () => {
  const bike = parkBike(FLAT, BENCH, { kind: () => "grass" }), inside = (x, y, p) => p.reduce((odd, [a, b], i) => { const [c, d] = p.at(i - 1); return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !odd : odd; }, false);
  assert.equal(bike.on, "bench");
  for (const [shape, eye] of Object.entries(EYES)) for (const { t } of beside(FLAT, BENCH, bike)) for (let i = 0; i < 9; i += 3) for (const hole of title.holes) {
    const k = (hole[0][2] - eye[2]) / (t[i + 2] - eye[2]);
    assert.ok(k <= 0 || !inside(eye[0] + (t[i] - eye[0]) * k, eye[1] + (t[i + 1] - eye[1]) * k, hole), shape);
  }
});
