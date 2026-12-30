// An alphabet sawn from short boards. No two boards touch, so a word can be cut clean through a plank and the plank
// still holds together. Strokes are [x1, y1, x2, y2, width] in a cap height of 1, y up.
const T = 0.17, L = 0.085;
const left = [L, 0, L, 1], top = (to = 0.385, from = 0.215) => [from, 1 - L, to, 1 - L], mid = (to = 0.385, y = 0.5, from = 0.215) => [from, y, to, y], low = (to = 0.385, from = 0.215) => [from, L, to, L];
const right = (a = 0, b = 1, x = 0.515) => [x, a, x, b];
const GLYPHS = {
  A: [0.6, [L, 0, L, 0.785], right(0, 0.785), [0, 1 - L, 0.6, 1 - L], mid(0.385, 0.42)],
  B: [0.57, left, top(0.355), mid(0.355), low(0.355), right(0.03, 0.47, 0.48), right(0.53, 0.97, 0.48)],
  C: [0.54, left, top(0.54), low(0.54)],
  D: [0.6, left, top(), low(), right(0.08, 0.92)],
  E: [0.53, left, top(0.52), mid(0.46), low(0.53)],
  F: [0.52, left, top(0.52), mid(0.45)],
  G: [0.6, left, top(0.56), low(), right(0, 0.46)],
  Q: [0.6, left, right(0.2), top(), low(), [0.38, 0.27, 0.56, 0.03, 0.13]],
  H: [0.6, left, right(), mid()],
  I: [0.17, left],
  J: [0.5, [0.415, 0.215, 0.415, 1], [0, L, 0.5, L]],
  K: [0.6, left, [0.27, 0.56, 0.5, 1], [0.27, 0.44, 0.52, 0]],
  L: [0.5, left, low(0.5)],
  M: [0.8, [L, 0, L, 0.785], [0.4, 0.22, 0.4, 0.785], [0.715, 0, 0.715, 0.785], [0, 1 - L, 0.8, 1 - L]],
  N: [0.66, left, right(0, 1, 0.575), [0.265, 0.97, 0.395, 0.03, 0.13]],
  O: [0.6, left, right(), top(), low()],
  P: [0.57, left, top(0.355), mid(0.355, 0.42), right(0.335, 1, 0.485)],
  R: [0.59, left, top(0.365), mid(0.365, 0.46), right(0.4, 1, 0.495), [0.4, 0.33, 0.515, 0]],
  S: [0.58, [0, 1 - L, 0.56, 1 - L], [L, 0.62, L, 0.795], [0, 0.5, 0.58, 0.5], [0.495, 0.205, 0.495, 0.38], [0.02, L, 0.58, L]],
  T: [0.58, [0, 1 - L, 0.58, 1 - L], [0.29, 0, 0.29, 0.785]],
  U: [0.6, [L, 0.215, L, 1], right(0.215), [0, L, 0.6, L]],
  V: [0.6, [L, 1, 0.21, 0], [0.515, 1, 0.39, 0]],
  W: [0.84, [L, 1, 0.215, 0], [0.42, 0.8, 0.42, 0.3, 0.12], [0.755, 1, 0.625, 0]],
  0: [0.56, [L, 0.03, L, 0.97], right(0.03, 0.97, 0.475), top(0.345), low(0.345)],
  1: [0.3, right(0, 1, 0.215), [0, 0.86, 0.1, 0.94, 0.15]],
  2: [0.56, [0, 1 - L, 0.56, 1 - L], right(0.62, 0.795, 0.475), [0, 0.5, 0.56, 0.5], [L, 0.205, L, 0.38], [0, L, 0.56, L]],
  3: [0.56, [0, 1 - L, 0.345, 1 - L], [0.07, 0.5, 0.345, 0.5], [0, L, 0.345, L], right(0.03, 0.47, 0.475), right(0.53, 0.97, 0.475)],
  4: [0.6, [L, 0.47, L, 1], [0, 0.35, 0.36, 0.35], right(0, 1, 0.475)],
  5: [0.56, [0, 1 - L, 0.54, 1 - L], [L, 0.62, L, 0.795], [0, 0.5, 0.56, 0.5], [0.475, 0.205, 0.475, 0.38], [0, L, 0.56, L]],
  6: [0.56, [L, 0, L, 1], [0.215, 1 - L, 0.54, 1 - L], [0.215, 0.5, 0.56, 0.5], [0.475, 0.205, 0.475, 0.38], [0.215, L, 0.56, L]],
  7: [0.54, [0, 1 - L, 0.54, 1 - L], [0.42, 0.785, 0.22, 0]],
  8: [0.56, [L, 0.03, L, 0.47], [L, 0.53, L, 0.97], right(0.03, 0.47, 0.475), right(0.53, 0.97, 0.475), top(0.345), mid(0.345), low(0.345)],
  9: [0.56, right(0, 1, 0.475), [0.02, 1 - L, 0.345, 1 - L], [L, 0.62, L, 0.795], [0, 0.5, 0.345, 0.5], [0.02, L, 0.345, L]],
  "&": [0.66, [0.11, 0.62, 0.11, 0.9, 0.15], [0.2, 0.93, 0.4, 0.93, 0.14], [0.42, 0.62, 0.42, 0.84, 0.15], [0.17, 0.56, 0.56, 0.02, 0.15], [L, 0.1, L, 0.42, 0.15], [0.19, 0.07, 0.38, 0.07, 0.14]],
  "%": [0.68, [0.1, 0.62, 0.1, 0.98, 0.2], [0.58, 0.02, 0.58, 0.38, 0.2], [0.13, 0, 0.55, 1, 0.12]],
  X: [0.62, [0.1, 1, 0.52, 0], [0.52, 1, 0.38, 0.667, 0.16], [0.24, 0.333, 0.1, 0, 0.16]],
  Z: [0.56, [0, 1 - L, 0.56, 1 - L], [0.43, 0.755, 0.13, 0.245], [0, L, 0.56, L]],
  "'": [0.17, [L, 0.7, L, 1, 0.14]],
  Y: [0.58, [L, 0.5, L, 1], [0.495, 0.5, 0.495, 1], [0.29, 0, 0.29, 0.455]],
};
const ACUTE = [0.24, 1.09, 0.4, 1.27, 0.12];
GLYPHS["Ó"] = [...GLYPHS.O, ACUTE];
GLYPHS["Ń"] = [...GLYPHS.N, ACUTE];
GLYPHS["Ł"] = [0.56, [0.145, 0, 0.145, 0.42], [0.145, 0.63, 0.145, 1], [0, 0.44, 0.34, 0.62, 0.12], low(0.56, 0.275)];

