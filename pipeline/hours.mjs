// When each shop shuts. None of it is known: the hours are usual ones for the trade, moved by up to half an hour so that a row of
// fronts goes out one at a time, and marked as guesses. The food centre is the exception, which says on its front that it never shuts.

const HALF = 30, h = (hour, minute = 0) => hour * 60 + minute;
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
const TRADES = new Map(Object.entries(USUAL).flatMap(([at, trades]) => trades.map((trade) => [trade, +at])));

/** Gives every front its `hours`: when it `shuts`, in minutes after midnight and on past 1440, or that it is open `always`. */
export function hours(scene) {
  let n = 0;
  for (const shop of scene.shops) {
    if (!shop.open || shop.open === "shutter") continue;
    const [x, y] = shop.wall, chance = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    shop.hours = shop.trade === "food centre" ? { always: 1 } : { shuts: Math.round(((TRADES.get(shop.trade) ?? h(18)) + (chance - 0.5) * 2 * HALF) / 5) * 5, guess: 1 };
    n++;
  }
  return n;
}
