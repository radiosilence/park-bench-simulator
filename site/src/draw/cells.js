// What stands still is drawn in pieces, so that what is behind the eye, or finer than the picture can show, costs nothing.
// Whoever builds a thing need not know: anything made with `builder` in world coordinates, as one mesh, is cut up by `take`,
// and a thing that stands in many places is a `crowd`. Both go by where the eye is, never by the seat.
import * as THREE from "three";

const MOST = 8192, LEAST = 40; // triangles in a cell that is cut again, and metres across one that is not
const FINE = 0.36; // of a pixel: how wide a piece has to look to be drawn
const CAST = 100; // metres from the eye within which a thing nobody can see still has a shadow that they may
const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** Each piece of a geometry from `builder`: where it starts, where its middle is, and how wide it is across its longest line. */
function measure({ attributes: { position: { array: p, count } }, userData: { pieces } }) {
  const n = pieces.length, x = new Float32Array(n), z = new Float32Array(n), wide = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const from = pieces[i] * 3, to = (i + 1 < n ? pieces[i + 1] : count) * 3;
    const furthest = (o) => { let best = -1, at = o; for (let k = from; k < to; k += 3) { const d = (p[k] - p[o]) ** 2 + (p[k + 1] - p[o + 1]) ** 2 + (p[k + 2] - p[o + 2]) ** 2; if (d > best) { best = d; at = k; } } return at; };
    const a = furthest(from), b = furthest(a), dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1;
    let off = 0;
    for (let k = from; k < to; k += 3) { const u = p[k] - p[a], v = p[k + 1] - p[a + 1], w = p[k + 2] - p[a + 2]; off = Math.max(off, (v * dz - w * dy) ** 2 + (w * dx - u * dz) ** 2 + (u * dy - v * dx) ** 2); }
    x[i] = (p[a] + p[b]) / 2; z[i] = (p[a + 2] + p[b + 2]) / 2; wide[i] = (2 * Math.sqrt(off)) / l;
  }
  return { x, z, wide };
}

/** How each attribute is kept: a direction needs two bytes to a side and a colour one. A colour brighter than white has two. */
function packing(name, array) {
  if (name === "normal") return { size: 4, make: (n) => new Int16Array(n), put: (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767), normalized: true };
  if (name !== "tint") return null;
  let top = 0, low = 0;
  for (let i = 0; i < array.length; i++) { if (array[i] > top) top = array[i]; if (array[i] < low) low = array[i]; }
  return top <= 1 && low >= 0 ? { size: 4, make: (n) => new Uint8Array(n), put: (v) => Math.round(v * 255), normalized: true } : { size: 4, make: (n) => new Uint16Array(n), put: THREE.DataUtils.toHalfFloat, half: true };
}

/** The pieces `list` of a geometry as one of their own, widest first, with how many corners there are down to each width. */
function gather(geometry, list, wide, packs) {
  const { pieces } = geometry.userData, { attributes } = geometry, { count, array: p } = attributes.position, order = [...list].sort((a, b) => wide[b] - wide[a]);
  const from = [], index = [], upto = new Uint32Array(order.length), widths = new Float32Array(order.length), same = (a, b) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
  order.forEach((i, k) => {
    const end = i + 1 < pieces.length ? pieces[i + 1] : count;
    for (let v = pieces[i]; v < end;) {
      const at = from.length;
      // Two triangles that make a quad share two corners.
      if (v + 5 < end && same(v, v + 3) && same(v + 2, v + 4)) { from.push(v, v + 1, v + 2, v + 5); index.push(at, at + 1, at + 2, at, at + 2, at + 3); v += 6; } else { from.push(v, v + 1, v + 2); index.push(at, at + 1, at + 2); v += 3; }
    }
    upto[k] = index.length;
    widths[k] = wide[i];
  });
  const g = new THREE.BufferGeometry();
  for (const [name, { array, itemSize, normalized }] of Object.entries(attributes)) {
    const pack = packs[name], size = pack?.size ?? itemSize, out = pack ? pack.make(from.length * size) : new array.constructor(from.length * size);
    if (pack) for (let k = 0; k < from.length; k++) for (let c = 0; c < itemSize; c++) out[k * size + c] = pack.put(array[from[k] * itemSize + c]);
    else for (let k = 0, o = 0; k < from.length; k++) for (let c = 0, i = from[k] * itemSize; c < itemSize; c++) out[o++] = array[i++];
    g.setAttribute(name, pack?.half ? new THREE.Float16BufferAttribute(out, size) : new THREE.BufferAttribute(out, size, pack ? !!pack.normalized : normalized));
  }
  g.setIndex(new THREE.BufferAttribute(from.length > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.computeBoundingSphere();
  return { geometry: g, upto, widths };
}

/** A geometry from `builder` as the card should have it, with its pieces in order of how much each one `counts`. */
export const ordered = (geometry, counts) => gather(geometry, counts.map((_, i) => i), counts, Object.fromEntries(Object.entries(geometry.attributes).map(([k, a]) => [k, packing(k, a.array)])));

/** How many corners there are of what is wider than `limit`, or counts for more. */
export function down({ upto, widths }, limit) {
  let a = 0, b = widths.length;
  while (a < b) { const m = (a + b) >> 1; if (widths[m] >= limit) a = m + 1; else b = m; }
  return a ? upto[a - 1] : 0;
}
/** Pieces of a width do not all go at once. */
const uneven = (wide) => { for (let i = 0; i < wide.length; i++) wide[i] *= 0.8 + 0.5 * hash(i + 1); return wide; };
/** Once it is on the graphics card nothing here needs a copy. */
export const letGo = (g) => { for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = new this.array.constructor(0); }); return g; };

