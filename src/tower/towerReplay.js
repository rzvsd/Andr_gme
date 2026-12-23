// Replay recorder: keeps the last few seconds of a round (every fighter and every shot in flight) so the match
// can play them again with the lights on after a knockout. Plain data, no Three.js: the world applies frames.
// The frames are made once and used again in a ring, so a recorded tick makes no garbage (DDC 8.1 item 5).

import { FIXED_UPS } from "../config/constants.js";

export const REPLAY_SECONDS = 4;
export const SHOTS_MAX = 36; // more than three fighters can have in flight at their fire rate and shot ranges
export const SHOT_SIZE = 6; // x, y, color, stretch, radius, id (one shot has the same id in every frame)

// The columns of a fighter row. `tilt` is the knockout tilt of an old rig; the lantern motion tips its rig itself.
export const ROW = Object.freeze({
  x: 0, y: 1, vx: 2, vy: 3, facing: 4, onGround: 5, climbing: 6, ko: 7, locker: 8, reveal: 9, hitDir: 10, ev: 11, tilt: 12,
});
const ROW_SIZE = Object.keys(ROW).length;

export function writeRow(row, f, tilt) {
  row[ROW.x] = f.x;
  row[ROW.y] = f.y;
  row[ROW.vx] = f.vx;
  row[ROW.vy] = f.vy;
  row[ROW.facing] = f.facing;
  row[ROW.onGround] = f.onGround ? 1 : 0;
  row[ROW.climbing] = f.climbing ? 1 : 0;
  row[ROW.ko] = f.ko > 0 ? 1 : 0;
  row[ROW.locker] = f.locker || f.out ? 1 : 0; // out: a rival of a level that is down and gone, not drawn either
  row[ROW.reveal] = Math.max(0, f.reveal);
  row[ROW.hitDir] = f.hitDir;
  row[ROW.ev] = f.ev;
  row[ROW.tilt] = tilt;
}

// Row -> rig state (src/hero/lantern/rigState.js): what the motion reads of a fighter. `team` is not in the row.
export function readRow(row, state) {
  state.x = row[ROW.x];
  state.y = row[ROW.y];
  state.vx = row[ROW.vx];
  state.vy = row[ROW.vy];
  state.facing = row[ROW.facing];
  state.onGround = row[ROW.onGround] > 0;
  state.climbing = row[ROW.climbing] > 0;
  state.ko = row[ROW.ko] > 0;
  state.locker = row[ROW.locker] > 0;
  state.reveal = row[ROW.reveal];
  state.hitDir = row[ROW.hitDir];
  state.ev = row[ROW.ev];
  return state;
}

export function addShot(frame, x, y, color, stretch, radius, id) {
  if (frame.shotCount >= SHOTS_MAX) return;
  const o = frame.shotCount * SHOT_SIZE;
  frame.shots[o] = x;
  frame.shots[o + 1] = y;
  frame.shots[o + 2] = color;
  frame.shots[o + 3] = stretch;
  frame.shots[o + 4] = radius;
  frame.shots[o + 5] = id;
  frame.shotCount += 1;
}

export function createRecorder(seconds = REPLAY_SECONDS, fighters = 2) {
  // extra: the map surprise state (mapEvents.replayState(), small plain data or null); power: the drawn parts of a superpower
  const ring = Array.from({ length: Math.ceil(seconds * FIXED_UPS) + 2 }, () => ({
    dt: 0, fighters: Array.from({ length: fighters }, () => new Float32Array(ROW_SIZE)),
    shots: new Float32Array(SHOTS_MAX * SHOT_SIZE), shotCount: 0, extra: null, power: null,
  }));
  let start = 0; // the oldest frame
  let count = 0;
  let span = 0;
  return {
    clear() {
      start = count = span = 0;
    },
    // The frame of a new tick, for the caller to fill: the fighter rows, the shots (addShot) and `extra`.
    push(dt) {
      span += dt;
      while (count > 0 && (count === ring.length || span - ring[start].dt >= seconds)) {
        span -= ring[start].dt;
        start = (start + 1) % ring.length;
        count -= 1;
      }
      const frame = ring[(start + count) % ring.length];
      count += 1;
      frame.dt = dt;
      frame.shotCount = 0;
      frame.extra = null;
      frame.power = null;
      return frame;
    },
    // Oldest first. The frames are the ring's own: good until the next push.
    frames: () => Array.from({ length: count }, (_, i) => ring[(start + i) % ring.length]),
    duration: () => span,
  };
}
