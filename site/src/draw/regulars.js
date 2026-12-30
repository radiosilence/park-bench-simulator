import * as THREE from "three";
import { BONE } from "./body.js";
import { add, ahead, across, axes, clamp, cross, from, lerp, mix, part, smooth, sub, turnTo, unit, Spring, Springs, TAU } from "./motion.js";
import { bobble, both, cap, hang, restBeside, setDown, string } from "./people.js";
import { shade } from "./skin.js";
import { createBird } from "./plumage.js";
import { createRota, createVisit, DEBTOR, WET } from "../sim/regulars.js";
import { findWays } from "../sim/ways.js";

// The regulars of Catford: what they look like and how they do what sim/regulars.js has them do. `want.doing` is that, and
// `want.since` how many seconds they have been at it.
const X = BONE.extra, DARK = "#2f3b44", STEEL = "#8c98a0", TIN = "#d9d4c4";
const NOWHERE = { x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0] };
const away = (b, i) => b.put(i, b.at, NOWHERE);
/** Axes for something held upright in a hand, or along a direction. */
const upright = (yaw, y) => { const x = unit(cross(ahead(yaw), y)); return { x, y, z: cross(x, y) }; };
const spot = (r, u, f, pole = [Math.sign(r) * 0.7, -0.7, -0.3]) => (b) => ({ at: b.chestAt(r, u, f), pole });
const can = (s, i) => { s.tube(X + i, [[0, -0.075, 0, 0.026], [0, -0.07, 0, 0.032], [0, 0.07, 0, 0.032], [0, 0.082, 0, 0.026]], "#6d8f86", { sides: 14 }); s.tube(X + i, [[0, -0.02, 0, 0.0326], [0, 0.03, 0, 0.0326]], "#f3e7cb", { sides: 14 }); };
/** A can in a hand: up to the mouth, or held out towards somebody, as `k` goes from 0 to 1. */
const HOLDS = { low: (s) => spot(s * 0.24, 0.12, 0.3), out: (s) => spot(s * 0.2, 0.42, 0.46), mouth: (s) => spot(s * 0.05, 0.56, 0.2) };
const blend = (a, b, k) => (body) => { const p = a(body), q = b(body); return { at: lerp(p.at, q.at, k), pole: q.pole }; };
const toast = (s, t) => (t < 3 ? blend(HOLDS.low(s), HOLDS.out(s), smooth(t, 0, 0.7)) : blend(HOLDS.out(s), HOLDS.mouth(s), smooth(t, 3, 3.8) * (1 - smooth(t, 5.6, 6.3))));

// Four in a bar, as a right hand beats it.
const BAR = [[0.2, 0.1, 0.4], [0.06, 0.25, 0.42], [0.46, 0.27, 0.36], [0.26, 0.54, 0.34]];
function beaten(steps, side, much) { const n = Math.floor(steps), k = steps - n, a = BAR[((n % 4) + 4) % 4], b = BAR[(((n + 1) % 4) + 4) % 4], e = smooth(k, 0.1, 1), at = lerp(a, b, e); return spot(side * mix(0.26, at[0], much), mix(0.28, at[1], much) + 0.05 * Math.sin(Math.PI * k) * much, at[2]); }

