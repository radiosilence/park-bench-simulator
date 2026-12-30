import * as THREE from "three";
import { solidMaterial } from "./plate.js";
import { heightAt, SOLID } from "../sim/world.js";
import { hipped } from "../sim/roofs.js";

// What a wall is made of. The whole number travels to the shader with a fraction that is the building's own.
const BLANK = 0, HOUSE = 1, SHOP = 2, BLOCK = 3, CHURCH = 4, BRICKS = 5; // the last is a wall with nothing in it but its bricks
/** How wide the wings and the middle are of the house with `hip`, in metres. */
const SASHES = { wing: 5.6, middle: 6.3 };
/** How a front from the photographs is laid out, by the names pipeline/street.mjs uses. The first three are windows over a shop, and so is `single`, which has one to a floor. `villa` is all bays and panes, from its look. */
const STYLES = ["", "plain", "arch", "band", "flats", "towers", "office", "showroom", "theatre", "church", "tower", "alms", "render", "single", "sashes", "villa", "panels", "strips", "fins", "store", "terrace", "fitted"];
const AROUND = ["flats", "towers", "tower", "render", "panels", "strips", "fins"], GREEN = 938; // those with windows on every side, and how far east the greens are
/** The roof of a photographed house: along the street, or with its gable to it. */
function turned(measure, ring, k, own, house) {
  const [ax, ay] = ring[k], [bx, by] = ring[(k + 1) % ring.length], l = Math.hypot(bx - ax, by - ay), along = [(bx - ax) / l, (by - ay) / l], roof = measure(own.gable ? [along[1], -along[0]] : along), [, , t0, t1] = roof.box;
  return { ...roof, tm: (t0 + t1) / 2, ridge: own.ridge ?? house.h, eave: own.eave ?? house.h * (own.gable ? 0.76 : 0.79) };
}
export const UNIT = 5.6; // metres of shopfront to a shop

