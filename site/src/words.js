import { REGULARS } from "./regularwords.js";
import { SITTERS, regular } from "./sim/regulars.js";
import { CAN, HOLD, unitsIn } from "./sim/things.js";

const plain = (n) => String(+n.toFixed(2));

export const NAMES = { orange: "Orange", tea: "Tea", coffee: "Coffee", lager: "Lager", knitting: "Knitting", crossword: "Crossword", radio: "Football", chapter: "Chapter", doze: "Doze", wings: "Wings", burger: "Burger", pop: "Pop", crisps: "Crisps", choc: "Chocolate", lolly: "Ice lolly", cuppa: "Cup of tea", pint: "Pint", half: "Half", short: "Whisky", soda: "Cola", nuts: "Nuts", roll: "Bacon roll", cake: "Lemon cake" };

export const OUT = {
  orange: "You start the peel and try to keep it in one piece.",
  tea: "You pour. Too hot. It's always too hot.",
  coffee: "You find the little hole in the lid. It's hotter than you thought.",
  lager: `Półcień, ${CAN.strength}%. While it's cold, you won't mind the shade.`,
  knitting: "Row one. It's a scarf. It has always been a scarf.",
  crossword: "You do it in pen.",
  radio: "Second half. You turn it down so nobody knows you care.",
  doze: "Hat down. You'll just rest your eyes.",
  wings: "You open the box, and the warmth comes up to meet you.",
  burger: "You unwrap it halfway, so there's something to hold.",
  pop: "Pomp, the cherry one. It fizzes up, and you get there just in time.",
  crisps: "Rustle. It says so on the bag, and they're not wrong.",
  choc: "You run a thumbnail down the foil. Six squares.",
  lolly: "Orange at the bottom, red at the top. You start at the top, like everybody.",
  cuppa: "Paper cup, two hands. It's come all the way from the shop without a lid.",
  pint: "It's still got its head on, plastic glass and all. You carried it like an egg.",
  half: "A half. It looks like a pint that's a long way off.",
  short: "One small whisky, out of doors. You feel like somebody in a book.",
  soda: "The ice has come with it. You can hear it settling.",
  nuts: "You tear the corner off, and three of them make a run for it.",
  roll: "You unwrap it on your knee. The steam smells of Saturday.",
  cake: "You peel the napkin off the icing. Some of the icing stays on the napkin, and you deal with that.",
};
export const DONE = {
  orange: "Orange finished. Your hands will smell of it till Friday.",
  tea: "Tea finished, warm to the last inch.",
  coffee: "Coffee finished. You shake the cup to make sure.",
  knitting: "Eight inches of scarf. Somebody's getting it for Christmas.",
  crossword: "Crossword done. Fourteen down is a guess, and it stays between us.",
  radio: "Full time. You breathe out for the first time since the hour mark.",
  chapter: "End of the chapter.",
  doze: "You wake up warm, with the brim of your hat printed on your nose.",
  wings: "Wings finished. You fold the box shut on the bones.",
  burger: "Burger finished. There's sauce on your cuff, and it can stay there.",
  pop: "Pop finished. You're pink from the lip down.",
  crisps: "Crisps finished. You tip the bag up for the last bits, and get most of them in.",
  choc: "Chocolate finished. You fold the foil small, then smaller.",
  lolly: "Lolly finished. You have a look at the stick, in case there's a joke on it.",
  cuppa: "Tea finished. There's a leaf at the bottom, and it says you'll be sat on a bench.",
  pint: "Pint finished. There's lace all the way down the glass.",
  half: "Half finished. That was never going to take long.",
  short: "Whisky finished. You're warm in a line down the middle.",
  soda: "Cola finished. You have a go at the ice, and the ice wins.",
  nuts: "Nuts finished. You lick the salt off, one finger at a time.",
  roll: "Roll finished. You fold the paper up small, with the crumbs inside.",
  cake: "Cake finished. You press up the last crumbs with a finger.",
};
/** The same, where it was finished in the shade with cold hands. */
export const DONE_COLD = { orange: "Orange finished. It was like eating a snowball.", tea: "You finish the tea cold. It's still tea.", coffee: "You finish the coffee cold. People pay extra for that.", wings: "You finish the wings cold. They're nearly better.", burger: "You finish the burger cold. It was still a burger.", pop: "You finish the pop with your teeth aching.", crisps: "You finish the crisps by feel.", choc: "You finish the chocolate. It snapped like a slate.", lolly: "You finish the lolly, and can't tell which of you is colder.", cuppa: "You finish the tea cold. It was hot in the shop.", doze: "You wake up stiff as a plank, and every bit as warm.", pint: "You finish the pint. It never had to worry about going warm.", half: "You finish the half with your shoulders up round your ears.", short: "You finish the whisky. For a minute there you were all right.", soda: "You finish the cola. The ice is just as you got it.", nuts: "You finish the nuts with your gloves on, or you would if you'd brought them.", roll: "You finish the roll cold. Bacon doesn't mind.", cake: "You finish the cake. The icing cracked like a pavement." };
/** Said as the cold gets to somebody, by what they have out. */
export const COLD = {
  orange: "The sun's gone round. Nobody wants a cold orange.",
  tea: "The sun's gone round. The tea is cold.",
  coffee: "The sun's gone round. The cup's keeping one hand going, and there are two of them.",
  knitting: "The sun's gone round, and you've dropped a stitch you can't feel your way back to.",
  crossword: "The sun's gone round, and you've lost the will for nine letters.",
  radio: "The sun's gone round. You're too cold to care who wins.",
  chapter: "The sun's gone round. You've read the same line four times.",
  doze: "You wake up freezing, in the shade, with a pigeon looking at you.",
  wings: "The sun's gone round. Your fingers are cold, and greasy with it.",
  burger: "The sun's gone round. The burger was the last warm thing you had.",
  pop: "The sun's gone round, and you're holding a cold can in it.",
  crisps: "The sun's gone round. The bag's making more noise than it was, and that's your hands.",
  choc: "The sun's gone round. The chocolate's gone hard, and you're not far behind it.",
  lolly: "The sun's gone round, and you're holding a lolly.",
  cuppa: "The sun's gone round. The tea's given you all it had.",
  pint: "The sun's gone round, and you've got a cold pint and nowhere to put your hands.",
  half: "The sun's gone round. Half of you's cold, and so's the half.",
  short: "The sun's gone round. The whisky's only got one sip of warm in it at a time.",
  soda: "The sun's gone round, and there's ice in your drink. It feels like somebody's joke.",
  nuts: "The sun's gone round. You've dropped two nuts, and you can't feel which hand did it.",
  roll: "The sun's gone round. The roll was a hand warmer, and it's finished being one.",
  cake: "The sun's gone round. You've got cake, and you're shivering. It evens out at about nought.",
  none: "The sun's gone round. You've stopped being able to feel the bench.",
};
export const PACKED = {
  orange: "You wrap up the other half for later. It'll be all right.",
  tea: "Lid back on. It'll stay hot till you want it.",
  coffee: "You wedge it upright in the bag and hope for the best.",
  knitting: "You wind it up mid-row. You'll remember where you were.",
  crossword: "You fold it up half done, with the top corner looking good.",
  radio: "You switch off at nil-nil. They'll manage without you.",
  chapter: "You turn down the corner of the page, like an animal.",
  doze: "You sit up. The rest of it'll keep.",
  wings: "You shut the lid on the rest. You'll be back.",
  burger: "You wrap up what's left. It looks like a present from somebody hungry.",
  pop: "You stand it upright in the bag, and tell it to behave.",
  crisps: "You roll the top of the bag down twice. It unrolls once.",
  choc: "You fold the foil back over, and tell yourself that's it for today.",
  lolly: "You put the lolly back in its paper. You're a hopeful person.",
  cuppa: "You put your hand over the top and lower it into the bag, like a bomb.",
  pint: "You stand it up in the bag with the newspaper round it, and don't look.",
  half: "You put your hand flat on the top and lower it in.",
  short: "You wedge the whisky in beside the tea, where they can talk.",
  soda: "You stand it in the corner of the bag. It clinks at you.",
  nuts: "You fold the packet over and over till it stays.",
  roll: "You wrap the roll back up, and it goes on being warm in there.",
  cake: "You put the napkin back over the cake, like a blanket.",
};
/** Said when a thing that was put away half done comes out again. */
export const GO_ON = { orange: "The other half. It's held up.", tea: "Still hot. Good flask, this.", coffee: "Still upright, and most of it's still in the cup.", knitting: "You count the stitches. You count them again.", crossword: "You look at it fresh. It looks back.", radio: "Still nil-nil. You haven't missed a thing.", chapter: "You find your corner of the page.", wings: "There were more left than you thought.", burger: "The other half. It's gone a bit flat, like anybody would.", pop: "It's kept most of its fizz.", crisps: "Still crisp. More or less.", choc: "Still there. You'd half thought somebody might've.", lolly: "It's kept its shape. You don't ask how.", cuppa: "It's still in the cup, and the rest of the bag's still dry.", doze: "Where were you. Oh, yes.", pint: "It's lost its head, but the rest of it's all there.", half: "Still half a half, more or less.", short: "It's all still there. It doesn't go off.", soda: "It's gone a bit flat. The lemon's still trying.", nuts: "You unfold the packet, and it's all salt at the top.", roll: "The other half. It's gone soft, in a good way.", cake: "It's got a dent in it now, from the flask." };
/** What the bag says of the can: that it is good against the shade, or that the sun has been at it. */
export const BAG = { shade: "shade-proof", soup: "gone warm", left: (name, n) => `${name}, ${n} minutes left` };
/** What the rest of the bag is for. */
export const ERRANDS = { roll: "Roll one", speaker: "Speaker", feed: "Feed birds" };
/** How it is to sit there, beside the minutes that have counted. */
export const MOOD = { settling: (n) => `settled in ${n} min`, chilly: (n) => `cold in ${n} min`, cold: () => "too cold", held: (n) => `can's good for ${n} min`, fine: () => "comfortable" };
/** Said the first time each of these happens, because it is how the afternoon works. After that they go by quicker. */
export const SETTLED = { first: "That's you settled. Every comfortable minute counts from here.", again: ["Settled.", "That's you in.", "The bench has got used to you."] };
export const SHADED = { first: (n) => `There goes the sun. ${some(n, "minute")} before you're cold.`, again: (n) => `Shade. ${some(n, "minute")} before you feel it.` };
/** What there is to be done about the shade, said until each of them is known. */
export const OTHER_END = "The other end's still got some.", FIND_SUN = "Open a can, or get up and find some more.", FIND_MORE = "Get up and find some more.";
export const COLD_FIRST = "Nothing counts till you've warmed up.";
export const WARM = ["There it is. You can feel your hands.", "Warm again. You forgive everybody.", "That's better."];
export const SPENT = "That's all a can can do about the shade. They're only for drinking now.";
/** What stops a thing, in its own words. */
export const STOP = { knitting: "Put down", crossword: "Fold up", radio: "Turn off", chapter: "Shut it", doze: "Wake up" };
/** Said before an afternoon is ended early, with what it would come to. */
export const GOING = (minutes) => `Home, with ${some(minutes, "minute")} well spent? Press it again if you mean it.`;
/** Said once, as soon as somebody moves the clock's hands. */
export const HAD = (clock) => `You've sat through this bit already. It counts again from ${clock}.`;
export const BY_HAND = "You've set the clock yourself, so this one won't go down as a best. Nobody minds.";
export const OTHER_DAY = (date) => `The same bench, on ${shortDate(date)} ${date.y}. Everything's where you left it, except the sun.`;
export const ANY_DAY = (date) => `${dateWords(date)} ${date.y}, as the sun had it or is going to.`;
export const SOUP = "The sun's found the can. It's warm now, and no use against the shade.";
/** The can, opened in the sun, or once it has kept off all the shade it will. */
export const SUNNY = "You open it in the sun, where it won't stay cold for long. It's the shade it's good for.";
export const ANOTHER = "Another can. This one's just for drinking.";
/** Shown until it has been done once. */
export const HURRY = { finger: "A minute here is a minute out there. Hold a finger on the picture to make it go quicker.", mouse: "A minute here is a minute out there. Hold the space bar to make it go quicker." };
export const PICK = "Pick a bench in the sun. The walk takes time.";
export const FIRST_COVER = (day) => `Your first bench is in the sun, on ${day}. Or take today as it comes.`, COVER = "A minute here is a minute out there. Sit where it's comfortable.";
/** An afternoon broken off, as the cover tells it. */
export const LEFT = {
  none: "Nobody's taken your seat.", tea: "Nobody's touched your tea.", coffee: "Nobody's touched your coffee.", orange: "Nobody's touched your orange.", lager: "Nobody's touched your can.", knitting: "Nobody's touched your knitting, or offered to.",
  crossword: "Nobody's filled any of it in for you.", radio: "They've held the match.", chapter: "Your thumb's still in the page.", wings: "Nobody's touched your wings. Not even a chip.", burger: "Nobody's touched your burger.", pop: "Nobody's touched your pop.",   crisps: "Nobody's touched your crisps, and you'd have heard.",
  choc: "Nobody's touched your chocolate.",
  lolly: "Nobody's touched your lolly. It's waited.",
  cuppa: "Nobody's touched your tea from the shop.", doze: "You're still asleep on it.",
  pint: "Nobody's touched your pint.",
  half: "Nobody's touched your half.",
  short: "Nobody's touched your whisky.",
  soda: "Nobody's touched your cola. The ice went by itself.",
  nuts: "Nobody's touched your nuts. The pigeons talked about it.",
  roll: "Nobody's touched your roll.",
  cake: "Nobody's touched your cake, and you'd have understood.",
};
/** The same, for one begun under rules that have changed since. */
export const LEFT_BEFORE = (date, place) => `You were half way through ${date}, in ${place}. The bench has different rules now, so it'll start from the top.`;
/** Said on the cover to a tab whose afternoon another tab has had since. */
export const ELSEWHERE = { on: "You took that afternoon up in another tab, and it went on there.", over: "That afternoon was ended in another tab." };
export const AFRESH = "Same afternoon, same bench, from the top. Sitting comfortably is what counts now.";
/** Said beside the button that begins another. */
export const GIVES_UP = (time) => `This ends the one you left at ${time}.`;
export const BACK_AGAIN = (place) => `${place}, just as you left it.`;
export const MOVED = "They've moved the benches about since you were last here. You start again.";
/** What the hand can do with a thing that is out, and what comes of it. */
export const HANDS = { lager: "Swig", tea: "Sip", coffee: "Sip", orange: "Have a bit", wings: "Have one", burger: "Bite", pop: "Sip", crisps: "Have one", choc: "Have a square", lolly: "Have a lick", cuppa: "Sip", pint: "Swig", half: "Swig", short: "Sip", soda: "Sip", nuts: "Have some", roll: "Bite", cake: "Have a bit" };
export const SWIGS = {
  cold: ["Cold enough to hurt a tooth.", "That's the stuff. Bread, but quicker.", "You say “ahh” and mean it.", "A burp comes up like a lift. Nobody saw.", "Crisp. You nod at the can, and the can knows."],
  cool: ["Not as cold as it was.", "The sun's had a bit of that.", "You hold it up to the light, for no reason."],
  warm: ["Warm. You've had worse at weddings.", "That's bathwater with ideas.", "Drink up. It isn't getting any better."],
  last: "The last swig's warm. The last swig is always warm.",
  empty: "You crush the can with one hand and it hurts. There's always another in the bag.",
};
/** Said once, at the first swig ever. */
export const UNITS = `A unit is 10 ml of pure alcohol, which is four swigs of this. The can is ${plain(unitsIn(CAN.ml))}.`;
/** The same, where the first of it is had out of a glass. */
export const UNITS_IN = (kind, n) => `A unit is 10 ml of pure alcohol. The ${kind === "short" ? "whisky" : kind} is ${plain(n)}.`;
export const SIPS = ["Still hot.", "That'll do.", "You blow on it first, out of respect.", "Tea. Nothing wrong with tea."];
/** The coffee, by how hot it is still, and on a day cold enough to want both hands round it. */
export const COFFEE = {
  cold: ["Both hands round it. That's better.", "You're holding it more than drinking it.", "The steam gets your glasses, or it would if you'd brought them."],
  hot: ["Hot. You felt that one all the way down.", "That's a good coffee.", "You burn the same bit of tongue as last time."],
  warm: ["Just right. It'll last about a minute.", "Going down nicely.", "You swirl it round, like somebody who knows."],
  luke: ["Lukewarm. You carry on as if it isn't.", "It's got to the same temperature as you.", "You should have drunk it quicker. You always should have."],
};
/** On the benches by the corner of Hawstead Road, where the cafe is. */
export const CORNER = ["From the little black cafe, just across the pavement. It hasn't had time to cool.", "Across the pavement for a coffee, and back before the bench noticed."];
export const byCafe = (seat) => /by (Hawstead Road|George Lane)$/.test(seat.near ?? "");
export const BITS = ["A good one.", "That one had a pip in it.", "You get some in your eye."];
/** What was had over a counter, a bite or a sip at a time. */
export const EATS = {
  wings: ["Hot. You do the thing with your mouth open.", "Three chips at once, since nobody's counting.", "That one was all crunch.", "You lick a finger, and then the rest of them, to be fair."],
  burger: ["A bit of lettuce makes a run for it.", "You turn it round to find the good side. It's all the good side.", "That's a proper mouthful."],
  pop: ["Cherry, more or less.", "The bubbles go up your nose.", "Cold and sweet. You're nine again."],
  crisps: ["That one was folded over. They're the best ones.", "You try to do it quietly. There's no doing it quietly.", "Salt on your lip. You'll find that later.", "Two stuck together. You count it as one."],
  choc: ["You let it melt. That lasts about a second.", "It says six squares on it. You'd call that a start.", "Lull. It does what it says."],
  lolly: ["Your teeth would like a word.", "It's dripping down the stick, so you go round the other side.", "You've gone orange. You can tell without looking."],
  cuppa: ["Strong. They leave the bag in for you.", "Hot. That's got down as far as your knees.", "Somebody's made that for you, and you can taste it."],
  pint: ["That's a good pint.", "You get a moustache off it, and leave it there a second.", "Malty, with a bit of a bite. You nod at it.", "Down past the first line. It's all gravy from here."],
  half: ["Two of these is a pint, if anybody asks.", "Gone in a gulp, near enough.", "You hold it up to the light, like somebody who judges them."],
  short: ["It goes down like a lit string.", "You let it sit a minute, the way they do in films.", "Smoke, and then honey, and then your ears."],
  soda: ["The ice bumps your lip.", "Cold, and a bit of lemon at the end of it.", "The bubbles go straight up your nose."],
  nuts: ["Salty. That's how they get you.", "You shake a few into your hand, and count them, and shake out a few more.", "You find a half one, and have the other half after it."],
  roll: ["The sauce comes out the far side. You were ready for it.", "That's a proper bit of bacon.", "Flour on your chin. You leave it."],
  cake: ["Lemony. You sit up straighter.", "The icing goes first. It always does.", "Whoever made that was in a good mood."],
};
export const ROLLUP = {
  names: { roll: "Roll one", toke: "Toke", relight: "Relight" },
  lit: ["You roll it thin. It lights on the third go.", "That one's more paper than tobacco. It lights, though.", "You've got good at this. Nobody's ever going to know."],
  toke: ["The smoke goes off to see where the wind is.", "You feel it in your knees.", "You hold it like somebody in a film about the docks.", "You blow a ring. It isn't a ring.", "You really ought to pack it in. You say so, out loud."],
  relit: "Lit again.",
  out: "It's gone out. They do that.",
  end: "Down to the fingers. You put the end back in the tin, because you're not an animal.",
  putoff: "Somebody comes to sit down, meets the smoke, and finds they'd rather stand.",
};