export const REGULARS = {
  mags: {
    manner: { speed: 0.95, cycle: 1.02, tall: 0.96, build: 1.05, arms: 0.45, lean: 0.02, hips: 1.1, sway: 0.7, brisk: 1.1 }, coat: "#d9a23a", legs: "#6a4f6f", shoes: "#e9e2cf", sole: "#c2553f", hair: "#cfc9bd", skirt: 0.36, head: { bun: true, long: 0.02 }, extra: 1,
    dress(s, p) {
      // A road worker's waistcoat over a dressing gown.
      const H = p.hip, t = p.tall;
      s.tube(BONE.chest, [[0, H + 0.13 * t, 0.004, 0.172], [0, H + 0.28 * t, 0.004, 0.176], [0, H + 0.4 * t, 0.004, 0.164]], "#e8703a", { sides: 22, squash: 0.76 });
      for (const y of [0.17, 0.27]) s.tube(BONE.chest, [[0, H + y * t, 0.004, 0.1795], [0, H + (y + 0.035) * t, 0.004, 0.18]], "#f1efda", { sides: 22, squash: 0.76 });
      s.tube(X, [[0, -0.05, 0, 0.0095], [0, 0.22, 0, 0.0085]], "#ecc98f", { sides: 7 }); s.ball(X, 0, 0.265, 0, 0.03, 0.05, 0.012, "#ecc98f");
    },
    want(b, { doing, beat, since, cue }) {
      if (doing === "hushes") { const d = smooth(since, 0.3, 4.5) - smooth(since, 6.8, 7.8); return { hands: both((k) => spot(k * 0.3, mix(0.56, 0.2, d) + 0.025 * Math.sin(since * 7 + k), 0.4)), crouch: 0.12 * d, nod: mix(-0.35, 0.12, d), lean: 0.12 * d }; }
      if (doing !== "conducts" && doing !== "leads") return doing === "beside" ? null : { hands: [null, spot(0.24, 0.12, 0.28)] };
      const steps = doing === "leads" && beat ? beat.steps : b.time * 1.35, much = smooth(since, 0, 0.8), left = cue?.what === "holds" ? spot(-0.24, 0.5, 0.44, [-0.7, -0.5, -0.2]) : cue?.what === "brings" ? blend(spot(-0.6, 0.42, 0.24), spot(-0.06, 0.34, 0.4), smooth(part(cue.since / 1.5), 0.1, 0.8)) : beaten(steps, -1, 0.45 * much);
      return { hands: [left, beaten(steps, 1, much)], beat: null, nod: 0.05 * Math.cos(TAU * steps), lean: 0.05 + 0.03 * Math.sin((Math.PI * steps) / 4), list: 0.05 * Math.sin((Math.PI * steps) / 2) };
    },
    carry(b) { const h = b.joints.hands[1], arm = unit(sub(h, b.joints.elbows[1])); b.put(0, h, upright(b.yaw.x, unit(add(arm, [0, 1, 0], 0.55)))); },
  },
  tony: {
    manner: { speed: 1.05, cycle: 1.02, arms: 0.5, tall: 1.03, lean: 0.03, bounce: 0.026, curious: 0.8 }, coat: "#3b4f6e", legs: "#8a8f94", hair: "#4a3b32", shoes: "#e9e2cf", skirt: 0.8, head: { beard: "#5b4a3e", draw: bobble("#3f7580", "#e6b04a") }, extra: 4,
    dress(s) {
      s.cord([X, X + 1, X + 2], 0.009, "#c2553f");
      const ring = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [Math.cos(a) * 0.072, Math.sin(a) * 0.078, 0, 0.0115]; });
      s.tube(X + 3, ring, "#c2553f", { sides: 7 }); s.disc(X + 3, 0, -0.105, 0, 0.021, 0.006, "#e6b04a", 12);
    },
    things: () => ({ duke: new Duke() }),
    want(b, { doing, since }, { duke }) {
      if (!duke.at) return null;
      const lead = () => { const pull = sub(duke.collar(b), b.chestAt(0.2, 0, 0.1)), far = Math.hypot(...pull); return { at: add(b.chestAt(0.24, 0.02, 0.2), pull, (0.12 * clamp(far - 0.8, 0, 1)) / far), pole: [0.6, -0.7, -0.4] }; };
      if (doing === "covers") { const d = smooth(since, 0.2, 1.2) * (1 - smooth(since, 7, 7.8)), over = add(duke.collar(b), [0, 0.42, 0]); return { hands: [d > 0.4 ? () => ({ at: over, pole: [-0.7, 0.1, -0.4] }) : null, lead], crouch: 0.16 * d, lean: 0.42 * d, nod: 0.2 * d }; }
      if (doing !== "tidies") return { hands: [null, lead] };
      const down = smooth(since, 0, 1) * (1 - smooth(since, 3.2, 4.4)), f = ahead(b.yaw.x), low = [b.at[0] + f[0] * 0.45, b.at[1] + 0.05, b.at[2] + f[2] * 0.45];
      return { hands: [down > 0.4 ? () => ({ at: low, pole: [-0.6, -0.5, -0.4] }) : null, lead], crouch: 0.42 * down, lean: 0.62 * down, nod: 0.3 * down };
    },
    carry(b, dt, want, { duke }) {
      duke.move(b, dt, want.doing);
      const a = add(b.joints.hands[1], [0, -0.04, 0]), z = duke.collar(b), far = Math.hypot(...sub(z, a)), m = lerp(a, z, 0.5);
      // It is held up at the far end by a dog's neck.
      string(b, 0, a, [m[0], m[1] - Math.max(0.01, 1.35 - far) * 0.3, m[2]], add(z, [0, 0.075, 0]));
      b.put(3, z, axes(duke.yaw.x, 0.35 + duke.low.x * 0.7, 0.05 * Math.sin(duke.far * 9)));
    },
  },
  dennis: {
    manner: { speed: 1.0, cycle: 0.96, arms: 0.6, build: 1.14, tall: 0.97, lean: 0.06, bounce: 0.034, sway: 0.75, crouch: 0.03 }, coat: "#b8453a", legs: "#7d8a92", hair: "#b9b4a6", shoes: "#3e4c58", skirt: 0.82, open: false, short: true, head: { beard: "#c9c4b6" }, extra: 2,
    dress(s, p) { // the towel, round the neck or over the head
      const N = p.hip + p.neck, t = p.tall, W = "#f1ead6";
      s.tube(X, [[0, N - 0.045, 0.006, 0.108], [0, N - 0.005, 0.014, 0.102], [0, N + 0.012, 0.016, 0.085]], W, { sides: 16, squash: 0.95 });
      for (const k of [-1, 1]) { s.box(X, k * 0.075, N - 0.19 * t, -0.125 * p.build ** 0.5, 0.075, 0.27, 0.018, W); s.box(X, k * 0.075, N - 0.28 * t, -0.128 * p.build ** 0.5, 0.0755, 0.018, 0.019, "#3f7580"); }
      s.ball(X + 1, 0, 0.155, 0.022, 0.112, 0.1, 0.118, W);
      for (const k of [-1, 1]) { s.box(X + 1, k * 0.105, 0.05, 0.02, 0.02, 0.2, 0.17, W); s.box(X + 1, k * 0.106, -0.03, 0.02, 0.0205, 0.018, 0.171, "#3f7580"); }
    },
    want(b, { doing, since, beat }) {
      const jab = Math.max(0, Math.sin(b.time * 5.2)) ** 6, fists = [(q) => spot(-0.13, 0.43 + 0.03 * Math.sin(b.time * 5), 0.3 + 0.16 * jab)(q), (q) => spot(0.14, 0.4 + 0.03 * Math.cos(b.time * 5), 0.26)(q)];
      if (doing === "squares") return { hands: fists, crouch: 0.05 };
      if (doing === "warns") return { hands: [null, spot(0.33 + 0.07 * Math.sin(since * 6.5) * smooth(since, 0.4, 0.8) * (1 - smooth(since, 2.4, 3)), 0.46, 0.34)], nod: 0.06 * Math.sin(since * 6.5) };
      if (doing === "dances") return { hands: fists, beat };
      if (doing === "towels") return { hands: both((k) => (q) => ({ at: from(q.neck, q.skull, k * 0.12, 0.17 + 0.035 * Math.sin(since * 13 + k), 0), pole: [k, 0.1, -0.1] })), nod: 0.28, lean: 0.08 };
      if (doing === "stares") { const d = smooth(since, 0, 1.2); return { crouch: 0.34 * d, lean: 0.78 * d, nod: -0.35 * d, hands: both((k) => (q) => { const f = ahead(q.yaw.x), r = across(q.yaw.x), hip = q.joints.knees[k > 0 ? 1 : 0] ?? q.at; return { at: [hip[0] + r[0] * k * 0.03 - f[0] * 0.02, hip[1] + 0.09, hip[2] + r[2] * k * 0.03 - f[2] * 0.02], pole: [k * 0.9, -0.2, -0.3] }; }) }; }
      // Both hands on the head, and then a hand held out to the winner.
      if (doing === "loses") return since < 2.6 ? { hands: both((k) => spot(k * 0.1, 0.72, 0.02, [k, 0.1, -0.1])), nod: 0.25, lean: -0.08 } : { hands: [null, spot(0.16, 0.24, 0.44)], lean: 0.2, nod: 0.3 };
      return null;
    },
    carry(b, dt, { doing, since }) {
      const up = doing === "towels" && since > 0.35 && since < 5.7, { p, waist, trunk, neck, skull } = b;
      if (up) away(b, 0); else b.put(0, from(waist, trunk, 0, -p.hip - p.waist, 0), trunk);
      if (up) b.put(1, neck, within(skull, 0.16 * Math.sin(since * 13))); else away(b, 1);
    },
  },
  colette: {
    manner: { speed: 0.72, cycle: 1.08, arms: 0.3, tall: 1.05, build: 0.92, lean: -0.02, hips: 0.9, crouch: 0.02, curious: 0.4 }, coat: "#4c7a55", legs: "#3e4c58", hair: "#a8482f", shoes: "#33485c", skirt: 0.3, head: { long: 0.07 }, collar: "#efe2c4", extra: 1,
    dress(s) { s.tube(X, [[0.012, -0.14, 0.012, 0.011], [0, -0.03, 0.01, 0.014]], DARK, { sides: 7 }); s.box(X, 0, 0.045, 0.012, 0.18, 0.115, 0.035, "#e6b04a"); s.box(X, 0, 0.045, -0.009, 0.16, 0.095, 0.008, "#c5dbe0"); s.box(X, 0.03, 0.045, -0.0135, 0.02, 0.085, 0.001, "#f4f7f2"); },
    want(b, { doing, since }) {
      if (doing === "beside") return { hands: [null, spot(0.2, 0.36, 0.34)] };
      if (doing === "wipes") return { hands: [spot(0.12 + 0.05 * Math.sin(since * 7), 0.4 + 0.02 * Math.sin(since * 14), 0.29), spot(0.14, 0.32, 0.36)], look: b.trunk && b.chestAt(0.13, 0.4, 0.36), nod: 0.15 };
      const sweep = doing === "checks" ? 0.06 * Math.sin(since * 1.3) : 0, near = doing === "hides" ? 0.08 : 0;
      return { hands: [doing === "hides" ? spot(-0.16, 0.3, 0.3) : null, spot(0.4 + sweep, 0.52 - near, 0.3)], crouch: doing === "hides" ? 0.1 : 0, ...(doing === "hides" ? null : { look: b.chestAt(0.4 + sweep, 0.62, 0.3) }) };
    },
    /** The glass is turned to the one who is looking into it. */
    carry(b) { const h = add(b.joints.hands[1], [0, 0.1, 0]), to = b.eyes ? sub(b.eyes, h) : [0, 0, 1], yaw = Math.atan2(to[0], -to[2]); b.put(0, h, axes(yaw, clamp(-Math.atan2(to[1], Math.hypot(to[0], to[2])), -0.6, 0.6))); },
  },
  doreen: {
    manner: { speed: 0.9, cycle: 1.0, arms: 0.3, tall: 0.9, build: 1.12, lean: 0.07, stoop: 0.25, hips: 1.1, sway: 0.8, curious: 1.2 }, coat: "#c9b27c", legs: "#7a5a4a", hair: "#d8d2c4", skirt: 0.42, shoes: "#3b322e", extra: 3,
    head: { draw: ({ b }) => { const S = "#7f4f73"; b(0, 0.196, 0.024, 0.0955, 0.092, 0.095, S, { fine: 20 }); b(0, 0.13, 0.05, 0.084, 0.09, 0.058, S); for (const k of [-1, 1]) b(k * 0.066, 0.115, -0.006, 0.026, 0.07, 0.05, S); b(0, 0.052, -0.048, 0.026, 0.018, 0.016, S); } },
    dress(s) {
      s.box(X, 0, 0.012, 0, 0.13, 0.014, 0.18, "#b2455e"); s.box(X, 0, 0.0205, 0, 0.118, 0.004, 0.168, "#f7f0dc"); for (const z of [-0.05, -0.02, 0.01, 0.04]) s.box(X, -0.01, 0.0232, z, 0.08, 0.001, 0.005, "#8d9aa3");
      s.tube(X + 1, [[0, -0.06, 0, 0.0045], [0, 0.07, 0, 0.0045]], "#e6b04a", { sides: 6 });
      for (const k of [-0.06, 0.06]) s.tube(X + 2, [[0, 0, 0, 0.008], [0, -0.17, k, 0.008]], DARK, { sides: 5 }); s.box(X + 2, 0, -0.27, 0, 0.11, 0.2, 0.26, "#4a3a44"); s.box(X + 2, 0, -0.185, 0, 0.115, 0.03, 0.265, "#5c4855"); s.ball(X + 2, 0.06, -0.2, 0, 0.008, 0.012, 0.018, "#e6b04a");
    },
    things: () => ({ swing: hang(0.3, 1.7, 0.34) }),
    want(b, { doing, since, wet }) {
      const book = spot(-0.12, 0.2, 0.3), open = b.trunk ? b.chestAt(-0.1, 0.2, 0.34) : b.at;
      if (doing === "minds" || (wet && !["advises", "asks"].includes(doing))) return { hands: [spot(-0.03, 0.27, 0.15, [-0.8, -0.6, -0.2]), spot(0.05, 0.2, 0.17, [0.8, -0.6, -0.2])], lean: 0.12, nod: 0.18 + 0.05 * Math.sin(since * 1.7) };
      if (doing === "writes" || doing === "beside") return { hands: [book, (q) => spot(0.04 + 0.022 * Math.sin(q.time * 9), 0.24 + 0.008 * Math.sin(q.time * 23), 0.31)(q)], look: open, nod: 0.12 };
      if (doing === "asks") return { hands: [spot(-0.16, 0.12, 0.26), spot(0.12, 0.2 + 0.015 * Math.sin(since * 2), 0.5)], lean: 0.24, nod: 0.12 };
      if (doing === "advises") return { hands: [spot(-0.16, 0.12, 0.26), spot(0.3 + 0.05 * Math.sin(since * 7) * Math.max(0, Math.sin(since * 1.6)), 0.46, 0.34)], tilt: 0.1 };
      return { hands: [spot(-0.16, 0.12, 0.26), null] };
    },
    carry(b, dt, { doing, wet }, t) {
      const [l, r] = b.joints.hands, a = b.trunk, hid = doing === "minds" || wet, writes = !hid && (doing === "writes" || doing === "beside"), tip = axes(b.yaw.x, writes ? -0.5 : -1.2);
      if (hid) away(b, 0); else b.put(0, from(l, a, 0.05, 0.02, 0.05), tip);
      if (writes) b.put(1, from(r, a, 0, 0.03, 0.03), upright(b.yaw.x, unit([a.front[0] * 0.3 + 0.2, 1, a.front[2] * 0.3]))); else away(b, 1);
      // The bag hangs from the crook of the arm, and goes on the ground when she sits.
      const crook = lerp(b.joints.elbows[0], l, 0.3), down = setDown(b), at = lerp(crook, restBeside(b, 0, 0.375), down);
      b.put(2, at, t.swing(at, b.yaw.x, dt));
    },
  },
  perry: {
    manner: { speed: 0.85, cycle: 1.12, arms: 0.35, tall: 1.06, build: 1.0, lean: -0.05, bounce: 0.02, sway: 0.6, brisk: 0.85 }, coat: "#7a2f46", legs: "#59646b", hair: "#8a8378", shoes: "#2f2622", skirt: 0.52, collar: "#efe2c4", head: { beard: "#a39b8d", draw: cap("#33485c") }, extra: 6,
    dress(s, p) {
      // The chain of office: ring pulls, and the lid of a tin.
      const N = p.hip + p.neck, w = 0.55 * p.build + 0.45, R = 0.158 * p.tall * w;
      for (let i = -7; i <= 7; i++) { const a = i / 7, x = Math.sin(a * 1.25) * 0.108, y = N - 0.055 - 0.2 * Math.cos((a * Math.PI) / 2) ** 0.8, z = -Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) * R * 0.74 - 0.012; s.on(BONE.chest, (q) => q.add(new THREE.TorusGeometry(0.012, 0.0042, 5, 12), shade(i % 2 ? TIN : STEEL, 1), new THREE.Matrix4().makeTranslation(x, y, z))); }
      s.on(BONE.chest, (q) => q.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 20).rotateX(Math.PI / 2), shade("#e6b04a", 1), new THREE.Matrix4().makeTranslation(0, N - 0.285, -R * 0.74 - 0.014)));
      can(s, 0);
      for (const [i, k] of [[1, 1], [2, -1]]) { s.box(X + i, k * 0.012, 0.075, 0, 0.012, 0.15, 0.006, STEEL); s.on(X + i, (q) => q.add(new THREE.TorusGeometry(0.02, 0.006, 6, 14), shade("#c2553f", 1), new THREE.Matrix4().makeTranslation(-k * 0.02, -0.03, 0))); }
      s.cord([X + 3, X + 4, X + 5], 0.013, "#ee6a50", { sides: 6, squash: 2.4 });
    },
    want(b, { doing, since }) {
      if (doing === "toasts") return { hands: [toast(-1, since), null], nod: -0.3 * smooth(since, 3.2, 3.9) * (1 - smooth(since, 5.6, 6.2)) };
      if (doing === "speaks") return { hands: [spot(-0.3, 0.3, 0.32), spot(0.34 + 0.1 * Math.sin(since * 2.1), 0.42 + 0.1 * Math.sin(since * 3.2), 0.34)], nod: -0.1, lean: -0.05 };
      if (doing === "opens") { const k = smooth(since, 0.4, 1.6) - smooth(since, 5.4, 6.4); return { hands: both((s) => blend(HOLDS.low(s), spot(s * 0.52, 0.66, 0.2, [s, -0.4, -0.2]), k)), nod: -0.4 * k, lean: -0.1 * k }; }
      if (doing === "snips") return { hands: [spot(-0.3, 0.3, 0.34), spot(0.02, 0.32, 0.4)], nod: 0.1 };
      if (doing === "bows") { const k = Math.sin(Math.PI * clamp(since / 2.8, 0, 1)) ** 0.8; return { hands: [spot(-0.34, 0.12, 0.05), spot(0.06, 0.2, 0.24)], lean: 0.75 * k, nod: 0.35 * k }; }
      if (doing === "attends") return { hands: [spot(-0.22, 0.02, 0.02, [-0.6, -0.6, -0.5]), spot(-0.04, 0.36, 0.17)], lean: -0.04, look: false, nod: -0.1, beat: null };
      return { hands: [HOLDS.low(-1), null] };
    },
    things: () => ({ end: new Springs(2.2, 0.35), set: false }),
    carry(b, dt, { doing, since }, t) {
      const [l, r] = b.joints.hands, a = b.trunk, front = axes(b.yaw.x), tips = doing === "toasts" ? 0.9 * smooth(since, 3.2, 4) * (1 - smooth(since, 5.6, 6.2)) : 0;
      b.put(0, from(l, a, 0, 0.05, 0.05), axes(b.yaw.x, -tips));
      const out = ["speaks", "snips"].includes(doing), wide = doing === "snips" ? 0.4 * Math.abs(Math.sin(since * 4)) * (since < 1.6 ? 1 : 0) + 0.04 : 0.12;
      if (out) for (const [i, k] of [[1, 1], [2, -1]]) b.put(i, from(r, a, 0, 0.05, 0.03), within(axes(b.yaw.x + Math.PI / 2, doing === "snips" ? 1.2 : 0.2), k * wide)); else for (const i of [1, 2]) away(b, i);
      // A ribbon from hand to hand, until it is cut.
      if (!out) { t.set = false; for (const i of [3, 4, 5]) away(b, i); return; }
      const cut = doing === "snips" && since > 1, far = cut ? from(l, front, 0.05, -0.5, 0.02) : from(l, front, 0.62, -0.03, 0.04);
      if (!t.set) { t.end.set(far); t.set = true; }
      const z = t.end.to(far, dt), m = lerp(l, z, 0.5);
      string(b, 3, l, [m[0], m[1] - (cut ? 0 : 0.09), m[2]], z);
    },
  },
};
/** Axes turned about their own front. */
function within(a, by) { const c = Math.cos(by), s = Math.sin(by); return { x: add([a.x[0] * c, a.x[1] * c, a.x[2] * c], a.y, s), y: add([a.y[0] * c, a.y[1] * c, a.y[2] * c], a.x, -s), z: a.z }; }

