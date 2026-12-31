import * as THREE from "three";
import { builder, createBuildings } from "./solids.js";
import { crowd } from "./cells.js";
import { solidMaterial } from "./plate.js";
import { carParts, createVehicles, letter, LAMPS, PAINTS } from "./vehicles.js";
import { createStops, MOST, riderOf, RIDERS } from "./stops.js";
import { createPassers, WALKERS } from "./passers.js";
import { createStreet, KINDS, standing } from "./street.js";
import { createComers } from "./lived.js";
import { createStaff } from "./staff.js";
import { createShopfronts, frontsShape } from "./shopfronts.js";
import { createCounter } from "./counter.js";
import { createShutters } from "./shutters.js";
import { createSides } from "./sides.js";
import { createGlow } from "./takeaway.js";
import { createPaint } from "./paint.js";
import { createSouth } from "./south.js";
import { createNorth } from "./north.js";
import { createLights } from "./signals.js";
import { heightAt } from "../sim/world.js";
import { createTraffic } from "../sim/traffic.js";
import { placeStops } from "../sim/stops.js";
import { createTimetable } from "../sim/buses.js";
import { bustle } from "../sim/routes.js";
import { kerbside } from "../sim/kerbside.js";
import { createRounds } from "../sim/deliveries.js";

const c = (hex) => new THREE.Color(hex);
const BLACK = c("#2f373d"), CREAM = c("#f3e7cb"), WHITE = c("#ffffff");

