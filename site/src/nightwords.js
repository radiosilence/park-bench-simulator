// What is said after sunset, and what is said then instead of the words about the sun and the shade.
import { CAN as CAN_OF } from "./sim/things.js";

const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The one line there is as the sun goes down, by whether there was any to see. */
export const SUNSET = {
  seen: ["That's the sun gone. The bench is still here.", "There goes the sun. Nobody's asked you to go with it.", "And that's the sun. It did what it could."],
  hidden: ["Somewhere behind all that, the sun's gone down.", "It's got dark while you weren't looking."],
};
/** The cover and the list, when it is dark out already. */
export const COVER = "It's dark out, and the bench is free.";
export const NO_SUN = "The sun's gone down for today. There's sitting to be had in the dark, too.";
export const TONIGHT = { name: "Tonight", words: "Tonight, from this minute, with the weather it's got." };

/** The cold of the night: how long there is before it is felt, that it is felt, by what is out, and what there is to be done about it. */
export const CHILLY = { first: (n) => `The cold's coming up through the bench. ${some(n, "minute")} before you feel it.`, again: (n) => `It's getting cold. ${some(n, "minute")} before you feel it.` };
export const COLD = {
  orange: "It's too cold for an orange. The orange agrees.",
  knitting: "Your hands have gone. The scarf's just going to have to wait for them.",
  crossword: "Your pen's stopped working, and so have you.",
  radio: "You're too cold to care who wins. They've got floodlights, at least.",
  chapter: "You turn two pages at once, with a hand you can't feel.",
  wings: "The wings went cold first, and you've gone the same way.",
  burger: "You're colder than the burger, and that's been out of the shop a while.",
  pop: "You're holding a cold can, in the dark, in the cold. Nobody made you.",
  doze: "You wake up cold, and it's still night.",
  none: "The cold's got in. It started at the feet.",
};
export const COLD_FIRST = "Nothing counts till you've warmed up.";
export const FIND = "Tea would do it, or a can, or a bench with a lit shop by it.", FIND_PARK = "Tea would do it, or a can.";
export const SPENT = "That's all a can can do about the cold. They're only for drinking now.";
/** Warm again, by what has done it. */
export const WARM = {
  company: ["Two on a bench is warmer than one. That's just physics.", "You've stopped shivering. Somebody's in the way of the wind."],
  dog: ["The dog's as good as a hot water bottle, and better company.", "Your feet are back. The dog had them all along."],
  cup: ["Both hands round it. That's better.", "You can feel it going down, and then you can feel your hands."],
  music: ["You've been nodding along, and it's got the blood going.", "Can't be cold with this on."],
  window: ["The light from the shop's got a bit of warmth in it, or you've decided it has.", "That's better. You can nearly read by it."],
  none: ["You've got used to it.", "That's better. You couldn't say why."],
};
/** The can as it is opened, and what the bag says of a cold one. */
export const CAN = `Półcień, ${CAN_OF.strength}%. It's as cold as you are, and it takes your mind off it.`, PROOF = "cold-proof";
export const SETTLED = ["Settled, in the dark.", "Settled. Nothing's going to move you now but you.", "That's you in for the evening."];
export const DOZED = "You wake up, and it's still dark. Nobody's taken your shoes.";
export const SHUFFLED = { dark: "You shuffle along. It's just as dark at this end.", lamp: "You shuffle along, under the light." };
export const PICK = "Pick a bench. They're all in the dark, but some have a light by them. The walk takes time.", PICK_PARK = "Pick a bench. They're all as dark as each other. The walk takes time.";
/** What somebody has said about a bench, aloud and on its sign, with when the last light by it goes out, if it does. */
export const TOLD = (place, until) => (until ? `“${place} has a light by it till ${until},” they say. “After that it's you and the buses.”` : `“${place} has a light by it all night,” they say. “They wouldn't know how to turn it off.”`);
export const SIGN = (until) => (until ? `lit till ${until}, they said` : "lit all night, they said");
/** Something to read, or to do with the hands, by a lamp or without one. */
export const BY_LAMP = { chapter: "The lamp's just about enough to read by. You hold the page up to it.", crossword: "You fill it in by lamplight, and hope that's a four." };
export const NO_LIGHT = { chapter: "You can't see the page. You remember roughly how it goes.", crossword: "You can't see the clues, so any answer will do.", knitting: "You don't need to see it. Your hands know the way." };
/** Where somebody is, for whoever cannot see it. */
export const HERE = { dark: "The sun has set, and it is dark here.", lamp: "The sun has set. You are in the light of a lamp.", window: "The sun has set. There is a lit shop close by." };

/** The fox, by what it has just done. */
export const FOX = {
  looks: ["A fox has stopped to look at you. It isn't sure what you're for.", "There's a fox. It's looking at you as if you're on its bench."],
  eats: ["It eats that without taking its eyes off you.", "Gone. The fox looks at your hands, to see if they do that again."],
  takes: ["It takes that one with it. No thank you, no nothing.", "The fox goes off with it, like somebody with a train to catch."],
  goes: ["The fox has seen enough.", "The fox goes on with its round. You weren't on it."],
  bolts: ["The fox was there, and then it wasn't."],
};

/** It is light again, and another day, on the same bench. */
export const DAWN = "It's got light. Same bench, new day, and everything's where you left it.";
export const GOING = (warm, after) => `Home, with ${warm ? `${some(warm, "minute")} well spent, and ${after} after dark` : `${some(after, "minute")} well spent in the dark`}? Press it again if you mean it.`;
/** What is counted, beside the bench: the minutes before sunset, and those since. */
export const TALLY = (warm, after) => (!after ? `${warm} min` : warm ? `${warm} + ${after} min` : `${after} min`);

/** The back of the card. */
export const CARD = {
  both: (warm, after) => `${some(warm, "minute")} before the sun went down, and ${after} after it.`,
  dark: "It was dark when I sat down.",
  stayed: (time, shut) => `Stayed till ${time}.${shut ? ` The last window went dark at ${shut}, and nobody minded.` : ""}`,
  dawn: "Stayed till it got light again. It does, in the end.",
};
export const DOZED_CARD = "Slept on a bench in the middle of the night and nobody rang the council.";
