// The shops and other fronts along the road, from north to south: where each is, what it sells, what its front looks
// like and how that is known. "photo" is from first-hand photographs, December 2026; "map" is a place and a trade from
// OpenStreetMap, with a look that is a guess. A name that belongs to somebody is changed for one like it. Words that only
// say what a place is are left alone.
//
// `at` is a point in the building, and the front is on the wall that looks most at the road, or the one nearest to `side`.
// A shop with two houses to itself has a point in the second as `to`. `sign` is the board over the shop: `on` its colour and
// `says` a list of [words, colour, size], with `sub` for smaller words under them, `slant`, `serif`, and `lit` for letters
// that glow after dark; `tall` its height, `bowls` a colour for a bowl at either end, `rules` one for the lines round a name. `strip` is a second board under it. `front` is the colour of the woodwork, `piers` of the pillars at
// both ends. `open` is what is between them: "glass" (with `panes`, a `door` counted from the left, and `sill` metres of wall
// under the glass), "shutter" (with its colour as `metal`, and the colours of a `mural` if somebody has painted it) or "wall". `brick` is for bricks under it that have been painted over. `goods` are the colours of what is in the window, on so many `shelves`, and
// `blinds` that of the windows of a place that shows nothing. `awning` has a colour and may have words along its edge, and others `over` them.
// `entry` is the way up to the flats, at the left: `wide` metres of boarding with a door in it. `lamps` hang over a sign.
// `top` is how high the front goes if that is not the usual, `counter` the colours of the menus lit up at the back, `glow` that of
// the light on the pavement after dark, `cock` where on a sign a white cockerel stands, from 0 to 1, `badge` what a round one at its left
// says, and `hang` a box that sticks out over the pavement. `strip` and `boards` may have `food` in place of words. A front of
// `open: "arches"` is of brick with round-headed openings. `enter` marks a place to walk up to: the scene gets `door: { pane, x, y, f }`, with a point on
// the pavement in front of it and the bearing one faces going in.
// `boards` hang anywhere on the wall: `u` along it from the left, `up` its middle, `wide` and `high` in metres, and `side` a
// point by another wall than the front.
const WHITE = "#f3efe4", BLACK = "#24272b", GOLD = "#d9b45c", CREAM = "#efe5cd", NAVY = "#26356f";
const G = { fruit: ["#d98a3a", "#8fa648", "#c94c3c", "#e6c04a"], tins: ["#c94c3c", "#e6d9b0", "#3f6fa8", "#d9a441"], cakes: ["#d9a765", "#efe0c0", "#a8653c"], clothes: ["#e9d9cf", "#c9a7a0", "#8fa0ad"], books: ["#7a3f38", "#3f5f58", "#c9a35c", "#e9dcb8"], phones: ["#3f7fc4", "#e9e4d6", "#d94a3a"] };
export const SHOPS = [
  // --- the east side, from the north
  { at: [965, 1047.5], trade: "books", known: "photo", sign: { on: "#eceaf0", says: [["PAGES", "#3a3578", 1.1], ["OF", "#3a3578", 0.7], ["WISDOM", "#3a3578", 1.1]], serif: 1, tall: 0.95 }, strip: { on: "#4a4a94", says: [["BOOKS  GIFTS", WHITE]] }, front: "#1f2226", piers: CREAM, open: "glass", panes: 4, door: 2, sill: 0.3, shelves: 3, goods: G.books, boards: [{ u: 0.84, up: 1.33, wide: 1.95, high: 2.62, on: CREAM }, { u: 0.88, up: 1.2, wide: 0.95, high: 2.3, on: "#1f2226", out: 0.2 }, { u: 0.88, up: 2.12, wide: 0.75, high: 0.3, on: "#8fa0a8", out: 0.22 }] },
  { at: [965, 1041], trade: "nursery", known: "photo", sign: { on: "#7a9c3e", says: [["OLIVETTE NURSERY", WHITE]], tall: 0.9 }, front: "#e6dcc2", open: "wall", door: 0.5, timber: "#e9e2cf", boards: [
    { u: 0.08, up: 3.24, wide: 0.9, high: 0.88, on: WHITE, out: 0.27 }, { u: 0.9, up: 3.24, wide: 1.15, high: 0.88, on: WHITE, says: [["AND", "#8f3f38"]], sub: [["PRE SCHOOL", "#8f3f38"]], out: 0.27 }, { u: 0.17, up: 1.6, wide: 0.6, high: 0.7, on: "#b9bfc4" },
    ...[0.63, 0.76, 0.89].map((u) => ({ u, up: 1.75, wide: 0.82, high: 1.95, on: "#efe8d6", glass: 1 })), ...[[0.63, "#c5cc4c"], [0.76, "#78bfc2"], [0.89, "#3f8fc4"]].map(([u, on]) => ({ u, up: 1.28, wide: 0.68, high: 0.88, on, out: 0.23 })),
    { side: [965, 1037.7], u: 0.5, up: 3.24, wide: 3.6, high: 0.88, on: "#7a9c3e", says: [["OLIVETTE NURSERY", WHITE]] }, ...[0.24, 0.5, 0.76].map((u) => ({ side: [965, 1037.7], u, up: 1.85, wide: 1.1, high: 1.7, on: "#efe8d6", glass: 1 }))] },
  { at: [964.5, 1014.5], trade: "funeral directors", known: "photo", sign: { on: BLACK, says: [["EVENTIDE", GOLD, 1.12], ["FUNERAL DIRECTORS", GOLD, 0.92]], serif: 1, tall: 1.12, border: GOLD }, strip: { on: BLACK, says: [["FUNERAL PLANS     FLORAL TRIBUTES     STONE MASONRY", GOLD]], serif: 1 }, front: "#6d3338", piers: BLACK, open: "glass", panes: 4, door: 2, sill: 0.45, goods: ["#4a4f52", "#8a8f8c", "#c9cac4"], boards: [
    { side: [964.5, 1017.8], u: 0.5, up: 3.2, wide: 3.5, high: 0.9, on: BLACK }, ...[0.3, 0.72].map((u) => ({ side: [964.5, 1017.8], u, up: 1.55, wide: 1.45, high: 2.2, on: "#6d3338", glass: 1 }))] },
  { at: [964.5, 1008], trade: "hairdresser", known: "photo", sign: { on: "#c8302a", says: [["FAIR REWARD", WHITE]], panel: BLACK, slant: 0.25 }, strip: { on: WHITE, says: [["FULLY AIR CONDITIONED", BLACK]] }, front: "#a83028", open: "shutter", metal: "#8f9a94" },
  { at: [964.5, 1002], trade: "baby goods", known: "photo", sign: { on: WHITE, says: [["PRECIOUS SPROGS", "#cf5f7a"]] }, front: WHITE, open: "glass", panes: 3, door: 1, sill: 0.3, goods: G.clothes, boards: [{ u: 0.52, up: 2.55, wide: 2.6, high: 0.5, on: "#c8302a", says: [["CLOSING DOWN SALE", WHITE]] }] },
  { at: [964, 995.5], to: [968, 990], trade: "restaurant", known: "photo", sign: { on: BLACK, says: [["WAYFARER", WHITE, 1.15]], sub: [["RESTAURANT   AFGHAN CUISINE", GOLD]] }, front: BLACK, open: "shutter", metal: "#3a3f43" },
  { at: [968, 985], trade: "parcels", known: "photo", sign: { on: "#2a2d31", says: [["WE SHIP TO", WHITE], ["NIGERIA", "#b4e89a"]], sub: [["AND THE REST OF THE WORLD", WHITE]] }, front: BLACK, piers: WHITE, open: "glass", panes: 2, door: 1, sill: 0.3, goods: ["#6fbf5a", "#d9a765", "#e9e4d6"] },
  { at: [968, 979.5], trade: "shisha lounge", known: "photo", sign: { on: BLACK, says: [["SHISHA", WHITE, 1.2]] }, front: BLACK, open: "shutter", metal: "#33373b" },
  { at: [968, 974.5], trade: "butcher", known: "photo", sign: { on: BLACK, says: [["DAMSON HALAL MARKET", WHITE, 0.8]] }, front: BLACK, piers: WHITE, open: "glass", panes: 3, door: 2, sill: 0.5, goods: G.fruit, awning: { on: "#2f3337" } },
  { at: [968, 968.5], trade: "cafe", known: "photo", enter: "cafe", sign: { on: BLACK, says: [["STIR CAFE", WHITE, 1.25]], lit: 1 }, front: BLACK, piers: WHITE, open: "glass", panes: 4, door: 2, sill: 0.35, goods: G.cakes, awning: { on: "#2f3337", says: [["CAPPUCCINO  LATTE  MOCHA  PANINI  SALAD", WHITE]] } },
  { at: [969, 951], trade: "restaurant", known: "photo", sign: { on: BLACK, says: [["TASTE", "#f0c23a"], ["SOLE", WHITE], ["GOOD", "#e8823a"]], sub: [["FUSION OF FLAVOURS", WHITE]] }, front: "#2b2622", open: "glass", panes: 3, door: 2, sill: 0.4, goods: ["#8f5fa0", "#4fa08f", "#d9a441"] },
  { at: [968, 945.5], trade: "kebabs", known: "photo", sign: { on: "#d0302c", says: [["LEWISHAM ZEST KEBAB", WHITE]], slant: 0.16 }, strip: { on: "#6f6a34", says: [["KEBABS  BURGERS  CHICKEN", WHITE]] }, front: "#c8302a", open: "shutter", metal: "#39436a" },
  { at: [968, 940], trade: "restaurant", known: "photo", sign: { on: "#2b4a94", says: [["ANNAPURNA", WHITE]] }, strip: { on: "#2f55a8", says: [["INDIAN RESTAURANT", WHITE]] }, front: "#f0ece2", open: "wall", door: 0.2, timber: "#a8663a", boards: [{ u: 0.48, up: 1.55, wide: 0.72, high: 1.3, on: "#6a4632", glass: 1 }, { u: 0.68, up: 1.55, wide: 0.72, high: 1.3, on: "#6a4632", glass: 1 }, { u: 0.88, up: 1.55, wide: 0.72, high: 1.3, on: "#6a4632", glass: 1 }] },
  { at: [968, 935], trade: "massage", known: "photo", sign: { on: "#7fb39a", says: [["CARDAMOM AYURVEDA", "#8f3f38"]] }, strip: { on: "#7a2f34", says: [["MASSAGE & PAIN TREATMENTS", WHITE]] }, front: "#5f6668", piers: "#cfcabb", open: "glass", panes: 4, door: 1, sill: 0.3, goods: ["#e9e4d6", "#cfd8d2"] },
  { at: [968, 929.5], to: [968, 924], trade: "groceries", known: "photo", sign: { on: "#eef0f2", says: [["EALING SHOP", NAVY, 1.25]], sub: [["GROCERIES  OFF LICENCE  FRESH FISH  FRESH MEAT  NEWS", NAVY]], serif: 1 }, front: "#e6e8ea", open: "glass", panes: 6, door: 3, sill: 0.3, shelves: 3, goods: [...G.fruit, ...G.tins], awning: { on: "#2f6fbe", says: [["EUROPEAN ASIAN & CARIBBEAN GROCERIES", WHITE]] } },
  { at: [968, 918], trade: "tuition", known: "photo", sign: { on: "#222a4a", says: [["HOUSE OF TUTUS", "#f0c23a"]], lit: 1 }, front: "#232c56", open: "glass", panes: 3, door: 9, sill: 0.8, blinds: "#8fcbe0" },
  { at: [966, 885], trade: "supermarket", known: "photo", front: "#8fa3ab", sign: { on: "#2456a8", says: [] }, open: "glass", panes: 11, door: 4, sill: 0.25, shelves: 2, goods: G.tins, boards: [{ u: 0.7, up: 3.42, wide: 6.6, high: 0.82, on: "#f4f3ee", says: [["TRESCO", "#d4302c"], ["EXPRESS", "#2456a8", 0.8]], slant: 0.08 }] },
  { at: [965, 860], trade: "flats", known: "photo", boards: [{ u: 0.17, up: 2.7, wide: 1.2, high: 0.55, says: [["VOLE", "#4a4038"]], sub: [["HOUSE", "#4a4038"]] }] },
  { at: [958, 835], trade: "fried chicken", known: "photo", enter: "chicken", trim: "#e3a72f", glow: "#ffd2a0", top: 4.9, sign: { on: "#d4302c", says: [["METEOR'S", WHITE, 1.25]], sub: [["FRIED CHICKEN  PERI PERI  BURGERS  RIBS  WINGS", WHITE]], lit: 1, slant: 0.3, tall: 1.2 }, strip: { on: "#efe6d0", tall: 0.5, food: ["burger", "wings", "chips", "pizza", "wings", "burger", "cup", "chips", "wings", "burger", "pizza"] }, front: "#c8302a", entry: { wide: 1.6, on: "#565d60", door: "#33393d" }, open: "glass", panes: 4, door: 1, sill: 0.45, counter: ["#c8302a", "#26292c", "#f0c23a"], boards: [
    { u: 0.39, up: 1, wide: 0.9, high: 0.8, on: "#f0c23a", food: ["wings"], lit: 1 }, { u: 0.75, up: 1.05, wide: 0.85, high: 0.95, on: "#26292c", food: ["burger", "chips", "cup", "wings"], across: 2, lit: 1 }, { u: 0.91, up: 1.3, wide: 0.72, high: 1.5, on: WHITE, food: ["pizza", "burger", "wings"], across: 1, lit: 1 }, { u: 0.75, up: 2.05, wide: 0.72, high: 0.28, on: BLACK, says: [["OPEN", "#ff7a5a"]], lit: 1 }] },
  { at: [958, 830], trade: "party goods", known: "photo", top: 4.9, sign: { on: "#eeeeec", says: [["JOSEPHINE'S", "#cfcad6"]], serif: 1, tall: 1.5 }, strip: { on: "#2f74c4", tall: 0.36 }, front: "#4fa23f", open: "glass", panes: 4, door: 1, sill: 0.45, goods: ["#c9a7a0", "#e9e4d6", "#7a5a48"], boards: [0.17, 0.66, 0.82].map((u) => ({ u, up: 1.6, wide: 0.42, high: 0.55, on: WHITE })) },

  // --- the west side, from the north
  { at: [916, 1053], trade: "double glazing", known: "photo", boards: [{ u: 0.5, up: 3.05, wide: 3.7, high: 0.5, on: "#c8302a", says: [["DOUBLE GLAZING", WHITE]] }, { u: 0.5, up: 3.45, wide: 3.7, high: 0.3, on: WHITE, says: [["BEST QUALITY", BLACK]] }, { u: 0.62, up: 1.15, wide: 0.95, high: 2.1, on: WHITE }, { u: 0.62, up: 1.25, wide: 0.6, high: 1.6, on: "#8fa0a8", out: 0.2 }, { u: 0.3, up: 1.25, wide: 1.7, high: 1.6, on: WHITE }, { u: 0.3, up: 1.25, wide: 1.45, high: 1.35, on: "#77868f", out: 0.2 }] },
  { at: [912, 1005], trade: "security", known: "photo", boards: [{ u: 0.676, up: 3.5, wide: 4.7, high: 1.05, out: 1.5, on: "#25366f", says: [["SOS", "#c9ced8", 1.35], ["SECURITY", "#c9ced8"]] }] },
  { at: [913.5, 1028], trade: "offices", known: "photo", boards: [{ wall: [925.62, 1022.4, 925.7, 1024.4], u: 0.5, up: 1.1, wide: 0.85, high: 0.36, out: 0.06, on: "#f6f4ee", says: [["KLO", "#c22a5c"]] }] },
  { at: [910, 988], trade: "church hall", known: "photo", sign: { on: "#e4e4e0", says: [["CHURCH HALL", "#6a6f74"]] }, front: "#d9d9d4", open: "glass", panes: 5, door: 4, sill: 0.4, blinds: "#b9bfbd" },
  { at: [895, 979], trade: "church", known: "photo", boards: [{ u: 0.5, up: 3.2, wide: 3.8, high: 0.9, on: "#f1efe8", says: [["LEWISHAM CHURCH", "#3a3a40"]], serif: 1 }] },
  { at: [900, 963], trade: "theatre", known: "photo", boards: [{ u: 0.55, up: 3.08, wide: 6.6, high: 1.2, on: "#f4f2ea" }, { u: 0.605, up: 3.08, wide: 5.35, high: 1.04, out: 0.3, on: "#33363c", says: [["YOUTH", "#e8683a"], ["THEATRE", WHITE]] }, { u: 0.283, up: 3.08, wide: 1.04, high: 1.04, out: 0.3, on: "#e8683a" }] },
  { at: [897, 896], trade: "cars", known: "photo", boards: [{ u: 0.55, up: 5.15, wide: 7.6, high: 1.7, says: [["M", WHITE, 1.3], ["OUNT RUSHE", WHITE], ["Y", WHITE, 1.3]], tight: 1, serif: 1, rules: WHITE, sub: [["SALES  FINANCE  SERVICING  REPAIRS", WHITE]] }] },
  { at: [908, 872], trade: "nails", known: "photo", sign: { on: "#ece0b8", says: [["JAUNTY", "#3f7f4a", 0.75], ["NAILS", "#c8302a", 1.2], ["STUDIO", "#3f7f4a", 0.75]] }, front: "#3f8f5a", open: "glass", panes: 3, door: 1, sill: 0.6, blinds: "#dfe3d8", boards: [{ side: [907, 876], u: 0.46, up: 5.4, wide: 3.5, high: 1.35, on: "#34489a", says: [["MOUNT RUSHEY", WHITE]], serif: 1, rules: WHITE, sub: [["CARS  THIS WAY", WHITE]] }, { side: [907, 876], u: 0.54, up: 4, wide: 6.6, high: 1, on: "#2f5fb0", says: [["SALES  SERVICING  TYRES  REPAIRS", WHITE, 0.7]] }] },
  { at: [908, 867], trade: "hair", known: "photo", sign: { on: "#eceae6", says: [["EASTER BEAUTY PRO", "#c8302a"]] }, front: "#2f78b8", open: "glass", panes: 4, door: 2, sill: 0.5, goods: G.clothes },
  { at: [908, 862], trade: "barber", known: "photo", sign: { on: BLACK, says: [["ZAGS", "#d4302c", 1.3], ["BARBERS", WHITE]] }, strip: { on: "#e6e2d8", says: [["OPEN 7 DAYS A WEEK", BLACK]] }, front: "#5f6a6e", piers: "#d9d0ba", open: "glass", panes: 3, door: 1, sill: 0.4, goods: ["#e9e4d6", "#c94c3c"] },
  { at: [908, 856.5], trade: "cafe", known: "photo", sign: { on: "#2b3fc0", says: [["NEB'S", WHITE, 1.35], ["CAFE", WHITE, 1.35]], serif: 1, lit: 1, tall: 0.95, bowls: WHITE }, front: "#23262a", piers: "#d9d0ba", open: "shutter", metal: "#33373b", awning: { on: "#26306a", over: [["CAPPUCCINO  LATTE  AMERICANO  MACCHIATO", WHITE]], says: [["CAFE & SANDWICH BAR  BAGUETTES  PANINIS", "#f0c86a"]] } },
  { at: [908, 850], trade: "smoothies", known: "photo", sign: { on: "#46583f", says: [["FAUNA", WHITE, 1.15]] }, front: "#3e5139", open: "glass", panes: 4, door: 2, sill: 0.45, goods: ["#e9c86a", "#c9d8c0"] },
  { at: [908, 843], trade: "groceries", known: "photo", enter: 1, glow: "#ffe6bc", sign: { on: "#2a2d31", says: [["EUROPEAN MARKET", WHITE]], badge: "7" }, strip: { on: "#f2d02c", says: [["OPEN 7 DAYS A WEEK", BLACK]] }, front: "#e6c42a", entry: { wide: 1.7, on: "#33393e", door: "#e6e3da" }, open: "glass", panes: 4, door: 1, sill: 0.66, brick: 1, shelves: 4, goods: [...G.tins, "#8a5fb0", "#e6d06a", "#4f9a6a", "#d96a9a"], boards: [{ u: 0.335, up: 1.52, wide: 1.26, high: 1.62, on: "#e9e4d6", food: ["parcels", "parcels"], across: 1, lit: 1 }], hang: { u: 0.225, up: 3.62, wide: 0.6, high: 0.8, on: BLACK, says: [["7", WHITE]] } },
  { at: [908, 835.5], trade: "dry cleaners", known: "photo", sign: { on: "#222528", says: [["CATFOLD", GOLD, 1.5]], sub: [["DRY CLEANERS", GOLD]], lamps: 4 }, front: "#26292c", open: "shutter", metal: "#9a8fb0", mural: ["#232a4a", "#f6f1e6", "#eda24a", "#6fa8d6", "#e58f86", "#8f83c4", "#f0c9b4", "#5fb0a8"], hang: { u: 0.62, up: 4.85, wide: 0.95, high: 0.75, on: "#222528", says: [["CATFOLD", GOLD], ["DRY CLEANERS", GOLD]] } },
  { at: [908, 831], trade: "barber", known: "photo", sign: { on: "#efece4", says: [["GOOD 'N' MANE", "#c0302c", 1.2]] }, front: "#25292c", entry: { wide: 1.35, on: "#3f454b", door: "#1f2225" }, open: "glass", panes: 2, door: 1, sill: 0.45, goods: ["#e9e4d6", "#33373b"] },
  { at: [908, 826.5], trade: "coffee", known: "photo", enter: "cafe", sign: { on: "#202326" }, front: "#22262a", open: "glass", panes: 2, door: 1, sill: 0.55, awning: { on: "#26292d", says: [["SWERVESMITHS", WHITE]], size: 0.19, reach: 0.75 } },
  { at: [908, 826.5], side: [917.7, 826.3], trade: "coffee", known: "photo", sign: { on: "#202326" }, front: "#22262a", open: "glass", panes: 2, door: 9, sill: 0.55 },
];