/** The big cat over the way into the shops, lying along its sign. The head is separate, because it keeps an eye out. */
const CAT_BEAM = 5.5;
function catParts(body, head) {
  const FUR = c("#39434b"), WOOL = c("#f8efdb"), PINK = c("#e09a86"), BEAM = c("#2d2c30"), TEAL = c("#2fa58a"), ball = (b, x, y, z, sx, sy, sz, colour, turn = 0, base = 0) => b.add(new THREE.SphereGeometry(1, 22, 14), colour, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn), new THREE.Vector3(sx, sy, sz)), base);
  const T = CAT_BEAM;
  // The sign, held up by two girders between the houses on either side of the passage. Its free end is over the shop to the south.
  body.box(-0.9, T - 0.5, 0, 9.2, 0.98, 0.46, BEAM); body.box(-0.9, T - 0.01, 0, 9.3, 0.06, 0.54, BEAM);
  body.box(-2.1, T - 1.2, 0.34, 8, 0.26, 0.26, BEAM); body.box(-2.1, T - 0.42, 1.7, 8, 0.24, 0.24, BEAM); body.box(-2.6, T - 1.04, 0.15, 0.3, 0.3, 0.4, BEAM); body.box(-4.4, T - 0.42, 0.9, 0.22, 0.22, 1.6, BEAM);
  for (const s of [-1, 1]) letter(body, "CATFORD CENTRE", 0.56, (u, v) => [s * u - 0.55, T - 0.77 + v, s * 0.245], TEAL);
  // Hips high, shoulders down, and one arm round the front of the sign after whatever is under it.
  body.tube([[-0.42, T + 2.95, 0.5, 0.3], [-0.42, T + 2.6, 0.46, 0.68], [-0.32, T + 2.1, 0.28, 0.8], [-0.14, T + 1.55, 0.04, 0.78], [0.02, T + 1.1, -0.2, 0.68], [0.08, T + 0.75, -0.45, 0.5]], FUR, { sides: 18 });
  ball(body, 0.6, T + 1.12, -0.08, 0.34, 0.56, 0.42, FUR);
  body.tube([[0.62, T + 0.9, -0.12, 0.27], [0.76, T + 0.4, -0.2, 0.2], [0.78, T + 0.16, -0.28, 0.17]], FUR, { sides: 12 });
  ball(body, 0.8, T + 0.13, -0.36, 0.21, 0.14, 0.27, WOOL);
  ball(body, -0.5, T + 1.08, -0.3, 0.36, 0.5, 0.42, FUR);
  body.tube([[-0.55, T + 1.0, -0.38, 0.33], [-0.86, T + 0.45, -0.56, 0.28], [-0.84, T - 0.2, -0.66, 0.24], [-0.52, T - 0.7, -0.66, 0.21], [-0.02, T - 0.93, -0.6, 0.18], [0.3, T - 0.96, -0.55, 0.17]], FUR, { sides: 14 });
  ball(body, 0.42, T - 0.96, -0.55, 0.28, 0.18, 0.21, FUR);
  body.tube([[-0.95, T + 2.15, 0.42, 0.42], [-1.08, T + 1.35, 0.42, 0.34], [-0.98, T + 0.75, 0.3, 0.2], [-1.02, T + 0.2, 0.1, 0.17]], FUR, { sides: 12 });
  ball(body, -1.02, T + 0.13, -0.06, 0.2, 0.14, 0.3, WOOL);
  body.tube([[0.1, T + 2.1, 0.5, 0.4], [0.24, T + 1.3, 0.62, 0.32], [0.2, T + 0.2, 0.34, 0.17]], FUR, { sides: 12 });
  body.tube([[-0.45, T + 2.9, 0.6, 0.27], [-0.56, T + 3.5, 0.72, 0.2], [-0.7, T + 4.3, 0.7, 0.17], [-0.78, T + 4.95, 0.6, 0.155]], FUR, { sides: 12 });
  body.tube([[-0.78, T + 4.95, 0.6, 0.155], [-0.77, T + 5.2, 0.52, 0.13], [-0.72, T + 5.34, 0.42, 0.05]], WOOL, { sides: 12 });
  // The head, facing -z, turned about its own neck.
  ball(head, 0, 0.12, 0, 0.95, 0.84, 0.82, FUR);
  ball(head, 0, -0.18, -0.42, 0.6, 0.46, 0.52, WOOL);
  ball(head, 0, 0.32, -0.52, 0.17, 0.42, 0.32, WOOL);
  for (const s of [-1, 1]) {
    ball(head, s * 0.23, -0.2, -0.82, 0.27, 0.2, 0.18, WOOL);
    const tip = [s * 0.74, 1.26, -0.02], root = [[s * 0.24, 0.78, 0.0], [s * 0.88, 0.42, 0.02], [s * 0.56, 0.62, 0.34]];
    head.tri(root[0], root[1], tip, FUR); head.tri(root[1], root[2], tip, FUR); head.tri(root[2], root[0], tip, FUR);
    head.tri([s * 0.36, 0.76, -0.025], [s * 0.78, 0.52, -0.02], [s * 0.7, 1.08, -0.035], PINK);
    ball(head, s * 0.37, 0.24, -0.66, 0.205, 0.18, 0.1, c("#f2b233"), 0, -2);
    ball(head, s * 0.37, 0.24, -0.735, 0.06, 0.155, 0.045, c("#232b31"));
    for (const k of [-1, 0, 1]) head.tube([[s * 0.35, -0.2 + k * 0.05, -0.92, 0.014], [s * 1.25, -0.16 + k * 0.17, -0.8, 0.007]], WOOL, { sides: 4 });
  }
  ball(head, 0, -0.03, -0.96, 0.11, 0.075, 0.07, PINK);
}

