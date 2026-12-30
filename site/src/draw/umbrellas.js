import * as THREE from "three";
import { builder } from "./solids.js";
import { add, clamp, cross, unit } from "./motion.js";
import { FIGURES } from "./people.js";

// Umbrellas for whoever goes by in the rain with their left hand free. Everybody else gets wet.
const COLOURS = new Map([[FIGURES.coat, ["#3e5a78", "#4a6a8b"]], [FIGURES.stick, ["#33424e", "#3d4d5a"]], [FIGURES.dogwalker, ["#c2553f", "#f3e7cb"]], [FIGURES.post, ["#cf4a38", "#b43f30"]]]);
const PANELS = 8, WIDE = 0.52, HIGH = 0.6;

/** An umbrella held at the origin, its panels of two colours by turns. */
function parts(colours) {
  const b = builder(), [even, odd] = colours.map((h) => new THREE.Color(h)), wood = new THREE.Color("#6b4a3a");
  const at = (i, k) => { const a = (i / PANELS) * Math.PI * 2, r = WIDE * Math.sin(k * 1.25) / Math.sin(1.25); return [Math.cos(a) * r, HIGH + 0.26 * Math.cos(k * 1.25) - 0.08, Math.sin(a) * r]; };
  for (let i = 0; i < PANELS; i++) for (let k = 0; k < 4; k++) { const c = i % 2 ? odd : even; b.quad(at(i, k / 4), at(i + 1, k / 4), at(i + 1, (k + 1) / 4), at(i, (k + 1) / 4), c); }
  b.tube([[0, -0.12, 0, 0.012], [0, HIGH + 0.24, 0, 0.007]], wood, { sides: 6 });
  return b.geometry();
}

/** `sky` tells of the weather now. */
export function createUmbrellas({ material, casts, sky }) {
  const held = new Map();
  return {
    /** What somebody is about, with an umbrella in it if it rains. */
    want(p, want) {
      const wet = COLOURS.has(p.look) && !want.sit && !want.hands?.[0] && (sky()?.rain ?? 0) > 0.12;
      if (wet && !held.has(p)) {
        const mesh = casts.add(new THREE.Mesh(parts(COLOURS.get(p.look)), material));
        mesh.userData.moves = true;
        mesh.matrixAutoUpdate = mesh.frustumCulled = false;
        p.mesh.add(mesh);
        held.set(p, { mesh, open: 0 });
      }
      const h = held.get(p);
      if (h) h.wet = wet;
      if (!wet) return want;
      const { body } = p, hold = () => ({ at: body.chestAt(-0.09, body.p.neck - 0.2, 0.24), pole: [-0.6, -0.8, -0.2] });
      return { ...want, hands: [body.trunk ? hold : null, want.hands?.[1]] };
    },
    /** Puts the umbrella in the hand that has been moved, tipped into the wind. */
    follow(p, dt) {
      const h = held.get(p);
      if (!h) return;
      h.open = clamp(h.open + (h.wet ? dt * 2.5 : -dt * 3), 0, 1);
      h.mesh.visible = h.open > 0.02;
      if (!h.mesh.visible) return;
      const { trunk, joints } = p.body, { east, north, wind } = sky(), k = Math.min(0.5, wind * 0.04), y = unit(add(add([0, 1, 0], [-east, 0, north], k), trunk.front, 0.08)), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), s = 0.12 + 0.88 * h.open, [a, b, c] = joints.hands[0];
      h.mesh.matrixWorldNeedsUpdate = true;
      h.mesh.matrix.set(x[0] * s, y[0], z[0] * s, a, x[1] * s, y[1], z[1] * s, b, x[2] * s, y[2], z[2] * s, c, 0, 0, 0, 1);
    },
  };
}
