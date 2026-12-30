import { REGULARS } from "./regularwords.js";
import { SITTERS } from "./sim/regulars.js";
import { THINGS, CAN, unitsIn } from "./sim/things.js";

const plain = (n) => String(+n.toFixed(2));

export const NAMES = { orange: "Orange", tea: "Flask of tea", lager: "Can of lager", knitting: "Knitting", crossword: "Crossword", radio: "The football", chapter: "Chapter", doze: "Doze" };

export const OUT = {
  orange: "You start the peel and try to keep it in one piece.",
  tea: "You pour. Too hot. It's always too hot.",
  lager: `Półcień, ${CAN.strength}%. Cold from the bag. Keep it out of the sun or you'll be drinking soup.`,
  knitting: "Row one. It's a scarf. It has always been a scarf.",
  crossword: "You do it in pen.",
  radio: "Second half. You turn it down so nobody knows you care.",
  doze: "Hat down. You'll just rest your eyes.",
};
export const DONE = {
  orange: "Orange finished. Your hands will smell of it till Friday.",
  tea: "Tea finished, warm to the last inch.",
  lager: "Twenty-five minutes in the shade with a cold can. That's all anybody's after.",
  knitting: "Eight inches of scarf. Somebody's getting it for Christmas.",
  crossword: "Crossword done. Fourteen down is a guess, and it stays between us.",
  radio: "Full time. You breathe out for the first time since the hour mark.",
  chapter: "End of the chapter.",
  doze: "You wake up warm, with the brim of your hat printed on your nose.",
};
export const LOST = {
  orange: "The sun's gone round. Nobody wants a cold orange.",
  tea: "The sun's gone round. The tea is cold.",
  lager: "The sun's found the can. It's warm now. It's still lager.",
  knitting: "The sun's gone round, and you've dropped a stitch you can't feel your way back to.",
  crossword: "The sun's gone round, and you've lost the will for nine letters.",
  radio: "The sun's gone round. You're too cold to care who wins.",
  chapter: "The sun's gone round. You've read the same line four times.",
  doze: "You wake up freezing, in the shade, with a pigeon looking at you.",
};
export const PACKED = {
  orange: "You wrap up the other half for later. There is no later for an orange.",
  tea: "Lid back on. Half a flask of tea, warm while it lasted.",
  lager: "You've somewhere to be. The can's coming with you.",
  knitting: "You wind it up mid-row and hope you remember where you were.",
  crossword: "You fold it up half done, with the top corner looking good.",
  radio: "You switch off at nil-nil. Now you'll never sleep.",
  chapter: "You turn down the corner of the page, like an animal.",
  doze: "You sit up. That was half a sleep, and half a sleep counts for half.",
};
export const USED = "You've done your thing here. Time for another bench, or another drink.";
/** The same, said on sitting down again, and in as many words as fit on a sign. */
export const HAD = "You've had your go on this one. It's good for food and drink, and a sit.";
export const HAD_SIGN = "you've had your go on this one";
/** What is written on a thing in the bag: what it wants, how it is getting on, and what came of it. */
export const BAG = {
  wants: (kind) => `${THINGS[kind].minutes} min ${THINGS[kind].cold ? "shade" : "sun"}`,
  going: (left) => `${left} min to go`, wrong: (left) => `spoils in ${left} min`, keeps: (n) => (n ? `keep ${n} min` : "keep nothing"),
  earned: (n) => `+${n} min`, lost: "spoiled", soup: "gone warm",
  // On a bench that has had its thing: the rest wait, and food and drink are only food and drink.
  once: "next bench", endless: "0 min here",
};
/** Said the first time anything is seen through to the end. */
export const FIRST_EARNED = (n) => `That's ${n} minutes well spent. A bench is good for one thing, so the next one wants another bench.`;
/** Said as the light goes wrong for whatever is out. */
export const WRONG = { sun: (n) => `You're in the shade, and this wants sun. ${some(n, "minute")} of that and it's spoiled.`, shade: (n) => `The sun's on the can, and it wants shade. ${some(n, "minute")} of that and it's soup.` };
/** What stops a thing, in its own words, and what is said before it does. */
export const STOP = { knitting: "Put it down", crossword: "Fold it up", radio: "Turn it off", chapter: "Shut the book", doze: "Wake up" };
export const SURE = (kind, keeps) => `${STOP[kind]}? You'd ${keeps ? `keep ${keeps} of its ${THINGS[kind].minutes} minutes` : "keep nothing of it yet"}. Once more, if you mean it.`;
/** Said before an afternoon is ended early, with what it would come to. */
export const GOING = (minutes) => `Go home? That's your afternoon, with ${some(minutes, "minute")} well spent. Once more, if you mean it.`;
/** Said once, as soon as somebody moves the clock's hands. */
export const BY_HAND = "You've set the clock yourself, so this one won't go down as a best. Nobody minds.";
export const OTHER_DAY = (date) => `The same bench, on ${shortDate(date)} ${date.y}. Everything's where you left it, except the sun.`;
export const ANY_DAY = (date) => `${dateWords(date)} ${date.y}, as the sun had it or is going to.`;
export const SOUP = "It's been in the bag since lunch. It's as warm as you are.";
/** The can, opened where its minutes would not count. */
export const SUNNY = "You open it in the sun, so it's just a drink. Its minutes want shade. You can still have them later.";
/** Shown until it has been done once. */
export const HURRY = { finger: "Nothing's happening, which is the idea. If you'd like it to happen quicker, press on the picture and hold.", mouse: "Nothing's happening, which is the idea. If you'd like it to happen quicker, hold the space bar, or press on the picture and hold." };
/** An afternoon broken off, as the cover tells it. */
export const LEFT = {
  none: "Nobody's taken your seat.", tea: "Nobody's touched your tea.", orange: "Nobody's touched your orange.", lager: "Nobody's touched your can.", knitting: "Nobody's touched your knitting, or offered to.",
  crossword: "Nobody's filled any of it in for you.", radio: "They've held the match.", chapter: "Your thumb's still in the page.", doze: "You're still asleep on it.",
};
/** Said beside the button that begins another. */
export const GIVES_UP = (time) => `Sitting down gives up the one you left at ${time}.`;
export const BACK_AGAIN = (place) => `${place}, just as you left it.`;
export const MOVED = "They've moved the benches about since you were last here. You start again.";
/** Food and drink that will earn nothing: had already, or on a bench that has had its thing. */
export const AGAIN = {
  orange: "An orange for its own sake. It doesn't count towards anything, except oranges.",
  tea: "A cup for its own sake. It doesn't count towards anything. It's tea.",
  lager: "A can for company. It doesn't count towards anything. There's a bench on the front, in half-shade.",
};

