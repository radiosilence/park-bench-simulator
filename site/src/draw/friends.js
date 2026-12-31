import * as THREE from "three";
import { BONE } from "./body.js";
import { add, clamp, smooth, turnTo, TAU } from "./motion.js";
import { both, cap, felt } from "./people.js";
import { builder } from "./solids.js";
import { solidMaterial } from "./plate.js";
import { story } from "../sim/friends.js";

// The friends outside the cafe: what each of them looks like and has a way of doing, and the speaker that they are all there
// for. `want.is` is what they are at, as sim/friends.js has it, and `want.tale` how far Junior has got with it.
const X = BONE.extra, c = (hex) => new THREE.Color(hex), GOLD = "#e6b04a";
const spot = (r, u, f, pole = [Math.sign(r) * 0.7, -0.7, -0.3]) => (b) => ({ at: b.chestAt(r, u, f), pole });
const glasses = ({ b }) => { for (const k of [-1, 1]) { b(k * 0.034, 0.171, -0.0935, 0.023, 0.019, 0.004, "#2a2d33", { fine: 12 }); b(k * 0.034, 0.171, -0.0965, 0.0175, 0.0145, 0.003, "#6d5a50", { fine: 12 }); b(k * 0.074, 0.174, -0.045, 0.004, 0.004, 0.045, "#2a2d33", { fine: 6 }); } };
const hoops = ({ s, N, u, B }) => { for (const k of [-1, 1]) s.tube(B, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return [u(k * 0.088), N + u(0.1) + u(0.021) * Math.cos(a), u(0.006) + u(0.021) * Math.sin(a), u(0.0035)]; }), GOLD, { sides: 5 }); };

