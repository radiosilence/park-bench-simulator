import { paintWord } from "./letters.js";

// What is drawn on the bicycle: the pattern on its rear guard, and the stickers it has picked up. All on one sheet.
export const SHEET = 1024, GUARD = [0, 0, 1024, 232];
const BONE = "#e4dfcc", INK = "#232b30", MOSS = "#8b9168", STONE = "#b3b2a0", YOLK = "#e6c33c", CREAM = "#f4ecd6", CORAL = "#e2654a", PINK = "#ef9bb0", BLUE = "#4fa3cf", TEAL = "#2f7f86", PLUM = "#6a4a78", LEAF = "#6f9a55";

const blob = (ctx, points, fill, line = 0) => { ctx.beginPath(); points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % points.length], m = [(x + u) / 2, (y + v) / 2]; if (i) ctx.quadraticCurveTo(x, y, ...m); else ctx.moveTo(...m); }); ctx.quadraticCurveTo(...points[0], (points[0][0] + points[1][0]) / 2, (points[0][1] + points[1][1]) / 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); } };
const dot = (ctx, x, y, r, fill, line = 0) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); } };
const stroke = (ctx, points, wide, colour = INK) => { ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.lineWidth = wide; ctx.strokeStyle = colour; ctx.stroke(); };

/** A jungle that has been at the ink: fronds, moths, eyes, snails and toadstools with no room left between them. */
function jungle(ctx, [, , w, h]) {
  let seed = 41;
  const rnd = (lo = 0, hi = 1) => { seed = (seed * 16807) % 2147483647; return lo + (seed / 2147483647) * (hi - lo); };
  ctx.fillStyle = BONE;
  ctx.fillRect(0, 0, w, h);
  const at = (x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
  const frond = (colour) => { stroke(ctx, [[0, 0], [26, -5], [54, -2], [84, 6]], 3.4); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { const x = i * 10.5, l = 25 - Math.abs(i - 3) * 3; blob(ctx, [[x - 4, s], [x + 1, s * l * 0.55], [x + 9, s * l * 1.15], [x + 10, s * l * 0.5]], colour, 2); } };
  const eye = () => { blob(ctx, [[-26, 0], [-8, -17], [10, -17], [27, 0], [10, 15], [-8, 15]], CREAM, 3.4); dot(ctx, 1, 0, 11, YOLK, 2.6); dot(ctx, 1, 0, 5, INK); dot(ctx, 4, -4, 2, CREAM); for (let i = 0; i < 6; i++) stroke(ctx, [[-17 + i * 7, -13 - 2 * Math.sin(i * 0.63)], [-21 + i * 8.4, -22 - 4 * Math.sin(i * 0.63)]], 2.2); };
  const moth = () => { for (const s of [-1, 1]) { blob(ctx, [[0, -4], [s * 14, -26], [s * 38, -22], [s * 30, -2], [s * 12, 4]], STONE, 2.8); blob(ctx, [[0, 2], [s * 22, 2], [s * 25, 21], [s * 10, 23]], MOSS, 2.6); dot(ctx, s * 24, -13, 5.5, YOLK, 2.2); dot(ctx, s * 24, -13, 1.8, INK); stroke(ctx, [[0, -11], [s * 5, -22], [s * 11, -26]], 1.8); } blob(ctx, [[-4, -13], [4, -13], [4, 17], [0, 23], [-4, 17]], INK); };
  const snail = () => { blob(ctx, [[-30, 14], [-6, 8], [22, 10], [33, -8], [38, -4], [34, 16], [4, 19], [-26, 19]], CREAM, 2.6); dot(ctx, -2, -2, 17, YOLK, 2.8); ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.36, r = 15 - i * 0.37; ctx.lineTo(-2 + Math.cos(a) * r, -2 + Math.sin(a) * r); } ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke(); for (const x of [32, 38]) { stroke(ctx, [[x - 2, -6], [x + 2, -17]], 1.8); dot(ctx, x + 2, -18, 2.4, INK); } };
  const stool = () => { blob(ctx, [[-6, 0], [6, 0], [8, 24], [-8, 24]], CREAM, 2.4); blob(ctx, [[-25, 2], [-18, -19], [0, -27], [18, -19], [25, 2], [0, 5]], INK); for (const [x, y, r] of [[-11, -8, 4], [3, -16, 4.6], [13, -5, 3.4]]) dot(ctx, x, y, r, BONE); };
  const flower = () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; blob(ctx, [[Math.cos(a - 0.3) * 8, Math.sin(a - 0.3) * 8], [Math.cos(a - 0.22) * 25, Math.sin(a - 0.22) * 25], [Math.cos(a + 0.22) * 25, Math.sin(a + 0.22) * 25], [Math.cos(a + 0.3) * 8, Math.sin(a + 0.3) * 8]], i % 2 ? CREAM : STONE, 2); } dot(ctx, 0, 0, 8, INK); dot(ctx, 0, 0, 4, YOLK); };
  // Rings like the grain of a plank, then fronds, then everything with a face on top of them, and dots wherever the pen rested.
  for (let i = 0; i < 9; i++) for (let r = 5; r > 0; r--) dot(ctx, 60 + i * 118 + rnd(-20, 20), i % 2 ? 40 : 190, r * 15, r % 2 ? "#cfcbb6" : BONE, 1.6);
  for (let i = 0; i < 78; i++) at((i % 26) * 41 + rnd(-24, 12), h * [0.12, 0.5, 0.9][Math.floor(i / 26)] + rnd(-16, 16), rnd(0, 6.28), rnd(0.72, 1.02), () => frond([MOSS, STONE, INK, "#9aa07c"][(i * 7) % 4]));
  const cast = [eye, moth, flower, snail, stool, flower, eye, stool, moth, snail, flower];
  for (let i = 0; i < 34; i++) at(20 + Math.floor(i / 2) * 62 + (i % 2) * 31 + rnd(-6, 6), h * (i % 2 ? 0.73 : 0.27) + rnd(-12, 12), rnd(-0.6, 0.6), rnd(1.02, 1.26), cast[(i * 5) % cast.length]);
  for (let i = 0; i < 120; i++) dot(ctx, rnd(0, w), rnd(0, h), rnd(1.4, 3.2), i % 4 ? INK : YOLK);
}

