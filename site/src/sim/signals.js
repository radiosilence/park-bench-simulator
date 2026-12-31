// Traffic lights: who may go. Every site goes from one stage to the next as British lights do, green, amber, red, red with amber, and green
// again, and no two stages have the road at once. What stands there is in pipeline/furniture.mjs, and what is lit in draw/signals.js.

export const AMBER = 3, CLEAR = 2, READY = 2; // seconds of amber, of red for everybody, and of red with amber
export const PACE = 1.1; // metres a second that whoever walks is taken to do
const LEAST = 8, LONGER = 14, GOES = 7; // the least that a stage lasts, what a bus that is nearly there may add to it, and seconds of green for whoever walks
const RESTS = 15, PATIENT = 35; // seconds that the traffic has between two crossings, and the most that somebody waits because a bus is coming
const HOLDS = 14; // seconds for which the traffic is kept waiting for somebody who is still in the road

/**
 * `sites` are { stages, asks, walks: [{ a, b, wide, stage }] }. One with `asks` stays with the traffic, at 0, until somebody pushes the button, and
 * has its walks at 1; any other goes round. A stage may have walks beside the traffic that is let go, where the two do not meet.
 */
export function createSignals(sites) {
  const all = sites.map((site, id) => {
    const walks = site.walks.map((w) => ({ ...w, long: Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) })), many = site.asks ? 2 : site.stages.length;
    const crossing = Array.from({ length: many }, (_, k) => Math.max(0, ...walks.filter((w) => w.stage === k).map((w) => GOES + w.long / PACE)));
    return { ...site, id, walks, many, crossing, now: 0, next: 0, since: (id * 7) % 20, leaves: -1, asked: 0, waited: 0, held: 0 };
  });
  /** How long it takes from one stage to the next: nobody has to be cleared off the road after a walk, which ends before its stage does. */
  const turning = (site) => (site.asks && site.now === 1 ? READY : AMBER + CLEAR + (site.asks ? 0 : READY));
  function tick(dt, buses) {
    for (const site of all) {
      const [here, there] = buses?.(site) ?? [Infinity, Infinity]; // seconds until a bus is at a line that has the green, and at one that has not
      if (site.asked) site.waited += dt;
      if (site.leaves >= 0) {
        if ((site.leaves += dt) < turning(site)) continue;
        site.now = site.next; site.since = 0; site.leaves = -1; site.held = 0;
        if (!site.asks || site.now === 1) { site.asked = 0; site.waited = 0; }
        continue;
      }
      site.since += dt;
      const walking = site.crossing[site.now] + 1;
      if (site.asks) {
        if (site.now === 0 ? site.asked && site.since > RESTS && (here > 5 || site.waited > PATIENT) : site.since > walking && !(site.held > 0)) { site.next = 1 - site.now; site.leaves = 0; }
      } else {
        const long = site.stages[site.now], most = Math.max(LEAST, walking), done = there < 12 && here > 6 ? most : here < 5 ? long + LONGER : long;
        if (site.since > Math.max(most, done) && !(site.held > 0)) { site.next = (site.now + 1) % site.many; site.leaves = 0; }
      }
      site.held = Math.max(0, site.held - dt);
    }
  }
  /** What the traffic of a stage is shown: "green", "amber", "red", or "ready" for red with amber. */
  function light(site, stage) {
    if (site.asks && stage === 1) return "red";
    if (site.leaves < 0) return site.now === stage ? "green" : "red";
    if (stage === site.now) return site.leaves < AMBER ? "amber" : "red";
    return stage === site.next && site.leaves >= turning(site) - READY ? "ready" : "red";
  }
  /** What whoever walks is shown: { man: "green", "dark" or "red", left: seconds until it is red }. */
  function walk(site, { stage, long }) {
    if (site.now !== stage || site.leaves >= 0) return { man: "red", left: 0 };
    const left = GOES + long / PACE - site.since;
    return { man: site.since < GOES ? "green" : left > 0 ? "dark" : "red", left: Math.max(0, left) };
  }
  /** Which way across a place is on or at the end of, and how far over it that is, from its `a`: { site, walk, u }. */
  function at(x, y, beyond = 1.6) {
    for (const site of all) for (const w of site.walks) {
      const dx = (w.b[0] - w.a[0]) / w.long, dy = (w.b[1] - w.a[1]) / w.long, u = (x - w.a[0]) * dx + (y - w.a[1]) * dy;
      if (u > -beyond && u < w.long + beyond && Math.abs((x - w.a[0]) * dy - (y - w.a[1]) * dx) < w.wide / 2 + 0.6) return { site, walk: w, u };
    }
    return null;
  }
  return {
    sites: all, tick, light, walk, at,
    /** Somebody pushes the button. */
    ask(site) { site.asked = 1; },
    /** Somebody is still in the road, for whom the traffic is held if it has not been let go. */
    hold(site) { if (site.leaves < 0 && site.held === 0 && site.since < Math.max(...site.crossing) + HOLDS) site.held = 0.5; },
  };
}