/** What there is to say about your own bicycle, by what it is against. */
export const BIKE = {
  stand: "Your bicycle, on an actual bicycle stand. It's not used to being catered for.",
  rail: "Your bicycle, locked to the railings. It's got one gear, and has never asked about another.",
  lamp: "Your bicycle, against a lamp post. It'd say it was waiting for somebody.",
  tree: "Your bicycle, leaning on a tree. The tree's been leant on by better.",
  bench: "Your bicycle, against the end of the bench. It got here before you did, by about a foot.",
  grass: "Your bicycle, lying in the grass. One of you had to show the other how it's done.",
};

export const TWIGS = {
  ask: "Point at the ground where the edge of the shade will be in ten minutes.",
  first: "Get it right, and you'll see where the shade will be in half an hour.",
  in: "Twig in. Ten minutes, you reckon.",
  shown: "This is the shade in half an hour. The chalk is where it is now.",
  own: "Too close. That's your own shadow you're guessing at.",
  far: "You can't reach that far. You're not getting up for it.",
  right: ["Ten minutes on the nose. You've got your eye in.", "Bang on. Somebody should have been watching.", "The shade touches the twig as if you'd arranged it."],
  early: (m) => `The shade's there already, in ${m} minute${m === 1 ? "" : "s"}. It's quicker than it looks.`,
  late: "Ten minutes, and the shade's not there yet. It's slower than it looks.",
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
/** Who has shared the bench, as a postcard tells it. */
export const MET = { cat: ["a cat"], dog: ["a brown dog", "a small white dog", "a long, low dog"], stranger: ["three bags for life", "a postman with bad knees", "a very large houseplant", "a jogger who couldn't speak", "somebody who'd come out to be left alone", "a tartan shopping trolley", ...SITTERS.map((id) => regular[id].name)] };
export const ASK = {
  stranger: { yes: "Budge up", words: (c) => STRANGERS[c.who % STRANGERS.length][0] },
  dog: { yes: "Share the sandwich", words: (c) => DOGS[c.who % DOGS.length] },
};
export const NO = { stranger: "They give it a while, and then say no problem in a way that means it is one.", dog: "The dog leaves without looking back. You eat the crusts in silence." };
export const FED = "Gone in one. The dog lies down on your feet, and it's like wearing a loaf.";
export const TOLD = (place, until) => `“${place} keeps it till ${until},” they say. “I've been coming here years.”`;
/** Said from above, the first time after somebody has spoken of a bench. */
export const MEANT = (walk) => `The one they meant is straight ahead, ${walk} min. Its sign is up.`;
export const ALONE = "They get up, say “right then”, and go. You can shuffle again.";
export const CAT = "There's a cat asleep on the other end. You don't move a cat.";
export const SHUFFLE = "Shuffle along";
export const TAKEN = "There's somebody sitting there now.";
/** Sitting down by somebody you have sat with before. */
export const JOINED = (name) => ` ${name} was here first, and budges up.`;
/** Said once, of the first of them to be seen on another bench. */
export const KNOWS = (name, bench, wet) => `${name} is on the ${bench}. Somebody who sits out every day knows which benches ${wet ? "stay dry" : "keep their sun"}.`;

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
export const clockWords = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;
const HOURS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const PARTS = { 5: "five past", 10: "ten past", 15: "quarter past", 20: "twenty past", 25: "twenty-five past", 30: "half past", 35: "twenty-five to", 40: "twenty to", 45: "quarter to", 50: "ten to", 55: "five to" };
/** The way a person says it, rounded down so that nobody's word is worth less than the sun. */
export function spokenTime(minutes) {
  const m = Math.floor(minutes / 5) * 5, past = m % 60, hour = Math.floor(m / 60) + (past > 30 ? 1 : 0);
  return past ? `${PARTS[past]} ${HOURS[hour % 12]}` : `${HOURS[hour % 12]} o'clock`;
}
/** Things by name, in the order they were first finished, and how often. */
export function listed(things) {
  const times = {};
  for (const { kind } of things) times[kind] = (times[kind] ?? 0) + 1;
  return Object.entries(times).map(([kind, n]) => `${NAMES[kind].toLowerCase()}${n === 1 ? "" : n === 2 ? " twice" : ` ${n} times`}`).join(", ");
}

/** What the picture is, for whoever cannot see it. */
export const VIEW = {
  foot: "The view on foot. W A S D or the up and down arrows walk, the left and right arrows and a drag look around, Shift goes quicker, and Enter sits down on a bench that is near or goes in at a door.",
  counter: "The counter of a shop, from in front of it. The number keys ask for what there is, and U goes back outside.",
  table: "Indoors, with people about. The number keys ask for what there is and sit you down, W is a mouthful of what you have, S gets you up, and U goes back outside.",
  bench: "The view from the bench. Drag or use the arrow keys to look around.",
  above: "The place from above. Drag or use W A S D to move over it. The arrow keys go from bench to bench, Q and E turn the picture, and Home puts north at the top.",
};

/** The way a seat faces, in words. */
export const compass = (degrees) => ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(((degrees % 360) + 360) / 45) % 8];
export const TURNED = (seat) => (seat.kind === "table" ? `You go round to the other side of the table, and face ${compass(seat.f)}.` : `You swing your legs over, and face ${compass(seat.f)}.`);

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