// The letters that a signwriter would round off, as lines from point to point. They are for `solid` words, and the rest are as above.
// Each stroke has the point that the one before it came from and the one that the next goes to, so that they can meet at a clean corner.
const lines = (width, ...paths) => [width, ...paths.flatMap((p) => p.slice(1).map((q, i) => [...p[i], ...q, undefined, p[i - 1], p[i + 2]]))], A0 = L, A1 = 1 - L, stem = [[L, 0], [L, 1]];
const PAINTED = {
  A: lines(0.66, [[0.085, 0], [0.33, 0.988], [0.575, 0]], [[0.19, 0.3], [0.47, 0.3]]),
  B: lines(0.58, stem, [[L, A1], [0.35, A1], [0.47, 0.81], [0.47, 0.62], [0.35, 0.515], [L, 0.515]], [[0.42, 0.458], [0.49, 0.4], [0.49, 0.19], [0.36, A0], [L, A0]]),
  C: lines(0.57, [[0.49, 0.76], [0.37, A1], [0.24, A1], [L, 0.75], [L, 0.25], [0.24, A0], [0.37, A0], [0.49, 0.24]]),
  D: lines(0.6, stem, [[L, A1], [0.32, A1], [0.515, 0.72], [0.515, 0.28], [0.32, A0], [L, A0]]),
  G: lines(0.6, [[0.5, 0.77], [0.38, A1], [0.24, A1], [L, 0.75], [L, 0.25], [0.24, A0], [0.515, A0], [0.515, 0.46], [0.36, 0.46]]),
  J: lines(0.5, [[0.415, 1], [0.415, 0.22], [0.3, A0], [0.16, A0], [0.05, 0.2]]),
  K: lines(0.6, stem, [[0.14, 0.4], [0.5, 1]], [[0.298, 0.478], [0.52, 0]]),
  M: lines(0.8, stem, [[0.715, 0], [0.715, 1]], [[0.1, 0.988], [0.4, 0.2], [0.7, 0.988]]),
  N: lines(0.62, stem, [[0.535, 0], [0.535, 1]], [[0.095, 0.988], [0.525, 0.012]]),
  O: lines(0.6, [[L, 0.5], [L, 0.75], [0.24, A1], [0.36, A1], [0.515, 0.75], [0.515, 0.25], [0.36, A0], [0.24, A0], [L, 0.25], [L, 0.5]]),
  Q: lines(0.6, [[L, 0.5], [L, 0.75], [0.24, A1], [0.36, A1], [0.515, 0.75], [0.515, 0.25], [0.36, A0], [0.24, A0], [L, 0.25], [L, 0.5]], [[0.34, 0.3], [0.54, 0.02]]),
  P: lines(0.57, stem, [[L, A1], [0.36, A1], [0.485, 0.8], [0.485, 0.56], [0.36, 0.44], [L, 0.44]]),
  R: lines(0.6, stem, [[L, A1], [0.36, A1], [0.485, 0.8], [0.485, 0.58], [0.36, 0.46], [L, 0.46]], [[0.339, 0.358], [0.51, 0]]),
  S: lines(0.58, [[0.49, 0.79], [0.38, A1], [0.2, A1], [L, 0.8], [L, 0.65], [0.2, 0.54], [0.38, 0.46], [0.495, 0.35], [0.495, 0.2], [0.38, A0], [0.19, A0], [0.08, 0.21]]),
  U: lines(0.6, [[L, 1], [L, 0.25], [0.24, A0], [0.36, A0], [0.515, 0.25], [0.515, 1]]),
  V: lines(0.62, [[0.085, 1], [0.31, 0.012], [0.535, 1]]),
  W: lines(0.86, [[0.08, 1], [0.24, 0.012], [0.43, 0.86], [0.62, 0.012], [0.78, 1]]),
  X: lines(0.62, [[0.09, 1], [0.53, 0]], [[0.53, 1], [0.09, 0]]),
  Y: lines(0.62, [[0.08, 1], [0.31, 0.46], [0.54, 1]], [[0.31, 0.46], [0.31, 0]]),
  Z: lines(0.56, [[0, A1], [0.43, A1], [0.13, A0], [0.56, A0]]),
};

