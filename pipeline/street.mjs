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
  { at: [916, 1048], wall: RED, roof: SLATE, style: "band", sign: "#7f8f97" },
  // East side, from the south.
  { at: [968, 830], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [968, 835], wall: "#a58a60", roof: SLATE, style: "arch", stacks: 2 },
  { at: [965, 860], wall: "#d0a765", style: "flats", flat: 1, top: "#54443c" },
  { at: [966, 885], wall: "#99694f", style: "towers", flat: 1, eave: 16, top: "#8fa3ab", sign: "#2f5aa8" },
  { at: [968, 918], wall: CREAM, roof: SLATE, style: "plain", gable: 1, sign: "#2c3f7a", stacks: 2 },
  { at: [968, 924], wall: SKY, roof: "#74665c", style: "plain", gable: 1, sign: "#e8ecec", shade: "#3f7fc4" },
  { at: [968, 929.5], wall: TAUPE, roof: "#74665c", style: "plain", gable: 1, sign: "#e8ecec", shade: "#3f7fc4" },
  { at: [968, 935], wall: SKY, roof: "#74665c", style: "plain", gable: 1, sign: "#7fb29a" },
  { at: [968, 940], wall: "#efe3b8", roof: "#74665c", style: "plain", gable: 1, sign: "#34528f" },
  { at: [968, 945.5], wall: CREAM, roof: "#74665c", style: "plain", gable: 1, sign: "#c94236" },
  { at: [969, 951], wall: RED, roof: "#7d5548", style: "band", gable: 1, sign: NIGHT, stacks: 1 },
  { at: [968, 968.5], wall: RED, roof: "#6e5c56", style: "band", gable: 1, sign: NIGHT, shade: "#33383d", stacks: 1 },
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

/** Gives each building of the list its look. */
export function street(scene) {
  for (const { at, corner, ...look } of LOOKS) {
    const house = scene.buildings.find((b) => (corner ? b.p.some(([x, y]) => Math.hypot(x - at[0], y - at[1]) < 1) : inside(at, b.p)));
    if (!house) throw new Error(`No building at ${at}`);
    if (house.look) throw new Error(`Two looks for the building at ${at}`);
    house.look = look;
  }
  return LOOKS.length;
}
