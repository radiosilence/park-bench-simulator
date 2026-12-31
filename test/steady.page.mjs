// Runs in the page, for test/steady.test.mjs.
const BLOCK = 10, MANY = 15, STEP = 32; // pixels to the side of a square, how many of them have to change for it to count, and by how much of 255
const ease = (k) => k * k * (3 - 2 * k);

/** Where the eye is at every step of a walk along `p`: { speed } metres a second, { look } degrees aside of the way, and { turn } degrees that it swings to either side. */
function walk({ world, heightAt }, { p, back = false, speed = 1.5, look = 0, turn = 0 }, dt) {
  const pts = back ? [...p].reverse() : p, out = [];
  for (let i = 0, on = 0, heading = null, z = null, clock = 0; ; ) {
    for (let go = speed * dt; i + 1 < pts.length; ) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (on + go < l) { on += go; break; } go -= l - on; on = 0; i++; }
    if (i + 1 >= pts.length) return out;
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay), x = ax + ((bx - ax) * on) / l, y = ay + ((by - ay) * on) / l, way = (Math.atan2(bx - ax, by - ay) * 180) / Math.PI;
    heading = heading === null ? way : heading + (((((way - heading) % 360) + 540) % 360) - 180) * Math.min(1, dt * 2);
    const g = heightAt(world, x, y) + 1.6;
    z = z === null ? g : z + (g - z) * Math.min(1, dt * 12);
    clock += dt;
    out.push({ x, y, z, yaw: heading + look + turn * Math.sin(clock * 1.1), pitch: -3, fov: 64 });
  }
}

/** The same of the move from high over a bench to the seat, or { up } again, as play.js makes it: a bench is marked before anybody goes down to it. */
function move({ world, heightAt, stage }, { seat: i, up = false, high = 95, seconds = 2 }, dt) {
  const seat = world.seats[i], e = stage.seats.eye(seat, 1), tilt = 46, away = high / Math.tan((tilt * Math.PI) / 180), r = (seat.f * Math.PI) / 180, n = Math.round(seconds / dt), out = [];
  const low = { x: e.x, y: -e.z, z: e.y, yaw: seat.f, pitch: -14, fov: 64 }, over = { x: seat.x - Math.sin(r) * away, y: seat.y - Math.cos(r) * away, z: heightAt(world, seat.x, seat.y) + high, yaw: seat.f, pitch: -tilt, fov: 50 }, [from, to] = up ? [low, over] : [over, low];
  for (let k = up ? -32 : -130; k < n + 100; k++) { const q = ease(Math.max(0, Math.min(1, k / n))); out.push(Object.assign(Object.fromEntries(Object.keys(low).map((c) => [c, from[c] + (to[c] - from[c]) * q])), { marks: k === -98 && seat, settles: k === (up ? -32 : 1) && seat, slowly: !up, way: k === 1 ? [from, to] : k === n + 1 ? [] : null })); }
  return out;
}

/**
 * What changes in the picture by itself. At each step the eye goes on, and the picture from there is drawn twice: with everything as the step before left it,
 * and as this step has it. Whatever differs came, went or changed shape without the eye having to do with it. Gives the largest of such patches, in pixels.
 * What comes or goes dot by dot is looked at by the average of squares so many `dots` wide, as the eye does.
 */