/** What the hand can do with a thing that is out, and what comes of it. */
export const HANDS = { lager: "Swig", tea: "Sip", orange: "Have a bit" };
export const SWIGS = {
  cold: ["Cold enough to hurt a tooth.", "That's the stuff. Bread, but quicker.", "You say “ahh” and mean it.", "A burp comes up like a lift. Nobody saw.", "Crisp. You nod at the can, and the can knows."],
  cool: ["Not as cold as it was.", "The sun's had a bit of that.", "You hold it up to the light, for no reason."],
  warm: ["Warm. You've had worse at weddings.", "That's bathwater with ideas.", "Drink up. It isn't getting any better."],
  last: "The last swig's warm. The last swig is always warm.",
  empty: "You crush the can with one hand and it hurts. There's another in the bag.",
};
/** Said once, at the first swig ever. */
export const UNITS = `A unit is 10 ml of pure alcohol, which is four swigs of this. The can is ${plain(unitsIn(CAN.ml))}.`;
export const SIPS = ["Still hot.", "That'll do.", "You blow on it first, out of respect.", "Tea. Nothing wrong with tea."];
export const BITS = ["A good one.", "That one had a pip in it.", "You get some in your eye."];
export const ROLLUP = {
  names: { roll: "Roll one", toke: "Toke", relight: "Relight" },
  lit: ["You roll it thin. It lights on the third go.", "That one's more paper than tobacco. It lights, though.", "You've got good at this. Nobody's ever going to know."],
  toke: ["The smoke goes off to see where the wind is.", "You feel it in your knees.", "You hold it like somebody in a film about the docks.", "You blow a ring. It isn't a ring.", "You really ought to pack it in. You say so, out loud."],
  relit: "Lit again.",
  out: "It's gone out. They do that.",
  end: "Down to the fingers. You put the end back in the tin, because you're not an animal.",
  putoff: "Somebody comes to sit down, meets the smoke, and finds they'd rather stand.",
};

export const TWIGS = {
  ask: "Point at the ground where the edge of the shade will be in ten minutes.",
  first: "You reckon you know where the shade's going. Prove it. Stick a twig in the ground where its edge will be in ten minutes. Get it right and you'll see where it'll be in half an hour.",
  in: "Twig in. Ten minutes, you reckon.",
  shown: "It's earned you this: the shade in half an hour, and chalk where it is now. Look ahead shows it again.",
  own: "Too close. That's your own shadow you're guessing at.",
  far: "You can't reach that far. You're not getting up for it.",
  right: ["Ten minutes on the nose. You've got your eye in.", "Bang on. Somebody should have been watching.", "The shade touches the twig as if you'd arranged it."],
  early: (m) => `The shade's there already, in ${m} minute${m === 1 ? "" : "s"}. It's quicker than it looks.`,
  late: "Ten minutes, and the shade's not there yet. It's slower than it looks.",
  earned: "That's earned you one look ahead.",
};

