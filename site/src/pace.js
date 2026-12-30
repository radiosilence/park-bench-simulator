const LOOK = 30, FEWEST = 0.55, DOWN = 0.03, UP = 0.01, SLACK = 1.44;
/** Pictures a second: while something goes quickly over the picture, while things only stir, and while no more than leaves do. */
export const QUICK = 60, EASY = 30, TWOS = 12;
const HURRIES = 0.15, STIRS = 0.02, LINGERS = 0.4; // turned through in a second, in radians as the eye sees it, and seconds that a quick thing is waited for once it is gone

/**
 * How finely to draw, as a share of the full width and height, told the seconds since the last picture and those there
 * were to be. While pictures come late the share goes down a little at a time, too little to be seen, and it creeps back
 * once they have been on time for a while. A share that proved too much is not tried again for a minute. What there is
 * room for only because pictures come seldom is given up as soon as they are quick again.
 */
export function createPace() {
  let share = 1, roof = 1, late = 0, counted = 0, well = 0, wait = 0, spare = 0, was = 0;
  return (dt, due = 1 / QUICK) => {
    if (due !== was) { was = due; late = counted = well = 0; if (due <= 1 / QUICK) spare = 0; }
    late += dt > due * SLACK ? 1 : 0;
    wait = Math.max(0, wait - dt);
    if (wait === 0) roof = 1;
    if (++counted < LOOK && late <= LOOK / 6) return share + spare;
    if (late > LOOK / 6) {
      if (spare > 0) spare = Math.max(0, spare - DOWN);
      else {
        if (well > 0) { roof = Math.max(FEWEST, share - DOWN); wait = 60; }
        share = Math.max(FEWEST, share - DOWN);
      }
      well = 0;
    } else if (late === 0 && due > 1 / QUICK) spare = Math.min(1 - share, spare + UP);
    else if (late === 0 && ++well > 8) share = Math.min(roof, share + UP);
    late = counted = 0;
    return share + spare;
  };
}

/**
 * Whether it is time for another picture. `next` is told the seconds since the screen last could have shown one and how
 * quickly the quickest thing goes over the picture, and gives the seconds since the last picture, or 0 to leave the one
 * there is. No more are drawn than 60 a second, however many the screen can show.
 */
export function createBeat() {
  let owed = 0, quick = LINGERS, rate = QUICK;
  return {
    get due() { return 1 / rate; },
    /** Somebody touches something, so that whatever comes of it is seen at once. */
    wake() { quick = LINGERS; },
    next(dt, stir = 0) {
      owed += dt;
      quick = stir > HURRIES ? LINGERS : quick - dt;
      rate = quick > 0 ? QUICK : stir > STIRS ? EASY : TWOS;
      if (owed < 1 / rate - 0.004) return 0;
      const gone = owed;
      owed = 0;
      return gone;
    },
  };
}