/** One thing that stands in many places and never moves: `geometry` is from `builder`, and each place is a matrix. Those far off leave out what is too fine to see there, and those out of sight are only drawn into `casts`. */
export function crowd(geometry, material, places, { colours = null, casts = null, plain = 60 } = {}) {
  const { wide } = measure(geometry), whole = ordered(geometry, uneven(wide));
  // The far ones share its corners, and draw fewer of them.
  const less = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(whole.geometry.attributes)) less.setAttribute(name, a);
  less.setIndex(whole.geometry.index);
  less.boundingSphere = whole.geometry.boundingSphere;
  letGo(whole.geometry);
  const group = new THREE.Group(), from = new Float32Array(places.length * 16), tint = colours && new Float32Array(places.length * 3), { center, radius } = whole.geometry.boundingSphere, mid = new THREE.Vector3(), balls = [];
  places.forEach((m, i) => { m.toArray(from, i * 16); colours?.[i].toArray(tint, i * 3); mid.copy(center).applyMatrix4(m); balls.push(mid.x, mid.y, mid.z, radius * m.getMaxScaleOnAxis()); });
  const meshes = [whole.geometry, less].map((shape) => { const m = new THREE.InstancedMesh(shape, material, places.length); m.frustumCulled = false; m.boundingSphere = shape.boundingSphere; m.count = 0; if (tint) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(places.length * 3), 3); group.add(m); return m; });
  if (casts) for (const m of meshes) casts.add(m);
  group.userData.crowd = {
    meshes,
    look(sees, eye, pixel) {
      const count = [0, 0], behind = [];
      let near = Infinity;
      const put = (i, d) => {
        const r = balls[i * 4 + 3], k = d > plain + r ? 1 : 0, m = meshes[k], to = count[k]++;
        if (k) near = Math.min(near, d - r);
        for (let q = 0; q < 16; q++) m.instanceMatrix.array[to * 16 + q] = from[i * 16 + q];
        if (tint) for (let q = 0; q < 3; q++) m.instanceColor.array[to * 3 + q] = tint[i * 3 + q];
      };
      for (let i = 0; i < places.length; i++) {
        const x = balls[i * 4], y = balls[i * 4 + 1], z = balls[i * 4 + 2], r = balls[i * 4 + 3], d = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
        if (r * 2 < d * pixel * FINE) continue;
        if (sees(x, y, z, r + 1 + d * 0.04)) put(i, d); else if (casts && d < CAST + r) behind.push(i, d);
      }
      meshes.forEach((m, k) => { m.count = count[k]; });
      for (let i = 0; i < behind.length; i += 2) put(behind[i], behind[i + 1]);
      meshes.forEach((m, k) => {
        if (casts) m.userData.casts = count[k]; // those that are seen come first, and the others have only a shadow
        m.visible = count[k] > 0;
        for (const a of [m.instanceMatrix, m.instanceColor]) if (a && count[k]) { a.clearUpdateRanges(); a.addUpdateRange(0, count[k] * a.itemSize); a.needsUpdate = true; }
      });
      if (count[1]) less.setDrawRange(0, down(whole, near * pixel * FINE));
    },
  };
  return group;
}

