import * as THREE from "three";
import { PLATE_GLSL } from "./plate.js";
import { beneath, FAR, nooksOf, ROOM, STRAYS, under, wallsOf } from "../sim/nooks.js";

// What the things in a street do to each other's light: how much of the sky is kept off the ground beside whatever stands on it, and what
// colour a wall in the sun hands on to the shade in front of it. Both are laid on the ground like paint, only where there is something to
// lay, so that the rest of the ground does not have to ask.

const MOVERS = 200; // places in the list that are kept for what moves
const DEEP = 5, BRICK = "#b9795a"; // metres in front of it that a wall lights, and what most are made of

const LAID = /* glsl */ `
  ${PLATE_GLSL.replaceAll("fwidth", "abs")}
  attribute vec4 lies, size; // where its middle is and which way it goes; half its width, its depth and what else it needs
  varying vec2 vAt; varying vec4 vSize; varying vec3 vWorld; varying float vNear;
  vec4 laid(vec2 at) {
    at = clamp(at, vec2(0.5), uWorld - 0.5);
    vWorld = vec3(at.x, texture(uField, at / uWorld).r + 0.014, -at.y);
    vNear = 1.0 - smoothstep(${(FAR - 12).toFixed(1)}, ${FAR.toFixed(1)}, distance(vWorld, cameraPosition));
    return projectionMatrix * (viewMatrix * vec4(vWorld, 1.0));
  }`;
const TAKES = /* glsl */ `
  ${PLATE_GLSL}
  varying vec2 vAt; varying vec4 vSize; varying vec3 vWorld; varying float vNear;`;

function sheet(plate, sizes, blend, vertexShader, fragmentShader, order) {
  const flat = new THREE.PlaneGeometry(2, 2, 4, 2), g = new THREE.InstancedBufferGeometry(), all = {};
  g.setAttribute("position", flat.attributes.position); g.setIndex(flat.index);
  for (const [k, size] of Object.entries(sizes)) { const a = (all[k] = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * size), size)); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: plate, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -36,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: blend, vertexShader, fragmentShader,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  g.instanceCount = 0;
  return { g, mesh, all };
}

