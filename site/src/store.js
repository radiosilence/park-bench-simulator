// What the game remembers on this device: how far through the book you are, pencilled notes on benches, best scores.
const KEY = "park-bench-simulator";
let memory = {};
try { memory = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* Private windows may refuse; the game plays on without a memory. */ }
export const recall = (name, otherwise) => memory[name] ?? otherwise;
export function remember(name, value) {
  memory[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* as above */ }
}