/** Each sticker fills a square of 200 with nothing outside its own outline. */
const DRAWN = {
  goblin(ctx) { blob(ctx, [[8, 66], [52, 58], [64, 26], [136, 26], [148, 58], [192, 66], [158, 104], [142, 160], [100, 186], [58, 160], [42, 104]], CREAM); blob(ctx, [[18, 72], [58, 66], [70, 36], [130, 36], [142, 66], [182, 72], [150, 100], [134, 152], [100, 176], [66, 152], [50, 100]], LEAF, 5); for (const x of [76, 124]) { dot(ctx, x, 86, 15, YOLK, 4); dot(ctx, x + 3, 88, 5, INK); } blob(ctx, [[94, 96], [106, 96], [114, 122], [100, 130], [86, 122]], "#5c8547", 4); stroke(ctx, [[66, 134], [84, 146], [116, 146], [138, 130]], 5); for (const x of [84, 112]) blob(ctx, [[x, 140], [x + 9, 140], [x + 5, 156]], CREAM, 2.5); },
  sun(ctx) { dot(ctx, 100, 100, 92, CREAM); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, p = (r, d) => [100 + Math.cos(a + d) * r, 100 + Math.sin(a + d) * r]; ctx.beginPath(); ctx.moveTo(...p(56, -0.17)); ctx.lineTo(...p(84, 0)); ctx.lineTo(...p(56, 0.17)); ctx.fillStyle = CORAL; ctx.fill(); } dot(ctx, 100, 100, 54, YOLK, 5); blob(ctx, [[60, 84], [94, 80], [96, 96], [80, 106], [64, 100]], INK); blob(ctx, [[106, 80], [142, 84], [138, 100], [120, 106], [104, 96]], INK); stroke(ctx, [[78, 124], [100, 134], [124, 122]], 5); },
  pigeon(ctx) { ctx.fillStyle = PINK; ctx.fillRect(6, 6, 188, 188); blob(ctx, [[24, 150], [62, 104], [96, 92], [106, 48], [136, 34], [158, 52], [152, 92], [150, 134], [112, 164], [66, 160]], "#7f93a3", 5); blob(ctx, [[108, 74], [154, 74], [152, 98], [108, 98]], TEAL); blob(ctx, [[50, 132], [92, 112], [122, 126], [84, 150]], "#5a6e7e", 4); dot(ctx, 136, 56, 7, CORAL, 3); blob(ctx, [[156, 54], [178, 62], [156, 68]], INK); for (const x of [96, 120]) stroke(ctx, [[x, 160], [x, 182], [x + 12, 184]], 5, CORAL); },
  star(ctx) { ctx.fillStyle = BLUE; ctx.fillRect(6, 6, 188, 188); ctx.save(); ctx.beginPath(); ctx.rect(6, 6, 188, 188); ctx.clip(); for (let k = 0; k < 7; k++) stroke(ctx, [[6, 20 + k * 28], [54, 6 + k * 28], [100, 28 + k * 28], [148, 4 + k * 28], [194, 22 + k * 28]], 9, k % 2 ? PINK : CREAM); ctx.restore(); const pts = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283 - 1.571, r = i % 2 ? 34 : 78; return [100 + Math.cos(a) * r, 104 + Math.sin(a) * r]; }); ctx.beginPath(); pts.forEach((p) => ctx.lineTo(...p)); ctx.closePath(); ctx.fillStyle = CORAL; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); },
  pint(ctx) { blob(ctx, [[34, 14], [166, 14], [160, 190], [40, 190]], CREAM); ctx.beginPath(); ctx.moveTo(48, 34); ctx.lineTo(152, 34); ctx.lineTo(138, 176); ctx.lineTo(62, 176); ctx.closePath(); ctx.fillStyle = "#e3a52f"; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); blob(ctx, [[44, 38], [66, 20], [100, 28], [130, 18], [156, 38], [142, 60], [112, 50], [84, 62], [56, 52]], "#fffaf0", 4); for (const [x, y] of [[82, 96], [116, 84], [98, 128], [122, 146], [80, 150]]) dot(ctx, x, y, 5, "#f7d98a"); },
  moon(ctx) { dot(ctx, 100, 100, 92, PLUM); dot(ctx, 100, 100, 62, YOLK, 5); dot(ctx, 128, 84, 54, PLUM); blob(ctx, [[40, 118], [80, 112], [92, 130], [66, 140]], INK); for (const [x, y] of [[132, 50], [158, 96], [124, 126], [146, 150]]) { stroke(ctx, [[x - 9, y], [x + 9, y]], 4, CREAM); stroke(ctx, [[x, y - 9], [x, y + 9]], 4, CREAM); } },
  crow(ctx) { ctx.fillStyle = CREAM; ctx.fillRect(6, 6, 188, 188); blob(ctx, [[16, 146], [70, 120], [104, 78], [120, 46], [150, 44], [196, 62], [160, 78], [148, 124], [104, 158], [58, 156]], INK); dot(ctx, 142, 58, 6, YOLK); for (const x of [100, 122]) stroke(ctx, [[x, 150], [x, 180], [x + 13, 182]], 6); },
  words(ctx) { ctx.fillStyle = CORAL; ctx.fillRect(6, 34, 188, 132); ctx.fillStyle = CREAM; paintWord(ctx, "SIT", 100, 92, 40, "center"); paintWord(ctx, "DOWN", 100, 150, 40, "center"); },
  toad(ctx) { blob(ctx, [[10, 140], [36, 76], [56, 40], [84, 62], [116, 62], [144, 40], [164, 76], [190, 140], [150, 180], [50, 180]], TEAL, 6); for (const x of [58, 142]) { dot(ctx, x, 62, 18, YOLK, 4); stroke(ctx, [[x - 9, 62], [x + 9, 62]], 6); } stroke(ctx, [[36, 122], [70, 138], [130, 138], [164, 122]], 6); for (const [x, y, r] of [[70, 98, 7], [100, 88, 9], [128, 102, 6]]) dot(ctx, x, y, r, LEAF); },
  waves(ctx) { ctx.fillStyle = CREAM; ctx.fillRect(6, 6, 188, 188); for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) for (const [s, colour] of [[26, INK], [19, r % 2 ? BLUE : PINK], [12, CREAM], [6, INK]]) { ctx.beginPath(); ctx.arc(k * 40 + (r % 2) * 20, 40 + r * 32, s, Math.PI, 0); ctx.fillStyle = colour; ctx.fill(); } ctx.clearRect(0, 0, 6, 200); ctx.clearRect(194, 0, 6, 200); ctx.clearRect(0, 194, 200, 6); },
};
/** Where on the sheet each sticker is: [left, top, across, down]. */
export const STICKERS = Object.fromEntries(Object.keys(DRAWN).map((k, i) => [k, [(i % 5) * 204 + 2, 244 + Math.floor(i / 5) * 204, 200, 200]]));

export function paintBike() {
  const canvas = Object.assign(document.createElement("canvas"), { width: SHEET, height: SHEET }), ctx = canvas.getContext("2d");
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.save();
  ctx.beginPath(); ctx.rect(...GUARD); ctx.clip();
  jungle(ctx, GUARD);
  ctx.restore();
  for (const [k, [x, y, w, h]] of Object.entries(STICKERS)) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); DRAWN[k](ctx); ctx.restore(); }
  return canvas;
}
