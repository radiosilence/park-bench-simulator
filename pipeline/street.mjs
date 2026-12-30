// The buildings on either side of the greens between y 825 and 1060, and the towers behind them, as they look. The map has
// their shapes and the scan their heights. Colours, windows, gables and chimneys are from photographs by the owner of this
// project, 30 December 2026, which are not in the repository. No shop has its own name, sign or lettering here.

/**
 * `at` is a point inside the building. `wall` is its colour and `roof` its tiles', `style` how its front is laid out (the
 * list is in draw/houses.js), `sign` the colour over the shop, `shade` that of an awning. `gable` turns its end to the
 * street, `flat` gives it a parapet, `eave` says how high the walls go when the scan cannot, `top` is a storey set back
 * from the edge, `peak` lifts the middle of the front by so many metres, `stacks` is how many chimneys, `tall` how high.
 */
const STOCK = "#b89a68", RED = "#a9523c", BROWN = "#9d6248", SLATE = "#6f7580", CREAM = "#eee5cc", SKY = "#c3d8df", TAUPE = "#a89684", NIGHT = "#2b3036";
export const LOOKS = [
  // West side, from the south.
  { at: [900, 790], wall: "#e2dfd6", style: "render", flat: 1 },
  { at: [910, 827], wall: STOCK, style: "arch", flat: 1, sign: "#33383d" },
  { at: [910, 831], wall: STOCK, style: "arch", flat: 1, sign: NIGHT },
  { at: [910, 835], wall: STOCK, style: "arch", flat: 1, sign: NIGHT },
  { at: [910, 843], wall: "#c9c8c0", style: "plain", flat: 1, sign: "#e3b52c" },
  { at: [907, 850], wall: "#8f7857", style: "plain", flat: 1, sign: "#5c7055" },
  { at: [910, 858.5], wall: STOCK, style: "arch", flat: 1, sign: "#31489c" },
  { at: [909, 863], wall: STOCK, style: "arch", flat: 1, sign: "#33343a" },
  { at: [909, 867.5], wall: STOCK, style: "arch", flat: 1, sign: "#e4dfd6" },
  { at: [903, 872], wall: "#b3925c", style: "plain", flat: 1, sign: "#e2cf9e" },
  { at: [897, 896], wall: "#343b41", style: "showroom", flat: 1, eave: 4.6, peak: 1.7 },
  { at: [905.5, 915.9], wall: "#c2a062", roof: "#77604e", style: "alms", stacks: 4, tall: 2.6, gablets: [5.2, 21.5] },
  { at: [900, 946.5], wall: "#ab5742", roof: "#8a6a55", style: "band", gable: 1 },
  { at: [895, 963], wall: "#7d5a48", style: "theatre", flat: 1 },
  { at: [895, 979], wall: "#c39d58", style: "church", flat: 1, eave: 11, peak: 1.5 },
  { at: [907, 988], wall: "#e9e4d8", roof: SLATE, style: "plain", sign: "#e6e6e2" },
  { at: [908, 1004], wall: "#eef0ee", style: "office", flat: 1 },
  { at: [908, 1042.5], wall: "#5a6d7a", roof: SLATE, style: "plain", sign: "#46555f" },
  { at: [916, 1048], wall: "#5a6d7a", roof: SLATE, style: "plain", sign: "#46555f" },
  // East side, from the south.
  { at: [968, 830], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [968, 835], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [965, 860], wall: "#d0a765", style: "flats", flat: 1, top: "#54443c" },
  { at: [966, 885], wall: "#99694f", style: "towers", flat: 1, eave: 16, top: "#8fa3ab", sign: "#2f5aa8" },
  { at: [968, 918], wall: CREAM, roof: SLATE, style: "plain", gable: 1, sign: "#2c3f7a", stacks: 2 },
  { at: [968, 924], wall: SKY, roof: "#74665c", style: "plain", gable: 1, sign: "#e8ecec" },
  { at: [968, 929.5], wall: TAUPE, roof: "#74665c", style: "plain", gable: 1, sign: "#e8ecec" },
  { at: [968, 935], wall: SKY, roof: "#74665c", style: "plain", gable: 1, sign: "#7fb29a" },
  { at: [968, 940], wall: "#efe3b8", roof: "#74665c", style: "plain", gable: 1, sign: "#34528f" },
  { at: [968, 945.5], wall: CREAM, roof: "#74665c", style: "plain", gable: 1, sign: "#c94236" },
  { at: [969, 951], wall: RED, roof: "#7d5548", style: "band", gable: 1, sign: NIGHT, stacks: 1 },
  { at: [968, 968.5], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: NIGHT, stacks: 1 },
  { at: [968, 974.5], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: "#3a3f45" },
  { at: [968, 979.5], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: "#2f4a3e", stacks: 1 },
  { at: [968, 985], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: NIGHT },
  { at: [968, 990], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: "#8f3a34", stacks: 1 },
  { at: [968, 995.5], wall: BROWN, roof: SLATE, style: "plain", sign: "#26292e", stacks: 1 },
  { at: [968, 1002], wall: BROWN, roof: SLATE, style: "plain", sign: "#e9d3d1", stacks: 1 },
  { at: [968, 1008], wall: BROWN, roof: SLATE, style: "plain", sign: "#c93a35", stacks: 1 },
  { at: [968, 1014.5], wall: BROWN, roof: SLATE, style: "plain", sign: "#2d2b28", stacks: 1 },
  { at: [970, 1041], wall: CREAM, roof: SLATE, style: "arch", sign: "#5f8a4c", stacks: 2 },
  { at: [970, 1047.5], wall: CREAM, roof: SLATE, style: "arch", sign: "#e8e6dc", stacks: 1 },
  { at: [972, 1053.5], wall: CREAM, roof: "#7d6a5e", style: "arch", sign: "#5a5fa0", stacks: 1 },
  // The towers to the north-east, red and white.
  { at: [1041.8, 1181.3], corner: 1, wall: "#c4503f", style: "tower", flat: 1 },
  { at: [1052.4, 1242.6], corner: 1, wall: "#c4503f", style: "tower", flat: 1 },
  { at: [1039.3, 1287.7], corner: 1, wall: "#c4503f", style: "tower", flat: 1 },
];
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/**
 * What stands on the pavements in the photographs. `f` is the way it looks, clockwise from north. A bicycle is given a
 * point and leans on the railing nearest to it. The cars are the ones that seem to live there.
 */