export const LOOKS = {
  // She has the speaker. A hand stays on it, as it would on a car that somebody has just finished mending.
  marcia: {
    manner: { tall: 0.98, build: 1.02, arms: 0.4, lean: 0.02, curious: 0.7 }, skin: "#7b4b34", hair: "#4a4340", coat: "#6a3f63", collar: GOLD, legs: "#2f3b44", shoes: "#a8622f", skirt: 0.44, head: { draw: glasses },
    want(b, { is, on, knob, works }) {
      const rests = () => ({ at: on, pole: [0.7, -0.4, -0.3] });
      if (is !== "music") return { hands: [null, rests], beat: null };
      return works ? { hands: [() => ({ at: add(knob, [0.012 * Math.sin(b.time * 5), 0, 0.012 * Math.cos(b.time * 5)]), pole: [-0.7, -0.5, -0.2] }), rests], look: knob, lean: 0.14, crouch: 0.03 } : { hands: [null, rests] };
    },
  },
  // He came out for the bass. His hands stay behind his back until it has been away and come in again.
  errol: {
    manner: { tall: 1.05, build: 0.95, arms: 0.3, lean: -0.02, curious: 0.35, idle: 0.6 }, skin: "#5a3a2a", hair: "#6f6a64", coat: "#7a4a3a", collar: "#c9c2b2", legs: "#6a5a4a", shoes: "#8a4a2c", skirt: 0.46, head: { beard: "#7d766e", draw: felt("#4b5a4a", "#c98a3c") },
    want: (b, { back }) => { const k = smooth(back, 0.1, 0.5) * (1 - smooth(back, 2.4, 3)); return { hands: [spot(-0.05, 0.02, -0.19, [-0.95, 0, -0.35]), k > 0.02 ? spot(0.26, 0.2 + 0.44 * k, 0.2 + 0.08 * k, [0.8, -0.6, -0.1]) : spot(0.05, 0.02, -0.19, [0.95, 0, -0.35])], nod: 0.1 * k }; },
  },
  // Everything that has ever happened happened to Junior, and it takes both hands.
  junior: {
    manner: { tall: 0.97, build: 1.2, arms: 0.55, lean: 0.03, brisk: 1.15, bounce: 0.02 }, skin: "#8a5a3c", hair: "#3a3431", coat: "#2f6f7a", sleeve: "#2f6f7a", collar: "#d8c9a2", legs: "#3e4c58", shoes: "#e9e2cf", skirt: 0.84, head: { draw: cap("#c2553f") },
    want(b, { tale, waves }) {
      if (waves) return { hands: [null, spot(0.34 + 0.07 * Math.sin(b.time * 9), 0.66, 0.16, [0.8, -0.6, -0.1])] };
      const { is, since, left } = tale, s = since;
      if (is === "laughs") { const k = smooth(s, 0, 0.5) * smooth(left, 0, 0.8); return { hands: both((j) => (q) => ({ at: add(q.joints.knees[j < 0 ? 0 : 1] ?? q.at, [0, 0.1, 0]), pole: [j * 0.8, 0, -0.5] })), lean: 0.5 * k, crouch: 0.12 * k, nod: 0.12 * Math.sin(s * 17) * k, beat: null }; }
      if (is === "thinks") return { hands: [null, spot(0.05, 0.5, 0.17)], nod: -0.1, beat: null };
      // It gets bigger as it goes on, up to the part that nobody would believe.
      const big = 0.4 + 0.6 * smooth(s, 2, 14), end = smooth(left, 1.8, 1), a = Math.sin(s * 2.3) * Math.sin(s * 0.9 + 1), z = Math.sin(s * 3.1 + 1) * Math.cos(s * 0.7);
      return { hands: [spot(-0.22 - 0.16 * big * Math.abs(a) - 0.3 * end, 0.24 + 0.16 * big * z + 0.18 * end, 0.34 - 0.1 * end), spot(0.22 + 0.16 * big * Math.abs(z) + 0.3 * end, 0.24 + 0.18 * big * a + 0.18 * end, 0.34 - 0.1 * end)], lean: 0.05 + 0.05 * z, list: 0.05 * a, beat: null };
    },
  },
  // She has heard it before, and laughs before the end of it.
  paulette: {
    manner: { tall: 0.95, build: 1.12, arms: 0.4, curious: 0.8 }, skin: "#6b4230", hair: "#2f2624", coat: "#dba032", legs: "#7a3f5a", shoes: "#33383d", skirt: 0.34, head: { bun: true, draw: hoops }, extra: 1,
    dress(s) { s.tube(X, [[0, -0.045, 0, 0.031], [0, 0.05, 0, 0.039], [0, 0.052, 0, 0.033]], "#f3e7cb", { sides: 14 }); s.tube(X, [[0, -0.005, 0, 0.0362], [0, 0.03, 0, 0.0382]], "#1f6f78", { sides: 14 }); },
    want(b, { tale }) {
      const { is, since, left } = tale, k = is === "tells" ? smooth(left, 1.6, 0.4) : is === "laughs" ? smooth(left, 0, 1.2) : 0, sips = is === "thinks" ? smooth(since, 1, 1.8) * (1 - smooth(since, 3, 3.8)) : 0;
      return { hands: [k > 0.05 ? spot(-0.05, 0.3, 0.2) : null, spot(0.2 - 0.14 * sips, 0.12 + 0.4 * sips, 0.3 - 0.09 * sips)], lean: -0.2 * k, nod: -0.32 * k + 0.05 * Math.sin(b.time * 16) * k - 0.12 * sips, list: 0.03 * Math.sin(b.time * 13) * k };
    },
    carry(b) { b.put(0, add(b.joints.hands[1], [0, 0.045, 0]), { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }); },
  },
};

const HUES = ["#ff5a4a", "#ffb13c", "#ffe15a", "#5ad08a", "#4ab4ff", "#c46aff"].map(c), OFF = c("#262b33");
const WIDE = 0.62, HIGH = 1.12, DEEP = 0.42, CONES = [0.3, 0.72], SECTORS = 14, STRIP = 7;
export const TOP = HIGH + 0.075;

