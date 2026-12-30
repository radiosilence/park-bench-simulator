const FAR = 90, WIDE = 0.35; // metres beyond which nobody counts, and radians outside the picture within which they do

/**
 * How quickly the quickest thing goes over the picture, in radians a second as the eye sees it. A picture in which
 * little does need not be drawn so often. The eye itself counts for more, since the whole picture goes with it.
 */
export function createStir() {
  const was = new WeakMap(), gone = new Map(), eye = { x: 0, y: 0, z: 0 }, ahead = { x: 0, y: 0, z: -1 }, from = new Float64Array(16);
  let dt = 0, half = 1, most = 0, fresh = true;
  /** What a point that went from q to p counts for. */
  function point(px, py, pz, qx, qy, qz) {
    const x = px - eye.x, y = py - eye.y, z = pz - eye.z, d = Math.max(0.2, Math.hypot(x, y, z)), vx = px - qx, vy = py - qy, vz = pz - qz;
    if (d > FAR || (d > 1.5 && Math.acos(Math.min(1, Math.max(-1, (x * ahead.x + y * ahead.y + z * ahead.z) / d))) > half)) return;
    const off = (vx * x + vy * y + vz * z) / (d * d), turned = Math.hypot(vx - x * off, vy - y * off, vz - z * off) / (d * dt);
    if (turned > most) most = turned;
  }
  return {
    /** Begins a look from `camera`, `seconds` after the last. */
    look(camera, seconds) {
      const { elements: a } = camera.matrixWorld, b = from;
      dt = Math.max(1 / 240, seconds);
      [eye.x, eye.y, eye.z] = [a[12], a[13], a[14]];
      [ahead.x, ahead.y, ahead.z] = [-a[8], -a[9], -a[10]];
      half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(1, camera.aspect)) + WIDE;
      most = fresh ? 1 : (2.5 * Math.max(Math.hypot(a[8] - b[8], a[9] - b[9], a[10] - b[10]), Math.hypot(a[4] - b[4], a[5] - b[5], a[6] - b[6]), Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) / 3)) / dt;
      from.set(a);
      fresh = false;
    },
    /** Somebody or something that is drawn: by its bones if it has any, and if not by its middle and how it is turned. */
    mesh(mesh) {
      const { bones } = mesh.userData, now = bones ?? mesh.matrixWorld.elements;
      let old = was.get(mesh);
      if (!old) was.set(mesh, (old = new Float32Array(now)));
      else if (bones) { for (let i = 12; i < now.length; i += 16) point(now[i], now[i + 1], now[i + 2], old[i], old[i + 1], old[i + 2]); }
      else for (let i = 0; i < 12; i += 4) point(now[12] + now[i] * 0.3, now[13] + now[i + 1] * 0.3, now[14] + now[i + 2] * 0.3, old[12] + old[i] * 0.3, old[13] + old[i + 1] * 0.3, old[14] + old[i + 2] * 0.3);
      old.set(now);
    },
    /** Something known by a name, at (x, y) and z metres up. `reach` is how much nearer than its middle it comes. */
    spot(name, x, y, z, reach = 0) {
      const old = gone.get(name);
      if (!old) return void gone.set(name, [x, y, z]);
      const d = Math.hypot(x - eye.x, z - eye.y, -y - eye.z), k = 1 - Math.min(reach, d * 0.8) / Math.max(d, 0.1), to = (v, e) => e + (v - e) * k, [a, b, c] = old;
      point(to(x, eye.x), to(z, eye.y), to(-y, eye.z), to(x, eye.x) - (x - a), to(z, eye.y) - (z - c), to(-y, eye.z) + (y - b));
      old[0] = x; old[1] = y; old[2] = z;
    },
    /** Something that goes at a known pace, however it is drawn. */
    least(turned) { most = Math.max(most, turned); },
    get most() { return most; },
  };
}