/** How each goes along in the rain: how much faster, and how far down in the collar. The others go as they were going. */
const SOAKED = { tony: [1.15, 0.6], dennis: [1.3, 1], doreen: [1.35, 1.2], phils: [1.25, 0.6] };
const soaked = (id, rain, manner) => (rain > WET && SOAKED[id] ? { speed: (manner?.speed ?? CARRY.speed) * SOAKED[id][0], lean: 0.1 * SOAKED[id][1], nod: 0.2 * SOAKED[id][1] } : null);
const CARRY = { speed: 0.66, cycle: 1.14, push: 0.35, strike: 0.08, lean: 0, crouch: 0.05, arms: 0, bounce: 0.012, curious: 0.5, sway: 0.75, brisk: 1.1 };
/** The Phils, in the order they walk. */
export const PHILS = [
  { manner: { ...CARRY, build: 1.18, tall: 1.03 }, coat: "#5a6f8f", legs: "#4d5a62", hair: "#6b5a4a", skirt: 0.8, head: { beard: "#7a6857" } },
  { manner: { ...CARRY, tall: 0.95, build: 0.92 }, coat: "#a8713f", legs: "#3e4c58", skin: "#a8714e", hair: "#2f2622", skirt: 0.72, head: { draw: cap("#c2553f") } },
];

