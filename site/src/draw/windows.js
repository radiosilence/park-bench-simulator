// What is on behind the windows where people live. Each window goes by the hour and by itself, and nobody is drawn in one.

/** For the `head` of a material: `home` says whether a window has a light on, and leaves in `room` which window it was for `roomLight` to colour. */
export const ROOMS_GLSL = /* glsl */ `
float room = 0.0;
/** \`share\` is how many are lit when everybody is in and up. People go from room to room, so that one goes off and another comes on now and then all evening. */
float home(vec2 cell, float share) {
  float h = hash21(cell);
  room = 0.01 + 0.98 * fract(h * 97.31);
  return step(h * (1.0 + 0.3 * sin(uHour * (0.02 + 0.05 * room) + room * 40.0)), uAwake * share);
}
/** The colour behind a window: a lamp as \`warm\` has it, a kitchen, a lamp behind a curtain, or from six until one a television, which changes with what is on it. */
vec3 roomLight(float room, vec3 warm) {
  float hour = uHour < 720.0 ? uHour + 1440.0 : uHour;
  if (room > 0.83 && hour > 1050.0 + 90.0 * fract(room * 31.0) && hour < 1380.0 + 130.0 * fract(room * 57.0)) {
    float shot = uTime * (0.45 + 0.4 * fract(room * 13.0)) + room * 90.0, was = hash21(vec2(floor(shot) - 1.0, room * 77.0)), now = hash21(vec2(floor(shot), room * 77.0)), bright = uCover.w > 0.0 ? mix(was, now, smoothstep(0.0, 0.12, fract(shot))) : 0.6;
    return mix(vec3(0.40, 0.55, 0.86), vec3(0.66, 0.76, 0.93), bright) * mix(0.72, 1.0, bright);
  }
  return room < 0.16 ? vec3(0.95, 0.95, 0.84) : room < 0.34 ? warm * vec3(0.90, 0.74, 0.62) : warm;
}`;
