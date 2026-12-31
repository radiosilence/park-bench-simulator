// When each shop opens and shuts. None of it is known: the hours are usual ones for the trade, moved by up to half an hour so that a row of
// fronts goes out one at a time, and marked as guesses. A front never shuts in the same five minutes as another within forty metres. Some have a shutter. The food centre is the exception, which says on its front that it never shuts.

const HALF = 30, NEAR = 40, h = (hour, minute = 0) => hour * 60 + minute;
const USUAL = {
  [h(17)]: ["accountants", "nursery", "funeral directors", "estate agent", "bank", "tuition", "sandwiches", "car repair"],
  [h(17, 45)]: ["books", "baby goods", "party goods", "furniture", "carpets", "beds", "housewares", "optician", "photographs", "second-hand goods", "gold and loans", "pawnbroker", "double glazing", "bakery", "parcels"],
  [h(18, 30)]: ["butcher", "greengrocer", "pound shop", "dry cleaners", "chemist", "cakes", "phones"],
  [h(19, 30)]: ["hairdresser", "hair", "barber", "nails", "beauty", "massage", "smoothies", "money and haircuts", "newsagent", "coffee", "cafe"],
  [h(22)]: ["supermarket", "groceries", "bookmaker", "church hall", "noodles"],
  [h(23)]: ["restaurant", "tacos", "halal food", "desserts", "off licence", "convenience", "inn", "shisha lounge", "theatre"],
  [h(24, 15)]: ["kebabs", "doner", "pizza", "take away"],
  [h(26, 15)]: ["fried chicken", "chicken"],
};
const OPENS = {
  [h(7)]: ["bakery", "sandwiches", "cafe", "coffee", "newsagent", "convenience", "supermarket", "groceries", "nursery", "car repair"],
  [h(10)]: ["hairdresser", "hair", "barber", "nails", "beauty", "massage", "money and haircuts", "bookmaker", "furniture", "carpets", "beds", "second-hand goods", "pawnbroker"],
  [h(11, 15)]: ["restaurant", "tacos", "halal food", "desserts", "off licence", "inn", "shisha lounge", "theatre", "noodles", "kebabs", "doner", "pizza", "take away", "fried chicken", "chicken"],
};
const OPEN_FACED = new Set(["supermarket", "bank", "estate agent", "inn", "theatre", "church hall", "funeral directors", "accountants", "restaurant", "nursery", "tuition", "vacant", "food centre"]); // and the trades that leave the window to be looked at
const byTrade = (list) => new Map(Object.entries(list).flatMap(([at, trades]) => trades.map((trade) => [trade, +at]))), SHUT = byTrade(USUAL), OPEN = byTrade(OPENS);

/** Those that keep hours of their own, by trade. The inn's are what its website gives for a weekday, with twenty minutes to drink up in. */
const KEEPS = { inn: { opens: h(11), shuts: h(23, 20) } };

/** Gives every front its `hours`: when it `opens` and `shuts`, in minutes after midnight and on past 1440, or that it is open `always`. */
export function hours(scene) {
  let n = 0;
  for (const shop of scene.shops) {
    if (!shop.open || shop.open === "shutter") continue;
    const [x, y] = shop.wall, chance = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1, moved = (usual, by, step) => Math.round((usual + (by - 0.5) * 2 * (SHUT.has(shop.trade) ? HALF : HALF * 2)) / step) * step;
    shop.hours = shop.trade === "food centre" ? { always: 1 } : KEEPS[shop.trade] ? { ...KEEPS[shop.trade], guess: 1 } : { opens: moved(OPEN.get(shop.trade) ?? h(9), (chance * 7) % 1, 15), shuts: moved(SHUT.get(shop.trade) ?? h(18), chance, 5), guess: 1 };
    n++;
  }
  // Whoever shuts first keeps their time, and the next along waits for a gap.
  const middle = ({ wall: [a, b, c, d] }) => [(a + c) / 2, (b + d) / 2], done = scene.shops.filter((s) => KEEPS[s.trade]);
  for (const shop of scene.shops.filter((s) => s.hours?.shuts && !KEEPS[s.trade]).sort((a, b) => a.hours.shuts - b.hours.shuts)) {
    const [x, y] = middle(shop), taken = new Set(done.filter((o) => { const [u, v] = middle(o); return Math.hypot(u - x, v - y) < NEAR; }).map((o) => o.hours.shuts));
    while (taken.has(shop.hours.shuts)) shop.hours.shuts += 5;
    done.push(shop);
    if (shop.open === "glass" && !OPEN_FACED.has(shop.trade) && Math.abs(Math.sin(x * 4.1 + y * 9.7) * 9176.3) % 1 < 0.65) shop.hours.roller = 1;
  }
  return n;
}
