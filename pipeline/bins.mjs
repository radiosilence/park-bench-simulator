// The litter bins. OpenStreetMap has none for either place, so all of these are provisional. The bays in
// greens.mjs bring their own.
import { sideOf } from "../site/src/sim/sides.js";

/**
 * A bin stands `right` metres along from the middle of a bench, as somebody facing the way `side` faces sees it (negative is to
 * the left), and `ahead` in front of it. `kind` is "slats", a round wooden one as in the parks, or "liner", a round black one
 * with a blue liner as along the main road. `why` is how it is known: "photo", "map", or "guess" where it is only a likely spot. `by` is the
 * bench's OpenStreetMap id. To put one somewhere else, change its line and run the place's pipeline again.
 */
export const BINS = {
  park: [
    { by: 6406002013, right: 2.1, ahead: 0.4, kind: "slats", why: "guess" }, // the middle of the park
    { by: 6610682665, right: -2.2, ahead: 0.6, kind: "slats", why: "guess" }, // between the hedges
    { by: 6610701182, right: -2.6, ahead: 0.6, kind: "slats", why: "guess" },
    { by: 6610715721, right: 2.1, ahead: 0.5, kind: "slats", why: "guess" },
    { by: 6634154539, right: -2.2, ahead: 0.6, kind: "slats", why: "guess" },
    { by: 7963865295, right: -2.6, ahead: 0.8, kind: "slats", why: "guess" }, // the tables by the mansion
    { by: 7963865297, right: 2.6, ahead: 0.8, kind: "slats", why: "guess" },
    { by: 12480918556, right: -2.2, ahead: 0.6, kind: "slats", why: "guess" },
  ],
  catford: [
    { by: 11465954623, right: 3.2, ahead: 0.6, kind: "liner", why: "guess" },
    { by: 11465954624, right: -2.2, ahead: 0.5, kind: "liner", why: "guess" },
    { by: 4327820621, right: -2.2, ahead: 0.5, kind: "slats", why: "guess" }, // Ladywell Fields
    { by: 7962992848, right: -2.2, ahead: 0.5, kind: "slats", why: "guess" },
    { by: 6343898787, right: 2.1, ahead: 0.6, kind: "liner", why: "guess" },
    { by: 4000000000002, right: -2.2, ahead: 0.4, kind: "liner", why: "guess" }, // under the cat
  ],
};

const round = (v) => Math.round(v * 100) / 100;
/** The bins of a place as the page has them: where each stands, and which way it is turned. */
export const bins = (place, seats) => BINS[place].map(({ by, side = 0, right, ahead, kind, why }) => {
  const bench = seats.find((s) => s.id === by);
  if (!bench) throw new Error(`No bench ${by} for a bin in ${place}`);
  const s = sideOf(bench, side), f = (s.f * Math.PI) / 180;
  return { k: kind, x: round(s.x + Math.cos(f) * right + Math.sin(f) * ahead), y: round(s.y - Math.sin(f) * right + Math.cos(f) * ahead), f: round(s.f), ...(why === "guess" && { guess: 1 }) };
});