const THINGS = [
  { k: "pillar", x: 920.6, y: 851.6, f: 270 }, { k: "bin", x: 921.9, y: 850.4, f: 0 },
  ...[[916.3, 894.1], [915.4, 893], [916.9, 892.5], [917.6, 896.4], [918.4, 897.6], [915.1, 958.6], [914.4, 960.4]].map(([x, y]) => ({ k: "bollard", x, y, band: 1 })),
  ...[[922.6, 1019], [921.4, 1019.8], [919.6, 1021.2], [923.4, 1027.2]].map(([x, y]) => ({ k: "bollard", x, y })),
  // By the corner cafe, and at the end of the green across from it, where the shops leave their bins.
  { k: "stool", x: 918.95, y: 828 }, { k: "stool", x: 918.9, y: 828.6 }, { k: "board", x: 919.3, y: 831.7, f: 60, frame: "#c8302a", on: "#e9e6dc", says: [["GOOD", "#8a8f90"], ["'N'", "#8a8f90"], ["MANE", "#8a8f90"], ["BARBERS", "#c8302a"]] },
  { k: "board", x: 918.9, y: 850.6, f: 20, frame: "#5a6b61", on: "#5a6b61", says: [["SMOOTHIES", "#e9e6dc"], ["MATCHA", "#e9e6dc"], ["COFFEE", "#e9e6dc"]] },
  ...["#2c3135", "#2c3135", "#30363a", "#2c3135", "#2f4a3a", "#2c3135", "#2f4a3a", "#34543f", "#2f4a3a"].map((on, i) => ({ k: "wheelie", x: 925 + i * 0.78, y: 824.3 + (i % 3) * 0.08, f: (i * 37) % 11 - 5, on })),
  { k: "cabinet", x: 932.9, y: 836.2, f: 90, wide: 1.25, on: "#33393d" }, { k: "camera", x: 934.7, y: 862.2, f: 0 },
  { k: "cabinet", x: 936.2, y: 873.4, f: 90, wide: 1.3 }, { k: "cabinet", x: 913.4, y: 935.2, f: 90, wide: 0.8 },
  { k: "bin", x: 936.6, y: 899.2, f: 0 }, { k: "bin", x: 936.9, y: 960.4, f: 0 },
  { k: "lights", x: 942.3, y: 1003.4, f: 180 }, { k: "lights", x: 942.4, y: 1006.6, f: 0 }, { k: "lights", x: 952.9, y: 1003.2, f: 180 }, { k: "lights", x: 953.1, y: 1006.8, f: 0 },
  { k: "lamp", x: 939.6, y: 1013.4, f: 90, lean: -0.11 },
  { k: "hire", x: 922.3, y: 855.2, f: 183, off: 0.62 }, { k: "bicycle", x: 922.4, y: 857.6, lean: 0.12 }, { k: "bicycle", x: 921.6, y: 885.6, lean: 0.12 }, { k: "bicycle", x: 926.6, y: 1009.6, lean: 0.12 },
  ...[[905.2, 881.5, 84, 0.95], [905.4, 884.4, 88, 0.15], [904.8, 887.2, 92, 0.5], [911.6, 896.9, 100, 0.15], [900.2, 886.4, 90, 0.8], [917.2, 996.6, 96, 0.55], [917.7, 1000, 96, 0.15], [918.2, 1005.6, 98, 0.8], [910.4, 966.4, 4, 0.55]].map(([x, y, f, paint]) => ({ k: "car", x, y, f, paint })),
];
/** Where bands of small bricks cross the footway: from the railing to the shops. */
const BANDS = [[923, 846.5, 916.9, 846.6], [922.9, 858.9, 914.9, 859.2], [922.4, 884.6, 912.6, 884.9], [922.2, 898.6, 910, 899.1], [922.4, 912.8, 910, 913.3], [921.9, 949.6, 909, 950.4], [922.3, 962.4, 909, 963.4], [923.6, 992, 916.4, 993.4], [927.4, 1009, 918, 1010.6], [929.5, 1024.6, 919, 1026.6]];