/** The shops with a counter to be served at, by the name of their door: what the door offers, what there is, and what whoever is behind the counter says. */
export const SHOPS = {
  chicken: {
    go: "Go in for chicken", sells: { wings: "Wings and chips", burger: "Burger", pop: "Can of pop" },
    hello: ["“All right? What can I get you?”", "“Hello there. What are you having?”"],
    here: { wings: "“Wings and chips. They're just out, so mind your fingers.”", burger: "“One burger. Sauces are on the side there.”", pop: "“There you go. Straws are by the till.”" },
    more: { wings: "“More wings? There you go.”", burger: "“Another one? There you go.”", pop: "“Same again? There you go.”" },
    soon: ["“Coming up.”", "“No problem.”"],
    chat: ["“Two minutes on the next lot, if you're not in a rush.”", "“The bus drivers have theirs with no salt. They've got enough going on.”", "“There's a seagull knows what time we open. It's never been late.”", "“I don't even like chicken. Don't tell anybody.”", "“If you're sat on a bench with it, watch the pigeons. They're all right one at a time.”", "The fryer beeps. Nobody hurries, and it beeps again."],
    bye: ["“See you later.”", "“Take care.”"],
  },
  grocer: {
    go: "Go in the shop", sells: { lager: "Cold lager", pop: "Can of pop", crisps: "Crisps", choc: "Chocolate", tobacco: "Tobacco and papers", lighter: "Lighter", cuppa: "Cup of tea", lolly: "Ice lolly" },
    hello: ["“You all right? Have a look round.”", "“Hello, you. Mind the crate.”", "“Come in, come in. Shut the weather out.”"],
    /** At the hours when hardly anybody comes. */
    late: ["“Oh, good, a person. Come in.”", "“You're up, then. So am I. Come in out of that.”", "“I heard the door and thought it was the wind. This is better.”", "“Stop as long as you like. There's only me and the fridges.”"],
    /** To somebody who has been before, by what they had. */
    usual: { lager: "“Back again. They're cold, I checked. Same door, down the end.”", pop: "“Ah, the cherry one. I've got them in for you.”", crisps: "“It's crisps. The good ones are at your end, I kept the box open.”", choc: "“Here's the chocolate. I've filled it up at the front.”", tobacco: "“The usual? I nearly had it out on the counter for you.”", lighter: "“How's that lighter? I've got all the colours, if it's lonely.”", cuppa: "“I'll put the kettle on, shall I?”", lolly: "“Lolly weather. They're where you left them.”" },
    here: { lager: "“That one's from the back, so it's cold.”", pop: "“Just the pop? There you are.”", crisps: "“Crisps. There you are.”", choc: "“Chocolate. There you are. I didn't see a thing.”", tobacco: "“Tobacco, and papers. The gum side's the shiny one.”", lighter: "“There. That one's got a good spark on it.”", cuppa: "“Two hands. I fill them right up.”", lolly: "“You'll want to get on with that.”" },
    more: { lager: "“Another? There you are.”", pop: "“Same again. There you are.”", crisps: "“More crisps. I like you.”", choc: "“Another bar. There you are.”", tobacco: "“More papers. They do go.”", lighter: "“A different colour. There you are.”", cuppa: "“There's always more in the pot.”", lolly: "“Another one? Go on, then.”" },
    lot: "“That's the lot? There you are.”",
    soon: ["“Coming up.”", "“Got that here.”"],
    /** What whoever is behind the counter says when nothing is wanted, about those that everybody knows by sight, and in the small hours. */
    chat: ["“Mags had a wooden spoon off me. I said, cooking? She said, the buses.”", "“Tony buys one dog biscuit at a time. I ask after Duke. He says Duke's keeping well.”", "“The Phils have a tea between them. The armchair waits outside.”", "“Dennis comes in for plasters. I've never seen a mark on him.”", "“Colette has a packet of mints, and she backs out with them.”", "“Doreen's on her third notebook this year. I'd love to know what I'm down for.”", "“Perry's had all my ribbon. The fridge has been open since Tuesday, officially.”"],
    small: ["“It's nice, this time of night. You can hear the fridges.”", "“I do the crossword till four. Nine letters, not asleep.”", "“Everybody who comes in now has got a reason, or a bench.”", "“You're the first since two. The one before you wanted change.”", "“There's somebody comes in at five for the papers. It's all people after that.”"],
    bye: ["“See you later.”", "“Mind how you go.”", "“You know where I am.”"],
  },
  cafe: {
    go: "Go in the cafe", sells: { coffee: "Coffee", cuppa: "Cup of tea", roll: "Bacon roll", cake: "Lemon cake" }, stands: "Back to the counter",
    hello: ["“Morning, or whatever it is now. What can I get you?”", "“Hello, my love. Sit anywhere, there's only the one place.”", "“In you come. The machine's just warmed up.”"],
    here: { coffee: "“Coffee. Careful, it's a hot one.”", cuppa: "“Tea. The milk's gone in, I hope that's right.”", roll: "“One bacon roll. I've put the sauce in, everybody wants the sauce.”", cake: "“That's the corner bit. It's got more icing.”" },
    more: { coffee: "“Another coffee? You'll be up all night.”", cuppa: "“Top you up? There you go.”", roll: "“Another one. I do like to see somebody eat.”", cake: "“More cake. You've made my day.”" },
    soon: ["“Won't be a minute.”", "“Coming up.”"],
    chat: ["“The buses are my clock. When there's three at once it's twenty past.”", "“I make the cake Sundays. My sister says it's dry. She has two slices.”", "“You get to know people by their cups. He's a large, two sugars, hasn't got a name.”", "“That window's the best seat on the road, and it's free with a tea.”", "“Somebody left a glove. I've put it up on the shelf so it can see out.”", "“I had it all in alphabetical order once. It lasted till the bread came.”"],
    bye: ["“Bye now.”", "“See you, my love. Mind the step.”", "“Take care of yourself.”"],
    closing: "“I'm just putting the chairs up. You take that with you.”",
    keep: "It's all in a paper bag for you, still warm.",
  },
  pub: {
    go: "Go in the pub", sells: { pint: "Pint of bitter", half: "Half of bitter", short: "Whisky", soda: "Cola", crisps: "Crisps", nuts: "Nuts" }, stands: "Back to the bar",
    hello: ["“Hello, darling. What are you having?”", "“In you come, there's a fire on. What can I get you?”", "“Look who it is. Usual spot's free.”"],
    here: { pint: "“There's your pint. Let it settle, it's shy.”", half: "“A half. Nothing wrong with a half.”", short: "“One whisky. Water's in the jug, if you're that way.”", soda: "“Cola, ice and a slice.”", crisps: "“Crisps. Len'll be your friend now.”", nuts: "“Nuts. Tear them down the side, they're a so-and-so.”" },
    more: { pint: "“Same again? Lovely.”", half: "“Another half. That's one whole one, then.”", short: "“Another? There you go, darling.”", soda: "“Same again, fresh ice.”", crisps: "“More crisps. Len, shift up.”", nuts: "“That's the card nearly empty. You'll see what's behind it.”" },
    soon: ["“Coming up, darling.”", "“Right you are.”"],
    chat: [
      "“They changed the name, and nobody took any notice, and they've changed it back.”", "Len has had the same half inch in the bottom of that glass since you came in.", "“Len, is that dog yours?” “He comes in with the fire.”",
      "Verna's doing the crossword out loud. Cyril gets one, and looks round to see who heard.", "“Seven letters,” says Verna. “Something you lean on.” Cyril looks at the bar, and says nothing.",
      "Pat thinks Mr Adeyemi would have liked the old carpet. Mr Adeyemi says he remembers the old carpet.", "“I was only stopping for the one,” says Pat, taking a coat off.", "“Quiz is Tuesdays. The Phils win it. We don't know how, they never write anything down.”",
      "The dog has a stretch, and goes round, and gets down again exactly where it was.", "A log shifts. Everybody looks at it, and then goes back to what they were saying.", "“I've pulled eleven thousand of these. You get so you can hear when it's full.”",
      "Somebody laughs over by the window, and somebody else has to have it explained.",
    ],
    /** The bell for last orders, the one that says that is that, and what is said to whoever is still there after it. */
    last: "The bell goes. “Last orders at the bar, please.”", time: "The bell goes twice. “Time, ladies and gentlemen. No rush. Well, a bit of a rush.”",
    after: "“I've hung the towels up, darling. Finish what you've got.”", shut: "Last orders have gone",
    closing: "“That's us, darling. Mind the step. See you tomorrow, if I'm spared.”",
    keep: "What's left has gone in a plastic glass, so it can come with you.",
    bye: ["“Night, darling.”", "“Ta-ra. Shut the door, the dog feels it.”", "“See you again.”"],
  },
};
export const COUNTER = {
  aisle: { mouse: "Pick whatever you like, or walk up the shop with W and S. It goes in your bag, and any bench will do to have it on.", finger: "Pick whatever you like, or walk up the shop with your left thumb. It goes in your bag, and any bench will do to have it on." },
  how: "Pick whatever you like. It goes in your bag, and any bench will do to have it on.",
  lot: "It's all in your bag now, for whichever bench you like.",
  bagged: (again) => (again ? "That's in the bag with the rest." : "It's in your bag now, for whichever bench you like."),
  /** Where there is somewhere to sit down. */
  table: "Whatever you ask for, have it here, sit down with it, or take it out to a bench.",
  /** To somebody who is still in there as the lights go off. */
  closing: "“We're shutting now, sorry. You take your time to the door.”",
  shut: (time) => `Shut. Opens again at ${time}`,
  warm: (all) => ` The ${all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]} from the shop ${all.length > 1 || /s$/.test(all[0]) ? "are" : "is"} in your bag.`,
};