const inside = ([x, y], p) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
const ROAD = 942; // how far east the road is

/** Finds the wall each front is on, and gives it to the scene as two corners, from left to right as one faces it. */
export function shops(scene, list = SHOPS) {
  const wallOf = (at, towards) => {
    const house = scene.buildings.find((b) => inside(at, b.p));
    if (!house) throw new Error(`No building at ${at}`);
    const turn = Math.sign(house.p.reduce((s, [x, y], i) => { const [u, v] = house.p[(i + 1) % house.p.length]; return s + x * v - u * y; }, 0));
    let best = null;
    house.p.forEach(([ax, ay], i) => {
      const [bx, by] = house.p[(i + 1) % house.p.length], l = Math.hypot(bx - ax, by - ay), out = [((by - ay) / l) * turn, (-(bx - ax) / l) * turn], m = [(ax + bx) / 2, (ay + by) / 2];
      const score = Array.isArray(towards) ? -Math.hypot(m[0] - towards[0], m[1] - towards[1]) : l * out[0] * Math.sign(ROAD - at[0]);
      if (!best || score > best.score) best = { score, wall: turn > 0 ? [ax, ay, bx, by] : [bx, by, ax, ay], house };
    });
    return best;
  };
  scene.shops = [...(scene.shops ?? []), ...list.map(({ at, to, side: out, known, boards = [], ...shop }) => {
    const { wall, house } = wallOf(at, out);
    if (to) { const other = wallOf(to).wall, west = at[0] < ROAD, [first, last] = (wall[1] < other[1]) === west ? [wall, other] : [other, wall]; wall.splice(0, 4, first[0], first[1], last[2], last[3]); }
    return { ...shop, wall, z: house.z, ...(known === "map" && { guess: 1 }), ...(boards.length && { boards: boards.map(({ side, ...b }) => ({ ...b, ...(side && { wall: wallOf(at, side).wall }) })) }) };
  })];
  return scene.shops.length;
}