/** Gives each building of the list its look, and puts the things in the street. */
export function street(scene) {
  scene.bands = BANDS;
  scene.street = THINGS.map(({ off = 0.24, ...t }) => {
    if (t.k !== "bicycle" && t.k !== "hire") return t;
    let best = null;
    for (const { k, p } of scene.rails) if (k === "rail") for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, l = Math.hypot(dx, dy), u = Math.max(0, Math.min(1, ((t.x - ax) * dx + (t.y - ay) * dy) / (l * l))), x = ax + dx * u, y = ay + dy * u, d = Math.hypot(t.x - x, t.y - y);
      if (!best || d < best.d) best = { d, x: x + ((t.x - x) / d) * off, y: y + ((t.y - y) / d) * off, f: (Math.atan2(dx, dy) * 180) / Math.PI, side: Math.sign((t.x - x) * dy - (t.y - y) * dx) };
    }
    return { ...t, x: Math.round(best.x * 100) / 100, y: Math.round(best.y * 100) / 100, f: Math.round(best.f), ...(t.lean && { lean: t.lean * best.side }) };
  });
  for (const { at, corner, ...look } of LOOKS) {
    const house = scene.buildings.find((b) => (corner ? b.p.some(([x, y]) => Math.hypot(x - at[0], y - at[1]) < 1) : inside(at, b.p)));
    if (!house) throw new Error(`No building at ${at}`);
    if (house.look) throw new Error(`Two looks for the building at ${at}`);
    house.look = look;
  }
  return LOOKS.length;
}
