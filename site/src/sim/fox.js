// The fox that comes by at night. It has a look at whoever is there, takes what is thrown and goes. It is nobody's friend, however
// often it is fed. It goes by the seconds that pass on the bench, as the birds do, and draws nothing.

const TROT = 1.5, CREEP = 0.55, BOLT = 3.4; // metres a second
const WATCHES = 7.5, NEAR = 1.7; // metres from the sitter that it stops to look, and that it will come no closer than
const SMELLS = 13; // metres it finds food from
const MOST = 3; // pieces it eats before it takes one away with it
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * `free` says whether there is room for it at a place. `doing` is `away`, `comes`, `looks`, `after` some food, `eats` or
 * `goes`, and `to` is where it is on its way to.
 */
export function createFox({ free, rnd = Math.random }) {
  const between = (a, b) => a + (b - a) * rnd(), events = [];
  const fox = { doing: "away", x: 0, y: 0, to: null, speed: 0, sniffs: false, has: null, events, get about() { return fox.doing !== "away"; } };
  let due = between(70, 200), left = 0, eaten = 0, stops = 0, seat = null, food = null, stuck = 0;
  const clear = (a, b) => { const d = far(a, b), n = Math.max(1, Math.ceil(d / 0.5)); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true; };
  /** Whether a way goes past the bench closer than it need, for somebody who is leaving. */
  const past = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, k = Math.min(1, Math.max(0, ((seat.x - a.x) * dx + (seat.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return far({ x: a.x + dx * k, y: a.y + dy * k }, seat) < Math.min(5, far(a, seat) - 0.2); };
  const round = (bearing, d) => { const a = ((seat.f + bearing) * Math.PI) / 180; return { x: seat.x + Math.sin(a) * d, y: seat.y + Math.cos(a) * d }; };
  /** Somewhere in front of the bench to stop, and somewhere out to the side to come from, with nothing in the way between them. */
  function way() {
    for (let i = 0; i < 40; i++) {
      const side = rnd() < 0.5 ? -1 : 1, stop = round(side * between(4, 34), between(WATCHES - 1.5, WATCHES + 2)), start = round(side * between(48, 96), between(17, 30));
      if (free(stop.x, stop.y) && clear(start, stop)) return [start, stop];
    }
    return null;
  }
  function leaves(speed = TROT) {
    let to = null;
    for (let i = 0; i < 30 && !to; i++) { const a = rnd() * Math.PI * 2, p = { x: fox.x + Math.sin(a) * 22, y: fox.y + Math.cos(a) * 22 }; if (far(p, seat) > 16 && !past(fox, p) && clear(fox, p)) to = p; }
    Object.assign(fox, { doing: "goes", to: to ?? { x: 2 * fox.x - seat.x, y: 2 * fox.y - seat.y }, speed, sniffs: false });
    if (food?.by === fox) food.by = null;
    food = null;
    left = 14;
  }
  /** Gone, and not back for a good while. */
  function hides() { Object.assign(fox, { doing: "away", to: null, speed: 0, has: null }); due = between(260, 520); }
  const arrives = () => { const to = fox.to, d = far(fox, to); return d < 0.12; };

  Object.assign(fox, {
    /** The sitter has sat down, there or somewhere else. */
    settle(at) { if (seat && far(at, seat) < 1.6) return; seat = at; if (fox.doing !== "away") leaves(BOLT); due = Math.min(due, between(60, 160)); },
    /** It comes now, if there is a way for it to. */
    calls() { due = 0; },
    /**
     * Lets `dt` seconds go by. `now` has whether it is `night`, the `food` lying about, whether there is a `dog`, and how much
     * of a `stir` there is, from 0 to 1, with whoever is on foot nearby as `foot`.
     */
    step(dt, { night, food: lying = [], dog = false, stir = 0, foot = null } = {}) {
      if (!seat) return;
      const loose = lying.filter((f) => f.state === "ground" && (!f.by || f.by === fox));
      if (fox.doing === "away") {
        if (!night || dog) return;
        due = Math.min(due, loose.length ? 12 : Infinity) - dt;
        if (due > 0) return;
        const path = way();
        if (!path) { due = between(20, 40); return; }
        const [start, stop] = path;
        Object.assign(fox, { ...start, doing: "comes", to: stop, speed: TROT, has: null });
        eaten = 0; stops = 1 + Math.floor(rnd() * 2); left = 0; stuck = 0;
        events.push("comes");
        return;
      }
      // What moves suddenly, or comes too close, is somebody else's business.
      if (fox.doing !== "goes" && (stir > 0.75 || dog || !night || (foot && far(foot, fox) < 5))) { events.push("bolts"); leaves(BOLT); }
      const d = fox.to ? far(fox, fox.to) : 0, go = Math.min(d, fox.speed * dt);
      if (d > 1e-6) { fox.x += ((fox.to.x - fox.x) / d) * go; fox.y += ((fox.to.y - fox.y) / d) * go; }
      if (left > 0) left -= dt;
      if (fox.doing === "comes") {
        // It stops on the way to make sure of you.
        if (fox.speed && stops && d < 9 * stops && left <= 0) { fox.speed = 0; left = between(1.4, 3); stops--; } else if (!fox.speed && left <= 0) fox.speed = TROT;
        if (arrives()) { Object.assign(fox, { doing: "looks", to: null, speed: 0 }); left = between(16, 30); events.push("looks"); }
      } else if (fox.doing === "looks") {
        const near = loose.filter((f) => far(f, fox) < SMELLS && far(f, seat) > NEAR && clear(fox, f)).sort((a, b) => far(a, fox) - far(b, fox))[0];
        fox.sniffs = left > 0 && left % 7 < 1.6;
        if (near && (stuck += dt) > 1.2) { food = near; food.by = fox; stuck = 0; Object.assign(fox, { doing: "after", to: near, speed: far(near, seat) < 5 ? CREEP : 1, sniffs: false }); } else if (left <= 0) { events.push("goes"); leaves(); }
      } else if (fox.doing === "after") {
        if (food.state !== "ground") { food = null; Object.assign(fox, { doing: "looks", to: null, speed: 0 }); left = 8; } else if (far(fox, food) < 0.34) { Object.assign(fox, { doing: "eats", to: null, speed: 0, sniffs: true }); left = 1.1; }
      } else if (fox.doing === "eats") {
        if (left > 0) return;
        lying.splice(lying.indexOf(food), 1);
        food.state = "held";
        eaten++;
        food.by = null;
        // The last one goes with it, to be had somewhere quieter.
        if (eaten >= MOST || rnd() < 0.3) { fox.has = food.kind; food = null; events.push("takes"); leaves(2.2); } else { food = null; if (eaten === 1) events.push("eats"); Object.assign(fox, { doing: "looks", sniffs: false }); left = between(9, 16); }
      } else if (fox.doing === "goes" && (left <= 0 || arrives())) hides();
    },
  });
  return fox;
}
