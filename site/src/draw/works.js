import * as THREE from "three";
import { laid } from "../sim/lived.js";
import { atWork, crewOf } from "../sim/trade.js";
import { createHands, bend, face, handy, HIDDEN, stay, through, walk } from "./errands.js";
import { smooth } from "./motion.js";
import { shines } from "./refuse.js";
import { SHOWN } from "./vehicles.js";

// The two at the works by day, and what is left there at night: cones and signs that send a headlamp back to whoever is behind it.

const helmet = (colour) => ({ b }) => { b(0, 0.226, 0.004, 0.103, 0.082, 0.112, colour); b(0, 0.205, -0.012, 0.112, 0.01, 0.13, colour); b(0, 0.29, 0.004, 0.022, 0.026, 0.09, colour); };
const LOOKS = [
  { manner: { speed: 1.05, build: 1.12, arms: 0.4, curious: 0.5 }, coat: "#e8873a", legs: "#46525c", hair: "#5a4236", shoes: "#8a6a42", gloves: "#6a5a48", skirt: 0.84, dress: shines, head: { draw: helmet("#efece2") } },
  { manner: { speed: 1.1, tall: 0.97, arms: 0.45, curious: 0.9 }, coat: "#d6cf45", legs: "#d6cf45", hair: "#2f2622", skin: "#8b5a3d", shoes: "#8a6a42", gloves: "#3f4a52", skirt: 0.84, dress: shines, head: { draw: helmet("#e2b13c"), bun: true } },
].map((look) => handy(look, ["shovel", "mug", "rubble", "hammer"]));

