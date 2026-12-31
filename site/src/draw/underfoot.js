// What the ground is and what the weather does to it: the plan, damp, puddles, the rings of rain, and snow. draw/ground.js takes these in.

export const ONLY_BELOW = 2; // the layer of what is seen in the wet and nowhere else
export const PLAN_SPAN = 140; // metres round whoever is there that the fine plan covers

export const UNDERFOOT_GLSL = /* glsl */ `
uniform sampler2D uFarPlan, uNearPlan; // the fine one goes round and round, and is right for a square about whoever is there
uniform vec3 uPlanSpot; // them, and how far off its edge is
uniform sampler2D uPuddle; // the street upside down, as draw/weather.js draws it
uniform mat4 uPuddleMatrix;
uniform vec2 uPuddleAt; // the height it is drawn for, and whether there is one
uniform float uRain;
uniform vec3 uDip; // where paving has sunk, and how far across

/** What a point of the ground is made of, as draw/ground.js paints it. */
vec3 planOf(vec2 at) {
  vec2 off = abs(at - uPlanSpot.xy);
  float fine = (uPlanSpot.z - max(off.x, off.y)) / 3.0;
  vec3 plan = vec3(0.0);
  if (fine < 1.0) plan = texture(uFarPlan, at / max(uWorld.x, uWorld.y)).rgb;
  return fine > 0.0 ? mix(plan, texture(uNearPlan, at / ${PLAN_SPAN.toFixed(1)}).rgb, min(fine, 1.0)) : plan;
}
/** The rings of drops on water: how the surface leans, and a line round each. \`px\` is the size of a pixel. */
vec3 rings(vec2 at, float much, float px) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float j = float(i), scale = 6.6 - j * 2.4;
    vec2 q = at * scale + j * 17.3, cell = floor(q);
    float t = uTime * (1.7 - 0.3 * j) + hash21(cell + j * 31.0) * 7.0, turn = floor(t), k = fract(t);
    if (hash21(cell + turn * 3.1 + 9.0) > much) continue;
    vec2 r = fract(q) - 0.5 - (vec2(hash21(cell + turn * 1.7), hash21(cell + turn * 2.3 + 5.0)) - 0.5) * 0.4;
    float l = length(r), w = max(0.035, px * scale), line = (1.0 - smoothstep(0.0, w, abs(l - k * 0.3))) * (1.0 - k) * min(1.0, 0.05 / w);
    sum += vec3(r / max(l, 0.01) * line, line);
  }
  return sum;
}
/** The colour of the street seen in the wet at a point. \`up\` looks that much further up it, and \`dull\` is how far it runs together: 0 is sharp, and each whole number is half as fine. */
vec3 upsideDown(vec3 world, vec2 lean, float up, float dull) {
  vec4 q = uPuddleMatrix * vec4(world.x, uPuddleAt.x, world.z, 1.0);
  return textureLod(uPuddle, clamp(q.xy / q.w + lean + vec2(0.0, -up), 0.002, 0.998), dull).rgb;
}
/** Where snow lies on the ground, from 0 to 1. */
float snowOn(vec2 at, float trodden, float wood) {
  if (uGround.z <= 0.0) return 0.0;
  float n = noise2(at * 0.33) * 0.42 + noise2(at * 1.9) * 0.33 + noise2(at * 9.0) * 0.25, w = max(fwidth(n), 0.012);
  float line = mix(0.98, -0.12, uGround.z) + trodden * 0.2 * (1.0 - 0.7 * uGround.w) + 0.14 * smoothstep(1.0, 5.0, wood) * (1.0 - uGround.w);
  return smoothstep(line - w, line + w, n);
}
/** Water stands where the ground dips, more on what is hard. */
float poolOn(vec2 at, float hard, float lower) {
  if (uGround.y <= 0.0) return 0.0;
  float n = noise2(at * 0.42 + 3.0) * 0.6 + noise2(at * 1.5) * 0.28 + noise2(at * 4.6) * 0.12, w = max(fwidth(n), 0.004), line = mix(0.12, mix(0.25, 0.39, hard), sqrt(uGround.y)) - 0.08 * (1.0 - hard) + lower * sqrt(uGround.y);
  if (uDip.z > 0.0) line += 0.34 * sqrt(uGround.y) * exp(-dot(at - uDip.xy, at - uDip.xy) / (uDip.z * uDip.z));
  return 1.0 - smoothstep(line - w, line + w, n);
}
/** How much readier water is to stand here for being on a road, which sheds it from the crown and holds it along the kerb. */
float gutter(vec2 at, float road) {
  return road > 0.0 ? road * mix(-0.17, 0.13, smoothstep(0.7, 0.5, textureLod(uFarPlan, at / max(uWorld.x, uWorld.y), 1.3).b)) : 0.0;
}
float poolOn(vec2 at, float hard) { return poolOn(at, hard, 0.0); }`;
