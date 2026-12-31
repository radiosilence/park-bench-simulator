import * as THREE from "three";

const ACROSS = 128, DOWN = 80, DEEP = 6; // texels of the picture, and how many depths it is worked out for
const END = 90; // metres from the eye beyond which the air is taken to go on as it was

/** What is in the map below, read by anything drawn: the share of the way to a place that the sun is on, and the lamplight in it. */
export const THROUGH_GLSL = /* glsl */ `
uniform sampler2D uThrough;
uniform mat4 uThroughView;
vec4 throughTo(vec3 world, float d) {
  vec4 q = uThroughView * vec4(world, 1.0);
  vec2 rim = 0.5 / vec2(${ACROSS}.0, ${DOWN}.0), at = clamp(q.xy / max(q.w, 0.01) * 0.5 + 0.5, rim, 1.0 - rim);
  float k = clamp(${DEEP}.0 * pow(min(d / ${END}.0, 1.0), 0.6667) - 1.0, 0.0, ${DEEP - 1}.0), j = min(floor(k), ${DEEP - 2}.0);
  return mix(textureLod(uThrough, vec2((at.x + j) / ${DEEP}.0, at.y), 0.0), textureLod(uThrough, vec2((at.x + j + 1.0) / ${DEEP}.0, at.y), 0.0), k - j);
}
`;
export const throughUniforms = () => ({ uThrough: { value: null }, uThroughView: { value: new THREE.Matrix4() } });

/** Goes through the air once for the whole picture, coarsely and to a few depths, so that nothing that is drawn has to do it for itself. */
export function createAir(renderer, plate) {
  const target = new THREE.WebGLRenderTarget(ACROSS * DEEP, DOWN, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const { uField, uWorld, uFarA, uMetres, uDeepest, uLeaf, uPools, uPoolBox, uLamps } = plate, back = { value: new THREE.Matrix4() }, eye = { value: new THREE.Vector3() };
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { uField, uWorld, uFarA, uMetres, uDeepest, uLeaf, uPools, uPoolBox, uLamps, uBack: back, uEye: eye },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uField, uFarA, uPools; uniform vec2 uWorld; uniform vec4 uPoolBox, uMetres, uDeepest; uniform vec3 uEye; uniform float uLeaf, uLamps; uniform mat4 uBack; varying vec2 vAt;
      void main() {
        float x = vAt.x * ${DEEP}.0, reach = ${END}.0 * pow((floor(x) + 1.0) / ${DEEP}.0, 1.5);
        vec4 q = uBack * vec4(vec2(fract(x), vAt.y) * 2.0 - 1.0, 0.5, 1.0);
        vec3 way = normalize(q.xyz / q.w - uEye);
        vec4 through = vec4(0.0);
        for (int i = 0; i < 8; i++) {
          float k = (float(i) + 0.6) / 8.0;
          vec3 p = uEye + way * reach * k * k;
          vec2 at = vec2(p.x, -p.z);
          vec4 s = texture2D(uFarA, at / uWorld) * uMetres + uDeepest;
          // Past the ground the air is taken to be as it is just over it, or the depths behind a place would darken it.
          float h = max(0.15, p.y - texture2D(uField, at / uWorld).r);
          through.a += smoothstep(-0.35, 0.35, h - s.r) * (1.0 - 0.7 * mix(0.35, 1.0, uLeaf) * smoothstep(-0.4, 0.4, min(s.g + h, s.a - h)));
          if (uLamps > 0.0 && h < 7.0) through.rgb += texture2D(uPools, (at - uPoolBox.xy) / uPoolBox.zw).rgb * smoothstep(7.0, 3.0, h);
        }
        gl_FragColor = through / 8.0;
      }`,
  });
  const scene = new THREE.Scene(), flat = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  return {
    /** Has it ready for a picture from `camera`, if there is anything in the air to be seen by. */
    draw(camera) {
      if (Math.max(plate.uMist.value, plate.uLies.value) < 0.004 || (plate.uStrong.value < 0.05 && !plate.uLamps.value)) return;
      plate.uThrough.value = target.texture;
      plate.uThroughView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      back.value.copy(plate.uThroughView.value).invert();
      eye.value.setFromMatrixPosition(camera.matrixWorld);
      renderer.setRenderTarget(target);
      renderer.render(scene, flat);
      renderer.setRenderTarget(null);
    },
    /** Has its colours mixed without waiting for them. */
    ready() { renderer.compile(scene, flat); },
    dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); },
  };
}