export const STRANGERS = [
  ["Somebody with three bags for life wants to know if anyone's sitting there.", "Anyone sitting here?"],
  ["A postman with bad knees nods at the other end of the bench.", "Mind if I take the weight off?"],
  ["Somebody holding a very large houseplant asks whether you could budge up.", "It's heavier than it looks."],
  ["A jogger, no longer jogging, points at the space beside you and can't speak.", "Please."],
  ["Somebody in a good coat asks if this bench is taken.", "I've come out to be left alone, too."],
  ["Somebody with a tartan shopping trolley parks it on your side.", "Shift up, then."],
  ...SITTERS.map((id) => [REGULARS[id].asks.new]),
];
export const DOGS = ["A brown dog sits down in front of you and looks at your sandwich.", "A small white dog arrives and looks at your sandwich as if it were a sunrise.", "A long, low dog comes to a stop and looks through you, at your sandwich."];
export const ASK = {
  stranger: { yes: "Budge up", no: "Sorry, it's taken", words: (c) => STRANGERS[c.who % STRANGERS.length][0] },
  dog: { yes: "Share the sandwich", no: "Not today", words: (c) => DOGS[c.who % DOGS.length] },
};
export const NO = { stranger: "They say no problem in a way that means it is one.", dog: "The dog leaves without looking back. You eat the crusts in silence." };
export const FED = "Gone in one. The dog lies down on your feet, and it's like wearing a loaf.";
export const TOLD = (place, until) => `“${place} keeps it till ${until},” they say. “I've been coming here years.”`;
export const ALONE = "They get up, say “right then”, and go. You can shuffle again.";
export const CAT = "There's a cat asleep on the other end. You don't move a cat.";
export const TAKEN = "There's somebody sitting there now.";

/** Words on their way into a page's markup. */
export const escaped = (words) => String(words).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const LONG = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }), SHORT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
/** As short as it goes: the day of the week, or the year if it is another one. */
const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }), YEAR = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const dayWords = ({ y, m, d }) => (y === new Date().getFullYear() ? DAY : YEAR).format(Date.UTC(y, m - 1, d)).replace(",", "");
export const dateWords = ({ y, m, d }) => LONG.format(Date.UTC(y, m - 1, d));
export const shortDate = ({ y, m, d }) => SHORT.format(Date.UTC(y, m - 1, d));
const some = (n, one) => `${plain(n)} ${one}${n === 1 ? "" : "s"}`;
export const unitWords = (units) => some(units, "unit");
/** What was drunk and smoked, or nothing. Cards from before it was counted have no tally. */
export const tallyWords = (tally) => (tally ? [tally.units && unitWords(tally.units), tally.cans && some(tally.cans, "can"), tally.rollups && some(tally.rollups, "rollup")].filter(Boolean).join(", ") : "");
export const clockWords = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;
const HOURS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const PARTS = { 5: "five past", 10: "ten past", 15: "quarter past", 20: "twenty past", 25: "twenty-five past", 30: "half past", 35: "twenty-five to", 40: "twenty to", 45: "quarter to", 50: "ten to", 55: "five to" };
/** The way a person says it, rounded down so that nobody's word is worth less than the sun. */
export function spokenTime(minutes) {
  const m = Math.floor(minutes / 5) * 5, past = m % 60, hour = Math.floor(m / 60) + (past > 30 ? 1 : 0);
  return past ? `${PARTS[past]} ${HOURS[hour % 12]}` : `${HOURS[hour % 12]} o'clock`;
}
export const totalOf = (bag) => bag.reduce((n, k) => n + THINGS[k].minutes, 0);
export const listed = (things) => things.map((f) => NAMES[f.kind ?? f].toLowerCase()).join(", ");

/** A seat by where it is, since the map gives benches no names. */
export function seatWords(world, seat) {
  const words = world.place === "catford" ? catford(seat) : park(world, seat);
  return words[0].toUpperCase() + words.slice(1);
}
const what = (seat) => ({ table: "picnic table", front: "bench outside the pub", garden: "bench in the pub garden" })[seat.kind] ?? "bench";
function park(world, seat) {
  const near = (x, y) => Math.hypot(seat.x - x, seat.y - y);
  const lake = Math.min(...world.water[0].map(([x, y]) => near(x, y))), pond = Math.min(...world.water.at(-1).map(([x, y]) => near(x, y)));
  const place = near(515, 820) < 60 ? "by the mansion" : near(650, 955) < 40 ? "between the hedges" : near(602, 942) < 25 ? "by the long wall" : lake < 25 ? "on the lake" : lake < 75 ? "above the lake"
    : pond < 90 ? "by the far pond" : seat.y < 660 ? "on the south lawns" : seat.x > 1000 ? "along the woods" : "in the middle of the park";
  return `${what(seat)} ${place}`;
}
const catford = (seat) => (seat.kind === "front" || seat.kind === "garden" ? `${what(seat)}${seat.near ? ` ${seat.near}` : ""}` : `${what(seat)} ${seat.near ?? "in Catford"}`);
