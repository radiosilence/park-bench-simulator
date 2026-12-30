// When each shop opens and shuts. None of it is known: the hours are usual ones for the trade, moved by up to half an hour so that a row of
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
const OPENS = {
  [h(7)]: ["bakery", "sandwiches", "cafe", "coffee", "newsagent", "convenience", "supermarket", "groceries", "nursery", "car repair"],
  [h(10)]: ["hairdresser", "hair", "barber", "nails", "beauty", "massage", "money and haircuts", "bookmaker", "furniture", "carpets", "beds", "second-hand goods", "pawnbroker"],
  [h(11, 15)]: ["restaurant", "tacos", "halal food", "desserts", "off licence", "inn", "shisha lounge", "theatre", "noodles", "kebabs", "doner", "pizza", "take away", "fried chicken", "chicken"],
};
const byTrade = (list) => new Map(Object.entries(list).flatMap(([at, trades]) => trades.map((trade) => [trade, +at]))), SHUT = byTrade(USUAL), OPEN = byTrade(OPENS);

/** Gives every front its `hours`: when it `opens` and `shuts`, in minutes after midnight and on past 1440, or that it is open `always`. */
export function hours(scene) {
  let n = 0;
  for (const shop of scene.shops) {
    if (!shop.open || shop.open === "shutter") continue;
    const [x, y] = shop.wall, chance = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1, moved = (usual, by, step) => Math.round((usual + (by - 0.5) * 2 * HALF) / step) * step;
    shop.hours = shop.trade === "food centre" ? { always: 1 } : { opens: moved(OPEN.get(shop.trade) ?? h(9), (chance * 7) % 1, 15), shuts: moved(SHUT.get(shop.trade) ?? h(18), chance, 5), guess: 1 };
    n++;
  }
  return n;
}