const LATE = /OPEN ALL NIGHT|OFF LICENCE|WINE/;
/** Where to stand before the doors of the places somebody may want to go into. A shop that says on its front that it is an off licence, or open all night, is one of those too, if it has a window. */
export function doors(scene) {
  for (const shop of scene.shops) if (shop.open === "glass" && !shop.room && [shop.sign, shop.strip].some((s) => [...(s?.says ?? []), ...(s?.sub ?? [])].some(([words]) => LATE.test(words)))) shop.enter = "grocer";
  for (const shop of scene.shops) if (shop.enter) {
    const { wall: [ax, ay, bx, by], entry, panes, door, doorway } = shop, l = Math.hypot(bx - ax, by - ay), [dx, dy] = [(bx - ax) / l, (by - ay) / l], from = 0.2 + (entry?.wide ?? 0), s = doorway ?? from + ((door + 0.5) / panes) * (l - 0.2 - from), out = 0.6;
    shop.door = { ...(doorway ? { s } : { pane: door }), x: Math.round((ax + dx * s + dy * out) * 100) / 100, y: Math.round((ay + dy * s - dx * out) * 100) / 100, f: (Math.round((Math.atan2(-dy, dx) * 180) / Math.PI) + 360) % 360 };
    // One with a counter to be served at has a door on foot, which looks the other way.
    if (shop.enter !== 1) { shop.room = shop.enter; (scene.doors ??= []).push({ x: Math.round((ax + dx * s + dy * 0.2) * 100) / 100, y: Math.round((ay + dy * s - dx * 0.2) * 100) / 100, f: (shop.door.f + 180) % 360, does: shop.room }); }
    delete shop.enter; delete shop.doorway;
  }
}
