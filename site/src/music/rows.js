/** A row of drums as it looks: X loud, x middling, o quiet. */
const LOUD = { X: 1, x: 0.7, o: 0.38 };
export const row = (b, name, steps, level = 1, how) => { for (let i = 0; i < steps.length; i++) if (LOUD[steps[i]]) b.hit(name, i, LOUD[steps[i]] * level, how); };
export const line = (b, notes, play) => { for (const [step, key, long = 2] of notes) play(step, key, long); };
export const within = (bar, ...spans) => spans.some(([a, z]) => bar >= a && bar < z);
