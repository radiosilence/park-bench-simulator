// The rooms that can be gone into, built in node as they are the first time that somebody goes in, and what is asked for in them.
import test from "node:test";
import assert from "node:assert/strict";
import { THREE } from "./solids.mjs";
import { loadPlace } from "./load.mjs";
import { stockOf } from "../site/src/sim/things.js";
import * as W from "../site/src/words.js";

const { createCounter } = await import("../site/src/draw/counter.js");
const world = loadPlace("catford"), rooms = world.shops.filter((s) => s.room), first = new Map(rooms.map((s) => [s.room, s])), FRAME = 1 / 15;
const enter = (shop) => {
  const shut = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), room = createCounter(shop, 0, { plate: {}, material: new THREE.MeshBasicMaterial(), ground: () => 0, shut }), gaze = { yaw: room.faces, pitch: 0 };
  const go = (seconds, until = () => false) => { for (let t = 0; t < seconds; t += FRAME) { room.move(FRAME, room.eye, gaze); if (until()) return true; } return false; };
  room.show(true);
  return { room, shut, go };
};

test("a front gives way to its room as somebody goes in, and is there again after they have come out", () => {
  for (const shop of first.values()) {
    const { room, shut, go } = enter(shop);
    assert.ok(shut.visible && room.group.visible, `${shop.room}: both at first`);
    go(1);
    assert.ok(!shut.visible && room.group.visible, shop.room);
    room.show(false);
    assert.ok(shut.visible);
    go(1);
    assert.ok(shut.visible && !room.group.visible, shop.room);
    room.group.traverse((o) => { if (o.isMesh) for (const v of [...o.position.toArray(), ...(o.geometry.attributes.position?.array.subarray(0, 300) ?? [])]) assert.ok(Number.isFinite(v), shop.room); });
  }
});

test("whatever a pub or a cafe has is put in front of whoever asks, goes along to a table and is had there", () => {
  for (const shop of rooms.filter((s) => s.room === "pub" || s.room === "cafe")) {
    const { room, go } = enter(shop), kinds = stockOf(shop.room, 12);
    for (const kind of kinds) { let had = false; room.ask(kind, () => { had = true; }); assert.ok(go(12, () => had && !room.busy), `${shop.room} ${kind}`); assert.equal(room.mine[0].kind, kind); }
    assert.equal(room.mine.length, kinds.length);
    for (const { i } of room.seats) { room.sits(i); assert.equal(room.sat, i); go(0.5); assert.equal(room.mine.length, kinds.length, "all of it comes along"); }
    for (const kind of kinds) { let gone = false; assert.ok(room.sup(kind, () => { gone = true; return 0; })); assert.ok(!room.sup(kind), "one mouthful at a time"); assert.ok(go(6, () => gone && !room.supping), kind); }
    assert.equal(room.mine.length, 0);
    room.sits(null);
    assert.equal(room.sat, null);
  }
});

test("nothing in the bag goes by the name of something else in it", () => {
  assert.deepEqual(Object.keys(W.ERRANDS).filter((k) => k in W.NAMES), []);
});
