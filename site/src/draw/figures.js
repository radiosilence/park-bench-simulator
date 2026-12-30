// People, drawn on a canvas as cut paper: a skeleton that walks, dressed in a few flat shapes. Everyone faces right, with
// their feet on the baseline and lengths in metres. Nobody here is anybody.
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;

function pen(ctx, k, x0, y0) {
  const X = (x) => x0 + x * k, Y = (y) => y0 - y * k;
  const api = {
    ctx, X, Y, k,
    line(points, width, colour) {
      ctx.strokeStyle = colour; ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = width * k;
      ctx.beginPath(); points.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](X(x), Y(y))); ctx.stroke();
    },
    shape(points, colour) {
      // A smooth outline through the points; a point marked with a third value is a corner.
      ctx.fillStyle = colour; ctx.beginPath();
      const n = points.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const s = mid(points[n - 1], points[0]);
      ctx.moveTo(X(s[0]), Y(s[1]));
      points.forEach((p, i) => { const m = mid(p, points[(i + 1) % n]); if (p[2]) { ctx.lineTo(X(p[0]), Y(p[1])); ctx.lineTo(X(m[0]), Y(m[1])); } else ctx.quadraticCurveTo(X(p[0]), Y(p[1]), X(m[0]), Y(m[1])); });
      ctx.fill();
    },
    oval(x, y, rx, ry, colour, turn = 0) { ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * k, ry * k, -turn, 0, TAU); ctx.fill(); },
    ring(x, y, r, width, colour) { ctx.strokeStyle = colour; ctx.lineWidth = width * k; ctx.beginPath(); ctx.arc(X(x), Y(y), r * k, 0, TAU); ctx.stroke(); },
  };
  return api;
}

