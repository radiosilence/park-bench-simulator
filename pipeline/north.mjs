// What stands between y 1050 and 1300 that a table of shops cannot describe. The map has the outlines and the scan the
// heights; shapes, colours and what the map leaves out are from first-hand photographs, December 2026. Places were
// worked out from pictures of the same thing taken from different sides. site/src/draw/north.js draws it.
import { shops } from "./shops.mjs";
import { dress } from "./street.mjs";

const round = (v) => Math.round(v * 100) / 100;
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

/**
 * Three towers of flats, one shape put down three times 62 m apart: two bowed slabs back to back with the lifts between
 * them. The map has them traced from their roofs in a picture taken at a slant, `move` metres from where the scan has
 * them. `h` is up to the roof and `cap` to the top of the drum in the middle.
 */
const TOWERS = { at: [[1030, 1173], [1040.6, 1234.3], [1051.6, 1295.8]], move: [-2.6, -0.35], h: 49.4, cap: 52.3, masts: [0, 1, 2] };

/**
 * The petrol station. The roof over the pumps stands on two rows of columns, `lo` to `hi` metres up, with a name at the
 * south end of the side to the road. There is a low wall along the footway between the ways in and out, a tall one on the
 * north side, and the shop at the back.
 */
const FUEL = {
  canopy: { p: [[960.2, 1068.4], [976.6, 1067.4], [977.6, 1084.6], [961.2, 1086]], lo: 4.9, hi: 6 }, says: "OSSO", pumps: "SINERGY",
  columns: [[965.3, 1080.9], [972.8, 1080.4], [964.7, 1072.5], [972.2, 1072]], kerb: [[960.4, 1085.2], [959.4, 1068.8]], marks: [[960.6, 1092, 960.4, 1085.6, 0.24, "#2b2d30"], [961.4, 1090.5, 972, 1089.8, 0.13, "#d9b43a"], [961.4, 1090.5, 961.5, 1092.3, 0.13, "#d9b43a"], [963, 1092.2, 972, 1091.4, 0.13, "#d9b43a"], [966.4, 1089.8, 967.2, 1089.75, 0.8, "#4a4c4e"], [963.4, 1087.6, 964.1, 1087.55, 0.6, "#4a4c4e"]], tall: [[985.6, 1090.4], [963.9, 1093.6]], totem: [961.4, 1066.2],
};
const SHOP = [995, 1080], FRONT = [987.95, 1090, 986.75, 1076.8], BESIDE = [980, 1060], WHITE = "#f3efe4";
/** Signs over the shop, as in shops.mjs, each on a `part` of the wall. */
const SHOPS = [
  { at: SHOP, part: [0, 0.2], trade: "sandwiches", known: "photo", sign: { on: "#6b1f33", says: [["FRET A MANGLER", WHITE]] }, front: "#3d434a", open: "glass", panes: 2, door: 9, sill: 0.6 },
  { at: SHOP, part: [0.2, 0.42], trade: "sandwiches", known: "photo", sign: { on: "#2f8a44", says: [["SUB", "#f4cf3a"], ["AWAY", WHITE]] }, front: "#3d434a", open: "glass", panes: 2, door: 9, sill: 0.6, goods: ["#6fb84f", "#e8c23a", "#c94c3c"] },
  { at: SHOP, part: [0.42, 0.6], trade: "coffee", known: "photo", enter: "cafe", sign: { on: "#cbb58e", says: [["COFFEE", "#4a3426"]] }, front: "#3d434a", open: "glass", panes: 2, door: 1, sill: 0.3 },
  { at: SHOP, part: [0.6, 1], trade: "groceries", known: "photo", sign: { on: "#3f9a4a", says: [["LUNDIS", WHITE, 1.2]] }, front: "#3d434a", piers: "#4fae5c", open: "glass", panes: 4, door: 1, sill: 0.4, goods: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441"] },
];
/** What is sold round the back, on boards at the road end of the long wall to the south of the pumps. */
const BOARDS = [["#3f8fd0", "CAR WASH"], ["#5aa7dc", "JET WASH"], ["#7a2438", "FRET A MANGLER"], ["#4f7a3a", "SUBAWAY"], ["#3a2f52", "OFF LICENCE"]];

/** The telephone box, which has a grey cabinet against its south side, and looks at the footway with its back to the road. */
const PHONE = { x: 969.97, y: 1252.67, f: 284 }, CABINET = { x: 969.68, y: 1251.99, f: 194 }, PLATE = { x: 969.12, y: 1252.95, f: 284 };

/** The blocks of flats behind the footway: `eave` metres of brown brick, and what is on the walls that are seen. */
const FLATS = { at: [984, 1105], h: 14, wing: 17, stair: { p: [[989.6, 1118.8], [995.8, 1117.6], [994.7, 1111.9], [988.4, 1112.6]], h: 16.3 } };

/**
 * The four shops by the side road and the flats over them. `corner` is the wall to the side road and the slant after it,
 * `end` the far corner behind, `chimneys` are [x, y, wide, top, pots], and `dishes` [house, metres along it, up, radius].
 * The three storeys go back eleven metres, and what is behind them is lower.
 */
const RED = "#94503f", PARADE = {
  z: 13.65, corner: [[914.6, 1075.35], [923.9, 1074.6], [925.7, 1076.1]], end: [917.2, 1101.15],
  fronts: [[[925.7, 1076.1], [926.4, 1082.1]], [[926.4, 1082.1], [926.9, 1088.5]], [[926.9, 1088.5], [927.4, 1094.9]], [[927.4, 1094.9], [928, 1101]]],
  units: [
    { brick: RED, stone: "#ece9e2", tiles: "#66654f" },
    { brick: "#8f4d3c", stone: "#e2d7be", tiles: "#5b5a59", blind: ["#5d6c75", "#c19479"], frame: "#e2dccb", skylights: 1 },
    { brick: "#7a5344", stone: "#ebe5d6", tiles: "#5e5c56", blind: ["#d5dadb", "#d5dadb"] },
    { brick: RED, stone: "#ece9e2", tiles: "#5f6048", blind: ["#d3ac9d", "#c9b4ae"] },
  ],
  ridge: [[921.4, 1080.6], [923, 1095.6]], chimneys: [[917.2, 1078, 1, 13.4, 2], [922.2, 1088.4, 1.7, 14.6, 5], [919.6, 1100.4, 0.9, 14, 1]],
  dishes: [[2, 1.9, 5.2, 0.33], [2, 4.2, 7.1, 0.5], [3, 1.7, 5.3, 0.3], [3, 1.3, 8.4, 0.42]],
  sheds: [
    { p: [[902.3, 1076.4], [914.6, 1075.35], [915.2, 1083], [903, 1084.2]], h: 3, hex: "#d9d8d2" }, { p: [[910.3, 1083.5], [915.3, 1083.1], [915.6, 1087], [910.6, 1087.5]], h: 6.4, hex: "#8a6048" },
    { p: [[903.8, 1090.5], [915.9, 1089.5], [916.4, 1095.8], [904.3, 1096.8]], h: 3, hex: "#8a6048" }, { p: [[911.8, 1092.6], [916.1, 1092.2], [916.7, 1099.5], [912, 1099.9]], h: 7, hex: "#8a6048" },
  ],
  board: [902.3, 1076.4, 914.6, 1075.35], stands: [[928.3, 1089.7], [928.45, 1091.1]], bollards: [[929.5, 1072.6], [927.4, 1072.2], [925.4, 1072.1], [931.4, 1073.6], [932.8, 1076], [933.5, 1079]],
  // The block with the flue is 150 m off, over the roofs. What the map has between it and the shops has been pulled down.
  wing: { tall: { p: [[783, 1121.3], [788.9, 1117.9], [794.9, 1116.4], [797.1, 1125.3], [790.9, 1126.7], [785.6, 1128]], h: 31 }, flue: [788.6, 1123.6, 38.5] },
  hall: { p: [[868, 1083], [884.5, 1081.8], [885.6, 1094], [869, 1095.2]], h: 3.1 }, fence: [[866, 1078.6], [893, 1077]], yard: [[893, 1077], [901.6, 1076.4]],
};
const TOWN = "#1d2751", FIELD = "#24407f";
/** Their fronts, as in shops.mjs, each on a `line` of its own. */
const FRONTS = [
  { at: [920, 1079], line: [914.6, 1075.35, 923.9, 1074.6], trade: "accountants", known: "photo", sign: { on: TOWN, says: [["OPT", WHITE, 1.35], ["CHARTERED ACCOUNTANTS", "#d3b49c", 0.8]], tall: 0.95 }, strip: { on: FIELD, says: [["ACCOUNTS   PAYROLL   TAXATION   BOOK KEEPING", WHITE]] }, front: "#a9b1b5", piers: "#b3babd", open: "glass", panes: 4, door: 9, sill: 0.45, goods: ["#e9e4d6", "#4f9fc8", "#6f7f86"], boards: [{ u: 0.5, up: 0.24, wide: 8.8, high: 0.44, out: 0.1, on: "#24305f" }, { u: 0.5, up: 1.62, wide: 8.7, high: 0.1, out: 0.13, on: "#4f9fc8" }] },
  { at: [920, 1079], line: [923.9, 1074.6, 925.7, 1076.1], trade: "accountants", known: "photo", sign: { on: TOWN, says: [["SELF EMPLOYED", WHITE]], sub: [["LANDLORDS  CONTRACTORS", WHITE]], tall: 0.95 }, strip: { on: FIELD, says: [] }, front: "#a9b1b5", piers: "#b3babd", open: "glass", panes: 1, door: 9, sill: 0.45, blinds: "#2b3262",
    boards: ["ACCOUNTS", "PAYROLL", "TAX ADVICE", "BOOK KEEPING", "START UPS"].map((word, i) => ({ u: 0.5, up: 2.1 - i * 0.27, wide: 1.5, high: 0.22, says: [[word, "#dfe3ee", 0.8]] })) },
  { at: [920, 1079], line: [925.7, 1076.1, 926.4, 1082.1], trade: "accountants", known: "photo", sign: { on: TOWN, says: [["OPT", WHITE, 1.35], ["CHARTERED ACCOUNTANTS", WHITE, 0.8]], tall: 0.95 }, strip: { on: FIELD, says: [["ACCOUNTS   PAYROLL   TAXATION", WHITE]] }, front: "#a9b1b5", piers: "#b3babd", open: "glass", panes: 4, door: 1, sill: 0.45, goods: ["#e9e4d6", "#4f9fc8", "#6f7f86"],
    boards: [{ u: 0.4, up: 0.24, wide: 4.6, high: 0.44, out: 0.1, on: "#24305f" }, { u: 0.14, up: 1.62, wide: 1.3, high: 0.1, out: 0.13, on: "#4f9fc8" }, { u: 0.9, up: 1.2, wide: 0.92, high: 2.3, on: "#e6e8e8" }, { u: 0.9, up: 1.75, wide: 0.6, high: 0.7, out: 0.2, on: "#cfd6da" }] },
  { at: [920, 1085], line: [926.4, 1082.1, 926.9, 1088.5], trade: "gold and loans", known: "photo", sign: { on: "#eceae6" }, front: "#cf2430", piers: "#e9e7e2", open: "glass", panes: 4, door: 2, sill: 0.5, blinds: "#f1eee8",
    boards: [{ u: 0.63, up: 3.33, wide: 4.5, high: 0.6, out: 0.28, on: "#c93643", says: [["MAMMOTH FINANCE", WHITE]] }, { u: 0.145, up: 1.5, wide: 1.3, high: 3, on: "#cf2430" }, { u: 0.145, up: 1.72, wide: 0.86, high: 1.1, out: 0.2, on: "#8e9799" }, { u: 0.145, up: 2.66, wide: 1, high: 0.4, out: 0.2, on: "#5f6a6c" },
      ...[0.385, 0.855].flatMap((u) => [["OPENING", 1.72, "#c98a2a"], ["SOON", 1.4, "#c98a2a"], ["GOLD  LOANS", 1.12, "#8a8f94"]].map(([word, up, hex]) => ({ u, up, wide: 1.15, high: word === "GOLD  LOANS" ? 0.16 : 0.34, says: [[word, hex, 1.3]] })))] },
  { at: [920, 1092], line: [926.9, 1088.5, 927.4, 1094.9], trade: "groceries", known: "photo", sign: { on: "#23262a", says: [["SUPPER", "#d43a40", 1.2], ["SAVER", "#d43a40", 1.2]], sub: [["GROCERIES   OFF LICENCE   NEWSAGENT   CASH MACHINE", WHITE]], tall: 0.95 }, front: "#33373a", piers: "#5a4a41", open: "glass", panes: 4, door: 2, sill: 0.5, goods: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441", "#6fae5a"],
    strip: { on: "#23262a", says: [["LOTTERY   NEWS   CASH MACHINE", WHITE]] }, boards: [{ u: 0.44, up: 2.8, wide: 5.2, high: 0.12, out: 0.42, on: "#e4e1da" }, { u: 0.885, up: 1.2, wide: 0.95, high: 2.4, on: "#d9dddd" }, { u: 0.885, up: 1.55, wide: 0.55, high: 1.1, out: 0.2, on: "#8d999d" }, { u: 0.3, up: 1.05, wide: 1.2, high: 0.5, on: "#4a78b8" }] },
  { at: [920, 1097], line: [927.4, 1094.9, 928, 1101], trade: "cafe", known: "photo", sign: { on: "#45162f", says: [["GEM'S", "#efe5cd", 0.6], ["CAFE", "#efe5cd", 1.45]], slant: 0.16, tall: 0.95 }, front: "#a42a31", piers: "#5a4a41", open: "shutter", metal: "#b52d33", boards: [{ u: 0.48, up: 2.8, wide: 5.6, high: 0.12, out: 0.42, on: "#e4e1da" }, { u: 0.955, up: 1.35, wide: 0.5, high: 2.7, on: "#7fb23c" }, { u: 0.955, up: 2.45, wide: 0.46, high: 0.17, out: 0.2, says: [["GARDEN", WHITE]] }] },
];

/**
 * The hospital, which has no name here. A `line` is the wall to the road, from its left end as seen from there, and what
 * is measured along it is in metres from that end. The front has its `gate` in the middle; the wing is three pieces of
 * one outline on the map, which has it traced from a picture taken at a slant and joined to all that is behind it.
 */
const HOSPITAL = {
  front: { line: [930.5, 1106.8, 938.8, 1163.4], h: 11.9, gate: 28.3, rail: [[-1.2, 2.2, 0], [3.5, 18.8], [37.8, 57]], pier: [933.2, 1104.4], stacks: [[2.2, 1.3, 3], [13.5, 1.2, 2], [22.6, 1.3, 3], [24.8, 1, 2], [31, 1.2, 2], [37, 1.2, 3], [39.2, 0.9, 2], [48, 1.3, 2], [55.6, 1.5, 3]] },
  timber: { road: [941.5, 1169, 945.4, 1186.9], side: [945.4, 1186.9, 918.9, 1192.7], back: [915, 1174.7, 941.5, 1169], deep: 26, hoops: [[947.4, 1172.7, 12], [947.9, 1174.7, 12], [948.8, 1179.2, 12], [949.3, 1181.2, 12]], map: [946.05, 1181.5, 946.35, 1182.9] },
  wing: {
    line: [945.9, 1201.7, 955.7, 1241.3], wide: 11, eave: 11, ridge: 14.2, annex: [[938.4, 1203.5], [937.4, 1199.6], [942, 1198.5], [943, 1202.4]], sheds: [[937.4, 1199.8], [939.2, 1204.6], [923.6, 1212.6], [921.6, 1208.2]], upper: [[938.2, 1204.4], [940, 1212], [926, 1217.6], [923.6, 1212.6]], lodge: [[909.5, 1186], [914.5, 1185.2], [917, 1204.6], [912, 1205.4]], link: [[932.5, 1219.5], [938.9, 1217.9], [944.6, 1241.3], [937.4, 1243.1]], west: [[919.8, 1221], [931.5, 1218], [938.2, 1246.6], [926.5, 1249.5]],
    clad: [[940.2, 1246], [949.6, 1243.6], [951.2, 1255.8], [942.2, 1257.9]], pale: [[941.8, 1257.9], [948, 1290.2], [915.1, 1298.6], [907.5, 1268.9], [921, 1265], [921, 1250.8], [926.5, 1249.5], [938.2, 1246.6], [939.8, 1246.2]], scaffold: [28, 40.6],
    fence: { d: 5.2, rails: [[1, 11.2], [12, 21.6], [24.2, 32], [32.8, 41]], piers: [0.5, 11.6, 22.1, 23.8, 32.4, 41.5], hedge: [960.6, 1246, 969, 1284] },
  },
  guards: [[[938.2, 1198], [945, 1196.6], [952.2, 1196.2]], [[944.4, 1187.4], [943.6, 1189]], [[941.4, 1188.4], [939.4, 1188.9]]],
  signs: [
    { line: [945, 1107.4, 947.4, 1107], h: [1.15, 2.35], says: [{ on: "#eeeeea", share: [0.52, 1], words: [["GOODS ENTRANCE", "#3f464c", 0.2]] }, { on: "#2563ab", share: [0, 0.52], words: [["HOSPITAL", "#f3efe4", 0.26]] }] },
    { one: 1, line: [950.4, 1186.2, 952.1, 1186.7], h: [2.2, 2.85], says: [{ on: "#6a5a78", share: [0.68, 1], words: [["ADMIN ZONE", "#f3efe4", 0.12]] }, { on: "#b9362f", share: [0.26, 0.68], words: [["MAIN ENTRANCE", "#f3efe4", 0.14]] }, { on: "#43484c", share: [0, 0.26], words: [["WAY OUT", "#f3efe4", 0.1]] }] },
  ],
  posts: [[938.6, 1105.8], [936.4, 1106], [940, 1127.6], [941.4, 1139.4], [948.6, 1184.4], [951.2, 1184.9], [935.6, 1101.6]],
};
/** The obelisk, looking at the road, with the wall behind the footway and the blocks of stone that stand about it. */
const OBELISK = {
  x: 998.9, y: 1250.3, f: 280, size: 0.84, pillars: [[990.7, 1253.5], [990.3, 1250.1]], wall: [[[984, 1214.5], [990, 1249.4]], [[990.9, 1254.3], [998, 1295.6]]],
  paving: { slabs: [{ p: [994.4, 1255.2, 996.6, 1255.9], h: 0.55 }, { p: [993.8, 1244.8, 996.8, 1245.6], h: 0.5 }, { p: [997.4, 1244, 999.4, 1244.6], h: 0.65 }] },
};

/** The lawns on the east side. A yew hedge has its front as a `line`, right side out, and goes back `deep` metres. */
const LAWN = {
  edge: [[975.9, 1172.5], [977, 1180], [978.2, 1187], [980, 1196], [985, 1196], [982, 1171]],
  paths: [{ wide: 1.25, p: [[975.4, 1181], [981, 1178.6], [986.2, 1176.8]] }, { wide: 1.3, p: [[986.6, 1187], [986.4, 1177.2], [996, 1178.6]] }, { wide: 1.3, p: [[987.4, 1185.9], [991, 1205.4]] }, { wide: 1.4, p: [[977.4, 1126.4], [984.4, 1122.6], [987, 1117.4]] }],
  yews: [{ line: [979.6, 1190.6, 983.2, 1189], deep: 2, h: 1.35 }, { line: [989.4, 1195.6, 991.9, 1194], deep: 1.8, h: 1.35 }, { line: [991.4, 1192.4, 993.8, 1189.2], deep: 1.8, h: 1.45 }, { line: [997, 1230, 997, 1224.8], deep: 2, h: 1.7 }, { line: [997, 1223.8, 997, 1218.4], deep: 2, h: 1.6 }],
  borders: [[0, 0], [10.6, 61.2], [21.6, 122.6]].flatMap(([x, y]) => [[[1009.4, 1164.6], [1011.6, 1173]], [[1012, 1175.4], [1013.2, 1186]]].map(([p, q]) => ({ line: [q[0] + x, q[1] + y, p[0] + x, p[1] + y].map(round), deep: 2.6 }))),
  lavender: [975, 1122.6, 973.7, 1116],
  rim: { x: 989.1, y: 1161, r: 3.7, from: 20, to: 200 }, stump: [982.6, 1156.8, 0.42], wall: [[[966.2, 1096.4], [974.3, 1138.4]]],
};
/** What stands on the footways, as in site/src/draw/kerb.js. */
const KERB = [
  { k: "camera", x: 953.4, y: 1140, f: 190 }, { k: "camera", x: 989.4, y: 1261, f: 10 }, { k: "pillar", x: 960.7, y: 1099.9, f: 100 }, { k: "map", x: 962.6, y: 1220.9, f: 190 }, { k: "cross", x: 995, y: 1241, f: 280 },
  { k: "cabinet", x: 946.7, y: 1141.3, f: 280, wide: 0.75, tall: 1.45, deep: 0.55, on: "#33393d" }, { k: "cabinet", x: 941.3, y: 1109.5, f: 100, wide: 0.6, tall: 1.25, deep: 0.4, on: "#4c5f45" }, { k: "cabinet", x: 957.5, y: 1180.5, f: 10, wide: 0.8, tall: 1.4, deep: 0.5, on: "#2c3135" },
  { k: "cabinet", x: 988.9, y: 1265.4, f: 280, wide: 0.8, tall: 1.4, deep: 0.5, on: "#33393d" }, { k: "cabinet", x: 989.6, y: 1262.4, f: 280, wide: 0.75, tall: 1.5, deep: 0.5, on: "#33393d" }, { k: "cabinet", x: 989.8, y: 1261.8, f: 280, wide: 0.5, tall: 0.95, deep: 0.4, on: "#8d979a" },
  { k: "lights", x: 957.4, y: 1159.8, f: 190 }, { k: "lights", x: 965, y: 1158.8, f: 190 }, { k: "lights", x: 967.6, y: 1163.6, f: 190 }, { k: "lights", x: 977, y: 1168.6, f: 10 }, { k: "lights", x: 969.6, y: 1169, f: 10 }, { k: "lights", x: 958.6, y: 1163.6, f: 10 },
  { k: "keep", x: 964.9, y: 1156.4, f: 190 }, { k: "keep", x: 969.7, y: 1172, f: 10 }, { k: "drum", x: 978.9, y: 1182.6 }, { k: "yield", x: 971.3, y: 1139.2, f: 100 }, { k: "cow", x: 983.2, y: 1126.4, f: 200 }, { k: "wheelie", x: 983.6, y: 1123.4, f: 250, on: "#7d878b" },
  { k: "cabinet", x: 971.8, y: 1127.4, f: 285, wide: 0.55, tall: 1.5, deep: 0.35, on: "#767f82" }, { k: "cabinet", x: 971.4, y: 1126.3, f: 285, wide: 0.75, tall: 1.35, deep: 0.35, on: "#a4acae" },
];
/** Lamps that the map has not got, as in street.mjs. */
const LAMPS = [{ k: "lamp", x: 934.9, y: 1107.6, f: 98 }];

/** Buildings that look like others, as in street.mjs. */
const LOOKS = [
  { at: [904, 1187], wall: "#a3936c", roof: "#5d6063", style: "plain" }, { at: [922, 1158], wall: "#a3936c", roof: "#6c6a63", style: "plain" }, { at: [887, 1182], wall: "#98875f", roof: "#5d6063", style: "plain" },
  { at: [842, 1270], wall: "#cbd2d6", roof: "#8d979c", style: "plain" }, { at: [892, 1255], wall: "#bfc6ca", roof: "#8d979c", style: "plain" },
  { at: [891, 1053], side: [891.5, 1058.4], wall: "#b19a6e", roof: "#6a5f58", style: "plain", gable: 1, stacks: 2 },
];

/** The middle of the road and its width. The map has two lanes: there are three by the petrol station, and four with a strip between them from there on. */
const ROAD = [[948.9, 1049.3, 12], [949.7, 1063.2, 11], [950.2, 1071.2, 10.4], [952.2, 1085, 10.2], [954.8, 1099.9, 11], [958.3, 1114.4, 13.5], [960.8, 1129.1, 13.5], [964.8, 1151.9, 13.5], [968.4, 1175.6, 13.2], [970.1, 1186.9, 13.6], [973.2, 1201.6, 15], [985, 1270.6, 15], [988.5, 1291.7, 15], [990.9, 1306, 15]];
/** Two lanes go south beside the petrol station and one goes north, so what drives there keeps closer to the west side: [y, metres going north, metres going south]. */
const NARROW = [[1050, 0, 0], [1065, -0.4, -1.8], [1085, -0.5, -2.4], [1100, -0.6, -1.7], [1116, 0, 0]];
/**
 * More paint on the road, as draw/paint.js wants it. On the hospital's own road it is laid out from where that was
 * photographed, `d` metres ahead and `s` to the right of there.
 */
const WARD = (d, s) => [949.5 - 0.891 * d + 0.454 * s, 1188.6 + 0.454 * d + 0.891 * s].map(round);
const arrow = ([x, y], [u, v]) => { const l = Math.hypot(u - x, v - y), e = [(u - x) / l, (v - y) / l], at = (a, b) => [u - e[0] * a - e[1] * b, v - e[1] * a + e[0] * b].map(round); return [{ p: [[x, y], at(0.1, 0)], w: 0.15 }, { p: [at(0.5, 0.26), at(0, 0)], w: 0.15 }, { p: [at(0.5, -0.26), at(0, 0)], w: 0.15 }, { p: [at(0.46, 0), at(0.14, 0)], w: 0.34 }]; };
const PAINT = [
  // Red at the mouth of the side road by the shops, and a dash up the middle of it.
  ...[[[929.5, 1067.8], [941, 1066.9], [943.9, 1069.4]], [[929, 1062], [940.4, 1061.2], [943.4, 1058.8]]].flatMap((p, i) => [0, 0.2].map((d) => ({ p: p.map(([x, y]) => [x, round(y + (i ? d : -d))]), w: 0.08, on: "red" }))),
  // Stripes over the lane to the goods entrance.
  ...[1101.15, 1102.05, 1102.95, 1103.85].map((y) => ({ p: [[937.7, y + 0.15], [939.7, y - 0.15]], w: 0.42 })),
  // The bus lane, and where the side road gives way.
  { says: "BUS", x: 966.3, y: 1130.4, f: 189, wide: 1.9, long: 1.8 }, { says: "LANE", x: 966.8, y: 1133.4, f: 189, wide: 2.2, long: 1.8 },
  ...[0, 0.42].map((d) => ({ p: [[970.3 + d, 1139.7], [971.3 + d, 1146.6]], w: 0.2, dash: [0.62, 0.34] })),
  ...[[[974.2, 1143.9], [977.6, 1142.4]], [[977.6, 1142.4], [973.9, 1142.2]], [[973.9, 1142.2], [974.2, 1143.9]]].map((p) => ({ p, w: 0.16 })),
  // The crossing by the lights: two rows of studs, and the lines to stop at.
  ...[1162.6, 1165.8].flatMap((y) => [[[958.9, y + 0.9], [965, y]], [[969, y - 0.6], [975.2, y - 1.5]]]).map((p) => ({ p, w: 0.12, dash: [0.12, 0.5] })),
  { p: [[958.2, 1160.4], [961.4, 1159.9]], w: 0.24 }, { p: [[972.4, 1168], [975.7, 1167.5]], w: 0.24 },
  // The hospital's road.
  { says: "SLOW", at: WARD(5.4, -0.45), f: 297, wide: 2.1, long: 1 }, { says: "SLOW", at: WARD(9.7, 1.95), f: 117, wide: 2, long: 1 },
  ...arrow(WARD(6.3, -0.85), WARD(9.2, -1.35)), ...arrow(WARD(8.9, 1.9), WARD(5.9, 2.65)),
  ...[[WARD(6.5, -2.2), WARD(15.4, -3.9)], ...[0, 1, 2, 3, 4, 5].map((d) => [WARD(6.6 + d * 1.5, -2.2 - d * 0.29), WARD(7.6 + d * 1.5, -3.3 - d * 0.29)])].map((p) => ({ p, w: 0.08, on: "yellow" })),
  ...[0, 0.2].map((d) => ({ p: [WARD(15.5, 3 - d), WARD(11, 3.7 - d), WARD(6.5, 4.4 - d), WARD(1, 6.4 - d)], w: 0.08, on: "red" })),
].map(({ at, ...one }) => (at ? { ...one, x: at[0], y: at[1] } : one));

/**
 * What the scan has between the fronts on the west side and the back of the far footway is the traffic and the crowd of one
 * morning, so it is taken out, `CLEAR` metres to either side of the road. The trees are put back, as [x, y, height, height
 * of the lowest branches, spread, kind], with the kinds of greens.mjs and three more: 8 a plane whose trunk has swollen, 9 a cedar, 12 one that keeps its leaves, brown, until the spring.
 */
const CLEAR = [-27, 12.5], TREES = [
  [939.5, 1073.5, 9, 2.4, 3.6, 0], [946.4, 1094.8, 11, 3.2, 3.8, 0], [943.6, 1096.5, 6, 2.6, 1.7, 0],
  [943.4, 1108.8, 6, 2, 2.8, 0], [944.3, 1119.9, 7.2, 2.1, 2.1, 1], [947.2, 1126.6, 7.4, 1.9, 2.7, 1], [948.7, 1118.5, 12.5, 3.6, 3.8, 2],
  [952.6, 1145.6, 15.5, 4, 9.8, 0], [946.8, 1146.5, 5.5, 1.9, 2.6, 0], [948, 1150, 5.5, 1.9, 2.8, 0], [950.4, 1136.2, 6, 2, 2.4, 0],
  [956, 1182.6, 14, 3.6, 6.6, 8], [952.8, 1168.5, 6.5, 2.2, 2.6, 0], [958.9, 1201.8, 7, 2.2, 3, 0], [963.9, 1221, 4.9, 1.7, 2.1, 0],
  [979.6, 1158.5, 15, 4, 4.2, 0], [987.2, 1175.6, 11.4, 4, 5.4, 11],
  [965.7, 1229.5, 11, 3, 4.2, 0], [967.4, 1245.2, 14.5, 4.2, 6.6, 8], [956.5, 1262, 8.5, 2, 3, 5],
];
/** Trees across the road, beyond what is cleared, that keep their leaves; the rest there are bare. */
const GREEN = [[994.5, 1212.6, 9, 0.8, 2.7, 1], [994.5, 1207.4, 9, 0.8, 2.7, 12], [998.6, 1168.8, 8.6, 1, 3, 12], [986.5, 1151.2, 14, 1.4, 6.5, 9], [1002, 1166, 10, 0.9, 3.8, 1]], SAPLINGS = [[945.9, 1081.3]];
/** Bus shelters, by the middle of each, looking at the road. */
const SHELTERS = [{ x: 964.15, y: 1217, f: 99.5 }, { x: 940.5, y: 1040.4, f: 94 }];
/** How deep the leaves lie on a green at the end of the year, from 0 to 1, by its way in greens.mjs. */
const LEAVES = { 753958764: 0.95, 753958763: 0.2, 753958762: 0.45, 753958761: 0.6, 580349399: 0.12, 580349398: 0.12 };
/** Bands of small bricks in the paving of the footway, as in street.mjs. */
const BANDS = [[931.3, 1078, 933.1, 1101], [927.2, 1088.6, 932, 1088.2], [936.2, 1118.5, 943.6, 1117.4], [961.5, 1225.9, 959.6, 1211.4], [957, 1222.2, 966.2, 1220.7]];

/** The heights of a cell are changed through this, so that the shade is worked out from what is drawn. */
const planes = ({ w, h, above, under }) => ({
  each([x0, y0, x1, y1], change) {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x1); x++) {
      const i = (h - 1 - y) * w + x, to = change([x + 0.5, y + 0.5], above[i] / 10, under[i] / 4);
      if (to) { above[i] = Math.round(to[0] * 10); under[i] = Math.round((to[1] ?? 0) * 4); }
    }
  },
});
const about = (p, by) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs) - by, Math.min(...ys) - by, Math.max(...xs) + by, Math.max(...ys) + by]; };
const beside = ([x, y], p) => Math.min(...p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); }));