/** Duke, as far as there is anything to go by: a collar at the height of a neck, which goes where it likes. */
class Duke {
  constructor() { this.at = null; this.yaw = new Spring(1.6, 0.8); this.vx = new Spring(1.5); this.vz = new Spring(1.5); this.low = new Spring(1.7, 0.7); this.far = 0; this.nose = 0; }
  place(b) { this.at = null; this.move(b, 0); }
  move(b, dt, doing) {
    const s = ahead(b.yaw.x), r = across(b.yaw.x), seated = b.seated > 0.5, stops = doing === "waits" || doing === "tidies" || doing === "covers";
    const on = seated ? -0.12 : doing === "covers" ? 0.55 : stops ? 0.75 : doing === "dances" ? 0.7 : 0.85 + b.speed * 0.35, side = seated ? 0.1 : doing === "covers" ? -0.22 : stops ? 0.55 : 0.3, goal = [b.at[0] + s[0] * on + r[0] * side, 0, b.at[2] + s[2] * on + r[2] * side];
    if (!this.at || Math.hypot(goal[0] - this.at[0], goal[2] - this.at[2]) > 4) { this.at = goal; this.yaw.set(b.yaw.x); this.vx.set(0); this.vz.set(0); }
    if (dt <= 0) return;
    const dx = goal[0] - this.at[0], dz = goal[2] - this.at[2], v = Math.min(2.4, Math.hypot(dx, dz) * 2.6), l = Math.hypot(dx, dz) || 1;
    this.at[0] += this.vx.to((dx / l) * v, dt) * dt; this.at[2] += this.vz.to((dz / l) * v, dt) * dt;
    const speed = Math.hypot(this.vx.x, this.vz.x);
    this.far += speed * dt; this.nose += dt;
    if (speed > 0.25) this.yaw.bear(Math.atan2(this.vx.x, -this.vz.x), dt); else this.yaw.to(this.yaw.x, dt);
    this.low.to(seated ? 1.25 : doing === "waits" ? 1 + 0.12 * Math.sin(this.nose * 11) * Math.max(0, Math.sin(this.nose * 1.3)) : 0, dt);
  }
  collar(b) { const { at, low, far } = this; return [at[0], b.ground(at[0], at[2]) + 0.44 - 0.27 * low.x + 0.018 * Math.sin(far * 13), at[2]]; }
}

