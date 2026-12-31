import { errandTo, tripsFor } from "../sim/trade.js";
import { createHands, bend, face, handy, HIDDEN, stay, through, walk } from "./errands.js";
import { flatCap } from "./people.js";
import { shade } from "./skin.js";
import { BONE } from "./body.js";

// Whoever has the shops: they carry the crates and boards out in the morning and in again at closing, take the bread in, put the sacks out at night, and see to the fruit in between.

const MOST = 3, REACH = 100, TENDS = 40; // of them at once, and metres from the eye that they are looked for within and that they see to the fruit within
/** An apron: a bib, and a skirt of it over the thighs. */
const apron = (colour) => (s, p) => {
  const H = p.hip, t = p.tall, w = 0.55 * p.build + 0.45, front = (r) => -(r * 0.72 * t * w) - 0.012, thighs = ([x, y]) => { const low = Math.max(0, Math.min(1, (H + 0.04 * t - y) / (0.3 * t))) * 0.8, side = Math.max(0, Math.min(1, 0.5 + x / (0.12 * t))); return [BONE.pelvis, 1 - low, BONE.thigh[0], low * (1 - side), BONE.thigh[1], low * side]; };
  s.box(BONE.chest, 0, H + 0.25 * t, front(0.158), 0.2 * t, 0.24 * t, 0.012, colour);
  for (const [y0, y1, k] of [[0.13, 0, 1], [0, -0.14, 1], [-0.14, -0.29, 0.97]]) s.on(thighs, (q) => q.quad([-0.15 * t * w, H + y1 * t, front(0.175)], [0.15 * t * w, H + y1 * t, front(0.175)], [0.15 * t * w, H + y0 * t, front(0.17)], [-0.15 * t * w, H + y0 * t, front(0.17)], shade(colour, k), 0, [0, 0, -1]));
  s.box(BONE.pelvis, 0, H + 0.08 * t, 0, 0.325 * t * w, 0.022, 0.25 * t * w, shade(colour, 0.86));
};
const THINGS = ["crates", "fruit", "board", "sacks", "card", "trays"];
const LOOKS = [
  { manner: { speed: 1.15, build: 1.1, arms: 0.4, curious: 0.6 }, coat: "#e6dcc2", legs: "#4a5560", hair: "#4a3a30", skin: "#c98f68", skirt: 0.86, open: false, dress: apron("#3f6b4c") },
  { manner: { speed: 1.2, tall: 0.95, arms: 0.4, curious: 0.7 }, coat: "#6f8a9a", legs: "#3e4650", hair: "#2f2622", skin: "#8b5a3d", skirt: 0.86, open: false, head: { bun: true }, dress: apron("#2f4b63") },
  { manner: { speed: 1.05, tall: 0.98, build: 1.18, arms: 0.35, curious: 0.5 }, coat: "#a86a52", legs: "#4d4a44", hair: "#b9b4a6", skirt: 0.86, open: false, head: { draw: flatCap("#5a5f63") }, dress: apron("#d9d2c0") },
].map((look) => handy(look, THINGS));

export function createKeepers({ world, comers, doors, ...made }) {
  const crew = createHands(made, LOOKS, 400), errands = new Map();
  let turn = 0, tends = 25, others = () => [], closed = () => false;
  const opens = { doors, get others() { return others; } }, errand = (one) => { if (!errands.has(one)) errands.set(one, errandTo(world, one)); return errands.get(one); };
  const nearBy = (one, at, far) => Math.hypot(one.x - at.x, one.y - at.y) < far;
  let eye = { x: 0, y: 0 };

  function* indoors(who, seconds) { for (let t = 0; t < seconds;) t += yield HIDDEN; }

  function* sees(who, one, way, trips) {
    const { things } = who.p;
    for (const [i, { load, out, then }] of trips.entries()) {
      if (i) yield* indoors(who, 2.5);
      things.load = out ? load : null;
      yield* through(who, way, true, opens);
      yield* walk(who, way.way, { others });
      if (load === null) { yield* tidies(way.yaw, 3.5); comers.put(one, then, true); } else yield* bend(who, way.yaw, () => { things.load = out ? null : load; comers.put(one, then, true); }, load === "sacks" ? 0.35 : 1);
      yield* walk(who, [...way.way].reverse().slice(1), { others });
      yield* through(who, way, false, opens);
      things.load = null;
    }
    one.held = false;
  }
  /** Turns the fruit over, and moves what is at the back to the front. */
  function* tidies(yaw, seconds) { yield* stay(seconds, (t) => ({ face: yaw + 0.25 * Math.sin(t * 0.9), lean: 0.5, crouch: 0.12, nod: 0.3, look: false, hands: [-1, 1].map((k) => (b) => { const a = b.yaw.x, r = k * (0.13 + 0.06 * Math.sin(t * 1.7 + k)), f = 0.5 + 0.09 * Math.sin(t * 2.3 + k * 2); return { at: [b.at[0] + Math.cos(a) * r + Math.sin(a) * f, b.at[1] + 0.56 + 0.05 * Math.sin(t * 2.9 + k), b.at[2] + Math.sin(a) * r - Math.cos(a) * f], pole: [k * 0.8, -0.5, -0.3] }; }) })); }
  function* tending(who, one, way) {
    yield* through(who, way, true, opens);
    yield* walk(who, way.way, { others });
    yield* face(who, way.yaw);
    yield* tidies(way.yaw, 7 + Math.random() * 5);
    yield* stay(2 + Math.random() * 4, {});
    yield* walk(who, [...way.way].reverse().slice(1), { others });
    yield* through(who, way, false, opens);
    one.held = false;
  }
  const begin = (one, task) => {
    if (!nearBy(one, eye, REACH)) return false;
    const way = errand(one), who = way && !closed(way.door.shop) && !crew.all.some((o) => o.on && o.door === way.door) ? crew.free(MOST) : null;
    if (!who) return false;
    who.door = way.door;
    crew.start(who, way.door.at, way.door.yaw, task(who, way));
    return true;
  };
  comers.hands = (one, forms) => { const trips = tripsFor(one, one.forms, forms); return !!trips?.length && begin(one, (who, way) => sees(who, one, way, trips)); };

  return {
    get shapes() { return crew.shapes; },
    get about() { return crew.about; },
    /** `at` is the place that is looked at, `seen` as for createHands, `about` whoever else is on the pavement, and `within` says which shop somebody is looking out of. */
    move(dt, { at, seen, about, within, fair }) {
      eye = at; others = about; closed = (shop) => within === shop;
      if (comers.turns !== turn) { turn = comers.turns; for (const who of crew.all) if (who.on) crew.stop(who); }
      if (dt > 0 && (tends -= dt) < 0) {
        tends = 90 + Math.random() * 150;
        const near = fair ? comers.spots.filter((one) => one.k === "crates" && !one.held && one.forms[0] === "crates" && nearBy(one, at, TENDS)) : [], one = near[Math.floor(Math.random() * near.length)];
        if (one && begin(one, (who, way) => tending(who, one, way))) one.held = true;
      }
      crew.move(dt, seen);
    },
  };
}
