// The street on either side of the greens between y 825 and 1060, and the towers behind them, as they look. The map has the
// shapes of the buildings and the scan their heights. Colours, windows, gables, chimneys, walls and what stands on the
// pavement are from first-hand photographs, December 2026, which are not in the repository. The shops are in shops.mjs.

/**
 * `at` is a point inside the building. `wall` is its colour and `roof` its tiles', `style` how its front is laid out (the
 * list is in draw/houses.js), `sign` the colour over the shop, `shade` that of an awning. `gable` turns its end to the
 * street, `flat` gives it a parapet, `flank` is the colour of the walls that are not its front, `eave` says how high the walls go when the scan cannot, `top` is a storey set back
 * from the edge, `peak` lifts the middle of the front by so many metres, `stacks` is how many chimneys, `tall` how high.
 * A house that is mapped with what is behind it ends at `west`, or at `back` on the other side of the road, and the rest is
 * lower. One with a shop built out before it starts at `fore`, and the shop is one storey in the colour `low`, on a pavement `lift` metres over the ground behind. `stack` is the colour of the chimneys.
 * The front is the wall that looks most at the road here; `side`, a point by another wall, picks that one instead.
 */
const STOCK = "#ae9263", RED = "#984e3c", BROWN = "#96604a", SLATE = "#6f7580", CREAM = "#eee5cc", PUTTY = "#dccdaa", SKY = "#c3d8df", TAUPE = "#a89684", NIGHT = "#2b3036";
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
  // Three bays over the shops by the turning: white windows that stand out under hoods of slate, and pairs of sashes over them.
  { at: [968, 835], wall: "#8f7650", roof: SLATE, style: "fitted", eave: 9.9, stacks: 2, fore: 960, low: "#c8302a", bows: [[2, 5.5, 7.1]], wins: [{ at: [4.9, 6], wide: 0.8, from: 5.6, to: 7.1 }, { at: [1.2, 2.6, 4.9, 6], wide: 0.85, from: 7.9, to: 9.3 }] },
  { at: [968, 830], wall: "#8f7650", roof: SLATE, style: "fitted", eave: 9.9, stacks: 1, fore: 960, low: "#cfcdc6", bows: [[2.2, 5.5, 7.1]], wins: [{ at: [4.6], wide: 0.8, from: 5.6, to: 7.1 }, { at: [1.6, 2.8, 4.7], wide: 0.85, from: 7.9, to: 9.3 }] },
  { at: [968, 823], wall: "#8f7650", roof: SLATE, style: "fitted", eave: 9.9, stacks: 2, fore: 960, low: "#4a5054", bows: [[3.2, 5.5, 7.1]], wins: [{ at: [2.5, 3.9], wide: 0.85, from: 7.9, to: 9.3 }] },
  // Balconies let into yellow brick, and tall windows between them with dark boards under each, over a ground floor of pale stone.
  { at: [965, 860], wall: "#c4a873", style: "fitted", around: "flats", flat: 1, eave: 16, top: "#54443c", cope: "#bda06a",
    panels: [[0, 34.25, -0.4, 3.75, "#ddd8cc", 0.05], ...[2.6, 9.6, 16.7, 25.7, 32.3].flatMap((s) => [3.95, 6.85, 9.75, 12.65].flatMap((h) => [[s - 1.4, s + 1.4, h, h + 2.5, "#4a3f3c", 0.03], [s - 1.45, s + 1.45, h - 0.24, h, "#54443c", 0.34]])), ...[6.1, 13, 19.9, 22.4, 29].map((s) => [s - 0.72, s + 0.72, 3.95, 15.15, "#54443c", 0.03])],
    wins: [...[3.95, 6.85, 9.75, 12.65].flatMap((h) => [{ at: [2.6, 9.6, 16.7, 25.7, 32.3], wide: 2.3, from: h, to: h + 2.25, lights: 3, cross: 0, cill: 0, on: "#3a3432", rail: "#4a3f3c" }, { at: [6.1, 13, 19.9, 22.4, 29], wide: 1.36, from: h + 0.1, to: h + 2.15, lights: 2, cross: 0.4, cill: 0, on: "#3a3432" }]),
      { at: [3.2, 11.2, 19.2, 27.4], wide: 6, from: 0.15, to: 3.2, lights: 5, cross: 0, cill: 0, on: "#33302f", behind: "#a9c4b8", out: 0.08 }] },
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
  { at: [968, 995.5], wall: BROWN, roof: SLATE, style: "plain", sign: "#26292e", stacks: 1, fore: 966, back: 976, lift: 0.8 },
  { at: [968, 1002], wall: BROWN, roof: SLATE, style: "plain", sign: "#e9d3d1", stacks: 1, fore: 966, back: 976, lift: 0.8 },
  { at: [968, 1008], wall: BROWN, roof: SLATE, style: "plain", sign: "#c93a35", stacks: 1, fore: 966.4, back: 976 },
  { at: [968, 1014.5], wall: BROWN, roof: SLATE, style: "plain", sign: "#2d2b28", fore: 966.4, back: 976 },
  { at: [970, 1041], wall: PUTTY, roof: SLATE, style: "terrace", eave: 11, sign: "#5f8a4c", stacks: 2, stack: "#6b5446", fore: 967.2, back: 978, low: CREAM, lift: 1.1 },
  { at: [970, 1047.5], wall: PUTTY, roof: SLATE, style: "terrace", eave: 11, sign: "#e8e6dc", stacks: 1, stack: "#6b5446", fore: 967.2, back: 978, low: CREAM, lift: 1.05 },
  { at: [972, 1053.5], wall: PUTTY, roof: "#6a564b", style: "terrace", eave: 11, sign: "#2b2f5c", stacks: 1, stack: "#6b5446", fore: 967.2, back: 978, low: CREAM },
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
  { k: "cabinet", x: 936.2, y: 873.4, f: 90, wide: 1.3 }, { k: "cabinet", x: 913.4, y: 930.2, f: 90, wide: 0.8 },
  { k: "bin", x: 936.6, y: 899.2, f: 0 }, { k: "bin", x: 936.5, y: 886.4, f: 0 }, { k: "cabinet", x: 930.3, y: 999.3, f: 0, wide: 0.55, tall: 1.65, on: "#33393d" }, { k: "bin", x: 936.9, y: 960.4, f: 0 },
  { k: "lights", x: 942.3, y: 1003.4, f: 180, walk: -1 }, { k: "lights", x: 942.4, y: 1006.6, f: 0, walk: 1 }, { k: "lights", x: 952.9, y: 1003.2, f: 180, walk: 1 }, { k: "lights", x: 953.1, y: 1006.8, f: 0, walk: -1 },
  { k: "lamp", x: 939.6, y: 1013.4, f: 90, lean: -0.11 },
  { k: "palm", x: 924.5, y: 1032.7, high: 3.6 }, { k: "palm", x: 925, y: 1036, high: 3.1, f: 40 }, { k: "pole", x: 930.5, y: 1034.4, high: 7.6, f: 90 },
  ...[["#2f5fb0", 924.4, 1027.4], ["#2f5fb0", 924.4, 1028.3], ["#2f5fb0", 924.5, 1029.2], ["#3b4045", 924.6, 1031.3]].map(([on, x, y], i) => ({ k: "wheelie", x, y, f: 268 + i * 3, on })),
  ...[1033.6, 1034.5].map((y, i) => ({ k: "wheelie", x: 924.6, y, f: 266 + i * 5, on: "#d9c23c" })),
  // Where bicycles are left: two by the wall of the brick house, with weeds along its foot, and one across the road by the lights.
  { k: "stand", x: 920.35, y: 1036, f: 97, bikes: [{ side: -1, way: 1, frame: "#23282c" }, { side: 1, way: 1, frame: "#c3beb0", rack: 1 }] }, { k: "stand", x: 919.95, y: 1033.2, f: 97 }, { k: "stand", x: 955.3, y: 1012.2, f: 90, bikes: [{ side: 1, way: 0, frame: "#e5e3da" }] },
  { k: "weeds", x: 919.42, y: 1034.6, f: 354, long: 4.4 }, { k: "pallet", x: 921.9, y: 1038.15, f: 6, long: 1.4 }, { k: "pallet", x: 923.4, y: 1038, f: 6, long: 1.4 },
  // Yellow at the mouth of the turning to the east, and the signs of the bus lane.
  { k: "keep", x: 955.4, y: 1032.1, f: 10 }, { k: "sign", x: 955, y: 1022.6, f: 0, high: 4.2, panels: [{ y: 3.7, wide: 0.8, high: 0.72, on: "#2c5aa0", says: [["BUS LANE", 0.62], ["AT ALL TIMES", 0.7]] }], disc: 3.1 },
  { k: "sign", x: 940.6, y: 1020.8, f: 192, high: 4.6, panels: [{ y: 3.12, wide: 0.64, high: 0.44, on: "#1f5fae", fill: 0.78, says: [["H", 0.5]] }, { y: 2.81, wide: 0.64, high: 0.18, on: "#1f5fae", fill: 0.6, says: [["HOSPITAL", 0.74]] }, { y: 2.42, wide: 0.54, high: 0.48, on: "#eeeeea", ink: "#2b3238", fill: 0.62, says: [["RED ROUTE", 0.8], ["NO STOPPING", 0.84], ["7AM TO 7PM", 0.8]] }] },
  { k: "frames", x: 922.6, y: 1050.9, f: 96, many: 4 }, { k: "frames", x: 922.95, y: 1054.2, f: 96, many: 2 },
  { k: "hire", x: 921.8, y: 860.4, f: 0, off: 0.62 },
  ...[[905.2, 881.5, 84, 0.95], [905.4, 884.4, 88, 0.15], [904.8, 887.2, 92, 0.5], [912.9, 893.2, 92, 0.15], [913, 896, 88, 0.8], [912.8, 898.9, 91, 0.5], [900.2, 886.4, 90, 0.8], [915.6, 991, 100, 0.55], [916, 994.4, 100, 0.15], [916.6, 997.6, 100, 0.8], [922.3, 1021.6, 5, 0.8], [911.6, 957, 90, 0.55], [911.8, 962.6, 92, 0.15], [914.4, 984.4, 96, 0.8]].map(([x, y, f, paint]) => ({ k: "car", x, y, f, paint })),
];
/** The ground before some of the buildings, which is theirs and not the pavement: tarmac, or red brick. */
const YARDS = [
  { k: "brick", p: [[917.6, 1030.4], [925.5, 1030], [925.95, 1037.6], [925.9, 1038.9], [919.7, 1039.4], [919.2, 1037]] },
  { k: "brick", p: [[930.1, 998.9], [935.3, 998.7], [935.4, 1002.6], [930.6, 1002.7]] },
  { k: "parking", p: [[907.4, 952], [917.6, 952.6], [917.6, 966], [907.6, 966.2]] }, { k: "parking", p: [[911, 967], [917.4, 967], [917.6, 981.4], [912.4, 981.4]] },
  { k: "parking", p: [[912.4, 981.8], [917.7, 981.8], [919.6, 1003.4], [914.2, 1004.4]] }, { k: "brick", p: [[909.8, 890.8], [915.2, 890.8], [916.8, 893.4], [917.4, 897.2], [916.6, 902.2], [909.8, 902.2]] },
  { k: "brick", p: [[935.3, 989.6], [945, 989.6], [946, 1024], [950, 1050], [939.1, 1050], [936.9, 1030.3], [936.55, 1024.9]] },
  { k: "parking", p: [[916.6, 1015.2], [925.2, 1016.4], [925.5, 1030], [917.6, 1030.4], [916.4, 1019.4]] },
];
/**
 * What is round them. A wall of brick `h` high in the colour `on`, with a coping, a pillar at each end and iron `rail` up to
 * so many metres above it; or a fence of upright `board`s, or a `hedge`. Everybody goes round them.
 */
