/**
 * Everything that may turn up in the bag, and the minutes it takes. All of it wants sun except the lager, which wants
 * shade: the sun warms it on the bench, and the bag warms it by itself, so it only counts if opened within `keeps` minutes.
 * What is `endless` can be had again and again, on any bench. Only the first, on a bench not yet used, earns its minutes.
 */
export const THINGS = {
  orange: { minutes: 12, endless: true },
  tea: { minutes: 20, endless: true },
  lager: { minutes: 25, endless: true, cold: true, keeps: 110 },
  knitting: { minutes: 28 },
  crossword: { minutes: 35 },
  radio: { minutes: 45 },
  chapter: { minutes: 50 },
  doze: { minutes: 75 },
};
export const KINDS = Object.keys(THINGS);
export const CHILL = 3; // minutes of full shade that spoil a thing
export const DOG = 2; // times as long, with a dog lying on your feet
export const CLUE = 4; // minutes a solved clue takes off the crossword
export const CLUES = 3;
export const CAN = { ml: 500, strength: 5, swig: 50 }; // strength in per cent by volume
/** Units of alcohol: millilitres times strength in per cent, divided by a thousand. */
export const unitsIn = (ml, strength = CAN.strength) => (ml * strength) / 1000;
export const EARLY = 0.5; // share of the minutes kept by packing up before the end

export const TWIG = 10; // minutes ahead a twig is planted for
export const NEAR_ENOUGH = 2.5; // minutes out it may be and still count
export const BACK = { seat: 10, above: 30 }, AHEAD = 30; // minutes seen by looking back, and by looking ahead

/**
 * Where the little speaker stands, from the middle of the bench: along it, ahead of it and above the ground, in metres.
 * It has the empty side of a bench with a back, the outer end of one without, and the near edge of a table.
 */
export const speakerSpot = ({ back, table }, end) => (table ? [end * 0.74, -0.62, 0.761] : back ? [end * -0.07, -0.13, 0.468] : [end * 0.76, -0.12, 0.468]);

/** London minutes that pass in a second of play with each thing out. Time goes quicker in a good book. */
export const PACE = { idle: 0.3, orange: 0.32, tea: 0.4, lager: 0.42, knitting: 0.45, crossword: 0.45, radio: 0.6, chapter: 0.65, doze: 1.35, hurry: 5 };
