const LATE = 0.024, LOOK = 30, FEWEST = 0.55, DOWN = 0.03, UP = 0.01;

/**
 * How finely to draw, as a share of the full width and height, told the seconds each frame took. While frames come late
 * the share goes down a little at a time, too little to be seen, and it creeps back once they have been on time for a
 * while. A share that proved too much is not tried again for a minute.
 */
export function createPace() {
  let share = 1, roof = 1, late = 0, counted = 0, well = 0, wait = 0;
  return (dt) => {
    late += dt > LATE ? 1 : 0;
    wait = Math.max(0, wait - dt);
    if (wait === 0) roof = 1;
    if (++counted < LOOK) return share;
    if (late > LOOK / 6) {
      if (well > 0) { roof = Math.max(FEWEST, share - DOWN); wait = 60; }
      share = Math.max(FEWEST, share - DOWN);
      well = 0;
    } else if (late === 0 && ++well > 8) share = Math.min(roof, share + UP);
    late = counted = 0;
    return share;
  };
}
