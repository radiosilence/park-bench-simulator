// What is said about the sky, and what is said instead when there is no sun or it is raining. Whatever is written on or
// under the picture has to be true in the weather it shows.
import { CAN as CAN_OF, DAMP as WETS } from "./sim/things.js";
import { dateWords } from "./words.js";

const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** A kind of day in a word or two, for the list, and for whose best it is. */
export const KIND = { clear: "clear", broken: "sun and cloud", grey: "grey", mist: "mist", snow: "snow", wet: "rain" };
export const BEST_IN = { clear: "", broken: " with cloud about", grey: " without the sun", mist: " in the mist", snow: " in the snow", wet: " in the rain" };

/** Today, by the day it is turning out to be, and as it might have been. */
const TODAYS = { clear: "Today's sun, minute for minute.", broken: "Today's sun and today's cloud, minute for minute.", grey: "Today's cloud, minute for minute. Nobody has the sun, so nobody loses it.", mist: "Today's mist, minute for minute, and what sun gets through it.", snow: "Today's snow, minute for minute.", wet: "Today's rain, minute for minute. It's the dry benches you're after." };
export const TODAY = (kind, cleared) => (cleared ? "Today, if somebody had moved the clouds." : TODAYS[kind]);
/** Any other date. `how` is `past` or `coming` for its own weather, `cleared` for a clear sky by choice, and `unknown` for one for want of anything better. */
export const ANY_DAY = (date, how) => `${dateWords(date)} ${date.y}, ${{ past: "with the weather it had", coming: "as the forecast has it", cleared: "with the clouds taken away", unknown: "under a clear sky, since nobody knows any better" }[how]}.`;

/** The cover, on a day that has none. */
export const NO_SUN = { grey: "There's no sun today. There's sitting to be had without it.", snow: "There's no sun today, only snow. There's sitting to be had in that.", wet: "There's no sun today, and it's a wet one. There's sitting to be had in that, too." };
export const LAST_SUN = (date) => `The last sun was on ${dateWords(date)}.`;

/** Said when the sky is changed under somebody on a bench. */
export const CLEARED = "Same bench, same day, and somebody's taken the clouds away.";
export const PUT_BACK = "Same bench, same day, with the weather it came with.";

/** The can as it is opened, by what it is like there. */
export const CAN = {
  rain: `Półcień, ${CAN_OF.strength}%. While it's cold, you won't mind the rain.`,
  dry: `Półcień, ${CAN_OF.strength}%. You're dry already, but it's good against the rain.`,
  cloud: `Półcień, ${CAN_OF.strength}%. No sun on it, so it'll stay cold.`,
  damp: `Półcień, ${CAN_OF.strength}%. Cold in the hand, warm in spirit. You stop minding the bench.`,
};
export const ANOTHER = "Another can. This one's just for drinking.";
export const SPENT_WET = "That's all a can can do about the rain. They're only for drinking now.";
/** What the bag says of a cold can when there is rain about. */
export const RAIN_PROOF = "rain-proof", DAMP_PROOF = "damp-proof";