/** Fronts are printed on flat walls: brick, sashes, doors, shopfronts and, as the light goes, lamps behind the glass. */
const HEAD = /* glsl */ `
uniform vec3 uSigns[7];
varying vec4 vLook; // the colour of the sign, and which of STYLES the front is
float slot(vec2 p, vec2 lo, vec2 hi) { vec2 w = max(fwidth(p), 0.004) * 0.7; vec2 s = smoothstep(lo - w, lo + w, p) * (1.0 - smoothstep(hi - w, hi + w, p)); return s.x * s.y; }
/** A window with a round head: half_ its width, from the sill to where the curve starts. */
float arched(vec2 p, float half_, float sill, float spring) { return max(slot(p, vec2(-half_, sill), vec2(half_, spring)), step(spring, p.y) * (1.0 - smoothstep(half_ - 0.01, half_ + 0.01, length(p - vec2(0.0, spring))))); }`;
const FRONTS = /* glsl */ `
  // A pane that is drawn by itself, with somebody in behind it.
  if (vWall.w >= 6.0) lamp = vec4(1.0, 0.86, 0.52, smoothstep(0.0, 0.3, uDusk) * mix(0.12, 0.86, dim));
  else if (vWall.w >= 1.0) {
    float kind = floor(vWall.w + 0.001), own = fract(vWall.w), along = vWall.x, len = abs(vWall.y), eave = vWall.z, up = vWorld.y - vBase;
    vec3 trim = vec3(0.96, 0.92, 0.82), pane = vec3(0.45, 0.53, 0.58), warm = mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.90, 0.66), own);
    float style = floor(vLook.a * 255.0 + 0.5);
    float near = 1.0 - smoothstep(14.0, 38.0, d), far = 1.0 - smoothstep(260.0, 520.0, d);
    vec3 before = paper;
    float glass = 0.0, lit = 0.0, wares = 0.0;
    if (kind < 3.0 || kind == 5.0) {
      vec2 brick = vec2(along / 0.24, up / 0.085);
      brick.x += 0.5 * mod(floor(brick.y), 2.0);
      float r = hash21(floor(brick) + own * 90.0);
      near *= style > 0.5 && dot(before, vec3(0.333)) > 0.76 ? 0.0 : 1.0; // paint hides the bricks
      paper *= 1.0 - near * (0.17 * step(0.78, r) - 0.07 * step(r, 0.1));
      near = 1.0 - smoothstep(14.0, 38.0, d);
      paper *= 1.0 - 0.1 * smoothstep(0.45, 0.6, noise2(vec2(along * 0.35, up * 0.22) + own * 50.0));
    }
    float shop = kind == 2.0 ? 1.0 : 0.0, floor0 = shop > 0.0 ? 3.75 : 0.0;
    if (kind == 5.0) {
    } else if (style > 3.5 && style != 13.0) {
      vec3 dark = vec3(0.27, 0.27, 0.29), rail = vec3(0.36, 0.31, 0.29);
      if (style == 4.0) {
        // Flats of yellow brick on a stone ground floor: windows in dark upright strips, and balconies let into the wall.
        float unit = len / max(1.0, floor(len / 8.6 + 0.5)), u = mod(along, unit) / unit * 8.6, y = up - 3.9, st = y / 2.85, v = fract(st) * 2.85, in0 = step(0.0, y) * step(st, floor((eave - 3.9) / 2.85)) * step(6.0, len);
        float w = max(slot(vec2(u, 1.0), vec2(0.5, 0.0), vec2(1.75, 2.0)), slot(vec2(u, 1.0), vec2(6.5, 0.0), vec2(7.75, 2.0))) * in0 * step(0.3, y), b = slot(vec2(u, v), vec2(2.5, 0.12), vec2(5.75, 2.62)) * in0;
        paper = mix(paper, rail, max(w, b));
        glass = max(w * slot(vec2(0.0, v), vec2(-1.0, 0.75), vec2(1.0, 2.75)) * (1.0 - near * (1.0 - step(0.05, abs(fract(u - 0.12) - 0.5)))), b * slot(vec2(u, v), vec2(3.0, 0.12), vec2(5.3, 2.35)) * (1.0 - near * step(abs(u - 4.15), 0.06)));
        // The railing of a balcony, and here and there a plant that has got away from somebody.
        float guard = b * step(v, 1.15), green = step(0.86, hash21(vec2(floor(along / unit), floor(st)) + own * 13.0));
        paper = mix(paper, mix(rail * 0.8, vec3(0.42, 0.52, 0.32), green), guard * max(green * step(0.3, noise2(vec2(along, up) * 7.0)), max(step(1.05, v), mix(0.4, step(0.6, fract(along / 0.12)), near))));
        glass *= 1.0 - guard * mix(0.55, 0.3 + 0.7 * green, near);
        if (y < 0.0) { paper = vec3(0.90, 0.86, 0.78) * (1.0 - 0.06 * near * step(0.96, max(fract(along / 1.2), fract(up / 0.6)))); vec2 q = vec2(mod(along, 7.0), up); float shopfront = slot(q, vec2(0.5, 0.35), vec2(6.4, 3.05)) * step(6.0, len); paper = mix(paper, dark, shopfront); float g = shopfront * slot(vec2(mod(along, 1.18), up), vec2(0.06, 0.45), vec2(1.12, 2.95)); paper = mix(paper, vec3(0.70, 0.83, 0.77), g); }
        lit = step(hash21(vec2(floor(along / unit * 3.0), floor(st)) + own * 57.0), uAwake * 0.7);
      } else if (style == 5.0) {
        // White at one end with long dark windows, then towers of brown brick with balconies in between.
        float y = up - 4.0, st = y / 3.0, v = fract(st) * 3.0, level = floor(st), in0 = step(0.0, y) * step(level, 3.5) * step(14.0, len), white = step(along, 6.2) + step(len, 14.0);
        paper = mix(paper, vec3(0.92, 0.92, 0.90), min(1.0, white) * step(0.0, y));
        float odd = mod(level, 2.0), ribbon = slot(vec2(along, v), vec2(odd > 0.5 ? 0.5 : 0.9, 0.95), vec2(odd > 0.5 ? 5.4 : 4.6, 2.05)) * in0;
        paper = mix(paper, mix(dark, vec3(0.60, 0.52, 0.62), step(0.5, hash21(vec2(floor(along / 1.1), level) + 3.0)) * step(2.4, along)), ribbon);
        glass = ribbon * step(hash21(vec2(floor(along / 1.1), level) + 3.0), 0.55);
        float x = along - 6.2, unit = 9.3, u = mod(x, unit), gap = step(0.0, x) * step(u, 2.6) * in0, win = slot(vec2(u, v), vec2(5.0, 0.35), vec2(7.0, 2.5)) * step(0.0, x) * in0;
        paper = mix(paper, vec3(0.47, 0.50, 0.53), gap);
        paper = mix(paper, vec3(0.62, 0.70, 0.74), gap * max(step(v, 0.3), 0.6 * step(v, 1.25)));
        paper = mix(paper, vec3(0.93), win);
        glass = max(glass, max(win * slot(vec2(u, v), vec2(5.08, 0.45), vec2(6.92, 2.42)) * (1.0 - near * step(abs(u - 6.0), 0.05)), gap * slot(vec2(u, v), vec2(0.4, 1.25), vec2(2.2, 2.4))));
        paper = mix(paper, vec3(0.63, 0.54, 0.66), slot(vec2(u, v), vec2(4.9, 0.1), vec2(7.1, 0.36)) * step(0.0, x) * in0);
        if (y < 0.0) { paper = mix(before, vLook.rgb, slot(vec2(along, up), vec2(0.2, 3.0), vec2(len - 0.2, 3.65))); vec2 q = vec2(mod(along, 4.2), up); float g = slot(q, vec2(0.3, 0.3), vec2(3.9, 2.85)) * step(14.0, len); paper = mix(paper, dark, g); glass = g * (1.0 - near * step(abs(fract(along / 1.05) - 0.5), 0.04)); }
        lit = y < 0.0 ? 0.8 : step(hash21(vec2(floor(along / 2.3), level) + own * 57.0), uAwake * 0.7);
      } else if (style == 12.0) {
        // White render with windows of two sizes where they are wanted, over a foot of coloured glass.
        float y = up - 4.1, st = y / 2.95, v = fract(st) * 2.95, level = floor(st), unit = len / max(1.0, floor(len / 3.4 + 0.5)), h = hash21(vec2(floor(along / unit), level) + 5.0 + floor(len)), u = mod(along, unit) - unit * 0.5, in0 = step(0.0, y) * step(level + 1.0, (eave - 4.0) / 2.95) * step(3.0, len), small = step(h, 0.34);
        paper *= 1.0 - 0.07 * near * smoothstep(0.5, 0.7, noise2(vec2(along * 1.6, up * 0.35)));
        float win = mix(slot(vec2(u, v), vec2(-0.95, 0.75), vec2(0.95, 2.35)), slot(vec2(u, v), vec2(-0.75, 1.0), vec2(0.05, 1.85)), small) * in0 * step(h, 0.9);
        paper = mix(paper, vec3(0.52, 0.56, 0.58), win);
        glass = mix(slot(vec2(u, v), vec2(-0.87, 0.83), vec2(0.87, 2.27)) * (1.0 - near * max(step(abs(u - 0.4), 0.05), step(0.4, u) * step(abs(v - 1.9), 0.04))), slot(vec2(u, v), vec2(-0.67, 1.08), vec2(-0.03, 1.77)), small) * win;
        if (y < 0.0 && len > 3.0) {
          float at = along / 2.7, r = hash21(vec2(floor(at) * 3.0 + 1.0, floor(len))); vec3 sheet = r < 0.3 ? vec3(0.78, 0.17, 0.12) : r < 0.6 ? vec3(0.88, 0.43, 0.13) : r < 0.8 ? vec3(0.52, 0.29, 0.13) : vec3(0.42, 0.66, 0.16);
          sheet = mix(sheet, vec3(0.9), 0.22 * smoothstep(0.52, 0.6, noise2(vec2(along * 0.5 + up * 0.5, up * 0.4))));
          paper = mix(vec3(0.34, 0.33, 0.33), sheet, step(0.25, up) * step(up, 3.9) * (1.0 - step(abs(fract(at) - 0.5), 0.5) * step(0.49, abs(fract(at) - 0.5))));
        }
        lit = step(hash21(vec2(floor(along / unit), level) + own * 57.0), uAwake * 0.7);
      } else if (style == 16.0) {
        // Flats of the sixties: white boxes two storeys high that step in and out, a dark floor under them, and rough concrete at the ends.
        float y = up - 5.6, st = y / 2.7, v = fract(st) * 2.7, level = floor(st), unit = len / max(1.0, floor(len / 3.6 + 0.5)), col = floor(along / unit), u = mod(along, unit) - unit * 0.5, wide = step(16.0, len), in0 = step(0.0, y) * step(level + 1.0, (eave - 5.4) / 2.7);
        vec3 rough = vec3(0.60, 0.575, 0.52) * (1.0 - 0.10 * smoothstep(0.35, 0.7, noise2(vec2(along * 1.1, up * 0.18) + own * 9.0)));
        float shift = mod(level + mod(col, 2.0) * 2.0, 3.0), seam = max(step(shift, 0.5) * step(v, 0.26), step(unit * 0.5 - 0.09, abs(u)) * step(0.5, mod(col, 2.0) + step(1.5, shift)));
        paper = mix(paper * (1.0 - 0.06 * near * step(v, 0.05)), vec3(0.19, 0.18, 0.17), seam * in0);
        float win = slot(vec2(abs(u), v), vec2(0.08, 1.0), vec2(1.28, 2.32)) * in0;
        paper = mix(paper, vec3(0.70, 0.71, 0.70), win);
        glass = slot(vec2(abs(u), v), vec2(0.14, 1.06), vec2(1.22, 2.26)) * in0 * (1.0 - near * step(abs(abs(u) - 0.86), 0.03));
        paper = mix(paper, y < -1.8 ? rough * 0.72 : vec3(0.21, 0.19, 0.18), step(y, 0.0)); paper = mix(paper, rough * 1.02, step(eave - 0.7, up));
        // The ends have a slot of windows up the middle, and the lines where one pouring met the next.
        float slit = slot(vec2(along - len * 0.5, v), vec2(-0.7, 0.55), vec2(0.7, 2.5)) * step(1.0, y) * step(up, eave - 2.5) * step(7.0, len);
        paper = mix(rough * (1.0 - 0.13 * step(v, 0.07) - 0.05 * near * step(0.88, fract(along / 0.62))), paper, wide); paper = mix(paper, vec3(0.24), slit * (1.0 - wide));
        glass = mix(slit * step(0.62, v), glass, wide);
        lit = step(hash21(vec2(floor(along / unit * 2.0), level) + own * 57.0), uAwake * 0.62);
      } else if (style == 17.0) {
        // A tower in two browns: windows in a dark wall on the long sides, and pale brick with two thin rows of them on the short.
        float st = (up - 11.4) / 2.72, v = fract(st) * 2.72, level = floor(st), wide = step(20.0, len), in0 = step(0.0, st) * step(level + 1.0, (eave - 11.6) / 2.72), unit = len / 6.0, u = mod(along, unit) - unit * 0.5, odd = mod(floor(along / unit), 2.0);
        vec3 deep = vec3(0.37, 0.30, 0.25);
        paper = mix(paper * (1.0 - 0.10 * step(v, 0.14)), mix(deep, paper * 0.86, step(0.5, odd) * step(1.45, abs(u))), wide);
        float win = wide > 0.5 ? slot(vec2(abs(u), v), vec2(0.0, 0.75), vec2(mix(1.35, 0.95, odd), 2.3)) : max(slot(vec2(along - len * 0.30, v), vec2(-0.6, 1.0), vec2(0.6, 2.25)), slot(vec2(along - len * 0.52, v), vec2(-0.45, 1.0), vec2(0.45, 2.25)));
        paper = mix(paper, vec3(0.90, 0.89, 0.86), win * in0);
        glass = win * in0 * (wide > 0.5 ? slot(vec2(mod(abs(u), 0.92), v), vec2(0.07, 0.83), vec2(0.87, 2.22)) : slot(vec2(0.0, v), vec2(-1.0, 1.08), vec2(1.0, 2.17)));
        lit = step(hash21(vec2(floor(along / unit), level) + own * 57.0), uAwake * 0.62);
      } else if (style == 18.0) {
        // Offices behind thin white uprights, with grey panels under the windows.
        float st = up / 3.5, v = fract(st) * 3.5, u = mod(along, 1.6), in0 = step(3.0, len) * step(up, eave - 0.5), rib = step(u, 0.2);
        paper = mix(paper, vec3(0.50, 0.53, 0.54), in0 * (1.0 - rib) * step(v, 1.05) * step(0.3, v));
        glass = in0 * slot(vec2(u, v), vec2(0.24, 1.1), vec2(1.56, 3.1)) * step(0.5, st + 0.5);
        lit = step(hash21(vec2(floor(along / 4.8), floor(st)) + own * 57.0), uAwake * 0.7);
      } else if (style == 19.0) {
        // A shed with a front to it: brick piers, grey boards between them and a band of its colour along the top.
        float unit = len / max(1.0, floor(len / 6.0 + 0.5)), u = abs(mod(along, unit) - unit * 0.5);
        float board = step(u, unit * 0.5 - 0.42) * step(0.5, up);
        paper = mix(paper, vec3(0.80, 0.82, 0.82) * (1.0 - 0.10 * near * step(0.92, fract(along / 0.4))), board);
        paper = mix(paper, vLook.rgb, step(eave - 0.75, up));
        glass = board * slot(vec2(u, up), vec2(-1.0, 2.5), vec2(unit * 0.5 - 0.6, 3.4)) * (1.0 - near * step(abs(fract(along / 1.3) - 0.5), 0.03));
        lit = uDusk;
      } else if (style == 6.0) {
        // An office of the sixties in three parts between white piers: runs of window, and dark blue wherever there is none.
        float u = along / len, wide = step(12.0, len), run = 0.0, light = 1.0, blue = 0.0;
        // Each window as its ends along the front and its sill; the upper two floors, then the ground.
        vec3 list[10] = vec3[10](vec3(0.03, 0.235, 7.0), vec3(0.268, 0.472, 7.0), vec3(0.6, 0.772, 7.0), vec3(0.797, 0.972, 7.0), vec3(0.03, 0.235, 4.35), vec3(0.268, 0.456, 4.35), vec3(0.6, 0.772, 4.35), vec3(0.797, 0.972, 4.35), vec3(0.05, 0.2, 0.9), vec3(0.32, 0.46, 0.9));
        blue = wide * max(slot(vec2(u, up), vec2(0.268, 3.7), vec2(0.772, 8.4)), max(step(u, 0.247) * step(0.018, u), step(0.79, u) * step(u, 0.978)) * max(slot(vec2(1.0, up), vec2(0.0, 5.85), vec2(2.0, 7.0)), slot(vec2(1.0, up), vec2(0.0, 3.7), vec2(2.0, 4.25))));
        paper = mix(paper, vec3(0.13, 0.20, 0.42), blue);
        for (int i = 0; i < 10; i++) {
          vec3 q = list[i]; float tall = i < 8 ? 1.42 : 1.75, w = slot(vec2(along, up), vec2(q.x * len, q.z), vec2(q.y * len, q.z + tall)) * wide;
          if (w > 0.0) { float each = (q.y - q.x) * len / max(2.0, floor((q.y - q.x) * len / 1.05 + 0.5)), k = mod(along - q.x * len, each); run = w; light = slot(vec2(k, up), vec2(0.06, q.z + 0.07), vec2(each - 0.06, q.z + tall - 0.07)) * (1.0 - near * step(abs(up - q.z - tall * 0.68), 0.03) * step(0.5, hash21(vec2(float(i), floor((along - q.x * len) / each))))); paper = mix(paper, vec3(0.97), w); }
        }
        // The door under the sign, a wide window with blinds in a grey frame, and two white doors with a round light.
        float door = slot(vec2(u, up), vec2(0.63, 0.0), vec2(0.75, 2.85)) * wide, shop = slot(vec2(u, up), vec2(0.815, 0.35), vec2(0.94, 2.9)) * wide;
        paper = mix(paper, vec3(0.36, 0.38, 0.40), max(door, shop));
        float side = max(slot(vec2(u, up), vec2(0.485, 0.0), vec2(0.525, 2.3)), slot(vec2(u, up), vec2(0.575, 0.0), vec2(0.615, 2.3))) * wide;
        paper = mix(paper, vec3(0.86, 0.88, 0.88), side); paper = mix(paper, vec3(0.13, 0.20, 0.42), side * (1.0 - smoothstep(0.24, 0.26, length(vec2(min(abs(u - 0.505), abs(u - 0.595)) * len, up - 1.55)))));
        glass = max(run * light, max(door * slot(vec2(mod(along - 0.63 * len, 0.12 * len / 3.0), up), vec2(0.05, 0.06), vec2(0.04 * len - 0.05, 2.75)), shop * slot(vec2(mod(along - 0.815 * len, 0.125 * len / 3.0), up), vec2(0.04, 0.42), vec2(0.125 * len / 3.0 - 0.04, 2.82))));
        pane = mix(vec3(0.76, 0.83, 0.81), vec3(0.86, 0.88, 0.85), step(0.5, hash21(vec2(floor(along / 1.05), floor(up / 2.7)))));
        pane = mix(pane, vec3(0.30, 0.31, 0.32), door);
        paper = mix(paper, vec3(0.66, 0.36, 0.27) * (1.0 - 0.15 * near * step(0.8, hash21(floor(vec2(along / 0.24, up / 0.085))))), step(len - 0.45 - 0.2 * step(0.5, fract(up / 0.6)), along) * step(4.0, len));
        lit = step(hash21(vec2(floor(along / 5.0), floor(up / 2.8)) + own * 57.0), uAwake * 0.8);
      } else if (style == 7.0) {
        // A car showroom clad in black boards, lit from inside whatever the hour.
        paper *= 1.0 - 0.25 * near * step(0.88, fract(up / 0.22));
        float u = along / len, g = slot(vec2(u, up), vec2(0.08, 0.2), vec2(0.8, 3.1)) * step(0.05, abs(fract(u * 6.0) - 0.0)), shut = slot(vec2(u, up), vec2(0.835, 0.0), vec2(0.985, 2.5));
        // Strip lights in rows, further back than the glass.
        float tube = g * slot(vec2(fract(along / 1.3 + up * 0.7), fract(up / 0.5)), vec2(0.15, 0.4), vec2(0.8, 0.56)) * step(1.7, up);
        paper = mix(paper, vec3(0.62, 0.64, 0.65) * (1.0 - 0.18 * near * step(0.6, fract(up / 0.11))), shut);
        glass = g; pane = mix(mix(vec3(0.30, 0.32, 0.31), vec3(0.52, 0.47, 0.34), smoothstep(0.0, 2.2, up)), vec3(1.0, 0.95, 0.76), tube); lit = 1.0; warm = vec3(1.0, 0.95, 0.78);
      } else if (style == 8.0) {
        // A small theatre in brown brick, with wide metal windows under white lintels.
        float third = len / 3.0, u = mod(along, third) - third * 0.5, v = up > 2.9 ? up - 2.9 : up, wide = step(len, 11.0), door = step(abs(along - len * 0.5), third * 0.5) * step(up, 2.9);
        float win = slot(vec2(u, v), vec2(-1.1, 0.95), vec2(1.1, 2.15)) * wide * (1.0 - door) * step(up, 5.6);
        paper = mix(paper, trim, slot(vec2(u, v), vec2(-1.2, 0.85), vec2(1.2, 2.45)) * wide * (1.0 - door) * step(up, 5.6));
        glass = win * (1.0 - near * step(abs(abs(u) - 0.4), 0.03));
        paper = mix(paper, vec3(0.20), slot(vec2(u, up), vec2(-0.75, 0.0), vec2(0.75, 2.3)) * door * wide);
        paper = mix(paper, vec3(0.93), slot(vec2(along - len * 0.5, up), vec2(-2.6, 2.6), vec2(2.6, 3.5)) * wide);
        paper = mix(paper, vec3(0.25, 0.26, 0.28), slot(vec2(along - len * 0.5, up), vec2(-2.5, 2.68), vec2(2.5, 3.42)) * wide);
        paper = mix(paper, vec3(0.85, 0.42, 0.28), slot(vec2(along - len * 0.5, up), vec2(-2.5, 2.68), vec2(-1.7, 3.42)) * wide);
        lit = uDusk;
      } else if (style == 9.0) {
        // A church of the nineties in yellow brick: two flat pillars of stone, and a tall window with a round head in the middle.
        float front = step(9.0, len) * step(len, 9.9), x = along - len * 0.5, u = abs(x) < 2.6 ? abs(abs(x) - 1.85) : abs(abs(x) - 3.95), v = mod(up - 0.6, 2.9), level = floor((up - 0.6) / 2.9);
        paper = mix(paper, vec3(0.90, 0.84, 0.72), front * slot(vec2(abs(x), up), vec2(2.85, -1.0), vec2(3.2, eave + 2.0)));
        float win = slot(vec2(u, v), vec2(-1.0, 0.35), vec2(0.5, 1.95 - 0.3 * step(1.5, level))) * step(up, 9.8) * front * step(1.1, abs(x)), tallest = arched(vec2(x, up), 0.85, 3.9, 9.9) * front, gap = slot(vec2(x, up), vec2(-1.0, 6.45), vec2(1.0, 7.05));
        paper = mix(paper, trim, max(slot(vec2(u, v), vec2(-1.0, 0.25), vec2(0.6, 2.2 - 0.3 * step(1.5, level))) * step(up, 9.8) * front * step(1.1, abs(x)), arched(vec2(x, up), 1.0, 3.8, 9.9) * front * (1.0 - gap)));
        glass = max(win, tallest * (1.0 - gap) * step(0.09, abs(up - 9.0)) * step(0.04, abs(up - 8.0))) * (1.0 - near * step(abs(abs(x) - 1.85), 0.03));
        float door = slot(vec2(x, up), vec2(-0.85, 0.0), vec2(0.85, 2.6)) * front; paper = mix(paper, trim, door); glass = max(glass, door * slot(vec2(abs(x), up), vec2(0.08, 0.2), vec2(0.75, 2.45)));
        paper = mix(paper, vec3(0.95, 0.94, 0.91), slot(vec2(x, up), vec2(-1.9, 2.75), vec2(1.9, 3.65)) * front); glass *= 1.0 - slot(vec2(x, up), vec2(-1.9, 2.75), vec2(1.9, 3.65));
        lit = uDusk * 0.6;
      } else if (style == 14.0) {
        // Red brick between two wars: white sashes of small panes, three to a wing on each floor and pairs beside the door.
        float x = along - len * 0.5, wing = step(abs(len - ${SASHES.wing.toFixed(1)}), 0.3), middle = step(abs(len - ${SASHES.middle.toFixed(1)}), 0.3), upper = step(3.7, up), lo = upper > 0.5 ? 4.3 : 1.15, hi = upper > 0.5 ? 5.75 : 3.0, half_ = 0.52, at = 0.0;
        if (middle > 0.5) { at = abs(x) < 1.0 ? 0.0 : sign(x) * (abs(x) < 2.25 ? 1.72 : 2.75); half_ = at == 0.0 ? 0.5 : 0.29; }
        else at = clamp(floor(x / 1.5 + 0.5), -1.0, 1.0) * 1.5;
        float on = wing + middle; if (len > 7.0) { at = x > 0.0 ? 2.6 : -2.6; on = 1.0; }
        if (middle > 0.5 && at == 0.0 && upper < 0.5) on = 0.0;
        vec2 q = vec2(x - at, up); vec3 rubbed = vec3(0.66, 0.36, 0.27), stone = vec3(0.90, 0.87, 0.80);
        paper = mix(paper, rubbed, on * slot(q, vec2(-half_ - 0.12, hi), vec2(half_ + 0.12, hi + 0.3)) * step(up, hi + 0.3));
        paper = mix(paper, stone, on * max((1.0 - upper) * slot(q, vec2(-0.1 - 0.12 * (up - hi), hi), vec2(0.1 + 0.12 * (up - hi), hi + 0.4)), slot(q, vec2(-half_ - 0.12, lo - 0.14), vec2(half_ + 0.12, lo))));
        float frame = on * slot(q, vec2(-half_, lo), vec2(half_, hi)), light = on * slot(q, vec2(-half_ + 0.09, lo + 0.09), vec2(half_ - 0.09, hi - 0.09));
        float cols = half_ > 0.4 ? 3.0 : 2.0; vec2 pane2 = vec2((q.x + half_ - 0.09) / (2.0 * half_ - 0.18) * cols, (up - lo - 0.09) / (hi - lo - 0.18) * 4.0), bar = abs(fract(pane2) - 0.5);
        // Round lamps by the outer windows of each wing.
        paper = mix(paper, vec3(0.94), wing * step(length(vec2(abs(x) - 2.42, up - 3.2)), 0.14));
        paper = mix(paper, vec3(0.97), frame);
        glass = light * (1.0 - near * max(step(0.45, bar.x), step(0.46, bar.y))) * (1.0 - step(abs(up - (lo + hi) * 0.5), 0.035));
        // Net curtains, and a dark room over them.
        // From across the road the bars are a paleness over the glass.
        pane = mix(mix(vec3(0.42, 0.45, 0.46), vec3(0.80, 0.80, 0.76), step(hash21(vec2(floor(along / 1.5), upper) + 4.0), 0.72) * step(up, hi - 0.35)), vec3(0.93), 0.45 * (1.0 - near));
        lit = step(hash21(vec2(floor(along / 1.5), upper) + own * 57.0), uAwake * 0.6);
      } else if (style == 20.0) {
        // A painted terrace over shops: a pair of windows and one by itself, round-headed in white mouldings on the first floor and plain over them.
        float x = along / len, pair = step(x, 0.6), u = pair > 0.5 ? abs(along - len * 0.38) - 0.56 : along - len * 0.8, upper = step(8.3, up);
        vec2 q = vec2(u, up);
        paper = mix(paper, paper * 0.86, max(slot(q, vec2(-9.0, 8.32), vec2(9.0, 8.42)), slot(q, vec2(-0.6, 5.94), vec2(0.6, 6.06))));
        float mould = (1.0 - upper) * max(arched(q, 0.55, 6.1, 7.5), max(slot(q, vec2(-0.62, 7.36), vec2(0.62, 7.52)), slot(q, vec2(-0.07, 7.9), vec2(0.07, 8.2))));
        paper = mix(paper, vec3(0.94, 0.94, 0.92), max(mould, upper * max(slot(q, vec2(-0.4, 8.86), vec2(0.4, 10.4)), slot(q, vec2(-0.52, 10.0), vec2(0.52, 10.52)))));
        glass = mix(arched(q, 0.33, 6.16, 7.45), slot(q, vec2(-0.33, 8.94), vec2(0.33, 10.3)), upper) * (1.0 - step(abs(up - mix(6.95, 9.62, upper)), 0.035));
        pane = mix(vec3(0.27, 0.30, 0.32), vec3(0.72, 0.73, 0.71), step(hash21(vec2(floor(x * 5.0), upper) + own * 31.0), 0.45));
        lit = step(hash21(vec2(pair, upper) + own * 57.0), uAwake * 0.6);
      } else if (style == 10.0) {
        // Council towers: red panels, white ribs and a stack of balconies.
        float u = mod(along, 6.4), v = fract(up / 2.75) * 2.75, rib = slot(vec2(u, 1.0), vec2(0.0, 0.0), vec2(0.8, 2.0)), stack = slot(vec2(u, 1.0), vec2(2.4, 0.0), vec2(4.8, 2.0));
        paper = mix(paper, vec3(0.91, 0.89, 0.85), max(rib, stack * step(v, 1.0)) * step(up, eave - 4.0));
        paper = mix(paper, vec3(0.91, 0.89, 0.85), step(eave - 4.0, up));
        glass = max(stack * step(1.1, v), slot(vec2(u, v), vec2(1.2, 1.0), vec2(2.1, 2.3))) * step(up, eave - 4.0);
        lit = step(hash21(vec2(floor(along / 2.1), floor(up / 2.75)) + own * 57.0), uAwake * 0.5);
      } else {
        // Almshouses: pairs of windows with round heads of orange brick, over and under.
        float bay = len / max(1.0, floor(len / 3.35 + 0.5)), u = abs(mod(along, bay) - bay * 0.5) - 0.62, v = up > 3.1 ? up - 3.1 : up, wide = step(9.0, len), spring = up > 3.1 ? 1.75 : 1.95;
        float head = arched(vec2(u, v), 0.62, spring - 0.12, spring) * wide * step(up, 6.2);
        paper = mix(paper, vec3(0.80, 0.42, 0.27), head * step(spring - 0.12, v));
        paper = mix(paper, trim, arched(vec2(u, v), 0.42, 0.75, spring) * wide * step(up, 6.2));
        glass = arched(vec2(u, v), 0.35, 0.85, spring) * wide * step(up, 6.2) * (1.0 - near * max(step(abs(u), 0.025), step(abs(v - 1.5), 0.03)));
        paper = mix(paper, vec3(0.80, 0.42, 0.27), 0.8 * wide * slot(vec2(1.0, up), vec2(0.0, 3.0), vec2(2.0, 3.16)));
        lit = step(hash21(vec2(floor(along / bay), step(3.1, up)) + own * 57.0), uAwake * 0.7);
      }
    } else if (kind == 3.0) {
      // Long bands of window, and the slab edge between them.
      float storey = up / 3.1, level = floor(storey), bay = along / 1.45;
      vec2 q = vec2(fract(bay) * 1.45, fract(storey) * 3.1);
      float in0 = step(level + 0.9, eave / 3.1) * step(0.5, along) * step(along, len - 0.5);
      glass = slot(q, vec2(0.07, 0.95), vec2(1.38, 2.5)) * in0;
      paper = mix(paper, trim, slot(q, vec2(-1.0, 0.8), vec2(9.0, 2.65)) * in0 * 0.55);
      paper = mix(paper, before * 0.86, slot(q, vec2(-1.0, -0.1), vec2(9.0, 0.22)) * step(0.5, level) * 0.7);
      lit = step(hash21(vec2(floor(bay / 3.0), level) + own * 70.0), uAwake * 0.62);
    } else if (kind == 4.0) {
      float bays = max(1.0, floor(len / 3.6)), bw = len / bays, x = (fract(along / bw) - 0.5) * bw, tall = min(eave - 1.2, 6.0);
      float arch = tall - x * x * 2.2;
      glass = slot(vec2(x, up), vec2(-0.55, 1.7), vec2(0.55, arch)) * step(3.5, len);
      paper = mix(paper, trim, slot(vec2(x, up), vec2(-0.75, 1.5), vec2(0.75, arch + 0.28)) * step(3.5, len) * 0.7);
      pane = mix(vec3(0.35, 0.45, 0.6), vec3(0.72, 0.36, 0.3), step(0.5, hash21(floor(vec2(x, up) * 4.0) + own)));
      lit = step(own, uAwake * 0.5);
    } else {
      float bays = style == 13.0 ? 1.0 : max(1.0, floor(len / (style > 0.5 ? 1.95 : shop > 0.0 ? 2.4 : 2.7))), bw = len / bays, bay = floor(along / bw), x = (along / bw - bay - 0.5) * bw;
      float storey = (up - floor0) / 2.95, level = floor(storey), y = fract(storey) * 2.95;
      float in0 = step(0.0, storey) * step(level * 2.95 + 2.45 + floor0, eave + 0.3) * step(2.0, len);
      float door = shop < 1.0 && level == 0.0 && bay == floor(own * bays) ? 1.0 : 0.0;
      vec2 q = vec2(x, y);
      if (door > 0.5) {
        paper = mix(paper, trim, slot(q, vec2(-0.72, -1.0), vec2(0.72, 2.45)) * in0);
        paper = mix(paper, uSigns[int(own * 6.99)] * 0.92, slot(q, vec2(-0.47, -1.0), vec2(0.47, 2.02)) * in0);
        glass = slot(q, vec2(-0.47, 2.1), vec2(0.47, 2.34)) * in0;
      } else {
        // Round heads on the top floor of the grander ones, and stone across the front of the plain red ones.
        float top = style == 2.0 ? step(eave + 0.3, (level + 2.0) * 2.95 + 2.45 + floor0) : 0.0;
        vec2 half_ = vec2(0.68, 0.5); float head = 2.38;
        if (style == 3.0) paper = mix(paper, trim, in0 * max(slot(q, vec2(-9.0, 0.6), vec2(9.0, 0.8)), slot(q, vec2(-9.0, 2.42), vec2(9.0, 2.66))));
        if (style == 2.0) { paper = mix(paper, vec3(0.74, 0.42, 0.30), 0.75 * slot(vec2(x, up), vec2(-9.0, eave - 0.75), vec2(9.0, eave - 0.45)) * step(2.0, len));
          paper = mix(paper, vec3(0.72, 0.40, 0.29), 0.6 * in0 * slot(vec2(x, y), vec2(-9.0, 2.0), vec2(9.0, 2.08)));
          // A stone head with a key in it, blocks where it springs from, and a sill on two brackets.
          head = top > 0.5 ? 1.92 + sqrt(max(0.0, 0.23 - x * x)) : 2.42 - 0.8 * x * x;
          float stone = max(max(slot(q, vec2(-0.8, 0.70), vec2(0.8, 0.84)), slot(q, vec2(-0.78, 1.94), vec2(0.78, 2.14))), slot(vec2(abs(x), y), vec2(0.48, 0.52), vec2(0.62, 0.72)));
          stone = max(stone, max(slot(q, vec2(-0.13, 2.4), vec2(0.13, 2.76)), top > 0.5 ? step(1.92, y) * step(length(vec2(x, y - 1.92)), 0.72) : slot(q, vec2(-0.68, 2.0), vec2(0.68, 2.66))));
          paper = mix(paper, vec3(0.94, 0.93, 0.89), in0 * max(stone, slot(q, vec2(-0.68, 0.78), vec2(0.68, 2.1))));
          paper = mix(paper, vec3(0.20, 0.21, 0.22), in0 * slot(q, vec2(-0.49, 0.86), vec2(0.49, head)));
        }
        else paper = mix(paper, trim, slot(q, vec2(-0.68, 0.78), vec2(0.68, 2.55)) * in0);
        glass = style == 2.0 ? slot(q, vec2(-0.43, 0.93), vec2(0.43, head - 0.06)) * in0 : slot(q, vec2(-0.5, 0.92), vec2(0.5, 2.38)) * in0;
        float bar = slot(q, vec2(-0.5, 1.61), vec2(0.5, 1.69)) + (style == 2.0 ? 0.0 : slot(q, vec2(-0.02, 0.92), vec2(0.02, 2.38)));
        glass *= 1.0 - bar * near;
        // Half a blind, in some.
        float r = hash21(vec2(bay, level) + own * 31.0);
        if (r > 0.6) { float blind = slot(q, vec2(style == 2.0 ? -0.43 : -0.5, 2.38 - r * 0.9), vec2(style == 2.0 ? 0.43 : 0.5, head - (style == 2.0 ? 0.06 : 0.0))) * in0; paper = mix(paper, vec3(0.93, 0.87, 0.74), blind); glass *= 1.0 - blind; }
      }
      lit = step(hash21(vec2(bay, level) + own * 57.0), uAwake * 0.7);
      if (shop > 0.0 && up < 3.75) {
        float units = max(1.0, floor(len / ${UNIT.toFixed(1)} + 0.5)), uw = len / units, unit = floor(along / uw), u = along - unit * uw, r = hash21(vec2(unit, 3.0) + own * 43.0), s = hash21(vec2(unit, 9.0) + own * 17.0);
        vec3 sign = style > 0.5 ? vLook.rgb : uSigns[int(r * 6.99)], ink2 = dot(sign, vec3(0.333)) > 0.68 ? vec3(0.2, 0.3, 0.4) : vec3(0.98, 0.94, 0.84);
        paper = mix(vec3(0.86, 0.80, 0.69), sign * 0.8, slot(vec2(u, up), vec2(0.28, 0.0), vec2(uw - 0.28, 3.0)));
        paper = mix(paper, sign, slot(vec2(u, up), vec2(0.18, 2.98), vec2(uw - 0.18, 3.68)));
        // A sign seen from a bench: the weight of words without the words.
        float wide = uw * (0.32 + 0.3 * s), lx = u - uw * 0.5 + wide * 0.5, cell = lx / 0.31, letter = hash21(vec2(floor(cell), unit) + own * 11.0);
        if (lx > 0.0 && lx < wide && letter > 0.14) paper = mix(paper, ink2, slot(vec2(fract(cell) * 0.31, up), vec2(0.04, 3.16), vec2(0.17 + 0.1 * letter, 3.4 + 0.12 * step(0.6, letter))));
        float dw = 1.0, dx = s > 0.5 ? 0.5 : uw - 0.5 - dw, inDoor = slot(vec2(u, up), vec2(dx, 0.05), vec2(dx + dw, 2.75));
        float bars = floor((uw - 0.9) / 1.35), mullion = abs(fract((u - 0.45) / ((uw - 0.9) / bars)) - 0.5);
        glass = slot(vec2(u, up), vec2(0.45, 0.55), vec2(uw - 0.45, 2.75)) * (1.0 - smoothstep(0.47, 0.49, mullion) * near);
        glass = max(glass * (1.0 - slot(vec2(u, up), vec2(dx - 0.08, 0.0), vec2(dx + dw + 0.08, 2.85))), inDoor * slot(vec2(u, up), vec2(dx + 0.12, 0.3), vec2(dx + dw - 0.12, 2.6)));
        // Things in the window, piled up from the sill.
        float shelf = 0.55 + 0.9 * hash21(vec2(floor(u / 0.34), unit) + own * 5.0);
        pane = mix(vec3(0.38, 0.46, 0.52), uSigns[int(hash21(vec2(floor(u / 0.34), unit + 7.0)) * 6.99)] * 0.75, step(up, shelf) * near);
        wares = step(up, shelf) * (1.0 - smoothstep(30.0, 60.0, d));
        warm = mix(vec3(1.0, 0.86, 0.55), vec3(0.93, 0.97, 0.9), step(0.6, s));
        lit = step(r * 0.8, uAwake * 1.5 + 0.05);
      }
    }
    paper = mix(before, paper, far);
    glass *= far;
    // The gutter stands out from the wall, and the ledge over a sign: a cut edge under them in the sun, which goes down the wall as it climbs, and a duller light all the same.
    float over = vWall.y < 0.0 ? eave - 0.1 - up : 99.0;
    if (shop > 0.0 && up < 3.7) over = min(over, 3.7 - up);
    if (over < 3.0 && over > 0.0) {
      float falls = min(0.27 * uSunDir.y / max(facing, 0.03), 0.8), w = max(fwidth(up), 0.004);
      ink = max(ink, 1.0 - smoothstep(falls - w, falls + w, over));
      paper *= 1.0 - 0.24 * (1.0 - smoothstep(0.0, 0.6, over));
    }
    // And its foot has the ground before it, and not the sky.
    paper *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.7, up));
    // The sky lies across the glass in one slant.
    float slant = step(0.62, fract((along + up * 0.8) * 0.21 + own));
    paper = mix(paper, pane * (1.0 + 0.2 * slant), glass);
    // What stands in a lit window is dark against it, and in full sun nobody can tell that a light is on.
    warm *= mix(1.0, 0.62 + 0.2 * hash21(floor(vec2(along / 0.34, 1.0))), wares);
    lamp = vec4(warm * (0.92 + 0.08 * slant), glass * lit * smoothstep(0.0, 0.3, uDusk) * mix(0.12, 0.95, dim));
  }`;

