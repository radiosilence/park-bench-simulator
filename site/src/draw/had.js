// What is had where it was bought. It stands on the counter till it is wanted, goes along to a table, and comes up to the mouth a swig or a
// bite at a time, as things do on a bench in draw/hands.js. Places are in the metres of the room: along, up, and out from the front.
import * as THREE from "three";
import { builder } from "./solids.js";
import { RIM } from "./coffee.js";
import { crisp, CUPPA } from "./fare.js";
import { gripOf, lipOf, nut, serving } from "./glass.js";
import { CUFF, gripHand, SKIN, WOOL } from "./hands.js";

const v3 = (...p) => new THREE.Vector3(...p), ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const REACHES = 0.35, LEVELS = 8, MOUTH = [-0.16, -0.31]; // how much of picking something up is the hand going to it, how many ways a glass is drawn on its way down, and where a mouth is from the eyes, down and ahead
const PIECES = { crisps: (b) => crisp(b, new THREE.Matrix4().makeTranslation(0, 0.05, 0)), nuts: (b) => nut(b, new THREE.Matrix4().makeTranslation(0, 0.042, 0)) }; // what comes out of a packet
const UP = 0.26; // how high things are carried past the edge of a table
const lipAt = (kind) => lipOf(kind) ?? (kind === "coffee" ? RIM.lip : kind === "cuppa" ? CUPPA.lip : null);