/**
 * The boards of a word as four-cornered shapes, y up from the baseline, `size` tall. With `solid` the boards run into each
 * other as painted letters do, that many times as thick, and with `serif` the upright ones have feet.
 */
export function boards(text, size = 1, { space = 0.13, word = 0.42, solid = 0, serif = 0 } = {}) {
  const out = [];
  let x = 0;
  [...text.toUpperCase()].forEach((ch, i) => {
    const glyph = (solid && PAINTED[ch]) || GLYPHS[ch];
    if (!glyph) { x += word; return; }
    glyph.slice(1).forEach(([x1, y1, x2, y2, w = T, before, after], k) => {
      const run = [[x1, y1], [x2, y2]], meets = [];
      if (solid) {
        // Further along itself at both ends, but never out of the letter.
        const e = Math.max(0, (1 - solid) * L), l = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / l, dy = (y2 - y1) / l, fit = ([x, y], s) => { let r = 0.09; if (dy) r = Math.min(r, ((dy * s > 0 ? 1 - e : e) - y) / (dy * s)); if (dx) r = Math.min(r, ((dx * s > 0 ? glyph[0] - e : e) - x) / (dx * s)); return [x + dx * s * r, y + dy * s * r]; };
        const upright = x1 === x2, ends = [Math.min(y1, y2) < 0.01, Math.max(y1, y2) > 0.99];
        { [x1, y1] = fit([x1, y1], -1); [x2, y2] = fit([x2, y2], 1); }
        w *= solid;
        // Where a line turns a corner, both strokes are cut along the line that halves it. At a sharp one, and at the top and foot of the letter, a slanting stroke is cut level.
        [[before, ...run], [...run, after]].forEach((three, q) => {
          const [end, other] = q ? [run[1], run[0]] : run, l = Math.hypot(end[0] - other[0], end[1] - other[1]), [ux, uy] = [(end[0] - other[0]) / l, (end[1] - other[1]) / l], joins = q ? after : before;
          if (joins) {
            const [[ax, ay], [bx, by], [cx, cy]] = three, u = Math.hypot(bx - ax, by - ay), v = Math.hypot(cx - bx, cy - by), n0 = [(ay - by) / u, (bx - ax) / u], n1 = [(by - cy) / v, (cx - bx) / v], turn = n0[0] * n1[0] + n0[1] * n1[1];
            if (turn > -0.05) { meets[q] = [1, -1].map((s) => [0, 1].map((i) => three[1][i] + (s * w * (n0[i] + n1[i])) / 2 / (1 + turn))); return; }
          }
          if (Math.abs(uy) < 0.5 || upright) return;
          const edge = uy > 0 ? 1 - e : e, level = joins ? end[1] : Math.abs(edge - end[1]) < 0.13 ? edge : null;
          if (level === null) return;
          const x = end[0] + (ux / uy) * (level - end[1]), half = w / 2 / Math.abs(uy), side = Math.sign(uy) * (q ? -1 : 1);
          meets[q] = [[x + side * half, level], [x - side * half, level]];
        });
        if (serif && upright) ends.forEach((is, q) => { if (is) { const h = q ? [1 - e - 0.075, 1 - e] : [e, e + 0.075]; out.push([[x1 - w * 0.5 - 0.055, h[1]], [x1 + w * 0.5 + 0.055, h[1]], [x1 + w * 0.5 + 0.055, h[0]], [x1 - w * 0.5 - 0.055, h[0]]].map(([a, b]) => [(a + x) * size, b * size])); } });
      }
      const l = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / l, dy = (y2 - y1) / l, nx = -dy * w / 2, ny = dx * w / 2;
      // A saw held by hand is never quite square.
      const skew = (n) => solid ? 0 : (((Math.sin(i * 12.9 + k * 78.2 + n * 37.7) * 43758.5) % 1) * 0.022), a = skew(1), b = skew(2);
      const [p0, p1] = meets[0] ?? [[x1 + nx + dx * a, y1 + ny + dy * a], [x1 - nx - dx * a, y1 - ny - dy * a]], [q0, q1] = meets[1] ?? [[x2 + nx + dx * b, y2 + ny + dy * b], [x2 - nx - dx * b, y2 - ny - dy * b]];
      out.push([p0, q0, q1, p1].map(([u, v]) => [(u + x) * size, v * size]));
    });
    x += glyph[0] + space;
  });
  return { boards: out, width: (x - space) * size };
}

