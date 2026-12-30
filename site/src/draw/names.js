import { placed } from "./lettering.js";

const CAPITAL = 0.7, FONT = (px) => `600 ${px}px Cabin, sans-serif`; // how tall a capital is to the size of its letters
const PAPER = "#fbf7ec", INK = "#1d2f42";

/** The names of the roads and places, written over the finished picture from above, so that they are as sharp as the page is. */
export function createNames(canvas) {
  const pen = canvas.getContext("2d"), sizes = new Map();
  let had = false;
  return {
    /** The letters of a name, in heights of a capital, as lettering.js wants them. */
    letter(name, space) {
      const has = document.fonts.check(FONT(100), name), key = `${name} ${space}`;
      if (has !== had) { sizes.clear(); had = has; }
      if (!sizes.has(key)) {
        pen.font = FONT(100);
        const wide = (s) => pen.measureText(s).width / (100 * CAPITAL);
        sizes.set(key, { letters: [...name].map((ch, i) => { const w = wide(ch); return [ch, wide(name.slice(0, i + 1)) - w / 2 + space * i, w]; }), width: wide(name) + space * (name.length - 1) });
      }
      return sizes.get(key);
    },
    clear() { canvas.hidden = true; },
    /** Writes what lettering.js has laid out, as the ground is seen now: dark on light by day, and the other way about after dark. */
    write(laid, at, { wide, tall, dark }) {
      const k = Math.min(3, devicePixelRatio || 1), [w, h] = [Math.round(wide * k), Math.round(tall * k)];
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      canvas.hidden = false;
      pen.setTransform(k, 0, 0, k, 0, 0);
      pen.clearRect(0, 0, wide, tall);
      Object.assign(pen, { textAlign: "center", textBaseline: "alphabetic", lineJoin: "round", strokeStyle: dark ? INK : PAPER, fillStyle: dark ? PAPER : INK });
      const set = laid.flatMap((one) => placed(one, at).map((l) => [one.tall, ...l]));
      for (const round of [true, false]) for (const [size, ch, x, y, angle] of set) {
        pen.setTransform(k * Math.cos(angle), k * Math.sin(angle), -k * Math.sin(angle), k * Math.cos(angle), k * x, k * y);
        pen.font = FONT(size / CAPITAL);
        pen.lineWidth = size * 0.36;
        // The middle of the capitals is on the line of the road.
        if (round) pen.strokeText(ch, 0, size / 2); else pen.fillText(ch, 0, size / 2);
      }
    },
  };
}