export function createWorks({ world, doors, ...made }) {
  const { works, date } = world.today, crew = crewOf(world), ground = (x, y) => made.ground(x, y) + crew.reduce((sum, one) => sum + (Math.hypot(one.x - x, one.y - y) < 0.75 ? one.up - one.down : 0), 0);
  const hands = createHands({ ...made, ground }, LOOKS, 930), shine = works && createShine(laid(works), made.material, made.ground);
  if (shine) made.group.add(shine.mesh);
  let others = () => [], checks = 0, was = null, at = null, near = false;
  const opens = { doors, get others() { return others; } };

  const DOES = {
    /** Up to the hips in it, throwing out one shovelful after another and having a look at it in between. */
    *digs(who, one) {
      const { things } = who.p;
      things.load = "shovel";
      for (let n = 1; ; n++) {
        for (let t = 0; t < 2.9;) { const down = smooth(t, 0, 0.55) * (1 - smooth(t, 0.95, 1.5)), up = smooth(t, 1.1, 1.7) * (1 - smooth(t, 2.0, 2.6)); things.swing = { down, up, side: 1 }; t += yield { face: one.yaw + 0.5 * up, lean: 0.12 + 0.4 * down, crouch: 0.04 + 0.12 * down, nod: 0.3 - 0.2 * up, look: false }; }
        if (n % 6 === 0) { things.swing = { rest: 1 }; yield* stay(3 + Math.random() * 4, { face: one.yaw }); }
      }
    },
    *minds(who, one) { const { things } = who.p; things.load = "shovel"; things.swing = { rest: 1 }; const hole = [works.x, made.ground(works.x, works.y) - 0.1, -works.y]; for (;;) { yield* stay(4 + Math.random() * 5, { face: one.yaw, look: hole }); yield* stay(2 + Math.random() * 4, { face: one.yaw + (Math.random() - 0.5) * 1.6 }); } },
    /** Picks through what lies about, and throws it in. */
    *sorts(who, one) { const { things } = who.p; for (;;) { yield* bend(who, one.yaw + 2.3 * (Math.random() < 0.5 ? 1 : -1), () => { things.load = "rubble"; }, 1); yield* face(who, one.yaw); yield* throws(who, one.yaw); yield* stay(1.5 + Math.random() * 5, { face: one.yaw }); } },
    *carries(who, one) {
      const { things } = who.p, back = [...one.way].reverse().slice(1);
      for (;;) { yield* face(who, one.yaw); yield* throws(who, one.yaw); yield* stay(1 + Math.random() * 3, { face: one.yaw }); yield* walk(who, back, { others }); yield* through(who, one, false, opens); for (let t = 0; t < 12;) t += yield HIDDEN; things.load = "rubble"; yield* through(who, one, true, opens); yield* walk(who, one.way, { others }); }
    },
    *hammers(who, one) { const { things } = who.p; things.load = "hammer"; for (;;) { for (let t = 0, many = 3 + Math.floor(Math.random() * 5); t < many * 0.62;) { things.swing = { down: Math.max(0, Math.sin((t / 0.62) * Math.PI * 2)) }; t += yield { face: one.yaw, lean: 0.12, look: false, nod: 0.1 }; } things.swing = { down: 0 }; yield* stay(2 + Math.random() * 5, { face: one.yaw + (Math.random() - 0.5) * 0.9 }); } },
    /** Has a foot of the ladder, and an eye on whoever is up it. */
    *foots(who, one) { const up = [works.x, made.ground(works.x, works.y) + 3.6, -works.y]; for (;;) { yield* stay(5 + Math.random() * 6, { face: one.yaw, look: up }); yield* stay(1 + Math.random() * 3, { face: one.yaw + (Math.random() - 0.5) * 1.8 }); } },
  };
  function* throws(who, yaw) { yield* stay(0.4, { face: yaw, lean: -0.08 }); yield* stay(0.25, { face: yaw, lean: 0.3 }); who.p.things.load = null; yield* stay(0.6, { face: yaw, lean: 0.12 }); }
  function* breaks(who, one) { who.p.things.load = "mug"; for (;;) yield* stay(4, { face: one.yaw + (one.down || one.up ? 0 : 0.6), look: false }); }

  return {
    get shapes() { return hands.shapes; },
    get about() { return hands.about; },
    move(dt, { at: eye, t, now, cut, seen, hides, about }) {
      if (!works) return;
      others = about;
      const far = Math.hypot(works.x - eye.x, works.y - eye.y), jumped = was === null || cut || Math.abs(t - was) > 2;
      was = t; near = far < 240;
      if ((checks -= dt) <= 0 || jumped) {
        checks = 0.7;
        const what = near ? atWork(date, t, now) : null;
        crew.forEach((one, i) => {
          const who = hands.all.find((o) => o.look === i), on = !!who?.on, away = jumped || hides(one.x, one.y);
          // They come and go, and stop for tea, but nobody is seen to turn up out of nothing.
          if (on && what && who.what !== what && !(one.does === "carries" && !who.p.mesh.visible)) { who.p.things.load = null; who.task = what === "tea" ? breaks(who, one) : DOES[one.does](who, one); who.what = what; }
          else if (on && !what && (away || !near)) hands.stop(who);
          else if (!on && what && away) { const next = hands.free(2, i); if (next) { next.what = what; hands.start(next, [one.x, one.y], one.yaw, what === "tea" ? breaks(next, one) : DOES[one.does](next, one)); } }
        });
      }
      hands.move(dt, seen);
    },
    /** Has every reflector send back what falls on it: `driving` are the vehicles about. */
    shine(dt, eye, driving, dark) { if (!shine) return; shine.mesh.visible = dark && Math.hypot(works.x - eye.x, works.y - eye.y) < 220; if (shine.mesh.visible) shine.move(dt, eye, driving()); },
  };
}

