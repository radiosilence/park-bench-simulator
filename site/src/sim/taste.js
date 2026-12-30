// What everybody makes of the music. None of it is held against anybody: it changes who is about, and never a minute of the score.

/** What each neighbour in words.js likes, what one may ask for, and who would sooner sit somewhere quieter. The regulars follow, in the order of SITTERS in regulars.js. */
export const NEIGHBOURS = [
  { likes: ["house", "daft", "low"] }, { likes: ["dub", "low"], wants: "dub" }, { likes: ["low", "dub"] },
  { likes: ["jungle", "house"] }, { likes: ["low"], leaves: true }, { likes: ["jungle", "dub"], wants: "jungle" },
  { likes: ["low", "daft", "dub"] }, { likes: ["jungle", "house"] }, { likes: ["house", "low", "daft"] }, { likes: ["dub", "low"] }, { likes: ["daft", "house"] },
];
/** What somebody going by does about each kind of tune: `other` is any tune not listed. */
export const PASSING = {
  coat: { low: "waits", other: "leaves" }, stick: { dub: "dances", house: "dances", low: "waits", daft: "dances" }, jogger: { house: "dances", jungle: "dances" }, pram: { dub: "dances", house: "dances", low: "waits", daft: "dances", jungle: "leaves" },
  plank: { house: "dances", jungle: "dances", dub: "dances" }, scooter: { other: "dances" }, dogwalker: { low: "waits", dub: "waits", daft: "waits" }, trolley: { dub: "dances", daft: "dances", jungle: "dances" },
  plant: { dub: "dances", house: "dances", low: "waits" }, sofa: { other: "sits" }, bags: { daft: "dances", other: "asks" }, post: { house: "dances", other: "asks" },
};
export const WANTS = { bags: "daft", post: "house" };

/** `loud` is 0 to 3. Nobody going by minds a speaker they can hardly hear, and it takes all it has got to send them away. */
export function passing(kind, { mood, loud }) {
  const what = PASSING[kind]?.[mood] ?? PASSING[kind]?.other ?? null;
  return loud < 2 || (what === "leaves" && loud < 3) ? null : what;
}

/**
 * Somebody on the bench beside you, listening. `step` says what they have just done, if anything: nods, asks, thanks,
 * tuts or leaves. Tunes nobody can put a name to are nodded at.
 */
export function createListener(who) {
  const { likes, wants, leaves } = NEIGHBOURS[who];
  let heard = 0, cross = 0, nodded = false, asked = false, tutted = false;
  return {
    step(dt, { mood, loud }) {
      const good = !mood || likes.includes(mood);
      heard += dt;
      if (asked === true && mood === wants) { asked = "had"; return "thanks"; }
      if (good && !nodded && heard > 6) { nodded = true; return "nods"; }
      if (good || loud < 1) return null;
      if (wants && !asked && heard > 7) { asked = true; return "asks"; }
      if (!leaves || loud < 2) return null;
      cross += dt;
      if (!tutted && cross > 5) { tutted = true; return "tuts"; }
      return tutted && cross > 13 ? "leaves" : null;
    },
  };
}
