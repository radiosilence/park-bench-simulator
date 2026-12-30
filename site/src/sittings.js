const MOST = 12; // afternoons that are over which are remembered as being so

/**
 * Whose the afternoon on this device is. The page can be open in several tabs, and an afternoon belongs to the one that sat
 * down to it last: it has an `id`, and `n` goes up each time it is written, so that a tab can tell whether it was the last to
 * write it. `latest` and `remember` are those of store.js, and nothing is gone by that was read any earlier.
 */
export function createSittings({ latest, remember }) {
  const there = () => latest("sitting"), over = () => latest("over", []);
  const close = (id) => { if (id) remember("over", [...over().filter((o) => o !== id), id].slice(-MOST)); };
  return {
    /** The afternoon that can be gone on with, as it is now. */
    find: there,
    /** Takes up `left`, which is then this tab's and nobody else's, or a new one, which ends whatever is there once it is first kept. `ends` is given that. */
    take(left = null, ends = () => {}) {
      const id = left?.id ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      let n = left?.n ?? 0, begun = false, done = false, lost = false;
      const write = (sitting) => { begun = true; remember("sitting", { ...sitting, id, n: ++n }); };
      function check() {
        if (lost || done || !begun) return !lost;
        const now = there();
        // One that is on the device no more, though nobody has ended it, was cleared away with everything else and is still this tab's.
        lost = over().includes(id) || (!!now && (now.id !== id || now.n > n));
        return !lost;
      }
      if (left) write(left);
      return {
        /** Whether another tab has gone on with it, or ended it. */
        get lost() { return !check(); },
        /** Whether it is over, whoever ended it. */
        get over() { return over().includes(id); },
        /** Writes down how far it has got, and says whether it was still this tab's to write. */
        keep(sitting) {
          if (done || !check()) return false;
          const other = !begun && there();
          if (other) { ends(other); close(other.id); }
          write(sitting);
          return true;
        },
        /** Ends it, if it is still this tab's to end, and says whether it was. */
        end() {
          if (done || !check()) return false;
          close(id);
          if (begun) remember("sitting", null);
          return (done = true);
        },
      };
    },
  };
}
