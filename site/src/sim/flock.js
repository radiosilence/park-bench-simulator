import { dice, goodFrom } from "./plan.js";
import { CAST, GIFT_KINDS, TASTES, byId } from "./cast.js";
import { speakerSpot } from "./things.js";

export const FRIEND = 0.5; // trust at which a bird comes for your company as well as your nuts
export const ARMY = 5; // friends among the crows that make an army
export const FOODS = ["peanut", "walnut", "crumb"];
export const OVER_TABLE = 3.1; // how far off the ground comes back into view from behind a picnic table
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * How near each kind comes to a stranger and to a friend, in metres; what one meal is worth in trust, and the most that
 * one afternoon is; what it eats; how fast it flies and goes on foot; and how wide it is.
 */
const KIND = {
  crow: { far: 5.4, near: 1.1, gain: 0.14, most: 0.3, likes: ["peanut", "walnut"], air: 7.5, foot: 0.62, wide: 0.42, meals: 6 },
  magpie: { far: 3.6, near: 1.6, gain: 0.1, most: 0.26, likes: ["peanut", "walnut", "crumb"], air: 6.6, foot: 1.5, wide: 0.34, meals: 4 },
  robin: { far: 2.3, near: 0, gain: 0.11, most: 0.52, likes: ["crumb"], air: 5.5, foot: 0.8, wide: 0.14, meals: 14 },
};

export const eats = (kind) => KIND[kind].likes;

/**
 * Everybody with feathers at one place. It lives in real seconds, since a crow takes as long to cross a path whatever
 * the afternoon is doing, and knows nothing of drawing. `saved` is what is kept between afternoons, and is changed in place.
 * Places are { x: east, y: north, z: height } in metres, and `yaw` is in radians clockwise from north.
 */
