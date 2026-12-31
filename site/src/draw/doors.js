import * as THREE from "three";
import { clamp, smooth } from "./motion.js";
import { INDOORS } from "./vehicles.js";

// Doors that open for whoever goes through them. The fronts of draw/shopfronts.js and draw/pubfront.js are flat, so an open door is a picture of the inside laid over the pane of the shut
// one, with its leaf at the side of that. It is drawn for as long as somebody is on the way.

const c = (hex) => new THREE.Color(hex), WALL = c("#a48f68"), DARK = c("#5f5444"), LIGHT = c("#fff0c4"), PANE = c("#c9b283"), INNS = [c("#c98f4a"), c("#6a4028"), c("#ffe2a0"), c("#c98f4a")];
const MANY = 8, QUADS = 6, OUT = 0.17, OPENS = 0.55; // doors at once, what each is made of, metres it is before the wall, and seconds it takes
const HEAD = 2.28;

/** `ground(x, y)` is the height there. */
export function createDoors(material, ground) {
  const size = MANY * QUADS * 6, geometry = new THREE.BufferGeometry(), make = (name, n) => { const a = new THREE.BufferAttribute(new Float32Array(size * n), n).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; };
  const position = make("position", 3), normal = make("normal", 3), tint = make("tint", 3), base = make("base", 1), mesh = new THREE.Mesh(geometry, material), open = new Map();
  mesh.frustumCulled = mesh.visible = false;
  let n = 0;
  function draw({ at: [x, y], out: [e, f], wide, shop }, k) {
    const h = ground(x, y), leaves = shop.bays ? 2 : 1, half = wide / 2, inn = !!shop.bays, [wall, low, lamp, glass] = inn ? INNS : [WALL, DARK, LIGHT, PANE], wood = inn ? c("#2b3238") : c(shop.timber ?? shop.front ?? "#6a5a48");
    const quad = (s0, s1, y0, y1, d, colour, lit = INDOORS) => {
      // Seen from the street the wall runs from left to right, to the left of the way it faces turned back.
      for (const [s, up] of [[s0, y0], [s1, y0], [s1, y1], [s0, y0], [s1, y1], [s0, y1]]) { position.setXYZ(n, x - f * s + e * d, h + up, -(y + e * s + f * d)); normal.setXYZ(n, e, 0, -f); tint.setXYZ(n, colour.r, colour.g, colour.b); base.setX(n++, lit); }
    };
    quad(-half, half, 0.02, HEAD, OUT, wall); quad(-half, half, 0.02, 0.8, OUT + 0.008, low); quad(-half * 0.6, half * 0.5, HEAD - 0.2, HEAD - 0.12, OUT + 0.008, lamp);
    const w = (wide / leaves) * Math.max(0.07, Math.cos(k * 1.5));
    for (let i = 0; i < leaves; i++) { const a = i ? half - w : -half, r = Math.min(0.09, w * 0.4); quad(a, a + w, 0.02, HEAD, OUT + 0.016, wood, 0); if (leaves === 1) quad(a + r, a + w - r, 0.3, HEAD - 0.12, OUT + 0.024, glass); }
  }
  return {
    mesh,
    /** Holds a door open, from the next time that this is moved until it is not said again. */
    hold(door) { const one = open.get(door); if (one) one.held = true; else if (open.size < MANY) open.set(door, { k: 0, held: true }); },
    move(dt) {
      if (!open.size && !n) return;
      n = 0;
      for (const [door, one] of open) {
        one.k = clamp(one.k + (one.held ? 1 : -0.6) * (dt / OPENS), 0, 1);
        one.held = false;
        if (one.k > 0) draw(door, smooth(one.k)); else if (dt > 0) open.delete(door);
      }
      for (const a of [position, normal, tint, base]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      geometry.setDrawRange(0, n);
      mesh.visible = n > 0;
    },
  };
}
