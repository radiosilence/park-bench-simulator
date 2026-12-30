// The street on either side of the greens between y 825 and 1060, and the towers behind them, as they look. The map has the
// shapes of the buildings and the scan their heights. Colours, windows, gables, chimneys, walls and what stands on the
// pavement are from first-hand photographs, December 2026, which are not in the repository. The shops are in shops.mjs.

/**
 * `at` is a point inside the building. `wall` is its colour and `roof` its tiles', `style` how its front is laid out (the
 * list is in draw/houses.js), `sign` the colour over the shop, `shade` that of an awning. `gable` turns its end to the
 * street, `flat` gives it a parapet, `flank` is the colour of the walls that are not its front, `eave` says how high the walls go when the scan cannot, `top` is a storey set back
 * from the edge, `peak` lifts the middle of the front by so many metres, `stacks` is how many chimneys, `tall` how high.
 * A house that is mapped with what is behind it ends at `west`, and the rest is lower.
 * The front is the wall that looks most at the road here; `side`, a point by another wall, picks that one instead.
 */
const STOCK = "#ae9263", RED = "#984e3c", BROWN = "#96604a", SLATE = "#6f7580", CREAM = "#eee5cc", SKY = "#c3d8df", TAUPE = "#a89684", NIGHT = "#2b3036";
export const LOOKS = [
  // West side, from the south.
  { at: [900, 790], wall: "#e2dfd6", style: "render", flat: 1 },
  { at: [910, 827], wall: STOCK, style: "arch", flat: 1, sign: "#33383d" },
  { at: [910, 831], wall: STOCK, style: "arch", flat: 1, sign: NIGHT },
  { at: [910, 835], wall: STOCK, style: "arch", flat: 1, sign: NIGHT },
  { at: [910, 843], wall: "#c9c8c0", style: "plain", flat: 1, sign: "#e3b52c" },
  { at: [907, 850], wall: "#84705a", style: "single", flat: 1, sign: "#5c7055" },
  { at: [910, 858.5], wall: STOCK, style: "arch", flat: 1, sign: "#31489c" },
  { at: [909, 863], wall: STOCK, style: "arch", flat: 1, sign: "#33343a" },
  { at: [909, 867.5], wall: STOCK, style: "arch", flat: 1, sign: "#e4dfd6" },
  { at: [906, 872], wall: "#a98a5a", flank: "#8c7450", roof: SLATE, style: "plain", eave: 9.3, stacks: 1, west: 904.9, sign: "#e2cf9e" },
  { at: [897, 896], wall: "#343b41", flank: "#e3e4e2", style: "showroom", flat: 1, eave: 5.2, peak: 2.1, top: [0.28, 0.8] },
  { at: [905.5, 915.9], wall: "#ad8d56", roof: "#5f5146", style: "alms", shafts: [[4, 2], [8.6, 3], [16.6, 5], [23, 3]], gablets: [5.2, 21.5] },
  { at: [900, 946.5], wall: "#ab5742", roof: "#8a6a55", style: "band", gable: 1 },
  { at: [895, 963], wall: "#7d5a48", style: "theatre", flat: 1 },
  { at: [895, 979], wall: "#a98a5c", style: "church", flat: 1, eave: 11, peak: 1.5 },
  { at: [907, 988], wall: "#e9e4d8", roof: SLATE, style: "plain", sign: "#e6e6e2" },
  { at: [908, 1004], wall: "#eef0ee", flank: "#9c5f49", style: "office", flat: 1, quoins: 1, masts: 2.4 },
  { at: [916, 1041.5], wall: "#2c3644", flank: "#a08a5c", roof: "#55585e", style: "villa", eave: 6.5, ridge: 9.7, west: 910.6, bays: [1.75], sashes: [[4.25, 0.72, 3.95, 5.5]], doors: [3.95], attic: 3.1 },
  { at: [916, 1048], wall: "#2c3644", roof: "#55585e", style: "villa", eave: 6.5, ridge: 9.7, bays: [3.75], sashes: [[0.95, 0.72, 3.95, 5.5]], doors: [0.95], party: 0, stacks: 1 },
  { at: [916, 1053], wall: "#323d4c", style: "plain", flat: 1, eave: 3.2, sign: "#323d4c" },
  // East side, from the south.
  { at: [968, 830], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [968, 835], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [965, 860], wall: "#c0a074", style: "flats", flat: 1, top: "#54443c" },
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
];
/** What has gone up since the map was drawn, and stands in no map. */
const BUILT = [{ p: [[921.7, 1050.4], [922.2, 1054.6], [912.6, 1055.6], [912, 1051.4]], h: 3.2, z: 14, t: "shop", s: [0] }];
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/**
 * What stands on the pavements in the photographs. `f` is the way it looks, clockwise from north. A hired bicycle
 * is given a point and stands along the railing nearest to it. The cars are the ones that seem to live there.
 */
