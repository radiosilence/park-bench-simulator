import * as THREE from "three";
import { heightAt } from "../sim/world.js";

const { smoothstep, clamp } = THREE.MathUtils;
const REACH = 16, SIZE = 1024; // metres from the middle of the map to its edge, and its texels
const STEP = 2.5; // metres somebody goes before what stands still is painted again
const HEAD = 6.45; // the height of the light, just under the lamp and its arm, which so throw no shadow
const CLOSE = 13; // metres within which whatever moves has a shadow

export const LAMPLIT_GLSL = /* glsl */ `
uniform sampler2D uPoolsClose; // the same light on the ground alone, finer, with shadows in it
uniform vec4 uPoolCloseBox, uPoolCloseAt; // corner and extent; whose it is, how far it goes, and how far it has come in
`;

const shape = new THREE.PlaneGeometry(2, 2);
const sheet = (type, samples = 0) => new THREE.WebGLRenderTarget(SIZE, SIZE, { format: type, samples, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const flatly = { depthTest: false, depthWrite: false, transparent: false }, most = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
const whole = (uniforms, glsl, more = {}) => new THREE.ShaderMaterial({ ...flatly, ...more, uniforms, vertexShader: "varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `varying vec2 vAt; ${glsl}` });

/** A look that spreads over three texels, so that an edge laid across them comes out straight, and the cut that keeps both steps of the light close to the middle of it. */
const SPREAD = `vec4 spread(sampler2D map, vec2 at) { vec2 e = vec2(0.5) / float(${SIZE}); vec2 o = vec2(e.x, -e.y); return 0.25 * (textureLod(map, at + e, 0.0) + textureLod(map, at - e, 0.0) + textureLod(map, at + o, 0.0) + textureLod(map, at - o, 0.0)); }
  vec2 cut(vec2 k) { return clamp((k - 0.5) * 1.8 + 0.5, 0.0, 1.0); }`;

/**
 * The shadows that street lamps throw on the ground round whoever is there. Everything is pressed flat on to the ground, away from the
 * lamp, by the vertex shader, so there is no map of depths. What stands still is painted one lamp a frame, and only again when somebody
 * has gone a few steps; whatever moves is painted in every frame, away from the two nearest lamps alone.
 */
export function createLamplit(renderer, plate, lamps, { world, casts, seats, trunks }) {
  const heads = lamps.filter((l) => l.kind === "lamp").map((l) => ({ ...l, z: heightAt(world, l.x, l.y) + HEAD })), hue = new THREE.Color(heads[0].hue), box = { value: new THREE.Vector4(0, 0, 1, 1) };
  // `rest` is the light of all but the two nearest lamps, with its colour, and `pair` is how strong each of those two is.
  const layers = [0, 1].map(() => ({ rest: sheet(THREE.RGBAFormat), pair: sheet(THREE.RGFormat), box: new THREE.Vector4(), pairOf: [], x: Infinity, y: Infinity }));
  const scratch = sheet(THREE.RGFormat, 4), mask = sheet(THREE.RGFormat, 4), out = sheet(THREE.RGBAFormat);
  /** Presses whatever is drawn with it flat, away from one lamp, and leaves `keeps` of what is under it. */
  const presser = (keeps) => new THREE.ShaderMaterial({
    ...flatly, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { uField: plate.uField, uWorld: plate.uWorld, uBox: { value: new THREE.Vector4() }, uLamp: { value: new THREE.Vector3() }, uKeeps: { value: new THREE.Vector4(...keeps) } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      uniform sampler2D uField; uniform vec2 uWorld; uniform vec4 uBox; uniform vec3 uLamp;
      void main() {
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 p = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p;
        vec2 at = vec2(p.x, -p.z);
        float ground = texture(uField, at / uWorld).r, high = uLamp.z - ground, left = uLamp.z - max(p.y, ground);
        // Whatever is above the lamp is cut off as if it were behind the eye, and so is what is a hand below it: its shadow has no end, and one corner of that may darken all of the map.
        gl_Position = vec4((uLamp.xy * left + (at - uLamp.xy) * high - uBox.xy * left) / uBox.zw * 2.0 - left, left - 0.24, left);
      }`,
    fragmentShader: "uniform vec4 uKeeps; void main() { gl_FragColor = uKeeps; }",
  });
  const still = presser([0, 0, 0, 0]), first = presser([0, 1, 1, 1]), second = presser([1, 0, 1, 1]);
  const pool = whole({ uBox: { value: new THREE.Vector4() }, uLies: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector3() } }, `uniform vec4 uBox, uLies; uniform vec3 uSize;
    void main() { vec2 d = uBox.xy + vAt * uBox.zw - uLies.xy; gl_FragColor = vec4(uSize.z * max(0.0, 1.0 - length(vec2(dot(d, vec2(uLies.w, -uLies.z)), dot(d, uLies.zw)) / uSize.xy)), 1.0, 0.0, 1.0); }`);
  const add = whole({ uFrom: { value: scratch.texture }, uAs: { value: new THREE.Vector4() } }, `uniform sampler2D uFrom; uniform vec4 uAs; ${SPREAD} void main() { vec2 p = spread(uFrom, vAt).rg; gl_FragColor = uAs * p.r / max(p.g, 0.01) * cut(p.gg).r; }`, { ...most, transparent: true });
  const join = whole({ uRest: { value: null }, uPair: { value: null }, uMask: { value: mask.texture }, uHue: { value: hue }, uPress: { value: new THREE.Vector2() } }, `uniform sampler2D uRest, uPair, uMask; uniform vec3 uHue; uniform vec2 uPress; ${SPREAD}
    void main() { vec2 two = textureLod(uPair, vAt, 0.0).rg * mix(vec2(1.0), cut(spread(uMask, vAt).rg), uPress); gl_FragColor = max(textureLod(uRest, vAt, 0.0), vec4(uHue, 1.0) * max(two.r, two.g)); }`);
  const quad = (material) => { const m = new THREE.Mesh(shape, material); m.frustumCulled = m.matrixWorldAutoUpdate = false; m.renderOrder = -1; return m; };
  const quads = { pool: quad(pool), add: quad(add), join: quad(join) }, scene = new THREE.Scene(), eye = new THREE.Camera(), ball = new THREE.Sphere(), tint = new THREE.Color();
  scene.matrixWorldAutoUpdate = false;

  const twins = new Map([still, first, second].map((m) => [m, new WeakMap()]));
  /** The same mesh, printed with one of the pressers. */
  function twin(mesh, material) {
    let t = twins.get(material).get(mesh);
    if (!t || t.geometry !== mesh.geometry) {
      t = mesh.isInstancedMesh ? new THREE.InstancedMesh(mesh.geometry, material, 0) : new (mesh.isSkinnedMesh ? THREE.SkinnedMesh : THREE.Mesh)(mesh.geometry, material);
      if (mesh.isSkinnedMesh) { t.bindMode = mesh.bindMode; t.bind(mesh.skeleton, mesh.bindMatrix); }
      t.frustumCulled = t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false;
      twins.get(material).set(mesh, t);
    }
    if (mesh.isInstancedMesh) { t.instanceMatrix = mesh.instanceMatrix; t.count = mesh.userData.casts ?? mesh.count; }
    t.matrixWorld.copy(mesh.matrixWorld);
    return t;
  }
  const shown = (mesh) => { for (let o = mesh; o; o = o.parent) if (!o.visible) return false; return true; };
  const moves = (mesh) => mesh.isSkinnedMesh || mesh.userData.moves;
  /** Whether any of a mesh is within `reach` metres of a place on the ground. */
  function within(mesh, x, y, reach) {
    if (mesh.isInstancedMesh) return true;
    if (mesh.isSkinnedMesh) { const { bones } = mesh.userData; return Math.hypot(bones[12] - x, -bones[14] - y) < reach; }
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    ball.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
    return Math.hypot(ball.center.x - x, -ball.center.z - y) < reach + ball.radius;
  }
  const paint = (target, children, clear = null) => {
    scene.children = children;
    renderer.setRenderTarget(target);
    if (clear !== null) { renderer.setClearColor(clear, clear ? 1 : 0); renderer.clear(); }
    renderer.render(scene, eye);
  };
  const aim = (material, lamp, to) => { material.uniforms.uLamp.value.set(lamp.x, lamp.y, lamp.z); material.uniforms.uBox.value.copy(to); };

  const sheets = [scratch, mask, out, ...layers.flatMap((l) => [l.rest, l.pair])];
  let front = 0, work = null, stale = true, strength = null;
  const pressed = new Map();
  /**
   * How dark the shadows are that a lamp gives to whatever moves. They go as another lamp comes to be as near as it, and come by degrees, so that nobody's
   * shadow is seen to leap from one side to the other.
   */
  function press(pair, x, y, dt) {
    const far = (l) => Math.hypot(l.x - x, l.y - y), next = heads.reduce((d, l) => (pair.includes(l) ? d : Math.min(d, far(l))), Infinity), first = !pressed.size;
    for (const l of pressed.keys()) if (!pair.includes(l)) pressed.delete(l);
    const [a = 0, b = 0] = pair.map((l) => { const to = clamp((next - far(l)) / 4, 0, 1), was = pressed.get(l) ?? (first ? to : 0), k = was + clamp(to - was, -dt / 0.4, dt / 0.4); pressed.set(l, k); return k; });
    join.uniforms.uPress.value.set(a, b);
  }
  /** What stands still within reach of the map, ready to be pressed. */
  function standing(x, y) {
    const list = [];
    for (const mesh of [...casts.meshes(), trunks.stand]) {
      if (moves(mesh)) continue;
      mesh.updateWorldMatrix(true, false);
      if (shown(mesh) && within(mesh, x, y, REACH + 4)) list.push(twin(mesh, still));
    }
    return [...list, ...seats.standing(x, y, REACH + 4).map((mesh) => twin(mesh, still))];
  }
  function begin(x, y, brush, lights) {
    const layer = layers[1 - front], texel = (2 * REACH) / SIZE, whole = (v) => Math.round((v - REACH) / texel) * texel;
    layer.box.set(whole(x), whole(y), 2 * REACH, 2 * REACH);
    const far = (l) => Math.hypot(l.x - x, l.y - y), near = heads.filter((l) => far(l) < REACH * 1.42 + Math.max(l.half, l.deep)).sort((a, b) => far(a) - far(b));
    Object.assign(layer, { x, y, pairOf: near.slice(0, 2) });
    let things = null;
    return { layer, steps: [
      () => { brush.count = 0; for (const one of lights) if (one.kind !== "lamp") brush.add(one); brush.paint(renderer, layer.rest, layer.box); paint(layer.pair, [], 0); things = standing(x, y); },
      ...near.map((lamp, i) => () => {
        aim(still, lamp, layer.box);
        pool.uniforms.uBox.value.copy(layer.box); pool.uniforms.uLies.value.set(lamp.x, lamp.y, ...lamp.out); pool.uniforms.uSize.value.set(lamp.half, lamp.deep, lamp.round);
        paint(scratch, [quads.pool, ...things], 0);
        if (i < 2) add.uniforms.uAs.value.set(i ? 0 : 1, i ? 1 : 0, 0, 0); else add.uniforms.uAs.value.set(hue.r, hue.g, hue.b, 1);
        paint(i < 2 ? layer.pair : layer.rest, [quads.add]);
      }),
    ] };
  }

  return {
    /** Has whatever it is drawn with made ready, without waiting for it. */
    ready() {
      const kinds = ["isInstancedMesh", "isSkinnedMesh"], all = casts.meshes(), some = [...kinds.map((k) => all.find((m) => m[k])), all.find((m) => !kinds.some((k) => m[k]))].filter(Boolean);
      for (const [target, meshes] of [[scratch, [quads.pool, ...some.map((m) => twin(m, still))]], [mask, [first, second].flatMap((m) => some.map((one) => twin(one, m)))], [out, [quads.add, quads.join]]]) { scene.children = meshes; renderer.setRenderTarget(target); renderer.compile(scene, eye); }
      renderer.setRenderTarget(null);
      this.rest();
    },
    /** Gives back what the maps take up, until there is a lamp lit again. */
    rest() { strength = null; pressed.clear(); for (const t of sheets) t.dispose(); for (const l of layers) l.x = l.y = Infinity; work = null; },
    /** Paints what stands still afresh. */
    again() { stale = true; },
    /**
     * Paints the light round (x, y), or goes on with it, for an eye `up` metres over the ground. `lights` are the lamps that are lit,
     * and `passing` whatever light goes about, both as a `brush` of draw/night.js takes them. It is `dt` seconds since the last.
     */
    draw(x, y, up, brush, lights, passing, dt) {
      // An eye that comes down or goes up takes only a few frames over it, so it goes by the time as well as by the height.
      const full = up < 5 ? 1 : 0, was = strength ?? full;
      strength = Math.min(1 - smoothstep(up, 5, 14), was + clamp(full - was, -dt / 0.25, dt / 0.6));
      plate.uPoolCloseAt.value.set(x, y, REACH - STEP, strength);
      if (!strength) return;
      const auto = renderer.autoClear, before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
      renderer.getClearColor(tint);
      renderer.autoClear = false;
      const at = layers[front], off = Math.hypot(at.x - x, at.y - y);
      if (!work && (stale || off > STEP * 0.4)) { work = begin(x, y, brush, lights()); stale = false; }
      else if (work && off > STEP && Math.hypot(work.layer.x - x, work.layer.y - y) > STEP) work = begin(x, y, brush, lights());
      if (work) {
        do work.steps.shift()(); while (work.steps.length && off > STEP);
        if (!work.steps.length) { front = 1 - front; work = null; }
      }
      const { box: to, pairOf, rest, pair } = layers[front], going = [];
      press(pairOf, x, y, dt);
      if (pairOf.length) {
        const moving = casts.meshes().filter((mesh) => { if (!moves(mesh) || !shown(mesh)) return false; mesh.updateWorldMatrix(true, false); return within(mesh, x, y, CLOSE); });
        if (seats.sitter.visible) { seats.sitter.updateWorldMatrix(true, true); seats.sitter.traverseVisible((o) => { if (o.isMesh) moving.push(o); }); }
        pairOf.forEach((lamp, i) => { const m = i ? second : first; aim(m, lamp, to); for (const mesh of moving) going.push(twin(mesh, m)); });
      }
      paint(mask, going, 0xffffff);
      join.uniforms.uRest.value = rest.texture; join.uniforms.uPair.value = pair.texture;
      paint(out, [quads.join]);
      if (passing.length) { brush.count = 0; for (const one of passing) brush.add(one); brush.paint(renderer, out, to, false); }
      plate.uPoolsClose.value = out.texture;
      plate.uPoolCloseBox.value.copy(to);
      renderer.setRenderTarget(before); renderer.setClearColor(tint, alpha); renderer.autoClear = auto;
    },
    dispose() { this.rest(); for (const m of [still, first, second, pool, add, join]) m.dispose(); },
  };
}