export function createCells() {
  const cells = [], crowds = [], frustum = new THREE.Frustum(), view = new THREE.Matrix4(), ball = new THREE.Sphere(), was = { at: new THREE.Vector3(Infinity), way: new THREE.Quaternion(), fov: 0, level: null, height: 0 };

  /** Cuts a mesh into cells, which take its place. */
  function take(mesh, casts) {
    const { geometry } = mesh, { x, z, wide } = measure(geometry), { count, array } = geometry.attributes.position, { pieces } = geometry.userData, packs = Object.fromEntries(Object.entries(geometry.attributes).map(([k, a]) => [k, packing(k, a.array)]));
    const size = (i) => ((i + 1 < pieces.length ? pieces[i + 1] : count) - pieces[i]) / 3, found = [];
    uneven(wide);
    const cut = (list) => {
      const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
      let tris = 0;
      for (const i of list) { lo[0] = Math.min(lo[0], x[i]); lo[1] = Math.min(lo[1], z[i]); hi[0] = Math.max(hi[0], x[i]); hi[1] = Math.max(hi[1], z[i]); tris += size(i); }
      const span = [hi[0] - lo[0], hi[1] - lo[1]];
      if (tris <= MOST || Math.max(...span) <= LEAST) return void found.push(list);
      const by = span[0] > span[1] ? x : z, middle = by === x ? 0 : 1, sorted = Float32Array.from(list, (i) => by[i]).sort(), at = sorted[sorted.length >> 1], [a, b] = [list.filter((i) => by[i] < at), list.filter((i) => by[i] >= at)];
      // A median that nothing is short of would leave one half empty.
      if (!a.length || !b.length) { const half = (lo[middle] + hi[middle]) / 2; cut(list.filter((i) => by[i] < half)); cut(list.filter((i) => by[i] >= half)); return; }
      cut(a); cut(b);
    };
    cut(Array.from({ length: pieces.length }, (_, i) => i));
    const parts = found.filter((l) => l.length).map((list) => {
      const cell = gather(geometry, list, wide, packs), m = new THREE.Mesh(letGo(cell.geometry), mesh.material);
      m.matrixAutoUpdate = false; m.renderOrder = mesh.renderOrder;
      cells.push(Object.assign(cell, { mesh: m }));
      return m;
    });
    // The mesh itself stays, for whoever hides it, and draws nothing.
    mesh.layers.disableAll();
    mesh.add(...parts);
    geometry.dispose();
    mesh.geometry = new THREE.BufferGeometry();
    casts?.cut(mesh, parts);
    return parts;
  }

  return {
    take,
    /** Takes every large thing that stands still in a scene, and every crowd. `step(n, of)` is told of each before it is cut. */
    async sort(scene, casts, step = () => {}) {
      const found = [];
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        if (o.userData.crowd) crowds.push(o.userData.crowd);
        else if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.userData.pieces && o.geometry.attributes.position?.count > MOST && o.matrixWorld.equals(IDENTITY)) { o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new THREE.Vector3()); if (Math.max(s.x, s.z) > LEAST) found.push(o); }
      });
      for (const [i, mesh] of found.entries()) { await step(i + 1, found.length); take(mesh, casts); }
      was.at.set(Infinity, 0, 0);
    },
    /** Finds what can be seen in a picture `height` pixels tall, or upside down in water at the height `level`. */
    watch(camera, height, level = null) {
      if (was.at.distanceToSquared(camera.position) < 0.25 && was.way.angleTo(camera.quaternion) < 0.03 && Math.abs(was.fov - camera.fov) < 1 && was.level === level && was.height === height) return;
      was.at.copy(camera.position); was.way.copy(camera.quaternion); was.fov = camera.fov; was.level = level; was.height = height;
      const eye = camera.position, pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      for (const cell of cells) { const { geometry } = cell.mesh, { center, radius } = geometry.boundingSphere, d = center.distanceTo(eye) - radius; geometry.setDrawRange(0, down(cell, Math.max(0, d) * pixel * FINE)); }
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const sees = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; if (frustum.intersectsSphere(ball)) return true; if (level === null) return false; ball.center.y = 2 * level - y; return frustum.intersectsSphere(ball); };
      for (const one of crowds) one.look(sees, eye, pixel);
    },
    counts: () => ({ cells: cells.length, crowds: crowds.length }),
  };
}
const IDENTITY = new THREE.Matrix4();