/** The speaker, with two cones that move and a ring of lights round each of them. It faces -z. */
function createStack(plate, casts) {
  const material = solidMaterial(plate, { near: true }), group = new THREE.Group(), box = builder(), mesh = (b) => new THREE.Mesh(b.geometry(), material);
  const BODY = c("#2a2e36"), EDGE = c("#4a515c"), CONE = c("#3c424d"), CAP = c("#6b7480"), front = -DEEP / 2;
  const facing = (x, y, z) => new THREE.Matrix4().makeRotationX(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
  box.box(0, 0.07 + HIGH / 2, 0, WIDE, HIGH, DEEP, BODY);
  for (const s of [-1, 1]) {
    for (const y of [0.09, 0.05 + HIGH]) box.box(s * (WIDE / 2 - 0.02), y, 0, 0.055, 0.055, DEEP + 0.02, EDGE);
    box.add(new THREE.CylinderGeometry(0.065, 0.065, 0.045, 18).rotateZ(Math.PI / 2), c("#1f2329"), new THREE.Matrix4().makeTranslation(s * 0.25, 0.065, 0.14));
    box.tube([[s * 0.17, HIGH + 0.05, 0.17, 0.012], [s * 0.17, HIGH + 0.2, 0.19, 0.012]], EDGE, { sides: 8 });
  }
  box.tube([[-0.18, HIGH + 0.2, 0.19, 0.016], [0.18, HIGH + 0.2, 0.19, 0.016]], EDGE, { sides: 8 });
  box.box(0, 0.035, -0.12, 0.4, 0.07, 0.08, EDGE);
  // Up on top is what she has her hand on, and a horn between the cones for whatever is higher than a bass.
  box.box(0, TOP + 0.004, -0.06, 0.4, 0.012, 0.17, EDGE);
  for (let i = 0; i < 4; i++) box.add(new THREE.CylinderGeometry(0.017, 0.02, 0.026, 14), c(i === 1 ? "#ffb13c" : "#d9d4c4"), new THREE.Matrix4().makeTranslation(-0.14 + i * 0.09, TOP + 0.022, -0.06));
  box.box(0, 0.07 + HIGH - 0.09, front - 0.004, 0.34, 0.075, 0.012, c("#14171c")); box.box(0, 0.07 + HIGH - 0.09, front - 0.012, 0.3, 0.012, 0.008, CAP);
  const cones = CONES.map((y) => {
    const b = builder();
    b.add(new THREE.CylinderGeometry(0.17, 0.1, 0.05, 30, 1, true), CONE, facing(0, 0, 0.01)); b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.004, 24), CONE, facing(0, 0, 0.03)); b.add(new THREE.SphereGeometry(0.066, 20, 10), CAP, new THREE.Matrix4().makeScale(1, 1, 0.45).setPosition(0, 0, 0.012));
    const m = mesh(b); m.position.set(0, 0.07 + y, front - 0.022); return m;
  });
  // The lights have their own colour whatever falls on them, so they are painted without the plate.
  const at = [], paint = [], add4 = (a, b, d, e) => { for (const p of [a, b, d, a, d, e]) { at.push(...p); paint.push(0, 0, 0); } };
  for (const y of CONES) for (let i = 0; i < SECTORS; i++) { const [a, b] = [i + 0.1, i + 0.9].map((k) => (k / SECTORS) * TAU), p = (r, k) => [Math.sin(k) * r, 0.07 + y + Math.cos(k) * r, front - 0.008]; add4(p(0.176, a), p(0.2, a), p(0.2, b), p(0.176, b)); }
  for (const s of [-1, 1]) for (let i = 0; i < STRIP; i++) { const y = 0.16 + (i * (HIGH - 0.16)) / STRIP, x = s * (WIDE / 2 - 0.05); add4([x - 0.011, y, front - 0.008], [x + 0.011, y, front - 0.008], [x + 0.011, y + 0.11, front - 0.008], [x - 0.011, y + 0.11, front - 0.008]); }
  const g = new THREE.BufferGeometry(), hue = new THREE.Float32BufferAttribute(paint, 3);
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("hue", hue);
  const lights = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "attribute vec3 hue; varying vec3 vHue; void main() { vHue = hue; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 vHue; void main() { gl_FragColor = vec4(vHue, 1.0); }" }));
  const whole = casts.add(mesh(box));
  group.add(whole, lights, ...cones);
  let pushed = 0, was = null;
  const tone = new THREE.Color(), one = (n, colour) => { for (let k = 0; k < 6; k++) hue.setXYZ(n * 6 + k, colour.r, colour.g, colour.b); };
  return {
    group,
    /** The colour that most of it is just now, for the pavement. */
    glow: "#ffb13c",
    /** And what is left of it on whoever is standing about, who keep most of their own colour. */
    near: "#ffd9a0",
    /** `beats` since the tune began, or null when it is off, and how hard the cones are being pushed. */
    update(dt, beats, push) {
      pushed += (push - pushed) * Math.min(1, dt * (push > pushed ? 60 : 20));
      for (const m of cones) m.position.z = front - 0.022 - 0.02 * pushed;
      // They change on the half beat and hold in between, as printed colours do.
      const step = beats === null ? null : Math.max(0, Math.floor(beats * 2)); // a tune is counted in before it is heard
      if (step === was) return;
      was = step;
      const show = step === null ? 0 : Math.floor(step / 32) % 3, base = step === null ? 0 : Math.floor(step / 8);
      const pick = (i, ring) => (step === null ? OFF : show === 0 ? ((i + step * (ring ? 1 : -1)) % 7 + 7) % 7 < 3 ? HUES[(base + ring * 2) % 6] : OFF : show === 1 ? HUES[(((i >> 1) + step) % 6 + 6) % 6] : (step + ring) % 2 ? HUES[(base + ring * 3) % 6] : tone.copy(HUES[(base + ring * 3) % 6]).multiplyScalar(0.35));
      for (let i = 0; i < SECTORS * 2; i++) one(i, pick(i % SECTORS, i < SECTORS ? 0 : 1));
      for (let i = 0; i < STRIP * 2; i++) one(SECTORS * 2 + i, step === null || (i % STRIP) > [6, 2, 4, 1][step % 4] ? OFF : HUES[(base + 4) % 6]);
      hue.needsUpdate = true;
      this.glow = `#${HUES[base % 6].getHexString()}`; this.near = `#${tone.set("#ffe2b8").lerp(HUES[base % 6], 0.3).getHexString()}`;
    },
  };
}
function chair(material) {
  const b = builder(), POLE = c("#8c98a0"), CLOTH = c("#c2553f");
  for (const s of [-1, 1]) { b.tube([[s * 0.25, 0.01, -0.22, 0.011], [s * 0.25, 0.45, 0.18, 0.011]], POLE, { sides: 7 }); b.tube([[s * 0.25, 0.01, 0.24, 0.011], [s * 0.25, 0.45, -0.2, 0.011]], POLE, { sides: 7 }); b.tube([[s * 0.25, 0.42, 0.17, 0.011], [s * 0.25, 0.9, 0.29, 0.011]], POLE, { sides: 7 }); b.box(s * 0.27, 0.64, 0.0, 0.05, 0.02, 0.4, POLE); }
  b.box(0, 0.445, 0, 0.48, 0.022, 0.4, CLOTH);
  b.quad([-0.24, 0.6, 0.222], [0.24, 0.6, 0.222], [0.24, 0.9, 0.292], [-0.24, 0.9, 0.292], CLOTH); b.quad([0.24, 0.6, 0.228], [-0.24, 0.6, 0.228], [-0.24, 0.9, 0.298], [0.24, 0.9, 0.298], CLOTH);
  return new THREE.Mesh(b.geometry(), material);
}

