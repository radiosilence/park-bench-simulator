// The dog that belongs to the pub, asleep where the fire is. It has been introduced to everybody and remembers none of them.
import * as THREE from "three";

const c = (hex) => new THREE.Color(hex);
/** Curled up on a blanket with its nose under its tail. */
export function dog(b) {
  const COAT = c("#6b4a34"), DARK = c("#503626"), PALE = c("#cbb08a"), put = (x, y, z, rx, ry, rz, colour, turn = 0) => b.add(new THREE.SphereGeometry(1, 14, 10), colour, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeScale(rx, ry, rz)));
  b.add(new THREE.CylinderGeometry(0.44, 0.46, 0.05, 24), c("#5f6f7a"), new THREE.Matrix4().makeTranslation(0, 0.025, 0)); b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.052, 24), c("#74848e"), new THREE.Matrix4().makeTranslation(0, 0.028, 0));
  put(-0.04, 0.15, -0.06, 0.27, 0.13, 0.19, COAT, 0.3); put(-0.22, 0.14, 0.05, 0.14, 0.12, 0.15, COAT); put(0.19, 0.14, -0.02, 0.13, 0.11, 0.14, COAT); put(0.17, 0.13, 0.17, 0.105, 0.085, 0.09, COAT, 0.5); put(0.07, 0.105, 0.22, 0.075, 0.05, 0.05, PALE, 0.2); put(0.005, 0.11, 0.235, 0.018, 0.016, 0.018, c("#231c1a")); put(0.23, 0.17, 0.2, 0.035, 0.07, 0.055, DARK, 0.6); put(0.15, 0.2, 0.1, 0.05, 0.03, 0.055, DARK, 0.4); put(-0.12, 0.09, 0.19, 0.14, 0.035, 0.04, COAT, 0.25);
  b.tube([[-0.28, 0.12, 0.0, 0.035], [-0.3, 0.09, 0.14, 0.03], [-0.18, 0.08, 0.26, 0.024], [-0.02, 0.08, 0.29, 0.014]], DARK, { sides: 8 });
}
