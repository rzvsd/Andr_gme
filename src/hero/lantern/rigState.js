// What the lantern motion reads from a fighter (DDC 8.1 item 3). Plain data, no Three.js.
// The world sets the `ev` bits during a step and the motion reads them at the end of that step (DDC 8.1 item 4).

export const EV = Object.freeze({ shot: 1, hit: 2, jump: 4, land: 8, ko: 16, win: 32, respawn: 64 });

export function createRigState() {
  return {
    x: 0, y: 0, vx: 0, vy: 0, onGround: true, climbing: false, facing: 1, ko: false, locker: false,
    reveal: 0, team: 0, hitDir: 0, ev: 0,
    tip: 0, left: 6, join: 1, // bosses of the story: how far Eclipse's crown tips; the plates the Hollow King wears, and how far they have come together
  };
}

// Copies fighter `f` into `out` (made once with createRigState) and returns `out`. It never writes to `f`.
// `ko` and `reveal` are seconds on the fighter; `climbing` and `locker` are the map objects or null. `hitDir` is the way
// the shot of a hit flies: -1, 1, or 0 when the world does not tell it.
export function rigStateOf(f, out) {
  out.x = f.x;
  out.y = f.y;
  out.vx = f.vx;
  out.vy = f.vy;
  out.onGround = !!f.onGround;
  out.climbing = !!f.climbing;
  out.facing = f.facing < 0 ? -1 : 1;
  out.ko = f.ko > 0;
  out.locker = !!f.locker;
  out.reveal = f.reveal > 0 ? f.reveal : 0;
  out.team = f.team;
  out.hitDir = Math.sign(f.hitDir || 0);
  out.ev = f.ev | 0;
  out.tip = f.tip ?? 0;
  out.left = f.left ?? 6;
  out.join = f.join ?? 1;
  return out;
}
