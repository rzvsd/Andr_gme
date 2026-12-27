// LIGHTS OUT! The rival in the dark (T-484): its body stays hidden, and only its eyes and its grin glow out of the dark,
// at three moments. Pure: no three.js, no DOM, no match. The match tells it what happened, and each tick hands what
// step() gives to rig.setHaunt (buildDot.js), which draws only the eyes, the grin and the hero's lights.
//
//   1. glow(charge): just before it shoots (in place of the robot's glow and its "!"): the eyes open, then the grin, and
//      the player has a moment to jump. They stay for as long as it aims (step's `hold`).
//   2. still():      the player has stood still too long (stillWatch below): two eyes blink in the dark, then go.
//   3. hit():        it has just hit the player: for a second only the grin stays.
//
// Else nothing shows, so the dark still counts. A moment that matters more is never cut short by one that matters less.

export const HAUNT = Object.freeze({
  open: 0.2, // s for the eyes or the grin to open
  grinAt: 0.4, // share of the glow before the grin follows the eyes
  shotHold: 0.12, // s it stays after the shot has gone
  close: 0.15, // s to close
  minGlow: 0.35, // s: a shorter glow still shows the whole face
  hitFor: 1, // s the grin stays after a hit
  stillFor: 1.3, // s of the blink in the dark
  stillAfter: 4, // s a player stands before the eyes come
  stillAgain: 6, // s of standing on before they come again
  size: 1.75, // the face is this much larger than on the body, so it can be read on a phone
});

const RANK = { still: 1, hit: 2, glow: 3 };
const ramp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const k = ramp(v); return k * k * (3 - 2 * k); };

// How open the eyes and the grin are `t` s into a moment of `kind` that lasts `len` s. { eyes, grin }, both 0..1.
export function faceAt(kind, t, len) {
  const out = smooth((len - t) / HAUNT.close); // closes at the end
  if (kind === "glow") {
    const fire = len - HAUNT.shotHold - HAUNT.close;
    return { eyes: smooth(t / HAUNT.open) * out, grin: smooth((t - fire * HAUNT.grinAt) / HAUNT.open) * out };
  }
  if (kind === "hit") return { eyes: 0, grin: smooth(t / (HAUNT.open * 0.5)) * out };
  if (kind === "still") {
    // open, look, a blink, look again, gone
    const blink = 1 - smooth(1 - Math.abs(t - len * 0.45) / 0.09);
    return { eyes: smooth(t / (HAUNT.open * 0.6)) * blink * out, grin: 0 };
  }
  return { eyes: 0, grin: 0 };
}

// One haunt per rival fighter.
export function createHaunt() {
  let act = null; // { kind, t, len }
  const face = { eyes: 0, grin: 0 };
  function start(kind, len) {
    if (act && act.t < act.len && RANK[act.kind] > RANK[kind]) return false;
    act = { kind, t: 0, len };
    return true;
  }
  return {
    // charge: s until the shot. The face holds a moment after it, then closes.
    glow: (charge) => start("glow", Math.max(HAUNT.minGlow, Number(charge) || 0) + HAUNT.shotHold + HAUNT.close),
    hit: () => start("hit", HAUNT.hitFor),
    still: () => start("still", HAUNT.stillFor),
    // A new round, a knockout, a replay, a glow that a hit broke: nothing shows.
    clear() { act = null; },
    // { eyes, grin } for this tick, or null when nothing shows (then rig.setHaunt(null) draws the whole hero).
    // hold: it still aims, so the face of a glow waits, open, for the shot.
    step(dt, hold = false) {
      if (!act) return null;
      act.t += dt;
      if (hold && act.kind === "glow") act.t = Math.min(act.t, act.len - HAUNT.shotHold - HAUNT.close);
      if (act.t >= act.len) { act = null; return null; }
      Object.assign(face, faceAt(act.kind, act.t, act.len));
      return face;
    },
    get kind() { return act?.kind ?? null; },
  };
}

// The player who stands still: step(dt, still) is true on the tick the eyes should come. After that it waits until the
// player has stood on for HAUNT.stillAgain s more; any move starts the count again.
export function createStillWatch({ after = HAUNT.stillAfter, again = HAUNT.stillAgain } = {}) {
  let t = 0;
  let need = after;
  return {
    step(dt, still) {
      if (!still) { t = 0; need = after; return false; }
      t += dt;
      if (t < need) return false;
      t = 0;
      need = again;
      return true;
    },
    reset() { t = 0; need = after; },
  };
}

// The sign of each hero in the dark, in words (for screens and tests); the look itself is def.haunt (lightsout/).
export const hauntSign = (member) => member?.haunt?.says ?? "EYES IN THE DARK";
