import * as THREE from "three";
import { builder } from "./solids.js";
import { add, clamp, cross, unit } from "./motion.js";
import { FIGURES } from "./people.js";

// Umbrellas for whoever goes by in the rain with their left hand free. Everybody else gets wet.
const COLOURS = new Map([[FIGURES.coat, ["#3e5a78", "#4a6a8b"]], [FIGURES.stick, ["#33424e", "#3d4d5a"]], [FIGURES.dogwalker, ["#c2553f", "#f3e7cb"]], [FIGURES.post, ["#cf4a38", "#b43f30"]]]);
const PANELS = 8, WIDE = 0.52, HIGH = 0.6, HUB = HIGH + 0.18;
const WILD = 11, EVERY = 9, LASTS = 2.6; // metres a second in a gust that turn one inside out, seconds in which that may happen to it once, and for how long

const wood = (b, foot, top) => b.tube([[0, foot, 0, 0.012], [0, top, 0, 0.007]], new THREE.Color("#6b4a3a"), { sides: 6 });
/** An umbrella about its hub, its panels of two colours by turns, with its pole after the `cloth` corners of those. */
function whole(colours) {
  const b = builder(), [even, odd] = colours.map((h) => new THREE.Color(h));
  const at = (i, k) => { const a = (i / PANELS) * Math.PI * 2, r = WIDE * Math.sin(k * 1.25) / Math.sin(1.25); return [Math.cos(a) * r, 0.26 * Math.cos(k * 1.25) - 0.26, Math.sin(a) * r]; };
  for (let i = 0; i < PANELS; i++) for (let k = 0; k < 4; k++) { const c = i % 2 ? odd : even; b.quad(at(i, k / 4), at(i + 1, k / 4), at(i + 1, (k + 1) / 4), at(i, (k + 1) / 4), c); }
  const cloth = b.corners;
  wood(b, -0.12 - HUB, 0.06);
  const g = b.geometry();
  g.userData.cloth = cloth;
  return g;
}
/** Its pole by itself, from the hand, for while the cloth is the other way out. */
function pole() { const b = builder(); wood(b, -0.12, HUB + 0.06); return b.geometry(); }
/** Whether an umbrella is inside out at a number of `seconds` in a wind with gusts of `gust` metres a second, for somebody who is `own` between 0 and 1. */
export function turnsOut(seconds, gust, own) {
  const s = seconds + own * EVERY, n = Math.floor(s / EVERY), odds = Math.sin(n * 127.1 + own * 311.7) * 43758.5453;
  return gust > WILD && s - n * EVERY < LASTS && odds - Math.floor(odds) < Math.min(0.5, (gust - WILD) * 0.05);
}

/** `sky` tells of the weather now, and `of` gives the two colours of the umbrella that goes with a look, or nothing. */
export function createUmbrellas({ material, casts, sky, calm = false, of = (look) => COLOURS.get(look) }) {
  const held = new Map();
  return {
    /** What somebody is about, with an umbrella in it if it rains. */
    want(p, want) {
      const wet = !!of(p.look) && !want.sit && !want.folds && !want.hands?.[0] && (sky()?.rain ?? 0) > 0.12;
      if (wet && !held.has(p)) {
        const [mesh, stick] = [whole(of(p.look)), pole()].map((shape) => { const m = casts.add(new THREE.Mesh(shape, material)); m.userData.moves = true; m.matrixAutoUpdate = m.frustumCulled = false; p.mesh.add(m); return m; });
        held.set(p, { mesh, stick, open: 0, over: 0, time: 0, own: (held.size * 0.618 + 0.2) % 1 });
      }
      const h = held.get(p);
      if (h) h.wet = wet;
      if (!wet) return want;
      const { body } = p, hold = () => ({ at: body.chestAt(-0.09, body.p.neck - 0.2, 0.24), pole: [-0.6, -0.8, -0.2] });
      return { ...want, hands: [body.trunk ? hold : null, want.hands?.[1]] };
    },
    /** Has it be up, or down, from one moment to the next, for whoever nobody has seen yet. */
    set(p, up) { const h = held.get(p); if (h) h.open = +up; },
    /** Puts the umbrella in the hand that has been moved, tipped into the wind. */
    follow(p, dt) {
      const h = held.get(p);
      if (!h) return;
      h.open = clamp(h.open + (h.wet ? dt * 2.5 : -dt * 3), 0, 1);
      h.time += dt;
      // Over at once, and a while in being shaken out again.
      const { east, north, wind, gust = wind } = sky(), over = (h.over = clamp(h.over + (!calm && turnsOut(h.time, gust, h.own) ? dt * 6 : -dt * 2.5), 0, 1));
      h.mesh.visible = h.open > 0.02; h.stick.visible = h.mesh.visible && over > 0;
      h.mesh.geometry.setDrawRange(0, over > 0 ? h.mesh.geometry.userData.cloth : Infinity);
      if (!h.mesh.visible) return;
      const { trunk, joints } = p.body, k = Math.min(0.5, wind * 0.04) * (1 - 1.6 * over), y = unit(add(add([0, 1, 0], [-east, 0, north], k), trunk.front, 0.08)), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), s = (0.12 + 0.88 * h.open) * (1 - 0.2 * over), up = 1 - 1.9 * over, [a, b, c] = joints.hands[0];
      h.mesh.matrixWorldNeedsUpdate = h.stick.matrixWorldNeedsUpdate = true;
      h.mesh.matrix.set(x[0] * s, y[0] * up, z[0] * s, a + y[0] * HUB, x[1] * s, y[1] * up, z[1] * s, b + y[1] * HUB, x[2] * s, y[2] * up, z[2] * s, c + y[2] * HUB, 0, 0, 0, 1);
      h.stick.matrix.set(x[0], y[0], z[0], a, x[1], y[1], z[1], b, x[2], y[2], z[2], c, 0, 0, 0, 1);
    },
  };
}
