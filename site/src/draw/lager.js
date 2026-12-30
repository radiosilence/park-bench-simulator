import * as THREE from "three";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { paintWord } from "./letters.js";
import { CAN } from "../sim/things.js";

const c = (hex) => new THREE.Color(hex);
const CREAM = "#f6e9c8", PETROL = "#1d4654", SUN = "#e4572e", GOLD = "#f2b233", HOP = "#5f8a4a";
const R = 0.033, H = 0.168;
/** The lid, from the middle of the can's foot: the hole is on the near side, where the mouth is, and `lip` is the rim beside it. */
export const LID = { hole: [0, H - 0.003, R * 0.4], lip: [0, H, R * 0.86] };

/** The can of Półcień: Polish for half-shade, from a brewery that does not exist. The front is at the middle. */
export function paintLabel(ctx, w, h) {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, w, h);
  const mid = w / 2, r = w * 0.135, cy = h * 0.31;
  // Rays all the way round, then the shade falls across the lot from one side.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, b = a + 0.1;
    ctx.beginPath();
    ctx.moveTo(mid + Math.cos(a) * r * 1.16, cy + Math.sin(a) * r * 1.16);
    ctx.lineTo(mid + Math.cos(a - 0.015) * r * 1.62, cy + Math.sin(a - 0.015) * r * 1.62);
    ctx.lineTo(mid + Math.cos(b + 0.015) * r * 1.62, cy + Math.sin(b + 0.015) * r * 1.62);
    ctx.lineTo(mid + Math.cos(b) * r * 1.16, cy + Math.sin(b) * r * 1.16);
    ctx.fill();
  }
  ctx.fillStyle = SUN;
  ctx.beginPath(); ctx.arc(mid, cy, r, 0, 7); ctx.fill();
  const shade = () => { ctx.beginPath(); ctx.moveTo(mid + w * 0.16, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(mid - w * 0.15, h); ctx.closePath(); };
  ctx.save();
  shade();
  ctx.clip();
  ctx.fillStyle = PETROL;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#8a3a34";
  ctx.beginPath(); ctx.arc(mid, cy, r, 0, 7); ctx.fill();
  ctx.fillStyle = "#17394a";
  for (let i = 0; i < 9; i++) ctx.fillRect(mid + w * 0.2 + i * w * 0.036, 0, w * 0.012, h);
  ctx.restore();
  // The strength, where it can be read from the bench: it is what the count of units is worked out from.
  ctx.fillStyle = CREAM;
  paintWord(ctx, `${CAN.strength}%`, mid, cy + r * 0.5, r * 1.02, "center");
  // The name runs across the join and changes colour with it.
  const size = h * 0.1, y = h * 0.635;
  ctx.fillStyle = PETROL;
  paintWord(ctx, "PÓŁCIEŃ", mid, y, size, "center");
  ctx.save();
  shade();
  ctx.clip();
  ctx.fillStyle = CREAM;
  paintWord(ctx, "PÓŁCIEŃ", mid, y, size, "center");
  ctx.restore();
  // A bench, naturally.
  const bench = (colour) => { ctx.fillStyle = colour; const x = mid - w * 0.09, b = h * 0.752; for (let i = 0; i < 3; i++) ctx.fillRect(x, b - h * (0.062 - i * 0.02), w * 0.18, h * 0.012); ctx.fillRect(x + w * 0.018, b - h * 0.062, w * 0.013, h * 0.085); ctx.fillRect(x + w * 0.149, b - h * 0.062, w * 0.013, h * 0.085); };
  bench(PETROL);
  ctx.save(); shade(); ctx.clip(); bench(CREAM); ctx.restore();
  ctx.fillStyle = SUN;
  paintWord(ctx, "JASNE", mid - w * 0.015, h * 0.834, h * 0.036, "right");
  ctx.fillStyle = GOLD;
  paintWord(ctx, "PEŁNE", mid + w * 0.015, h * 0.834, h * 0.036);
  ctx.fillStyle = SUN;
  paintWord(ctx, `${CAN.ml}`, mid - w * 0.015, h * 0.922, h * 0.062, "right");
  ctx.fillStyle = CREAM;
  paintWord(ctx, "ML", mid + w * 0.015, h * 0.922, h * 0.062);
  ctx.fillStyle = HOP;
  ctx.fillRect(0, h * 0.945, w, h * 0.02);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, h * 0.03, w, h * 0.014);
}

const made = new WeakMap(); // the label is a big picture, so every can of an afternoon has the same one

export function createCan(plate) {
  if (made.has(plate)) return made.get(plate).clone();
  const canvas = Object.assign(document.createElement("canvas"), { width: 1024, height: 820 });
  paintLabel(canvas.getContext("2d"), canvas.width, canvas.height);
  const label = new THREE.CanvasTexture(canvas);
  label.wrapS = THREE.RepeatWrapping;
  label.anisotropy = 8;
  const b = builder(), PAPER = c("#ffffff"), METAL = c("#c9cdc6"), DARK = c("#5c6a70"), ring = (y, r) => ({ y, r });
  const rings = [ring(0, R * 0.8), ring(0.007, R * 0.97), ring(0.012, R), ring(H - 0.02, R), ring(H - 0.008, R * 0.86), ring(H, R * 0.86)], K = 40;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < K; k++) {
    const [lo, hi] = [rings[i], rings[i + 1]], at = (o, j) => [Math.sin((j / K) * 6.28318) * o.r, o.y, Math.cos((j / K) * 6.28318) * o.r], n = (j) => [Math.sin((j / K) * 6.28318), 0, Math.cos((j / K) * 6.28318)];
    const colour = i === 2 ? PAPER : METAL;
    b.tri(at(lo, k), at(lo, k + 1), at(hi, k + 1), colour, 0, n(k), n(k + 1), n(k + 1));
    b.tri(at(lo, k), at(hi, k + 1), at(hi, k), colour, 0, n(k), n(k + 1), n(k));
  }
  b.add(new THREE.CircleGeometry(R * 0.82, 30).rotateX(-Math.PI / 2), METAL, new THREE.Matrix4().makeTranslation(0, H - 0.004, 0));
  b.add(new THREE.CircleGeometry(R * 0.26, 14).scale(1, 1.35, 1).rotateX(-Math.PI / 2), DARK, new THREE.Matrix4().makeTranslation(...LID.hole));
  b.box(0, H - 0.0015, R * -0.18, R * 0.42, 0.002, R * 0.75, c("#e3e5de"));
  const material = solidMaterial({ ...plate, uLabel: { value: label } }, {
    near: true, head: "uniform sampler2D uLabel;",
    marks: /* glsl */ `
      float round1 = atan(vLocal.x, vLocal.z) / 6.28318;
      if (vTint.r > 0.99) paper = textureGrad(uLabel, vec2(round1 * 0.95 + 0.5, (vLocal.y - 0.012) / ${(H - 0.032).toFixed(4)}), dFdx(vec2(vLocal.x * 5.0, vLocal.y * 7.0)), dFdy(vec2(vLocal.x * 5.0, vLocal.y * 7.0))).rgb;
      // One long highlight, as a print would give it.
      float shine = dot(n, normalize(vec3(uSunDir.x, 0.15, uSunDir.z)));
      paper = mix(paper, vec3(1.0, 0.99, 0.94), step(0.955, shine) * 0.75 * (1.0 - ink));`,
  });
  const mesh = new THREE.Mesh(b.geometry(), material);
  made.set(plate, mesh);
  return mesh.clone();
}