/** The pigeon that Dennis is up against. It comes down, looks at him with one eye and then the other, and leaves on foot. */
function createPigeon({ plate, casts, ground, group, calm }) {
  const bird = createBird(plate, "pigeon", {}, { ground, seed: 5, calm }), at = [0, 0, 0];
  let state = null, since = 0, yaw = 0, from0 = null, spot0 = null, peck = 0, speed = 0;
  group.add(bird.root); casts.add(bird.mesh); bird.root.visible = false;
  const to = (s) => { state = s; since = 0; };
  return {
    get here() { return !!state; }, get at() { return at; }, get root() { return bird.root; },
    get head() { return bird.head; },
    /** Has it fly in from `far` metres beyond the place where it will stand, facing `turn`. */
    come(x, z, turn) { spot0 = [x, ground(x, z), z]; yaw = turn; const b = ahead(turn + Math.PI + 0.5); from0 = [x + b[0] * 7, spot0[1] + 3.6, z + b[2] * 7]; at.splice(0, 3, ...from0); bird.body.reset(); to("flies"); bird.root.visible = true; },
    leave() { if (state && state !== "leaves" && state !== "off") to("leaves"); },
    gone() { state = null; bird.root.visible = false; },
    move(dt) {
      if (!state) return;
      since += dt;
      const pose = {};
      let air = false, turn = yaw;
      if (state === "flies") {
        const k = clamp(since / 1.7, 0, 1), e = 1 - (1 - k) ** 1.7;
        at[0] = mix(from0[0], spot0[0], e); at[2] = mix(from0[2], spot0[2], e); at[1] = mix(from0[1], spot0[1], 1 - (1 - k) ** 1.4);
        air = k < 1; turn = Math.atan2(spot0[0] - from0[0], -(spot0[2] - from0[2]));
        Object.assign(pose, { air: true, power: k > 0.6 ? 1 : 0.35, land: smooth(k, 0.6, 0.9), tuck: 1 - smooth(k, 0.5, 0.8), lean: mix(0.1, 0.9, smooth(k, 0.55, 0.9)), fan: smooth(k, 0.55, 0.9) });
        if (k >= 1) { to("stands"); bird.yawed = turn; }
      } else if (state === "stands") {
        // It has an eye on each side, and uses them in turn.
        pose.turn = [0.95, -0.95, 0.95, 0.1][Math.floor(since / 1.9) % 4]; pose.tilt = 0.12 * Math.sin(Math.floor(since / 0.95) * 2.1); pose.lean = 0.5;
      } else if (state === "leaves") {
        speed = mix(speed, 0.34, 1 - Math.exp(-dt * 4)); yaw += 0.9 * dt * (since < 2 ? 1.5 : 0); turn = yaw;
        const f = ahead(yaw); at[0] += f[0] * speed * dt; at[2] += f[2] * speed * dt; at[1] = ground(at[0], at[2]);
        if (since > 3 && since < 4) speed *= Math.exp(-dt * 12);
        if (since > 3.2) peck += dt * 1.6 * (since < 4.4 ? 1 : 0);
        if (since > 6) { peck = Math.ceil(peck); from0 = [...at]; to("off"); }
      } else if (state === "off") {
        const k = since, f = ahead(yaw), v = 5 * smooth(k, 0.1, 1);
        at[0] += f[0] * v * dt; at[2] += f[2] * v * dt; at[1] += 2.1 * smooth(k, 0.1, 0.7) * dt; air = true;
        Object.assign(pose, { air: true, power: 1, tuck: smooth(k, 0.2, 0.7), lean: 0.35 });
        if (k > 5) this.gone();
      }
      if (state !== "leaves") speed = 0;
      if (state) bird.move(dt, at, turn, bird.size, { air, lift: Math.max(0, at[1] - ground(at[0], at[2])), pecks: peck, pose });
    },
  };
}

