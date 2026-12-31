// What is painted on the road, lines, dashes, zigzags and words, and the strips of tarmac where something has been dug up, a hair above the ground. The list is `paint` in the scene.
import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { boards } from "./letters.js";

const PAINTS = { white: "#d9d9d2", red: "#a5484b", rose: "#b5796c", yellow: "#d2ab3c", tar: "#55595c", tarred: "#71746f" }, UP = [0, 1, 0], STEP = 2.5; // metres
const near = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * `p` is a line `w` wide, whole or with a `dash` of [painted, bare] metres. `says` is a word `wide` by `long` metres with its
 * middle at `x`, `y`, for somebody who is going the way `f`, clockwise from north. `on` is the colour, white if nothing is said.
 */
export function createPaint(world, plate, ground) {
  const b = builder(), at = (x, y) => [x, ground(x, y) + 0.014, -y];
  for (const { p, w = 0.1, dash, says, x, y, f = 0, wide, long, on = "white" } of world.paint) {
    const colour = new THREE.Color(PAINTS[on]);
    if (says) {
      const t = (f * Math.PI) / 180, { boards: letters, width } = boards(says, 1, { solid: 0.8, space: 0.16 }), put = ([u, v]) => { const r = (u / width - 0.5) * wide, a = (v - 0.5) * long; return at(x + Math.cos(t) * r + Math.sin(t) * a, y - Math.sin(t) * r + Math.cos(t) * a); };
      for (const four of letters) b.quad(...four.map(put), colour, 0, UP);
      continue;
    }
    const [on1, off] = dash ?? [Infinity, 0];
    for (let i = 0, gone = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = near(p[i], p[i + 1]), dx = (bx - ax) / l, dy = (by - ay) / l;
      const strip = (s0, s1) => { const q = (s, side) => at(ax + dx * s - dy * side, ay + dy * s + dx * side); b.quad(q(s0, -w / 2), q(s1, -w / 2), q(s1, w / 2), q(s0, w / 2), colour, 0, UP); };
      for (let s = 0; s < l - 0.01; ) {
        const into = gone % (on1 + off), painted = dash ? into < on1 : true, room = Math.max(1e-3, Math.min(l - s, dash ? (painted ? on1 : on1 + off) - into : STEP, STEP)); // never so little that it gets nowhere
        if (painted) strip(s, s + room);
        s += room; if (dash) gone += room;
      }
    }
  }
  const material = solidMaterial(plate);
  Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  return new THREE.Mesh(b.geometry(), material);
}
