import test from "node:test";
import assert from "node:assert/strict";
import { Spring, bend, length, sub, turnTo } from "../site/src/draw/motion.js";
import { Body, BONE } from "../site/src/draw/body.js";
import { BirdBody, BONE as WING } from "../site/src/draw/birdbody.js";
import { createTraffic } from "../site/src/sim/traffic.js";
import { createTimetable, pack } from "../site/src/sim/buses.js";

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} against ${b}`);
/** Lets time go by in frames of a length, or of lengths in turn, and calls `each` after every one. */
function film(seconds, gaps, move, each = () => {}) { for (let t = 0, i = 0; t < seconds; i++) { const dt = gaps[i % gaps.length]; t += dt; move(dt, t); each(dt, t); } }
const SMOOTH = [1 / 60], ROUGH = [1 / 60, 1 / 30, 1 / 120, 0.1, 1 / 60, 0.05];
const MANNERS = [{}, { tall: 0.9, build: 1.3, limp: 0.8, speed: 0.7, stoop: 1 }, { tall: 1.1, speed: 3, cycle: 0.72, duty: 0.4 }, { weave: 0.5, speed: 0.8 }];

test("a spring comes to the same place however the time is cut up, and does not blow up over a long gap", () => {
  for (const damping of [0.3, 1]) {
    const one = new Spring(2, damping), many = new Spring(2, damping);
    one.to(1, 0.4);
    for (let i = 0; i < 400; i++) many.to(1, 0.001);
    near(one.x, many.x, 1e-6, "after 0.4 s");
    near(one.to(1, 100), 1, 1e-6, "after a hundred seconds");
  }
});

test("a limb keeps the length of its bones and reaches what is within reach", () => {
  for (const to of [[0.1, -0.6, 0.2], [0, -0.3, 0], [2, 0, 0], [0, 0, 0]]) {
    const [knee, end] = bend([0, 0, 0], to, 0.42, 0.4, [0, 0, -1]);
    near(length(knee), 0.42, 1e-6, "the first");
    near(length(sub(end, knee)), 0.4, 1e-6, "the second");
    if (length(to) > 0.05 && length(to) < 0.8) near(length(sub(end, to)), 0, 1e-6, "the end");
  }
});

test("a foot that is down stays where it was put, for every manner of walking", () => {
  for (const manner of MANNERS) for (const gaps of [SMOOTH, ROUGH]) {
    const b = new Body(manner).place(0, 0, 0.4), put = [];
    let steps = 0;
    film(12, gaps, (dt, t) => b.move(dt, t < 8 ? { to: [6 * Math.sin(t / 3), -20], through: true } : {}), () => b.steps.feet.forEach((f, i) => {
      if (f.down && put[i]) near(Math.hypot(f.x - put[i][0], f.z - put[i][1]), 0, 1e-9, "a foot has slid");
      if (!f.down && put[i]) steps++;
      put[i] = f.down ? [f.x, f.z] : null;
    }));
    assert.ok(steps > 8, `${steps} steps`);
    assert.ok(b.still, "they come to rest when there is nowhere to go");
  }
});

test("setting off, turning, stopping, sitting down and getting up have no jumps in them", () => {
  const joints = (b) => [b.hips, b.neck, ...Object.values(b.joints).flat()].map((p) => [...p]);
  for (const manner of MANNERS) {
    const b = new Body(manner).place(3, 2, 0), sit = { at: [0, 0.53, 0], yaw: Math.PI, stand: [0, 0.42] };
    let was = null, sat = 0, most = 0;
    b.move(1 / 60, {});
    film(30, SMOOTH, (dt, t) => b.move(dt, t < 18 ? { to: sit.stand, face: Math.hypot(b.at[0], b.at[2] - 0.42) < 0.35 ? sit.yaw : null, sit } : { to: [-4, 3] }), (dt) => {
      const now = joints(b);
      if (was) now.forEach((p, i) => { most = Math.max(most, length(sub(p, was[i])) / dt); });
      assert.ok(now.flat().every(Number.isFinite));
      was = now;
      sat = Math.max(sat, b.seated);
    });
    assert.ok(sat > 2, "they have sat down");
    assert.equal(b.seated, 0, "and got up");
    near(Math.hypot(b.at[0] + 4, b.at[2] - 3), 0, 0.1, "and gone where they were going");
    assert.ok(most < 3.2 * (manner.speed ?? 1.25) + 4, `${most.toFixed(1)} m/s is the fastest any joint goes`);
  }
});

test("the head turns no further than a neck does, and to where it is told by the short way", () => {
  const b = new Body({}).place(0, 0, 3);
  film(20, ROUGH, (dt, t) => b.move(dt, { look: [Math.sin(t) * 5, 1.6, Math.cos(t) * 5] }), () => assert.ok(Math.abs(turnTo(b.yaw.x, b.gaze.x)) < 1.5));
});

// About the measures of a crow, in metres.
const CROW = { size: 1, at: 0.17, pitch: 0.5, hipAt: [0.03, 0.12, 0.01], neck: [0, 0.06, -0.1], gape: [0, 0.01, -0.04], tip: [0, 0, -0.1], eye: [0, 0.02, -0.03], tail: { root: [0, 0, 0.13] }, shoulder: [0.04, 0.03, -0.05], open: { inner: 0.2 }, foot: { shank: 0.06 } };

test("a bird's feet stay put on foot, and its wings open and fold without a snap", () => {
  for (const kind of ["crow", "magpie", "robin", "pigeon"]) {
    const b = new BirdBody(CROW, kind, {}), at = (i) => [...b.bones.slice(i * 16 + 12, i * 16 + 15)], spread = () => length(sub(at(WING.wrist[0]), at(WING.shoulder[0]))) / CROW.open.inner;
    let put = [], was = null, widest = 0;
    b.move(0, [0, 0, 0], 0, 1);
    film(6, SMOOTH, (dt, t) => {
      const air = t > 3 && t < 4.5, z = -0.35 * Math.min(t, 2) - 4 * Math.max(0, Math.min(t, 4.5) - 3), lift = air ? 0.8 * Math.sin((Math.PI * (t - 3)) / 1.5) : 0;
      b.move(dt, [0, lift, z], 0, 1, { air, lift, pose: { air, power: air ? 1 : 0, tuck: air ? 1 : 0 } });
    }, (dt, t) => {
      b.feet.feet.forEach((f, i) => { if (t < 2.9 && f.down && put[i]) near(Math.hypot(f.x - put[i][0], f.z - put[i][1]), 0, 1e-9, "a foot has slid"); put[i] = f.down ? [f.x, f.z] : null; });
      const now = spread();
      if (was !== null) assert.ok(Math.abs(now - was) < 0.2, `a wing goes from ${was} to ${now} in a frame`);
      was = now; widest = Math.max(widest, now);
      assert.ok(b.bones.every(Number.isFinite));
    });
    assert.ok(widest > 0.9, "it has opened its wings");
    near(was, 0.28, 0.02, "and folded them");
  }
});

test("a bus kneels before its doors open, waits within reason for whoever is getting on, and indicates out", () => {
  const route = Array.from({ length: 120 }, (_, i) => [0, i * 4]), street = createTraffic([route], () => 0, [], { roads: 0 }), [lane] = street.lanes, stop = 240;
  street.serve(createTimetable({ stops: [{}], routes: [{ number: "1", way: 0, lane: 0, calls: [[0, 0]], days: { mfngsu: pack(Array.from({ length: 6 }, (_, i) => 600 + i)) } }] }, { y: 2026, m: 11, d: 18 }), [{ at: { 0: { s: stop, kerb: 1.2 } } }]);
  const seen = { left: false, right: false }, stays = [];
  let stay = null, t = 599.2;
  for (let i = 0; i < 60 * 300; i++) {
    street.clock(t += 1 / 3600); street.advance(1 / 60);
    for (const v of lane.traffic) {
      const at = Math.abs(v.s - stop), p = street.place(lane, v);
      if (v.opens) { assert.ok(v.kneels, "it is down before the doors open"); assert.ok(v.speed < 0.1 && at < 0.6, "and standing at the stop"); near(p.x, -1.2, 0.15, "by the kerb"); if (!stay && t > v.journey.at) stay = { v, from: i, held: stays.length % 2 === 0 }; v.hold = stay?.held ?? true; }
      if (stay?.v === v && !v.opens) { stays.push((i - stay.from) / 60); stay = null; }
      if (v.signal < 0 && at < 34) seen.left = true;
      if (v.signal > 0) seen.right = true;
      if (at > 40) near(p.x, 0, 0.01, "in its own lane elsewhere");
    }
  }
  assert.ok(seen.left && seen.right);
  assert.ok(stays.length > 1 && stays[0] > stays[1] + 3 && stays[0] < stays[1] + 6, `held for longer, and not for ever: ${stays.map((s) => s.toFixed(1))}`);
});

test("every bone of a body has a place in the skeleton", () => assert.equal(new Set(Object.values(BONE).flat()).size, BONE.extra + 1));

test("somebody already on a bench when it comes into view is there to be seen", () => {
  for (const first of [0, 1 / 60]) {
    const b = new Body({}, { ground: () => 5 }), sit = { at: [0, 5.53, 0], yaw: 1, stand: [0.35, -0.23] };
    b.sitDown(sit);
    for (let i = 0; i < 60; i++) { b.move(i ? 1 / 60 : first, { sit, to: sit.stand }); assert.ok(Object.values(b.joints).flat(2).every(Number.isFinite), `frame ${i}`); }
    assert.ok(Math.abs(b.joints.hips[0][1] - 5.53) < 0.12);
  }
});