const WALLS = [
  { h: 2.3, board: "#2b3238", p: [[919.5, 1037.1], [920.35, 1038.1]] },
  { h: 0.75, rail: 0.75, on: "#a5875a", p: [[917.6, 966.9], [917.6, 973.2]] }, { h: 0.75, rail: 0.75, on: "#a5875a", p: [[917.6, 976.1], [917.7, 980.2]] }, { h: 0.02, rail: 1.55, on: "#a5875a", p: [[917.6, 973.5], [917.6, 975.8]] },
  { h: 1.8, board: "#8b7a63", p: [[917.3, 966.4], [908, 966.6]] }, { h: 1.7, board: "#4f555b", p: [[917.2, 951.8], [917.2, 943.2]] }, { h: 1.9, on: "#a05740", p: [[917.25, 952.1], [917.25, 952.2]] },
  { h: 0.8, on: "#a05740", p: [[924, 1013.2], [916.6, 1013.6]] }, { h: 0.02, rail: 1.5, on: "#a05740", p: [[924.4, 1013.7], [925.2, 1016.7]] },
  { h: 0.7, rail: 0.72, on: "#a05740", lamps: [7.8], p: [[925.3, 1017], [925.5, 1024.8]] }, { h: 0.02, rail: 1.4, on: "#a05740", p: [[925.55, 1025.3], [925.6, 1027.5]] }, { h: 0.7, rail: 0.72, on: "#a05740", lamps: [0], p: [[925.6, 1028], [925.95, 1037.4]] }, { h: 0.7, rail: 0.72, on: "#a05740", p: [[925.95, 1037.8], [926.7, 1049.8]] },
  { h: 1.1, hedge: "#5d7340", p: [[917, 1010.6], [917.4, 1014.4]] },
  { h: 0.75, on: "#e3d8ba", p: [[962.6, 1036.5], [975.4, 1036.8]] }, { h: 1.4, board: "#93508f", p: [[966.4, 1036.75], [970.4, 1036.85]] }, { h: 1.4, board: "#dd8f3f", p: [[962.9, 1036.65], [966.3, 1036.75]] }, { h: 1.4, board: "#c94f74", p: [[970.5, 1036.85], [975, 1036.95]] },
];
/** Bushes clipped round, as [x, y, radius], and ones that have been let go. */
const BUSHES = [[918.6, 1005, 0.55], [919.2, 1008.6, 0.6], [918.2, 1009, 0.5], [917.2, 1009.3, 0.55], [916, 1009.5, 0.5], [914.9, 1009, 0.55], [916.4, 948.6, 1.15, 1], [916.6, 946.2, 0.95, 1]];
/** Where leaves lie thickest from November to January, `deep` from 0 to 1: over the second green, and in a heap behind its north bench. */
const LITTER = [{ deep: 0.55, p: [[926.4, 991], [934.6, 990.6], [935, 998.4], [928, 998.8]] }, { deep: 0.24, p: [[925.2, 990.4], [934.8, 990.2], [936.1, 1024.4], [929.7, 1024.6]] }, { deep: 0.95, p: [[928.2, 1012.4], [931.6, 1012], [932, 1014.6], [928.8, 1015.2]] }, { deep: 0.95, p: [[928.4, 1003], [935.3, 1002.7], [935.5, 1006.2], [928.8, 1006.6]] }];
/** Where bands of small bricks cross the footway: from the railing to the shops. */
const BANDS = [[923, 846.5, 916.9, 846.6], [922.9, 858.9, 914.9, 859.2], [922.4, 884.6, 912.6, 884.9], [922.2, 898.6, 910, 899.1], [922.4, 912.8, 910, 913.3], [921.9, 949.6, 909, 950.4], [922.3, 962.4, 909, 963.4], [923.6, 992, 916.4, 993.4], [927.4, 1009, 918, 1010.6], [929.5, 1024.6, 919, 1026.6]];