const RESTS = 0.72, SHINES = [0.78, 0.9, 1, 1.12], SEES = 48; // how much of its colour a sign has with nothing on it, the flat steps of what a reflector sends back, and metres that a headlamp reaches one
/** The collars of the cones, the pale bars of the barriers and the faces of the signs, laid just over those of draw/lived.js. */
function createShine(things, material, ground) {
  const position = [], normal = [], tint = [], base = [], list = [], c = (hex) => new THREE.Color(hex), WHITE = c("#f3f1e6"), RED = c("#e0382c"), INK = c("#2b3238");
  for (const { k, x, y, f, short } of things) {
    const t = (f * Math.PI) / 180, e = Math.sin(t), n = Math.cos(t), z = ground(x, y), from = base.length, lit = [];
    const put = (p, m, colour) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [u, v, w] = p[i]; position.push(x + n * u - e * w, z + v, -(y - e * u - n * w)); normal.push(n * m[0] - e * m[2], m[1], e * m[0] + n * m[2]); tint.push(0, 0, 0); base.push(SHOWN); lit.push(colour); } };
    if (k === "cone") for (let i = 0; i < 9; i++) { const [a, b] = [i, i + 1].map((j) => (j / 9) * Math.PI * 2), at = (q, r, h) => [Math.sin(q) * r, h, Math.cos(q) * r], m = [Math.sin((a + b) / 2), 0.1, Math.cos((a + b) / 2)]; put([at(a, 0.111, 0.275), at(b, 0.111, 0.275), at(b, 0.077, 0.465), at(a, 0.077, 0.465)], m, WHITE); }
    else if (k === "barrier") { const w = short ? 1.55 : 1.95, many = short ? 5 : 6, each = w / many; for (const s of [-1, 1]) for (let i = 0; i <= many; i++) { const a = Math.max(-w / 2, (i - 0.25 - many / 2) * each), b = Math.min(w / 2, (i + 0.25 - many / 2) * each), p = [[a, 0.77, s * 0.028], [b, 0.77, s * 0.028], [b, 0.95, s * 0.028], [a, 0.95, s * 0.028]]; put(s > 0 ? p : p.reverse(), [0, 0, s], WHITE); } }
    else if (k === "warning") {
      const tri = (r, d, colour, h = 0.62) => { const p = [[r, h - r * 0.55, d], [-r, h - r * 0.55, d], [0, h + r * 1.18, d], [0, h + r * 1.18, d]]; put(p, [0, 0, -1], colour); };
      put([[0.44, 0.38, -0.024], [-0.44, 0.38, -0.024], [0, 1.14, -0.024], [0, 1.14, -0.024]], [0, 0, -1], RED); tri(0.265, -0.032, WHITE);
      for (const p of [[[-0.13, -0.11], [-0.02, -0.11], [0.03, 0.03], [-0.03, 0.05]], [[-0.02, 0.03], [0.05, 0.0], [0.11, -0.05], [0.09, -0.07]], [[-0.03, 0.06], [0.02, 0.06], [0.02, 0.11], [-0.03, 0.11]], [[0.06, -0.13], [0.2, -0.13], [0.15, -0.07], [0.1, -0.07]]]) put(p.map(([u, v]) => [-u, 0.62 + v, -0.04]).reverse(), [0, 0, -1], INK);
    } else continue;
    list.push({ x, y, from, lit, out: k === "cone" ? null : [e, n], both: k === "barrier", sign: k === "warning", now: -1 });
  }
  const g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, material), [places, tints] = [position, tint].map((list) => new THREE.Float32BufferAttribute(list, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("position", places); g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute("tint", tints); g.setAttribute("base", new THREE.Float32BufferAttribute(base, 1));
  mesh.visible = false;
  let since = 1;
  return {
    mesh,
    move(dt, eye, driving) {
      if ((since += dt) < 0.08) return;
      since = 0;
      let changed = false;
      for (const one of list) {
        let most = 0;
        for (const v of driving) {
          const dx = one.x - v.x, dy = one.y - v.y, far = Math.hypot(dx, dy) || 1, on = (dx * Math.sin(v.yaw) + dy * Math.cos(v.yaw)) / far;
          if (far > SEES || on < 0.93 || (one.out && !one.both && (dx * one.out[0] + dy * one.out[1]) > 0)) continue;
          // It goes back the way it came, so whoever stands on the side of the driver has the most of it.
          const [ex, ey] = [eye.x - one.x, eye.y - one.y], back = -(ex * dx + ey * dy) / (far * (Math.hypot(ex, ey) || 1));
          most = Math.max(most, (1 - (far / SEES) ** 2) * (0.55 + 0.45 * Math.max(0, back)));
        }
        const step = Math.ceil(most * SHINES.length);
        if (step === one.now) continue;
        one.now = step; changed = true;
        // A cone or a barrier with nothing on it is left as the street lamps have it, with its reflectors folded away.
        const k = step ? SHINES[step - 1] : RESTS, folded = !step && !one.sign;
        one.lit.forEach((colour, i) => { const j = one.from + i, p = folded ? one.from : j; tints.setXYZ(j, colour.r * k, colour.g * k, colour.b * k); places.setXYZ(j, position[p * 3], position[p * 3 + 1], position[p * 3 + 2]); });
      }
      if (changed) tints.needsUpdate = places.needsUpdate = true;
    },
  };
}
