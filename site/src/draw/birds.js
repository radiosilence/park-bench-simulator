import * as THREE from "three";
import { builder } from "./solids.js";

const c = (hex) => new THREE.Color(hex);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
function blob(b, x, y, z, sx, sy, sz, colour, tilt = 0) {
  b.add(new THREE.SphereGeometry(1, 22, 16), colour, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(0, 0, tilt)), new THREE.Vector3(sx, sy, sz)).clone());
}

/** A street pigeon at rest, fluffed up with its head drawn in, facing -x. Metres, a little over life size. */
export function pigeonParts() {
  const body = builder(), head = builder(), eye = builder(), lid = builder();
  const SLATE = c("#8fa0b3"), PALE = c("#b9c4cd"), DARK = c("#46515f"), GREEN = c("#5f9a86"), PLUM = c("#9a6f93"), FOOT = c("#d0675a"), BILL = c("#4d5560"), CERE = c("#f1ece0");
  body.tube([[-0.118, 0.165, 0, 0.03], [-0.108, 0.155, 0, 0.066], [-0.06, 0.142, 0, 0.092], [0.01, 0.132, 0, 0.098], [0.08, 0.13, 0, 0.078], [0.14, 0.128, 0, 0.046], [0.175, 0.124, 0, 0.024]], SLATE, { sides: 24, squash: 1 });
  blob(body, -0.03, 0.105, 0, 0.082, 0.055, 0.08, PALE);
  body.tube([[0.12, 0.13, 0, 0.034], [0.2, 0.117, 0, 0.03], [0.262, 0.106, 0, 0.028]], SLATE, { sides: 12, squash: 0.45 });
  body.tube([[0.246, 0.108, 0, 0.0292], [0.272, 0.104, 0, 0.0285]], DARK, { sides: 12, squash: 0.45 });
  // A folded wing: one long pale leaf either side, two bars across it, and the dark flight feathers over the tail.
  for (const s of [-1, 1]) {
    blob(body, 0.035, 0.15, s * 0.066, 0.1, 0.056, 0.036, PALE, -0.16);
    for (const [x, l] of [[0.052, 0.045], [0.088, 0.036]]) blob(body, x, 0.139, s * 0.0895, 0.009, l, 0.0165, DARK, -0.42);
    body.tube([[0.1, 0.138, s * 0.066, 0.03], [0.17, 0.127, s * 0.044, 0.021], [0.232, 0.123, s * 0.018, 0.007]], DARK, { sides: 10, squash: 0.6 });
    body.tube([[-0.012, 0.07, s * 0.034, 0.011], [-0.016, 0.012, s * 0.036, 0.0075]], FOOT, { sides: 7 });
    for (const a of [-0.45, 0, 0.45]) body.tube([[-0.016, 0.01, s * 0.036, 0.0072], [-0.016 - 0.045 * Math.cos(a), 0.005, s * 0.036 + 0.045 * Math.sin(a), 0.0045]], FOOT, { sides: 6 });
    body.tube([[-0.016, 0.01, s * 0.036, 0.0065], [0.014, 0.005, s * 0.036, 0.004]], FOOT, { sides: 6 });
  }
  body.tube([[-0.07, 0.17, 0, 0.082], [-0.083, 0.197, 0, 0.068], [-0.09, 0.214, 0, 0.055]], PLUM, { sides: 20 });
  body.tube([[-0.088, 0.208, 0, 0.0605], [-0.094, 0.232, 0, 0.049]], GREEN, { sides: 20 });
  blob(head, 0, 0.018, 0, 0.05, 0.043, 0.04, SLATE);
  head.tube([[-0.04, 0.014, 0, 0.0135], [-0.062, 0.006, 0, 0.0095], [-0.082, -0.006, 0, 0.0035]], BILL, { sides: 9 });
  blob(head, -0.05, 0.018, 0, 0.0125, 0.0085, 0.0105, CERE);
  for (const s of [-1, 1]) {
    blob(head, -0.014, 0.025, s * 0.0355, 0.0145, 0.0145, 0.0052, PALE);
    if (s > 0) { blob(eye, -0.014, 0.0255, 0.0385, 0.0112, 0.0112, 0.005, c("#f08a24")); blob(eye, -0.014, 0.0255, 0.0418, 0.0058, 0.0058, 0.003, c("#26303a")); blob(eye, -0.0165, 0.0285, 0.0441, 0.0018, 0.0018, 0.001, c("#ffffff")); }
    lid.tube([[-0.026, 0.026, s * 0.0395, 0.0016], [-0.014, 0.0215, s * 0.0412, 0.002], [-0.002, 0.026, s * 0.0395, 0.0016]], DARK, { sides: 5 });
  }
  return { body, head, eye, lid, neck: new THREE.Vector3(-0.1, 0.236, 0) };
}