const THINGS = [
  { k: "pillar", x: 920.6, y: 851.6, f: 270 }, { k: "bin", x: 921.9, y: 850.4, f: 0 },
  ...[[916.3, 894.1], [915.4, 893], [916.9, 892.5], [917.6, 896.4], [918.4, 897.6], [919, 952.3], [919.8, 952.4]].map(([x, y]) => ({ k: "bollard", x, y, band: 1 })),
  ...[[924.8, 1012.7], [926.2, 1012.6], [927.4, 1012.5]].map(([x, y]) => ({ k: "bollard", x, y })),
  // By the corner cafe, and at the end of the green across from it, where the shops leave their bins.
  { k: "stool", x: 918.95, y: 828 }, { k: "stool", x: 918.9, y: 828.6 }, { k: "board", x: 919.3, y: 831.7, f: 60, frame: "#c8302a", on: "#e9e6dc", says: [["GOOD", "#8a8f90"], ["'N'", "#8a8f90"], ["MANE", "#8a8f90"], ["BARBERS", "#c8302a"]] },
  { k: "board", x: 918.9, y: 850.6, f: 20, frame: "#5a6b61", on: "#5a6b61", says: [["SMOOTHIES", "#e9e6dc"], ["MATCHA", "#e9e6dc"], ["COFFEE", "#e9e6dc"]] },
  ...["#2c3135", "#2c3135", "#30363a", "#2c3135", "#2f4a3a", "#2c3135", "#2f4a3a", "#34543f", "#2f4a3a"].map((on, i) => ({ k: "wheelie", x: 925 + i * 0.78, y: 824.3 + (i % 3) * 0.08, f: (i * 37) % 11 - 5, on })),
  { k: "cabinet", x: 932.9, y: 836.2, f: 90, wide: 1.25, on: "#33393d" }, { k: "camera", x: 934.7, y: 862.2, f: 0 },
  { k: "cabinet", x: 936.2, y: 873.4, f: 90, wide: 1.3 }, { k: "cabinet", x: 913.4, y: 935.2, f: 90, wide: 0.8 },
  { k: "bin", x: 936.6, y: 899.2, f: 0 }, { k: "bin", x: 936.5, y: 886.4, f: 0 }, { k: "cabinet", x: 930.3, y: 999.3, f: 0, wide: 0.55, tall: 1.65, on: "#33393d" }, { k: "bin", x: 936.9, y: 960.4, f: 0 },
  { k: "lights", x: 942.3, y: 1003.4, f: 180 }, { k: "lights", x: 942.4, y: 1006.6, f: 0 }, { k: "lights", x: 952.9, y: 1003.2, f: 180 }, { k: "lights", x: 953.1, y: 1006.8, f: 0 },
  { k: "lamp", x: 939.6, y: 1013.4, f: 90, lean: -0.11 },
  { k: "palm", x: 924.5, y: 1032.7, high: 3.6 }, { k: "palm", x: 925, y: 1036, high: 3.1, f: 40 }, { k: "pole", x: 930.5, y: 1034.4, high: 7.6, f: 90 },
  ...[["#2f5fb0", 924.4, 1027.4], ["#2f5fb0", 924.4, 1028.3], ["#2f5fb0", 924.5, 1029.2], ["#3b4045", 924.6, 1031.3]].map(([on, x, y], i) => ({ k: "wheelie", x, y, f: 268 + i * 3, on })),
  ...[1033.6, 1034.5].map((y, i) => ({ k: "wheelie", x: 924.6, y, f: 266 + i * 5, on: "#d9c23c" })),
  { k: "frames", x: 922.6, y: 1050.9, f: 96, many: 4 }, { k: "frames", x: 922.95, y: 1054.2, f: 96, many: 2 },
  { k: "hire", x: 921.8, y: 860.4, f: 0, off: 0.62 },
  ...[[905.2, 881.5, 84, 0.95], [905.4, 884.4, 88, 0.15], [904.8, 887.2, 92, 0.5], [912.9, 893.2, 92, 0.15], [913, 896, 88, 0.8], [912.8, 898.9, 91, 0.5], [900.2, 886.4, 90, 0.8], [915.6, 991, 100, 0.55], [916, 994.4, 100, 0.15], [916.6, 997.6, 100, 0.8], [922.3, 1021.6, 5, 0.8], [911.6, 957, 90, 0.55], [911.8, 962.6, 92, 0.15], [914.4, 984.4, 96, 0.8]].map(([x, y, f, paint]) => ({ k: "car", x, y, f, paint })),
];
/** The ground before some of the buildings, which is theirs and not the pavement: tarmac, or red brick. */
const YARDS = [
  { k: "parking", p: [[907.4, 952], [917.6, 952.6], [917.6, 966], [907.6, 966.2]] }, { k: "parking", p: [[911, 967], [917.4, 967], [917.6, 981.4], [912.4, 981.4]] },
  { k: "parking", p: [[912.4, 981.8], [917.7, 981.8], [919.6, 1003.4], [914.2, 1004.4]] }, { k: "brick", p: [[909.8, 890.8], [915.2, 890.8], [916.8, 893.4], [917.4, 897.2], [916.6, 902.2], [909.8, 902.2]] },
  { k: "brick", p: [[935.3, 989.6], [945, 989.6], [946, 1024], [950, 1050], [939.1, 1050], [936.9, 1030.3], [936.55, 1024.9]] },
  { k: "parking", p: [[916.6, 1015.2], [925.2, 1016.4], [925.8, 1037.2], [917.4, 1037.2], [916.4, 1019.4]] },
];
/**
 * What is round them. A wall of brick `h` high in the colour `on`, with a coping, a pillar at each end and iron `rail` up to
 * so many metres above it; or a fence of upright `board`s, or a `hedge`. Everybody goes round them.
 */