/** The rain getting to somebody: how long they have, that it has, by what is out, and what to do about it. */
export const MOOD_WET = { chilly: (n) => `soaked in ${n} min`, cold: () => "too wet" };
export const SHADED_WET = { first: (n) => `It's raining, and it's landing on you. ${some(n, "minute")} before you're soaked.`, again: (n) => `Rain. ${some(n, "minute")} before it gets through.` };
/** The sun comes back out, and has gone round behind the cloud in the meantime. */
export const SHADED_BACK = (n) => `The sun's back, but it's moved on without you. ${some(n, "minute")} before you feel it.`;
/** What there is to be done about the rain. */
export const OTHER_END = "The other end's drier.", FIND_DRY = "Open a can, or get up and find somewhere drier.", FIND_DRIER = "Get up and find somewhere drier.";
export const WET = {
  orange: "You're soaked. The orange is having the time of its life.",
  tea: "You're soaked. There's more tea than there was, and less of it is tea.",
  coffee: "You're soaked. The lid's keeping the rain out of the coffee, which is more than you can say for the hat.",
  knitting: "You're soaked, and the scarf weighs what a dog weighs.",
  crossword: "You're soaked, and six across has run into nine down.",
  radio: "You're soaked. You're too wet to care who wins.",
  chapter: "You're soaked. The pages have started turning in lumps.",
  doze: "You wake up soaked, with a pigeon sheltering under your hat.",
  wings: "You're soaked. The chips have given up being chips.",
  burger: "You're soaked. The bun has taken on water.",
  pop: "You're soaked. There's rain in the pop, and it's not improved it.",
  crisps: "You're soaked. The crisps have gone quiet.",
  choc: "You're soaked. The foil's keeping the chocolate drier than you.",
  lolly: "You're soaked. The lolly's had worse.",
  cuppa: "You're soaked. The tea's getting deeper, and it isn't getting any stronger.",
  pint: "You're soaked. The pint's fuller than it was, and it isn't a better pint.",
  half: "You're soaked, and the half's on its way to being a pint.",
  short: "You're soaked. They'd charge you for that much water in it, some places.",
  soda: "You're soaked. The ice has made friends with the rain.",
  nuts: "You're soaked. The nuts have gone soft on you.",
  roll: "You're soaked. The roll's more of a sponge.",
  cake: "You're soaked, and there's a puddle on the icing.",
  none: "You're soaked. It's found the way in at the collar.",
};
export const WET_FIRST = "Nothing counts till you've dried off, or stopped minding.";
/** A wet bench, by what wetted it, said once in an afternoon, and what there is to be done about one. */
export const DAMP = {
  rain: "The bench is damp. So are you, now.", dew: "The bench is damp. It hasn't rained. It's just that sort of month.",
  frost: "There was frost on the bench. You've seen to that.", snow: "You brush the snow off the bench. Most of it.", raining: "The bench is as wet as you are.",
};
export const DRIES = "It'll dry under you, or there's the newspaper to sit on.";
export const PAPER = "The sports pages go under you, where they'll do some good.";
/** The bench getting to somebody, by what is out. */
export const DAMP_COLD = {
  orange: "The wet's got through your trousers. The orange isn't helping.",
  tea: "The wet's got through your trousers. The tea's warming the wrong end.",
  coffee: "The wet's got through your trousers. The coffee's no help, but you're wide awake for it.",
  knitting: "The wet's got through your trousers. You look at the scarf, and think about it.",
  radio: "The wet's got through your trousers. It's half time at both ends.",
  chapter: "The wet's got through your trousers. It's all right for them in the book.",
  doze: "You wake up damp, from the bottom up.",
  wings: "The wet's got through your trousers. The wings are the only dry thing here.",
  burger: "The wet's got through your trousers. You hold the burger a bit higher.",
  pop: "The wet's got through your trousers. The pop's cold, too, so nobody's helping.",
  crisps: "The wet's got through your trousers. The crisps are drier than you are.",
  choc: "The wet's got through your trousers. Chocolate only helps the top half.",
  lolly: "The wet's got through your trousers. You're having a lolly on a wet bench, and nobody made you.",
  cuppa: "The wet's got through your trousers. The tea's doing what it can from the other end.",
  pint: "The wet's got through your trousers. You didn't spill any, so that's not what it is.",
  half: "The wet's got through your trousers. Half a drink's no match for a whole bench.",
  short: "The wet's got through your trousers. The whisky's only going downhill as far as the belt.",
  soda: "The wet's got through your trousers, and you're drinking ice.",
  nuts: "The wet's got through your trousers. The nuts are bone dry, and you envy them.",
  roll: "The wet's got through your trousers. The roll's warm, for what it's worth to them.",
  cake: "The wet's got through your trousers. Cake's good, but it isn't a cushion.",
  none: "The wet's got through your trousers. You've been to beaches that were drier.",
};
export const SPENT_DAMP = "That's all a can can do about the bench. They're only for drinking now.";
/** Comfortable again, by what it is like now and whether it was the rain that had got to them. */
export const WARM = {
  cloud: ["The sun's gone in for everybody, so you stop minding.", "Cloud. It's nobody's sun now, and you can live with that."],
  dried: ["It's stopped, or you've stopped noticing. You drip, and forgive everybody.", "That's the worst of it wrung out."],
  dry: ["You're under something. You steam a bit.", "Dry overhead. The rest'll follow."],
  soaked: ["You're as wet as you're going to get. After that it's just sitting.", "There's no more of you left to get wet. You stop minding."],
  can: ["You can't feel the rain. You can hardly feel your ears.", "Rain outside, lager inside. It evens out."],
  bench: ["The bench has dried. Your trousers have it now.", "You've warmed the bench up. It never said thank you."],
  sun: ["The sun's on you. You steam like a horse.", "Sun, on wet wool. You smell like a school trip, and you don't care."],
};
/** The rain leaving off, after a good while of it. */
export const STOPPED = { town: "The rain's stopped. The pavement smells of pennies.", park: "The rain's stopped. The whole park smells of its own floor." };
/** Settling in, where there is something to be said for it. */
export const SETTLED = { dry: "Settled, and dry. You can hear it not landing on you.", rain: "Settled, in the wet.", damp: "Settled, on a damp bench.", still: "Settled. There's no sun to lose, so nothing's going to move you but you." };
/** What was finished out in the rain with it running down their neck, and a doze with no sun to wake up to. */
export const DONE_WET = { orange: "Orange finished. Most of the juice was rain.", tea: "Tea finished. It took a while to get to the bottom of, with the rain topping it up.", coffee: "Coffee finished. The cup went soft before you did.", wings: "Wings finished. You drink the last of the chips.", burger: "Burger finished. The bun went first.", pop: "Pop finished. It lasted longer than you'd think, with the rain helping.", crisps: "Crisps finished. The last few were more of a soup.", choc: "Chocolate finished. The rain couldn't get at it, and you could.", lolly: "Lolly finished. You couldn't say how much of that was rain.", cuppa: "Tea finished. It rained in it the whole way down, and it was still tea.", doze: "You wake up wet through. It turns out you can sleep in anything.", pint: "Pint finished. It took longer than it should have, with the refills.", half: "Half finished. It rained you another quarter.", short: "Whisky and water finished. You didn't ask for the water.", soda: "Cola finished. The last of it was mostly weather.", nuts: "Nuts finished. The last few were more like beans.", roll: "Roll finished. You drank the end of it.", cake: "Cake finished. It ended up as pudding." };
export const DOZED = "You wake up with the brim of your hat printed on your nose, and nothing's changed. Lovely.";

