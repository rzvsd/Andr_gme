// Replay recorder: keeps the last few seconds of a round (both fighters and every shot in flight) so the match
// can play them again with the lights on after a knockout. Plain data, no Three.js: the world applies frames.

export const REPLAY_SECONDS = 4;

export function createRecorder(seconds = REPLAY_SECONDS) {
  let frames = [];
  let span = 0;
  return {
    clear() {
      frames = [];
      span = 0;
    },
    // frame: { dt, fighters: [[x, y, facing, vx, vy, grounded, ko, tilt, hidden], ...], shots: [[x, y, color, stretch, radius], ...],
    //          extra: the map surprise state (mapEvents.replayState(), small plain data or null) }
    push(frame) {
      frames.push(frame);
      span += frame.dt;
      while (frames.length > 1 && span - frames[0].dt >= seconds) span -= frames.shift().dt;
    },
    frames: () => frames.slice(),
    duration: () => span,
  };
}

// Which frame is showing `t` seconds into a list of frames.
export function frameAt(frames, t) {
  let acc = 0;
  for (let i = 0; i < frames.length; i += 1) {
    acc += frames[i].dt;
    if (acc >= t) return i;
  }
  return frames.length - 1;
}
