import * as THREE from "three";

const c = (hex) => new THREE.Color(hex), v2 = (x, y) => new THREE.Vector2(x, y);
/** The edge of the lid, from the middle of the cup's foot: `lip` is the side that is drunk from. */
export const RIM = { lip: [0, 0.112, 0.031], top: 0.114 };

/** A paper cup with a sleeve and a lid, standing on the origin. There is nothing written on it. */
export function paperCup(b, at = new THREE.Matrix4()) {
  const turned = (profile, colour) => b.add(new THREE.LatheGeometry(profile.map(([x, y]) => v2(x, y)), 28), c(colour), at.clone());
  turned([[0, 0.002], [0.0275, 0.002], [0.028, 0], [0.0385, 0.103]], "#f3ead6");
  turned([[0.0312, 0.026], [0.0321, 0.026], [0.0372, 0.076], [0.0363, 0.076]], "#b98955");
  turned([[0.0385, 0.099], [0.0408, 0.1], [0.0408, 0.105], [0.0375, 0.107], [0.036, 0.114], [0.0325, 0.114], [0.031, 0.109], [0, 0.109]], "#24303a");
  b.add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.0012, 10).scale(1.6, 1, 1), c("#0f1519"), at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.1146, 0.034)));
}