/** Adds all of it to a cut of the map, and puts what the scan has right. */
export function landmarks(cut) {
  const { scene } = cut, { each } = planes(cut), at = (point) => { const house = scene.buildings.find((b) => inside(point, b.p)); if (!house) throw new Error(`No building at ${point}`); return house; };
  const out = (scene.north = {});

  const towers = TOWERS.at.map(at), first = towers[0].p, corner = (p) => p.reduce((a, q) => (q[1] < a[1] ? q : a));
  out.towers = { ring: first.map(([x, y]) => [round(x + TOWERS.move[0]), round(y + TOWERS.move[1])]), h: TOWERS.h, cap: TOWERS.cap, at: towers.map((t, i) => { const [a, b] = [corner(t.p), corner(first)]; return { by: [round(a[0] - b[0]), round(a[1] - b[1])], z: t.z, mast: TOWERS.masts[i] }; }) };
  towers.forEach((tower, i) => {
    const p = out.towers.ring.map(([x, y]) => [round(x + out.towers.at[i].by[0]), round(y + out.towers.at[i].by[1])]);
    Object.assign(tower, { p, h: TOWERS.h, own: 1 });
    // The balconies came out of the scan as leaves, and the trees guessed from those stood against the walls.
    each(about(p, 7), (q, top, leaf) => (inside(q, p) ? [Math.max(TOWERS.h, leaf ? 0 : top)] : beside(q, p) < 7 && top > (leaf ? 11 : 6) ? [0] : null));
    scene.trees = scene.trees.filter(([x, y, tall]) => tall < 20 || (!inside([x + 0.5, y + 0.5], p) && beside([x + 0.5, y + 0.5], p) > 7));
  });

  for (const point of [[968, 1078], SHOP, BESIDE, FLATS.at]) at(point).own = 1;
  const road = (point) => { const { p, z } = at(point); return { p, z }; };
  out.fuel = { ...FUEL, z: at([968, 1078]).z, shop: { ...road(SHOP), h: 4.4 }, wall: { ...road(BESIDE), h: 6.1 }, boards: BOARDS };
  out.flats = { ...road(FLATS.at), h: FLATS.h, wing: FLATS.wing, stair: FLATS.stair };
  out.phone = { box: PHONE, cabinet: CABINET, plate: PLATE };
  out.road = { p: ROAD };
  out.shelters = SHELTERS;
  scene.halts = SHELTERS.map(({ x, y }) => [x, y]);
  for (const point of [[920, 1079], [920, 1085], [920, 1092], [920, 1097], [790, 1150]]) at(point).own = 1;
  { const gone = at([875, 1090]), { p, z, h } = at([790, 1150]); out.parade = { ...PARADE, wing: { ...PARADE.wing, p, z, h } }; scene.buildings = scene.buildings.filter((b) => b !== gone); each(about(gone.p, 2), (q, top) => (inside(q, PARADE.hall.p) ? [PARADE.hall.h + 1] : top && beside(q, gone.p) < 2 || inside(q, gone.p) ? [0] : null)); }
  {
    const long = at([925, 1120]), low = at([930, 1180]), old = at([945, 1230]), { wing } = HOSPITAL, [ax, ay, bx, by] = wing.line, l = Math.hypot(bx - ax, by - ay), [u, v] = [(bx - ax) / l, (by - ay) / l], deep = wing.wide;
    const body = [[ax, ay], [bx, by], [bx - v * deep, by + u * deep], [ax - v * deep, ay + u * deep]].map((p) => p.map(round));
    Object.assign(out, { hospital: { ...HOSPITAL, front: { ...HOSPITAL.front, p: long.p } }, obelisk: OBELISK, kerb: KERB, lawn: LAWN });
    scene.street.push(...LAMPS);
    // The way in under the building is kept open to its yard.
    for (const line of scene.lines) if (line.k === "service" && line.p.length === 3 && Math.hypot(line.p[0][0] - 938.9, line.p[0][1] - 1132.6) < 1) line.p = [[922.1, 1136.9], [938.9, 1134.4], [942.5, 1133.7], [949, 1131.1], line.p[2]];
    // What is behind the wing on the map stays; the wing, what joins it, and what is north of it are put where the scan has them.
    const rest = old.p.filter(([x]) => x < 922), parts = [[body, 13.3], [wing.annex, 6.7], [wing.sheds, 3.6], [wing.upper, 7.4], [wing.lodge, 4.1], [wing.link, 7.9], [wing.west, 12.6], [wing.clad, 3.7], [wing.pale, 7.9]];
    each(about(old.p, 6), (q, top, leaf) => { const on = parts.filter(([p]) => inside(q, p)); return on.length ? [Math.max(...on.map(([, h]) => h), leaf ? 0 : top)] : inside(q, old.p) || leaf || !top || q[0] < 922 ? null : q[1] < 1262 && beside(q, old.p) < 3 ? [0] : null; });
    each(about(old.p, 2), (q) => (q[0] > 922 && inside(q, old.p) && !parts.some(([p]) => inside(q, p)) ? [0] : null));
    old.p = [...rest, [921, 1265], [921, 1212]]; for (const [p, h] of parts) scene.buildings.push({ ...old, p, h, own: 1 });
    long.own = low.own = 1;
    each([926, 1189, 951, 1200], (q, top) => (top && !parts.some(([p]) => inside(q, p)) && !inside(q, low.p) ? [0] : null));
    each([993, 1244, 1005, 1257], (q) => { const d = Math.hypot(q[0] - OBELISK.x, q[1] - OBELISK.y); return [d < 1.01 ? 7.9 : d < 1.4 ? 2.6 : 0]; });
    { const { x, y } = OBELISK; scene.buildings.push({ t: "shed", p: [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]].map(([u, w]) => [round(x + u), round(y + w)]), h: 7.9, z: 12.2, own: 1 }); }
  }
  dress(scene, LOOKS);
  const from = scene.shops.length;
  shops(scene, [...SHOPS, ...FRONTS]);
  for (const s of scene.shops.slice(from)) if (s.line) { s.wall = s.line; delete s.line; } else if (s.part) { const [ax, ay, bx, by] = FRONT, on = (u) => [round(ax + (bx - ax) * u), round(ay + (by - ay) * u)]; s.wall = [...on(s.part[0]), ...on(s.part[1])]; delete s.part; }
  const off = ([x, y]) => { let best = Infinity, side = 0; for (let i = 0; i + 1 < ROAD.length; i++) { const [ax, ay] = ROAD[i], [bx, by] = ROAD[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y); if (d < best) [best, side] = [d, Math.sign((x - ax) * dy - (y - ay) * dx)]; } return best * side; };
  const cleared = (q) => { const d = off(q); return q[1] > 1066 && q[1] < 1300 && d > CLEAR[0] && d < CLEAR[1]; }, houses = scene.buildings.filter((b) => b.p.some(([x, y]) => x > 900 && x < 1030 && y > 1040 && y < 1330));
  each([900, 1060, 1010, 1300], (q, top) => (top && cleared(q) && !houses.some((b) => inside(q, b.p) || beside(q, b.p) < 0.8) ? [0] : null));
  const lawn = scene.courses.find((c) => c.way === 584182703).p;
  each([924, 1022, 950, 1064], (q, top, leaf) => (top && !leaf && inside(q, lawn) ? [0] : null));
  // The great plane by the side road stands two metres north of where it is mapped.
  for (const t of scene.trees) if (Math.hypot(t[0] - 935.2, t[1] - 1052.7) < 2) [t[0], t[1], t[5]] = [935.8, 1054.2, 2];
  scene.trees = scene.trees.filter(([x, y]) => !cleared([x + 0.5, y + 0.5]) && !GREEN.some(([u, v, , , wide]) => Math.hypot(x + 0.5 - u, y + 0.5 - v) < wide * 0.7));
  for (const [x, y, top, foot, wide, kind] of [...TREES, ...GREEN].sort((a, b) => (a[5] === 1) - (b[5] === 1))) {
    scene.trees.push([round(x - 0.5), round(y - 0.5), top, wide, 1, kind]);
    each([x - wide, y - wide, x + wide + 1, y + wide + 1], (q, was, leaf) => { const d = Math.hypot(q[0] - x, q[1] - y) / wide, high = kind === 1 ? foot + 0.5 + (top - foot - 0.5) * (1 - d ** 2.4) * (0.92 + 0.08 * Math.sin(q[0] * 2.1 + q[1] * 1.3)) : top - d * d * Math.min(top - foot - 1, wide * 0.55); return d < 1 && !(leaf && was > high && kind !== 11 && kind !== 1) && !houses.some((b) => inside(q, b.p)) ? [high, Math.min(high - 0.8, foot + d * (kind === 1 ? 0.2 : 1.2))] : null; });
  }
  // The lawns across the road are mown: what the scan has on them that no tree accounts for was there for a day, or has gone since.
  { const near = scene.trees.filter(([x, y]) => x > 965 && x < 1030 && y > 1085 && y < 1310); each([974, 1096, 1018, 1300], (q, top) => (top && !near.some(([x, y, , wide]) => Math.hypot(q[0] - x - 0.5, q[1] - y - 0.5) < wide) && !houses.some((b) => inside(q, b.p)) ? [0] : null)); }
  for (const { line: [ax, ay, bx, by], deep, h } of LAWN.yews) { const l = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / l, (by - ay) / l], p = [[ax, ay], [bx, by], [bx - u[1] * deep, by + u[0] * deep], [ax - u[1] * deep, ay + u[0] * deep]]; scene.buildings.push({ t: "shed", p: p.map((q) => q.map(round)), h, z: 13, own: 1 }); each(about(p, 1), (q) => (inside(q, p) ? [h] : null)); }
  scene.saplings.push(...SAPLINGS);
  scene.paint.push(...PAINT);
  scene.bands = [...(scene.bands ?? []), ...BANDS];
  for (const l of scene.lines) if (l.k === "service" && l.p.some(([x, y]) => x === 953 && y === 1190.1)) { l.p = l.p.filter(([x]) => x < 940); scene.lines.push({ k: "service", p: [[968, 1187.4], WARD(-4, 3), WARD(6, 1.1), WARD(15, -0.6), l.p[0]], w: 7 }); }
  scene.litter = [...(scene.litter ?? []), ...scene.courses.filter((c) => LEAVES[c.way]).map(({ way, p }) => ({ p, deep: LEAVES[way] }))];
  for (const c of scene.courses) delete c.way;
  scene.lines = scene.lines.filter((l) => !(l.main && l.w > 9 && l.p.every(([, y]) => y > 1062)) && !(l.k === "path" && Math.hypot(l.p.at(-1)[0] - 978.1, l.p.at(-1)[1] - 1179.4) < 1));
  scene.areas.push({ k: "grass", p: LAWN.edge }); // the mown grass comes nearer to the kerb than the map has it
  for (let i = 2; i < ROAD.length - 1; i++) for (let [a, b] = [ROAD[i - 1], ROAD[i]], n = a[2] === b[2] ? 1 : Math.ceil((b[1] - a[1]) / 2.5), k = 0; k < n; k++) {
    if (a[1] === 1151.9) break; // two ways round the island
    const at = (t) => a.map((v, m) => v + (b[m] - v) * t), [p, q] = [at(k / n), at((k + 1) / n)];
    scene.lines.push({ k: "road", p: [p, q].map(([x, y]) => [round(x), round(y)]), w: round((p[2] + q[2]) / 2), main: 1, painted: 1 });
  }
  const narrowed = (way, side) => way.map(([x, y]) => { const i = NARROW.findIndex(([to]) => to > y); if (i < 1) return [x, y]; const [a, b] = [NARROW[i - 1], NARROW[i]], t = (y - a[0]) / (b[0] - a[0]); return [round(x + a[side + 1] + (b[side + 1] - a[side + 1]) * t), y]; });
  scene.routes = scene.routes.map(narrowed);
  scene.buses.lines = scene.buses.lines.map((line, k) => narrowed(line, k === 1 ? 0 : 1));
  // Trees that nobody has looked at are bare in winter here: there are few evergreens, and the photographs have them all.
  for (const t of scene.trees) if (t[1] > 1050 && t[0] > 890) { t[4] ??= 0; t[5] ??= 0; }
  return { towers: towers.length, shops: scene.shops.length - from };
}
