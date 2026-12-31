import * as THREE from "three";
import { createShade } from "./shade.js";
import { createPlate, createPress, paletteFor, PLATE_GLSL } from "./plate.js";
import { createGround } from "./ground.js";
import { createLeaves } from "./leaves.js";
import { createBuildings, createTrunks } from "./solids.js";
import { createHouses } from "./houses.js";
import { createTown } from "./town.js";
import { createGreens } from "./greens.js";
import { createRailings } from "./railings.js";
import { createBins } from "./bins.js";
import { createEmpties } from "./empties.js";
import { createBike } from "./bike.js";
import { createCasts } from "./casts.js";
import { createNooks } from "./nooks.js";
import { createCells } from "./cells.js";
import { createSeats } from "./sitter.js";
import { createTwig } from "./twig.js";
import { createLife } from "./life.js";
import { createPigeonsView } from "./pigeons.js";
import { createFlockView } from "./flock.js";
import { createSmoke, createWind } from "./smoke.js";
import { createSkylight, createWeather, windBelow } from "./weather.js";
import { madeSky } from "../sim/weather.js";
import { createNight } from "./night.js";
import { createAir } from "./air.js";
import { awake } from "../sim/hours.js";
import { moonDay, MOONLIT } from "../sim/moon.js";
import { heightAt } from "../sim/world.js";
import { sitterAt, leavesDown, ENDS, SUN } from "../sim/afternoon.js";
import { HEART } from "../sim/shade.js";
import { createStir } from "./stir.js";
import { createVapour } from "./vapour.js";
import { createMoths } from "./moths.js";
import { createSight } from "./sight.js";

/** One graphics context serves every scene. */
export function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // Colours are already what the screen should show.
  container.prepend(renderer.domElement);
  return renderer;
}

/**
 * Draws the park at a moment from a seat or from above. It reads the simulation and never changes it. It is made a part at a time, and
 * `step(part, count)` is told what comes next, may give the screen a turn before it does, and may throw to have the rest left undone.
 */
