import * as THREE from "three";
import { heightAt } from "../sim/world.js";

const EACH = 6, LAMPS = 4, WITHIN = 38, HEAD = 6.35; // moths to a lamp, lamps that have any, how far off they are looked for, and how high they burn

/** Moths about the nearest street lamps, on a still, mild night. */
export function createMoths(world, plate, lamps) {
  const heads = lamps.filter((l) => l.kind === "lamp").map(({ x, y }) => new THREE.Vector3(x, heightAt(world, x, y) + HEAD, -y)), g = new THREE.InstancedBufferGeometry(), n = EACH * LAMPS;
  const lamp = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), own = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 0.618) % 1), 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0.35, 0, 0, -0.35, 0, 0, 0.12, 0, 0, 0.12, 0, 0, -0.35, 0, 1, 0.35, 0], 3));
  g.setAttribute("lamp", lamp); g.setAttribute("own", own);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...plate, uMany: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime, uMany; attribute vec3 lamp; attribute float own;
      void main() {
        // Round and round, never twice the same way, with a dash at the light now and then.
        float t = uTime * (1.5 + own) + own * 80.0, near = 0.22 + 0.5 * pow(0.5 + 0.5 * sin(t * 0.37 + own * 9.0), 2.0);
        vec3 p = lamp + near * vec3(sin(t * 1.9) + 0.4 * sin(t * 4.3), 0.5 * sin(t * 2.7 + own * 5.0) - 0.15, cos(t * 1.6 + 1.0) + 0.4 * cos(t * 5.1));
        vec4 eye = viewMatrix * vec4(p, 1.0);
        float beat = 0.35 + 0.65 * abs(sin(uTime * 31.0 + own * 40.0));
        eye.xy += position.xy * vec2(beat, 1.0) * max(0.02, -eye.z * 0.0011);
        gl_Position = fract(own * 7.0) < uMany ? projectionMatrix * eye : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: "void main() { gl_FragColor = vec4(1.0, 0.94, 0.78, 1.0); }",
  }));
  mesh.frustumCulled = mesh.visible = false;
  let at = null;
  return {
    mesh,
    /** Finds who has moths about, as somebody goes by. */
    watch(eye, now, lit) {
      const many = lit * Math.max(0, Math.min(1, (now.temp - 8) / 7)) * (now.rain > 0.05 ? 0 : 1) * Math.max(0, 1 - now.wind / 6);
      mesh.material.uniforms.uMany.value = many;
      mesh.visible = many > 0.02;
      if (!mesh.visible || at?.distanceTo(eye) < 3) return;
      at = eye.clone();
      const some = heads.filter((h) => h.distanceTo(eye) < WITHIN).sort((a, b) => a.distanceToSquared(eye) - b.distanceToSquared(eye)).slice(0, LAMPS);
      some.forEach((h, i) => { for (let k = 0; k < EACH; k++) lamp.setXYZ(i * EACH + k, h.x, h.y, h.z); });
      g.instanceCount = some.length * EACH;
      lamp.needsUpdate = true;
    },
  };
}
