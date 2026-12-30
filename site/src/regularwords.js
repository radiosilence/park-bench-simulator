import { regularOf } from "./sim/regulars.js";

const pounds = (n) => `${["four", "five", "six", "seven", "eight", "nine", "ten"][Math.min(6, Math.floor(n / 10))]} pounds${n % 10 ? ` ${["", "ten", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"][n % 10]}` : ""}`;

/**
 * What is said of each of the regulars. `first` is for the first time you see them and `again`, in turn, for the times
 * after, each of which is given how many times there have been. The rest are what they do about something, as named in
 * sim/regulars.js, and `beside` is for when they are on the bench with you.
 */
export const REGULARS = {
  mags: {
    first: "Mags is conducting the traffic with a wooden spoon. It's good. She's good.",
    again: ["Mags is back on the traffic. The first half was patchy, she says, but the buses have come round to it.", "Mags holds up two fingers and a van waits. The van couldn't tell you why.", "Mags brings the buses in one at a time, like violins.", "Mags wants less from the motorbikes. She gets it."],
    christmas: "There are no buses on Christmas Day. Mags is conducting the rests.",
    rain: (n) => ["It's come on to rain, and nobody had cued it. Mags brings it down with both hands. It's a bit quieter. Isn't it?", "Mags shushes the rain. She's got the buses to think of.", "Mags has written the rain in now. It's got most of the second half."][n % 3],
    music: "Mags hears the speaker, turns round and takes over. It had been getting by without her.",
  },
  tony: {
    first: "Tony's walking Duke. There's a lead and there's a collar, and when Duke stops, Tony stops.",
    again: ["Duke's found something. Tony gives him a minute.", "“He's not normally like this with people,” says Tony. Duke isn't like anything.", "Duke wanted to come this way, says Tony. He generally does.", "Tony says Duke's getting on now. You say he doesn't look it."],
    tidies: "Tony picks up after Duke. You can't fault him.",
    pats: "Tony gives Duke a rub behind the ears. Bigger dog than you'd thought.",
    tells: "“Sit,” says Tony. You've got to say, there's nothing standing.",
    throws: "Tony throws the ball for Duke. Good throw. Duke's thinking about it.",
    offers: "Tony holds the collar out so you can say hello. “Let him smell your hand first,” he says.",
    crow: "A crow walks straight through Duke. Tony looks away, for Duke's sake.",
    rain: (n) => ["Tony's holding his hand over Duke. It's keeping the rain off, you can't say it isn't.", "Duke won't shake himself while there's people about, says Tony. He's considerate.", "Tony's soaked. Duke's bone dry."][n % 3],
    music: "Tony dances. Duke's sat down. Duke's more of an albums dog.",
    asks: { new: "Tony wants to know if there's room for two. You can see one.", again: "Duke wanted to come over, says Tony. He remembers you. Room for two?", refused: "“He's forgiven you,” says Tony, and looks at the other end of the bench." },
    sits: "Tony sits down, and has a look that Duke's comfortable.", no: "Tony says that's all right. Duke didn't want to anyway.", leaves: "“Come on, then,” says Tony, to the end of the lead. He gives it a minute.",
    beside: { chat: ["“He likes you,” says Tony. You find you're pleased.", "Tony says Duke's a rescue. He doesn't say who from what.", "Mind your feet, says Tony. You mind your feet."], rain: "“He'd sooner be under the bench,” says Tony about the rain. You look. You couldn't say he wasn't.", can: "“Keep it up off the ground,” says Tony. Duke had a bad Christmas.", crow: "Tony covers Duke's eyes. There's a crow about, and it'll only set him off.", nods: "Tony's nodding. He says Duke knows this one." },
  },
  phils: {
    first: "Two men go by with an armchair. They're both called Phil.",
    again: ["The Phils again, with the armchair, going the same way as before. You didn't see it come back.", "The Phils put the armchair down so one of them can sit in it and think about where it goes.", "“It's nearly there,” says Phil. The other Phil has heard this about other armchairs.", "The Phils go by. “We tried it by the window,” one of them says. “It didn't take.”", "The armchair goes past. You nod to it now.", "The Phils are taking the armchair out for the afternoon. It's been in all week."],
    rain: (n) => ["It's raining on the armchair, so one of the Phils sits in it to keep the seat dry. The other's got the arms.", "“It's only its first wash,” says Phil.", "“They did say wipe-clean,” says Phil. The other Phil's waiting to see who starts."][n % 3],
    music: "The Phils put the armchair down for the music, and take it in turns to have the good seat. There's only the one seat.",
  },
  dennis: {
    first: "Dennis has squared up to a pigeon. It's a staring contest, and the pigeon's got an eye on each side.",
    again: ["Dennis wants a rematch. The pigeon's had some chips and is up for it.", "Same pigeon, says Dennis. He'd know it anywhere. He looks at the wrong one first.", "Dennis has been in training. He's been looking at a wall.", "Dennis has asked for a neutral pigeon. This is the same pigeon."],
    loses: (n) => [`Dennis blinked. That's ${40 + n}–nil, and he keeps the score himself, so you know it's fair.`, `${40 + n}–nil. Dennis shakes his head at the pigeon, and the pigeon walks off with it.`, `Dennis says he was distracted. ${40 + n}–nil.`][n % 3],
    can: "“Not before a match,” Dennis tells your can.",
    rain: (n) => ["Dennis dries his head with the towel. The towel's been out in it as well.", "Dennis says the wet suits a pigeon. He isn't complaining. He's just telling you before, not after.", "Dennis towels off. He's wetter, but he feels looked after."][n % 3],
    music: "Dennis works on his footwork while the music's on. The pigeon's watching his feet.",
    asks: { new: "Dennis is between rounds, and could do with a corner. Yours has a bench in it.", again: "Dennis is back, and he says you were lucky for him. He lost. But he says you were lucky.", refused: "Dennis says there's no hard feelings about last time. He's staring a bit." },
    sits: "Dennis sits down like a man who's gone eight rounds with something that weighs a pound.", no: "Dennis says he'll stand. It keeps him sharp.", leaves: "Dennis hears a bell. He's up and off.",
    beside: { chat: ["“It's all in the neck,” says Dennis. He hasn't got one, the way he's sitting.", "“I had it rattled on Tuesday,” says Dennis.", "Dennis asks you to hold his towel. He's wearing it. You hold an end."], rain: "“I'm at my best in this,” says Dennis, dripping. You ask about his worst. He says it's similar.", can: "Dennis asks if that's for the swelling. There isn't any swelling. He'll have a hold of it anyway.", crow: "“Different division,” says Dennis, about the crow.", nods: "Dennis is nodding, and keeping his guard up." },
  },
  colette: {
    first: "Colette's walking backwards, with the wing mirror off a car. It's so the crows can't get behind her.",
    again: ["Colette checks her mirror and pulls out.", "Colette goes by backwards. “You were here before,” she says, and from where she is, that's what's coming.", "Colette reverses past. She'd have beeped, but it brings the crows.", "Colette thanks a lamp post for waiting."],
    crow: "Colette's seen a crow in the mirror, so there's two of them. She backs away from one, towards the other.",
    rain: (n) => ["Colette gives her mirror a wipe. It's dry behind her, she says, so she must be driving into it.", "Colette's got her sleeve going on the mirror, side to side. It squeaks on the way back.", "Colette says there's a lot of rain in here, and shows you which mirror."][n % 3],
    music: "Colette dances. She starts at the end.",
    asks: { new: "Colette would like the end with nothing behind it. She's checked, and it's your bench.", again: "“It's you,” says Colette, with her back to you. She never forgets the back of a head. Can she sit?", refused: "Colette says last time you had a crow with you, and she quite understands. Is it gone?" },
    sits: "Colette reverses in, first go.", no: "Colette goes back the way she's looking.", leaves: "Colette looks both ways, twice, in the mirror, and pulls away.",
    beside: { chat: ["“They can't get behind you on a bench,” says Colette. “That's what a bench is.”", "Colette holds up the mirror so you can see what you've been missing. It's a bin.", "“You're closer than you look,” Colette tells you."], rain: "Colette tips the rain out of her mirror and has another look. It's still Catford.", can: "Colette checks behind your can. It's clear.", crow: "Colette's holding the mirror up at a crow, so that it knows how it feels.", nods: "Colette's nodding. In the mirror she's shaking her head." },
  },
  doreen: {
    first: "Doreen's looking for a crow called Len. He's had four pounds off her since March.",
    again: ["Doreen's up to date with her book, and Len isn't.", "Doreen's checking the trees. It's four pounds and it's not the four pounds.", "“Tell him I was civil,” says Doreen, to a pigeon.", "Doreen's put a reminder under the bin. Len goes by the bin."],
    crow: (n) => `Doreen holds her hand out to Len. Len looks at the hand. It's ${pounds(40 + n)} now, with the interest.`,
    can: "“You want that in the shade,” says Doreen about your can. “It's not a geranium.”",
    sunless: { can: "“You want to get on with that,” says Doreen about your can. “It's not a geranium.”" },
    rain: (n) => ["Doreen's put the book up her coat. It's the only copy of what Len owes.", "Doreen's getting wet and the book isn't. There's two of you could live through a soaking, she says, and one that couldn't.", "Rain's no excuse, says Doreen. Len's got a waterproof."][n % 3],
    music: "Doreen puts her hand out for the music as well, in case it owes her anything.",
    asks: { new: "Doreen would like the other end, for the view. Len uses that branch.", again: "Doreen's kept you a line in her book, and it's a good one. Budge up, she says.", refused: "Doreen's got you down as “busy”. Are you still busy?" },
    sits: "Doreen sits down and gets the book out. The bench feels audited.", no: "Doreen writes that down.", leaves: "Doreen shuts the book. That's him gone to roost, and she knows where.",
    beside: { chat: ["“He's good for it,” says Doreen. “He's just not good for it yet.”", "Doreen's adding something up. For a moment it's you. She crosses it out.", "She lent it him for chips, she says. She'd do it again."], rain: "Doreen's sitting on the book to keep it dry. She's gone up an inch.", can: "“Hold it by the top,” says Doreen. “Your hand's drinking more of it than you are.”", crow: "“That's not him,” says Doreen about a crow, “but he'll tell him.”", nods: "Doreen's tapping the book in time. She's down as enjoying it." },
  },
  perry: {
    first: "Perry's opening the path. He's got a chain of ring pulls, some ribbon and the kitchen scissors. People had just been using it.",
    again: ["Perry declares the bin open. It takes it well.", "Perry's opening the lamp post. It's been up for years, but not officially.", "“And without further ado,” says Perry, and there's some further ado.", "Perry declares your bench open. You sit up a bit."],
    can: "Perry sees your can and raises his own. “The bench,” he says. You drink to the bench.",
    rain: (n) => ["Perry declares the rain open. It had started without him.", "Perry welcomes the rain, and says how far it's come.", "Perry thanks everybody for standing. You're sat down. He thanks you for that."][n % 3],
    music: "Perry stands to attention for the music. It might be the anthem. You can't be too careful.",
    asks: { new: "Perry asks if the bench could receive him for a short visit.", again: "Perry's back for the second reading. He understands you're now a sitting member. Might he?", refused: "Perry's brought your last answer with him, to be reconsidered." },
    sits: "Perry takes his seat. There's some applause, and it's Perry.", no: "Perry thanks you for your letter.", leaves: "Perry says it's been an honour to have you. He's wanted at a hedge.",
    beside: { chat: ["Perry shakes your hand, and then the arm of the bench.", "“Nobody stood against me,” says Perry. “Nobody stood at all. It was very relaxed.”", "Perry asks what it is you do. You're doing it. He says to keep it up."], rain: "Perry says the rain's been a great support to him from the start.", can: "“Your health,” says Perry, and touches cans. His says clunk and yours says clink.", crow: "Perry nods to the crow. They sit on several of the same branches.", nods: "Perry's conducting himself with dignity, from the knees down." },
  },
};

/** Says something of somebody the way a function of the count or a plain line is written. */
const told = (words, n) => (typeof words === "function" ? words(n) : words);
/** What to say when a regular comes into view, who has been seen `n` times before. Some have something else to say at `christmas`. */
export const comesBy = (id, n, christmas = false) => (christmas && REGULARS[id].christmas) || (n ? REGULARS[id].again[(n - 1) % REGULARS[id].again.length] : REGULARS[id].first);
/** What to say when one has just begun something, if there is anything to say about it. `sun` is whether it is out. */
export const seenDoing = (id, event, n, sun = true) => told((!sun && REGULARS[id].sunless?.[event]) || REGULARS[id][event], n);
/** What a caller says, if they are one of the regulars: `how` is as `greets` in sim/regulars.js gives it. */
export const asks = (who, how) => REGULARS[regularOf(who)]?.asks[how];
export const lineOf = (who, what) => { const id = regularOf(who); return id && REGULARS[id][what]; };