const TEMPO = 70 / 60, NEAR = 3.4; // beats a second where nobody can hear them, and metres at which somebody on foot has come over
/** All of them together. `person` makes one out of a look, and `ground` is how high the ground is. */
export function createFriends({ there, person, plate, casts, ground, group, seen, calm }) {
  const stack = createStack(plate, casts), seat = casts.add(chair(solidMaterial(plate, { near: true }))), all = new THREE.Group(), { box, people } = there;
  const stand = (o, { x, y, yaw }) => { o.position.set(x, ground(x, -y), -y); o.rotation.y = -yaw; o.updateMatrixWorld(true); };
  const high = ground(box.x, -box.y), e = Math.sin(box.yaw), n = Math.cos(box.yaw), onTop = (right, fore) => [box.x + n * right + e * fore, high + TOP + 0.03, -(box.y - e * right + n * fore)];
  const on = onTop(-0.2, -0.04), knob = onTop(-0.04, 0.06);
  stand(stack.group, box);
  const folk = people.map((one) => { const p = person(LOOKS[one.id]); if (one.sits) stand(seat, one); all.add(p.mesh); return { ...one, p, up: false }; });
  all.add(stack.group, seat);
  all.visible = false;
  group.add(all);
  let out = null, clock = 0, back = 9, worked = false, greeted = 0, fresh = true, last = null;
  return {
    get out() { return out; },
    /** What the speaker throws on the pavement, for draw/night.js. */
    get glows() { return all.visible && out === "music" ? [{ x: box.x + e * 0.2, y: box.y + n * 0.2, out: [e, n], half: 0.5, deep: 3.4, spread: 0.35, hue: stack.glow }, { x: there.middle.x, y: there.middle.y, out: [e, n], half: 5.2, deep: 4.4, hue: stack.near, round: 0.52 }] : []; },
    get folk() { return all.visible ? [...folk.map(({ p, sits }) => ({ x: p.at[0], y: -p.at[2], r: sits ? 0.34 : 0.25 })), { x: box.x, y: box.y, r: 0.36 }] : []; },
    /** Whoever looks has only just got here, so whoever is out is out already. */
    settle() { fresh = true; },
    /**
     * `is` says whether they are out, and with the music on. Nobody turns up or goes while they are being looked at.
     * `beats` and `push` are the music's, `turning` is whether the echo is being worked, and `foot` where somebody on foot is.
     */
    move(dt, { is, t, beats = null, push = 0, turning = false, foot = null, eyes }) {
      // Nor do they if the clock has been put on by hand, when they have been there all the time.
      const jumps = fresh || last === null || Math.abs(t - last) > 5;
      if (!jumps && !is !== !out && Math.hypot(eyes[0] - box.x, eyes[2] + box.y) < 200 && seen(there.middle.x, there.middle.y)) is = out && "goodbyes";
      else out = is;
      fresh = false;
      last = t;
      all.visible = !!is;
      if (!is) return;
      clock += dt;
      const steps = is === "music" ? beats ?? clock * TEMPO : null, near = foot && Math.hypot(foot.x - there.middle.x, foot.y - there.middle.y) < NEAR, tale = story(clock);
      greeted = near ? greeted + dt : 0;
      // The echo has been let go of, and the bass is back.
      const works = is === "music" && (beats === null ? clock % 41 > 34 : turning);
      back = works ? 0 : worked ? 0.001 : back + (back ? dt : 0);
      if (!worked && !back) back = 9;
      worked = works;
      stack.update(dt, steps === null ? null : calm ? 0 : steps, calm ? 0 : beats === null && steps !== null ? 0.4 * (0.5 + 0.5 * Math.cos(steps * TAU)) ** 3 : push);
      for (const f of folk) {
        const { p, id } = f, at = [f.x, -f.y];
        if (!f.up) { if (f.sits) p.sitDown({ at: [f.x, ground(f.x, -f.y) + 0.535, -f.y], yaw: f.yaw, stand: at }); else p.place(...at, f.yaw); p.show(); }
        const listens = tale.is !== "thinks" && id !== "errol" ? folk[2].p.body.eyes : null, turns = folk[[3, 1, 0][Math.floor(clock / 2.9) % 3]].p.body.eyes, box1 = Math.atan2(box.x - f.x, box.y - f.y);
        const much = { marcia: 0.4, errol: 0.3, junior: 0.6, paulette: 0.35 }[id];
        const want = {
          is, on, knob, works, back, tale, waves: near && id === "junior" && greeted < 2.6,
          to: f.sits ? undefined : at, face: id === "marcia" && works ? f.yaw + clamp(turnTo(f.yaw, box1), -1, 1) : f.yaw, sit: f.sits ? p.body.seat : undefined,
          look: near && (id !== "errol" || greeted < 1.6) ? eyes : id === "junior" ? turns : listens,
          beat: steps === null || calm ? null : { steps, much },
        };
        if (!f.up) { f.up = true; p.move(1.5, want); }
        p.move(dt, want);
      }
    },
  };
}