/** A word as markup, for headings. The words themselves stay readable to a screen reader. */
export function plankWord(text, { tag = "span", className = "" } = {}) {
  const lines = text.split("|"), rows = lines.map((l) => boards(l)), width = Math.max(...rows.map((r) => r.width)), step = 1.16;
  const path = rows.map((r, i) => r.boards.map((b) => `M${b.map(([x, y]) => `${x.toFixed(3)} ${(1 - y + i * step).toFixed(3)}`).join("L")}Z`).join("")).join("");
  return `<${tag} class="planks ${className}"><span class="unseen">${text.replaceAll("|", " ")}</span><svg viewBox="0 0 ${width.toFixed(3)} ${(1 + (rows.length - 1) * step).toFixed(3)}" aria-hidden="true"><path d="${path}"/></svg></${tag}>`;
}

/** Draws a word on a canvas with its baseline at (x, y). */
export function paintWord(ctx, text, x, y, size, align = "left") {
  const { boards: list, width } = boards(text, size), at = x - (align === "center" ? width / 2 : align === "right" ? width : 0);
  ctx.beginPath();
  for (const b of list) { b.forEach(([u, v], i) => ctx[i ? "lineTo" : "moveTo"](at + u, y - v)); ctx.closePath(); }
  ctx.fill();
  return width;
}
