// The road from y 825 down to the cat, both sides, and the tall buildings behind it. The map has the outlines, the trades
// and the places of the shops, and the scan the heights. `known` says where the look comes from: "old" is openly licensed
// photographs of 2007 to 2022, credited in the README, "photo" first-hand ones of December 2026, from further up the road,
// and "map" a guess, to be replaced when somebody has been to look.
// The form of both lists is that of street.mjs and shops.mjs, with these differences: `at` is a point just behind the
// middle of the front, so it says which wall that is as well, and `part` is how much of the wall a shop has, from 0 at the
// left to 1, where several share one.
import { dress } from "./street.mjs";
import { shops } from "./shops.mjs";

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

const INN = [770.1, 309.8];
export const LOOKS = [
  // --- the west side, from the north
  { at: [918.6, 755.7], known: "map", wall: "#8f9498", style: "store", flat: 1, eave: 6.4, sign: BLACK },
  { at: [905.8, 692.9], known: "map", wall: "#a9674a", roof: "#8d9296", style: "store", eave: 4.9, sign: "#2b4a94" },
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
  { at: [919.4, 657.5], known: "old", wall: "#ded6c2", style: "plain", flat: 1, sign: "#2b4a94" },
  { at: [912.8, 642.4], known: "old", wall: "#4f4540", style: "plain", flat: 1, sign: "#3a3f45", cope: "#d8d2c4" },
  { at: [909.3, 633.9], known: "old", wall: PAINT, roof: SLATE, style: "plain", eave: 6.4, sign: "#e6b32a", stacks: 1 },
  { at: [906.8, 628.3], known: "old", wall: PAINT, roof: SLATE, style: "plain", eave: 6.4, sign: "#2b5fa8" },
  { at: [901.7, 617.8], known: "old", wall: "#eceaf0", style: "plain", flat: 1, sign: BLACK },
  { at: [893, 592.3], known: "old", wall: PAINT, roof: SLATE, style: "plain", gable: 1, sign: "#5f8fb0" },
  { at: [890.3, 585.1], known: "old", wall: "#e9e4d8", roof: SLATE, style: "plain", gable: 1, sign: "#a83028" },
  { at: [888.1, 579.5], known: "old", wall: PAINT, roof: SLATE, style: "plain", gable: 1, sign: "#e6c42a" },
  { at: [884.3, 570], known: "map", wall: STOCK, roof: SLATE, style: "plain", sign: "#3a3f45", stacks: 2 },
  { at: [879.8, 558.6], known: "map", wall: RED, roof: SLATE, style: "band", sign: "#2b2630", stacks: 1 },
  { at: [871.5, 540.9], known: "map", wall: "#b9845f", style: "plain", flat: 1, sign: "#2f7f4a", cope: "#e0d9c8" },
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
  { at: INN, known: "old", wall: "#efe3bd", style: "band", flat: 1, eave: 10.8, peak: 3, top: [0.2, 0.42], sign: "#8f2a2a", cope: "#c9a55c" },
];