export function createNooks(world, plate) {
  const still = nooksOf(world), walls = world.town ? wallsOf(world) : [], tone = new THREE.Color(), group = new THREE.Group();
  const dark = sheet(plate, { lies: 4, size: 4, ends: 2 }, THREE.ZeroFactor, /* glsl */ `
    ${LAID}
    attribute vec2 ends; varying vec2 vEnds;
    void main() {
      vAt = position.xy * (size.xy + size.z); vSize = size; vEnds = ends;
      // Where a wall goes on, so does the next piece of this.
      vAt.x = clamp(vAt.x, ends.x == 1.0 ? -size.x : -99.0, ends.y == 1.0 ? size.x : 99.0);
      gl_Position = laid(lies.xy + lies.zw * vAt.x + vec2(-lies.w, lies.z) * vAt.y);
    }`, /* glsl */ `
    ${TAKES}
    varying vec2 vEnds;
    void main() {
      float off = 1.0 - length(max(abs(vAt) - vSize.xy, 0.0)) / vSize.z;
      if (off <= 0.0 || vNear <= 0.0) discard;
      float level = washed(off * off * (3.0 - 2.0 * off)) * vSize.w * vNear, d = distance(vWorld, cameraPosition);
      // At a corner there are two of them, and each has half of it.
      float turns = vAt.x < 0.0 ? vEnds.x : vEnds.y;
      if (turns == 2.0) level *= mix(0.5, 1.0, smoothstep(-vSize.z, vSize.z, vSize.x - abs(vAt.x)));
      // The sky is most of the light where the sun is off, and little of it where the sun is on.
      if (uStrong > 0.0) { vec4 s = shadeHeights(vec2(vWorld.x, -vWorld.z)); level *= mix(1.0, 0.3, lightHere(vWorld) * smoothstep(0.1, -0.1, max(s.r, s.g))); }
      level *= (1.0 - hazeSmooth(d)) * (1.0 - airTo(vWorld).a);
      gl_FragColor = vec4(1.0 - level * vec3(0.52, 0.5, 0.46), 1.0);
    }`, 1);
  const warm = sheet(plate, { lies: 4, size: 1, hue: 3 }, THREE.OneFactor, /* glsl */ `
    ${LAID.replace("attribute vec4 lies, size;", "attribute vec4 lies; attribute float size;")}
    attribute vec3 hue; varying vec3 vHue;
    void main() {
      // How squarely the sun is on it, and how much of what stands next to the pavement is in the sun at all.
      float on = smoothstep(0.06, 0.6, dot(lies.zw, vec2(uSunDir.x, -uSunDir.z))) * (1.0 - smoothstep(0.3, 4.0, shadeHeights(lies.xy + lies.zw * 0.8).r)) * uStrong;
      vAt = vec2(position.x * (size + 1.5), (position.y * 0.5 + 0.5) * ${DEEP.toFixed(1)}); vSize = vec4(size); vHue = hue * on;
      gl_Position = laid(lies.xy + lies.zw * vAt.y + vec2(lies.w, -lies.z) * vAt.x);
      if (on < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`, /* glsl */ `
    ${TAKES}
    varying vec3 vHue;
    void main() {
      float k = 1.0 - vAt.y / ${DEEP.toFixed(1)}, much = k * k * (1.0 - smoothstep(vSize.x - 1.0, vSize.x + 1.5, abs(vAt.x))) * vNear;
      if (much < 0.01) discard;
      float d = distance(vWorld, cameraPosition), ink = shadeInk(vWorld, 0.0);
      if (ink < 1.0) ink = max(ink, midInk(vWorld));
      gl_FragColor = vec4(vHue * much * ink * max(sunned, 0.0) * (1.0 - hazeSmooth(d)) * (1.0 - airTo(vWorld).a), 1.0);
    }`, 2);
  group.add(dark.mesh, warm.mesh);
  const at = { x: Infinity, y: Infinity };
  let stay = 0;
  /** Writes values into the list from `n` on, and has only those that are not there yet sent to the card. */
  function put(a, n, values) {
    const from = n * a.itemSize;
    if (values.every((v, i) => a.array[from + i] === Math.fround(v))) return;
    a.array.set(values, from); a.needsUpdate = true;
    // What nobody draws for a while, such as the light off the walls at night, is not sent and must not make a list without end.
    if (a.updateRanges.length > ROOM) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); } else a.addUpdateRange(from, values.length);
  }
  const lay = (n, { x, y, along, half, deep, soft, dark: much, ends }) => { const { lies, size, ends: on } = dark.all; put(lies, n, [x, y, ...along]); put(size, n, [half, deep, soft, much]); put(on, n, ends); };
  /** Lists what does not move round a place, as much of it as there can be anything to see of. */
  function gather(x, y) {
    Object.assign(at, { x, y });
    const near = (s) => Math.hypot(s.x - x, s.y - y) < FAR + STRAYS + s.half;
    stay = 0;
    for (const s of still) if (near(s) && stay < ROOM - MOVERS) lay(stay++, s);
    let n = 0;
    for (const w of walls) if (near(w) && n < ROOM) { tone.set(w.paint ?? BRICK); put(warm.all.lies, n, [w.x, w.y, ...w.out]); put(warm.all.size, n, [w.half]); put(warm.all.hue, n, tone.toArray()); n++; }
    warm.g.instanceCount = n;
  }
  return {
    group,
    /** Lays it round a place that is `up` metres over the ground, with the vehicles that are `driving` there and the `folk` on foot. */
    lay(x, y, up, driving = [], folk = []) {
      group.visible = up < FAR;
      if (!group.visible) return;
      if (Math.hypot(at.x - x, at.y - y) > STRAYS) gather(x, y);
      let n = stay;
      for (const v of driving) if (n < ROOM) lay(n++, under(v));
      for (const p of folk) if (n < ROOM) lay(n++, beneath(p));
      dark.g.instanceCount = n;
      warm.mesh.visible = plate.uStrong.value > 0.02 && plate.uNight.value <= 0;
    },
  };
}
