export const NAMES = { orange: "Orange", tea: "Flask of tea", crossword: "Crossword", chapter: "Chapter", doze: "Doze" };

export const OUT = {
  orange: "You start the peel and try to keep it in one piece.",
  tea: "You pour. Too hot. It's always too hot.",
  crossword: "One across. You write it in pen.",
  chapter: "Page 112. You have been on page 112 before.",
  doze: "Hat down. You'll just rest your eyes.",
};
export const DONE = {
  orange: "Orange finished. Your hands will smell of it till Friday.",
  tea: "Tea finished, warm to the last inch.",
  crossword: "Crossword done. Fourteen down is a guess, and it stays between us.",
  chapter: "Chapter finished. It was the brother all along.",
  doze: "You wake up warm, with the brim of your hat printed on your nose.",
};
export const LOST = {
  shade: {
    orange: "The sun's gone round. Nobody wants a cold orange.",
    tea: "The sun's gone round. The tea is cold.",
    crossword: "The sun's gone round, and you've lost the will for nine letters.",
    chapter: "The sun's gone round. You read the same line four times.",
    doze: "You wake up freezing, in the shade, with a pigeon looking at you.",
  },
  left: {
    orange: "You leave half an orange for the ants.",
    tea: "You tip the tea out on the grass.",
    crossword: "You fold up the crossword, unsolved.",
    chapter: "You turn down the corner of the page, like an animal.",
    doze: "You sit up. That didn't count as sleep.",
  },
};
export const USED = "You've done your thing here. Time for another bench.";

const LONG = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const dateWords = ({ y, m, d }) => LONG.format(Date.UTC(y, m - 1, d));
export const clockWords = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;

/** A seat by where it is, since the map gives benches no names. */
export function seatWords(world, seat) {
  const near = (x, y) => Math.hypot(seat.x - x, seat.y - y);
  const lake = Math.min(...world.water[0].map(([x, y]) => near(x, y))), pond = Math.min(...world.water.at(-1).map(([x, y]) => near(x, y)));
  const what = seat.kind === "table" ? "picnic table" : "bench";
  const place = near(515, 820) < 60 ? "by the mansion" : near(650, 955) < 40 ? "between the hedges" : near(602, 942) < 25 ? "by the long wall" : lake < 25 ? "on the lake" : lake < 75 ? "above the lake"
    : pond < 90 ? "by the far pond" : seat.y < 660 ? "on the south lawns" : seat.x > 1000 ? "along the woods" : "in the middle of the park";
  return `${what[0].toUpperCase()}${what.slice(1)} ${place}`;
}
