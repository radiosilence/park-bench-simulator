/**
 * How much of the light a railing stops, worked out and not drawn: its bars are too thin for a depth map, and one answer
 * for the paving, the bench and the boots means that no bar has two shadows. `at` is metres along the railing and up it,
 * `make` its height, the gaps between its bars and its posts, and its length; `kind` is packed by `railKind`. `wide` is
 * the stretch to average over, the width of a pixel or of the sun's own blur. Seen from the side, a round bar is `turn`
 * times as wide along the railing, and a square post `turn + skew` times. No bar is made wider than `most` of its gap.
 */
export const BARS_GLSL = /* glsl */ `
float covered(float x, float pitch, float bar) { return floor(x / pitch) * bar + clamp(mod(x, pitch) - (pitch - bar) * 0.5, 0.0, bar); }
float bars(float x, float pitch, float bar, float wide) { return clamp((covered(x + wide * 0.5, pitch, bar) - covered(x - wide * 0.5, pitch, bar)) / wide, 0.0, 1.0); }
float band(float x, float from, float to, float wide) { return clamp((min(x + wide * 0.5, to) - max(x - wide * 0.5, from)) / wide, 0.0, 1.0); }
float slab(vec2 at, float mid, float across, float from, float to, vec2 wide) { return band(at.x, mid - across * 0.5, mid + across * 0.5, wide.x) * band(at.y, from, to, wide.y); }
/** How thick a finial is, from its foot at 0 to its tip at 1: a collar, a spike that tapers from a swelling, and a small ball. */
float finial(float t) { return t < 0.1 ? 0.95 : t < 0.18 ? 0.6 : t < 0.26 ? 1.0 : t < 0.76 ? mix(1.0, 0.42, (t - 0.26) / 0.5) : 0.72 * sqrt(max(0.0, 1.0 - pow((t - 0.87) / 0.13, 2.0))); }
float knob(vec2 at, float mid, float up, float tall, float r, float turn, vec2 wide) { float t = (at.y - up) / tall, across = t < 0.0 || t > 1.0 ? 0.0 : 2.0 * turn * r * finial(t); return band(at.x, mid - across * 0.5, mid + across * 0.5, wide.x) * band(at.y, up, up + tall, wide.y); }
float railing(vec2 at, vec4 make, float kind, float turn, float skew, float thick, float most, bool posts, vec2 wide) {
  wide = max(wide, vec2(1e-4));
  float guard = mod(kind, 2.0), first = mod(floor(kind / 2.0), 4.0), last = floor(kind / 8.0), high = make.x, top = high - mix(0.17, 0.02, guard), light = 1.0;
  if (at.x > -wide.x && at.x < make.w + wide.x && at.y < high + wide.y) {
    // A bar ends in a small ball and spike above the top rail; a barrier's stops at the rail.
    float t = at.y - (high - 0.12), girth = guard > 0.5 ? step(at.y, top) : t < 0.0 ? 1.0 : 2.0 * finial(min(1.0, t / 0.12));
    float bar = 0.021 * turn * girth, cap = most * make.y, inside = band(at.x, 0.0, make.w, wide.x);
    bar /= sqrt(sqrt(1.0 + pow(bar / cap, 4.0)));
    light = (1.0 - inside * bars(at.x, make.y, bar, wide.x)) * (1.0 - inside * band(at.y, top - thick * 0.5, top + thick * 0.5, wide.y)) * (1.0 - inside * band(at.y, 0.13 - thick * 0.5, 0.13 + thick * 0.5, wide.y));
  }
  if (posts) {
    float n = floor(make.w / make.z + 0.5), i = clamp(floor(at.x / make.z + 0.5), 0.0, n), mid = i * make.z, sort = i < 0.5 ? first : i > n - 0.5 ? last : 1.0, square = turn + skew;
    if (sort > 2.5) light *= 1.0 - slab(at, mid, 0.05 * square, 0.0, high, wide);
    else if (sort > 1.5) light *= (1.0 - slab(at, mid, 0.055 * square, 0.0, 0.92, wide)) * (1.0 - knob(at, mid, 0.92, 0.2, 0.036, turn, wide));
    else if (sort > 0.5) light *= guard > 0.5 ? 1.0 - slab(at, mid, 0.06 * square, 0.0, 1.06, wide) : (1.0 - slab(at, mid, 0.036 * square, 0.0, 0.88, wide)) * (1.0 - knob(at, mid, 0.88, 0.17, 0.029, turn, wide));
  }
  return 1.0 - light;
}

const int RAILS = 8;
uniform mat4 uRails[RAILS]; // the railings about the seat: where and which way, the stretch and its two heights, make, kind
uniform int uRailCount;
float fineness(vec3 world) { vec3 w = fwidth(world); return max(w.x, max(w.y, w.z)); }
/** The shadow of the railings about the seat on anything that stands near them, where a pixel is fine metres wide. */
float railInk(vec3 world, float fine) {
  float flat_ = length(uSunDir.xz), ink = 0.0;
  if (uSunDir.y < 0.02 || uNearOn <= 0.0) return 0.0;
  for (int i = 0; i < uRailCount; i++) {
    mat4 r = uRails[i];
    vec2 from = world.xz - r[0].xy, along = r[0].zw;
    float off = from.x * along.y - from.y * along.x, across = uSunDir.x * along.y - uSunDir.z * along.x, t = -off / across;
    if (abs(off) < 0.04 || t < 0.0) continue;
    vec2 at = vec2(dot(from + uSunDir.xz * t, along), 0.0);
    if (at.x < r[1].x || at.x > r[1].y) continue;
    at.y = world.y + uSunDir.y * t - mix(r[1].z, r[1].w, (at.x - r[1].x) / (r[1].y - r[1].x));
    if (at.y < 0.0 || at.y > 1.5) continue;
    float s = max(abs(across) / flat_, 0.03), blur = 0.0093 * t;
    ink = max(ink, railing(at, r[2], r[3].x, 1.0 / s, abs(dot(uSunDir.xz, along)) / flat_ / s, 0.024, 1.0, true, max(vec2(blur / s, blur / flat_), vec2(fine))));
  }
  return ink * uNearOn * mix(0.1, 1.0, lightHere(world));
}`;

/** Ends of a railing: nothing, a post, the taller post of a way in, or the edge of a gate. */
export const END = { none: 0, post: 1, gate: 2, stile: 3 };
export const railKind = (guard, first, last) => (guard ? 1 : 0) + 2 * first + 8 * last;