export function createHad({ group, material }) {
  const shapes = new Map(), arms = new Map(), items = [], turn = new THREE.Quaternion(), about = new THREE.Euler();
  let sup = null;
  const mesh = (shape) => { const m = new THREE.Mesh(shape, material); m.frustumCulled = false; m.renderOrder = 2; group.add(m); return m; };
  const shaped = (kind, left) => { const n = Math.ceil(left * LEVELS - 1e-6), key = `${kind} ${n}`; if (!shapes.has(key)) { const b = builder(); serving(b, kind, { left: n / LEVELS }); shapes.set(key, b.geometry()); (group.userData.forms ??= []).push(shapes.get(key)); } return shapes.get(key); };
  /** A forearm with its hand round something as wide as this, or with a piece of it between the fingers. */
  function armFor(kind, whole = false) {
    const key = whole ? `${kind} whole` : kind;
    if (arms.has(key)) return arms.get(key);
    const b = builder(), { r, up } = PIECES[kind] && !whole ? { r: 0.012, up: 0.018 } : lipOf(kind) ? gripOf(kind) : { r: { coffee: 0.0355, cuppa: 0.0355, roll: 0.056, cake: 0.05 }[kind] ?? 0.035, up: kind === "roll" || kind === "cake" ? 0.026 : 0.05 };
    gripHand(b, r, up);
    for (const [from, to, r0, r1, colour] of [[0, 0.16, 0.021, 0.026, SKIN], [0.15, 0.2, 0.037, 0.038, CUFF], [0.19, 0.6, 0.036, 0.05, WOOL]]) b.tube([from, to].map((k, i) => [r + 0.034 + 0.32 * k, up - 0.012 - 0.62 * k, 0.055 + 0.72 * k, i ? r1 : r0]), colour, { sides: 14 });
    if (!whole) PIECES[kind]?.(b);
    const arm = mesh(b.geometry());
    arms.set(key, arm);
    return arm;
  }
  const one = (kind) => items.find((i) => i.kind === kind);
  return {
    items,
    get supping() { return !!sup; },
    /** Puts something down where somebody can have it, the full one in place of any that they had. `from` is where it comes from. */
    stand(kind, left = 1, from = null) { const was = one(kind); if (was) { was.mesh.geometry = shaped(kind, left); was.left = left; was.from = from; return was; } const m = mesh(shaped(kind, left)), item = { kind, mesh: m, left, at: from ? v3(...from) : null }; items.push(item); return item; },
    /** One that is being filled, or is on its way in somebody else's hands. */
    shape: shaped,
    left(kind, left) { const it = one(kind); if (it) { it.left = left; it.mesh.geometry = shaped(kind, left); } },
    /** What is finished with is taken away. */
    clear(all = false) { for (const it of [...items]) if (all || it.left <= 0.001) { it.mesh.removeFromParent(); items.splice(items.indexOf(it), 1); } if (all) { sup = null; for (const a of arms.values()) a.visible = false; } },
    /** One swig or bite of it. `then` is called as it goes down, and says how much is left. */
    sup(kind, then) { const it = one(kind); if (sup || !it || it.left <= 0.001) return false; sup = { it, then, t: 0 }; return true; },
    /** `rests` gives the place of each on the counter or the table, `eye` and `yaw` are whoever has them, and `along` how far from one place to the next they are, from 0 to 1. */
    move(dt, { rests, eye, yaw, carried = 0 }) {
      const ahead = (p) => v3(...p).applyAxisAngle(v3(0, 1, 0), yaw).add(eye), lifted = ease((carried - REACHES) / (1 - REACHES)), near = ease(carried / REACHES);
      items.forEach((it, i) => {
        const rest = v3(...rests(i, items.length)), hold = ahead([0.12 + 0.11 * (i - (items.length - 1) / 2), -0.34, -0.52]);
        it.at ??= rest.clone();
        const to = carried > 0 ? rest.clone().lerp(hold, lifted) : rest;
        it.at.lerp(to, carried > 0 ? 1 : 1 - Math.exp(-dt * 9));
        it.mesh.position.copy(it.at); it.mesh.rotation.set(0, it.kind === "crisps" || it.kind === "nuts" ? yaw : 0, 0); it.mesh.visible = true;
      });
      if (!sup) {
        for (const a of arms.values()) a.visible = false;
        if (carried <= 0 || !items.length) return;
        // The hand that has them is round the last of them.
        const it = items.at(-1), arm = armFor(it.kind, true);
        arm.visible = true; arm.rotation.set(0, yaw, 0); arm.position.copy(it.at).add(v3(0.14, -0.42, 0.24).multiplyScalar(1 - near).applyAxisAngle(v3(0, 1, 0), yaw));
        return;
      }
      const { it, then } = sup, { kind } = it, lip = lipAt(kind), piece = PIECES[kind], arm = armFor(kind), last = it.left <= 0.13;
      for (const a of arms.values()) a.visible = false;
      const t = (sup.t += dt / (last ? 3.4 : 2.6)), rest = it.at.clone().sub(eye).applyAxisAngle(v3(0, 1, 0), -yaw), deep = lip ? (kind === "coffee" ? 0.4 : 0.42) + 0.85 * (1 - it.left) : 0.3;
      if (piece) rest.y += 0.1;
      const mouth = (tip) => (lip ? v3(0.03, MOUTH[0] - lip[1] * Math.cos(tip) + lip[2] * Math.sin(tip), MOUTH[1] - lip[1] * Math.sin(tip) - lip[2] * Math.cos(tip)) : v3(0.03, MOUTH[0] - 0.06, MOUTH[1] - 0.01));
      const over = rest.clone().add(v3(0, 0.1, 0)), up = v3(0.075, -0.3, -0.56), drained = deep + 0.12, away = piece ? v3(0.2, -0.5, -0.3) : rest, track = [[0, away, 0], [0.12, rest, 0], [0.2, over, 0], [0.33, up, 0.12], [0.46, mouth(deep), deep], [0.68, mouth(drained), drained], [0.82, up, 0.1], [0.92, over, 0], [1, piece ? away : rest, 0]];
      let i = 0; while (i + 2 < track.length && t > track[i + 1][0]) i++;
      const [t0, p0, r0] = track[i], [t1, p1, r1] = track[i + 1], k = ease((t - t0) / (t1 - t0)), at = p0.clone().lerp(p1, k).applyAxisAngle(v3(0, 1, 0), yaw).add(eye);
      turn.setFromAxisAngle(v3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromEuler(about.set(r0 + (r1 - r0) * k, 0, 0)));
      arm.visible = t > 0.1 && t < 0.97; arm.position.copy(at); arm.quaternion.copy(turn);
      if (!piece) { it.mesh.position.copy(at); it.mesh.quaternion.copy(turn); }
      if (t > 0.6 && !sup.drunk) { sup.drunk = true; const left = then?.(kind); if (left !== undefined && left !== null) this.left(kind, left); }
      if (t >= 1) { arm.visible = false; sup = null; }
    },
    UP,
  };
}