const WALLS = [
  { h: 0.75, rail: 0.75, on: "#a5875a", p: [[917.6, 966.9], [917.6, 973.2]] }, { h: 0.75, rail: 0.75, on: "#a5875a", p: [[917.6, 976.1], [917.7, 980.2]] }, { h: 0.02, rail: 1.55, on: "#a5875a", p: [[917.6, 973.5], [917.6, 975.8]] },
  { h: 1.8, board: "#8b7a63", p: [[917.3, 966.4], [908, 966.6]] }, { h: 1.7, board: "#4f555b", p: [[917.2, 951.8], [917.2, 943.2]] },
  { h: 0.8, on: "#a05740", p: [[924, 1013.2], [916.6, 1013.6]] }, { h: 0.02, rail: 1.5, on: "#a05740", p: [[924.4, 1013.7], [925.2, 1016.7]] },
  { h: 0.7, rail: 0.72, on: "#a05740", p: [[925.3, 1017], [925.5, 1024.8]] }, { h: 0.02, rail: 1.4, on: "#a05740", p: [[925.55, 1025.3], [925.6, 1027.5]] }, { h: 0.7, rail: 0.72, on: "#a05740", p: [[925.6, 1028], [925.95, 1037.4]] }, { h: 0.7, rail: 0.72, on: "#a05740", p: [[925.95, 1037.8], [926.7, 1049.8]] },
  { h: 1.1, hedge: "#5d7340", p: [[917, 1010.6], [917.4, 1014.4]] },
];
/** Bushes clipped round, as [x, y, radius], and ones that have been let go. */
const BUSHES = [[918.6, 1005, 0.55], [919.2, 1008.6, 0.6], [918.2, 1009, 0.5], [917.2, 1009.3, 0.55], [916, 1009.5, 0.5], [914.9, 1009, 0.55], [916.4, 948.6, 1.15, 1], [916.6, 946.2, 0.95, 1]];
/** Where leaves lie thickest from November to January, `deep` from 0 to 1: over the second green, and in a heap behind its north bench. */
const LITTER = [{ deep: 0.24, p: [[925.2, 990.4], [934.8, 990.2], [936.1, 1024.4], [929.7, 1024.6]] }, { deep: 0.95, p: [[928.2, 1012.4], [931.6, 1012], [932, 1014.6], [928.8, 1015.2]] }, { deep: 0.95, p: [[928.4, 1003.6], [935.4, 1003.2], [935.5, 1006.2], [928.8, 1006.6]] }];
/** Where bands of small bricks cross the footway: from the railing to the shops. */
const BANDS = [[923, 846.5, 916.9, 846.6], [922.9, 858.9, 914.9, 859.2], [922.4, 884.6, 912.6, 884.9], [922.2, 898.6, 910, 899.1], [922.4, 912.8, 910, 913.3], [921.9, 949.6, 909, 950.4], [922.3, 962.4, 909, 963.4], [923.6, 992, 916.4, 993.4], [927.4, 1009, 918, 1010.6], [929.5, 1024.6, 919, 1026.6]];