/**
 * The road between the lights and the turning to the north, as the photographs have it: its middle line, how wide it is
 * there, and what is painted on it. The list of paint is `paint` in the scene, and draw/paint.js says what may be in it.
 */
const ROAD = [[946.2, 986.3, 9.5], [947, 1001.2, 9.5], [947.2, 1005.1, 9.5], [947.3, 1009.4, 10.8], [947.3, 1027.7, 12], [948.5, 1043.3, 12], [948.9, 1049.3, 12], [949.7, 1063.2, 11]];
const width = (y) => { const i = Math.max(1, Math.min(ROAD.length - 1, ROAD.findIndex((r) => r[1] >= y))), [a, b] = [ROAD[i - 1], ROAD[i]], t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
/** A point `d` metres in from the east kerb, or from the west one. */
const east = (d, y) => { const [x, w] = width(y); return [x + w / 2 - d, y]; }, west = (d, y) => { const [x, w] = width(y); return [x - w / 2 + d, y]; };
const along = (side, d, y0, y1) => [y0, ...ROAD.map((r) => r[1]).filter((y) => y > y0 + 0.5 && y < y1 - 0.5), y1].map((y) => side(d, y));
/** The zigzags on both sides of a crossing. */
const zigzag = (side, d, y0, y1) => Array.from({ length: Math.round((y1 - y0) / 1.95) + 1 }, (_, i) => side(d + (i % 2) * 0.55, y0 + i * 1.95));
const PAINT = [
  // The crossing at the lights.
  ...[1003.3, 1006.7].map((y) => ({ p: [west(0.3, y), east(0.3, y)], w: 0.2, dash: [0.2, 0.62] })), ...[west(-0.45, 1005), east(-0.45, 1005)].map(([x, y]) => ({ p: [[x, y - 1.5], [x, y + 1.7]], w: 0.8, on: "rose" })),
  ...[0, 0.5].map((d) => ({ p: [[955 + d, 1025.2 + d], [955 + d, 1031.2]], w: 0.5, dash: [0.5, 0.5] })), { p: [west(4.6, 1001.6), west(0.25, 1001.6)], w: 0.22 }, { p: [east(0.25, 1008.5), east(5, 1008.5)], w: 0.22 },
  { says: "LOOK RIGHT", at: west(0.55, 1005), f: 90, wide: 2.3, long: 0.32 }, { says: "LOOK RIGHT", at: east(0.55, 1005), f: 270, wide: 2.3, long: 0.32 },
  ...[[east, 0.75], [east, 3.1], [east, 5], [west, 0.75]].flatMap(([side, d]) => [{ p: zigzag(side, d, 1009.3, 1017.1) }, { p: zigzag(side, d, 991, 1000.8) }]),
  // Bars between two lines up the middle, and dashes for the lane beside them.
  ...Array.from({ length: 7 }, (_, i) => 1018.4 + i * 6.2).flatMap((y) => [{ p: along(east, 7.4, y, y + 4.2) }, { p: along(east, 5.9, y + 0.2, y + 4.4) }, { p: [east(5.9, y + 1.8), east(7.4, y + 2.9)] }, { p: [east(5.9, y + 4.9), east(7.4, y + 5.9)] }]),
  { p: along(west, 1.55, 1010, 1034.6), dash: [1, 1.6] }, { p: along(west, 1.55, 1035.4, 1048), w: 0.12 },
  { says: "KEEP", at: east(3.75, 1034.4), f: 180, wide: 2, long: 1.7 }, { says: "CLEAR", at: east(3.75, 1038.9), f: 180, wide: 2.6, long: 1.7 },
  { p: along(east, 3.5, 1043.5, 1062), w: 0.24 }, { p: [east(4.5, 1043.2), east(2.1, 1043.7)], w: 0.24 }, { p: [east(4.5, 1030.3), east(2.1, 1030.6)], w: 0.24 },
  // Where the turning to the east gives way.
  ...[0, 0.3].map((d) => ({ p: [[953.9 + d, 1027.6], [953.9 + d, 1030.6]], w: 0.16, dash: [0.6, 0.3] })),
  // Red round the corners of both turnings, where nobody may stop.
  ...[0.22, 0.42].flatMap((d) => [[west(d, 1019), west(d, 1023.4), [940.2 + d, 1024.9 + d * 0.4], [938.6, 1025.35 + d]], [[938.8, 1030.7 - d], [940.6 + d, 1031.2 - d * 0.4], west(d, 1032.6), west(d, 1036)], [east(d, 1019.5), east(d, 1023.4), [954.4 - d * 0.4, 1024.5 + d]], [[954.6 - d * 0.4, 1031.2 - d], east(d, 1032.4), east(d, 1036.4)]].map((p) => ({ p, w: 0.08, on: "red" }))),
  // Places for doctors in the turning to the west, on both sides of it.
  { p: [[938.6, 1025.95], [928.4, 1026.2]], w: 0.13, dash: [0.6, 0.55] }, { p: [[938.6, 1029.85], [928.4, 1030.1]], w: 0.13, dash: [0.6, 0.55] },
  ...[[180, 1026.75, 1], [0, 1029.1, -1]].flatMap(([f, y, s]) => [{ says: "DOCTORS", at: [933.4 + s * 1.3, y], f, wide: 3.1, long: 0.95 }, { says: "ONLY", at: [933.4 - s * 1.9, y], f, wide: 1.7, long: 0.95 }]),
].map(({ at, p, ...rest }) => ({ ...rest, ...(at && { x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100 }), ...(p && { p: p.map((q) => q.map((v) => Math.round(v * 100) / 100)) }) }));

/** Gives each building of the list its look, and puts the things in the street. */
export function street(scene) {
  scene.buildings.push(...BUILT);
  scene.paint = [...(scene.paint ?? []), ...PAINT];
  // The mapped road comes to the crossing in one line from further south, and its own dashes stop short of the lights.
  for (const l of [...scene.lines]) if (l.main && l.p.some(([, y]) => y < 986) && l.p.some(([, y]) => y > 1005)) { const i = l.p.findIndex(([, y]) => y > 986); scene.lines.push({ ...l, p: l.p.slice(i) }); l.p = l.p.slice(0, i + 1); }
  scene.lines = scene.lines.filter((l) => !(l.main && l.p.every(([, y]) => y > 986 && y < 1063.5)));
  // It widens in short steps, and the corners of the turning to the west are cut off.
  for (let i = 1; i < ROAD.length; i++) for (let [a, b] = [ROAD[i - 1], ROAD[i]], n = a[2] === b[2] ? 1 : Math.ceil((b[1] - a[1]) / 2), j = 0; j < n; j++) {
    const [y0, y1] = [j, j + 1].map((k) => a[1] + ((b[1] - a[1]) * k) / n), at = (y) => [Math.round(width(y)[0] * 100) / 100, Math.round(y * 100) / 100];
    scene.lines.push({ k: "road", p: [at(y0), at(y1)], w: Math.round(width((y0 + y1) / 2)[1] * 10) / 10, main: 1, painted: 1 });
  }
  for (const l of scene.lines) if (l.k === "service" && l.p.some(([x, y]) => x === 926 && y === 1028.3)) l.w = 5.2;
  scene.lines.push({ k: "service", p: [[942.2, 1024.2], [939.8, 1026.4]], w: 1.4 }, { k: "service", p: [[942.4, 1032.4], [939.8, 1030.1]], w: 1.4 });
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

/** The part of an outline on one side of the line where x is `at`: `side` is 1 for the east of it and -1 for the west. */
const part = (ring, at, side) => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], on = (p) => (p[0] - at) * side >= 0; return [...(on(a) ? [a] : []), ...(on(a) !== on(b) ? [[at, Math.round((a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0])) * 10) / 10]] : [])]; });