/** On foot. */
export const FOOT = {
  sit: "Sit down", over: { hop: "Hop over", hand: "Climb over" },
  seen: ["“Nice one.”", "“Mind how you go.”", "“There is a way round, you know.”", "“I used to be able to do that.”"],
  up: "Walk about", high: "From above", down: "Back down",
  how: { mouse: "Walk with W A S D or the arrow keys. Click the picture to look round with the mouse.", finger: "The left thumb walks and the right thumb looks." },
  edge: ["There's nothing for you down there.", "That way it's all just more of it, with no benches.", "You've gone far enough for somebody who came to sit down."],
  horn: ["Somebody would like the road back.", "A horn. It's you they mean.", "You're standing in the road. It has been pointed out."],
};

const lot = (n) => n.toLocaleString("en-GB");
/** What is said while a place is fetched and made. Each line is about what is being done just then. */
export const MAKING = {
  to: (name) => `Walking to ${name}.`,
  map: (name, got, all) => `The map of ${name}, ${(got / 1e6).toFixed(1)} ${all ? `of ${(all / 1e6).toFixed(1)} MB` : "MB so far"}.`,
  unfold: () => "Unfolding the map.",
  sky: () => "Asking what the sky is doing.",
  sun: () => "Where the sun will be, minute by minute.",
  ways: () => "What there is to walk into.",
  light: () => "The light.",
  ground: (n, town) => (town ? "The ground, slab by slab." : "The ground, hills and all."),
  trees: (n) => `The trees, all ${lot(n)} of them.`,
  benches: (n) => (n < 2 ? "The bench." : `The benches, ${n} of them.`),
  road: () => "The road, and the buses.",
  people: () => "The people, and somebody's dog.",
  greens: () => "The flowerbeds.",
  railings: () => "The railings, a bar at a time.",
  bins: () => "The bins, and your bicycle.",
  birds: () => "The birds.",
  houses: (n, town) => (town ? `The shops, and the ${lot(n)} roofs behind them.` : `The houses beyond, ${lot(n)} of them.`),
  weather: () => "The weather.",
  blocks: (n, of) => `Cutting the blocks, ${n} of ${of}.`,
  colours: (n, of) => (n ? `Mixing the colours, ${n} of ${of}.` : "Getting the colours out."),
  print: (n, of) => `The first print, ${n} of ${of} pulls.`,
  bench: () => "Your bench.",
  shut: (name) => `The way to ${name} is shut: the map wouldn't come.`,
  spoilt: "The print came out blank.",
  again: "Try again",
  old: (kept) => `This page is so old that its maps have been thrown out.${kept ? " Your afternoon hasn't." : ""}`,
  afresh: "Load the page afresh",
};
