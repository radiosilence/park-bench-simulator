import { byId, GIFTS, TASTES } from "./sim/cast.js";
import { FRIEND, eats } from "./sim/flock.js";

const cap = (s) => s[0].toUpperCase() + s.slice(1), a = (kind) => `a ${kind}`;
/** What the player calls it: a name once it has eaten your food, and until then only what it is. */
export const nameOf = (id, known) => (known[id]?.n ? byId[id].name : a(byId[id].kind));
export const Name = (id, known) => cap(nameOf(id, known));
export const giftWords = (kind) => GIFTS[kind];
export const standing = (t = 0) => (t >= 0.85 ? "an old friend" : t >= FRIEND ? "a friend" : t >= 0.25 ? "getting used to you" : "making up its mind about you");
const FOOD = { peanut: "peanuts", walnut: "walnuts", crumb: "crumbs" }, TUNES = { dub: "dub", house: "a bit of piano", low: "a slow one", jungle: "jungle", daft: "the one with the ducks" };
/** Who a bird is and what it likes, for anybody who asks by pointing at it. Its taste in music takes longer to find out. */
export function about(id, known) {
  const { name, kind, seen, habit } = byId[id], food = eats(kind).map((f) => FOOD[f]), likes = food.length > 2 ? "anything you've got" : food.join(" and "), me = known[id], [loves, hates] = TASTES[id] ?? [];
  if (!me?.n) return `${cap(seen)}. ${seen.startsWith(a(kind)) ? "" : `${cap(a(kind))}. `}Likes ${likes}. You haven't been introduced.`;
  return `${name}. ${habit} Likes ${likes}${loves && me.t >= FRIEND ? `, and ${TUNES[loves]}. Can't stand ${TUNES[hates]}` : ""}.`;
}
export const FOOD_NAMES = { peanut: "Peanut", walnut: "Walnut", crumb: "Crumbs" };

export const FEED = {
  first: "Point at the ground and throw. Not at your feet: out where the bird is happy to come. Then keep still.",
  on: "Point at the ground and throw.",
  far: "You throw like somebody with a desk job. Nearer than that.",
};