/** Gives each building of a list like LOOKS its look. A stretch of the road may keep such a list, and one for shops(), in a file of its own. */
export function dress(scene, list) {
  for (const { at, corner, west, fore, low, back, lift = 0, ...look } of list) {
    const house = scene.buildings.find((b) => (corner ? b.p.some(([x, y]) => Math.hypot(x - at[0], y - at[1]) < 1) : inside(at, b.p)));
    if (!house) throw new Error(`No building at ${at}`);
    if (house.look) throw new Error(`Two looks for the building at ${at}`);
    house.look = look;
    const { look: _, s, ...rest } = house, whole = house.p, fronts = (s ?? []).map((i) => whole[i]);
    if (west !== undefined) { house.p = part(whole, west, 1); scene.buildings.push({ ...rest, p: part(whole, west, -1), h: 5.6, t: "shed" }); }
    if (back !== undefined) { house.p = part(house.p, back, -1); scene.buildings.push({ ...rest, p: part(whole, back, 1), h: 5.6, t: "shed" }); }
    if (s) house.s = fronts.map((p) => house.p.indexOf(p)).filter((i) => i >= 0);
    if (fore === undefined) continue;
    // A shop built out over what was the garden, one storey high, with the house standing behind it.
    const shop = part(house.p, fore, -1);
    scene.buildings.push({ ...rest, z: Math.round((rest.z + lift) * 100) / 100, p: shop, h: 4.1, s: fronts.map((p) => shop.indexOf(p)).filter((i) => i >= 0), look: { wall: low ?? look.wall, style: "plain", flat: 1, eave: 4, sign: look.sign } });
    house.p = part(house.p, fore, 1);
    house.s = [house.p.findIndex((p, i) => p[0] === fore && house.p[(i + 1) % house.p.length][0] === fore)];
  }
  return list.length;
}
