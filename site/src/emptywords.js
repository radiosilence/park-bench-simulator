/** What a thing is called once it is finished with, and what picking it up to throw it is. */
export const NAMES = { can: "can", cup: "cup", butt: "end of the rollup", peel: "peel", box: "box", wrapper: "wrapper", packet: "crisp packet", stick: "lolly stick", tin: "can", beaker: "plastic glass" };
export const TAKE = { can: "Throw the can", cup: "Throw the cup", butt: "Throw the end", peel: "Throw the peel", box: "Throw the box", wrapper: "Throw the wrapper", packet: "Throw the packet", stick: "Throw the stick", tin: "Throw the can", beaker: "Throw the glass" };
/** The same for somebody on foot. */
export const PICK = { can: "Pick up the can", cup: "Pick up the cup", butt: "Pick up the end", peel: "Pick up the peel", box: "Pick up the box", wrapper: "Pick up the wrapper", packet: "Pick up the packet", stick: "Pick up the stick", tin: "Pick up the can", beaker: "Pick up the glass" };
const where = (aside) => (Math.abs(aside) < 25 ? "in front of you" : aside < 0 ? "on your left" : "on your right");
export const ASK = {
  first: (aside) => `There's a bin ${where(aside)}. Look at it, hold, and let go. The longer you hold, the harder it goes.`,
  again: (aside) => `The bin's ${where(aside)}.`,
  nowhere: "Look where you want it, hold, and let go. The longer you hold, the harder it goes.",
};
/** For anyone who cannot see where it went. */
export const WENT = { in: "It's in the bin.", out: "It's on the ground.", gone: "It's in the water." };
/** What whoever is beside you has to say, by the number they have in words.js: `in` when it goes in, and `out` when it does not. */
export const BESIDE = [
  { in: "The bags for life have a look in the bin, to see it's all right in there.", out: "The bags for life watch where it goes. It doesn't go far." },
  { in: "“Delivered,” says the postman.", out: "“Nobody in,” says the postman. “It happens.”" },
  { in: "The houseplant drops a leaf. You're both having a clear-out.", out: "The houseplant leans over for a look." },
  { in: "The jogger puts a hand up for you to slap, and then uses it to check their pulse.", out: "“It's the taking part,” says the jogger." },
  { in: "They say “hm”. It's one of the good ones.", out: "They look at it, and at the bin, and they put it down to the wind." },
  { in: "“Lovely,” says whoever owns the tartan trolley. Their eyes are shut.", out: "“Lovely,” says whoever owns the tartan trolley. Their eyes are shut." },
  { in: "Duke would've had that, says Tony, if it had been a bit lower.", out: "“Leave it,” says Tony. Duke leaves it." },
  { in: "Dennis holds your arm up for the crowd.", out: "Dennis says you had it beaten on points." },
  { in: "Colette saw that in the mirror. From there it came out.", out: "Colette says it went in, the way she was looking." },
  { in: "Doreen writes it down. It's the first good news in the book.", out: "Doreen writes down where it landed, in case anybody asks." },
  { in: "Perry declares the bin open.", out: "Perry declares that bit of ground open." },
];