/** Gives each building of the list its look, and puts the things in the street. */
export function street(scene) {
  scene.buildings.push(...BUILT);
  scene.bands = BANDS;
  scene.areas.push(...YARDS.filter((y) => y.k !== "brick"));
  scene.bricks.push(...YARDS.filter((y) => y.k === "brick").map(({ p }) => ({ p })));
  scene.walls.push(...WALLS);
  scene.bushes = BUSHES;
  scene.litter = [...(scene.litter ?? []), ...LITTER];
  scene.street = THINGS.map(({ off = 0.24, ...t }) => {
    if (t.k !== "hire") return t;
    let best = null;
    for (const { k, p } of scene.rails) if (k === "rail") for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, l = Math.hypot(dx, dy), u = Math.max(0, Math.min(1, ((t.x - ax) * dx + (t.y - ay) * dy) / (l * l))), x = ax + dx * u, y = ay + dy * u, d = Math.hypot(t.x - x, t.y - y);
      if (!best || d < best.d) best = { d, x: x + ((t.x - x) / d) * off, y: y + ((t.y - y) / d) * off, f: (Math.atan2(dx, dy) * 180) / Math.PI };
    }
    return { ...t, x: Math.round(best.x * 100) / 100, y: Math.round(best.y * 100) / 100, f: Math.round(best.f + (Math.cos(((best.f - t.f) * Math.PI) / 180) < 0 ? 180 : 0)) };
  });
  return dress(scene, LOOKS);
}

/** Gives each building of a list like LOOKS its look. A stretch of the road may keep such a list, and one for shops(), in a file of its own. */
export function dress(scene, list) {
  for (const { at, west, ...look } of list) {
    const house = scene.buildings.find((b) => inside(at, b.p));
    if (!house) throw new Error(`No building at ${at}`);
    if (house.look) throw new Error(`Two looks for the building at ${at}`);
    house.look = look;
    if (west === undefined) continue;
    const cut = (keep) => house.p.flatMap((a, i) => { const b = house.p[(i + 1) % house.p.length], on = keep(a[0]), edge = on !== keep(b[0]) ? [[west, Math.round((a[1] + ((b[1] - a[1]) * (west - a[0])) / (b[0] - a[0])) * 10) / 10]] : []; return [...(on ? [a] : []), ...edge]; });
    const { look: _, s, ...rest } = house, back = cut((x) => x < west);
    const fronts = (s ?? []).map((i) => house.p[i]);
    house.p = cut((x) => x >= west);
    if (s) house.s = fronts.map((p) => house.p.indexOf(p)).filter((i) => i >= 0);
    scene.buildings.push({ ...rest, p: back, h: 5.6, t: "shed" });
  }
  return list.length;
}