/** The town's buildings from their footprints: walls with a front printed on them, pitched roofs, parapets and pots. */
export function createHouses(world, plate, palette) {
  const position = [], normal = [], tint = [], base = [], wall = [], looks = [], pieces = [], NONE = [0, 0, 0, 0];
  const put = (p, n, colour, ground, w = NONE) => { position.push(...p); normal.push(...n); tint.push(colour.r, colour.g, colour.b); base.push(ground); wall.push(...w); looks.push(...look); };
  let look = NONE;
  const face = (points, n, colour, ground, walls) => { pieces.push(base.length); for (let i = 1; i + 1 < points.length; i++) for (const k of [0, i, i + 1]) put(points[k], n, colour, ground, walls?.[k]); };
  const flat = (points, colour, ground = 0, walls) => {
    const [a, b, c] = points, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    face(points, n.map((k) => k / l), colour, ground, walls);
  };
  const box = (cx, cy, z0, z1, a, half, colour) => {
    const [dx, dy] = a, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [cx + dx * s * half[0] - dy * t * half[1], cy + dy * s * half[0] + dx * t * half[1]]);
    c.forEach(([x, y], i) => { const [u, v] = c[(i + 1) % 4]; flat([[x, z0, -y], [u, z0, -v], [u, z1, -v], [x, z1, -y]], colour); });
    flat(c.map(([x, y]) => [x, z1, -y]), colour);
  };
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  /** What a photographed front has that is not flat: attic windows, chimneys, a storey set back, a raised middle, small gables. */
  function extras(own, ring, k, { eave, top, z, colour, roof, pitched, e0 }) {
    const [ax, ay] = ring[k], [bx, by] = ring[(k + 1) % ring.length], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, TRIM = palette.kerb, GLASS = new THREE.Color("#7d8f98"), DARK = new THREE.Color("#4c4f55");
    const on = (s, h, out = 0) => [ax + dx * s + dy * out, h, -(ay + dy * s - dx * out)], pane = (s, h, wide, high, out = 0.04) => { for (const [m, c, o] of [[0.11, TRIM, out], [0, GLASS, out + 0.02]]) flat([on(s - wide / 2 - m, h - m, o), on(s + wide / 2 + m, h - m, o), on(s + wide / 2 + m, h + high + m, o), on(s - wide / 2 - m, h + high + m, o)], c); flat([on(s - wide / 2, h + high / 2 - 0.03, out + 0.03), on(s + wide / 2, h + high / 2 - 0.03, out + 0.03), on(s + wide / 2, h + high / 2 + 0.03, out + 0.03), on(s - wide / 2, h + high / 2 + 0.03, out + 0.03)], TRIM); };
    /** A chimney across the ridge, with its pots in a row. */
    const chimney = (s, back, h, tall, pots, [a, b] = [0.36, 0.7]) => { const [x, , y] = on(s, 0, -back), brick = own.stack ? new THREE.Color(own.stack) : colour; box(x, -y, h - 1, h + tall, [dx, dy], [a, b], brick); box(x, -y, h + tall - 0.22, h + tall - 0.08, [dx, dy], [a + 0.07, b + 0.07], brick); for (let p = 0; p < pots; p++) { const [u, , v] = on(s, 0, -back + ((p + 0.5) / pots - 0.5) * 2 * (b - 0.08)); box(u, -v, h + tall, h + tall + 0.42, [dx, dy], [0.11, 0.11], palette.roof); } };
    if (own.gable) {
      const mid = l / 2, up = top - eave;
      pane(mid, eave + 0.35, 0.95, Math.min(1.35, up * 0.42));
      // The boards under the edge of the roof, dark against a painted wall.
      for (const s of [-1, 1]) flat([on(mid + s * (mid + 0.25), e0 - 0.36, 0.27), on(mid + s * (mid + 0.25), e0 - 0.1, 0.27), on(mid, top + 0.02, 0.27), on(mid, top - 0.26, 0.27)], DARK);
      for (let n = 0; n < (own.stacks ?? 0); n++) chimney(n ? 0.3 : l - 0.3, 5 + n * 3, eave + up * 0.35, 2.1, 4);
    } else if (own.style === "alms") {
      // Tall round shafts in a row on one foot, each with a band and a red pot.
      const shaft = (s, h0, h1, r0, r1, c) => { const ringAt = (r, h) => Array.from({ length: 9 }, (_, q) => { const t = (q / 8) * Math.PI * 2, [x, , y] = on(s + Math.cos(t) * r, 0, -4 + Math.sin(t) * r); return [x, h, y]; }), lo = ringAt(r0, h0), hi = ringAt(r1, h1); for (let q = 0; q < 8; q++) flat([lo[q + 1], lo[q], hi[q], hi[q + 1]], c); flat(hi.slice(0, 8).reverse(), c); };
      const DARKER = colour.clone().multiplyScalar(0.86), POT = new THREE.Color("#a5503c");
      for (const [m, many] of own.shafts) { const [x, , y] = on(m, 0, -4); box(x, -y, top - 1.2, top + 0.4, [dx, dy], [many * 0.34, 0.36], DARKER); for (let n = 0; n < many; n++) { const s = m + (n - (many - 1) / 2) * 0.7, h = top + 0.4; shaft(s, h, h + 2.05, 0.2, 0.16, DARKER); shaft(s, h + 2.05, h + 2.25, 0.25, 0.25, colour); shaft(s, h + 2.25, h + 2.8, 0.14, 0.17, POT); } }
      for (const s of own.gablets) {
        const w = 2.7, rise = 2.9, out = 0.35;
        flat([on(s - w, z - 1, out), on(s + w, z - 1, out), on(s + w, eave, out), on(s, eave + rise, out), on(s - w, eave, out)], colour);
        for (const m of [-1, 1]) { flat([on(s + m * w, z - 1, out), on(s + m * w, z - 1, 0), on(s + m * w, eave, 0), on(s + m * w, eave, out)], colour); flat([on(s, eave + rise + 0.1, out + 0.25), on(s + m * (w + 0.3), eave - 0.25, out + 0.25), on(s + m * (w + 0.3), eave - 0.25, 0), on(s, eave + rise + 0.1, -4)], new THREE.Color(own.roof)); }
        for (const [c, r, o] of [["#cc6b45", 0.44, 0.03], ["#6d5a4c", 0.28, 0.05]]) flat(Array.from({ length: 12 }, (_, q) => on(s + Math.cos((q * Math.PI) / 6) * r, eave + 1.05 + Math.sin((q * Math.PI) / 6) * r, out + o)), new THREE.Color(c));
        for (const h of [z + 0.85, z + 3.95]) for (const m of [-0.75, 0.75]) { flat([on(s + m - 0.55, h - 0.05, out + 0.02), on(s + m + 0.55, h - 0.05, out + 0.02), on(s + m + 0.55, h + 1.3, out + 0.02), on(s + m + 0.32, h + 1.65, out + 0.02), on(s + m - 0.32, h + 1.65, out + 0.02), on(s + m - 0.55, h + 1.3, out + 0.02)], new THREE.Color("#cc6b45")); pane(s + m, h, 0.62, 1.25, out + 0.03); }
      }
    } else if (pitched) for (let n = 0; n < (own.stacks ?? 0); n++) chimney(n ? 0.35 : l - 0.35, Math.abs(roof.box[3] - roof.box[2]) / 2, top, 1.1, 4);
    // A gable of white stone on the edge of the roof, over the middle of the front, with a window in it.
    // A white bay two storeys high, at each of these parts of the way along.
    for (const part of ["villa", "fitted"].includes(own.style) ? [] : own.bays ?? []) {
      const m = part * l, front = 0.75, half = 0.85, foot = 1.35, plan = [[m - foot, 0], [m - half, front], [m + half, front], [m + foot, 0]], tall = Math.min(eave - z - 0.25, 6.2);
      for (let k = 0; k < 3; k++) {
        const [[s0, o0], [s1, o1]] = [plan[k], plan[k + 1]], wide = Math.hypot(s1 - s0, o1 - o0), nx = (o1 - o0) / wide, ny = (s1 - s0) / wide, at = (t, h, d = 0) => on(s0 + (s1 - s0) * t - nx * d, z + h, o0 + (o1 - o0) * t + ny * d);
        flat([at(0, -0.4), at(1, -0.4), at(1, tall), at(0, tall)], TRIM);
        const lights = k === 1 ? 2 : 1;
        for (const up of [0.85, 3.75]) for (let q = 0; q < lights; q++) { const a = q / lights + 0.11 / wide, b = (q + 1) / lights - 0.11 / wide; flat([at(a, up, 0.02), at(b, up, 0.02), at(b, up + 1.65, 0.02), at(a, up + 1.65, 0.02)], GLASS); flat([at(a, up + 0.8, 0.03), at(b, up + 0.8, 0.03), at(b, up + 0.87, 0.03), at(a, up + 0.87, 0.03)], TRIM); }
      }
      flat(plan.map(([s, o]) => on(s, z + tall, o * 1.08)), new THREE.Color(own.roof ?? "#6f7580"));
    }
    if (own.gablet === "shaped") {
      // The same taller, with shoulders, and as wide as the house will have it.
      const s = l / 2, w = Math.min(1.75, l / 2 - 0.35), out = 0.06, foot = eave - 0.1, shape = [[1, 0], [1, 1.3], [0.93, 1.75], [0.7, 2.1], [0.64, 2.6], [0.42, 2.95], [0, 3.1]], edge = [...shape, ...shape.slice(0, -1).reverse().map(([u, v]) => [-u, v])];
      flat(edge.map(([u, v]) => on(s + u * w, foot + v, out)), colour);
      for (let k = 1; k + 2 < edge.length; k++) { const [[u0, v0], [u1, v1]] = [edge[k], edge[k + 1]], q = [on(s + u0 * w, foot + v0, out + 0.08), on(s + u0 * w, foot + v0, -2.6), on(s + u1 * w, foot + v1, -2.6), on(s + u1 * w, foot + v1, out + 0.08)]; flat(q, palette.kerb); flat([on(s + u0 * w, foot + v0 - 0.02, out + 0.06), on(s + u1 * w, foot + v1 - 0.02, out + 0.06), on(s + u1 * w * 0.93, foot + v1 - 0.2, out + 0.06), on(s + u0 * w * 0.93, foot + v0 - 0.2, out + 0.06)], TRIM); }
      for (const m of [-1, 1]) { const x = s + m * w, side = [on(x, foot, out), on(x, foot, -2.6), on(x, foot + 1.3, -2.6), on(x, foot + 1.3, out)]; flat(m > 0 ? side : side.reverse(), colour); }
      for (const m of [-1, 1]) pane(s + m * 0.42, foot + 0.35, 0.62, 1.2, out);
      flat([on(s - 1, foot + 1.68, out + 0.06), on(s + 1, foot + 1.68, out + 0.06), on(s, foot + 2.3, out + 0.06)], TRIM);
    } else if (own.gablet) {
      const s = l / 2, w = 0.95, out = 0.05, foot = eave - 0.15, up = eave + 1.05, tip = up + 0.75;
      flat([on(s - w, foot, out), on(s + w, foot, out), on(s + w, up, out), on(s - w, up, out)], colour); flat([on(s - w - 0.2, up, out + 0.12), on(s + w + 0.2, up, out + 0.12), on(s, tip, out + 0.12)], TRIM);
      for (const m of [-1, 1]) { const x = s + m * w, side = [on(x, foot, out), on(x, up, out), on(x, up, -2.4)]; flat(m > 0 ? side : side.reverse(), colour); const slope = [on(s, tip, out + 0.12), on(s + m * (w + 0.2), up, out + 0.12), on(s + m * (w + 0.2), up, -2.4), on(s, tip, -2.4)]; flat(m > 0 ? slope.reverse() : slope, new THREE.Color(own.roof)); }
      pane(s, eave + 0.05, 0.95, 0.75, out); box(...on(s, 0, 0.1).filter((_, q) => q !== 1).map((v, q) => (q ? -v : v)), tip - 0.05, tip + 0.4, [dx, dy], [0.06, 0.06], TRIM);
    }
    if (own.style === "villa") {
      const TRIM = new THREE.Color("#f1f0ea"), LEAD = new THREE.Color("#8d949c"), lay = (s0, o0, s1, o1) => { const w = Math.hypot(s1 - s0, o1 - o0), [m, q] = [(s1 - s0) / w, (o1 - o0) / w]; return { w, p: (u, h, e = 0) => on(s0 + m * u - q * e, h, o0 + q * u + m * e) }; };
      /** A sash with a white frame, `wide` across, in the middle of a flat wall that starts at `s0`. */
      const sash = ({ w, p }, wide, h0, h1, u = w / 2) => { const slab = (u0, u1, y0, y1, e, c) => flat([p(u0, y0, e), p(u1, y0, e), p(u1, y1, e), p(u0, y1, e)], c); slab(u - wide / 2, u + wide / 2, h0, h1, 0.03, TRIM); slab(u - wide / 2 + 0.09, u + wide / 2 - 0.09, h0 + 0.09, h1 - 0.08, 0.05, GLASS); slab(u - wide / 2, u + wide / 2, (h0 + h1) / 2 - 0.03, (h0 + h1) / 2 + 0.03, 0.065, TRIM); };
      const wall = lay(0, 0, l, 0), out = 0.8;
      for (const s of own.bays) {
        const w = 1.3, n = 0.68, sides = [[s - w, 0.0, s - n, out], [s - n, out, s + n, out], [s + n, out, s + w, 0.0]].map((q) => lay(...q)), roofed = eave - 0.02;
        sides.forEach((q, i) => { flat([q.p(0, z - 0.6), q.p(q.w, z - 0.6), q.p(q.w, roofed), q.p(0, roofed)], colour); flat([q.p(0, roofed - 0.22, 0.03), q.p(q.w, roofed - 0.22, 0.03), q.p(q.w, roofed, 0.03), q.p(0, roofed, 0.03)], TRIM); for (const [h0, h1] of [[0.95, 2.85], [3.95, 5.5]]) sash(q, i === 1 ? 0.98 : 0.58, z + h0, z + h1); });
        // Its own little roof, with lead on the edges.
        const peak = on(s, eave + 1.55, -1.1), rim = [[s - w - 0.1, -0.05], [s - n - 0.05, out + 0.12], [s + n + 0.05, out + 0.12], [s + w + 0.1, -0.05]].map(([u, o]) => on(u, roofed, o));
        for (let i = 0; i < 3; i++) flat([rim[i], rim[i + 1], peak], new THREE.Color(own.roof));
        for (const p of rim.slice(1, 3)) flat([[p[0], p[1] + 0.02, p[2] - 0.07], [p[0], p[1] + 0.02, p[2] + 0.07], [peak[0], peak[1] + 0.04, peak[2] + 0.07], [peak[0], peak[1] + 0.04, peak[2] - 0.07]], LEAD);
      }
      for (const [s, wide, h0, h1] of own.sashes) sash(wall, wide, z + h0, z + h1, s);
      for (const s of own.doors) { flat([on(s - 0.62, z, 0.03), on(s + 0.62, z, 0.03), on(s + 0.62, z + 2.95, 0.03), on(s - 0.62, z + 2.95, 0.03)], TRIM); flat([on(s - 0.5, z, 0.05), on(s + 0.5, z, 0.05), on(s + 0.5, z + 2.1, 0.05), on(s - 0.5, z + 2.1, 0.05)], colour.clone().multiplyScalar(0.7)); flat([on(s - 0.5, z + 2.2, 0.05), on(s + 0.5, z + 2.2, 0.05), on(s + 0.5, z + 2.83, 0.05), on(s - 0.5, z + 2.83, 0.05)], GLASS); }
      if (own.attic) { const at = on(own.attic, 0, -1.9); box(at[0], -at[2], eave + 0.5, eave + 2.35, [dx, dy], [0.7, 1.1], TRIM); pane(own.attic, eave + 0.95, 0.95, 1.1, -0.78); }
      // The wall between the two of them comes up through the tiles.
      if (own.party) { const half = (roof.box[3] - roof.box[2]) / 2; for (const m of [-0.14, 0.14]) flat([on(own.party + m, eave - 0.1, 0.1), on(own.party + m, eave + 0.22, 0.1), on(own.party + m, top + 0.22, -half), on(own.party + m, top - 0.1, -half)], new THREE.Color("#7a6457")); flat([on(own.party - 0.14, eave + 0.22, 0.1), on(own.party + 0.14, eave + 0.22, 0.1), on(own.party + 0.14, top + 0.22, -half), on(own.party - 0.14, top + 0.22, -half)], new THREE.Color("#8a7365")); }
    }
    if (own.style === "fitted") {
      // Everything on this front was measured: metres from its left and over the pavement.
      const LAMP = Array(9).fill([0, 0, 0, 6.5]), slab = (s0, s1, h0, h1, o, paint, walls) => flat([on(s0, z + h0, o), on(s1, z + h0, o), on(s1, z + h1, o), on(s0, z + h1, o)], paint, 0, walls), solid = (s0, s1, h0, h1, o, paint) => { const [x, , y] = on((s0 + s1) / 2, 0, o / 2); box(x, -y, z + h0, z + h1, [dx, dy], [(s1 - s0) / 2, o / 2], paint); };
      for (const [s0, s1, h0, h1, hex, o = 0.03] of own.panels ?? []) slab(s0, s1, h0, h1, o, new THREE.Color(hex));
      for (const { at: many, wide, from, to, lights = 1, arch, cill = 1, cross, on: hex, behind, out = 0.05, rail } of own.wins ?? []) for (const s of many) {
        const FRAME = hex ? new THREE.Color(hex) : TRIM, PANE = behind ? new THREE.Color(behind) : GLASS, s0 = s - wide / 2, home = !behind && hash(s * 7.3 + ax, from) > 0.6 ? LAMP : undefined, round = (r, o, paint, walls) => flat(Array.from({ length: 9 }, (_, q) => on(s + Math.cos((q / 8) * Math.PI) * r, z + to + Math.sin((q / 8) * Math.PI) * r, o)), paint, 0, walls), each = (wide - 0.08) / lights;
        slab(s0, s0 + wide, from, to, out, FRAME); if (arch) { round(wide / 2, out, FRAME); round(wide / 2 - 0.09, out + 0.02, PANE, home); }
        for (let q = 0; q < lights; q++) { const [a, d] = [s0 + 0.04 + q * each + 0.035, s0 + 0.04 + (q + 1) * each - 0.035]; slab(a, d, from + 0.08, arch ? to : to - 0.08, out + 0.02, PANE, home); if (cross !== 0) slab(a, d, from + (to - from) * (cross ?? 0.52), from + (to - from) * (cross ?? 0.52) + 0.06, out + 0.035, FRAME); }
        if (cill) solid(s0 - 0.08, s0 + wide + 0.08, from - 0.1, from, 0.14, FRAME);
        if (rail) { slab(s0 - 0.05, s0 + wide + 0.05, from, from + 1, out + 0.1, new THREE.Color(rail === 1 ? "#a9bcc0" : rail)); slab(s0 - 0.05, s0 + wide + 0.05, from + 0.98, from + 1.03, out + 0.12, DARK); }
      }
      // A white bay of three lights over the shops, with a slate hood.
      for (const [s, h0, h1] of own.bows ?? []) {
        const plan = [[s - 1.35, 0], [s - 0.8, 0.7], [s + 0.8, 0.7], [s + 1.35, 0]], hood = new THREE.Color(own.roof ?? "#6f7580");
        for (let q = 0; q < 3; q++) { const [[a, o0], [d, o1]] = [plan[q], plan[q + 1]], w = Math.hypot(d - a, o1 - o0), p = (u, h, e = 0) => on(a + (d - a) * u - ((o1 - o0) / w) * e, z + h, o0 + (o1 - o0) * u + ((d - a) / w) * e); flat([p(0, h0 - 0.55), p(1, h0 - 0.55), p(1, h1 + 0.2), p(0, h1 + 0.2)], TRIM); for (let k = 0, n = q === 1 ? 2 : 1; k < n; k++) { const [u0, u1] = [k / n + 0.1 / w, (k + 1) / n - 0.1 / w]; flat([p(u0, h0, 0.02), p(u1, h0, 0.02), p(u1, h1, 0.02), p(u0, h1, 0.02)], GLASS, 0, hash(s * 3.1 + ax, h0) > 0.6 ? LAMP : undefined); flat([p(u0, (h0 + h1) / 2, 0.035), p(u1, (h0 + h1) / 2, 0.035), p(u1, (h0 + h1) / 2 + 0.06, 0.035), p(u0, (h0 + h1) / 2 + 0.06, 0.035)], TRIM); } }
        const peak = [on(s - 0.7, z + h1 + 0.85, 0), on(s + 0.7, z + h1 + 0.85, 0)], rim = plan.map(([a, o]) => on(a, z + h1 + 0.2, o * 1.1)); flat([rim[0], rim[1], peak[0]], hood); flat([rim[1], rim[2], peak[1], peak[0]], hood); flat([rim[2], rim[3], peak[1]], hood); flat(plan.map(([a, o]) => on(a, z + h0 - 0.55, o)).reverse(), TRIM);
      }
      // Square piers of brick with bands of another, and the walls between them, which may go up to different heights at their ends.
      for (const [s0, h0, s1, h1, sag = 0] of own.parapets ?? []) { const n = sag ? 6 : 1, high = (t) => h0 + (h1 - h0) * t - sag * Math.sin(t * Math.PI); for (let q = 0; q < n; q++) { const [a, d] = [q / n, (q + 1) / n], [sa, sd] = [s0 + (s1 - s0) * a, s0 + (s1 - s0) * d]; for (const o of [0.1, -0.3]) flat(o > 0 ? [on(sa, eave - 0.1, o), on(sd, eave - 0.1, o), on(sd, z + high(d), o), on(sa, z + high(a), o)] : [on(sd, eave - 0.1, o), on(sa, eave - 0.1, o), on(sa, z + high(a), o), on(sd, z + high(d), o)], colour); flat([on(sa, z + high(a), 0.09), on(sd, z + high(d), 0.09), on(sd, z + high(d) + 0.09, 0.09), on(sa, z + high(a) + 0.09, 0.09)], DARK); flat([on(sa, z + high(a) + 0.09, 0.09), on(sd, z + high(d) + 0.09, 0.09), on(sd, z + high(d) + 0.09, -0.36), on(sa, z + high(a) + 0.09, -0.36)], DARK); } }
      // A roof of slate over the front rooms only, as steep as it is, with the walls between the houses standing up out of it.
      if (own.brow) {
        const [deep, up] = own.brow, SLATE = new THREE.Color(own.roof), y0 = eave + 0.06, y1 = eave + up;
        flat([on(-0.02, y0, 0.22), on(l + 0.02, y0, 0.22), on(l + 0.02, y1, -deep), on(-0.02, y1, -deep)], SLATE); flat([on(l, y1, -deep), on(l, eave, -2 * deep), on(0, eave, -2 * deep), on(0, y1, -deep)].reverse(), SLATE); flat([on(0, y0 - 0.14, 0.24), on(l, y0 - 0.14, 0.24), on(l, y0 + 0.02, 0.24), on(0, y0 + 0.02, 0.24)], DARK);
        for (let h = 0.25; h < 1; h += 0.25) flat([on(0, y0 + (y1 - y0) * h, 0.235 - (deep + 0.22) * h), on(l, y0 + (y1 - y0) * h, 0.235 - (deep + 0.22) * h), on(l, y0 + (y1 - y0) * h + 0.05, 0.215 - (deep + 0.22) * h), on(0, y0 + (y1 - y0) * h + 0.05, 0.215 - (deep + 0.22) * h)], SLATE.clone().multiplyScalar(0.84));
        for (const [s, turn] of [[0.02, 1], [l - 0.02, -1]]) for (const o of [0, 0.26 * turn]) { const four = [on(s + o, eave - 0.3, 0.12), on(s + o, eave + 0.32, 0.12), on(s + o, y1 + 0.24, -deep), on(s + o, eave - 0.1, -2 * deep)]; flat(turn > 0 === !o ? four : four.reverse(), new THREE.Color("#6f665a")); if (o) flat([on(s, eave + 0.32, 0.12), on(s + o, eave + 0.32, 0.12), on(s + o, y1 + 0.24, -deep), on(s, y1 + 0.24, -deep)], new THREE.Color("#5f5a54")); }
      }
      for (const s of own.piers?.at ?? []) { const { wide, high, on: hex, bands, out } = own.piers, brick = new THREE.Color(hex); solid(s - wide / 2, s + wide / 2, -0.4, high, out, brick); solid(s - wide / 2 - 0.07, s + wide / 2 + 0.07, high, high + 0.14, out + 0.07, new THREE.Color("#6f6656")); for (let h = 0.75; h < high; h += 0.78) solid(s - wide / 2 - 0.015, s + wide / 2 + 0.015, h, h + 0.17, out + 0.015, new THREE.Color(bands)); }
    }
    if (own.quoins) for (let n = 0, h = z - 0.2; h < eave - 0.3; n++, h += 0.42) { const deep = n % 2 ? 0.34 : 0.62, end = on(l, 0, -deep / 2); box(end[0], -end[2], h, h + 0.39, [dx, dy], [0.03, deep / 2 + 0.01], colour); }
    if (own.masts) {
      const [m, , n] = on(l - own.masts, 0, -3.6), y = -n, PALE = new THREE.Color("#c9cdd0"), GREY = new THREE.Color("#8b9196"), rod = (s, o, h0, h1, r, c) => { const [u, , v] = on(l - own.masts + s, 0, -3.6 + o); box(u, -v, h0, h1, [dx, dy], [r, r], c); };
      box(m, y, eave - 0.1, eave + 1.9, [dx, dy], [1.5, 1.6], PALE); box(m, y, eave + 1.9, eave + 2.02, [dx, dy], [1.75, 1.85], GREY);
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.3, s = Math.cos(a) * 1.35, o = Math.sin(a) * 1.35, up = eave + 2.7 + (k % 3) * 0.35; rod(s * 0.86, o * 0.86, eave + 2, up + 1.9, 0.045, GREY); rod(s, o, up, up + 2, 0.13, PALE); rod(s * 0.8, o * 0.8, eave + 2.15, eave + 2.75, 0.16, DARK); }
      for (const h of [2.6, 3.6]) for (const o of [-1.1, 0, 1.1]) { const [u, , v] = on(l - own.masts, 0, -3.6 + o); box(u, -v, eave + h, eave + h + 0.07, [dx, dy], [1.3, 0.035], GREY); }
    }
    if (typeof own.top === "string") {
      const c = new THREE.Color(own.top), [cx, cy] = [0, 1].map((q) => ring.reduce((s, p) => s + p[q], 0) / ring.length), back = 1.6, deep = Math.min(9, 2 * Math.abs((cx - ax) * dy - (cy - ay) * dx) - 2 * back), [mx, , my] = on(l / 2, 0, -back - deep / 2);
      box(mx, -my, eave - 0.2, eave + 2.6, [dx, dy], [l / 2 - 1.4, deep / 2], c);
      if (own.style !== "flats") flat([on(1.8, eave + 1, -back + 0.03), on(l - 1.8, eave + 1, -back + 0.03), on(l - 1.8, eave + 2.1, -back + 0.03), on(1.8, eave + 2.1, -back + 0.03)], GLASS);
    }
    if (own.peak) {
      const [t0, t1] = own.style === "church" ? [0.5, 0.5] : own.top ?? [0.3, 0.7], from = own.style === "church" ? [l * 0.24, l * 0.5, l * 0.5, l * 0.76] : [0, l * t0, l * t1, l], p = [on(from[0], eave - 0.1, 0.03), on(from[3], eave - 0.1, 0.03), on(from[2], eave + own.peak, 0.03), ...(from[1] === from[2] ? [] : [on(from[1], eave + own.peak, 0.03)])];
      flat(p, colour);
      // Something behind it, or it would be a sheet of card.
      for (let q = 1; q < p.length; q++) { const [u, v] = [p[q], p[(q + 1) % p.length]], back = ([x, h, y]) => [x - dy * 9, h - own.peak * 0.4, y - dx * 9]; if (q < p.length) flat([u, v, back(v), back(u)], palette.slate); }
    }
  }

  world.buildings.forEach((house, i) => {
    if (house.own) return; // drawn by itself in north.js
    const ring = house.p.slice(), n = ring.length;
    let area = 0;
    ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % n]; area += (x * v - u * y) / 2; });
    if (Math.abs(area) < 8) return;
    let shops = new Set(house.s ?? []);
    if (area < 0) { ring.reverse(); shops = new Set([...shops].map((k) => (2 * n - 2 - k) % n)); }
    const drawn = house.look, sign = drawn && new THREE.Color(drawn.sign ?? "#33383d");
    look = drawn ? [sign.r * 255, sign.g * 255, sign.b * 255, STYLES.indexOf(drawn.style)] : house.hip ? [0, 0, 0, STYLES.indexOf("sashes")] : NONE;
    const kind = { shop: SHOP, block: BLOCK, church: CHURCH, shed: BLANK }[house.t] ?? HOUSE, own = hash(i, 3) * 0.98, z = house.z - world.minH, low = z - 1.6;
    // Neighbours in a terrace share their bricks, so the colour changes by the street and not by the door.
    const street = hash(Math.floor(ring[0][0] / 70), Math.floor(ring[0][1] / 70)), rendered = house.brick === undefined && hash(i, 9) > (kind === BLOCK ? 0.45 : 0.86);
    const brick = rendered ? palette.render[Math.floor(hash(i, 5) * 3)] : palette.bricks[house.brick ?? Math.floor((street * 0.75 + hash(i, 6) * 0.25) * 5)], colour = drawn ? new THREE.Color(drawn.wall) : house.hip ? new THREE.Color("#74463a") : kind === CHURCH ? palette.bricks[1] : brick;
    // Which way the ridge would run, and what the scan found there: a roof is drawn where the shade says it is.
    let long = [1, 0], best = 0;
    ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % n], l = Math.hypot(u - x, v - y); if (l > best) { best = l; long = [(u - x) / l, (v - y) / l]; } });
    const cx = ring.reduce((a, p) => a + p[0], 0) / n, cy = ring.reduce((a, p) => a + p[1], 0) / n;
    /** The roof as scanned, taking the ridge to run along `dir`: its height, the height by the gutters, and halfway. */
    const measure = (dir) => {
      const s = ring.map(([x, y]) => (x - cx) * dir[0] + (y - cy) * dir[1]), t = ring.map(([x, y]) => -(x - cx) * dir[1] + (y - cy) * dir[0]);
      const box = [Math.min(...s), Math.max(...s), Math.min(...t), Math.max(...t)], [s0, s1, t0, t1] = box, inset = Math.min(1.3, (t1 - t0) / 5);
      const scan = (c) => { const list = [0.15, 0.3, 0.45, 0.6, 0.75, 0.88].map((q) => { const a = s0 + (s1 - s0) * q; return heightAt(world, cx + a * dir[0] - c * dir[1], cy + a * dir[1] + c * dir[0], SOLID) - z; }).sort((p, q) => p - q); return (list[2] + list[3]) / 2; };
      let ridge = -1, tm = 0;
      for (const f of [0.34, 0.42, 0.5, 0.58, 0.66]) { const c = t0 + (t1 - t0) * f, h = scan(c); if (h > ridge) { ridge = h; tm = c; } }
      const sides = [scan(t0 + inset), scan(t1 - inset)];
      return { dir, box, inset, ridge, tm, sides, rise: ridge - (sides[0] + sides[1]) / 2 };
    };
    // Terraces turn their gables to each other, so the ridge may cross the longer side.
    // A house from the photographs says which way its roof goes. Its front is the wall that looks at the greens, or the one nearest to `side`.
    const side = Math.sign(GREEN - cx), faces = (k) => { const [x, y] = ring[k], [u, v] = ring[(k + 1) % n]; return drawn.side ? -Math.hypot((x + u) / 2 - drawn.side[0], (y + v) / 2 - drawn.side[1]) : (v - y) * side; }, ahead = drawn ? ring.reduce((b, _, k) => (faces(k) > faces(b) ? k : b), 0) : -1;
    const [first, second] = [measure(long), measure([-long[1], long[0]])], roof = drawn && !drawn.flat ? turned(measure, ring, ahead, drawn, house) : second.rise > first.rise + 0.3 ? second : first, { ridge, tm, inset } = roof, [s0, s1, t0, t1] = roof.box;
    long = roof.dir;
    const fall = (side, room) => Math.max(ridge * 0.5, side - ((ridge - side) * inset) / Math.max(1, room - inset)), seen = Math.abs(ridge - house.h) < house.h * 0.5;
    const pitched = drawn ? !drawn.flat : !house.hip && kind !== BLOCK && kind !== BLANK && n <= 16 && seen && ridge > 4 && roof.rise > 0.8 && Math.abs(area) < 700 && Math.abs(area) / ((s1 - s0) * (t1 - t0)) > 0.55;
    const [e0, e1] = roof.eave ? [z + roof.eave, z + roof.eave] : [z + fall(roof.sides[0], tm - t0), z + fall(roof.sides[1], t1 - tm)];
    const top = z + ridge, eave = house.hip ? z + house.hip.eave : pitched ? Math.min(e0, e1) : drawn ? z + (drawn.eave ?? house.h) : z + (seen ? Math.max(2.4, Math.min(house.h * 1.1, ridge)) : house.h);
    ring.forEach(([x, y], k) => {
      const [u, v] = ring[(k + 1) % n], l = Math.hypot(u - x, v - y);
      if (l < 0.05) return;
      const out = [(v - y) / l, 0, (u - x) / l], other = drawn?.around && k !== ahead, front = other ? HOUSE : drawn && STYLES.indexOf(drawn.style) > 3 && drawn.style !== "single" ? ((k === ahead && !["villa", "fitted"].includes(drawn.style)) || AROUND.includes(drawn.style) ? HOUSE : BRICKS) : kind === SHOP ? (shops.has(k) ? SHOP : drawn ? BRICKS : l > 2.6 && l < 9 ? HOUSE : BLANK) : kind === HOUSE && l < 2.2 ? BLANK : kind;
      // A length below nothing is a wall with a gutter over it: one that goes along the roof, at the edge that the roof comes down to.
      const t = ((x + u) / 2 - cx) * -long[1] + ((y + v) / 2 - cy) * long[0], level = Math.abs((u - x) * long[0] + (v - y) * long[1]) > 0.8 * l;
      const guttered = level && (house.hip || (pitched && [[t0, e0], [t1, e1]].some(([edge, h]) => Math.abs(t - edge) < 0.6 && h - eave < 0.15)));
      const at = (along) => [along, guttered ? -l : l, eave - z, front ? front + own : 0];
      const own4 = look;
      if (other) look = [...own4.slice(0, 3), STYLES.indexOf(drawn.around)];
      // Where a shop can be gone into there is a hole behind its front.
      const opens = (world.shops ?? []).some(({ room, wall: [a, b, c, d] }) => room && [[a, b, c, d], [c, d, a, b]].some((w) => Math.hypot(w[0] - x, w[1] - y) + Math.hypot(w[2] - u, w[3] - v) < 0.3));
      for (const [from, to] of opens ? [[low, z], [z + 3.4, eave]] : [[low, eave]]) face([[x, from, -y], [u, from, -v], [u, to, -v], [x, to, -y]], out, drawn?.flank && k !== ahead ? new THREE.Color(drawn.flank) : colour, z, [at(0), at(l), at(l), at(0)]);
      look = own4;
      const dx = (u - x) / l, dy = (v - y) / l, over = (s, reach, h) => [x + dx * s + dy * reach, h, -(y + dy * s - dx * reach)];
      if (front === SHOP) {
        // The ledge over the sign, and an awning on every third shop.
        for (const [h0, h1, r] of [[3.7, 3.86, 0.3]]) { flat([over(0, r, z + h0), over(l, r, z + h0), over(l, r, z + h1), over(0, r, z + h1)], palette.kerb); flat([over(0, r, z + h1), over(l, r, z + h1), over(l, 0, z + h1), over(0, 0, z + h1)], palette.kerb); flat([over(0, 0, z + h0), over(l, 0, z + h0), over(l, r, z + h0), over(0, r, z + h0)], palette.kerb); }
        const units = Math.max(1, Math.floor(l / UNIT + 0.5)), uw = l / units;
        for (let q = 0; q < units; q++) {
          if (drawn ? !drawn.shade : hash(i, q + 20) > 0.36) continue;
          const stripe = drawn ? new THREE.Color(drawn.shade) : palette.signs[Math.floor(hash(i, q + 40) * 6.99)], strips = Math.max(4, Math.round((uw - 0.6) / 0.42)), sw = (uw - 0.6) / strips;
          for (let s = 0; s < strips; s++) {
            const s0 = q * uw + 0.3 + s * sw, s1 = s0 + sw, c = s % 2 && !drawn ? palette.kerb : stripe;
            flat([over(s0, 1.35, z + 2.55), over(s1, 1.35, z + 2.55), over(s1, 0.02, z + 3.05), over(s0, 0.02, z + 3.05)], c);
            flat([over(s0, 1.35, z + 2.34), over(s1, 1.35, z + 2.34), over(s1, 1.35, z + 2.55), over(s0, 1.35, z + 2.55)], c);
          }
        }
      }
      if (!pitched && !house.hip && kind !== BLANK && l > 1.5 && !drawn?.brow) flat([over(0, 0.08, eave - 0.3), over(l, 0.08, eave - 0.3), over(l, 0.08, eave + 0.45), over(0, 0.08, eave + 0.45)], drawn ? (drawn.cope ? new THREE.Color(drawn.cope) : colour.clone().multiplyScalar(0.84)) : palette.kerb);
    });
    if (house.hip) {
      const { a, b, deep, eave: gutter, ridge: high } = house.hip, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], { faces, lines } = hipped(house.hip, z);
      const tiles = new THREE.Color("#5e5850"), moss = tiles.clone().lerp(palette.lawnDark, 0.6), rise = (high - gutter) / (deep / 2);
      for (const points of faces) flat(points.map(([x, y, h]) => [x, h, -y]), tiles);
      // A white board under the gutter all the way round, and moss on the tiles just above it, thicker in some places than in others.
      for (const { a: [x, y, h], b: [u, v], out: [ox, oy], low } of lines) if (low) {
        flat([[x, h - 0.2, -y], [u, h - 0.2, -v], [u, h, -v], [x, h, -y]], palette.kerb);
        const m = Math.hypot(u - x, v - y), [dx, dy] = [(u - x) / m, (v - y) / m], bits = Math.ceil(m / 0.3);
        const upTo = (s, w) => { const e = Math.min(m - w, Math.max(w, s)); return [x + dx * e - ox * w, h + rise * w + 0.025, -(y + dy * e - oy * w)]; }, thick = (j) => 0.42 + 0.16 * Math.sin(j * 0.33 + x) + 0.11 * Math.sin(j * 0.81 + y);
        for (let j = 0; j < bits; j++) { const s = [j, j + 1].map((q) => (q / bits) * m); flat([upTo(s[0], 0), upTo(s[1], 0), upTo(s[1], thick(j + 1)), upTo(s[0], thick(j))], moss); }
      }
      const DARK = new THREE.Color("#6d443a"), STONE = new THREE.Color("#ddd6c6"), WOOD = new THREE.Color("#8a5a34"), GLASS = new THREE.Color("#4c5254"), LAMP = new THREE.Color("#f4f2ea"), PIPE = new THREE.Color("#2b3034");
      for (const s of [0.31, 0.69]) { const x = a[0] + dir[0] * l * s - dir[1] * deep * 0.4, y = a[1] + dir[1] * l * s + dir[0] * deep * 0.4; box(x, y, z + gutter + 1, z + high + 0.8, dir, [0.4, 0.4], DARK); box(x, y, z + high + 0.8, z + high + 1.05, dir, [0.47, 0.47], DARK); }
      /** A block against the front: `s` metres along it, from `h0` up to `h1`, and from `t0` to `t1` metres out. */
      const block = (s, wide, h0, h1, t0, t1, paint) => box(a[0] + dir[0] * s + (dir[1] * (t0 + t1)) / 2, a[1] + dir[1] * s - (dir[0] * (t0 + t1)) / 2, z + h0, z + h1, dir, [wide / 2, (t1 - t0) / 2], paint), m = l / 2, { wing, out: fore } = house.hip;
      // Pale stone round the door, with a moulding over it; two leaves of oak, and a light with crossed bars.
      for (const s of [-0.95, 0.95]) block(m + s, 0.42, -0.2, 3.15, 0, 0.2, STONE);
      block(m, 2.32, 3.1, 4.1, 0, 0.2, STONE); block(m, 1.95, 3.45, 3.6, 0.2, 0.36, STONE); block(m, 1.75, 3.33, 3.45, 0.2, 0.28, STONE);
      block(m, 1.48, 0, 2.2, 0, 0.05, WOOD); block(m, 1.48, 2.2, 3.1, 0, 0.04, GLASS); block(m, 1.48, 2.17, 2.25, 0.05, 0.08, WOOD);
      block(m + 0.28, 0.58, 1.0, 1.95, 0.05, 0.065, GLASS); block(m - 0.5, 0.2, 1.0, 1.95, 0.05, 0.065, GLASS); block(m - 0.3, 0.03, 0, 2.2, 0.05, 0.075, PIPE); for (const s of [-0.37, 0, 0.37]) block(m + s, 0.035, 2.25, 3.1, 0.04, 0.06, WOOD);
      for (const s of [0.28, wing - 0.32, l - wing + 0.32, l - 0.28]) block(s, 0.3, 3.05, 3.35, fore, fore + 0.14, LAMP);
      for (const s of [wing + 0.07, l - wing - 0.07]) block(s, 0.1, 0, gutter - 0.1, 0, 0.12, PIPE);
      return;
    }
    if (drawn) extras(drawn, ring, ahead, { eave, top, z, colour, roof, pitched, e0 });
    if (pitched) {
      const o = 0.25, tiles = drawn ? new THREE.Color(drawn.roof) : street > 0.5 ? palette.slate : palette.roof;
      const at = (a, c, h) => [cx + a * long[0] - c * long[1], h, -(cy + a * long[1] + c * long[0])];
      flat([at(s0 - o, t0 - o, e0 - 0.1), at(s1 + o, t0 - o, e0 - 0.1), at(s1 + o, tm, top), at(s0 - o, tm, top)], tiles);
      flat([at(s1 + o, t1 + o, e1 - 0.1), at(s0 - o, t1 + o, e1 - 0.1), at(s0 - o, tm, top), at(s1 + o, tm, top)], tiles);
      const sides = drawn?.flank && !drawn.gable ? new THREE.Color(drawn.flank) : colour;
      for (const [a, sign] of [[s0, 1], [s1, -1]]) {
        const corners = sign > 0 ? [[t1, eave - 0.1], [t0, eave - 0.1], [t0, e0 - 0.1], [tm, top - 0.08], [t1, e1 - 0.1]] : [[t0, eave - 0.1], [t1, eave - 0.1], [t1, e1 - 0.1], [tm, top - 0.08], [t0, e0 - 0.1]];
        flat(corners.map(([t, h]) => at(a, t, h)), sides, drawn ? z : 0, drawn && corners.map(([t]) => [t - t0, t1 - t0, eave - z, BRICKS + own]));
      }
      const [high, edge] = e0 > e1 ? [e0, t0] : [e1, t1];
      if (high > eave + 0.15) flat([at(s0, edge, eave - 0.1), at(s1, edge, eave - 0.1), at(s1, edge, high - 0.05), at(s0, edge, high - 0.05)], colour);
      if (kind !== CHURCH && !drawn) for (const a of hash(i, 11) > 0.5 ? [s0 + 0.5] : [s0 + 0.5, s1 - 0.5]) {
        const [px, , py] = at(a, tm, 0);
        box(px, -py, top - 0.7, top + 0.8, long, [0.32, 0.6], colour);
        for (const c of [-0.36, 0, 0.36]) { const [qx, , qy] = at(a, tm + c, 0); box(qx, -qy, top + 0.8, top + 1.15, long, [0.1, 0.1], palette.roof); }
      }
      return;
    }
    for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), [])) face([p, q, r].map((k) => [ring[k][0], eave, -ring[k][1]]), [0, 1, 0], palette.slate, 0);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("look", new THREE.BufferAttribute(new Uint8Array(looks), 4, true));
  for (const [name, list, size] of [["position", position, 3], ["normal", normal, 3], ["tint", tint, 3], ["base", base, 1], ["wall", wall, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.userData.pieces = pieces;
  const material = solidMaterial(plate, { marks: FRONTS, head: HEAD, wall: true });
  material.uniforms = { ...plate, uSigns: { value: palette.signs } };
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return mesh;
}
