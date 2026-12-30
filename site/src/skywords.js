// What is said about the sky, and what is said instead when there is no sun or it is raining. Whatever is written on or
// under the picture has to be true in the weather it shows.
import { HOLD } from "./sim/things.js";
import { dateWords } from "./words.js";

const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** A kind of day in a word or two, for the list, and for whose best it is. */
export const KIND = { clear: "clear", broken: "sun and cloud", grey: "grey", mist: "mist", snow: "snow", wet: "rain" };
export const BEST_IN = { clear: "", broken: " with cloud about", grey: " without the sun", mist: " in the mist", snow: " in the snow", wet: " in the rain" };

/** Today, by the day it is turning out to be, and as it might have been. */
const TODAYS = { clear: "Today's sun, minute for minute.", broken: "Today's sun and today's cloud, minute for minute.", grey: "Today's cloud, minute for minute. Nobody has the sun, so nobody loses it.", mist: "Today's mist, minute for minute, and what sun gets through it.", snow: "Today's snow, minute for minute.", wet: "Today's rain, minute for minute. It's the dry benches you're after." };
export const TODAY = (kind, cleared) => `${cleared ? "Today, if somebody had moved the clouds." : TODAYS[kind]} Everybody gets the same seat and the same cats.`;
/** Any other date. `how` is `past` or `coming` for its own weather, `cleared` for a clear sky by choice, and `unknown` for one for want of anything better. */
export const ANY_DAY = (date, how) => `${dateWords(date)} ${date.y}, ${{ past: "with the weather it had", coming: "as the forecast has it", cleared: "with the clouds taken away", unknown: "under a clear sky, since nobody knows any better" }[how]}.`;

/** The cover, on a day that has none. */
export const NO_SUN = { grey: "There's no sun today. There's sitting to be had without it.", snow: "There's no sun today, only snow. There's sitting to be had in that.", wet: "There's no sun today, and it's a wet one. There's sitting to be had in that, too." };
export const LAST_SUN = (date) => `The last sun was on ${dateWords(date)}.`;

/** Said when the sky is changed under somebody on a bench. */
export const CLEARED = "Same bench, same day, and somebody's taken the clouds away.";
export const PUT_BACK = "Same bench, same day, with the weather it came with.";

/** The can as it is opened, by what it is like there. */
const KEEPS = `While it's cold you won't mind the`;
export const CAN = {
  rain: `Cold from the bag, and the rain's no warmer. ${KEEPS} wet, not for ${HOLD} minutes anyway.`,
  dry: `Cold from the bag, and it'll stay cold in here. ${KEEPS} rain either, not for ${HOLD} minutes anyway.`,
  cloud: `Cold from the bag, and with no sun on it, it'll stay cold. ${KEEPS} shade either, if there's any to mind.`,
};
export const ANOTHER = "Another can. The weather's had the best of you already, so this one's just for drinking.";
export const SPENT_WET = "The can's done all it can about the rain. They're only for drinking now.";
/** What a cold can is still good for, on its button. */
export const CAN_LEFT = (n) => `${n} min rain`;

