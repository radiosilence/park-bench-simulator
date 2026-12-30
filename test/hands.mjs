// What a person does with the mouse, for any browser: `mouse` moves the real pointer and `evaluate` reads the page.
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function hands({ mouse, evaluate }) {
  const read = async (expression) => JSON.parse(await evaluate(`JSON.stringify(${expression})`));
  const box = () => read(`(() => { const r = document.getElementById("print").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  const until = async (expression, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) if (await evaluate(expression)) return; throw new Error(`Never came: ${expression}`); };
  const click = async (x, y) => { await mouse.move(x - 3, y); await mouse.move(x, y); await wait(80); await mouse.down(x, y); await wait(50); await mouse.up(x, y); await wait(120); };
  const press = async (selector) => { const p = await read(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await click(...p); };
  /** Takes something out of the bag, by its name in there. */
  const take = async (what) => { const at = `#bag [data-kind=${what}], #bag [data-errand=${what}]`; await press("#open"); await until(`!document.querySelector("#bag").hidden && !document.querySelector("${at}").disabled`); await press(at); };
  /** Drags across the picture, from a given place if there is one, and gives how far the view turned, in degrees, or moved, in metres. */
  async function drag(at) {
    const b = await box(), y = at?.y ?? b.y + b.h * 0.3, from = at?.x ?? b.x + b.w * 0.55, to = from - Math.min(120, b.w * 0.3), where = `(() => { const { rotation: r, position: p } = game.stage.camera; return game.mode === "up" ? [p.x, p.z] : [r.y * 57.2958, 0]; })()`, a = await read(where);
    await mouse.move(from, y); await mouse.down(from, y);
    for (let i = 1; i <= 8; i++) { await mouse.move(from + ((to - from) * i) / 8, y); await wait(12); }
    await mouse.up(to, y); await wait(150);
    const c = await read(where);
    return Math.hypot(((c[0] - a[0] + 540) % 360) - 180, c[1] - a[1]);
  }
  const signs = () => read(`[...document.querySelectorAll("#benches button")].filter((b) => b.style.visibility !== "hidden").map((b) => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { seat: +b.dataset.seat, x, y, clear: document.elementFromPoint(x, y)?.closest("button") === b }; })`);
  /** Where the benches themselves are drawn, away from any sign. */
  const benches = async () => { await evaluate(`import("./src/sim/world.js").then((w) => { window.heightAt = w.heightAt; return 1; })`); return read(`game.world.seats.map((s, seat) => { const v = game.stage.camera.position.clone().set(s.x, 0, -s.y); v.y = heightAt(game.world, s.x, s.y) + 1.3; v.project(game.stage.camera); const r = document.getElementById("print").getBoundingClientRect(), x = r.x + ((v.x + 1) / 2) * r.width, y = r.y + ((1 - v.y) / 2) * r.height; return { seat, x, y, clear: Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && document.elementFromPoint(x, y)?.closest("#print") && !document.elementFromPoint(x, y).closest("button") }; }).filter((p) => p.clear)`); };
  const goUp = async () => { await press("#high"); await until(`game.mode === "up"`); await wait(300); };
  const seated = () => until(`game.mode === "seat"`);
  return { read, box, until, click, press, take, drag, signs, benches, goUp, seated, seat: () => read("game.round.state.seat") };
}
