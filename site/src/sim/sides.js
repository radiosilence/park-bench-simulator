import { heightAt, SOLID } from "./world.js";

const ACROSS = 1.44; // metres from one side of a picnic table to the other
const EYES = 1.25, FAR = 80, OPEN = 1.25; // how high eyes are, how far a view counts, and how many times as far the other side must see to be better

/** Whether there is an arm at each end to put a can on. */
export const armed = (seat) => !!seat.back && seat.kind !== "table" && seat.make !== "plank";
/** Whether somebody can sit on it facing either way. Without a back you swing your legs over, and a table has a seat on both sides. */
export const twoWay = (seat) => seat.kind === "table" || !seat.back;

const turned = new WeakMap();
/** A seat as it is on side 0, the way it is mapped, or on side 1, facing the other way. The ends keep their places, so what was on the left is then on the right. */
export function sideOf(seat, side) {
  if (!side) return seat;
  if (!turned.has(seat)) {
    const f = (seat.f * Math.PI) / 180, over = seat.kind === "table" ? ACROSS : 0;
    turned.set(seat, { ...seat, x: seat.x + Math.sin(f) * over, y: seat.y + Math.cos(f) * over, f: (seat.f + 180) % 360, of: seat, turned: true });
  }
  return turned.get(seat);
}

/** The height a seat stands at. A table is level however its ground slopes, so both of its sides are as high as the one it is mapped by. */
export const footing = (world, seat) => { const { x, y } = seat.of ?? seat; return heightAt(world, x, y); };

/** How far a sitter can see on the whole, in metres, before something solid is in the way. */
export function outlook(world, seat) {
  const eye = heightAt(world, seat.x, seat.y) + EYES;
  let sum = 0;
  for (let a = -40; a <= 40; a += 10) {
    const g = ((seat.f + a) * Math.PI) / 180;
    let d = 1.5;
    while (d < FAR && heightAt(world, seat.x + Math.sin(g) * d, seat.y + Math.cos(g) * d, SOLID) < eye) d += 0.5;
    sum += d;
  }
  return sum / 9;
}
/** The side to begin on: the one the map gives, unless the other has much the better view. */
export const openSide = (world, seat) => (twoWay(seat) && outlook(world, sideOf(seat, 1)) > OPEN * outlook(world, seat) ? 1 : 0);