export function createTown(world, plate, palette, casts, { date, calm = false, sight }) {
  const group = new THREE.Group(), material = solidMaterial(plate, { marks: LAMPS, stirs: true }), ground = (x, y) => heightAt(world, Math.max(1, Math.min(world.w - 2, x)), Math.max(1, Math.min(world.h - 2, y)));
  const place = (x, y, yaw) => new THREE.Matrix4().compose(new THREE.Vector3(x, ground(x, y), -y), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -yaw, 0)), new THREE.Vector3(1, 1, 1));
  const show = (mesh) => { mesh.frustumCulled = false; group.add(mesh); return casts.add(mesh); };
  const stand = (parts, spots, colours) => { if (spots.length) group.add(crowd(parts.geometry(), material, spots, { colours, casts })); };

  const { posts, parked, lamps } = kerbside(world), at = ({ x, y, yaw }) => place(x, y, yaw);
  const slim = builder();
  slim.tube([[0, -0.3, 0, 0.1], [0, 1.25, 0, 0.095], [0, 1.36, 0, 0.06], [0, 6.3, 0, 0.046], [0, 6.68, -0.03, 0.042], [0, 6.98, -0.14, 0.04], [0, 7.12, -0.32, 0.038], [0, 7.1, -0.52, 0.036], [0, 6.95, -0.68, 0.034], [0, 6.75, -0.76, 0.032]], BLACK, { sides: 7 });
  slim.box(0, 6.72, -0.82, 0.22, 0.07, 0.66, BLACK); slim.box(0, 6.678, -0.86, 0.16, 0.02, 0.46, CREAM, -1);
  // The same lamp all along the road, whether the map has it or not.
  stand(slim, [...lamps.map((lamp) => (lamp.lean ? at(lamp).multiply(new THREE.Matrix4().makeRotationZ(lamp.lean)) : at(lamp))), ...posts.map(at)]);

  const car = builder();
  carParts(car);
  stand(car, parked.map(at), parked.map(({ paint }) => PAINTS[Math.floor(paint * 7.99)]));

  if (world.street?.length) group.add(createStreet(world, material, casts, ground, plate));
  // What is put out and taken in by the hour.
  const comers = world.today && createComers(world, material, { drawn: KINDS, place: (one) => standing(one, ground(one.x, one.y)) });
  if (comers) { comers.mesh.userData.moves = true; show(comers.mesh); }
  if (world.shops?.length) group.add(createShopfronts(world, material, casts, ground));
  // The shops that can be gone into, each with its front as it is from the road.
  const counters = (world.shops ?? []).filter((shop) => shop.room).map((shop, i, all) => {
    const who = all.slice(0, i).filter((s) => s.room === shop.room).length, counter = createCounter(shop, who, { plate, material, ground, shut: show(new THREE.Mesh(frontsShape([shop], ground), material)), calm });
    group.add(counter.group);
    return counter;
  });
  const shutters = createShutters(world, plate, ground);
  group.add(shutters.group);
  if (world.beyond?.length) group.add(createBuildings({ buildings: world.beyond, minH: world.minH }, plate, palette));
  if (world.sides?.length) group.add(createSides(world, plate));
  const glow = world.shops && createGlow(world, plate, ground);
  if (glow) group.add(glow);
  const painted = createPaint(world, plate, ground);
  group.add(painted);
  if (world.south) group.add(createSouth(world, material, casts, ground));
  const traffic = createTraffic([...world.routes, ...world.buses.lines], ground, world.crossings, { roads: world.routes.length, signals: world.signals, refuse: world.today && createRounds(world, world.today.date) }), { lanes } = traffic, halts = placeStops(world, traffic), timetable = createTimetable(world.buses, date);
  traffic.serve(timetable, halts);
  if (world.north) group.add(createNorth(world, plate, casts, ground, new Map(halts.map(({ shelter, name }) => [shelter, name]))));
  const lights = createLights(world, plate, casts, ground, { traffic, calm });
  group.add(lights.mesh);
  const { drive: roll } = createVehicles(traffic, { plate, show: (mesh) => { mesh.userData.moves = true; return show(mesh); }, group, calm, routes: world.buses.routes }), folk = Array.from({ length: MOST + WALKERS }, (_, n) => [Math.random() + Math.floor(n / RIDERS.length), riderOf(n)]).sort((a, b) => a[0] - b[0]).map(([, look]) => look);
  // Both have some of those that nobody else is dressed like.
  const stops = createStops({ halts, traffic, timetable, material, casts, group, ground, looks: folk.filter((_, n) => n % 2).slice(0, MOST), calm, sight, world, hold: (door) => staff?.doors.hold(door) }), passers = createPassers({ world, traffic, material, casts, group, ground, looks: folk.filter((_, n) => !(n % 2)).slice(0, WALKERS), calm, sight });
  // Whoever belongs to all of this: the shops, the lorry, the vans, the pub and the works.
  const staff = comers && createStaff({ world, traffic, comers, material, casts, group, ground, calm, sight });

  // The cat, and which way it is looking.
  const body = builder(), skull = builder(), statue = new THREE.Group();
  catParts(body, skull);
  const torso = new THREE.Mesh(body.geometry(), material), head = new THREE.Mesh(skull.geometry(), material), [cx, cy] = world.cat, facing = 1.95; // the way its sign faces, clockwise from north
  statue.position.set(cx, ground(cx, cy), -cy);
  statue.rotation.y = -facing;
  head.position.set(0.12, CAT_BEAM + 0.5, -0.95);
  head.scale.setScalar(0.68);
  statue.add(torso, head);
  for (const m of [torso, head]) { m.frustumCulled = false; casts.add(m); }
  group.add(statue);
  const eyeSpot = new THREE.Vector3(), frustum = new THREE.Frustum(), view = new THREE.Matrix4();
  let watched = null;

  return {
    group, lanes, traffic, timetable, counters, painted, staff,
    /** Whatever drives within `reach` metres of a place, and which way. */
    driving: (x, y, reach) => [...(staff?.driving ?? []), ...lanes.flatMap((lane) => lane.traffic.map((v) => ({ ...traffic.place(lane, v), bus: v.bus, speed: v.speed, id: `${v.way}-${v.id}` })))].filter((v) => v && Math.hypot(v.x - x, v.y - y) < reach),
    /** The stops that have a post of their own, which has a light over it. */
    get flags() { return stops.flags; },
    /** What the traffic lights and beacons near a place throw on the road. */
    glows: (x, y, far) => [...lights.glows(x, y, far), ...(staff?.glows ?? [])],
    /** Whoever is walking by or waiting for a bus. */
    get folk() { return [...stops.folk, ...passers.shapes, ...(staff?.shapes ?? []).filter((o) => !o.pushed)]; },
    /** Whatever is on the street that moves or comes and goes, near a place, as shapes for sim/walk.js. */
    shapes: (x, y) => [...traffic.shapes(x, y), ...stops.shapes, ...passers.shapes, ...(staff?.shapes ?? []), ...(comers?.shapes(x, y) ?? [])],
    /** Where every bus is. */
    get buses() { return traffic.pool.filter((v) => v.journey).map((v) => { const { x, y } = traffic.place(lanes[v.way], v); return { id: v.journey.id, x, y }; }); },
    /** Every person, bus and car on the street, by a name of its own, and whether they are at a door. For whoever checks that none comes from nowhere. */
    get about() { return [...passers.about.map((one) => ({ ...one, id: `passer ${one.id}` })), ...stops.about, ...(staff?.about ?? []), ...lanes.flatMap((lane) => lane.traffic.map((v) => { const { x, y } = traffic.place(lane, v); return { id: v.bus ? `bus ${v.journey.id}` : `car ${v.id}`, x, y, tall: v.bus ? 4.3 : 1.4, wide: v.bus ? 5 : 2 }; }))]; },
    /** Moves the street on by `dt` seconds, round the place `at` that is looked at. `others` gives everybody else on foot, `air` is how dark and how wet it is, `minute` which of the day it is, whatever the clocks say, and `sky` the weather of the whole day. */
    drive(dt, at, others, air, minute, sky) {
      const about = bustle(plate.uHour.value);
      shutters.show(plate.uHour.value, counters.find((c) => c.group.visible)?.shop);
      traffic.clock(minute, ({ x, y }) => Math.hypot(x - sight.eye.x, y - sight.eye.y) > 60 && sight.hides(x, y, { tall: 4.4, wide: 6, ahead: 350 }));
      comers?.move(dt, plate.uHour.value, sky, (x, y, near, far) => { const away = Math.hypot(x - sight.eye.x, y - sight.eye.y); return away > far || (away > near && !sight.looks(x, y)); });
      roll(dt); lights.show(dt); stops.move(dt, at, about.waiting, { hour: plate.uHour.value, within: counters.find((c) => c.group.visible)?.shop, others: [...passers.shapes, ...(staff?.shapes ?? [])] }); const rest = [...stops.shapes, ...(others?.() ?? [])];
      passers.move(dt, at, [...rest, ...(staff?.shapes ?? [])], about.walkers, plate.uHour.value, air);
      staff?.move(dt, at, { t: plate.uHour.value, sky, others: [...rest, ...passers.shapes], within: counters.find((c) => c.group.visible)?.shop, dark: plate.uLamps.value > 0, driving: this.driving });
    },
    /** The cat turns to the bench that will have the last of the sun, though nobody ever sees it move. */
    watch(camera, seat) {
      if (watched === seat) return;
      head.getWorldPosition(eyeSpot);
      if (watched !== null && frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(new THREE.Sphere(eyeSpot, 2))) return;
      watched = seat;
      const turn = Math.atan2(seat.x - eyeSpot.x, seat.y + eyeSpot.z) - facing;
      head.rotation.set(-0.2, -Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(turn), Math.cos(turn)))), 0);
    },
  };
}