/**
 * Has them come, one at a time and sometimes two. `person(id)` makes somebody or gives them back, `go` moves them, and
 * `lanes` are the street's, for whoever is conducting it. What they have begun is added to `events` as { id, what }.
 */
export function createRegulars({ date, person, go, free, parted, seen, heightOf, lanes = [], plate, casts, ground, group, seats, calm }) {
  const rota = createRota(date), here = [], events = [], pigeon = createPigeon({ plate, casts, ground, group, calm });
  let seat = null, lane = null, due = 8, ways = new Map(), road = null;
  const waysFor = (id) => { const clear = id === "phils" ? 0.7 : 0, taken = here.find((m) => m.id !== id && m.visit.doing !== "goes")?.place ?? null, key = `${clear} ${taken}`; if (!ways.has(key)) ways.set(key, findWays(seat, free, { clear, lane, others: seats, taken, parted })); return ways.get(key); };
  /** The nearest bit of road that somebody on the seat can see. */
  function findRoad() {
    const a = (seat.f * Math.PI) / 180;
    let best = 34, at = null;
    for (const lane of lanes) for (const [x, y] of lane.level) { const d = Math.hypot(x - seat.x, y - seat.y); if (d < best && Math.abs(turnTo(a, Math.atan2(x - seat.x, y - seat.y))) < 0.9) { best = d; at = [x, y]; } }
    return at;
  }
  /** What the buses are doing, which is what Mags has told them to. */
  function cue(m, dt) {
    let what = null;
    for (const { traffic } of lanes) for (const v of traffic) if (v.bus && v.shown && road && Math.hypot(v.shown.x - road[0], v.shown.y - road[1]) < 40) { if (v.wait > 0 || v.pull < -0.5) what = "holds"; else if (!what && v.pull > 0.5) what = "brings"; }
    if (m.cue?.what !== what) m.cue = { what, since: 0 }; else m.cue.since += dt;
    return m.cue;
  }
  const show = (m, on) => { m.p.show(on); if (!on && m.id === "dennis") pigeon.gone(); };
  function bring(id, there = false) {
    const found = waysFor(id);
    if (!found) return false;
    const order = found.ways.length > 1 && Math.random() < 0.5 ? [1, 0] : [0, 1], inn = order.map((i) => found.ways[i]).find((w) => w && !seen(...w.points.at(-1))) ?? (there ? found.ways[0] : null);
    if (!inn) return false;
    const out = found.ways.find((w) => w !== inn) ?? inn, points = inn.points.toReversed(), p = person(id), [s, n] = there ? [found.place, points.at(-2) ?? points[0]] : [points[0], points[1] ?? found.place], yaw = there ? Math.atan2(seat.x - s[0], seat.y - s[1]) : Math.atan2(n[0] - s[0], n[1] - s[1]);
    if (p.stage) p.place(s[0], -s[1], yaw, (seat.f * Math.PI) / 180 + Math.PI); else p.place(s[0], -s[1], yaw + (id === "colette" && !there ? Math.PI : 0));
    p.things?.duke?.place(p.body);
    p.show();
    here.push({ id, p, visit: createVisit(id), points, out: out.points, i: there ? points.length : 1, since: 0, was: "comes", place: found.place, first: true, stuck: 0 });
    return true;
  }
  /** Goes along a list of places, looking a little way ahead. */
  function along(m) { const { p, points } = m; while (m.i < points.length && Math.hypot(points[m.i][0] - p.at[0], points[m.i][1] + p.at[2]) < 1.1) m.i++; return points[Math.min(m.i, points.length - 1)]; }
  const flat = ([x, y]) => [x, -y], toward = (p, x, z) => Math.atan2(x - p.at[0], p.at[2] - z);

  return {
    events, here,
    /** Brings somebody in now; `there` for already standing where they are going. */
    bring,
    settle(to, by) { for (const m of here) show(m, false); here.length = 0; pigeon.gone(); seat = to; lane = by; ways = new Map(); due = 5 + Math.random() * 7; road = findRoad(); },
    /** Has the next to come go by another place, and leaves whoever is about to what they are doing. */
    follow(to, by) { seat = to; lane = by; ways = new Map(); road = findRoad(); },
    /** Hands over somebody who is about, because they want to sit down. */
    release(id) { const i = here.findIndex((m) => m.id === id); if (i < 0) return null; const [m] = here.splice(i, 1); if (id === "dennis") pigeon.leave(); return m.p; },
    /** Takes back somebody who has got up, and has them leave the way anybody does. */
    leaves(id, p) { const found = waysFor(id); if (!found) return false; const out = found.ways[p.at[0] * 7 % 2 < 1 ? 0 : found.ways.length - 1]; const visit = createVisit(id); visit.doing = "goes"; here.push({ id, p, visit, points: out.points, out: out.points, i: 0, since: 0, was: "goes", place: found.place, first: false, stuck: 0 }); return true; },
    show(on) { for (const m of here) m.p.show(on); if (!on) pigeon.gone(); },
    move(dt, { t, you, music, can: opened, crows = [], busy = [], quiet = false, rain = 0 }) {
      if ((due -= dt) < 0) {
        due = 12;
        const most = quiet ? 0 : 1 + (here.some((m) => m.id === "mags" || m.id === "phils") ? 1 : 0);
        if (here.length < most) { const id = rota.next(t, { rain, road: !!road, busy: [...busy, ...here.map((m) => m.id)] }); if (id && !bring(id)) due = 4; }
      }
      for (const m of [...here]) {
        const { p, id, visit } = m, x = p.at[0], y = -p.at[2], arrived = Math.hypot(x - m.place[0], y - m.place[1]) < 0.45 || !!m.arrived;
        m.arrived = arrived;
        const near = crows.map((c) => ({ ...c, d: Math.hypot(c.x - x, c.y - y) })).filter((c) => c.d < 6).sort((a, b) => a.d - b.d), crow = id === "doreen" ? near.find((c) => c.id === DEBTOR) ?? null : near[0] ?? null, { doing, event } = visit.step(dt, { there: arrived, rain, can: opened, music, crow: crow?.id ?? null });
        if (event) { events.push({ id, what: event, first: m.first }); m.first = false; }
        if (doing !== m.was) { m.since = 0; m.was = doing; m.crow = crow; if (doing === "goes") { m.points = m.out; m.i = 0; due = Math.min(due, 14 + Math.random() * 18); if (id === "dennis") pigeon.leave(); } }
        m.since += dt;
        if (event === "rain") m.minds = true;
        const want = { doing, since: m.since, look: null, wet: !!m.minds && rain > WET };
        if (doing === "comes" || doing === "goes") {
          const to = along(m), end = m.i >= m.points.length;
          Object.assign(want, soaked(id, rain, p.look?.manner), { to: flat(end && doing === "comes" ? m.place : to), through: !(end && doing === "comes") });
          if (id === "colette") { const d = Math.hypot(to[0] - x, to[1] - y); if (d > 0.3) want.face = Math.atan2(to[0] - x, to[1] - y) + Math.PI; }
          if (doing === "comes" && Math.hypot(x - seat.x, y - seat.y) < 6 && id !== "colette") want.look = you;
          m.stuck = p.body.speed < 0.1 && !p.stage ? m.stuck + dt : 0;
          const last = m.points.at(-1), gone = doing === "goes" && Math.hypot(last[0] - x, last[1] - y) < 1.2;
          if (gone && seen(x, y) && !m.back) { m.back = true; } // somebody is watching the way out, so on they go a while
          if (gone && (!seen(x, y) || (m.wait = (m.wait ?? 0) + dt) > 6) || (m.stuck > 8 && !seen(x, y))) { show(m, false); here.splice(here.indexOf(m), 1); continue; }
          if (id === "dennis" && doing === "comes" && !pigeon.here && Math.hypot(x - m.place[0], y - m.place[1]) < 3.4) { m.side = opponent(m); if (m.side) pigeon.come(m.side[0], -m.side[1], Math.atan2(m.place[0] - m.side[0], m.place[1] - m.side[1])); }
        } else {
          const facing = toward(p, you[0], you[2]);
          Object.assign(want, { to: flat(m.place), face: facing, look: you });
          if (doing === "conducts") Object.assign(want, { face: road ? toward(p, road[0], -road[1]) : facing, look: null, cue: cue(m, dt) });
          if (id === "colette" && doing !== "hides" && doing !== "wipes") want.face = facing + Math.PI; // you are in the mirror
          if (doing === "leads" || doing === "dances") want.beat = music && !music.calm ? { steps: music.steps, much: doing === "dances" ? 0.85 + 0.15 * music.loud : 1 } : null;
          if (["waits", "tidies", "covers"].includes(doing)) { const d = p.things.duke?.at; Object.assign(want, { face: m.waits ??= p.body.yaw.x, look: doing !== "waits" && d ? [d[0], d[1], d[2]] : m.since > 2 && m.since < 6 ? you : null }); }
          if (doing === "looks") Object.assign(want, { look: [x + 5 * Math.sin(m.since * 0.5), heightOf(x, y) + 6, -y - 4], face: null });
          if (doing === "asks" && crow) { const c = m.crow ?? crow, d = Math.hypot(c.x - x, c.y - y) || 1, k = Math.max(0, d - 1.25) / d; Object.assign(want, { to: [x + (c.x - x) * k, -(y + (c.y - y) * k)], face: toward(p, c.x, -c.y), look: [c.x, heightOf(c.x, c.y) + 0.15, -c.y], speed: 0.6 }); }
          if (doing === "hides" && m.crow) { const c = m.crow, d = Math.hypot(c.x - x, c.y - y) || 1, gx = x - ((c.x - x) / d) * 0.6, gy = y - ((c.y - y) / d) * 0.6; Object.assign(want, { to: free(gx, gy) && m.since < 4 ? [gx, -gy] : [x, -y], face: toward(p, c.x, -c.y), look: [c.x, heightOf(c.x, c.y) + 0.2, -c.y], speed: 0.55 }); }
          if (["squares", "stares", "loses"].includes(doing) && pigeon.here && m.side) { const h = pigeon.at; Object.assign(want, { face: toward(p, m.side[0], -m.side[1]), look: [h[0], h[1] + 0.25, h[2]] }); if (doing === "loses") pigeon.leave(); }
          if (doing === "rests") want.rest = true;
          if (id === "phils" && music && !music.calm) want.beat = { steps: music.steps, much: 0.6 };
        }
        if (calm && want.beat) want.beat.much *= 0.4;
        go(p, dt, want);
      }
      pigeon.move(dt);
      /** Beside Dennis, and square to whoever is watching. */
      function opponent(m) { const a = (seat.f * Math.PI) / 180; for (const s of m.place[0] * Math.cos(a) - m.place[1] * Math.sin(a) > seat.x * Math.cos(a) - seat.y * Math.sin(a) ? [-1, 1] : [1, -1]) { const q = [m.place[0] + Math.cos(a) * s * 1.05, m.place[1] - Math.sin(a) * s * 1.05]; if (free(...q)) return q; } return null; }
    },
  };
}
