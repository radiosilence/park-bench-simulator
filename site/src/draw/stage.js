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
import { createNames } from "./names.js";
import { createBike } from "./bike.js";
import { createCasts } from "./casts.js";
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
import { heightAt } from "../sim/world.js";
import { sitterAt, leavesDown, ENDS, SUN } from "../sim/afternoon.js";
import { HEART } from "../sim/shade.js";

/** One graphics context serves every scene. */
export function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // Colours are already what the screen should show.
  container.prepend(renderer.domElement);
  return renderer;
}

/** Draws the park at a moment from a seat or from above. It reads the simulation and never changes it. */
export function createStage(renderer, afternoon, { phone = false, palette = paletteFor(afternoon.date), seed = 1, calm = false, still = false, sky: holder = { sky: madeSky(afternoon.date, "clear") } } = {}) {
  const { world, day } = afternoon;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.5, 0.08, 6000);

  const shade = createShade(renderer, world, phone ? { near: 384, far: 512 } : {});
  shade.uniforms.uLeaf.value = afternoon.leaf;
  const skylight = createSkylight(palette, holder, { calm, still });
  const plate = createPlate(shade, palette, skylight.uniforms, world.town ? 0.45 : 1), press = createPress(renderer);
  const ground = createGround(renderer, world, plate, palette, { cells: phone ? 120 : 200, fallen: leavesDown(afternoon.date), upside: !!world.town && !phone });
  const leaves = createLeaves(world, plate, palette, { far: phone ? 4 : 2.6, leaf: afternoon.leaf });
  const trunks = createTrunks(world, plate, palette);
  const seats = createSeats(world, plate), twig = createTwig(world, plate);
  const casts = createCasts(plate, { size: phone ? 1024 : 2048 }), town = world.town ? createTown(world, plate, palette, casts, { calm }) : null;
  const wind = windBelow(skylight, createWind(seed)), smoke = createSmoke(world, plate, wind), steam = createSmoke(world, plate, wind), ember = new THREE.Vector3();
  scene.add(smoke.group, steam.group);
  if (town) scene.add(town.group);
  const night = createNight(renderer, world, plate, palette, town);
  press.uniforms.uNight = plate.uNight;
  const life = createLife({ world, plate, palette, casts, ground, seats, wind, camera, date: afternoon.date, lanes: town?.lanes, sky: () => skylight.now, calm });
  scene.add(life.group);
  const greens = town && createGreens(world, plate, palette, ground, casts, { month: afternoon.date.m }), railings = town && createRailings(world, plate, ground);
  const bins = createBins(world, plate, casts, life.near);
  const empties = createEmpties(world, plate, life.near);
  if (town) scene.add(greens, railings.group);
  const bike = createBike(world, plate, casts, ground, life.near);
  scene.add(bins.group, bike.group, empties.group);
  const names = createNames(world);
  scene.add(names.mesh);
  const flock = createFlockView({ world, plate, casts, ground, trunks, near: life.near, leaf: afternoon.leaf, camera, calm });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
    uniforms: plate, side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * (viewMatrix * vec4(position + cameraPosition, 1.0)); }",
    fragmentShader: `${PLATE_GLSL} varying vec3 vDir; void main() { gl_FragColor = vec4(skyColour(normalize(vDir)), 1.0); }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  const buildings = (world.town ? createHouses : createBuildings)(world, plate, palette);
  scene.add(ground.group, leaves.group, trunks.group, buildings, seats.group, twig.group, sky);
  const pigeons = createPigeonsView({ world, plate, casts, camera, seed, calm });
  if (pigeons) scene.add(pigeons.mesh);

  const weather = createWeather({ renderer, scene, world, plate, palette, sky: skylight, ground, seats, date: afternoon.date, phone, calm });
  scene.add(weather.group);
  const cells = createCells();
  cells.sort(scene, casts);
  let from = afternoon.start;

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

  const amber = new THREE.Color("#ffc98f");
  /** Draws everything there is once, seen or not. A graphics card gets a thing ready when it is first drawn, which would hold up whichever frame that was. */
  function warmUp() {
    const was = [];
    scene.traverse((o) => {
      const many = o.isInstancedMesh ? o : o.geometry?.isInstancedBufferGeometry ? o.geometry : null, key = o.isInstancedMesh ? "count" : "instanceCount";
      was.push([o, o.visible, o.frustumCulled, many, key, many?.[key]]);
      o.visible = true;
      o.frustumCulled = false;
      if (many?.[key] === 0) many[key] = 1;
    });
    casts.draw(renderer, plate.uSunDir.value, camera.position.x, camera.position.y, camera.position.z);
    weather.warm(camera);
    press.print(scene, camera);
    for (const [o, visible, culled, many, key, n] of was) { o.visible = visible; o.frustumCulled = culled; if (many) many[key] = n; }
  }

  // Where everything drawn closely has got to, and whether somebody came there on foot.
  const HOP = 4, here = { x: Infinity, y: Infinity, f: 0, on: false }, away = (a, x, y) => Math.hypot(a.x - x, a.y - y), facing = new THREE.Vector3();
  let settled = null, before = 0, chores = [], soaked = {}, warm = false;
  /** Has the bins, the bicycle and what is lying about in the sharp shadow of a bench, if they are beside it. */
  function sharpen(seat) { bins.settle(seat); bike.by(seat); empties.settle(seat); }
  /** Draws a place closely, all at once: for whoever has not walked there. */
  function arrive({ x, y, f }) {
    Object.assign(here, { x, y, f, on: false });
    const z = heightAt(world, x, y);
    plate.uSeat.value.set(x, 1, -y);
    plate.uSmallOn.value = 1;
    casts.untie();
    shade.centre(x, y, z);
    ground.settle(x, y, f);
  }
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
    renderer, scene, camera, shade, seats, town, greens, railings, casts, smoke, wind, company: life, flock, pigeons, plate, skylight, weather, leaves, trunks, ground, press, night, twig, names, bike, empties,
    get settling() { return chores.length > 0; },
    /** Draws the surroundings of a seat closely; null when the view leaves the ground. With `bit`, a part of it in each of the next few frames. */
    settle(seat, bit = false) {
      plate.uSeat.value.y = seat ? 1 : 0;
      if (!seat || settled === seat) return;
      settled = seat;
      const { x, y } = seat, near = () => trunks.stems.filter((t) => Math.hypot(t[0] - x, t[1] - y) < 24);
      if (here.on && away(here, x, y) < HOP) {
        // What was drawn on the way here stays as it is, and the leaves draw aside.
        Object.assign(here, { x, y, f: seat.f });
        life.settle(seat);
        weather.settle(seat, life.path, true);
        leaves.settle(x, y, sunBeams(seat), true);
        town?.settle(seat);
        sharpen(seat);
        bike.settle(seat, near());
        return;
      }
      arrive(seat);
      life.settle(seat);
      empties.settle(seat);
      weather.settle(seat, life.path);
      chores = [() => leaves.settle(x, y, sunBeams(seat)), () => { trunks.settle(x, y); town?.settle(seat); }, () => { railings?.settle(seat); bins.settle(seat); bike.settle(seat, near()); }];
      if (!bit) for (const chore of chores.splice(0)) chore();
    },
    /**
     * Draws closely whatever is round somebody on foot, instead of round a seat: for every frame in which they are, still or walking.
     * Each frame does a little of what is new, so it keeps up at a run; a place further off than a step is drawn all at once.
     */
    follow(x, y) {
      plate.uSeat.value.y = 1;
      settled = null;
      for (const chore of chores.splice(0)) chore();
      camera.getWorldDirection(facing);
      const f = (Math.atan2(facing.x, -facing.z) * 180) / Math.PI;
      if (away(here, x, y) > HOP) {
        arrive({ x, y, f });
        leaves.settle(x, y);
        trunks.settle(x, y);
        railings?.settle({ x, y });
        weather.settle({ x, y, f, kind: "foot" }, [], false);
        seats.pass(x, y, Infinity);
        plate.uSmallOn.value = 1;
        sharpen(seats.sharp);
      }
      Object.assign(here, { x, y, f, on: true });
    },
    /** Makes way for the sun of an hour before the afternoon began: the leaves that would hide it from the seat are trimmed. */
    morning(t) {
      if (t >= from) return;
      from = afternoon.sunrise;
      if (settled) chores.push(() => leaves.settle(settled.x, settled.y, sunBeams(settled), here.on));
    },
    /** Shows the shade part way between two whole moments. */
    light(from, to, blend, next) {
      const drawn = shade.show(day, from, to, blend, next), now = from + (to - from) * blend, altitude = day.at(now).altitude;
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
      night.light(altitude);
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
      chores.shift()?.();
      plate.uClock.value = clock;
      const { x, y, z } = camera.position, up = y - heightAt(world, Math.min(world.w - 2, Math.max(1, x)), Math.min(world.h - 2, Math.max(1, -z)));
      // On the bench a hand comes up to the face. From above nothing is near, and depth is finer for not allowing for it.
      const nearest = Math.max(0.08, (up - 14) * 0.05);
      if (camera.near !== nearest) { camera.near = nearest; camera.updateProjectionMatrix(); }
      const near = plate.uSeat.value.y > 0;
      if (here.on && near) along(here.x, here.y, here.f, dt);
      leaves.ease(dt);
      ground.centre(x, -z);
      camera.updateMatrixWorld();
      cells.watch(camera, press.height, weather.water);
      trunks.watch(camera.position);
      bins.watch(camera.position);
      if (town) { town.drive(dt, camera); town.watch(camera, world.seats[afternoon.last.seat]); }
      before = clock;
      if (near) casts.draw(renderer, plate.uSunDir.value, here.x, heightAt(world, here.x, here.y), -here.y);
      else if (pigeons?.mesh.visible) { const { x, y, z, reach } = pigeons.around; casts.draw(renderer, plate.uSunDir.value, x, y, z, { reach, only: pigeons.mesh }); } else casts.none();
      seats.drawSmall(renderer, plate.uSunDir.value, life.near, near && !settled);
      skylight.pass(dt);
      night.draw(near ? plate.uSeat.value : camera.position);
      if (!warm) { warm = true; warmUp(); }
      weather.draw(camera, clock, dt, { walkers: () => life.walkers, hidden: [twig.group, smoke.group, steam.group, ...(railings ? [railings.shadow] : [])] });
      press.print(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose();
        o.skeleton?.dispose();
        for (const m of [o.material].flat()) { if (!m) continue; for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); }
      });
      night.dispose();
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
