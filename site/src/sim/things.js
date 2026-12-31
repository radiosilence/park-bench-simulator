/**
 * Everything in the bag, which is the same every afternoon, and the minutes each takes to see through. Any of it can come
 * out on any bench, at any time and as often as wanted, and none of it is worth more than sitting there with nothing.
 */
export const THINGS = {
  orange: { minutes: 6, endless: true },
  tea: { minutes: 20, endless: true },
  coffee: { minutes: 22, endless: true },
  lager: { minutes: 25, endless: true },
  knitting: { minutes: 28 },
  crossword: { minutes: 25 },
  radio: { minutes: 45 },
  chapter: { minutes: 20 },
  doze: { minutes: 75 },
};
export const KINDS = Object.keys(THINGS);
/**
 * What is to be had over a counter. Whoever has been given one has it in the bag for the rest of the afternoon, like everything else in there.
 * `goes` is in how many sips or bites it can be had where it was bought, and `ml` and `strength` are for what has alcohol in it.
 */
export const FARE = {
  wings: { minutes: 16, endless: true },
  burger: { minutes: 10, endless: true },
  pop: { minutes: 18, endless: true },
  crisps: { minutes: 9, endless: true, goes: 9 },
  choc: { minutes: 7, endless: true },
  lolly: { minutes: 8, endless: true },
  cuppa: { minutes: 18, endless: true, goes: 9 },
  roll: { minutes: 10, endless: true, goes: 6 },
  cake: { minutes: 9, endless: true, goes: 6 },
  pint: { minutes: 26, endless: true, goes: 8, ml: 568, strength: 4.2 },
  half: { minutes: 14, endless: true, goes: 4, ml: 284, strength: 4.2 },
  short: { minutes: 10, endless: true, goes: 3, ml: 25, strength: 40 },
  soda: { minutes: 15, endless: true, goes: 6 },
  nuts: { minutes: 10, endless: true, goes: 8 },
};
export const FARES = Object.keys(FARE);
/** The most minutes that a thing has ever taken, of those that take fewer now. An older save may have one of them half done. */
export const LASTED = { orange: 12, crossword: 35, chapter: 50 };
/** Everything a hand can have out on a bench. */
export const ALL = { ...THINGS, ...FARE };
/** What there is always more of in the bag, and can be asked for over a counter all the same. */
export const STAPLES = ["lager", "tobacco", "lighter", "coffee"];
/** What each counter has, by the name its door has in the scene's list `doors`. */
export const COUNTERS = { chicken: ["wings", "burger", "pop"], grocer: ["lager", "pop", "crisps", "choc", "tobacco", "lighter", "cuppa", "lolly"], cafe: ["coffee", "cuppa", "roll", "cake"], pub: ["pint", "half", "short", "soda", "crisps", "nuts"] };
/** The same in month `m`: from May to September a grocer has an ice lolly, and for the rest of the year a cup of tea. */
export const stockOf = (room, m) => COUNTERS[room].filter((kind) => room !== "grocer" || kind !== (m >= 5 && m <= 9 ? "cuppa" : "lolly"));
export const RULES = 2; // goes up when an afternoon begun under the last rules cannot be gone on with
export const SETTLE = 5; // minutes on a bench before sitting there counts
export const CHILL = 3; // minutes of full shade before a sitter is cold
export const WARMS = 12; // minutes of full sun before a can is warm
export const WAITS = 2; // minutes somebody stands there before taking it for a no
export const DOG = 2; // times as long, with a dog lying on your feet
export const HOLD = THINGS.lager.minutes; // minutes of an afternoon, in shade or under leaves, that a sitter with a cold can does not mind
export const HELD = 3; // how a minute of those goes down among the light sat in
export const CLOUD = 4, RAIN = 5; // the same for a minute with no sun to be out of, and for one out in the rain
export const DARK = 6, LAMP = 7; // the same after sunset, and for one in the light of a lamp or a shop
export const SOAKED = 3; // millimetres an hour that wets a sitter as fast as full shade chills one
export const PEACE = 25; // minutes of being soaked on a bench after which a sitter stops minding
export const DAMP = { felt: 0.15, chills: 1, dries: 20 }; // how wet a bench has to be to be felt, the harm a wet one does in a minute, and the minutes it takes to dry under somebody
export const STORY = { parts: 4, every: 5, stays: 32 }; // how many parts whoever sits down tells one in, the minutes between, and how long they stay where there is no sun to go home by
export const CLUE = 4; // minutes a solved clue takes off the crossword
export const CLUES = 3;
export const CAN = { ml: 500, strength: 5, swig: 50 }; // strength in per cent by volume
export const SIP = 2; // minutes' worth of a cup of coffee in a sip
/** How hot a coffee is that was got so many minutes ago, from 1 down to 0, on a day of `temp` degrees. A paper cup keeps nothing in for long. */
export const heatOf = (minutes, temp = 12) => 0.5 ** (minutes / Math.max(5, 7 + temp * 0.35));
/** Units of alcohol: millilitres times strength in per cent, divided by a thousand. */
export const unitsIn = (ml, strength = CAN.strength) => (ml * strength) / 1000;
/** The units in the whole of something from a counter: none in most of it. */
export const unitsOf = (kind) => { const { ml = 0, strength = 0 } = FARE[kind] ?? {}; return unitsIn(ml, strength); };

/** The harm a minute of the night does, by the temperature: none on a warm one, enough to be cold after 40 minutes at ten degrees, and after 10 at freezing. */
export const nip = (temp) => (temp >= 13 ? 0 : temp > 10 ? 0.025 * (13 - temp) : Math.min(1, 0.075 + 0.0225 * (10 - temp)));

export const TWIG = 10; // minutes ahead a twig is planted for
export const NEAR_ENOUGH = 2.5; // minutes out it may be and still count
export const BACK = { seat: 10, above: 30 }, AHEAD = 30; // minutes seen by looking back, and by looking ahead

/**
 * Where the little speaker stands, from the middle of the bench: along it, ahead of it and above the ground, in metres.
 * It has the empty side of a bench with a back, the outer end of one without, and the near edge of a table.
 */
export const speakerSpot = ({ back, table }, end) => (table ? [end * 0.74, -0.62, 0.761] : back ? [end * -0.07, -0.13, 0.468] : [end * 0.76, -0.12, 0.468]);

/**
 * London minutes that pass in a second of play. A minute on the bench is a minute outside, except with your eyes shut, or
 * for as long as somebody holds the picture; whoever stands there asking is `asked` for a while even then.
 */
export const PACE = { real: 1 / 60, doze: 1.35, hurry: 5, asked: 0.2 };
