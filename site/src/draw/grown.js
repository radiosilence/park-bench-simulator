/**
 * How near things are drawn closely: a tree twig by twig and spray by spray, or as posts and wide sprays. Both are there over a long stretch, in which more and
 * more of the one takes the place of the other, a part at a time, so that nobody sees either come or go. It goes by the eye, from above as from the ground.
 */
export const GROWN = { from: 36, to: 62, reach: 66 }; // metres from the eye over which the one gives way to the other, and from whoever is there within which there is any of it
export const GROWN_GLSL = /* glsl */ `
uniform vec3 uWayLow, uWayHigh; // the two ends of the way that the eye is taken
uniform float uWayOn;
/** How far a part of a tree is drawn closely, from 0 to 1. \`own\` is a number of its own, from 0 to 1. */
float grown(vec3 at, float own) {
  // For an eye that comes down fast from high up it is spread over more of the way.
  float high = smoothstep(4.0, 30.0, uEyeUp), edge = mix(${GROWN.from.toFixed(1)}, ${(GROWN.to - 5).toFixed(1)} + 45.0 * high, own), rim = distance(at.xz, uSeat.xz);
  return (1.0 - smoothstep(edge, edge + 5.0 + 10.0 * high, distance(at, cameraPosition))) * (1.0 - smoothstep(${(GROWN.reach - 5).toFixed(1)}, ${GROWN.reach.toFixed(1)}, rim)) * smoothstep(own * 0.6, own * 0.6 + 0.4, uLaidOn);
}
/**
 * How much of a part of a tree there is, from 0 to 1, while the eye comes down through a crown or goes up through it: what is round its way draws aside
 * before it gets there, and back when it has gone by. Trunks and whatever else is no higher than a door stay.
 */
float aside(vec3 at) {
  if (uWayOn <= 0.0) return 1.0;
  vec3 to = at - uWayLow, way = uWayHigh - uWayLow;
  float off = distance(to, way * clamp(dot(to, way) / dot(way, way), 0.0, 1.0));
  return 1.0 - uWayOn * (1.0 - smoothstep(4.0, 9.0, off)) * smoothstep(1.5, 4.0, to.y);
}`;