/** The rain getting to somebody: how long they have, that it has, by what is out, and what to do about it. */
export const MOOD_WET = { chilly: (n) => `soaked in ${n} min`, cold: () => "too wet to count" };
export const SHADED_WET = { first: (n) => `That's rain, and it's landing on you. You've ${some(n, "minute")} before you're soaked, and nothing counts when you're soaked.`, again: (n) => `Rain. ${some(n, "minute")} before it gets through.` };
/** The sun comes back out, and has gone round behind the cloud in the meantime. */
export const SHADED_BACK = (n) => `The sun's back, but not here. It moved on while nobody could see. ${some(n, "minute")} before you feel it.`;
export const WET = {
  orange: "You're soaked. The orange is having the time of its life.",
  tea: "You're soaked. There's more tea than there was, and less of it is tea.",
  knitting: "You're soaked, and the scarf weighs what a dog weighs.",
  crossword: "You're soaked, and six across has run into nine down.",
  radio: "You're soaked. You're too wet to care who wins.",
  chapter: "You're soaked. The pages have started turning in lumps.",
  doze: "You wake up soaked, with a pigeon sheltering under your hat.",
  none: "You're soaked. It's found the way in at the collar.",
};
export const WET_FIRST = "Nothing counts till you've stopped minding. Find a bench with a roof over it, or a tree with its leaves on, or open a cold can. Or sit it out: sooner or later you're as wet as you'll get.";
/** Comfortable again, by what it is like now and whether it was the rain that had got to them. */
export const WARM = {
  cloud: ["The sun's gone in for everybody, so you stop minding.", "Cloud. It's nobody's sun now, and you can live with that."],
  dried: ["It's stopped, or you've stopped noticing. You drip, and forgive everybody.", "That's the worst of it wrung out."],
  dry: ["You're under something. You steam a bit.", "Dry overhead. The rest'll follow."],
  soaked: ["You're as wet as you're going to get. After that it's just sitting.", "There's no more of you left to get wet. You stop minding."],
  can: ["You can't feel the rain. You can hardly feel your ears.", "Rain outside, lager inside. It evens out."],
  sun: ["The sun's on you. You steam like a horse.", "Sun, on wet wool. You smell like a school trip, and you don't care."],
};
/** Settling in, where there is something to be said for it. */
export const SETTLED = { dry: "Settled, and dry. You can hear it not landing on you.", rain: "Settled, in the wet.", still: "Settled. There's no sun to lose, so nothing's going to move you but you." };
/** What was finished out in the rain with it running down their neck, and a doze with no sun to wake up to. */
export const DONE_WET = { orange: "Orange finished. Most of the juice was rain.", tea: "Tea finished. It took a while to get to the bottom of, with the rain topping it up.", doze: "You wake up wet through. It turns out you can sleep in anything." };
export const DOZED = "You wake up with the brim of your hat printed on your nose, and nothing's changed. Lovely.";

export const SHUFFLED = {
  sun: "You shuffle along, into the sun.", leaves: "You shuffle along, under the leaves.", shade: "You shuffle along, into the shade.", cloud: "You shuffle along. It's the same cloud at this end.",
  rain: "You shuffle along. It's raining at this end.", dry: "You shuffle along, and it's dry at this end.",
};
/** Said on getting up, by what there is to go by. */
export const FROM_ABOVE = { sun: "Every shadow as it is now.", cloud: "No shadows to go by just now.", still: "There's no sun to go by, so they're all as good as each other.", rain: "It's raining on the lot, bar whatever's under something." };
export const PICK = "Pick a bench; the walk costs daylight.";
export const HIDDEN = "The mist has the far ones.";
export const TOO_FAR = "You can't see that one from here.";

/** What somebody has said about a bench: aloud, and on its sign. */
export const TOLD_DRY = (place, until) => `“${place} stays dry till ${until},” they say. “I've been coming here years.”`;
export const SIGN = { sun: (until) => `sun till ${until}, they said`, cloud: (until) => `no shade till ${until}, they said`, dry: (until) => `dry till ${until}, they said` };
/** What a crow on a bench means, when it is raining. */
export const SCOUT_DRY = (name) => `${name} has gone ahead and sat on a bench. In the rain a crow won't sit on one unless it's dry there for three quarters of an hour.`;

/** Looking back and ahead, and reckoning, without an edge to go by. */
export const NO_EDGE = "No sun, so no shade to look at";
/** How a twig did, when cloud was over it at the time. */
export const TWIG_HIDDEN = {
  right: "Ten minutes, on the nose. There's cloud over it, so you'll have to take the shade's word.",
  early: (m) => `There's cloud over it, but the shade got there in ${some(m, "minute")}. It's quicker than it looks.`,
  late: "Ten minutes, and the shade isn't there yet, though with this cloud you wouldn't know.",
};

/** Where somebody is, for whoever cannot see it. */
export const HERE = { cloud: "The sun is behind cloud, and nobody is in the shade.", still: "There is no sun, and no shade.", rain: "It is raining, and there is nothing over you.", dry: "It is raining, and you are dry where you are." };

/** Something for the back of the card. */
export const CARD = { wet: "Got soaked, sat there, and stopped minding.", still: "No sun all afternoon, so nobody had to move for it.", dry: "It rained all afternoon and I sat there and let it." };
export const STRIP = "What you sat in, minute by minute";

/** Somebody in a good coat, held up by a slow tune with no sun to look at. */
export const COAT_WAITS = "Somebody in a good coat stops, looks at the sky, and forgets to be annoyed.";