/** One line for something a bird has done, or nothing if it goes without saying. `any` picks from a list. */
export const TELL = {
  seen: ({ who, kind }) => ({
    crow: `A crow is watching you: ${byId[who].seen}.`,
    magpie: "Two magpies come down, talking. One for sorrow, two for your lunch.",
    robin: "A robin. It looks at the ground by your boots, and then at you, as if you'd dropped something and it was being polite.",
  })[kind],
  again: ({ who, away }) => (away ? `${byId[who].name} is here. ${byId[who].name} lives in the other place. It's a bus, or it's a coincidence.` : byId[who].kind === "robin" ? `${byId[who].name}'s back.` : `${byId[who].name}'s here. You were seen coming.`),
  named: ({ who }) => `You call this one ${byId[who].name}. ${byId[who].habit}`,
  friend: ({ who }) => ({ crow: `${byId[who].name} has decided about you. It's yes.`, magpie: `${byId[who].name} would now rob you last.`, robin: `${byId[who].name} considers the matter of whose bench it is closed.` })[byId[who].kind],
  army: () => "That's five crows who'd know you anywhere. They've stopped leaving when you do.",
  stack: ({ who, n }) => (n > 2 ? `${byId[who].name} has three in there now, and is looking at a fourth.` : `${byId[who].name} fits a second one in.`),
  round: ({ who }) => `${byId[who].name} goes all the way round it. You could be anybody.`,
  beg: ({ who, of, known }) => `${byId[who].name} crouches and shouts at ${nameOf(of, known)} to be fed. He's bigger than ${nameOf(of, known)}.`,
  room: ({ who }) => `${byId[who].name} lands. The others remember they were standing somewhere else.`,
  buried: ({ who, known }) => `${Name(who, known)} buries it, puts a leaf on top, and looks round to see who saw. You saw.`,
  crack: ({ who, known }) => `${Name(who, known)} drops the walnut on the path from a great height. That's a nutcracker, that is. That's the path.`,
  dither: ({ who, known, any }) => any([`${Name(who, known)} looks at the food, and at you, and does the sum again. It'd rather it was further out.`, `${Name(who, known)} takes two steps in and one step back. Sit still.`, `${Name(who, known)} pretends to be interested in a leaf.`]),
  squabble: ({ who, with: o, known }) => `${Name(who, known)} and ${nameOf(o, known)} are having it out over one peanut. There's a bag of them.`,
  robbed: ({ who, by, known }) => `${known[by]?.n ? byId[by].name : "The other one"} has it now. ${known[who]?.n ? byId[who].name : "The first one"} looks at you as a witness.`,
  startled: ({ n }) => (n > 1 ? "That moved you, and it moved them." : "You moved. It's gone up a tree to think about it."),
  arm: ({ who, can, table, known }) => (table ? `${Name(who, known)} is on the table, checking what you had last time.` : can ? `${Name(who, known)} is standing on the rim of your can. You're not thirsty anyway.` : `${Name(who, known)} is on the arm of the bench, about a foot from your elbow. You stop breathing.`),
  looked: ({ who, what, known, any }) => any([`${Name(who, known)} walks round your ${what}, and looks in at both ends.`, `${Name(who, known)} gives your ${what} one tap. It isn't food. It's been checked.`]),
  boot: ({ who, known }) => `${Name(who, known)} is on your boot. It weighs less than the lace.`,
  gift: ({ who, gift }) => `${byId[who].name} has brought you ${GIFTS[gift]}. It's just there. It's for you.`,
  stolen: ({ who, gift, known }) => `${Name(who, known)} has ${GIFTS[gift].replace(/^an? /, "your ")}. You hadn't even picked it up.`,
  seenoff: ({ who, thief, known }) => `${byId[who].name} doesn't touch ${nameOf(thief, known)}. ${byId[who].name} just arrives, very close, and waits to be understood.`,
  returned: ({ who, gift }) => `${byId[who].name} puts ${GIFTS[gift].replace(/^an? /, "the ")} back where it was and stands next to it.`,
  lost: ({ gift }) => `That's ${GIFTS[gift].replace(/^an? /, "the ")} gone. Somewhere there's a nest with your things in it.`,
  fetched: ({ who, gift }) => `${byId[who].name} has got ${GIFTS[gift].replace(/^an? /, "your ")} back from the magpies. Nobody's saying how.`,
  nodding: ({ who, known, any }) => any([`${Name(who, known)} is nodding. It might be the walking.`, `${Name(who, known)} comes closer, head going. It's heard worse.`]),
  turned: ({ who, known }) => `${Name(who, known)} turns its back on the speaker. That's the review.`,
  agreed: ({ any }) => any(["Every crow on the grass is nodding. Nobody started it.", "They're all going in time. From the path it must look planned."]),
  rival: ({ who, known }) => `${Name(who, known)} is singing against it, from a height, and winning.`,
  ontop: ({ who, known }) => `${Name(who, known)} lands on the speaker and sings over it. It isn't close.`,
  drill: ({ any }) => any(["They all look at you, at the same moment. Then they all stop.", "Every crow turns its head to the left. There's nothing to the left.", "It goes quiet. You're being looked at by a committee."]),
};
/** What matters most, when several things happen at once; the rest can wait or be missed. */
export const WEIGHT = { army: 9, friend: 8, named: 7, stolen: 7, seenoff: 7, returned: 6, fetched: 7, gift: 7, lost: 6, seen: 5, again: 4, arm: 3, boot: 3, crack: 3, robbed: 3, stack: 2, round: 2, beg: 3, room: 3, buried: 2, drill: 4, startled: 4, squabble: 2, dither: 1, nodding: 3, turned: 4, agreed: 5, rival: 4, ontop: 5, looked: 3 };
/** Things worth saying only the first few times in an afternoon. */
export const TIMES = { arm: 2, boot: 2, buried: 1, crack: 1, round: 1, beg: 1, room: 1, stack: 2, squabble: 1, robbed: 1, dither: 3, drill: 2, startled: 2, again: 4, nodding: 2, turned: 1, agreed: 2, rival: 1, ontop: 1, looked: 2 };

export const ARMY = {
  walk: ["They walk you there. People step off the path without quite knowing why.", "You've an escort. Nobody asks you for the time.", "A man with a frisbee puts it away as you go by."],
  refuse: "They look at the crows. The crows look at them. They've remembered they're needed at home.",
  accept: "They sit down very carefully. “Are those with you?”",
  last: "That's the last bench that'll have any sun. The crows have been on it since four. Nobody's argued.",
  roost: "All at once they go, low over your head, home to the big trees. One of them says goodnight. It might have been a cough.",
};
export const SCOUT = {
  first: (name) => `${name} has gone ahead and sat on one. A crow only picks a bench with plenty of sun left in it.`,
  on: (names) => `, with ${names} on it`,
};
export const pickedUp = (g) => `You put ${GIFTS[g.kind].replace(/^an? /, "the ")} in the tin. ${byId[g.by].name} watches you do it.`;
/** Something for the back of a postcard, if anybody new made friends. */
export const cardLine = (made) => { const crows = made.filter((id) => byId[id].kind === "crow"), id = crows[0] ?? made[0]; return !id ? null : `${crows.length > 1 ? `Made friends with ${crows.length} crows.` : `Made friends with a ${byId[id].kind}.`} ${byId[id].name}. I'll explain when I see you.`; };