/** The hip, knee, ankle and toe of one leg at a point of its stride. */
function leg(hip, f, { swing = 0.42, lift = 0.95, length = 0.45 }) {
  f = ((f % 1) + 1) % 1;
  const a = swing * cos(f * TAU), bend = 0.1 + (f > 0.5 ? lift * sin((f - 0.5) * TAU) : 0), knee = [hip[0] + sin(a) * length, hip[1] - cos(a) * length], b = a - bend;
  const ankle = [knee[0] + sin(b) * length, knee[1] - cos(b) * length], flat = f > 0.5 ? b * 0.9 - 0.1 : Math.max(-0.25, b * 0.5);
  return { knee, ankle, toe: [ankle[0] + 0.15 * cos(flat), ankle[1] - 0.035 + 0.15 * sin(flat)] };
}
const DARK = 0.76;
const shade = (hex, k = DARK) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k)).join(",")})`; };

function walker(d, f, o) {
  if (o.dance !== undefined) {
    const arms = [[[[0.2, -0.02], [0.24, 0.24]], [[-0.18, -0.08], [-0.3, 0.14]]], [[[0.22, 0.06], [0.16, 0.32]], [[-0.2, 0.02], [-0.14, 0.28]]], [[[0.16, -0.16], [0.36, -0.04]], [[-0.14, -0.2], [0.04, -0.3]]]][o.dance];
    o = { ...o, still: true, hold: o.hold ?? ((far, { shoulder: [x, y] }) => arms[far].map(([u, v]) => [x + u, y + v])), lean: (o.lean ?? 0.04) + [0.1, -0.08, 0.02][o.dance], back: 0.92 - [0.05, 0, 0.07][o.dance], bend: [0.13, -0.05, 0.1][o.dance] };
  }
  const { skin = "#d9a077", hair = "#5a4236", coat = "#3f7580", legs = "#4d5a62", shoes = "#6b4a3a", tall = 1, lean = 0.04, arms = 0.55, stride = {}, back = 0.92, skirt = 0.62, bareLegs, head = {}, hold, still } = o;
  const len = 0.45 * tall, bob = still ? 0 : 0.018 * cos(f * TAU * 2), hip = [0, back * tall + bob], neck = [hip[0] + 0.54 * tall * sin(lean), hip[1] + 0.5 * tall * cos(lean)], face = [neck[0] + 0.035 + 0.1 * sin(lean), neck[1] + 0.155 * tall];
  const at = (u, v) => [hip[0] + (neck[0] - hip[0]) * v + u, hip[1] + (neck[1] - hip[1]) * v];
  const limb = (far) => {
    const g = o.dance !== undefined ? { knee: [far ? -0.1 + o.bend : 0.1 + o.bend * 0.6, hip[1] - len * 0.95], ankle: [far ? -0.16 : 0.12, 0.05], toe: [far ? -0.02 : 0.27, 0.02] }
      : still ? { knee: [far ? -0.03 : 0.03, hip[1] - len], ankle: [far ? -0.04 : 0.02, hip[1] - len * 2], toe: [far ? 0.1 : 0.17, hip[1] - len * 2 - 0.035] } : leg(hip, f + (far ? 0.5 : 0), { ...stride, length: len });
    const c = far ? shade(legs) : legs;
    d.line([[hip[0], hip[1]], g.knee], 0.15 * tall, c);
    d.line([g.knee, g.ankle], (bareLegs ? 0.085 : 0.115) * tall, bareLegs ? (far ? shade(bareLegs) : bareLegs) : c);
    d.line([[g.ankle[0] - 0.02, g.ankle[1] - 0.015], g.toe], 0.08 * tall, far ? shade(shoes) : shoes);
  };
  const arm = (far) => {
    const s = still ? 0 : sin(f * TAU + (far ? 0 : Math.PI) + Math.PI / 2) * arms, shoulder = at(0, 0.9), c = far ? shade(coat) : shade(coat, 0.9);
    const given = hold?.(far ? 1 : 0, { shoulder, hip, neck, at });
    const elbow = given?.[0] ?? [shoulder[0] + sin(s - 0.12) * 0.27 * tall, shoulder[1] - cos(s) * 0.27 * tall], hand = given?.[1] ?? [elbow[0] + sin(s + 0.28 + (o.bent ?? 0)) * 0.25 * tall, elbow[1] - cos(s + 0.28 + (o.bent ?? 0)) * 0.25 * tall];
    d.line([shoulder, elbow, hand], 0.1 * tall, c);
    d.oval(hand[0], hand[1], 0.042, 0.045, far ? shade(skin) : skin);
    return hand;
  };
  o.behind?.(d, { hip, neck, face, at, f });
  const farHand = arm(1);
  limb(1);
  limb(0);
  const hem = skirt * tall, sway = still ? 0 : 0.05 * sin(f * TAU * 2);
  d.shape([[...at(-0.12, 1.0)], [...at(0.1, 1.02)], [...at(0.17, 0.78)], [...at(0.15, 0.25)], [hip[0] + 0.19 + sway, hem, 1], [hip[0] - 0.17 - sway, hem, 1], [...at(-0.15, 0.3)], [...at(-0.17, 0.75)]], coat);
  d.shape([[...at(-0.12, 0.98)], [...at(-0.03, 0.9)], [...at(-0.05, 0.3)], [hip[0] - 0.07 - sway, hem, 1], [hip[0] - 0.17 - sway, hem, 1], [...at(-0.15, 0.3)], [...at(-0.17, 0.75)]], shade(coat, 0.86));
  // Head: jaw, hair, and a nose to say which way it is going.
  d.line([[neck[0] + 0.005, neck[1] - 0.02], [face[0] - 0.02, face[1] - 0.06]], 0.095 * tall, shade(skin, 0.88));
  d.oval(face[0], face[1], 0.088 * tall, 0.112 * tall, skin);
  d.shape([[face[0] + 0.07 * tall, face[1] + 0.03], [face[0] + 0.118 * tall, face[1] - 0.012, 1], [face[0] + 0.07 * tall, face[1] - 0.03]], skin);
  if (head.hair !== false) d.shape([[face[0] + 0.05 * tall, face[1] + 0.11 * tall], [face[0] + 0.088 * tall, face[1] + 0.06 * tall], [face[0] + 0.02 * tall, face[1] + 0.05 * tall], [face[0] - 0.015, face[1] - 0.015], [face[0] - 0.03, face[1] - 0.07 - (head.long ?? 0)], [face[0] - 0.11 * tall, face[1] - 0.05 - (head.long ?? 0)], [face[0] - 0.12 * tall, face[1] + 0.05], [face[0] - 0.04 * tall, face[1] + 0.13 * tall]], hair);
  head.draw?.(d, face, tall);
  const hand = arm(0);
  o.front?.(d, { hip, neck, face, hand, farHand, at, f });
}

function dog(d, x, y, f, colour, size = 1, low = 1) {
  const s = size, h = 0.36 * s * low, body = [[x - 0.26 * s, y + h + 0.05 * s], [x + 0.24 * s, y + h + 0.07 * s]];
  for (const [bx, k] of [[-0.24, 0], [0.2, 0.5], [-0.2, 0.5], [0.24, 0]]) { const a = 0.45 * cos((f * 2 + k) * TAU); d.line([[x + bx * s, y + h], [x + bx * s + sin(a) * h * 0.55, y + h * 0.48], [x + bx * s + sin(a) * h, y + 0.03 + Math.max(0, sin((f * 2 + k) * TAU)) * 0.05]], 0.06 * s, k ? shade(colour) : colour); }
  d.line(body, 0.2 * s, colour);
  d.line([[x + 0.26 * s, y + h + 0.1 * s], [x + 0.37 * s, y + h + 0.27 * s]], 0.13 * s, colour);
  d.line([[x + 0.37 * s, y + h + 0.28 * s], [x + 0.52 * s, y + h + 0.23 * s]], 0.1 * s, colour);
  d.oval(x + 0.565 * s, y + h + 0.245 * s, 0.02 * s, 0.018 * s, "#2f3b44");
  d.shape([[x + 0.31 * s, y + h + 0.36 * s], [x + 0.39 * s, y + h + 0.35 * s], [x + 0.33 * s, y + h + 0.16 * s]], shade(colour));
  d.line([[x - 0.33 * s, y + h + 0.1 * s], [x - 0.42 * s, y + h + 0.24 * s], [x - (0.44 + 0.05 * sin(f * TAU * 4)) * s, y + h + 0.36 * s]], 0.045 * s, colour);
  return [x + 0.33 * s, y + h + 0.2 * s];
}
const wheel = (d, x, y, r, colour = "#3b434a") => { d.ring(x, y, r, 0.025, colour); d.oval(x, y, 0.02, 0.02, colour); };
const flatCap = (colour) => (d, [x, y], t) => d.shape([[x + 0.16 * t, y + 0.055 * t], [x + 0.08 * t, y + 0.13 * t], [x - 0.06 * t, y + 0.14 * t], [x - 0.125 * t, y + 0.05 * t], [x, y + 0.045 * t]], colour);
const bobble = (colour, pom) => (d, [x, y], t) => { d.shape([[x + 0.1 * t, y + 0.03 * t], [x + 0.09 * t, y + 0.13 * t], [x - 0.03 * t, y + 0.17 * t], [x - 0.12 * t, y + 0.1 * t], [x - 0.115 * t, y + 0.01 * t]], colour); d.oval(x - 0.04 * t, y + 0.185 * t, 0.04, 0.04, pom); };
const scarf = (colour) => (d, { neck, f }) => { d.line([[neck[0] - 0.07, neck[1] + 0.02], [neck[0] + 0.07, neck[1] + 0.01]], 0.09, colour); d.shape([[neck[0] - 0.05, neck[1] + 0.03], [neck[0] - 0.24, neck[1] + 0.03 + 0.03 * sin(f * TAU * 2)], [neck[0] - 0.42, neck[1] - 0.05 + 0.06 * sin(f * TAU * 2 + 1), 1], [neck[0] - 0.4, neck[1] - 0.13 + 0.05 * sin(f * TAU * 2 + 1), 1], [neck[0] - 0.2, neck[1] - 0.05]], colour); };
const push = (x, y) => (far, { shoulder }) => [[shoulder[0] + 0.12, shoulder[1] - 0.25], [x, y - far * 0.02]];

/** The sofa on the ground with both its carriers on it, their heads going one way and the other. */
function sofaDown(d, dance) {
  d.shape([[-0.8, 0.3, 1], [0.8, 0.3, 1], [0.74, 0.98], [0.6, 1.02], [-0.6, 1.02], [-0.74, 0.98]], "#a8463a");
  const carriers = [[-0.32, "#d9b04a", "#3e4c58", "#d9a077", "#3b322e", 1], [0.32, "#5f8a4c", "#4a4f63", "#8b5a3d", "#2f2622", -1]];
  for (const [x, coat, , skin, hair, way] of carriers) {
    const sway = [0.05, -0.05, 0][dance] * way, y = 0.46 - (dance === 2 ? 0.015 : 0), h = x + sway * 2;
    d.shape([[x - 0.17, y], [x + 0.17, y], [x + 0.18 + sway, y + 0.4], [x + 0.1 + sway, y + 0.52], [x - 0.1 + sway, y + 0.52], [x - 0.18 + sway, y + 0.4]], coat);
    for (const s of [-1, 1]) d.line([[x + s * 0.17 + sway, y + 0.4], [x + s * 0.2, y + 0.18], [x + s * 0.09, y + 0.05]], 0.09, shade(coat, 0.86));
    d.line([[x + sway, y + 0.5], [x + sway * 1.5, y + 0.6]], 0.09, shade(skin, 0.88));
    d.oval(h, y + 0.68, 0.092, 0.112, skin);
    d.shape([[h - 0.1, y + 0.68], [h - 0.09, y + 0.8], [h, y + 0.83], [h + 0.09, y + 0.8], [h + 0.1, y + 0.68], [h + 0.05, y + 0.75], [h - 0.05, y + 0.75]], hair);
  }
  d.shape([[-0.74, 0.42, 1], [0.74, 0.42, 1], [0.74, 0.26, 1], [-0.74, 0.26, 1]], "#da7054");
  for (const s of [-1, 1]) d.shape([[s * 0.68, 0.72], [s * 0.88, 0.72], [s * 0.9, 0.2, 1], [s * 0.68, 0.2, 1]], "#c2553f"), d.line([[s * 0.78, 0.18], [s * 0.78, 0.07]], 0.05, "#6b4a3a");
  for (const [x, , legs] of carriers) for (const s of [-1, 1]) d.line([[x + s * 0.09, 0.45], [x + s * 0.1, 0.4], [x + s * 0.1, 0.09]], 0.125, legs), d.line([[x + s * 0.1, 0.05], [x + s * 0.13, 0.045]], 0.085, "#6b4a3a");
}

/** Who may go by, how fast in metres a second, and how long a stride takes them. */
export const FIGURES = {
  coat: { speed: 1.25, cycle: 1.0, draw: (d, f, o) => walker(d, f, { coat: "#c2553f", legs: "#3e4c58", hair: "#3b322e", skirt: 0.5, arms: 0.3, front: scarf("#e6b04a"), ...o }) },
  stick: { speed: 0.6, cycle: 1.35, draw: (d, f, o) => walker(d, f, { coat: "#8a7a55", legs: "#59646b", hair: "#e8e4d8", lean: 0.24, tall: 0.94, stride: { swing: 0.24, lift: 0.5 }, arms: 0.15, head: { draw: flatCap("#5f7360") }, hold: (far, { shoulder }) => (far ? null : [[shoulder[0] + 0.16, shoulder[1] - 0.2], [shoulder[0] + 0.33, 0.83]]), front: (d, { hand }) => { const s = o?.still ? 0 : 0.18 * cos(f * TAU); d.line([[hand[0] - 0.04, hand[1] + 0.05], [hand[0] + 0.02, hand[1] + 0.06], [hand[0] + 0.03 + s, 0.01]], 0.026, "#6b4a3a"); }, ...o }) },
  jogger: { speed: 2.7, cycle: 0.7, draw: (d, f, o) => walker(d, f, { coat: "#e0863a", legs: "#2f4b63", bareLegs: "#a8714e", skin: "#a8714e", hair: "#2f2622", shoes: "#e9e2cf", lean: 0.16, skirt: 0.8, arms: 0.95, bent: 1.5, stride: { swing: 0.68, lift: 1.6 }, head: { draw: (d, [x, y]) => d.line([[x - 0.1, y + 0.05], [x + 0.085, y + 0.065]], 0.035, "#e6b04a") }, ...o }) },
  pram: { speed: 1.05, cycle: 1.05, reach: 0.9, draw: (d, f, o) => walker(d, f, { coat: "#6f8f5a", legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", head: { long: 0.1 }, hold: push(0.42, 1.0), behind: (d) => { wheel(d, 0.62, 0.15, 0.13); wheel(d, 1.16, 0.15, 0.13); d.line([[0.42, 1.0], [0.66, 0.5], [1.14, 0.18]], 0.03, "#59646b"); d.line([[1.05, 0.5], [0.63, 0.18]], 0.03, "#59646b"); d.shape([[0.58, 0.72], [1.24, 0.72], [1.28, 0.56], [1.1, 0.42], [0.72, 0.42]], "#2f7f86"); d.shape([[0.84, 0.72, 1], [1.27, 0.72, 1], [1.26, 0.98], [1.0, 1.08], [0.84, 0.98]], "#256269"); d.oval(0.79, 0.76, 0.055, 0.05, "#d9a077"); }, ...o }) },
  plank: { speed: 1.05, cycle: 1.05, reach: 1.45, draw: (d, f, o) => walker(d, f, { coat: "#d9c8a0", legs: "#3e5a78", hair: "#8a5a34", skirt: 0.8, hold: (far, { shoulder }) => (far ? null : [[shoulder[0] + 0.16, shoulder[1] - 0.12], [shoulder[0] + 0.14, shoulder[1] + 0.1]]), behind: (d, { neck }) => d.line([[-1.42, neck[1] - 0.1 + 0.02 * sin(f * TAU * 2)], [1.42, neck[1] + 0.12 - 0.02 * sin(f * TAU * 2)]], 0.075, "#c9935a"), ...o }) },
  scooter: { speed: 2.1, cycle: 1.0, draw: (d, f, o) => { d.line([[-0.32, 0.12], [0.34, 0.12], [0.42, 0.78]], 0.04, "#59646b"); wheel(d, -0.36, 0.08, 0.065); wheel(d, 0.4, 0.08, 0.065); d.ctx.save(); d.ctx.translate(0, -0.1 * d.k); walker(d, f, { tall: 0.68, coat: "#e6b04a", legs: "#2f7f86", hair: "#c27a3c", shoes: "#c2553f", lean: 0.12, stride: { swing: 0.3, lift: 0.5 }, hold: push(0.38, 0.7), head: { draw: bobble("#c2553f", "#efe2c4") }, ...o }); d.ctx.restore(); } },
  dogwalker: { speed: 1.2, cycle: 1.0, reach: 1.2, draw: (d, f, o) => walker(d, f, { coat: "#3e5a78", legs: "#7a6a4f", hair: "#b9b4a6", hold: (far, { shoulder }) => (far ? [[shoulder[0] + 0.16, shoulder[1] - 0.2], [shoulder[0] + 0.3, shoulder[1] - 0.3]] : null), head: { draw: bobble("#6f8f5a", "#efe2c4") }, behind: (d, { neck }) => { const lead = dog(d, 0.72, 0, f, "#a8713f", 0.95); d.line([lead, [0.33, neck[1] - 0.34]], 0.016, "#c2553f"); }, ...o }) },
  trolley: { speed: 0.85, cycle: 1.1, reach: 0.8, draw: (d, f, o) => walker(d, f, { coat: "#7d5a78", legs: "#4a4f63", hair: "#d8d2c4", tall: 0.92, skirt: 0.45, head: { long: 0.02 }, hold: (far, { shoulder }) => (far ? [[shoulder[0] - 0.16, shoulder[1] - 0.24], [shoulder[0] - 0.3, 0.86]] : null), behind: (d) => { d.line([[-0.3, 0.86], [-0.52, 0.12]], 0.03, "#59646b"); d.shape([[-0.36, 0.86, 1], [-0.7, 0.78, 1], [-0.78, 0.2, 1], [-0.44, 0.2, 1]], "#b8453a"); for (const y of [0.34, 0.52, 0.7]) d.line([[-0.72, y - 0.02], [-0.42, y + 0.02]], 0.022, "#e9dcb8"); for (const x of [-0.5, -0.64]) d.line([[x, 0.24], [x + 0.04, 0.8]], 0.018, "#2f4b63"); wheel(d, -0.58, 0.1, 0.09); }, ...o }) },
  plant: { speed: 0.95, cycle: 1.05, draw: (d, f, o) => walker(d, f, { coat: "#4f7f8a", legs: "#6a5640", hair: "#3b322e", hold: (far, { shoulder }) => [[shoulder[0] + 0.1, shoulder[1] - 0.24], [shoulder[0] + 0.3, shoulder[1] - 0.26 - far * 0.03]], front: (d, { neck }) => { const x = neck[0] + 0.32, y = neck[1] - 0.42; d.shape([[x - 0.14, y + 0.2, 1], [x + 0.14, y + 0.2, 1], [x + 0.1, y - 0.06, 1], [x - 0.1, y - 0.06, 1]], "#b8653f"); for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.29 + 0.03 * sin(f * TAU * 2 + i), l = 0.55 + 0.16 * sin(i * 2.3), tip = [x + sin(a) * l, y + 0.2 + cos(a) * l]; d.shape([[x, y + 0.18, 1], [x + sin(a - 0.24) * l * 0.62, y + 0.2 + cos(a - 0.24) * l * 0.62], [...tip, 1], [x + sin(a + 0.24) * l * 0.62, y + 0.2 + cos(a + 0.24) * l * 0.62]], i % 2 ? "#4f8a45" : "#6fa04c"); } }, ...o }) },
  sofa: { speed: 0.7, cycle: 1.15, reach: 1.5, draw: (d, f, o) => {
    if (o?.dance !== undefined) return sofaDown(d, o.dance);
    const two = (x, o) => { d.ctx.save(); d.ctx.translate(x * d.k, 0); walker(d, f + (x > 0 ? 0.37 : 0), o); d.ctx.restore(); }, up = 0.02 * sin(f * TAU * 2);
    two(-1.12, { coat: "#d9b04a", legs: "#3e4c58", hair: "#3b322e", stride: { swing: 0.26, lift: 0.6 }, lean: 0.14, hold: push(0.34, 0.74) });
    two(1.12, { coat: "#5f8a4c", legs: "#4a4f63", skin: "#8b5a3d", hair: "#2f2622", stride: { swing: 0.26, lift: 0.6 }, lean: -0.1, hold: (far, { shoulder }) => [[shoulder[0] - 0.14, shoulder[1] - 0.25], [-0.34, 0.74]] });
    d.shape([[-0.86, 0.62 + up, 1], [0.86, 0.62 - up, 1], [0.86, 0.95 - up], [0.7, 1.0 - up], [0.64, 1.36 - up], [-0.64, 1.36 + up], [-0.7, 1.0 + up], [-0.86, 0.95 + up]], "#c2553f");
    d.shape([[-0.64, 0.84 + up, 1], [0.64, 0.84 - up, 1], [0.64, 1.0 - up, 1], [-0.64, 1.0 + up, 1]], "#da7054"); d.line([[0, 0.85], [0, 1.0]], 0.012, "#8f3f34");
    for (const x of [-0.74, 0.74]) d.line([[x, 0.6], [x, 0.53]], 0.05, "#6b4a3a");
  } },
  bags: { speed: 1.0, cycle: 1.05, draw: (d, f, o) => walker(d, f, { coat: "#b2455e", legs: "#3e4c58", hair: "#c27a3c", arms: 0.12, head: { long: 0.12 }, front: (d, { hand, farHand }) => { for (const [h, c] of [[farHand, "#6f9a5a"], [hand, "#e6b04a"]]) { d.line([[h[0] - 0.06, h[1] - 0.14], [h[0], h[1]], [h[0] + 0.06, h[1] - 0.14]], 0.014, "#59646b"); d.shape([[h[0] - 0.15, h[1] - 0.12, 1], [h[0] + 0.15, h[1] - 0.12, 1], [h[0] + 0.17, h[1] - 0.46], [h[0] - 0.17, h[1] - 0.46]], c); } }, ...o }) },
  post: { speed: 1.35, cycle: 0.95, draw: (d, f, o) => walker(d, f, { coat: "#cf4a38", legs: "#4a5560", bareLegs: "#d9a077", hair: "#8a5a34", skirt: 0.8, front: (d, { hip, neck }) => { d.line([[neck[0] + 0.08, neck[1] - 0.04], [hip[0] - 0.1, hip[1] + 0.02]], 0.03, "#3e4c58"); d.shape([[hip[0] - 0.3, hip[1] + 0.12, 1], [hip[0] + 0.1, hip[1] + 0.12, 1], [hip[0] + 0.12, hip[1] - 0.2], [hip[0] - 0.32, hip[1] - 0.2]], "#33485c"); d.shape([[hip[0] - 0.2, hip[1] + 0.2, 1], [hip[0] - 0.02, hip[1] + 0.22, 1], [hip[0], hip[1] + 0.1, 1], [hip[0] - 0.2, hip[1] + 0.1, 1]], "#f3e7cb"); }, ...o }) },
};
export const PASSERS = ["coat", "stick", "jogger", "pram", "plank", "scooter", "dogwalker", "trolley", "plant", "sofa", "bags", "post"];
/** The callers in words.js, in the same order. */
export const CALLERS = ["bags", "post", "plant", "jogger", "coat", "trolley"];

export const CELL = { wide: 3.2, tall: 2.25, frames: 8 }; // metres in a cell, and cells in a stride
/** Draws a whole stride of somebody, four cells by two, and a last row of standing still and three of dancing. */
export function drawStride(canvas, kind) {
  const ctx = canvas.getContext("2d"), w = canvas.width / 4, h = canvas.height / 3, k = w / CELL.wide;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate((i % 4) * w, Math.floor(i / 4) * h);
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
    FIGURES[kind].draw(pen(ctx, k, w / 2, h - 0.05 * k), i < 8 ? i / 8 : 0, i < 8 ? undefined : i === 8 ? { still: true } : { dance: i - 9 });
    ctx.restore();
  }
}