export async function createStage(renderer, afternoon, { phone = false, palette = paletteFor(afternoon.date), seed = 1, calm = false, still = false, sky: holder = { sky: madeSky(afternoon.date, "clear") }, step = () => {} } = {}) {
  const { world, day } = afternoon;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.5, 0.08, 6000);

  const sight = createSight(world);
  await step("light");
  const shade = createShade(renderer, world, phone ? { near: 384, far: 512 } : {});
  shade.uniforms.uLeaf.value = afternoon.leaf;
  const skylight = createSkylight(palette, holder, { calm, still });
  const plate = createPlate(shade, palette, skylight.uniforms, world.town ? 0.45 : 1), press = createPress(renderer, shade.uniforms.uNoise.value);
  await step("ground");
  const ground = createGround(renderer, world, plate, palette, { cells: phone ? 120 : 200, fallen: leavesDown(afternoon.date), upside: !!world.town && !phone });
  await step("trees", world.trees.length);
  const leaves = await createLeaves(world, plate, palette, { far: phone ? 4 : 2.6, leaf: afternoon.leaf, turn: () => step("trees", world.trees.length) });
  await step("trees", world.trees.length);
  const trunks = createTrunks(world, plate, palette);
  await step("benches", world.seats.length);
  const seats = createSeats(world, plate), twig = createTwig(world, plate);
  if (world.town) await step("road");
  const casts = createCasts(plate, { size: phone ? 1024 : 2048 }), town = world.town ? createTown(world, plate, palette, casts, { date: afternoon.date, calm, sight }) : null;
  const wind = windBelow(skylight, createWind(seed)), smoke = createSmoke(world, plate, wind), steam = createSmoke(world, plate, wind), ember = new THREE.Vector3();
  scene.add(smoke.group, steam.group);
  if (town) scene.add(town.group);
  const night = createNight(renderer, world, plate, palette, town), air = createAir(renderer, plate), nooks = createNooks(world, plate);
  scene.add(nooks.group);
  press.uniforms.uNight = plate.uNight;
  await step("people");
  const life = createLife({ world, plate, palette, casts, ground, seats, wind, camera, date: afternoon.date, lanes: town?.lanes, sky: () => skylight.now, calm, sight });
  scene.add(life.group);
  if (town) await step("greens");
  const greens = town && createGreens(world, plate, palette, ground, casts, { month: afternoon.date.m });
  if (town) await step("railings");
  const railings = town && createRailings(world, plate, ground);
  await step("bins");
  const bins = createBins(world, plate, casts, life.near);
  const empties = createEmpties(world, plate, life.near);
  if (town) scene.add(greens, railings.group);
  const bike = createBike(world, plate, casts, ground, life.near);
  scene.add(bins.group, bike.group, empties.group);
  await step("birds");
  night.shadows({ casts, seats, trunks });
  const flock = createFlockView({ world, plate, casts, ground, trunks, near: life.near, leaf: afternoon.leaf, camera, calm });
  const pigeons = createPigeonsView({ world, plate, casts, camera, seed, calm });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
    uniforms: plate, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position + cameraPosition, 1.0)); }",
    fragmentShader: `${PLATE_GLSL} varying vec3 vDir; void main() { gl_FragColor = vec4(skyColour(normalize(vDir)), 1.0); }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  await step("houses", (world.buildings ?? []).length);
  const buildings = (world.town ? createHouses : createBuildings)(world, plate, palette);
  scene.add(ground.group, leaves.group, trunks.group, buildings, seats.group, twig.group, sky);
  if (pigeons) scene.add(pigeons.mesh);

  await step("weather");
  const weather = createWeather({ renderer, scene, world, plate, palette, sky: skylight, ground, seats, date: afternoon.date, phone, calm });
  scene.add(weather.group);
  const vapour = town && createVapour(world, plate, { calm, phone });
  const moths = town && !calm ? createMoths(world, plate, night.fixed) : null;
  if (vapour) scene.add(vapour.mesh);
  if (moths) scene.add(moths.mesh);
  const cells = createCells();
  await cells.sort(scene, casts, (n, of) => step("blocks", n, of));
  let from = afternoon.start;
  /** What throws the shadows: the sun, or the moon once the sun is well down. */
  const moon = moonDay(world, afternoon.date), aloft = { at(t) { const sun = day.at(t); return sun.altitude < MOONLIT ? moon.at(t) : sun; } };

  /** The lines from a sitter's heart to the sun, for the minutes it is calculated to shine there. */
  function sunBeams(seat) {
    const index = world.seats.indexOf(seat.of ?? seat), side = seat.turned ? 1 : 0, beams = [];
    for (const end of [0, 1]) for (let t = from; t < afternoon.sunset - 2; t += 2) {
      if (afternoon.at(index, end, t, side) !== SUN) continue;
      const p = sitterAt(seat, side ? -ENDS[end] : ENDS[end]), sun = day.at(t), length = Math.hypot(1, sun.rise);
      beams.push([p.x, p.y, heightAt(world, p.x, p.y) + HEART, sun.x / length, sun.y / length, sun.rise / length]);
    }
    return beams;
  }

  const stir = createStir(), DRIFTS = 0.05; // what rain, smoke and falling leaves count for, which are seen well enough at half the pace
  /** Looks how much is going on in the picture that was drawn last. */
  function notice(dt) {
    stir.look(camera, dt);
    for (const mesh of casts.meshes()) if (!mesh.isInstancedMesh && mesh.visible && mesh.parent?.visible) stir.mesh(mesh);
    if (seats.sitter.visible) seats.sitter.traverseVisible((o) => { if (o.isMesh) stir.mesh(o); });
    if (pigeons?.mesh.visible) pigeons.crowd.birds.forEach((b, i) => stir.spot(i, b.x, b.y, b.z));
    if (town) for (const lane of town.lanes) for (const v of lane.traffic) { const { x, y } = town.traffic.place(lane, v); stir.spot(`${v.way}-${v.id}`, x, y, camera.position.y, v.bus ? 5 : 2); }
    stir.least(skylight.sways);
    if (weather.falls || vapour?.any || moths?.mesh.visible || life.falls || smoke.any || steam.any) stir.least(DRIFTS);
  }

  const amber = new THREE.Color("#ffc98f"), NOON = new THREE.Vector3(0.3, 0.9, 0.3), LOTS = 8;
  /**
   * Draws everything there is once, seen or not, before anybody looks: a graphics card gets a thing ready when it is first drawn, which would
   * hold up whichever frame that was. The colours are all sent to be mixed at once, which it does without holding up the page.
   */
  async function warmUp(step) {
    await press.ready(scene, camera, () => step("colours", 0, 1));
    casts.ready(renderer);
    seats.ready(renderer);
    night.ready();
    air.ready();
    const mixes = renderer.info.programs, all = mixes.length, mixed = () => mixes.filter((p) => p.isReady()).length;
    for (let n = mixed(); n < all; n = mixed()) await step("colours", Math.max(1, n), all);
    const was = [], drawn = [];
    scene.traverse((o) => {
      if (!o.material) return;
      const many = o.isInstancedMesh ? o : o.geometry?.isInstancedBufferGeometry ? o.geometry : null, key = o.isInstancedMesh ? "count" : "instanceCount";
      drawn.push([o, many, key]);
    });
    for (let lot = 0; lot < LOTS; lot++) {
      await step("print", lot + 1, LOTS);
      was.length = 0;
      // What is made of parts has to be there for its parts to be drawn.
      scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = !o.material || o.children.length > 0; });
      const now = drawn.filter((_, i) => i % LOTS === lot).map(([o, many, key]) => { const n = many?.[key]; o.visible = true; o.frustumCulled = false; if (n === 0) many[key] = 1; return [many, key, n]; });
      casts.draw(renderer, NOON, camera.position.x, camera.position.y, camera.position.z);
      if (!lot) weather.warm(camera);
      press.print(scene, camera);
      for (const [o, visible, culled] of was) { o.visible = visible; o.frustumCulled = culled; }
      for (const [many, key, n] of now) if (many) many[key] = n;
    }
    casts.none();
    await step("bench");
  }

  /** The place that is looked at: whoever is on the ground is in the middle of it, and from above it is what is in the middle of the picture. */
  function lookedAt(x, y, up) {
    const high = THREE.MathUtils.smoothstep(up, 6, 40);
    if (!high) return { x, y };
    camera.getWorldDirection(facing);
    const far = (Math.min(500, up / Math.max(0.05, -facing.y)) * high);
    return { x: x + facing.x * far, y: y - facing.z * far };
  }

  // Where everything drawn closely has got to, and whether somebody came there on foot.
  const HOP = 4, here = { x: Infinity, y: Infinity, f: 0, on: false }, away = (a, x, y) => Math.hypot(a.x - x, a.y - y), facing = new THREE.Vector3();
  let settled = null, before = 0, minute = 0, soaked = {};
  // What is still to be done of drawing a place closely, a moment's work at a time, and where that is while none of it may be seen.
  let chores = [], bound = null, shown = 1, marked = null, opens = 0;
  const BUDGET = 3.5, LOW = 8, HIGH = 90; // milliseconds of a frame for it, and metres over the ground between which it comes and goes with the view
  /** Has the bins, the bicycle and what is lying about in the sharp shadow of a bench, if they are beside it. */
  function sharpen(seat) { bins.settle(seat); bike.by(seat); empties.settle(seat); }
  /** Has a place drawn closely that nobody walked to. It is changed while it is out of sight, so whatever was drawn closely before goes first. */
  function arrive({ x, y, f }, beams = [], slowly = true) {
    marked = null;
    bound = { x, y };
    chores = [
      () => {
        Object.assign(here, { x, y, f, on: false });
        plate.uSeat.value.set(x, 1, -y);
        casts.untie();
        shade[slowly ? "bring" : "centre"](x, y, heightAt(world, x, y));
      },
      ...ground.parts(x, y, f), ...leaves.parts(x, y, beams), ...trunks.parts(x, y),
      () => railings?.settle({ x, y }),
      () => slowly && shade.coming && "later",
      () => { bound = null; },
    ];
    if (!slowly) while (chores.length) work();
  }
  /** Does the next of the chores, and is false when that has to wait for the next frame. */
  function work() { const more = chores[0](); if (!more) chores.shift(); return more !== "later"; }
  const beside = (place, x, y) => away(bound ?? here, x, y) < place;
  /** Goes a frame's walk further with it, or finishes what is not done yet of the last. */
  function along(x, y, f, dt) {
    Object.assign(here, { x, y, f });
    plate.uSeat.value.set(x, 1, -y);
    shade.follow(x, y, heightAt(world, x, y));
    ground.follow(x, y);
    leaves.follow(x, y);
    trunks.follow(x, y);
    railings?.follow(x, y);
    weather.follow(x, y, f, settled);
    if (settled) plate.uSmallOn.value = Math.min(1, plate.uSmallOn.value + dt * 3);
    else if (seats.pass(x, y, dt)) sharpen(seats.sharp);
  }

  return {
    renderer, scene, camera, sight, shade, seats, town, cells, nooks, air, bins, greens, railings, casts, smoke, wind, company: life, flock, pigeons, plate, skylight, weather, leaves, trunks, ground, press, night, twig, bike, empties,
    get settling() { return chores.length > 0; },
    /** Has it ready to be looked at, a part at a time, with what is round `seat` drawn closely if there is to be somebody on it. If the rest is to be left undone, what there is of it is let go. */
    async warmUp(step = () => {}, seat = null) { try { await warmUp(step); if (seat) { await step("bench"); this.settle(seat); } } catch (error) { this.dispose(); throw error; } },
    /** Has a bench that is marked from above drawn closely before anybody goes down to it, once it has been the marked one for a moment. */
    prepare(seat) { marked = { seat, wait: 0.4 }; },
    /** The crowns open for an eye that is taken from one place to another, or close again when it is there: with no places given. */
    way(from = null, to = null) {
      opens = 0;
      if (!from) return;
      opens = from.y < to.y ? 0.25 : 0.45; // seconds: whoever gets up is among the leaves sooner
      const [low, high] = from.y < to.y ? [from, to] : [to, from];
      plate.uWayLow.value.copy(low); plate.uWayHigh.value.copy(high);
    },
    /** Draws the surroundings of a seat closely, at once or, with `bit`, in the frames to come. */
    settle(seat, bit = false) {
      if (settled === seat) return;
      const first = !settled && !here.on, { x, y } = seat, was = beside(HOP, x, y);
      settled = seat;
      // What was drawn on the way here stays as it is, and the leaves draw aside.
      if (was && !bound) { Object.assign(here, { x, y, f: seat.f }); leaves.settle(x, y, sunBeams(seat), true); } else if (!was || !bit) arrive(seat, sunBeams(seat), bit);
      if (first) life.settle(seat); else life.follow(seat, was);
      weather.settle(seat, life.path, was);
      sharpen(seat);
      bike.settle(seat, trunks.stems.filter((t) => Math.hypot(t[0] - x, t[1] - y) < 24));
    },
    /**
     * Draws closely whatever is round somebody on foot, instead of round a seat: for every frame in which they are, still or walking.
     * Each frame does a little of what is new, so it keeps up at a run; a place further off than a step is drawn all at once if it is in view.
     */
    follow(x, y) {
      settled = null;
      camera.getWorldDirection(facing);
      const f = (Math.atan2(facing.x, -facing.z) * 180) / Math.PI;
      if (!beside(HOP, x, y)) {
        arrive({ x, y, f }, [], plate.uNearOn.value < 1);
        weather.settle({ x, y, f, kind: "foot" }, [], false);
        seats.pass(x, y, Infinity);
        plate.uSmallOn.value = 1;
        sharpen(seats.sharp);
      }
      if (!bound) Object.assign(here, { x, y, f, on: true });
    },
    /** Makes way for the sun of an hour before the afternoon began: the leaves that would hide it from the seat are trimmed. */
    morning(t) {
      if (t >= from) return;
      from = afternoon.sunrise;
      if (settled) chores.push(() => leaves.settle(settled.x, settled.y, sunBeams(settled), true));
    },
    /** Shows the shade part way between two whole moments. */
    light(from, to, blend, next) {
      const drawn = shade.show(aloft, from, to, blend, next), now = from + (to - from) * blend, sun = day.at(now), { altitude } = sun, hour = day.clock(now);
      minute = now;
      plate.uSunTint.value.copy(palette.sun).lerp(amber, THREE.MathUtils.smoothstep(0.3 - altitude, 0, 0.3) * 0.8);
      skylight.show(now, altitude);
      // Benches are looked at every other minute, and again when there is another sky. The title has none that can be wet.
      const { sky } = skylight, look = Math.floor(now / 2) * 2;
      if (afternoon.damp && (soaked.sky !== sky || soaked.look !== look)) {
        soaked = { sky, look };
        const ice = sky && afternoon.wetted(look) === "frost" ? -1 : 1;
        seats.soak(world.seats.map((_, i) => ice * afternoon.damp(i, look)));
      }
      // Lamps are lit as the light goes, whether the sun is setting or the sky has shut.
      plate.uDusk.value = Math.max(1 - THREE.MathUtils.smoothstep(altitude, 0.01, 0.24), 0.75 * THREE.MathUtils.smoothstep(skylight.now.dark, 0.3, 0.9));
      plate.uAwake.value = plate.uDusk.value * awake(hour);
      plate.uHour.value = hour;
      night.light(sun, hour, altitude < MOONLIT ? moon.at(now) : null);
      return drawn;
    },
    resize(width, height, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      press.resize(Math.round(width * dpr), Math.round(height * dpr), dpr);
      weather.resize(width * dpr, height * dpr);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    /** Moves the sitter's arms and the smoke, in every frame. `hot` is how much a drink steams, from 0 to 1. */
    fidget(dt, hot = 0) {
      const { hands } = seats;
      hands.update(dt);
      seats.sitter.updateMatrixWorld(true);
      const lit = hands.smoking?.lit && seats.sitter.visible;
      smoke.update(dt, camera, lit ? hands.tip(ember) : null, 1);
      const from = hot > 0.08 && seats.sitter.visible ? hands.steams ?? seats.things.steams : null;
      steam.update(dt, camera, from && seats.sitter.localToWorld(from), 0.25 + 0.4 * hot);
    },
    /** Draws the scene, `dt` seconds after the last time. Leaves and grass sway on twos, by `clock`; whatever goes from place to place does so in every frame. */
    draw(clock = 0, dt = Math.max(0, clock - before)) {
      plate.uClock.value = clock;
      const { x, y, z } = camera.position, up = y - heightAt(world, Math.min(world.w - 2, Math.max(1, x)), Math.min(world.h - 2, Math.max(1, -z)));
      plate.uEyeUp.value = Math.max(0, up);
      // On the bench a hand comes up to the face. From above nothing is near, and depth is finer for not allowing for it.
      const nearest = Math.max(0.08, (up - 26) * 0.06);
      if (camera.near !== nearest) { camera.near = nearest; camera.updateProjectionMatrix(); }
      // What is drawn closely is there only while the view is near the ground, and not while it is taken to another place.
      shown = THREE.MathUtils.clamp(shown + (bound ? -dt / 0.3 : dt / 0.8), 0, 1);
      plate.uLaidOn.value = shown;
      plate.uWayOn.value = THREE.MathUtils.clamp(plate.uWayOn.value + (opens ? dt / opens : -dt / 1.2), 0, 1);
      const near = (plate.uNearOn.value = shown * (1 - THREE.MathUtils.clamp((up - LOW) / (HIGH - LOW), 0, 1))) > 0;
      if (marked && (marked.wait -= dt) <= 0) { const { seat } = marked; marked = null; if (!beside(HOP, seat.x, seat.y)) arrive(seat, sunBeams(seat)); }
      if (chores.length && !(bound && shown > 0)) for (const until = performance.now() + BUDGET; chores.length && work() && performance.now() < until; );
      if (here.on && !bound) along(here.x, here.y, here.f, dt);
      leaves.ease(dt);
      ground.centre(x, -z);
      camera.updateMatrixWorld();
      if (!press.shut) cells.watch(camera, press.height, weather.water);
      trunks.watch(camera.position);
      bins.watch(camera.position);
      pigeons?.watch();
      sight.look(camera);
      const middle = lookedAt(x, -z, up);
      if (town) { town.drive(dt, middle, () => [...life.folk, ...(up < 2.6 ? [{ x, y: -z, r: 0.3 }] : [])], skylight.now, minute, holder.sky); town.watch(camera, world.seats[afternoon.last.seat]); }
      before = clock;
      // Behind closed eyes everything goes on, and nothing is drawn.
      if (press.shut) {
        skylight.pass(dt);
        weather.draw(camera, clock, dt, { walkers: () => life.walkers, blind: true });
        return void press.pull();
      }
      casts.look(camera.position);
      const sunny = plate.uStrong.value > 0 || plate.uChalk.value > 0;
      if (sunny && near) {
        casts.draw(renderer, plate.uSunDir.value, here.x, heightAt(world, here.x, here.y), -here.y);
        seats.drawSmall(renderer, plate.uSunDir.value, life.near, !settled);
      } else casts.none();
      skylight.pass(dt);
      const driving = town?.driving(camera.position.x, -camera.position.z, 70) ?? [];
      vapour?.move(dt, camera.position, skylight.now, up < 14 ? driving : [], plate.uHour.value);
      moths?.watch(camera.position, skylight.now, plate.uLamps.value * plate.uNight.value);
      night.draw({ x: middle.x, z: -middle.y }, life.glows, up, dt);
      air.draw(camera);
      nooks.lay(x, -z, up, driving, life.folk);
      weather.draw(camera, clock, dt, { walkers: () => life.walkers, driving, hidden: [nooks.group, twig.group, ...(town ? [town.painted] : []), ...(vapour ? [vapour.mesh] : []), smoke.group, steam.group, ...(railings ? [railings.shadow] : [])] });
      press.print(scene, camera);
      notice(dt);
    },
    /** How quickly the quickest thing in the picture goes over it, in radians a second. */
    get stir() { return press.shut ? 0 : stir.most; },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const form of o.userData.forms ?? []) form.dispose();
        if (o.isInstancedMesh) o.dispose();
        o.skeleton?.dispose();
        for (const m of [o.material].flat()) { if (!m) continue; for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); }
      });
      night.dispose();
      air.dispose();
      weather.dispose();
      skylight.dispose();
      flock.dispose();
      bike.dispose();
      seats.dispose();
      shade.dispose();
      casts.dispose();
      press.dispose();
    },
  };
}
