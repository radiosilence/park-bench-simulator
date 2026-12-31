// The road from y 825 down to the cat, both sides, and the tall buildings behind it. The map has the outlines, the trades
// and the places of the shops, and the scan the heights. `known` says where the look comes from: "old" is openly licensed
// photographs of 2007 to 2022, credited in the README, "photo" first-hand ones of December 2026, from further up the road,
// and "map" a guess, to be replaced when somebody has been to look.
// The form of both lists is that of street.mjs and shops.mjs, with these differences: `at` is a point just behind the
// middle of the front, so it says which wall that is as well, and `part` is how much of the wall a shop has, from 0 at the
// left to 1, where several share one.
import { dress } from "./street.mjs";
import { shops, doors } from "./shops.mjs";

const WHITE = "#f3efe4", BLACK = "#24272b", GOLD = "#d9b45c", NAVY = "#26356f", RED = "#a4513d", STOCK = "#a88c60", SLATE = "#6f7580", TILE = "#7d5548", PAINT = "#e6e4de", BUFF = "#b3946c";
const G = { fruit: ["#d98a3a", "#8fa648", "#c94c3c", "#e6c04a"], tins: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441"], cakes: ["#d9a765", "#efe0c0", "#a8653c"], hair: ["#e9d9cf", "#c9a7a0", "#8f5fa0"], meat: ["#c94c3c", "#efe0d8", "#a83a34"], food: ["#d9a441", "#efe4c8", "#8f4a34"], gold: ["#d9b45c", "#efe4c8", "#8fa0ad"] };

/** Outlines that the map has as one, taken apart at the heights the scan has for them. The first is what is left of the old one.
 * All of it is from the photographs. The towers and the flats are drawn from the ground up, inside what they stand on. */
const MASSES = [
  { at: [980, 700], parts: [
    { p: [[1001.8, 709.9], [1002, 697.3], [994.8, 697.2], [995.8, 676.3], [967.8, 675.4], [967.9, 665.4], [943.2, 665.2], [943.7, 683.9], [943.6, 707.8], [966.9, 708.5]], h: 11.4, look: { wall: "#d9d8d2", style: "fins", flat: 1 } },
    { p: [[943.6, 697.2], [960.9, 697.4], [960.9, 675.2], [943.2, 675]], h: 39.6, look: { wall: BUFF, style: "strips", flat: 1 } },
    { p: [[943.3, 665.2], [940, 664.2], [925.3, 669.4], [931.2, 683.4], [943.7, 683.9]], h: 4.2, look: { wall: "#dedcd5", style: "fins", flat: 1 } },
  ] },
  { at: [810, 378], parts: [
    { p: [[798.5, 372.8], [821.4, 368.9], [821, 367.2], [843.3, 366.4], [845.1, 380.6], [801.5, 387.7]], h: 27.2, look: { wall: "#e4e4e0", style: "panels", flat: 1 } },
    { p: [[828.6, 383.2], [833.4, 382.4], [837.8, 385.5], [838.6, 390.2], [828.5, 391.8]], h: 32.4, look: { wall: "#8f8b80", style: "panels", flat: 1 } },
    { p: [[809.5, 379.5], [821.5, 377.6], [820.6, 373.2], [809, 375.2]], h: 31, look: { wall: "#8f8b80", style: "panels", flat: 1 } },
    { p: [[820.1, 361.8], [830.1, 359.8], [842.1, 358.4], [843.3, 366.4], [821, 367.2]], h: 4.4, look: { wall: "#6a655d", style: "plain", flat: 1, sign: "#3a3632" } },
    { p: [[826, 349], [835.1, 347.2], [836.1, 353.4], [827, 354.7]], h: 9.2, look: { wall: "#8f8b80", style: "plain", flat: 1 } },
  ] },
];

// The showroom stands before a hall with its gable to the road.
MASSES.push({ at: [930, 650], parts: [
  { p: [[927.7, 664.8], [958.2, 650.9], [949.8, 632.5], [944.8, 634.7], [938.2, 637.8], [931.4, 640.9], [919.2, 646.5]], h: 12.6, look: { wall: "#94805a", roof: "#4a4d52", style: "plain", gable: 1, eave: 8.6 } },
  { p: [[913.8, 648.9], [922.3, 667.3], [927.7, 664.8], [919.2, 646.5]], h: 8.2, s: [0] },
] });

const INN = [770.1, 309.8];
/** What the front of the inn has along the pavement: [what, metres from its left to the middle, width]. */
const BAYS = [["porch", 2.1, 2.8], ["window", 5.75, 2.9], ["window", 9.35, 2.9], ["window", 12.7, 2.4], ["door", 15.3, 1.4], ["window", 17.8, 2.2]];
export const LOOKS = [
  // --- the west side, from the north
  { at: [918.6, 755.7], known: "map", wall: "#8f9498", style: "store", flat: 1, eave: 6.4, sign: BLACK },
  // Rendered walls of different heights between square piers of brick with red bands, and boards in the windows.
  { at: [905.8, 692.9], known: "photo", wall: "#eceae4", style: "fitted", flat: 1, eave: 3.5, cope: "#eceae4",
    parapets: [[0, 4.3, 7.4, 4.45, 0.3], [8.4, 4.45, 14.6, 4.45], [15.6, 4.4, 21.4, 3.75, 0.3], [22.4, 3.9, 27.6, 3.9], [28.6, 3.9, 33.6, 3.9], [34.6, 4.3, 41, 4.3], [42, 3.9, 48, 3.9], [49, 3.75, 59.9, 4.4, 0.4]],
    piers: { at: [7.9, 15.1, 21.9, 28.1, 34.1, 41.5, 48.5], wide: 1, high: 4.85, on: "#a08c5e", bands: "#96493a", out: 0.32 },
    wins: [{ at: [11.5], wide: 6.1, from: 0.85, to: 2.75, lights: 4, behind: "#58b2d6" }, { at: [25, 31.1, 45], wide: 4.9, from: 0.85, to: 2.75, lights: 4, behind: "#6f8a5a" }].map((w) => ({ ...w, on: "#2f3a48", cill: 0, cross: 0 })),
    panels: [[0, 59.9, -0.4, 0.22, "#9a8152", 0.05], [8.4, 14.6, 2.78, 3.02, "#3a434c", 0.3], [22.4, 27.6, 2.78, 3.02, "#3a434c", 0.3], [28.6, 33.6, 2.78, 3.02, "#3a434c", 0.3], [42, 48, 2.78, 3.02, "#3a434c", 0.3], [7.16, 7.32, 0, 3.1, "#26292c", 0.14], [7.08, 7.4, 3.1, 3.38, "#26292c", 0.2], [21.06, 21.2, 0, 2.9, "#26292c", 0.14], [17, 18, 0, 2.1, "#565d62", 0.06], [48.9, 49.04, 0, 2.9, "#26292c", 0.14]] },
  { at: [895.2, 661.5], known: "map", wall: PAINT, style: "plain", flat: 1, sign: "#2f7f4a" },
  { at: [891.6, 652.9], known: "map", wall: RED, roof: SLATE, style: "band", sign: "#2b5fa8", stacks: 1 },
  { at: [888.5, 647.6], known: "map", wall: RED, roof: SLATE, style: "band", sign: "#e6c42a", stacks: 1 },
  { at: [881.7, 636.3], known: "old", wall: "#b0553c", style: "plain", flat: 1, sign: "#c8302a", cope: "#d8d2c4" },
  { at: [874.7, 625.1], known: "old", wall: "#b0553c", style: "plain", flat: 1, sign: "#c8302a", cope: "#d8d2c4" },
  { at: [871, 619.4], known: "old", wall: PAINT, style: "plain", flat: 1, sign: "#c8302a" },
  { at: [858.5, 600.6], known: "old", wall: RED, roof: TILE, style: "band", flat: 1, eave: 9.9, gablet: "shaped", sign: BLACK },
  { at: [855.7, 595], known: "old", wall: "#9c4a38", roof: TILE, style: "band", flat: 1, eave: 9.9, gablet: "shaped", sign: "#3a3f45" },
  { at: [852.9, 589.5], known: "old", wall: RED, roof: TILE, style: "band", flat: 1, eave: 9.9, gablet: "shaped", sign: "#2b4a94" },
  { at: [847, 579.2], known: "old", wall: "#eceae5", style: "plain", flat: 1, eave: 10.2, top: "#cfd4d4", sign: "#2b3f9c" },
  { at: [838.1, 564.7], known: "map", wall: "#c9b28c", style: "plain", flat: 1, eave: 12.8, top: "#8f989c", sign: "#5f6a6e" },
  { at: [834.2, 553.8], known: "map", wall: "#d8cdb8", style: "plain", flat: 1, eave: 14, top: "#8f989c", sign: "#5f6a6e" },
  { at: [828.8, 543.4], known: "map", wall: STOCK, roof: SLATE, style: "arch", sign: "#8f2a2a", stacks: 2 },
  { at: [824.9, 536.2], known: "map", wall: STOCK, roof: SLATE, style: "arch", sign: "#4f7a3a", stacks: 1 },
  { at: [819.3, 523.6], known: "map", wall: "#9d6a4e", style: "plain", flat: 1, sign: "#5f6a6e" },
  { at: [812.5, 508.5], known: "map", wall: "#b99a6a", roof: SLATE, style: "plain", sign: "#c8302a", stacks: 2 },
  { at: [807.7, 498.2], known: "map", wall: STOCK, roof: SLATE, style: "arch", sign: "#3a3f45", stacks: 2 },
  { at: [804.4, 490.9], known: "map", wall: PAINT, roof: SLATE, style: "plain", sign: "#2f6f8f", stacks: 1 },
  { at: [802.8, 486.9], known: "map", wall: PAINT, roof: TILE, style: "plain", sign: "#a83028" },
  { at: [800.4, 482], known: "map", wall: "#d9cdb4", roof: TILE, style: "plain", sign: "#31489c" },
  { at: [792.2, 466.3], known: "map", wall: RED, roof: SLATE, style: "plain", sign: "#3a3f45", stacks: 1 },
  { at: [790.2, 461.9], known: "map", wall: RED, roof: SLATE, style: "plain", sign: BLACK, stacks: 1 },
  { at: [787.4, 455.5], known: "map", wall: "#96604a", roof: SLATE, style: "plain", sign: "#8f8a80", stacks: 1 },
  { at: [784.8, 449.6], known: "old", wall: PAINT, style: "plain", flat: 1, sign: "#7a3f6a" },
  { at: [781.7, 441.5], known: "old", wall: PAINT, style: "plain", flat: 1, sign: "#2f7f4a" },
  { at: [778.5, 433.2], known: "old", wall: "#d8d0c0", style: "plain", flat: 1, sign: "#26508f" },
  { at: [775.9, 426.4], known: "old", wall: "#d8d0c0", style: "plain", flat: 1, sign: "#eceae6" },
  { at: [773.5, 419.4], known: "old", wall: "#c9bda6", style: "plain", flat: 1, sign: "#3f8f8a" },
  { at: [771.9, 415], known: "old", wall: "#c9bda6", style: "plain", flat: 1, sign: "#a83028" },
  { at: [769.3, 408.5], known: "old", wall: RED, roof: "#7a7068", style: "band", gablet: 1, sign: "#c22a7c", stacks: 1 },
  { at: [766.9, 402.1], known: "old", wall: RED, roof: "#7a7068", style: "band", gablet: 1, sign: "#2b5fa8", stacks: 1 },
  { at: [765.1, 397.4], known: "old", wall: RED, roof: "#7a7068", style: "band", gablet: 1, sign: "#2f8a44", stacks: 1 },
  { at: [763.5, 392.7], known: "old", wall: RED, roof: "#7a7068", style: "band", gablet: 1, sign: "#2b4a94", stacks: 1 },
  { at: [762.1, 388.8], known: "old", wall: RED, roof: "#7a7068", style: "band", gablet: 1, sign: "#e6c42a", stacks: 1 },
  { at: [758, 376.9], known: "old", wall: "#8f7452", roof: SLATE, style: "plain", sign: "#c8302a", stacks: 1 },
  { at: [756.6, 371.3], known: "old", wall: "#8f7452", roof: SLATE, style: "plain", sign: "#33383d", stacks: 1 },
  { at: [755, 365.5], known: "old", wall: "#8f7452", roof: SLATE, style: "plain", sign: "#2f5aa8", stacks: 1 },
  { at: [752.7, 356.4], known: "old", wall: "#e9dfc6", style: "plain", flat: 1, sign: "#e9dfc6", cope: "#f3ecd8" },

  // --- the east side, from the north
  ...[[960.9, 805.2], [959.9, 796.3], [959.3, 789.1], [958.4, 779.9], [957.7, 772.8], [956.2, 763.1], [955.5, 756]].map((at, i) => ({ at, known: "photo", wall: i % 2 ? "#99604a" : "#a56a50", roof: SLATE, style: "plain", eave: 6.7, bays: [i % 2 ? 0.27 : 0.73], stacks: 1 })),
  { at: [953.4, 741.8], known: "map", wall: BUFF, style: "plain", flat: 1, sign: "#5f6a6e" },
  // A showroom of the thirties: bays between flat pillars, windows in many lights, and dark piers under a long brown board.
  { at: [919.4, 657.5], known: "photo", wall: "#e6e4de", style: "fitted", flat: 1, eave: 7.9, cope: "#d6d4cc",
    wins: [0, 1, 2, 3, 4].map((i) => ({ at: [2.3 + i * 4.06], wide: 2.8, from: 5, to: 6.55, lights: 4, on: "#d9dcdc", cross: 0.7 })),
    panels: [...[0, 1, 2, 3, 4].flatMap((i) => [[4.06 * i + 4.06 - 0.32, 4.06 * i + 4.06 + 0.24, 4.05, 7.15, "#f1efe9", 0.14], [4.06 * i + 4.06 - 0.42, 4.06 * i + 4.06 + 0.34, 7.0, 7.2, "#dcdad2", 0.2]]), [0, 20.3, 7.2, 7.34, "#cfcdc4", 0.24]] },
  { at: [912.8, 642.4], known: "photo", wall: "#5d4338", style: "fitted", flat: 1, eave: 8.75, cope: "#3f3a38", wins: [[4, 5.5], [6.25, 7.7]].map(([from, to]) => ({ at: [0, 1, 2, 3].flatMap((i) => [0.98 + 3.2 * i, 2.42 + 3.2 * i]), wide: 1.05, from, to, behind: "#a9bccb" })), panels: [3.82, 5.6, 7.8].map((h) => [0, 12.9, h, h + 0.24, "#6f4b3c", 0.03]) },
  { at: [909.3, 633.9], known: "photo", wall: "#e9e6dc", roof: "#4d4f45", style: "fitted", flat: 1, brow: [3.6, 1.7], eave: 5.9, wins: [{ at: [1.8, 2.75, 5], wide: 0.68, from: 4.15, to: 5.15, arch: 1, on: "#5f6468" }] },
  { at: [906.8, 628.3], known: "photo", wall: "#e9e7e2", roof: SLATE, style: "fitted", flat: 1, brow: [3.6, 1.4], eave: 5.9, wins: [{ at: [0.6], wide: 0.6, from: 4.2, to: 5.4 }, { at: [3.1, 4.1], wide: 0.8, from: 4.2, to: 5.5 }] },
  { at: [901.7, 617.8], known: "photo", wall: "#e6e8ec", style: "fitted", flat: 1, eave: 7.6, wins: [{ at: [0.75], wide: 0.9, from: 4.3, to: 5.4 }, { at: [3.6, 5.4, 8.7, 10.5, 14.4], wide: 1.1, from: 4.6, to: 6.2, behind: "#8794a0" }], panels: [[2.1, 2.28, 3.7, 7.6, "#d3d6dc", 0.1], [0, 16.9, 3.72, 3.9, "#cfd1d6", 0.16]] },
  { at: [893, 592.3], known: "photo", wall: "#c6c7c4", roof: "#4a4d52", style: "fitted", flat: 1, brow: [4, 2.1], eave: 6.4, wins: [{ at: [2.3, 6.7], wide: 2.6, from: 4.35, to: 6, lights: 4, cross: 0.7 }] },
  { at: [890.3, 585.1], known: "photo", wall: "#dcdad4", roof: "#4a4d52", style: "fitted", flat: 1, brow: [4, 2], eave: 6.4, wins: [{ at: [3.1], wide: 5.6, from: 4.35, to: 5.9, lights: 7, cross: 0.72 }] },
  { at: [888.1, 579.5], known: "photo", wall: "#efeeea", roof: "#4a4d52", style: "fitted", flat: 1, brow: [4, 2], eave: 6.3, stacks: 1, wins: [{ at: [1.15], wide: 1.3, from: 4.35, to: 5.7, lights: 3, cross: 0.7 }, { at: [3.9], wide: 1.6, from: 4.25, to: 5.7, lights: 3, cross: 0.7 }] },
  { at: [884.3, 570], known: "photo", wall: "#b8926a", style: "fitted", flat: 1, eave: 10, top: "#3a3e42", cope: "#8f7452",
    panels: [[0.9, 3.4], [5.1, 6.7], [8.7, 10.3], [11.9, 14.3]].map(([a, d]) => [a, d, 3.9, 9.35, "#a8a03c", 0.03]).concat([[0.2, 14.7, 10.4, 11.15, "#a9bcc0", 0.02], [0.2, 14.7, 11.15, 11.21, "#5a6266", 0.03]]),
    wins: [{ at: [2.15, 13.1], wide: 1.9, from: 4.05, to: 6.1, lights: 2, cross: 0, on: "#3a3e42", cill: 0, rail: 1 }, { at: [2.15, 13.1], wide: 1.9, from: 7, to: 9.1, lights: 2, cross: 0, on: "#3a3e42", cill: 0, rail: 1 }, { at: [5.9, 9.5], wide: 1.1, from: 4.7, to: 6, on: "#3a3e42", cross: 0 }, { at: [5.9, 9.5], wide: 1.1, from: 7.5, to: 8.8, on: "#3a3e42", cross: 0 }] },
  { at: [879.8, 558.6], known: "photo", wall: "#b5a582", style: "fitted", flat: 1, eave: 9.4, top: "#6a4e3c", cope: "#3a3e42", panels: [[0.8, 2.9, 3.9, 9, "#93855f", 0.02]], wins: [{ at: [1.85], wide: 1.5, from: 4.1, to: 6, lights: 2, cross: 0, on: "#3a3e42", cill: 0, rail: 1 }, { at: [1.85], wide: 1.5, from: 6.9, to: 8.7, lights: 2, cross: 0, on: "#3a3e42", cill: 0, rail: 1 }, { at: [5.3, 7.8], wide: 1.6, from: 4.5, to: 5.9, lights: 2, cross: 0 }, { at: [5.3, 7.8], wide: 1.6, from: 7.1, to: 8.5, lights: 2, cross: 0 }] },
  { at: [871.5, 540.9], known: "photo", wall: "#97764a", style: "plain", flat: 1, top: "#565b60", sign: "#2f7f4a", cope: "#6a5a44" },
  { at: [862.3, 522], known: "map", wall: PAINT, roof: TILE, style: "plain", sign: "#2f8a44" },
  { at: [856.1, 509], known: "old", wall: "#a9593f", roof: TILE, style: "plain", eave: 5.9, sign: NAVY, stacks: 2 },
  { at: [853.2, 501.4], known: "map", wall: PAINT, roof: SLATE, style: "plain", sign: "#a83028" },
  { at: [851.9, 497.7], known: "map", wall: "#e9e0cc", roof: SLATE, style: "plain", sign: "#c8302a", stacks: 1 },
  { at: [850.7, 493.9], known: "map", wall: PAINT, roof: SLATE, style: "plain", sign: "#5f6a6e" },
  // The parade behind the benches, by the corner of Ringstead Road, and the flats behind its end.
  { at: [851.8, 418.4], known: "old", wall: "#e6dfcd", style: "plain", flat: 1, sign: "#4b4f52" },
  { at: [845.2, 474.5], known: "old", wall: "#a4513d", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#3f8f5a", stacks: 1 },
  { at: [843.5, 469.8], known: "old", wall: "#9c4a38", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#3a3f45", stacks: 1 },
  { at: [841.2, 463.7], known: "old", wall: "#a4513d", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#2f7f4a", stacks: 1 },
  { at: [839, 457.7], known: "old", wall: "#9c4a38", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#2f5aa8", stacks: 1 },
  { at: [837.3, 453.3], known: "old", wall: "#a4513d", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#3e5139", stacks: 1 },
  { at: [835.6, 448.8], known: "old", wall: "#9c4a38", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#7a3f6a", stacks: 1 },
  { at: [833.7, 443.8], known: "old", wall: "#a4513d", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#24272b", stacks: 1 },
  { at: [831.7, 438.8], known: "old", wall: "#9c4a38", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#c8302a", stacks: 1 },
  { at: [829.9, 434.1], known: "old", wall: "#a4513d", flank: "#8a6a4c", roof: TILE, style: "band", eave: 9.7, gablet: "shaped", sign: "#5a3a8a", stacks: 1 },
  { at: [827.6, 426.1], known: "old", wall: PAINT, flank: "#b0553c", roof: SLATE, style: "plain", eave: 6.6, sign: "#8f2a4a", stacks: 2 },
  { at: [860.5, 471.9], known: "map", wall: RED, roof: SLATE, style: "arch", sign: "#d9a441", stacks: 1 },
  { at: [865.4, 471.4], known: "map", wall: RED, roof: SLATE, style: "arch", sign: "#8f2a2a" },
  { at: [870.3, 470.8], known: "map", wall: RED, roof: SLATE, style: "arch", sign: "#33383d", stacks: 1 },
  // Beyond the cat: a row in red brick, and an inn in cream and gold with a spire.
  ...[[794.6, 368.8, "#eceae6"], [791.6, 363.4, "#5f6a6e"], [789.2, 359.1, "#3a3f45"], [786.7, 354.3, "#c22a7c"], [784.3, 349.1, "#5f6a6e"], [781.6, 343.2, "#d9cda8"], [778.8, 337.3, "#3a3f45"], [775.6, 327.6, "#d9cda8"]].map(([x, y, sign], i) => ({ at: [x, y], known: "old", wall: i % 2 ? "#8f4634" : RED, roof: TILE, style: "band", flat: 1, eave: 9.8, gablet: i % 2 ? "shaped" : 1, sign })),
  { at: [773.6, 322.1], known: "map", wall: RED, style: "plain", flat: 1, eave: 9.8, sign: "#5f6a6e" },
  { at: INN, known: "map", wall: "#e9e8e2", style: "fitted", flat: 1, eave: 9.7, sign: "#24272b", cope: "#8f959b" },
];

export const SHOPS = [
  // --- the west side, from the north
  { at: [918.6, 755.7], trade: "car repair", known: "map", boards: [{ u: 0.5, up: 4.7, wide: 11, high: 1.2, on: BLACK, says: [["HALFWORDS", WHITE], ["AUTOCENTRE", "#e8762a"]] }] },
  { at: [905.8, 692.9], trade: "supermarket", known: "photo", boards: [{ u: 0.19, up: 3.75, wide: 1.15, high: 1.2, on: NAVY, says: [["ALDER", WHITE]], border: "#e8a22a", lit: 1 }, { u: 0.63, up: 3.72, wide: 2.3, high: 0.8, on: NAVY, says: [["ALDER", WHITE]], border: "#e8a22a", lit: 1 }] },
  { at: [905.8, 692.9], part: [0.578, 0.684], trade: "supermarket", known: "photo", top: 3.2, sign: { on: "#3a434c", says: [], tall: 0.3 }, front: "#2f3a48", open: "glass", panes: 5, door: 2, sill: 0.15, goods: G.fruit, awning: { on: "#4a545e", reach: 1.5 } },
  { at: [895.2, 661.5], trade: "convenience", known: "map", sign: { on: "#2f7f4a", says: [["RETRO'S LOCAL", WHITE]] }, strip: { on: "#e6c42a", says: [["OFF LICENCE  GROCERIES  NEWS", BLACK]] }, front: "#2f5f42", open: "glass", panes: 4, door: 2, sill: 0.4, goods: G.tins, awning: { on: "#2f7f4a" } },
  { at: [891.6, 652.9], trade: "pawnbroker", known: "map", sign: { on: "#2b5fa8", says: [["A&T", "#f0c23a", 1.2], ["PAWNBROKERS", WHITE]] }, front: "#26508f", open: "glass", panes: 3, door: 1, sill: 0.8, goods: G.gold },
  { at: [888.5, 647.6], trade: "photographs", known: "map", sign: { on: "#e6c42a", says: [["PHOTO CENTRE", "#c8302a", 1.1]] }, front: "#e9e4d6", open: "glass", panes: 4, door: 2, sill: 0.5, goods: ["#3f7fc4", "#e9e4d6", "#d94a3a"] },
  { at: [881.7, 636.3], trade: "carpets", known: "old", sign: { on: "#c8302a", says: [["BORODIN'S CARPET WAREHOUSE", WHITE, 1.15]] }, front: "#e9e4d6", open: "glass", panes: 11, door: 5, sill: 0.25, goods: ["#8f4a34", "#c9a35c", "#5f6a6e", "#7a2f34"], boards: [{ u: 0.22, up: 1.6, wide: 2.4, high: 0.8, on: "#c8302a", says: [["SALE", WHITE]] }] },
  { at: [874.7, 625.1], part: [0, 0.5], trade: "restaurant", known: "map", sign: { on: BLACK, says: [["COMET 86", "#c9a7e0", 1.1]], lit: 1 }, front: "#2b2630", open: "glass", panes: 2, door: 1, sill: 0.5, goods: G.food },
  { at: [874.7, 625.1], part: [0.5, 1], trade: "hair", known: "map", sign: { on: "#7a3f6a", says: [["SUNMISOLA", WHITE]], sub: [["HAIR & BEAUTY", WHITE]] }, front: "#6a355c", open: "glass", panes: 2, door: 0, sill: 0.5, goods: G.hair },
  { at: [871, 619.4], trade: "beds", known: "map", sign: { on: "#26508f", says: [["OK BEDS", WHITE, 1.2]] }, front: WHITE, open: "glass", panes: 4, door: 2, sill: 0.25, goods: ["#e9e4d6", "#8fa0ad", "#cfd8d2"], boards: [{ u: 0.72, up: 2.5, wide: 1.9, high: 0.5, on: "#e6c42a", says: [["MATTRESSES", BLACK]] }] },
  { at: [858.5, 600.6], trade: "chicken", known: "map", enter: "chicken", trim: "#7a4a30", sign: { on: "#1f2122", says: [["FERDINAND'S", WHITE, 1.15]], lit: 1 }, front: "#2b2622", timber: "#7a4a30", open: "glass", panes: 4, door: 1, sill: 0.4, counter: ["#c8302a", "#d9a441", "#4a3426"] },
  { at: [852.9, 589.5], trade: "bookmaker", known: "map", sign: { on: "#2b4ab0", says: [["CORRAL", WHITE, 1.2]], lit: 1 }, front: "#26408f", open: "glass", panes: 4, door: 3, sill: 0.5, blinds: "#5f8fd0" },
  { at: [847, 579.2], trade: "pound shop", known: "old", sign: { on: "#2b3f9c", says: [["POUNDSTRAND", WHITE, 1.2]], lit: 1, tall: 0.95 }, front: "#26356f", open: "glass", panes: 10, door: 5, sill: 0.2, goods: ["#e6c42a", "#c94c3c", "#3f7fc4", "#e9e4d6"], boards: [{ u: 0.9, up: 3.22, wide: 1, high: 0.8, on: "#e6c42a", says: [["99", "#2b3f9c", 1.4]] }] },
  { at: [828.8, 543.4], trade: "noodles", known: "map", sign: { on: "#8f2a2a", says: [["TAI TWO MEIN", "#f0c86a", 1.15]] }, strip: { on: "#2b2622", says: [["NOODLES  RICE  TAKE AWAY", WHITE]] }, front: "#6a2424", open: "glass", panes: 6, door: 3, sill: 0.5, goods: G.food },
  { at: [824.9, 536.2], trade: "greengrocer", known: "map", sign: { on: "#4f7a3a", says: [["TWO POT ORGANIC", WHITE]] }, front: "#3e5f30", open: "glass", panes: 3, door: 2, sill: 0.4, goods: G.fruit, awning: { on: "#4f7a3a", says: [["FRUIT  VEG  WHOLEFOODS", WHITE]] } },
  { at: [819.3, 523.6], part: [0, 0.33], trade: "vacant", known: "map", sign: { on: "#8f8a80", says: [] }, front: "#6a6f74", open: "shutter", metal: "#9aa09e" },
  { at: [819.3, 523.6], part: [0.33, 0.67], trade: "vacant", known: "map", sign: { on: "#5f6a6e", says: [] }, front: "#5f6a6e", open: "glass", panes: 4, door: 2, sill: 0.4, blinds: "#d8d6cc" },
  { at: [819.3, 523.6], part: [0.67, 1], trade: "vacant", known: "map", sign: { on: "#7a7468", says: [] }, front: "#6a6f74", open: "shutter", metal: "#8f9a94" },
  { at: [812.5, 508.5], trade: "housewares", known: "map", sign: { on: "#c8302a", says: [["SUPERIOR HOUSEWARES", WHITE]] }, front: "#a83028", open: "glass", panes: 6, door: 3, sill: 0.25, goods: ["#3f7fc4", "#e9e4d6", "#c94c3c", "#8fa648"], awning: { on: "#c8302a", says: [["POTS  PANS  BUCKETS  BROOMS  KEYS CUT", WHITE]] } },
  { at: [802.8, 486.9], trade: "butcher", known: "map", sign: { on: "#a83028", says: [["K&J BUTCHERS", WHITE]] }, front: WHITE, open: "glass", panes: 3, door: 0, sill: 0.6, goods: G.meat, awning: { on: "#a83028" } },
  { at: [790.2, 461.9], trade: "pawnbroker", known: "map", sign: { on: BLACK, says: [["GATHERERS GOLD", GOLD]], serif: 1 }, front: "#2d2b28", open: "glass", panes: 3, door: 2, sill: 0.8, goods: G.gold },
  { at: [787.4, 455.5], trade: "vacant", known: "map", sign: { on: "#8f8a80", says: [] }, front: "#6a6f74", open: "shutter", metal: "#8f9a94" },
  { at: [781.7, 441.5], part: [0, 0.5], trade: "optician", known: "map", sign: { on: "#2f7f4a", says: [["SPECKEEPERS", WHITE, 1.15]], lit: 1 }, front: WHITE, open: "glass", panes: 4, door: 1, sill: 0.3, goods: ["#e9e4d6", "#8fb8a0", "#cfd8d2"] },
  { at: [781.7, 441.5], part: [0.5, 1], trade: "bookmaker", known: "map", sign: { on: "#7a2438", says: [["JENKINS", WHITE, 1.15], ["BET", "#f0c23a", 1.15]] }, front: "#5f1d2c", open: "glass", panes: 4, door: 2, sill: 0.5, blinds: "#c9a7a0" },
  { at: [778.5, 433.2], trade: "bakery", known: "map", sign: { on: "#26508f", says: [["CLEGGS", WHITE, 1.2]], lit: 1 }, front: "#26508f", open: "glass", panes: 3, door: 0, sill: 0.35, goods: G.cakes },
  { at: [775.9, 426.4], trade: "chemist", known: "map", sign: { on: "#eceae6", says: [["SUPERSNUG", "#d42a7c", 1.2]], lit: 1 }, front: "#eceae6", open: "glass", panes: 6, door: 3, sill: 0.2, goods: ["#d42a7c", "#e9e4d6", "#3f8f8a", "#8f5fa0"] },
  { at: [769.3, 408.5], trade: "beauty", known: "map", sign: { on: "#c22a7c", says: [["DEUCE HAIR & BEAUTY", WHITE]] }, front: "#2b2630", open: "glass", panes: 5, door: 2, sill: 0.3, goods: G.hair },
  { at: [766.9, 402.1], trade: "phones", known: "map", sign: { on: "#2b5fa8", says: [["FONEHUT", WHITE, 1.15]] }, front: "#26508f", open: "glass", panes: 3, door: 1, sill: 0.4, goods: ["#3f7fc4", "#e9e4d6", "#d94a3a"] },
  { at: [765.1, 397.4], trade: "sandwiches", known: "map", sign: { on: "#2f8a44", says: [["SUB", "#f4cf3a"], ["AWAY", WHITE]], lit: 1 }, front: "#2f6f42", open: "glass", panes: 3, door: 2, sill: 0.5, goods: ["#6fb84f", "#e8c23a", "#c94c3c"] },
  { at: [763.5, 392.7], trade: "newsagent", known: "map", sign: { on: "#2b4a94", says: [["CATFORD DIRECT", WHITE]] }, strip: { on: "#c8302a", says: [["NEWS  TRAVEL CARDS", WHITE]] }, front: "#26408f", open: "glass", panes: 3, door: 1, sill: 0.4, goods: G.tins },
  { at: [762.1, 388.8], trade: "pawnbroker", known: "map", sign: { on: "#e6c42a", says: [["DASH CASH", BLACK]] }, front: "#33383d", open: "glass", panes: 2, door: 1, sill: 0.7, goods: G.gold },
  { at: [758, 376.9], trade: "fried chicken", known: "old", enter: "chicken", sign: { on: "#c8302a", says: [["CFK", WHITE, 1.2]], lit: 1 }, front: "#c8302a", open: "glass", panes: 3, door: 1, sill: 0.4, counter: ["#e9e4d6", "#c8302a", "#e8b23a"] },
  { at: [756.6, 371.3], trade: "barber", known: "map", sign: { on: "#33383d", says: [["BURSA BARBERS", WHITE]] }, front: "#2b3036", open: "glass", panes: 3, door: 2, sill: 0.45, goods: ["#e9e4d6", "#c94c3c", "#3f6fa8"] },

  // --- the east side, from the north
  { at: [957.8, 824.3], trade: "funeral directors", known: "photo", top: 4.4, sign: { on: "#4a5054", says: [], tall: 1.35 }, front: "#4a5054", open: "glass", panes: 4, door: 0, sill: 0.35, blinds: "#a9b4b6", boards: [{ u: 0.145, up: 1.2, wide: 0.92, high: 2.2, on: "#26356f" }] },
  { at: [919.4, 657.5], trade: "furniture", known: "photo", top: 4, sign: { on: "#4a2f26", says: [["FURNITURE", WHITE, 0.6], ["KISMET", WHITE, 1.15], ["MATTRESS", WHITE, 0.6]], lit: 1, tall: 1.05, border: "#e6c42a" }, front: "#4a5560", open: "glass", panes: 5, door: 2, sill: 0.35, goods: ["#c9c4bc", "#8f8a80", "#a8503c", "#d9c9a8", "#5f7a5a"], boards: [0, 1, 2, 3, 4, 5].map((i) => ({ u: (0.5 + i * 3.86) / 20.3, up: 1.4, wide: 1, high: 3.1, on: "#46525e" })) },
  { at: [912.8, 642.4], part: [0, 0.41], trade: "dry cleaners", known: "photo", sign: { on: "#2f8a5a", says: [["HDSC", WHITE, 1.2]], serif: 1, tall: 0.62 }, strip: { on: "#46b866", tall: 0.42, says: [["QUALITY DRY CLEANING", WHITE]] }, front: "#e6e8ea", open: "glass", panes: 4, door: 2, sill: 0.5, shelves: 2, goods: ["#e9e4d6", "#8fa0ad", "#c9a7a0", "#5f6a6e"] },
  { at: [912.8, 642.4], part: [0.41, 0.735], trade: "restaurant", known: "photo", glow: "#ffc890", sign: { on: "#33383d", says: [["PLUCKY BEE", "#e6bc4a", 1.15]], sub: [["AFRICAN CUISINE", "#e6bc4a"]], lit: 1, tall: 0.95 }, front: "#33383d", open: "glass", panes: 3, door: 2, sill: 0.35, blinds: "#4a4a4a", boards: [{ u: 0.12, up: 2.1, wide: 0.6, high: 0.3, on: "#24272b", says: [["OPEN", "#6f8aff"]], lit: 1 }, { u: 0.22, up: 0.98, wide: 1.1, high: 0.95, on: "#3a3230", food: ["wings", "chips", "burger", "pizza"], across: 2, lit: 1 }, { u: 0.52, up: 1.1, wide: 0.9, high: 1.1, on: "#3a3230", food: ["pizza", "wings"], across: 1, lit: 1 }] },
  { at: [912.8, 642.4], part: [0.735, 1], trade: "phones", known: "photo", sign: { on: "#a9cbe6", says: [["EGLISE MATIN CLAIR", "#26508f"]], sub: [["CHURCH UPSTAIRS  ALL WELCOME", "#26508f"]], tall: 0.95 }, strip: { on: "#3f8fd0", tall: 0.4, says: [["CALL SPOT", WHITE], ["MOBILE & ACCESSORIES", WHITE, 0.7]] }, front: "#4a5054", open: "glass", panes: 3, door: 1, sill: 0.2, shelves: 4, goods: ["#3f7fc4", "#e9e4d6", "#d94a3a", "#2b3036", "#e6c42a"], boards: [{ u: 0.83, up: 1.15, wide: 0.98, high: 2.3, on: "#8d9294" }, ...[0.35, 0.7, 1.05, 1.4, 1.75, 2.1].map((up) => ({ u: 0.83, up, wide: 0.98, high: 0.03, on: "#6f7678", out: 0.2 }))] },
  { at: [909.3, 633.9], trade: "chicken", known: "photo", enter: "chicken", glow: "#ffcf9a", sign: { on: "#d0282e", says: [["CLUCK", WHITE], ["CHICKEN", WHITE]], cock: 0.34, sub: [["CATFORD", WHITE]], lit: 1, tall: 1.1 }, strip: { on: "#7a1f22", tall: 0.26, says: [["BEST FOOD SHOP FOR YARDS AROUND", "#f0c23a"]] }, front: "#c8282e", open: "glass", panes: 4, door: 1, sill: 0.45, counter: ["#c8302a", "#f0c23a", "#26292c"], boards: [
    { u: 0.155, up: 1.35, wide: 0.72, high: 0.95, on: "#f4e02c", says: [["LOOK", "#c8302a"]], sub: [["INSIDE", "#c8302a"]], lit: 1 }, { u: 0.63, up: 2.02, wide: 0.72, high: 0.3, on: BLACK, says: [["OPEN", "#ff7a5a"]], lit: 1 }, { u: 0.63, up: 0.95, wide: 1.05, high: 0.7, on: WHITE, food: ["burger", "wings", "chips", "cup", "pizza", "burger"], across: 3, lit: 1 }, { u: 0.87, up: 1.35, wide: 0.7, high: 1.6, on: WHITE, food: ["wings", "burger", "chips"], across: 1, lit: 1 }] },
  { at: [906.8, 628.3], part: [0.25, 1], trade: "money and haircuts", known: "photo", sign: { on: "#7fb2de", says: [], tall: 0.85 }, strip: { on: "#c8302a", says: [["SPLENDOUR BARBERS", WHITE]] }, front: "#2f78c8", open: "glass", panes: 4, door: 1, sill: 0.35, goods: ["#c8302a", "#e9e4d6", "#2b3036"], boards: [{ u: 0.26, up: 3.25, wide: 2.3, high: 0.8, on: "#8fbce6", says: [["FAB BUSINESS SERVICES", "#26508f"]], sub: [["COPIES  TICKETS  FORMS", "#26508f"]] }, { u: 0.75, up: 3.25, wide: 2.3, high: 0.8, on: "#eadb2c", says: [["JB MONEY", "#26409f", 1.25]] }, { u: 0.14, up: 1.3, wide: 0.7, high: 0.9, on: "#c8302a" }] },
  { at: [901.7, 617.8], part: [0, 0.55], trade: "restaurant", known: "photo", front: "#6a352a", open: "arches", arches: [[1.1, 1.1, 2.4, 0], [3, 1.35, 2.75, 1], [5.1, 1.3, 2.55, 0], [7.4, 1.3, 2.55, 0]], boards: [{ u: 0.11, up: 3.25, wide: 1.5, high: 0.7, on: "#dfe6ea", says: [["EASTERN KING", "#26508f"]], sub: [["RESTAURANT", "#c8302a"]] }, { u: 0.45, up: 1.45, wide: 0.32, high: 1.2, on: WHITE }] },
  { at: [901.7, 617.8], part: [0.55, 1], trade: "tacos", known: "map", sign: { on: BLACK, says: [["ORAN TACOS", "#b4e89a", 1.25]], lit: 1 }, front: "#24272b", open: "glass", panes: 5, door: 2, sill: 0.4, goods: ["#6fbf5a", "#e8b23a", "#c94c3c"], awning: { on: "#2f3337" } },
  { at: [893, 592.3], trade: "estate agent", known: "photo", glow: "#e6ecff", sign: { on: "#26345c", says: [["ROBERTSON", WHITE], ["JAMESON", WHITE]], tight: 1, lit: 1, slant: 0.12, tall: 0.95 }, front: "#26345c", open: "glass", panes: 5, door: 3, sill: 0.4, shelves: 4, goods: ["#e9e4d6", "#8fa0ad", "#c94c3c", "#9fb48a"], boards: [{ u: 0.93, up: 3.28, wide: 0.5, high: 0.4, on: "#e6c42a" }] },
  { at: [890.3, 585.1], trade: "vacant", known: "photo", top: 4, sign: { on: "#26304f", says: [], tall: 1.2 }, front: "#26304f", entry: { wide: 1.35, on: "#e4e6e6", door: "#f3f4f2" }, open: "glass", panes: 4, door: 9, sill: 0.3, blinds: "#3a3f48", boards: [
    { u: 0.34, up: 1.8, wide: 0.95, high: 0.85, on: "#eadb2c", says: [["DAMP SOCKS", "#c22a7c"]], sub: [["LIVE SATURDAY", BLACK]] }, { u: 0.34, up: 0.85, wide: 0.95, high: 0.95, on: "#eadb2c", says: [["FOUR BANDS", BLACK]], sub: [["AND A RAFFLE", "#c22a7c"]] }, { u: 0.5, up: 1.35, wide: 0.9, high: 1.5, on: "#e87a8a", says: [["THE LATE TRAM", BLACK]], sub: [["ON THE GREEN", BLACK]] }, { u: 0.66, up: 1.35, wide: 0.95, high: 1.9, on: "#7a2f2a", says: [["LAUGHTER", "#f0c23a"]], sub: [["EVERY TUESDAY", WHITE]] }, { u: 0.87, up: 1.9, wide: 1.2, high: 0.8, on: "#8a5a3c", says: [["TWO TUBAS", "#efe5cd"]] }, { u: 0.81, up: 1, wide: 0.6, high: 0.85, on: "#4f8a5a", says: [["LOST CAT", WHITE]], sub: [["FOUND", WHITE]] }, { u: 0.92, up: 1, wide: 0.6, high: 0.85, on: "#a8623c" }] },
  { at: [888.1, 579.5], trade: "food centre", known: "photo", enter: 1, glow: "#ffe4b4", top: 4, sign: { on: "#1f2224", says: [["RUSHEY FOOD CENTRE", WHITE, 1.05]], sub: [["OPEN ALL NIGHT", "#f0c23a"]], badge: "24", serif: 1, lit: 1, tall: 0.95 }, front: "#24272b", open: "glass", panes: 5, door: 2, sill: 0.1, shelves: 5, goods: [...G.fruit, ...G.tins] },
  { at: [884.3, 570], part: [0.02, 0.25], trade: "off licence", known: "photo", sign: { on: BLACK, says: [["CORNER OF CATFORD", WHITE]], tall: 0.5 }, front: "#565b5e", open: "shutter", metal: "#a9adab" },
  { at: [884.3, 570], part: [0.26, 0.69], trade: "flats", known: "photo", front: "#b5ab3a", top: 3.9, open: "wall", door: 0.55, timber: "#3a3e42", boards: [{ u: 0.55, up: 2.95, wide: 1.25, high: 0.75, on: "#3a3e42", says: [["THE HEIFERS", "#d9d6c4"]], sub: [["FLATS", "#d9d6c4"]] }] },
  { at: [884.3, 570], part: [0.7, 1], trade: "second-hand goods", known: "photo", glow: "#dfe8ff", top: 4, sign: { on: "#4a3fa0", says: [["CASH", WHITE, 1.2], ["BOOSTERS", "#7fd08a", 1.1]], lit: 1, tall: 1.4 }, front: "#24272b", open: "glass", panes: 4, door: 1, sill: 0.2, shelves: 5, goods: ["#3f7fc4", "#e9e4d6", "#2b3036", "#8fa0ad", "#d94a3a"] },
  { at: [879.8, 558.6], trade: "desserts", known: "photo", glow: "#ffb8d0", sign: { on: "#241f24", says: [["CASPIAN'S", "#f0b0c8", 1.2]], sub: [["DESSERTS", WHITE]], lit: 1, border: "#e8508a", tall: 0.85 }, front: "#33262f", open: "glass", panes: 5, door: 2, sill: 0.35, blinds: "#4a3f48", boards: [{ u: 0.2, up: 1.4, wide: 1.1, high: 0.5, on: "#33262f", says: [["OPEN", "#f07aa8"]], lit: 1 }] },
  { at: [871.5, 540.9], part: [0, 0.46], trade: "supermarket", known: "map", sign: { on: "#2f7f4a", says: [["KORUNA", "#f4cf3a", 1.2], ["SUPERMARKET", WHITE]] }, front: "#2f6f42", open: "glass", panes: 8, door: 4, sill: 0.3, goods: G.fruit, awning: { on: "#2f7f4a", says: [["POLISH  LITHUANIAN  ROMANIAN  BULGARIAN", WHITE]] } },
  { at: [871.5, 540.9], part: [0.46, 0.74], trade: "halal food", known: "map", sign: { on: "#c8302a", says: [["RAJAH'S", "#f4cf3a", 1.2], ["HALAL FOOD", WHITE]] }, front: "#c8302a", open: "glass", panes: 5, door: 2, sill: 0.5, goods: ["#e8b23a", "#6fb84f", "#c94c3c"] },
  { at: [871.5, 540.9], part: [0.74, 1], trade: "vacant", known: "map", sign: { on: "#8f8a80", says: [] }, front: "#6a6f74", open: "shutter", metal: "#9aa09e" },
  { at: [862.3, 522], part: [0, 0.6], trade: "groceries", known: "map", sign: { on: "#2f8a44", says: [["BRAZILIAN GROCERY & BUTCHER", "#f4cf3a"]] }, front: "#26508f", open: "glass", panes: 5, door: 2, sill: 0.4, goods: G.fruit, awning: { on: "#2f8a44" } },
  { at: [862.3, 522], part: [0.6, 1], trade: "vacant", known: "map", sign: { on: "#d8d2c4", says: [] }, front: "#8f8a80", open: "shutter", metal: "#8f9a94" },
  { at: [853.2, 501.4], trade: "convenience", known: "map", sign: { on: "#a83028", says: [["KAAVI", WHITE, 1.2]] }, strip: { on: "#e6c42a", says: [["FOOD & WINE", BLACK]] }, front: "#8f2a24", open: "glass", panes: 3, door: 1, sill: 0.4, goods: G.tins },
  { at: [851.9, 497.7], trade: "kebabs", known: "map", sign: { on: "#c8302a", says: [["THE CHARCOAL KEBAB HOUSE", WHITE]] }, front: "#a83028", open: "glass", panes: 3, door: 2, sill: 0.6, goods: G.food },
  { at: [856.1, 509], trade: "vacant", known: "old", sign: { on: NAVY, says: [], tall: 0.95 }, front: "#26356f", open: "glass", panes: 6, door: 4, sill: 0.8, blinds: "#8f989c" },
  // The parade behind the benches.
  { at: [841.2, 463.7], trade: "restaurant", known: "map", sign: { on: "#2f5f42", says: [["LA FOCACCIA", WHITE, 1.15]], serif: 1 }, front: "#2f5f42", open: "glass", panes: 4, door: 2, sill: 0.45, goods: G.food, awning: { on: "#a83028" } },
  { at: [837.3, 453.3], trade: "cafe", known: "map", enter: "cafe", sign: { on: "#3e5139", says: [["YVETTE'S", WHITE, 1.2]], serif: 1 }, front: "#3e5139", open: "glass", panes: 3, door: 1, sill: 0.45, goods: G.cakes, awning: { on: "#3e5139", says: [["COFFEE  BREAKFAST  LUNCH", WHITE]] } },
  { at: [835.6, 448.8], trade: "hair", known: "map", sign: { on: "#7a3f6a", says: [["CELESTIAL", WHITE, 1.1]] }, front: "#6a355c", open: "glass", panes: 3, door: 2, sill: 0.5, goods: G.hair },
  { at: [833.7, 443.8], trade: "doner", known: "map", sign: { on: "#24272b", says: [["BAVARIAN DONER", "#e8762a", 1.05]], lit: 1 }, front: "#24272b", open: "glass", panes: 3, door: 1, sill: 0.4, goods: ["#e8762a", "#e9e4d6", "#4a3426"] },
  { at: [831.7, 438.8], trade: "pizza", known: "map", sign: { on: "#c8302a", says: [["GRELLO'S", WHITE, 1.2]] }, front: "#a83028", open: "glass", panes: 3, door: 2, sill: 0.5, goods: G.food },
  { at: [829.9, 434.1], trade: "convenience", known: "map", sign: { on: "#5a3a8a", says: [["RUSHEY GREEN LOCAL", WHITE]] }, front: "#4a3070", open: "glass", panes: 3, door: 1, sill: 0.35, goods: G.tins },
  { at: [827.6, 426.1], trade: "vacant", known: "map", sign: { on: "#8f8a80", says: [] }, front: "#6a6f74", open: "shutter", metal: "#9aa09e" },
  ...[[845.2, 474.5, "#3f8f5a"], [843.5, 469.8, "#6a6f74"], [839, 457.7, "#2f5aa8"]].map(([x, y, on]) => ({ at: [x, y], trade: "vacant", known: "map", sign: { on, says: [] }, front: "#6a6f74", open: "shutter", metal: "#9aa09e" })),
  { at: [860.5, 471.9], trade: "convenience", known: "map", sign: { on: "#e6a52a", says: [["GLADLY SUPERMARKET", BLACK]] }, front: "#c98a24", open: "glass", panes: 3, door: 1, sill: 0.4, goods: G.fruit },
  { at: [865.4, 471.4], trade: "take away", known: "map", sign: { on: "#8f2a2a", says: [["AUNTIE'S POT", "#f0c86a", 1.1]] }, front: "#6a2424", open: "glass", panes: 3, door: 2, sill: 0.5, goods: G.food },
  { at: [870.3, 470.8], trade: "barber", known: "map", sign: { on: "#33383d", says: [["ON TIME BARBERS", WHITE]] }, front: "#2b3036", open: "glass", panes: 3, door: 1, sill: 0.45, goods: ["#e9e4d6", "#c94c3c", "#3f6fa8"] },
  { at: [794.6, 368.8], trade: "bank", known: "map", sign: { on: "#eceae6", says: [["HSBEE", "#24272b", 1.2]] }, front: "#cfc8b8", open: "glass", panes: 4, door: 1, sill: 0.9, blinds: "#c8302a" },
  { at: [786.7, 354.3], trade: "beauty", known: "map", sign: { on: "#c22a7c", says: [["HOUSE OF BEAUTY", WHITE]] }, front: "#2b2630", open: "glass", panes: 3, door: 1, sill: 0.4, goods: G.hair },
  { at: INN, trade: "inn", known: "map", sign: { on: "#1f2225", says: [["BLACK HORSE & BARROW", GOLD]], serif: 1 }, front: "#24272b", top: 5, glow: "#ffcf8a", open: "bays", bays: BAYS, doorway: 2.1, enter: "pub" },
  // The way through to the yard is under the same roof, and has no shop in it.
  { at: [766, 298.5], trade: "inn", known: "map", sign: { on: "#1f2225" }, front: "#24272b", top: 5, glow: "#ffcf8a", open: "bays", bays: [["yard", 1.5, 2.3], ["plaque", 3.15, 0.8]] },
  // Under the flats on the corner of Brownhill Road.
  { at: [822, 382.9], part: [0.33, 0.47], trade: "cafe", known: "map", sign: { on: "#2b2630", says: [["CUPID BISTRO BAR", "#e88ab0"]] }, front: "#2b2630", open: "glass", panes: 4, door: 1, sill: 0.4, goods: G.food },
  { at: [822, 382.9], part: [0.56, 0.7], trade: "restaurant", known: "map", sign: { on: "#a83028", says: [["TASTIER", WHITE, 1.2]] }, front: "#7a2424", open: "glass", panes: 4, door: 2, sill: 0.4, goods: G.food },
  { at: [822, 382.9], part: [0.7, 0.85], trade: "restaurant", known: "map", sign: { on: "#e8762a", says: [["DOSA & IDLI EXPRESS", WHITE]] }, front: "#c9602a", open: "glass", panes: 4, door: 1, sill: 0.4, goods: G.food },
  { at: [822, 382.9], part: [0.86, 1], trade: "cakes", known: "map", sign: { on: "#d42a7c", says: [["CAKE TIN", WHITE, 1.2]], lit: 1 }, front: "#eceae6", open: "glass", panes: 4, door: 2, sill: 0.35, goods: ["#e88ab0", "#efe0c0", "#f3efe4"] },
];

/**
 * What else stands there. The telephone boxes, the pillar box and both sculptures are where OpenStreetMap has them, and it
 * does not say what the one on the green by Ringstead Road is, so its shape is a guess. The loops are from photographs of
 * 2013 and 2014 and the pump from one of 2022, which says roughly where it was taken from.
 */
const KIOSKS = [{ at: [764.6, 377.9, 292] }, { at: [764.2, 376.9, 292] }, { at: [827.4, 452.5, 292] }, { at: [796.3, 462, 120], dark: 1 }, { at: [795.8, 461, 120], dark: 1 }, { at: [844.1, 495.9, 292], dark: 1 }, { at: [824.8, 521.9, 118] }, { at: [794.8, 382.5, 20] }, { at: [772.3, 340.6, 292] }];
const LOOPS = [820, 395, 180], PUMP = [812.6, 397.4, 316], SHAPE = [822, 470, 292], PILLAR = { k: "pillar", x: 761.8, y: 366.8, f: 290 };
/** By the point in MASSES of what they are on: whether there is a railing round the roof, and aerials as [x, y, height]. */
const ROOFS = [{ on: [805, 380], masts: [[803, 384, 3.2], [806, 376, 2.4], [812, 377.5, 6.8]] }, { on: [833.3, 389.5], masts: [[830, 390.4, 2.6], [837.4, 388.8, 3]] }];

/** What the shops put out, each by the wall it belongs to: metres along it from the left, metres out from it, and how it is turned against it. */
const CHICKEN = [909.1, 637.1, 906.8, 631.8], GROCER = [887.8, 582.7, 885.7, 577.5];
const by = ([ax, ay, bx, by]) => { const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, f = (Math.atan2(dy, -dx) * 180) / Math.PI; return (s, d, k, more = {}, turn = 0) => ({ k, x: round(ax + dx * s + dy * d), y: round(ay + dy * s - dx * d), f: (Math.round(f + turn) + 720) % 360, ...more }); };
/** The middle of the main road from the fork up to the lights, going north, as the map has it, and how wide it is. */
const MIDDLE = [[870.1, 589.7], [880.2, 607.5], [905.4, 655.9], [913.5, 671.6], [921.9, 692.9], [929.8, 719.5], [932.2, 729.3], [933.7, 737.9], [940.9, 816.4], [941.1, 820.2], [942.8, 873.3], [943, 899.4], [943.2, 909.2], [944, 935.9], [944.7, 959.8], [946.2, 986.3]], BROAD = 9.5;
const miles = MIDDLE.reduce((s, q, i) => [...s, i ? s[i - 1] + Math.hypot(q[0] - MIDDLE[i - 1][0], q[1] - MIDDLE[i - 1][1]) : 0], []);
/** The point `s` metres up the road and `d` to the east of its middle; and how far up it a line across at `y` is. */
const up = (s, d) => { const i = Math.max(1, Math.min(miles.length - 1, miles.findIndex((m) => m >= s))), [a, b] = [MIDDLE[i - 1], MIDDLE[i]], l = miles[i] - miles[i - 1], u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, q = s - miles[i - 1]; return [round(a[0] + u * q + v * d), round(a[1] + v * q - u * d)]; };
const reach = (y) => { const i = MIDDLE.findIndex((q) => q[1] >= y), [a, b] = [MIDDLE[i - 1], MIDDLE[i]]; return miles[i - 1] + ((y - a[1]) / (b[1] - a[1])) * (miles[i] - miles[i - 1]); };
/** A line that keeps `d` metres from the middle between two heights on the map, less the `gaps` in it. */
const keeping = (d, y0, y1, gaps = []) => { const [s0, s1] = [reach(y0), reach(y1)], cuts = gaps.filter(([, e]) => e > s0).filter(([a]) => a < s1).sort((p, q) => p[0] - q[0]), out = []; let from = s0; for (const [a, e] of [...cuts, [s1, s1]]) { if (a - from > 0.6) out.push([from, ...miles.filter((m) => m > from + 0.4 && m < a - 0.4), a].map((s) => up(s, d))); from = Math.max(from, e); } return out; };

/** Red along both kerbs but for the turnings, a line up the middle, the bay at the bus stop, and bars where the road forks. */
function paint(scene) {
  const half = BROAD / 2, gaps = { 1: [], "-1": [] };
  for (const l of scene.lines) if ((l.k === "road" || l.k === "service") && !l.main) for (const [q, next] of [[l.p[0], l.p[1]], [l.p.at(-1), l.p.at(-2)]]) MIDDLE.slice(1).forEach((b, i) => {
    const a = MIDDLE[i], m = miles[i + 1] - miles[i], u = (b[0] - a[0]) / m, v = (b[1] - a[1]) / m, s = (q[0] - a[0]) * u + (q[1] - a[1]) * v, d = (q[0] - a[0]) * v - (q[1] - a[1]) * u;
    if (s < -0.1 || s > m + 0.1 || Math.abs(d) > 1) return;
    gaps[Math.sign((next[0] - a[0]) * v - (next[1] - a[1]) * u)].push([miles[i] + s - l.w / 2 - 1.6, miles[i] + s + l.w / 2 + 1.6]);
  });
  const line = (d, y0, y1, more = {}, cuts) => keeping(d, y0, y1, cuts).map((p) => ({ p, ...more }));
  const bars = Array.from({ length: 4 }, (_, i) => reach(591.5) + i * 4).map((s) => ({ p: [up(s, 0.15), up(s + 1.9, 1.85)], w: 0.2 }));
  scene.paint = [...(scene.paint ?? []),
    ...[1, -1].flatMap((side) => [0.24, 0.44].flatMap((d) => line(side * (half - d), 590.5, 986, { on: "red", w: 0.09 }, gaps[side]))),
    ...line(0, 609, 985, { w: 0.15, dash: [4, 2] }), ...line(half - 2.7, 663, 730, { w: 0.11, dash: [1, 1.6] }), ...line(half - 2.7, 609, 629, { w: 0.11, dash: [1, 1.6] }),
    ...line(half - 2.7, 630.5, 661, { on: "yellow", w: 0.11, dash: [0.9, 0.5] }), ...[630.5, 661].map((y) => ({ p: [up(reach(y), half - 2.7), up(reach(y), half - 0.6)], on: "yellow", w: 0.11 })),
    ...[639, 652].map((y) => { const [x, y1] = up(reach(y), half - 1.6); return { says: "BUS STOP", x, y: y1, f: 208, wide: 1.9, long: 1.9, on: "yellow" }; }),
    ...line(1.85, 590.5, 606.5, { w: 0.18 }), ...line(0.15, 590.5, 606.5, { w: 0.12 }), ...line(-2.2, 590.5, 606.5, { w: 0.2 }), ...bars,
  ];
  const [x, y] = up(reach(612.5), 1); scene.paint.push({ says: "SLOW", x, y, f: 208, wide: 1.8, long: 2 });
  for (const l of scene.lines) if (l.main && !l.one && MIDDLE.some((q, i) => i && i < MIDDLE.length - 1 && l.p.some((v) => v[0] === q[0] && v[1] === q[1]))) l.painted = 1;
}
const OUTSIDE = () => {
  const c = by(CHICKEN), g = by(GROCER);
  return [
    c(1, 4.2, "hut", { wide: 1.65, low: 1, food: ["pizza", "burger", "cup", "chips", "wings", "wings"] }), c(5, 3.5, "hut", { wide: 1.65, food: ["burger", "burger", "wings", "chips"] }),
    c(4.6, 1.3, "moped", {}, 70), c(3.1, 0.35, "feather", { up: 3.8, tall: 3.2, on: "#e9e4d6", food: ["wings", "burger", "wings", "pizza"] }), c(-0.35, 0.5, "feather", { up: 2.4, tall: 2.3, tilt: 0.22, food: ["burger", "wings", "pizza"] }), c(5.95, 0.5, "feather", { up: 1.9, tall: 1.6, tilt: 0.2, on: "#a8242a" }),
    c(11.6, 2.1, "pillar"), g(2.8, 0.2, "stall", { wide: 5.5, deep: 2.6 }),
    ...[[2.2, 1.1], [3.2, 1.1], [4.9, 1.1]].map(([s, d]) => by([889.9, 588.5, 887.8, 582.7])(s, d, "bollard", { on: "#e6c42a" })),
    { k: "cabinet", x: 884.2, y: 587, f: 293, wide: 1.25, tall: 1.4, on: "#3c5a42" }, { k: "cabinet", x: 880.9, y: 583.7, f: 293, wide: 1.7, tall: 1.05, on: "#3c5a42" }, { k: "cabinet", x: 879.7, y: 582.3, f: 293, wide: 0.7, tall: 1.25, on: "#4a4d50" },
    ...[[878.6, 580.6, 20], [877.7, 579.4, 32], [878.9, 578.4, 12]].map(([x, y, f]) => ({ k: "hire", x, y, f })), { k: "lights", x: 876.4, y: 577.6, f: 25 }, { k: "sign", x: 870.7, y: 585.9, f: 325, high: 1.15, disc: 0.98 },
    c(10.6, 1, "board", { frame: "#e9e4d6", on: "#e9e4d6", says: [["LUNCH", "#a83028"], ["ALL DAY", "#2b3036"]] }),
    { k: "turret", x: 922.1, y: 667, f: by([922.3, 667.3, 913.8, 648.9])(0, 0, "").f, high: 8.6, on: "#e6e4de", dark: "#46525e", board: "#4a2f26" },
  ];
};

const round = (v) => Math.round(v * 100) / 100;
const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };

const beside = ([x, y], p, closed = 1) => { let best = Infinity; for (let i = 0; i < p.length - (closed ? 0 : 1); i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return best; };
const nearest = ([x, y], p) => { let best = null; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), q = [ax + dx * t, ay + dy * t], d = Math.hypot(q[0] - x, q[1] - y); if (!best || d < best.d) best = { d, q }; }); return best.q; };
/** The middle of the road, and how far to either side of it the scan is put right. */
const ROAD = [[761.9, 330], [772.4, 377.3], [780.5, 415.5], [788.8, 434.1], [808.6, 467.1], [820.2, 490.7], [855, 563.2], [880.2, 607.5], [913.5, 671.6], [921.9, 692.9], [932.2, 729.3], [940.9, 816.4], [941.4, 822]], WIDE = 42;

/** Takes the big blocks apart, gives every building and shop of the stretch its look, and puts right what the scan mistook. */
export function south({ scene, w, h, ground, above, under }) {
  for (const { at, parts: [first, ...rest] } of MASSES) {
    const { s, ...house } = scene.buildings.find((b) => inside(at, b.p));
    scene.buildings.splice(scene.buildings.findIndex((b) => b.p === house.p), 1, { ...house, ...first });
    for (const part of rest) scene.buildings.push({ ...house, ...part });
  }
  dress(scene, LOOKS.map(({ known, ...look }) => ({ ...look, side: look.at, ...(known === "map" && { guess: 1 }) })));
  // A house is mapped at the height of its middle, and its shop stands on the pavement: the ledge over the sign has to be where the sign is.
  for (const { at } of LOOKS) {
    const house = scene.buildings.find((b) => inside(at, b.p)), out = at.map((v, q) => { const near = nearest(at, house.p); return v + (near[q] - v) * 2; }), z = round(ground[(h - 1 - Math.floor(out[1])) * w + Math.floor(out[0])] * 0.05), up = house.z - z;
    house.h = round(house.h + up); house.z = z;
  }
  const from = scene.shops.length;
  shops(scene, SHOPS.map((shop) => ({ ...shop, side: shop.at })));
  for (const shop of scene.shops.slice(from)) if (shop.part) { const [ax, ay, bx, by] = shop.wall, on = (u) => [round(ax + (bx - ax) * u), round(ay + (by - ay) * u)]; shop.wall = [...on(shop.part[0]), ...on(shop.part[1])]; delete shop.part; }
  const top = ({ on, masts }) => { const { p, z, h: high } = scene.buildings.find((b) => inside(on, b.p)), foot = round(z + high); return { rail: { p, z: round(foot + 0.4) }, masts: masts.map(([x, y, tall]) => [x, y, foot, tall]) }; };
  scene.south = { kiosks: KIOSKS, loops: LOOPS, pump: PUMP, shape: SHAPE, roofs: ROOFS.map(top), inn: { wall: [771.1, 320, 766.1, 300.4], z: round(scene.buildings.find((b) => inside(INN, b.p)).z) } };
  // There is only paving before the grocer's now, and by the turning up the road.
  scene.lines.push({ k: "plaza", p: [[953.4, 817.5], [954.2, 842]], w: 1 });
  scene.areas = scene.areas.filter(({ k, p }) => k !== "grass" || !inside([880, 583], p));
  scene.rails = scene.rails.filter(({ p }) => !inside([880, 583], p));
  paint(scene);
  scene.north.shelters.push(((q) => ({ x: q.x, y: q.y, f: 293 }))(by(CHICKEN)(-9.7, 4.9, "")));
  scene.street.push(PILLAR, ...OUTSIDE());
  doors(scene);
  // The scan saw balconies and signs as leaves, and the stalls, vans and shoppers of one morning as bushes on the pavement.
  const houses = scene.buildings.filter(({ p }) => p.some((q) => beside(q, ROAD, 0) < WIDE + 30)), tall = MASSES.flatMap(({ parts }) => parts.map(({ p }) => p)), lawns = scene.areas.filter(({ k }) => k === "grass");
  for (let y = 331; y < 822; y++) for (let x = 720; x < 1010; x++) {
    const q = [x + 0.5, y + 0.5], i = (h - 1 - y) * w + x;
    if (!above[i]) continue;
    if (tall.some((p) => inside(q, p))) { under[i] = 0; continue; }
    if (tall.some((p) => beside(q, p) < 3) && !houses.some(({ p }) => inside(q, p))) { above[i] = under[i] = 0; continue; }
    if (beside(q, ROAD, 0) > WIDE) continue;
    if (under[i] && !scene.trees.some(([u, v, , wide]) => Math.hypot(u + 0.5 - q[0], v + 0.5 - q[1]) < wide + 1.5)) { above[i] = under[i] = 0; continue; }
    if (!under[i] && above[i] < 60 && !houses.some(({ p }) => inside(q, p) || beside(q, p) < 0.8) && !lawns.some(({ p }) => inside(q, p))) above[i] = 0;
  }
  // Nothing grows in front of the shops by the turning.
  for (let y = 818; y < 843; y++) for (let x = 945; x < 962; x++) { const i = (h - 1 - y) * w + x; if (!scene.trees.some(([u, v, , wide]) => Math.hypot(u - x, v - y) < wide + 1.5)) above[i] = under[i] = 0; }
  // Bare in winter until somebody has seen that they are not.
  for (const t of scene.trees) if (t[1] > 330 && t[1] < 822 && beside([t[0], t[1]], ROAD, 0) < WIDE) { t[4] ??= 0; t[5] ??= 0; }
  return LOOKS.length;
}
