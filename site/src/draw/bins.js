import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { heightAt } from "../sim/world.js";
import { BIN } from "../sim/lob.js";
import { boards } from "./letters.js";

const c = (hex) => new THREE.Color(hex), BLACK = c("#2e363c"), PALE = c("#e6e8e2"), STRIPE = c("#4a6f9c"), LINER = c("#3f8fd0"), FOLD = c("#4a98d6"), SLAT = c("#8a6b48"), DARK = c("#23292d"), GOLD = c("#b3935a");
const NEAR = 4.5, FAR = 220; // metres: from a seat for the sharp shadow, and from the eye before one is left out

/** A turned shape: `profile` is [radius, height] from the bottom up. */
const turned = (b, profile, colour, sides = 28) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides), colour);
/** A strip round the outside at `r`, from the angle `a` to `z`; 0 is the way the bin is turned. */
function wrap(b, r, a, z, low, high, colour, steps = 8) {
  const at = (k, y) => { const t = a + ((z - a) * k) / steps; return [Math.sin(t) * r, y, -Math.cos(t) * r]; };
  for (let i = 0; i < steps; i++) { const t = a + ((z - a) * (i + 0.5)) / steps; b.quad(at(i + 1, low), at(i, low), at(i, high), at(i + 1, high), colour, 0, [Math.sin(t), 0, -Math.cos(t)]); }
}
const MAKES = {
  /** Round and black with gold rings and the name of the road, a pale notice on it and a blue liner folded over the rim. */
  liner(b, { size, h }) {
    const out = size + 0.03;
    turned(b, [[out - 0.02, 0], [out, 0.03], [out, 0.09], [out - 0.018, 0.11], [out - 0.018, h - 0.17], [out + 0.004, h - 0.15], [out + 0.004, h - 0.02], [out - 0.004, h]], BLACK);
    wrap(b, out - 0.012, -0.62, 0.62, 0.34, 0.66, PALE);
    wrap(b, out - 0.011, -0.62, 0.62, 0.6, 0.66, STRIPE);
    for (const y of [0.17, 0.205, h - 0.275, h - 0.245]) wrap(b, out - 0.013, 0, 6.2832, y, y + 0.011, GOLD, 24);
    for (const turn of [-1.5708, 1.5708]) { const { boards: letters, width } = boards("RUSHEY GREEN", 0.062, { solid: 0.8, space: 0.16 }), r = out - 0.012; for (const four of letters) b.quad(...four.map(([u, v]) => { const t = turn - (u - width / 2) / r; return [Math.sin(t) * r, h - 0.222 + v, -Math.cos(t) * r]; }), GOLD, 0, [Math.sin(turn), 0, -Math.cos(turn)]); }
    // The liner hangs unevenly, inside and out.
    const n = 40, rag = (i, k) => Math.sin(i * 2.3 + k) * 0.5 + Math.sin(i * 0.9 + k * 3) * 0.5, ring = (r, y, by, k) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2, q = r + rag(i % n, k) * 0.004; return [Math.sin(t) * q, y + rag(i % n, k + 5) * by, -Math.cos(t) * q]; });
    const skirt = [ring(out + 0.014, h - 0.09, 0.018, 1), ring(out + 0.012, h - 0.03, 0.004, 2), ring(out, h + 0.008, 0.003, 3), ring(size - 0.004, h + 0.002, 0.003, 4), ring(size - 0.012, h - 0.25, 0.01, 5), ring(size * 0.8, h - 0.42, 0.02, 6)];
    for (let k = 0; k + 1 < skirt.length; k++) for (let i = 0; i < n; i++) b.quad(skirt[k][i], skirt[k][i + 1], skirt[k + 1][i + 1], skirt[k + 1][i], (i * 7 + k * 3) % 11 < 2 ? FOLD : LINER);
    b.add(new THREE.CircleGeometry(size * 0.86, 20), c("#2f6d9f"), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, h - 0.4, 0));
  },
  /** Round, of upright slats on two hoops, as the parks have. */
  slats(b, { size, h }) {
    turned(b, [[size - 0.01, 0.06], [size - 0.01, h - 0.03]], DARK);
    for (let i = 0; i < 18; i++) b.add(new THREE.BoxGeometry(0.072, h - 0.1, 0.02), SLAT, new THREE.Matrix4().makeRotationY((i / 18) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.02, size + 0.012)));
    turned(b, [[size - 0.012, h - 0.05], [size + 0.03, h - 0.05], [size + 0.03, h], [size - 0.012, h], [size - 0.012, h - 0.05]], BLACK);
    for (const y of [0.18, h - 0.2]) turned(b, [[size + 0.018, y], [size + 0.028, y], [size + 0.028, y + 0.035], [size + 0.018, y + 0.035]], BLACK);
    b.add(new THREE.CircleGeometry(size, 20), DARK, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, h - 0.5, 0));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), BLACK, new THREE.Matrix4().makeTranslation(0, 0.05, 0));
  },
};

/** The litter bins. Whichever stand by the seat are in the sharp shadow map with it. */
export function createBins(world, plate, casts, near) {
  const group = new THREE.Group(), paint = solidMaterial(plate, { near: true, settles: true }), shapes = {};
  const all = (world.bins ?? []).map((bin) => {
    if (!shapes[bin.k]) { const b = builder(); MAKES[bin.k](b, BIN[bin.k]); shapes[bin.k] = b.geometry(); }
    const mesh = new THREE.Mesh(shapes[bin.k], paint);
    mesh.position.set(bin.x, heightAt(world, bin.x, bin.y), -bin.y);
    mesh.rotation.y = -(bin.f * Math.PI) / 180;
    group.add(mesh);
    casts.add(mesh);
    return { bin, mesh };
  });
  return {
    group,
    /** Has those by a bench in the sharp shadow map. */
    settle(seat) { for (const { bin, mesh } of all) (Math.hypot(bin.x - seat.x, bin.y - seat.y) < NEAR ? near : group).add(mesh); },
    watch(eye) { for (const { mesh } of all) mesh.visible = Math.hypot(mesh.position.x - eye.x, mesh.position.z - eye.z) < FAR; },
  };
}