export const SHUFFLED = {
  sun: "You shuffle along, into the sun.", leaves: "You shuffle along, under the leaves.", shade: "You shuffle along, into the shade.", cloud: "You shuffle along. It's the same cloud at this end.",
  rain: "You shuffle along. It's raining at this end.", dry: "You shuffle along, and it's dry at this end.",
};
/** Said on getting up, when there is no sun to pick one by. */
export const PICK = { cloud: "Pick a bench. There are no shadows to go by just now. The walk takes time.", still: "Pick a bench, any bench. There's no sun to lose. The walk takes time.", rain: "Pick a dry bench, if there is one. The walk takes time." };
export const HIDDEN = "The mist has the far ones.";
export const TOO_FAR = "You can't see that one from here.";

/** What somebody has said about a bench: aloud, and on its sign. */
export const TOLD_DRY = (place, until) => `“${place} stays dry till ${until},” they say. “I've been coming here years.”`;
export const SIGN = { sun: (until) => `sun till ${until}, they said`, cloud: (until) => `no shade till ${until}, they said`, dry: (until) => `dry till ${until}, they said` };
/** How the wood of a bench looks from above, by how wet it is and what wetted it, where any of them is wet. */
export const WOOD = (wet, why) => (wet <= WETS.felt ? "looks dry" : why === "snow" ? "has snow on it" : why === "frost" ? "has frost on it" : wet > 0.6 ? "looks wet" : "looks damp");
/** What a crow on a bench means, when it is raining. */
export const SCOUT_DRY = (name) => `${name} has gone ahead and sat on one. In the rain, a crow only picks a bench that's going to stay dry.`;

/** How a twig did, when cloud was over it at the time. */
export const TWIG_HIDDEN = {
  right: "Ten minutes, on the nose. There's cloud over it, so you'll have to take the shade's word.",
  early: (m) => `There's cloud over it, but the shade got there in ${some(m, "minute")}. It's quicker than it looks.`,
  late: "Ten minutes, and the shade isn't there yet, though with this cloud you wouldn't know.",
};

/** Where somebody is, for whoever cannot see it. */
export const HERE = { cloud: "The sun is behind cloud, and nobody is in the shade.", still: "There is no sun, and no shade.", rain: "It is raining, and there is nothing over you.", dry: "It is raining, and you are dry where you are.", damp: "The bench is wet." };

/** Something for the back of the card. */
export const CARD = {
  soaked: "Got soaked. It's only water.", rain: "It rained, and I sat there and let it.", still: "There was no sun, so nobody had to move for it.",
  sunset: (time) => `The sun went down at ${time}, by all accounts.`, left: (time, wet) => `Went home at ${time} and left the rest of the ${wet ? "rain" : "day"} for you.`,
};
export const STRIP = "What you sat in, minute by minute";

/** Somebody in a good coat, held up by a slow tune with no sun to look at. */
export const COAT_WAITS = "Somebody in a good coat stops, looks at the sky, and forgets to be annoyed.";