export function createFlock({ place, saved = {}, seed = 1 }) {
  const known = (saved.known ??= {}), tin = (saved.tin ??= []), stolen = (saved.stolen ??= []), rnd = dice(`flock ${seed}`), any = (list) => list[Math.floor(rnd() * list.length)], between = (a, b) => a + rnd() * (b - a);
  const today = {}; // what each has had, and learnt, this afternoon
  const calmly = { wind: 0, gust: 0, to: 0, rain: 0, cold: 0 };
  const flock = { birds: [], food: [], gifts: [], events: [], known, tin, still: 0, alarm: 0 };
  let t = 0, dt = 0, seat = null, ground = null, sitter = null, mood = {}, air = calmly, gale = 0, foul = 0, fresh = 0, brought = 0, next = {}, robbed = 0, drill = 0;
  const tell = (type, more = {}) => flock.events.push({ type, ...more });

  // --- who knows whom
  const friends = () => CAST.filter((c) => c.kind === "crow" && (known[c.id]?.t ?? 0) >= FRIEND);
  const army = () => friends().length >= ARMY;
  /** Crows talk. One that has never met you has heard about you. */
  const trust = (id) => known[id]?.t ?? (byId[id].kind === "crow" ? Math.min(0.26, 0.06 * friends().length) : 0);
  const isFriend = (b) => trust(b.id) >= FRIEND;
  const day = (id) => (today[id] ??= { meals: 0, gain: 0 });
  /** How near a bird will come just now: nearer the better it knows you and the longer nothing has moved. */
  function comfort(b) {
    const { far, near } = KIND[b.kind];
    return (near + (far - near) * (1 - Math.min(1, trust(b.id) / 0.85)) ** 1.25) * (1 + flock.alarm) * (1 - 0.3 * clamp((flock.still - 4) / 16, 0, 1)) * (mood.dog && !isFriend(b) ? 1.5 : 1) * (mood.quiet ? 0.7 : 1) * (1 - (b.nerve ?? 0));
  }
  function meal(b, food) {
    const k = KIND[b.kind], d = day(b.id), me = (known[b.id] ??= { t: trust(b.id), n: 0, g: 0 }), before = me.t;
    // Food dropped right at the edge of what a bird dares is worth the most; thrown well past it, much less.
    const daring = clamp(comfort(b) / Math.max(0.3, gap(food, sitter)), 0.35, 1), gain = Math.min(k.gain * daring * 0.82 ** d.meals, k.most - d.gain, 1 - me.t);
    me.t += Math.max(0, gain);
    d.gain += Math.max(0, gain);
    d.meals++;
    b.nerve = 0;
    me.n++;
    tell("meal", { who: b.id, food: food.kind });
    if (me.n === 1) tell("named", { who: b.id });
    if (before < FRIEND && me.t >= FRIEND) { tell("friend", { who: b.id }); if (b.kind === "crow" && friends().length === ARMY) tell("army"); }
    // Whoever is watching learns something too.
    for (const o of flock.birds) if (o !== b && o.kind === b.kind && known[o.id] && day(o.id).gain < KIND[o.kind].most) { const g = Math.min(gain * 0.2, 1 - known[o.id].t); known[o.id].t += Math.max(0, g); day(o.id).gain += Math.max(0, g); }
  }

  // --- where things are
  const local = (x, z) => { const a = seat.yaw; return { x: seat.x + Math.cos(a) * x - Math.sin(a) * z, y: seat.y - Math.sin(a) * x - Math.cos(a) * z }; };
  const onGround = ({ x, y }) => ({ x, y, z: ground.height(x, y) });
  const ok = (p) => ground.free(p.x, p.y);
  /** Places on the bench itself. The sitter's own arm may have a can on it, which a robin prefers. */
  function benchSpots() {
    const e = seat.end, at = (name, x, z, h, yaw) => ({ name, ...local(x, z), z: seat.z + h, yaw: seat.yaw + yaw });
    if (seat.table) return [at("arm", e * 0.42 - e * 0.3, -0.88, 0.762, Math.PI + e * 0.5)];
    if (!seat.back) return [];
    const ends = seat.arms === false ? [at("arm", e * 0.86, -0.1, 0.47, -e * 0.9), at("far", -e * 0.84, -0.1, 0.47, e * 0.5)] : [at("arm", e * 0.82, -0.235, mood.can ? 0.851 : 0.682, -e * 0.9), at("far", -e * 0.82, -0.16, 0.682, e * 0.5)];
    return [...ends, at("rail1", -e * 0.62, 0.317, 0.9, 0), at("rail2", -e * 0.2, 0.317, 0.9, 0.2), at("rail3", -e * 0.41, 0.317, 0.9, -0.1)];
  }
  /** Where there is room for one more: the far parts of the bench, and the bicycle that whoever sits there came on. */
  const roosts = () => { const bike = seat.bike?.(); return [...benchSpots().filter((s) => s.name !== "arm"), ...(bike ? [{ name: "bike", ...bike }] : [])].filter((s) => !taken(s.name)); };
  /** On top of the little speaker, which a robin takes for a rival. */
  const topOf = () => { const [x, z, h] = speakerSpot({ back: seat.arms ?? seat.back, table: seat.table }, seat.end); return { name: "speaker", ...local(x, z), z: seat.z + h + 0.144, yaw: seat.yaw + Math.PI + seat.end * 0.6 }; };
  const boot = () => { const [x, z, h] = seat.end > 0 ? [-0.135, -1.13, 0.236] : [0.1, -1.08, 0.236]; return { name: "boot", ...local(seat.end * 0.42 + x, z), z: seat.z + h, yaw: seat.yaw + Math.PI + 0.4 }; };
  const taken = (name) => flock.birds.some((b) => b.spot === name);
  /** A spot of open ground about `far` from the sitter, in front and to one side, that nobody is standing on. */
  function clearing(far, { side = 0, wide = 1.1, tries = 24 } = {}) {
    if (seat.table) far = Math.max(far, OVER_TABLE + 0.3);
    for (let i = 0; i < tries; i++) {
      const a = side + (rnd() - 0.5) * 2 * wide, d = far * between(0.92, 1.12), p = { x: sitter.x + Math.sin(seat.yaw + a) * d, y: sitter.y + Math.cos(seat.yaw + a) * d };
      if (ok(p) && !flock.birds.some((b) => b.at === "ground" && gap(b, p) < 0.45)) return onGround(p);
    }
    return null;
  }
  /** Somewhere high up to go, though not so high when it blows. */
  const perchFor = (b) => { const free = ground.perches.filter((p) => !flock.birds.some((o) => o !== b && o.at !== "ground" && gap(o, p) < 0.9)); if (!free.length) return null; const near = free.slice(0, b.kind === "robin" ? 3 : 7); return any(gale > 0.4 ? near.sort((p, q) => p.z - ground.height(p.x, p.y) - q.z + ground.height(q.x, q.y)).slice(0, 3) : near); };
  const towards = (b, p) => Math.atan2(p.x - b.x, p.y - b.y), turnTo = (a, b) => ((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI;

  // --- the body
  // `pose` is what a bird is about, and how one of its kind does that is for the drawing. `hops` and `pecks` count what has
  // been done, with the part of the next one that is under way, and `lift` is how far off the ground a hop has taken it.
  /** One jab with the bill, `long` seconds from start to end. `each` is told how far through it is. */
  function* jab(b, long, each = () => {}, pose = {}) {
    b.pecks = Math.ceil(b.pecks);
    for (let k = 0, n = b.pecks; k < 1;) { k = Math.min(1, k + dt / long); b.pecks = n + k; b.pose = pose; each(k); yield; }
  }
  /** Birds look about in jumps, and look at you with one eye. */
  function gaze(b, at) {
    if ((b.glance -= dt) <= 0) {
      b.glance = b.kind === "robin" ? between(0.3, 1.1) : between(0.4, 1.9);
      const free = rnd() < (at ? 0.35 : 1), way = at ? turnTo(b.yaw, towards(b, at)) : 0;
      const eye = b.kind === "robin" ? 0.35 : 0.75;
      b.turn = clamp(free ? between(-1.1, 1.1) : way + (way > 0 ? -eye : eye), -1.9, 1.9);
      b.nod = between(-0.12, 0.16);
      b.tilt = b.kind === "robin" ? any([-0.55, 0, 0, 0.55, 0.4]) : between(-0.12, 0.12);
    }
    return { turn: b.turn, nod: b.nod, tilt: b.tilt };
  }
  function* rest(b, seconds, { watch = sitter, face = null, ...pose } = {}) {
    // Nobody with feathers stands with their back to a wind.
    if (face === null && gale > 0.3 && !b.spot) face = air.to + Math.PI + between(-0.35, 0.35);
    for (const end = t + seconds; t < end;) {
      if (face !== null) b.yaw += clamp(turnTo(b.yaw, face), -dt * 7, dt * 7);
      const dip = b.kind === "robin" && b.glance > 0.5 && b.glance < 0.68 ? 0.013 : 0;
      b.pose = { ...gaze(b, drill > t ? sitter : watch), down: dip, cock: dip ? 0.7 : b.kind === "magpie" ? 0.18 + 0.12 * Math.sin(t * 5) * (b.glance < 0.5) : 0, ...pose };
      yield;
    }
  }
  /** On foot, each kind in its own way: a crow walks with a roll, a magpie bounds, and a robin hops, stops and listens. */
  function* go(b, to, { near = 0.04, run = 1 } = {}) {
    b.at = "ground";
    b.spot = null;
    const k = KIND[b.kind];
    let pace = 0.3;
    for (let guard = t + 14; gap(b, to) > near && t < guard;) {
      const way = towards(b, to), left = gap(b, to) - near;
      b.yaw += clamp(turnTo(b.yaw, way), -dt * 9, dt * 9);
      if (Math.abs(turnTo(b.yaw, way)) > 0.7) { b.pose = { turn: clamp(turnTo(b.yaw, way), -1, 1) }; yield; continue; }
      // It gets into its stride, and slows down before it is there.
      pace = Math.min(1, pace + dt * 3, 0.35 + left * 5);
      const stride = b.kind === "crow" ? k.foot * run * dt * pace : b.kind === "magpie" ? 0.3 : 0.11;
      if (b.kind === "crow" || (b.kind === "magpie" && left < 0.3)) {
        const step = Math.min(left, b.kind === "crow" ? stride : 0.5 * dt * pace), p = { x: b.x + Math.sin(way) * step, y: b.y + Math.cos(way) * step };
        if (!ok(p)) return false;
        Object.assign(b, onGround(p));
        b.pose = { turn: 0.2 * Math.sin(t * 1.3), nod: -0.05 };
        yield;
      } else {
        const l = Math.min(left, stride), from = { x: b.x, y: b.y }, p = { x: b.x + Math.sin(way) * l, y: b.y + Math.cos(way) * l }, long = b.kind === "magpie" ? 0.25 : 0.17, high = b.kind === "magpie" ? 0.1 : 0.035;
        if (!ok(p)) return false;
        b.hops = Math.ceil(b.hops);
        for (let h = 0, n = b.hops; h < 1;) { h = Math.min(1, h + dt / long); Object.assign(b, onGround({ x: from.x + (p.x - from.x) * h, y: from.y + (p.y - from.y) * h })); b.hops = n + h; b.lift = high * 4 * h * (1 - h); b.z += b.lift; b.pose = { lean: 0.2, cock: b.kind === "magpie" ? 0.95 - 0.45 * h : 0.3 * (1 - h) }; yield; }
        if (b.kind === "robin" && rnd() < 0.3) yield* rest(b, between(0.3, 1));
        else if (b.kind === "magpie" && rnd() < 0.2) yield* rest(b, 0.25);
      }
    }
    return gap(b, to) <= near + 0.02;
  }
  /** Through the air to a place, in a shallow arc, ending with the brakes on. */
  function* fly(b, to, { spot = null, high = 1, hush = false } = {}) {
    const from = { x: b.x, y: b.y, z: b.z }, far = Math.hypot(gap(from, to), to.z - from.z), way = Math.atan2(to.x - from.x, to.y - from.y);
    // A wind behind gets it there sooner and one ahead later, and one from the side takes it wide with its nose turned into it.
    const own = KIND[b.kind].air, along = air.wind * Math.cos(air.to - way), across = air.wind * Math.sin(air.to - way), crab = Math.asin(clamp(across / own, -0.8, 0.8));
    const long = Math.max(0.6, far / clamp(own * Math.cos(crab) + along, own * 0.4, own * 1.6) + 0.45), start = Math.min(0.4, long * 0.35), stop = Math.min(0.55, long * 0.4), full = 1 / (long - (start + stop) / 2), up = clamp(far * 0.1, 0.15, 2.2) * high * (1 - 0.45 * gale), veer = clamp(far * 0.12, 0, 2.5) * (rnd() < 0.5 ? -1 : 1) * (1 - gale) + clamp(across * far * 0.05, -4, 4);
    b.spot = spot;
    // Down on its legs first, turning to where it is going.
    if (b.at !== "air") for (const end = t + (b.kind === "robin" ? 0.09 : 0.2); t < end;) { b.yaw += clamp(turnTo(b.yaw, way), -dt * 9, dt * 9); b.pose = { down: 0.1 * KIND[b.kind].wide, lean: 0.12, nod: 0.1 }; yield; }
    b.at = "air";
    b.lift = 0;
    if (!hush && far > 1) tell("flap", { kind: b.kind, far: gap(b, sitter) });
    for (let k = 0; k < 1;) {
      k = Math.min(1, k + dt / long);
      const s = k * long, e = s < start ? (full * s * s) / (2 * start) : s < long - stop ? full * (s - start / 2) : 1 - (full * (long - s) ** 2) / (2 * stop), side = Math.sin(e * Math.PI) * veer, before = { x: b.x, y: b.y };
      b.x = from.x + (to.x - from.x) * e + Math.cos(way) * side;
      b.y = from.y + (to.y - from.y) * e - Math.sin(way) * side;
      b.z = Math.max(from.z + (to.z - from.z) * e + 4 * up * e * (1 - e), ground.height(b.x, b.y) * (k < 0.9 ? 1 : 0) + (k < 0.9 ? 0.05 : -1e9));
      const head = Math.hypot(b.x - before.x, b.y - before.y) > 0.005 ? Math.atan2(b.x - before.x, b.y - before.y) : b.yaw, land = clamp((s - long + 0.5) / 0.5, 0, 1), nose = head - crab, bank = turnTo(b.yaw, nose + turnTo(nose, air.to + Math.PI) * land * gale), rise = clamp(1 - s / 0.4, 0, 1);
      b.yaw += clamp(bank, -dt * 8, dt * 8);
      // A crow rows, and rests on its wings now and then; a magpie flaps in bursts with a glide between; a robin shuts its wings between bursts.
      const rests = !land && !rise && (b.kind === "crow" ? s % 2.6 > 1.9 : b.kind === "magpie" ? s % 1.1 > 0.65 : s % 0.5 > 0.34) && along > -2, glide = rests || (b.kind !== "robin" && land > 0 && land < 0.4);
      b.pose = { air: 1, land, tuck: land > 0.25 || rise > 0.5 ? 0 : 1, lean: 0.04 + 0.8 * land + 0.4 * rise, roll: clamp(bank * 1.6, -0.6, 0.6), power: glide ? 0 : 0.72 + 0.35 * Math.max(land, rise, clamp(-along / 5, 0, 1)), reach: rests && b.kind === "robin" ? 0.2 : 1, fan: 0.15 + 0.85 * land, nod: -0.1 };
      yield;
    }
    Object.assign(b, { x: to.x, y: to.y, z: to.z, at: spot || to.perch ? "perch" : "ground" });
    if (to.yaw !== undefined) b.yaw = to.yaw;
    b.pose = { down: 0.03 * KIND[b.kind].wide, lean: 0.3, fan: 0.4 };
    yield;
  }
  function* caw(b, times = 3) {
    tell(b.kind === "crow" ? "caw" : b.kind === "magpie" ? "chatter" : "song", { far: gap(b, sitter), times });
    if (b.kind === "robin") return yield* rest(b, 1.8, { gape: 0.6, nod: 0.25, tilt: 0 });
    for (let i = 0; i < times; i++) for (let k = 0; k < 1; k += dt / (b.kind === "crow" ? 0.46 : 0.16)) { const on = k < 0.62; b.pose = b.kind === "crow" ? { lean: on ? -0.05 : 0.2, nod: on ? 0.28 : 0, gape: on ? 1 : 0, fan: on ? 0.5 : 0.1, down: on ? 0.012 : 0 } : { cock: on ? 0.7 : 0.1, gape: on ? 1 : 0.2, nod: 0.1 }; yield; }
  }
  function* up(b) { const p = perchFor(b); if (p) yield* fly(b, { ...p, perch: true, yaw: towards(p, sitter) + between(-0.5, 0.5) }); else yield* away(b); }
  /** Off, out of the picture. */
  function* away(b, { back = false } = {}) { const a = seat.yaw + between(-1.2, 1.2), far = b.kind === "robin" ? 26 : 55, p = { x: b.x + Math.sin(a) * far, y: b.y + Math.cos(a) * far }; yield* fly(b, { ...p, z: ground.height(p.x, p.y) + (b.kind === "robin" ? 3 : 14), perch: true }, { high: 0.4 }); b[back ? "hidden" : "gone"] = true; yield; }

  // --- food
  const loose = (f) => f.state === "ground" && !f.by;
  function claim(b, f) { f.by = b; b.claim = f; }
  function letGo(b) {
    if (b.claim?.by === b) b.claim.by = null;
    b.claim = null;
    if (b.holds) { if (GIFT_KINDS.includes(b.holds)) flock.gifts.push({ kind: b.holds, by: b.gift ?? b.id, ...onGround(b), t, on: "ground" }); else flock.food.push({ kind: b.holds, ...onGround(b), h: 0, state: "ground", by: null, t }); b.holds = null; b.stack = 0; }
  }
  /** The nearest thing it likes and dares to fetch, or else the one it would like to. */
  function wants(b) {
    const { meals } = day(b.id);
    // A friend that has had a couple leaves the rest to those who have only just come.
    if (meals >= KIND[b.kind].meals || (meals > 1 && b.kind === "crow" && isFriend(b) && flock.birds.some((o) => o.kind === "crow" && !isFriend(o) && day(o.id).meals < 4))) return {};
    const dare = comfort(b), all = flock.food.filter((f) => loose(f) && KIND[b.kind].likes.includes(f.kind)).sort((p, q) => gap(p, b) - gap(q, b));
    return { f: all.find((f) => gap(f, sitter) >= dare * 0.96), tempting: all[0] };
  }
  function* pick(b, f) {
    b.yaw += turnTo(b.yaw, towards(b, f));
    yield* jab(b, 0.42, (k) => { if (k > 0.45 && f.state === "ground") { f.state = "held"; flock.food.splice(flock.food.indexOf(f), 1); b.holds = f.kind; b.stack = (b.stack ?? 0) + 1; meal(b, f); } });
    b.claim = null;
  }
  /** Holds it down with a foot and takes it to bits. */
  function* eat(b, pecks = 3 + Math.floor(rnd() * 3)) {
    const f = { kind: b.holds, ...onGround({ x: b.x + Math.sin(b.yaw) * 0.1, y: b.y + Math.cos(b.yaw) * 0.1 }), h: 0, state: "ground", by: b, t };
    b.holds = null; b.stack = 0;
    flock.food.push(f);
    b.claim = f;
    for (let i = 0; i < pecks; i++) {
      yield* jab(b, 0.34, undefined, { down: 0.012 });
      if (b.kind !== "robin") tell("peck", { far: gap(b, sitter) });
      yield* rest(b, between(0.15, 0.6));
    }
    flock.food.splice(flock.food.indexOf(f), 1);
    b.claim = null;
  }
  /** Far enough off to eat in peace, which is no distance at all among friends. */
  function* retire(b, more = 0) {
    const d = (isFriend(b) ? 0.5 : 2.6 * (1 - trust(b.id))) + more;
    if (d < 0.6) return;
    const a = towards(sitter, b), p = { x: b.x + Math.sin(a) * d, y: b.y + Math.cos(a) * d };
    if (ok(p)) yield* go(b, p, { run: 1.6 });
  }
  /** Flies up with a walnut and lets the path open it. */
  function* crack(b) {
    for (let tries = rnd() < 0.5 ? 1 : 2; tries > 0; tries--) {
      const p = clearing(Math.max(3.2, comfort(b)), { wide: 0.6 }) ?? onGround(b);
      yield* fly(b, { ...p, z: p.z + 7.5, perch: true }, { high: 0 });
      b.at = "air";
      const nut = { kind: "walnut", ...p, z: b.z - 0.2, h: 1, state: "air", by: b, fall: 0, t };
      b.holds = null; b.stack = 0; b.claim = nut;
      flock.food.push(nut);
      yield* fly(b, { ...onGround({ x: p.x + between(0.3, 0.5), y: p.y + between(-0.3, 0.3) }) }, { high: 0, hush: true });
      for (const end = t + 2; nut.state === "air" && t < end;) yield;
      tell("crack", { who: b.id });
      yield* go(b, nut, { near: 0.12 });
      flock.food.splice(flock.food.indexOf(nut), 1);
      b.claim = null;
      b.holds = tries > 1 ? "walnut" : "crumb"; b.stack = 1;
      if (tries > 1) yield* rest(b, 0.6);
    }
    yield* eat(b);
  }
  function* bury(b) {
    yield* retire(b, 0.8);
    for (let i = 0; i < 4; i++) { yield* jab(b, 0.34); if (i === 1) { b.holds = null; b.stack = 0; } }
    tell("buried", { who: b.id });
    yield* rest(b, 1.2);
  }
  /** Goes to what is on the ground and does with it whatever this one does. */
  function* feed(b, f) {
    const { way } = byId[b.id];
    claim(b, f);
    if (b.at !== "ground" || gap(b, f) > 4) {
      // Down at a decent distance, and the last of it on foot.
      const a = towards(sitter, f), side = Math.sign(turnTo(a, towards(f, b))) || 1, off = b.kind === "robin" ? 0.7 : isFriend(b) ? 0.7 : 1.5, spots = [0.5, 0, 1.1, -0.5, 1.6].map((s) => ({ x: f.x + Math.sin(a + side * s) * off, y: f.y + Math.cos(a + side * s) * off })), p = spots.find(ok);
      if (!p) { f.by = null; f.state = "lost"; b.claim = null; return; }
      yield* fly(b, onGround(p));
      if (way === "big") { tell("room", { who: b.id }); for (const o of flock.birds) if (o !== b && o.kind === "crow" && o.at === "ground" && gap(o, b) < 1.8 && !o.claim) push(o, makeRoom(o, b)); }
      yield* rest(b, isFriend(b) ? 0.3 : 0.9);
    }
    if (way === "round" && gap(b, f) > 0.2) { const a0 = towards(f, b); for (let i = 1; i <= 5; i++) { const p = { x: f.x + Math.sin(a0 + i * 1.05) * 0.42, y: f.y + Math.cos(a0 + i * 1.05) * 0.42 }; if (ok(p)) yield* go(b, p, { near: 0.08 }); } tell("round", { who: b.id }); }
    if (way === "beg") { const mum = flock.birds.find((o) => o !== b && o.kind === "crow" && o.at === "ground" && gap(o, b) < 5); if (mum) { yield* go(b, mum, { near: 0.5, run: 1.6 }); tell("beg", { who: b.id, of: mum.id }); for (const end = t + 2.2; t < end;) { b.yaw += clamp(turnTo(b.yaw, towards(b, mum)), -dt * 6, dt * 6); b.pose = { lean: -0.05, down: 0.03, gape: 1, nod: 0.35, droop: 1 }; yield; } } }
    if (f.state !== "ground" || !(yield* go(b, f, { near: KIND[b.kind].wide * 0.32, run: isFriend(b) ? 1.2 : 1 }))) { if (f.by === b) f.by = null; if (f.state === "ground" && gap(b, f) < 0.8) f.state = "lost"; b.claim = null; return; }
    // The last look before the grab.
    if (!isFriend(b) && b.kind !== "robin") yield* rest(b, 0.5);
    yield* pick(b, f);
    if (b.kind === "robin") { b.holds = null; b.stack = 0; return yield* rest(b, between(0.4, 1)); }
    if (way === "stack") for (let more; b.stack < 3 && (more = flock.food.find((x) => loose(x) && x.kind === "peanut" && gap(x, b) < 1.6 && gap(x, sitter) >= comfort(b) * 0.96));) { claim(b, more); if (!(yield* go(b, more, { near: 0.13, run: 1.3 }))) break; yield* pick(b, more); if (b.stack > 1) tell("stack", { who: b.id, n: b.stack }); }
    if (b.kind === "magpie") return yield* carryOff(b);
    if (f.kind === "walnut") return yield* crack(b);
    if (way === "hide" && day(b.id).meals % 2 === 0) return yield* bury(b);
    if (way === "single" && !isFriend(b)) { yield* up(b); yield* rest(b, 1.5, { down: 0.02 }); b.holds = null; b.stack = 0; return yield* rest(b, 1); }
    yield* retire(b);
    for (let n = Math.max(1, b.stack ?? 1); n > 0; n--) { b.holds ??= "peanut"; yield* eat(b); }
  }
  /** Too near you to be comfortable: comes to the edge of its nerve, looks, sidles, and thinks about it. */
  function* dither(b, f) {
    const d = comfort(b), a = towards(sitter, f), p = { x: sitter.x + Math.sin(a) * d * 1.05, y: sitter.y + Math.cos(a) * d * 1.05 };
    if (!ok(p)) return yield* rest(b, 2);
    if (b.at !== "ground") yield* fly(b, onGround({ ...(ok({ x: p.x + Math.sin(a), y: p.y + Math.cos(a) }) ? { x: p.x + Math.sin(a), y: p.y + Math.cos(a) } : p) }));
    yield* go(b, p, { near: 0.15 });
    b.nerve = Math.min(0.72, (b.nerve ?? 0) + 0.2);
    tell("dither", { who: b.id });
    yield* rest(b, between(1.2, 2.4), { face: towards(b, f), watch: sitter });
    const s = { x: b.x + Math.cos(a) * between(-0.5, 0.5), y: b.y - Math.sin(a) * between(-0.5, 0.5) };
    if (ok(s)) yield* go(b, s, { near: 0.05 });
    yield* rest(b, between(0.6, 1.6));
  }
  function* makeRoom(b, from) { const a = towards(from, b), p = { x: b.x + Math.sin(a) * 0.9, y: b.y + Math.cos(a) * 0.9 }; if (ok(p)) yield* go(b, p, { run: 2 }); yield* rest(b, 1, { watch: from }); }

  /** Goes over to something, walks round it, and finds out whether it is food. */
  function* nose(b, at, what) {
    yield* rest(b, between(0.7, 1.8), { watch: at });
    const a = towards(at, b), near = (turn, d) => ({ x: at.x + Math.sin(a + turn) * d, y: at.y + Math.cos(a + turn) * d });
    if (b.at !== "ground") { const p = near(0, 1.2); if (!ok(p)) return; yield* fly(b, onGround(p)); }
    for (const p of [near(0, 0.42), near(1.1, 0.4)]) if (ok(p)) { yield* go(b, p, { near: 0.06 }); yield* rest(b, between(0.5, 1.1), { face: towards(b, at), watch: at }); }
    if (gap(b, at) > 0.7) return;
    yield* jab(b, 0.34);
    tell("looked", { who: b.id, what });
    yield* rest(b, between(1.5, 3), { face: towards(b, at) });
  }

  // --- presents
  const giftAt = () => { const arm = !mood.can && !mood.cup && (seat.back || seat.table) && !taken("arm"); return arm ? { ...benchSpots()[0], on: "arm" } : { ...onGround(local(seat.end * 0.42 + 0.36, -1.5)), on: "ground" }; };
  /** One present each in an afternoon at most, from those who have come to trust you, and one at a time. */
  const mayBring = (b) => brought < 3 && trust(b.id) >= 0.42 && !day(b.id).gave && day(b.id).meals > 1 && !flock.gifts.length && !flock.birds.some((o) => o.hidden || GIFT_KINDS.includes(o.holds));
  function* bring(b) {
    brought++;
    const back = army() && stolen.length ? stolen.shift() : null, me = known[b.id], left = GIFT_KINDS.filter((k) => !tin.some((g) => g.k === k)), kind = back?.k ?? any(left.length ? left : GIFT_KINDS);
    yield* away(b, { back: true });
    for (const end = t + between(3, 6); t < end;) yield;
    b.hidden = false;
    b.holds = kind; b.stack = 1; b.gift = back?.by ?? b.id;
    const to = giftAt(), a = towards(sitter, to), step = clearing(1.7, { wide: 0.7 }) ?? onGround(local(seat.end * 0.42, -2.2));
    if (to.on === "arm") yield* fly(b, to, { spot: "arm" });
    else { yield* fly(b, step); yield* go(b, to, { near: 0.12 }); }
    yield* jab(b, 0.7, (k) => { if (k > 0.45 && b.holds) { b.holds = null; b.stack = 0; flock.gifts.push({ kind, by: b.gift, ...to, x: to.x + (to.on === "arm" ? 0 : Math.sin(a) * 0.02), t }); me.g++; day(b.id).gave = true; tell(back ? "fetched" : "gift", { who: b.id, gift: kind }); } });
    if (to.on === "arm") yield* fly(b, step);
    else yield* go(b, step, { near: 0.1 });
    yield* rest(b, 5, { face: towards(b, sitter) });
  }

  // --- what each kind does with its afternoon
  /** A friend's idea of company: the back of the bench, the far arm, or standing about near your feet. */
  function* company(b) {
    const spots = roosts(), r = rnd();
    if (r < 0.34 && spots.length) { const on = any(spots); yield* fly(b, on, { spot: on.name }); return yield* rest(b, between(5, 13)); }
    if (r < 0.8) {
      const p = clearing(between(1.6, 3.4));
      if (p) { if (gap(b, p) > 3 || b.at !== "ground") yield* fly(b, p); else yield* go(b, p); if (rnd() < 0.3) yield* preen(b); return yield* rest(b, between(2, 6), { face: rnd() < 0.5 ? towards(b, sitter) : null }); }
    }
    if (b.at === "perch" && !b.spot) return yield* rest(b, between(3, 7));
    yield* up(b);
    if (rnd() < 0.4) yield* caw(b, 2);
    yield* rest(b, between(3, 8));
  }
  function* preen(b) { for (let i = 0; i < 6; i++) { const s = i % 3 ? 1 : -1; for (let k = 0; k < 1; k += dt / 0.4) { b.pose = { turn: s * 2.2, nod: -0.75 - 0.15 * Math.sin(k * TAU), tilt: s * 0.2, lean: 0.3 }; yield; } } }
  function* crow(b) {
    const { f, tempting } = wants(b), { way } = byId[b.id];
    if (mayBring(b) && rnd() < 0.45) return yield* bring(b);
    if (b.at === "perch" && !b.spot && !isFriend(b)) { yield* rest(b, between(1.5, 3) + 2.5 * (1 - trust(b.id))); if (rnd() < 0.3) yield* caw(b, 2 + Math.floor(rnd() * 2)); }
    if (f && way === "second" && !flock.birds.some((o) => o !== b && o.kind === "crow" && day(o.id).meals)) return yield* rest(b, 1.5);
    if (f) { b.bored = 0; return yield* feed(b, loose(f) ? f : wants(b).f ?? f); }
    if (tempting && loose(tempting) && b.at) { b.bored = 0; return yield* dither(b, tempting); }
    if (cannot(b) && mood.music.loud > 1 && b.at === "ground" && rnd() < 0.6) { tell("turned", { who: b.id }); return yield* rest(b, between(5, 8), { face: towards(sitter, b), watch: null }); }
    if (isFriend(b)) return yield* company(b);
    b.bored += 1;
    if (b.bored > 7) return yield* away(b);
    if (b.at === "ground" && b.bored > 2) return yield* up(b);
    yield* rest(b, between(2, 4));
  }
  // --- music. It is something to have an opinion about, and never a reason to trust anybody less or come less near.
  const cannot = (b) => !!mood.music && TASTES[b.id]?.[1] === mood.music.mood;
  /** Standing about in time. A bird that likes it says so with its whole neck, and an army all at once. */
  function sway(b) {
    if (b.pose === b.swayed || b.at === "air" || b.hidden || b.claim || cannot(b)) return;
    const keen = TASTES[b.id]?.[0] === mood.music.mood || (b.kind === "crow" && army()), k = (keen ? 1 : 0.35) * mood.music.nod;
    b.pose = b.swayed = { ...b.pose, nod: (b.pose.nod ?? 0) + 0.3 * k, down: (b.pose.down ?? 0) + 0.055 * KIND[b.kind].wide * k };
    if (keen && !b.said && b.kind === "crow" && !army() && gap(b, sitter) < 9) { b.said = true; tell("nodding", { who: b.id }); }
  }
  // --- weather
  /** What the wind and the wet do to a bird on top of whatever it is about. */
  function weathers(b) {
    if (b.pose === b.felt || b.pose === b.swayed || b.hidden) return;
    const flying = b.at === "air", wet = clamp((air.rain - 0.1) / 1.5, 0, 1);
    if (flying) { if (gale > 0.05) b.pose = b.felt = { ...b.pose, buffet: gale * (0.5 + 0.5 * air.gust) }; return; }
    // A gust finds out whoever is not holding on, and they put their wings out for it.
    if (air.gust < 0.4) b.rocked = false; else if (gale > 0.45 && air.gust > 0.7 && !b.rocked) { b.rocked = true; if (rnd() < 0.6) b.balance = t + between(0.25, 0.6); }
    if (wet > 0) { b.shake ??= t + between(3, 12); if (t > b.shake + 0.7) b.shake = t + between(6, 18); } else b.shake = undefined;
    if (gale < 0.05 && wet <= 0 && air.cold <= 0) return;
    b.pose = b.felt = { ...b.pose, fluff: Math.max(wet, air.cold) * (1 - 0.6 * gale), tip: 0.2 * wet * (1 - gale) - 0.34 * gale, buffet: 0.6 * gale * (0.4 + 0.6 * air.gust), shake: t > b.shake ? 1 : 0, ...(t < b.balance ? { air: 1, reach: 0.6, power: 0.7, fan: 0.6 } : null) };
  }
  let agreed = null;
  const partner = (b) => flock.birds.find((o) => o.id === byId[b.id].pair && o.at === "ground" && !o.hidden);
  /** Nose to nose over a nut that one of them already has. */
  function* squabble(b, o) {
    tell("squabble", { who: b.id, with: o.id });
    for (const end = t + between(1.6, 2.8); t < end;) {
      b.yaw += clamp(turnTo(b.yaw, towards(b, o)), -dt * 9, dt * 9);
      const hop = Math.max(0, Math.sin(t * 9 + (b.id < o.id ? 0 : Math.PI)));
      Object.assign(b, onGround(b)); b.lift = hop * 0.13; b.z += b.lift;
      b.pose = hop > 0.3 ? { air: 1, lean: 0.55, power: 1, reach: 0.85, fan: 0.8, gape: b.holds ? 0 : 1 } : { lean: 0.1, gape: b.holds ? 0 : 1, cock: 0.6 };
      yield;
    }
    Object.assign(b, onGround(b));
    b.lift = 0;
  }
  function* carryOff(b) {
    const o = partner(b), a = towards(sitter, b) + between(-0.8, 0.8), p = { x: b.x + Math.sin(a) * 1.8, y: b.y + Math.cos(a) * 1.8 };
    if (ok(p)) yield* go(b, p, { near: 0.2 });
    if (o && !o.holds && !o.claim && rnd() < 0.75 && gap(b, o) < 7) {
      push(o, (function* () { yield* go(o, b, { near: 0.36 }); yield* squabble(o, b); if (o.holds) yield* eat(o); })());
      for (const end = t + 3; gap(o, b) > 0.55 && t < end;) { b.pose = gaze(b, o); yield; }
      yield* squabble(b, o);
      // Take takes. The others are about even.
      if (b.holds && (byId[o.id].id === "take" || (b.id !== "take" && rnd() < 0.5))) { o.holds = b.holds; o.stack = 1; b.holds = null; b.stack = 0; tell("robbed", { who: b.id, by: o.id }); return yield* rest(b, 1.4, { watch: o }); }
    }
    if (rnd() < 0.4) return yield* bury(b);
    if (b.holds) yield* eat(b);
  }
  function* steal(b, g) {
    g.eyed = b;
    if (g.on === "arm") yield* fly(b, { ...benchSpots()[0], z: g.z }, { spot: "arm" });
    else { const p = clearing(2, { wide: 0.8 }); if (p) yield* fly(b, p); yield* go(b, g, { near: 0.12 }); }
    const i = flock.gifts.indexOf(g);
    if (i < 0) return;
    flock.gifts.splice(i, 1);
    b.holds = g.kind; b.stack = 1; b.gift = g.by;
    robbed++;
    tell("stolen", { who: b.id, gift: g.kind });
    const p = clearing(4.4) ?? clearing(3), hero = flock.birds.find((o) => o.kind === "crow" && isFriend(o) && !o.hidden && !o.holds);
    if (p) yield* fly(b, p);
    if (hero) {
      push(hero, seeOff(hero, b));
      yield* rest(b, 6, { watch: hero });
    }
    stolen.push({ k: g.kind, by: g.by });
    b.holds = null; b.stack = 0;
    tell("lost", { who: b.id, gift: g.kind });
    yield* away(b);
  }
  /** A crow does not hit a magpie. It arrives. */
  function* seeOff(b, thief) {
    yield* caw(b, 2);
    if (thief.gone) return;
    yield* fly(b, onGround({ x: thief.x + 0.5, y: thief.y + 0.2 }), { high: 1.4 });
    if (thief.gone) return;
    letGo(thief);
    const g = flock.gifts.at(-1);
    push(thief, away(thief));
    for (const o of flock.birds) if (o.kind === "magpie" && o !== thief) push(o, away(o));
    tell("seenoff", { who: b.id, thief: thief.id });
    next.magpie = t + 60;
    if (!g) return;
    yield* rest(b, 0.8);
    yield* go(b, g, { near: 0.12, run: 1.4 });
    if (!flock.gifts.includes(g)) return;
    flock.gifts.splice(flock.gifts.indexOf(g), 1);
    b.holds = g.kind; b.stack = 1; b.gift = g.by;
    const to = giftAt(), step = clearing(1.8, { wide: 0.6 }) ?? onGround(b);
    yield* fly(b, step);
    if (to.on === "ground") yield* go(b, to, { near: 0.12 });
    b.holds = null; b.stack = 0;
    flock.gifts.push({ ...g, ...(to.on === "arm" ? onGround(b) : to), on: "ground", t: t + 1e6 });
    tell("returned", { who: b.id, gift: g.kind });
    yield* rest(b, 4, { face: towards(b, sitter) });
  }
  function* magpie(b) {
    const g = flock.gifts.find((g) => t - g.t > 9 && !g.eyed), { f, tempting } = wants(b);
    if (g && !robbed && b.id !== "give") return yield* steal(b, g);
    if (f) { b.bored = 0; return yield* feed(b, f); }
    if (tempting) { b.bored += 0.5; if (b.bored < 6) return yield* dither(b, tempting); }
    b.bored += 1;
    if (b.bored > 6) { const o = partner(b); if (o) o.bored = 9; return yield* away(b); }
    const p = clearing(Math.max(3, comfort(b)) * between(1, 1.3));
    if (p) { if (b.at !== "ground" || gap(b, p) > 5) yield* fly(b, p); else yield* go(b, p, { near: 0.2 }); }
    if (rnd() < 0.3) yield* caw(b, 6);
    yield* rest(b, between(0.6, 2));
  }
  function* robin(b) {
    const { f, tempting } = wants(b), bold = trust(b.id);
    if (f) { b.bored = 0; return yield* feed(b, f); }
    if (tempting) { b.bored = 0; return yield* dither(b, tempting); }
    b.bored += 1;
    if (b.bored > (isFriend(b) ? 30 : 9)) return yield* away(b);
    if (mood.music && rnd() < 0.3) {
      const near = mood.speaker && bold > 0.1 && !mood.busy && !taken("speaker");
      if (near) yield* fly(b, topOf(), { spot: "speaker" });
      tell(near ? "ontop" : "rival", { who: b.id });
      yield* caw(b);
      return yield* rest(b, near ? between(3, 5) : 1);
    }
    const r = rnd(), arm = benchSpots()[0];
    if (arm && bold > 0.24 && r < 0.4 && !mood.busy && !taken("arm") && !flock.gifts.some((g) => g.on === "arm")) { yield* fly(b, arm, { spot: "arm" }); tell("arm", { who: b.id, can: !!mood.can && !seat.table, table: !!seat.table }); if (rnd() < 0.6) yield* caw(b); for (const end = t + between(4, 8); t < end && !mood.busy;) yield* rest(b, 0.3); if (mood.busy) { const p = clearing(1.6); if (p) yield* fly(b, p); } return; }
    if (bold > 0.14 && r < 0.72 && !seat.table && !taken("boot")) { yield* fly(b, boot(), { spot: "boot" }); tell("boot", { who: b.id }); return yield* rest(b, between(5, 9), { face: seat.yaw + Math.PI + 0.35, lean: 0.62 }); }
    const bike = r > 0.9 && seat.bike?.();
    if (bike && !taken("bike")) { yield* fly(b, bike, { spot: "bike" }); if (rnd() < 0.5) yield* caw(b); return yield* rest(b, between(5, 10)); }
    const p = clearing(clamp(comfort(b), 1.4, 3) * between(1, 1.4));
    if (p) { if (b.at !== "ground" || gap(b, p) > 2) yield* fly(b, p); else yield* go(b, p); }
    if (rnd() < 0.25) yield* caw(b);
    yield* rest(b, between(0.8, 2.5));
  }
  const BRAIN = { crow, magpie, robin };

  // --- the army
  const RANK = [[-1.5, -3], [1.5, -3], [-0.5, -3.3], [0.5, -3.3], [-2.4, -2.4], [2.4, -2.4], [-3.1, -1.5], [3.1, -1.5]];
  function* rank(b, i) {
    const spots = roosts(), [x, z] = RANK[i % RANK.length], p = local(x, z);
    if (i % 3 === 2 && spots.length) { yield* fly(b, spots[0], { spot: spots[0].name }); return yield* rest(b, between(9, 13)); }
    if (ok(p)) { yield* fly(b, { ...onGround(p), yaw: seat.yaw }); return yield* rest(b, between(9, 12), { face: seat.yaw + x * 0.15, watch: null }); }
    yield* up(b);
    yield* rest(b, 6);
  }
  function* stare(b, at) { if (b.at === "ground" && gap(b, at) > 1) { const a = towards(at, b) + between(-0.5, 0.5), p = { x: at.x + Math.sin(a) * 1.1, y: at.y + Math.cos(a) * 1.1 }; if (ok(p)) yield* go(b, p, { near: 0.15, run: 1.8 }); } yield* rest(b, 4, { watch: at, face: b.at === "ground" ? towards(b, at) : null }); }
  /** Home to roost, low over your head, all at once. */
  function* roost(b, wait) { yield* rest(b, wait); const over = { ...sitter, z: seat.z + 2.6 + rnd() }; yield* fly(b, { ...over, perch: true }, { high: 0.3 }); yield* away(b); }

  // --- coming and going
  const push = (b, script) => { letGo(b); b.z -= b.lift; b.lift = 0; b.hops = Math.ceil(b.hops); b.pecks = Math.ceil(b.pecks); b.script = script; };
  function arrive(id, { with: how = null } = {}) {
    if (flock.birds.some((b) => b.id === id)) return null;
    const who = byId[id], far = who.kind === "robin" ? 16 : 45, a = seat.yaw + between(-0.9, 0.9), at = { x: sitter.x + Math.sin(a) * far, y: sitter.y + Math.cos(a) * far };
    const b = { id, kind: who.kind, ...at, z: ground.height(at.x, at.y) + (who.kind === "robin" ? 2 : 9), yaw: a + Math.PI, at: "air", spot: null, pose: {}, lift: 0, hops: 0, pecks: 0, holds: null, stack: 0, claim: null, glance: 0, turn: 0, nod: 0, tilt: 0, bored: 0, away: who.place !== place };
    flock.birds.push(b);
    if (!(id in today)) { day(id); if (known[id]?.n) tell("again", { who: id, away: b.away }); else tell("seen", { who: id }); }
    b.script = how ?? (function* () {
      if (b.kind === "crow" && !(isFriend(b) && flock.food.some(loose))) return yield* up(b);
      const p = clearing(b.kind === "robin" ? 2.8 : Math.max(4, comfort(b) * 1.1));
      if (p) yield* fly(b, p); else yield* up(b);
    })();
    return b;
  }
  const here = (kind) => flock.birds.filter((b) => b.kind === kind).length, due = (name, wait) => { next[name] ??= t + wait * (1 + 1.5 * foul); if (t < next[name]) return false; next[name] = undefined; return true; };
  function arrivals() {
    const nuts = flock.food.some((f) => loose(f) && f.kind !== "crumb"), crumbs = flock.food.some((f) => loose(f) && f.kind === "crumb"), home = (kind) => CAST.filter((c) => c.kind === kind && c.place === place), hour = mood.minute % 60;
    // At night there is only a robin, where there is a lamp for it to sing by.
    if (mood.roosting && !mood.lamp) return;
    const [r] = home("robin");
    if (!here("robin") && !mood.dog && due("robin", crumbs || trust(r.id) >= FRIEND ? between(1.5, 3.5) : between(14, 26))) arrive(r.id);
    if (crumbs && !here("robin")) next.robin = Math.min(next.robin ?? 1e9, t + 3);
    if (mood.roosting) return;
    if (flock.gifts.length && next.magpie > t + 9 && !robbed) next.magpie = t + 9;
    if (!here("magpie") && (nuts || flock.gifts.length) && !mood.dog && due("magpie", between(16, 34))) for (const c of home("magpie")) { if (day(c.id).meals < KIND.magpie.meals) arrive(c.id); }
    // Friends come of their own accord; the rest are drawn by nuts, and only so many new ones in an afternoon.
    const list = [...home("crow"), ...friends().filter((c) => c.place !== place && army())], friend = list.filter((c) => trust(c.id) >= FRIEND && !flock.birds.some((b) => b.id === c.id));
    if (friend.length && here("crow") < 9 && due("friend", between(1, army() ? 1.6 : 4))) return void arrive(any(friend).id);
    const strangers = flock.birds.filter((b) => b.kind === "crow" && !isFriend(b)).length;
    if (strangers >= 3 || !due("crow", nuts ? between(2, 5) : between(9, 18))) return;
    const open = list.filter((c) => trust(c.id) < FRIEND && !flock.birds.some((b) => b.id === c.id) && day2(c.id) < KIND.crow.meals && (c.way !== "punctual" || (hour >= 30 && hour < 42)) && (known[c.id] || c.id in today || fresh < 2 + (friends().length > 1)));
    // Whoever knows you best is the likeliest to look in, and of the unknown the first in the list, who is the easiest to tell apart.
    const best = open.filter((c) => known[c.id] && day2(c.id) < 3).sort((p, q) => trust(q.id) - trust(p.id))[0], one = best && rnd() < 0.6 ? best : open.find((c) => !known[c.id]) ?? open[0];
    if (!one) return;
    if (!known[one.id] && !(one.id in today)) fresh++;
    arrive(one.id);
  }
  const day2 = (id) => today[id]?.meals ?? 0;

  Object.assign(flock, {
    trust, comfort, isFriend, meals: day2,
    friends: () => friends().map((c) => c.id),
    get army() { return army(); },
    /**
     * You sit down somewhere: `at` is { x, y, z, yaw, end, back, table } and `land` says what the ground is like. One bird
     * may be `waiting` there already, and an escort arrives `from` where it was walking.
     */
    settle(at, land, { waiting = null, from = null } = {}) {
      const same = seat && gap(seat, at) < 1.6; // or the other side of the same table
      seat = at;
      ground = land;
      sitter = { ...local(at.end * 0.42, -0.35), z: at.z };
      if (same) return;
      flock.birds.length = flock.food.length = flock.gifts.length = 0;
      flock.still = flock.alarm = 0;
      next = {};
      const ready = waiting && arrive(waiting), rail = benchSpots().find((s) => s.name === "rail1");
      if (ready) { Object.assign(ready, rail ? { ...rail, name: undefined, at: "perch", spot: "rail1" } : { ...onGround(local(-at.end * 1.4, -1.6)), at: "ground" }); ready.script = rest(ready, 12); }
      if (army()) friends().map((c) => c.id).slice(0, 9).forEach((id, i) => {
        const b = arrive(id), was = from?.find((f) => f.id === id), p = local(...RANK[i % RANK.length]);
        if (!b) return;
        Object.assign(b, was ? { x: was.x, y: was.y, z: was.z, yaw: was.yaw, at: "ground" } : { x: p.x + between(-4, 4), y: p.y + between(-4, 4) });
        if (!was) b.z = ground.height(b.x, b.y) + between(1.5, 4);
        b.script = rank(b, i);
      });
    },
    /** Has one bird do one thing, whatever it was about: for watching it do that. */
    bid(id, what, ...how) { const b = flock.birds.find((o) => o.id === id) ?? arrive(id); push(b, { go, fly, rest, caw, preen, jab, up, away }[what](b, ...how)); return b; },
    /** Along the bench to the other end. */
    slide(end) { if (seat.end === end) return; seat = { ...seat, end }; sitter = { ...local(end * 0.42, -0.35), z: seat.z }; flock.startle(0.5); },
    /** Something moved. Whoever is nearer than they like goes up into the trees; friends only flinch. */
    startle(how = 0.5) {
      flock.alarm = Math.min(1.2, flock.alarm + how);
      flock.still = 0;
      let gone = 0;
      for (const b of flock.birds) if (b.at !== "air" && !b.hidden && gap(b, sitter) < comfort(b) && (!isFriend(b) || how > 0.9)) { push(b, up(b)); b.nerve = 0; gone++; }
      if (gone) tell("startled", { n: gone });
      return gone;
    },
    /** Something from the bag, thrown to a place. */
    toss(kind, x, y, from) {
      const n = kind === "crumb" ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const p = { x: x + (n > 1 ? between(-0.28, 0.28) : 0), y: y + (n > 1 ? between(-0.28, 0.28) : 0) };
        flock.food.push({ kind, x: from.x, y: from.y, z: from.z, from, to: onGround(ok(p) ? p : { x, y }), k: 0, h: 1, state: "thrown", by: null, t, spin: rnd() * 6 });
      }
      while (flock.food.length > 40) { const i = flock.food.findIndex(loose); if (i < 0) break; flock.food.splice(i, 1); }
    },
    /** Something that is not food has come down at a place: a crow or a magpie that is near it, and not busy, may go and see. */
    curious(at, what) {
      const b = flock.birds.filter((o) => o.kind !== "robin" && ["ground", "perch"].includes(o.at) && !o.hidden && !o.holds && !o.claim && gap(o, at) < 16 && gap(at, sitter) > comfort(o) * 0.75).sort((p, q) => gap(p, at) - gap(q, at))[0];
      if (b && ok(at) && rnd() < 0.75) push(b, nose(b, onGround(at), what));
    },
    /** Picks up the present nearest a place, or the oldest. */
    take(g = flock.gifts[0]) {
      const i = flock.gifts.indexOf(g);
      if (i < 0) return null;
      flock.gifts.splice(i, 1);
      tin.push({ k: g.kind, by: g.by, at: place });
      if (tin.length > 60) tin.shift();
      return g;
    },
    /** The army takes an interest in somebody. */
    stareAt(p) { for (const b of flock.birds) if (b.kind === "crow" && isFriend(b) && b.at !== "air" && !b.holds) push(b, stare(b, p)); },
    /**
     * Lets `seconds` go by. `now` says what else is going on: the minute of the day, whether a hand is busy with the can,
     * whether there is a can or a cup on the arm, a dog about, whether it is time to go home and there is a `lamp` lit over the bench, whether the `speaker` is on the
     * bench, and if it is playing the `music`: { title, mood, loud, nod }, with `nod` from 0 to 1 and back on every beat. The
     * `air` is { wind, gust, to, rain, cold }: metres a second near the ground, how much of a gust there is from 0 to 1, where
     * the wind blows to clockwise from north, millimetres an hour, and from 0 to 1 how much of a coat it calls for.
     */
    step(seconds, now = {}) {
      if (!seat) return;
      dt = Math.min(0.2, seconds);
      t += dt;
      const dusk = now.roosting && !mood.roosting;
      mood = now;
      air = now.air ?? calmly;
      gale = clamp((air.wind - 1.5) / 5, 0, 1);
      foul = Math.max(gale * 0.7, clamp((air.rain - 0.5) / 5, 0, 1));
      flock.still += dt;
      flock.alarm *= Math.exp(-dt / 5);
      for (const f of flock.food) {
        if (f.state === "thrown") {
          f.k = Math.min(1, f.k + dt / 0.62);
          const { from, to, k } = f;
          f.x = from.x + (to.x - from.x) * k; f.y = from.y + (to.y - from.y) * k; f.z = from.z + (to.z - from.z) * k + 4 * 0.55 * k * (1 - k);
          if (k === 1) { f.state = "ground"; f.h = 0; tell("landed", { food: f.kind }); }
        } else if (f.state === "air") { f.fall += 9.8 * dt; f.z -= f.fall * dt; const low = ground.height(f.x, f.y); if (f.z <= low) { f.z = low; f.h = 0; f.state = "ground"; tell("dropped", { far: gap(f, sitter) }); } }
      }
      for (let i = flock.food.length - 1; i >= 0; i--) if (flock.food[i].state === "lost" || (loose(flock.food[i]) && t - flock.food[i].t > 150)) flock.food.splice(i, 1);
      arrivals();
      if (dusk) flock.birds.forEach((b, i) => { if (b.kind === "crow") push(b, roost(b, i * 0.25)); });
      if (army() && !drill) drill = -(t + between(20, 35));
      if (drill < 0 && t > -drill) { if (flock.birds.filter((b) => b.kind === "crow" && b.at !== "air").length >= ARMY) { drill = t + 2.4; tell("drill"); for (const b of flock.birds) b.glance = 0; } else drill = 0; }
      if (drill > 0 && t > drill) drill = 0;
      for (const b of flock.birds) if (!b.script || b.script.next().done) b.script = BRAIN[b.kind](b);
      for (const b of flock.birds) weathers(b);
      if (mood.music) {
        for (const b of flock.birds) sway(b);
        if (army() && agreed !== mood.music.title && flock.birds.filter((b) => b.kind === "crow" && b.at === "ground" && !b.claim).length >= ARMY) { agreed = mood.music.title; tell("agreed"); }
      }
      if (!mood.speaker) for (const b of flock.birds) if (b.spot === "speaker") push(b, up(b));
      // Nobody stands in anybody else.
      const down = flock.birds.filter((b) => b.at === "ground" && !b.hidden);
      for (let i = 0; i < down.length; i++) for (let j = i + 1; j < down.length; j++) {
        const a = down[i], b = down[j], d = gap(a, b), room = (KIND[a.kind].wide + KIND[b.kind].wide) * 0.42;
        if (d >= room || d < 1e-4) continue;
        for (const [p, s] of [[a, 1], [b, -1]]) { const q = { x: p.x + ((a.x - b.x) / d) * s * (room - d) * 0.3, y: p.y + ((a.y - b.y) / d) * s * (room - d) * 0.3 }; if (ok(q)) { const lift = p.z - ground.height(p.x, p.y); Object.assign(p, onGround(q)); p.z += lift; } }
      }
      flock.birds = flock.birds.filter((b) => !b.gone);
    },
  });
  return flock;
}

/**
 * Benches that friendly crows have picked out: `n` of those near enough to walk to, all with `KNOWS` minutes of sun
 * still to come at both ends when you get there. When no bench has that, the one that is lit last. In the rain it is dry
 * that they want, and where there is neither sun nor rain they stay with you. A crow is never wrong.
 */
export function scout(afternoon, { seat, t, used, n, roll = Math.random }) {
  const wet = afternoon.rains(t), good = goodFrom(afternoon, seat, t).filter(([, s]) => !used.has(s)).map(([walk, s]) => [walk + roll() * 2, s]);
  if (t >= afternoon.sunset || (!wet && !afternoon.sunny)) return [];
  if (!good.length) return n && !wet && afternoon.last.seat !== seat && afternoon.sees(seat, afternoon.last.seat, t) ? [afternoon.last.seat] : [];
  return good.sort((a, b) => a[0] - b[0]).slice(0, n).map(([, s]) => s);
}
/** How many scouts so many friends send. */
export const scouts = (friends) => (friends >= ARMY ? 3 : friends >= 3 ? 2 : friends ? 1 : 0);
/** An army makes a long walk a minute shorter: people get out of the way. */
export const ESCORT = 1, LONG_WALK = 3;