export async function steady({ legs, dt, dots = 1, size: [W, H] = [800, 500] }) {
  const { scene, stage, world, renderer } = window.game, { camera, press } = stage, { heightAt } = await import(`${location.origin}/src/sim/world.js`), gl = renderer.getContext(), t = Math.floor(window.game.round.state.t);
  renderer.setAnimationLoop(null);
  scene.resize(W, H, 1);
  press.refine(1);
  // What goes about by itself, or on the wind, is not looked for here.
  if (stage.town) stage.town.drive = () => {};
  stage.weather.group.visible = false;
  stage.skylight.pass = () => {};
  const old = new Uint8Array(W * H * 4), now = new Uint8Array(W * H * 4), cols = W / BLOCK, rows = H / BLOCK, count = new Uint16Array(cols * rows), found = [], ms = [];
  const read = (into) => gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, into);
  function largest() {
    count.fill(0);
    const add = (x, y) => count[Math.floor(y / BLOCK) * cols + Math.floor(x / BLOCK)] += dots * dots, off = (x, y, c) => { let sum = 0; for (let v = y; v < y + dots; v++) for (let i = (v * W + x) * 4 + c, end = i + dots * 4; i < end; i += 4) sum += old[i] - now[i]; return Math.abs(sum); };
    for (let y = 0; y < H; y += dots) for (let x = 0; x < W; x += dots) if (Math.max(off(x, y, 0), off(x, y, 1), off(x, y, 2)) > STEP * dots * dots) add(x, y);
    let most = 0, where = null;
    for (let i = 0; i < count.length; i++) {
      if (count[i] < MANY) continue;
      let n = 0;
      const [x0, y0] = [i % cols, Math.floor(i / cols)], stack = [i], add = (k) => { if (count[k] >= MANY) { n += count[k]; count[k] = 0; stack.push(k); } };
      n += count[i]; count[i] = 0;
      while (stack.length) { const k = stack.pop(), x = k % cols, y = Math.floor(k / cols); for (let v = Math.max(0, y - 1); v <= Math.min(rows - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(cols - 1, x + 1); u++) add(v * cols + u); }
      if (n > most) { most = n; where = [x0 * BLOCK, H - y0 * BLOCK]; }
    }
    return { n: most, where };
  }
  for (const [leg, how] of legs.entries()) {
    const route = how.p ? walk({ world, heightAt }, how, dt) : move({ world, heightAt, stage }, how, dt), begins = how.p ? 30 : 31;
    // Everybody is held still, so nobody makes way. Whoever stands where the eye goes is left out: from inside a head the least change fills the picture.
    if (how.p) stage.scene.traverse((o) => { if (o.isSkinnedMesh) { const { bones } = o.userData; o.layers.mask = route.some((p) => Math.hypot(p.x - bones[12], p.y + bones[14]) < 1) ? 0 : 1; } });
    let last = null;
    for (const [k, p] of route.entries()) {
      camera.position.set(p.x, p.z, -p.y);
      camera.rotation.set((p.pitch * Math.PI) / 180, (-p.yaw * Math.PI) / 180, 0, "YXZ");
      if (camera.fov !== p.fov) { camera.fov = p.fov; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
      if (k > begins) {
        if (stage.weather.water !== null) stage.weather.warm(camera); // what the wet shows goes by where it is looked at from
        // What goes by how far off it is goes by where the eye was.
        const m = camera.matrixWorld.elements;
        camera.matrixWorldAutoUpdate = false;
        [m[12], m[13], m[14]] = [last.x, last.z, -last.y];
        press.print(stage.scene, camera);
        [m[12], m[13], m[14]] = [p.x, p.z, -p.y];
        camera.matrixWorldAutoUpdate = true;
        read(old);
      }
      const began = performance.now();
      stage.light(t, t + 1, 0, t + 2);
      if (p.marks) stage.prepare(p.marks);
      if (p.settles) stage.settle(p.settles, p.slowly);
      else if (how.p) stage.follow(p.x, p.y);
      if (p.way) stage.way(...p.way.map(({ x, y, z }) => camera.position.clone().set(x, z, -y)));
      stage.draw(0, dt);
      read(now);
      if (k > begins) { ms.push(performance.now() - began); found.push({ leg, k, x: +p.x.toFixed(1), y: +p.y.toFixed(1), ...largest() }); }
      last = p;
      if (k % 40 === 0) await new Promise((r) => setTimeout(r));
    }
  }
  found.sort((a, b) => b.n - a.n);
  ms.sort((a, b) => a - b);
  return JSON.stringify({ steps: found.length, worst: found.slice(0, 12), ms: { average: ms.reduce((a, b) => a + b, 0) / ms.length, longest: ms.at(-1) }, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) });
}

/** Whoever and whatever comes or goes in plain sight while the whole game goes on round somebody who walks along `p`. */
export async function comings({ p, back, speed = 2.5, turn = 0, dt = 1 / 15 }) {
  const { scene, stage, foot, world, renderer } = window.game, { heightAt } = await import(`${location.origin}/src/sim/world.js`), odd = [];
  renderer.setAnimationLoop(null);
  scene.resize(480, 300, 1);
  let clock = performance.now() / 1000, was = null, most = 0, before = null;
  const route = walk({ world, heightAt }, { p, back, speed, turn }, dt), cars = (o) => /^(bus|car) /.test(o.id), spot = stage.camera.position.clone(), within = (camera, { x, y }) => { spot.set(x, heightAt(world, x, y) + 1, -y).project(camera); return spot.z < 1 && Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1; };
  for (const [k, { x, y, z, yaw }] of route.entries()) {
    Object.assign(foot, { x, y, z: z - 1.6, yaw, pitch: -3 });
    clock += dt;
    scene.frame(clock * 1000, dt);
    const now = new Map([...stage.town.about, ...stage.company.about].map((o) => [o.id, o]));
    most = Math.max(most, now.size);
    // Those who are here now or were in the frame before, but not both, at a place that was in the picture both times. Whoever comes by degrees may do so from far off, and doors are where people come from.
    if (was && k > 30) for (const [from, to, what] of [[was, now, "comes"], [now, was, "goes"]]) for (const o of to.values()) {
      if (from.has(o.id) || o.door || (o.much ?? 1) < 0.3) continue;
      const far = Math.hypot(o.x - x, o.y - y);
      if (within(before, o) && within(stage.camera, o) && !stage.sight.hides(o.x, o.y, cars(o) ? { tall: o.tall, wide: o.wide } : undefined)) odd.push(`${o.id} ${what} ${far.toFixed(0)} m off at ${o.x.toFixed(0)}, ${o.y.toFixed(0)}, seen from ${x.toFixed(0)}, ${y.toFixed(0)}`);
    }
    was = now;
    before = stage.camera.clone();
    if (k % 40 === 0) await new Promise((r) => setTimeout(r));
  }
  return JSON.stringify({ steps: route.length, most, odd });
}
