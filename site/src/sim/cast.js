/**
 * The birds, one by one. `look` is what the drawing is given to tell it apart by, `seen` what a sitter would notice
 * first, and `habit` what it does that the others do not; `way` names that habit for the brains in flock.js.
 */
export const CAST = [
  { id: "keith", kind: "crow", place: "park", name: "Keith", look: { mark: 1 }, seen: "a white feather in one wing", way: "single", habit: "Takes one, goes away to eat it, and comes back for one more. Never two." },
  { id: "maureen", kind: "crow", place: "park", name: "Maureen", look: { ring: "#e4572e" }, seen: "a red ring on one leg", way: "stack", habit: "Stacks them. Two, then three, and a look at you before the fourth." },
  { id: "inspector", kind: "crow", place: "park", name: "The Inspector", look: { mark: 2 }, seen: "a white patch under the chin", way: "round", habit: "Walks all the way round a nut before touching it." },
  { id: "deputy", kind: "crow", place: "park", name: "The Deputy", look: { size: 0.9 }, seen: "the smallest one, always behind another", way: "second", habit: "Never goes first." },
  { id: "pam", kind: "crow", place: "park", name: "Pam", look: { scruff: true }, seen: "feathers on end, as if up since four", way: "hide", habit: "Buries every other one, puts a leaf on it, and forgets." },
  { id: "colin", kind: "crow", place: "park", name: "Colin", look: { young: true }, seen: "brown in the wings, so one of this year's", way: "beg", habit: "Can feed himself. Asks to be fed anyway." },
  { id: "sue", kind: "crow", place: "park", name: "Big Sue", look: { size: 1.13, mark: 5 }, seen: "a pale, bare base to the bill, and the size of a cat", way: "big", habit: "Comes down in the middle, and there turns out to be room." },
  { id: "len", kind: "crow", place: "catford", name: "Len", look: { mark: 4 }, seen: "a grey neck, like a scarf", way: "single", habit: "Takes one across the road to eat it, and waits for the lights." },
  { id: "duchess", kind: "crow", place: "catford", name: "The Duchess", look: { ring: "#f2b233", size: 1.05 }, seen: "a yellow ring on one leg", way: "round", habit: "Inspects it. You can tell it isn't what she's used to." },
  { id: "halfpast", kind: "crow", place: "catford", name: "Half Past", look: { mark: 5 }, seen: "a pale, bare base to the bill", way: "punctual", habit: "Turns up at half past, on the dot. Nobody knows who told him about clocks." },
  { id: "trolley", kind: "crow", place: "catford", name: "Trolley", look: { mark: 6 }, seen: "one white feather in the tail", way: "stack", habit: "Will not make two trips." },
  { id: "bev", kind: "crow", place: "catford", name: "Bev", look: { scruff: true, mark: 1 }, seen: "a white wing feather and hair like a hedge", way: "hide", habit: "Hides them in the planter. The planter must be mostly nuts." },
  { id: "give", kind: "magpie", place: "park", name: "Give", look: {}, seen: "the one with the long tail", pair: "take", habit: "Gets there first and is robbed by Take." },
  { id: "take", kind: "magpie", place: "park", name: "Take", look: { train: 0.66 }, seen: "the one with the short tail", pair: "give", habit: "Has never found a nut. Has had hundreds." },
  { id: "lost", kind: "magpie", place: "catford", name: "Lost", look: { train: 0.7 }, seen: "the one with half a tail", pair: "found", habit: "Starts every argument and finishes none." },
  { id: "found", kind: "magpie", place: "catford", name: "Found", look: {}, seen: "the one with a whole tail", pair: "lost", habit: "Has things. Won't say where from." },
  { id: "landlord", kind: "robin", place: "park", name: "The Landlord", look: {}, seen: "a robin, on its own", habit: "Owns the bench, the path and, on reflection, you." },
  { id: "management", kind: "robin", place: "catford", name: "Management", look: { mark: 7 }, seen: "a robin, a bit faded, on its own", habit: "Comes round to see that everything's all right with your crumbs." },
];
/** The tune each crow comes down for and the one it turns its back on; the others will hear anything out. */
export const TASTES = {
  keith: ["dub", "daft"], maureen: ["house", "low"], inspector: ["low", "jungle"], pam: ["jungle", "low"], colin: ["jungle", "dub"], sue: ["dub", "house"],
  len: ["house", "daft"], duchess: ["low", "house"], halfpast: ["house", "dub"], trolley: ["jungle", "low"], bev: ["daft", "jungle"],
};
export const byId = Object.fromEntries(CAST.map((b) => [b.id, b]));

/** What a crow may bring. None of it is worth anything, except that a crow chose it. */
export const GIFTS = {
  button: "a red button", top: "a bottle top", key: "a small brass key", marble: "a green marble", clip: "a paper clip, bent into a shape",
  ringpull: "a ring pull", die: "a die, showing three", shell: "a snail shell, vacant", peg: "half a clothes peg", spoon: "a teaspoon",
};
export const GIFT_KINDS = Object.keys(GIFTS);