export const SHOPS = [
  // --- the west side, from the north
  { at: [918.6, 755.7], trade: "car repair", known: "map", boards: [{ u: 0.5, up: 4.7, wide: 11, high: 1.2, on: BLACK, says: [["HALFWORDS", WHITE], ["AUTOCENTRE", "#e8762a"]] }] },
  { at: [905.8, 692.9], part: [0, 0.4], trade: "supermarket", known: "map", front: "#7f8488", open: "glass", panes: 11, door: 99, sill: 0.7, blinds: "#c9d3d8" },
  { at: [905.8, 692.9], part: [0.4, 0.66], trade: "supermarket", known: "map", front: "#3a4a6a", sign: { on: "#26356f", says: [] }, strip: { on: "#e8762a", says: [] }, open: "glass", panes: 8, door: 4, sill: 0.15, goods: G.fruit, boards: [{ u: 0.5, up: 4.15, wide: 5.2, high: 1.5, on: "#26356f", says: [["ALDER", WHITE, 1.2]], lit: 1 }] },
  { at: [895.2, 661.5], trade: "convenience", known: "map", sign: { on: "#2f7f4a", says: [["RETRO'S LOCAL", WHITE]] }, strip: { on: "#e6c42a", says: [["OFF LICENCE  GROCERIES  NEWS", BLACK]] }, front: "#2f5f42", open: "glass", panes: 4, door: 2, sill: 0.4, goods: G.tins, awning: { on: "#2f7f4a" } },
  { at: [891.6, 652.9], trade: "pawnbroker", known: "map", sign: { on: "#2b5fa8", says: [["A&T", "#f0c23a", 1.2], ["PAWNBROKERS", WHITE]] }, front: "#26508f", open: "glass", panes: 3, door: 1, sill: 0.8, goods: G.gold },
  { at: [888.5, 647.6], trade: "photographs", known: "map", sign: { on: "#e6c42a", says: [["PHOTO CENTRE", "#c8302a", 1.1]] }, front: "#e9e4d6", open: "glass", panes: 4, door: 2, sill: 0.5, goods: ["#3f7fc4", "#e9e4d6", "#d94a3a"] },
  { at: [881.7, 636.3], trade: "carpets", known: "old", sign: { on: "#c8302a", says: [["BORODIN'S CARPET WAREHOUSE", WHITE, 1.15]] }, front: "#e9e4d6", open: "glass", panes: 11, door: 5, sill: 0.25, goods: ["#8f4a34", "#c9a35c", "#5f6a6e", "#7a2f34"], boards: [{ u: 0.22, up: 1.6, wide: 2.4, high: 0.8, on: "#c8302a", says: [["SALE", WHITE]] }] },
  { at: [874.7, 625.1], part: [0, 0.5], trade: "restaurant", known: "map", sign: { on: BLACK, says: [["COMET 86", "#c9a7e0", 1.1]], lit: 1 }, front: "#2b2630", open: "glass", panes: 2, door: 1, sill: 0.5, goods: G.food },
  { at: [874.7, 625.1], part: [0.5, 1], trade: "hair", known: "map", sign: { on: "#7a3f6a", says: [["SUNMISOLA", WHITE]], sub: [["HAIR & BEAUTY", WHITE]] }, front: "#6a355c", open: "glass", panes: 2, door: 0, sill: 0.5, goods: G.hair },
  { at: [871, 619.4], trade: "beds", known: "map", sign: { on: "#26508f", says: [["OK BEDS", WHITE, 1.2]] }, front: WHITE, open: "glass", panes: 4, door: 2, sill: 0.25, goods: ["#e9e4d6", "#8fa0ad", "#cfd8d2"], boards: [{ u: 0.72, up: 2.5, wide: 1.9, high: 0.5, on: "#e6c42a", says: [["MATTRESSES", BLACK]] }] },
  { at: [858.5, 600.6], trade: "chicken", known: "map", sign: { on: "#1f2122", says: [["FERDINAND'S", WHITE, 1.15]], lit: 1 }, front: "#2b2622", timber: "#7a4a30", open: "glass", panes: 4, door: 1, sill: 0.4, goods: ["#c8302a", "#d9a441", "#4a3426"] },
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
  { at: [758, 376.9], trade: "fried chicken", known: "old", sign: { on: "#c8302a", says: [["CFK", WHITE, 1.2]], lit: 1 }, front: "#c8302a", open: "glass", panes: 3, door: 1, sill: 0.4, goods: ["#e9e4d6", "#c8302a", "#e8b23a"] },
  { at: [756.6, 371.3], trade: "barber", known: "map", sign: { on: "#33383d", says: [["BURSA BARBERS", WHITE]] }, front: "#2b3036", open: "glass", panes: 3, door: 2, sill: 0.45, goods: ["#e9e4d6", "#c94c3c", "#3f6fa8"] },

  // --- the east side, from the north
  { at: [957.8, 824.3], trade: "funeral directors", known: "map", sign: { on: "#2b4a5f", says: [["THE COPSE", WHITE, 1.1]], sub: [["FUNERAL CARE", WHITE]], serif: 1 }, front: "#26404f", open: "glass", panes: 3, door: 1, sill: 0.6, blinds: "#d8dcd6" },
  { at: [919.4, 657.5], trade: "furniture", known: "map", sign: { on: "#eceef0", says: [["KISMET FURNITURE", "#26508f", 1.2]] }, front: "#e9e4d6", open: "glass", panes: 11, door: 5, sill: 0.2, goods: ["#c9a7a0", "#8f8a80", "#5f6a8f", "#d9c9a8"] },
  { at: [912.8, 642.4], part: [0, 0.42], trade: "dry cleaners", known: "map", sign: { on: "#2f6fbe", says: [["DSHC DRY CLEANING", WHITE]] }, front: "#e6e8ea", open: "glass", panes: 3, door: 1, sill: 0.5, goods: ["#e9e4d6", "#8fa0ad", "#c9a7a0"] },
  { at: [912.8, 642.4], part: [0.42, 1], trade: "restaurant", known: "map", sign: { on: BLACK, says: [["B4 LOUNGE", GOLD, 1.2]], lit: 1 }, front: "#2b2622", open: "glass", panes: 5, door: 2, sill: 0.4, blinds: "#4a3a34" },
  { at: [909.3, 633.9], trade: "chicken", known: "map", sign: { on: "#e6b32a", says: [["CLUCK CHICKEN", "#c8302a", 1.1]], slant: 0.16 }, front: "#c8302a", open: "glass", panes: 3, door: 1, sill: 0.5, goods: ["#e8b23a", "#d4302c", "#efe4c8"] },
  { at: [901.7, 617.8], part: [0, 0.55], trade: "restaurant", known: "map", sign: { on: "#8f2a2a", says: [["EASTERN KING", "#f0c86a", 1.15]] }, front: "#2b2622", open: "glass", panes: 6, door: 2, sill: 0.4, goods: G.food, awning: { on: "#2f3337" } },
  { at: [901.7, 617.8], part: [0.55, 1], trade: "tacos", known: "map", sign: { on: BLACK, says: [["ORAN TACOS", "#6fbf5a", 1.15]], lit: 1 }, front: "#24272b", open: "glass", panes: 5, door: 2, sill: 0.4, goods: ["#6fbf5a", "#e8b23a", "#c94c3c"], awning: { on: "#2f3337" } },
  { at: [893, 592.3], trade: "dentist", known: "map", sign: { on: "#eceef0", says: [["DENTAL PRACTICE", "#2f6f9f"]] }, front: "#5f8fb0", open: "glass", panes: 5, door: 2, sill: 0.8, blinds: "#dfe8ea" },
  { at: [888.1, 579.5], trade: "off licence", known: "map", sign: { on: "#e6c42a", says: [["LOCAL FOOD CENTRE", "#2f5f42"]] }, front: "#2f5f42", open: "glass", panes: 3, door: 1, sill: 0.4, goods: G.tins },
  { at: [879.8, 558.6], trade: "desserts", known: "map", sign: { on: "#2b2630", says: [["CASPIAN'S", "#e88ab0", 1.2]], sub: [["DESSERTS", WHITE]], lit: 1 }, front: "#33262f", open: "glass", panes: 5, door: 2, sill: 0.4, goods: ["#e88ab0", "#efe0c0", "#8f4a34"] },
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
  { at: [837.3, 453.3], trade: "cafe", known: "map", sign: { on: "#3e5139", says: [["YVETTE'S", WHITE, 1.2]], serif: 1 }, front: "#3e5139", open: "glass", panes: 3, door: 1, sill: 0.45, goods: G.cakes, awning: { on: "#3e5139", says: [["COFFEE  BREAKFAST  LUNCH", WHITE]] } },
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
  { at: INN, trade: "inn", known: "old", sign: { on: "#8f2a2a", says: [["THE GANDER", GOLD, 1.15]], serif: 1 }, front: "#24272b", open: "glass", panes: 9, door: 5, sill: 0.95, blinds: "#c9a35c" },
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
  scene.south = { kiosks: KIOSKS, loops: LOOPS, pump: PUMP, shape: SHAPE, roofs: ROOFS.map(top), spire: { at: [768.6, 305.6], foot: round(scene.buildings.find((b) => inside(INN, b.p)).z + 10.8) } };
  scene.street.push(PILLAR);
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
  // Bare in winter until somebody has seen that they are not.
  for (const t of scene.trees) if (t[1] > 330 && t[1] < 822 && beside([t[0], t[1]], ROAD, 0) < WIDE) { t[4] ??= 0; t[5] ??= 0; }
  return LOOKS.length;
}
