import { MOTION } from "../theme/tokens.js";

// The soft scroll of the menu (STAR ROAD, the shelves of the Star Book): a page follows the finger, gives way softly past
// its ends, runs on with the speed of the finger and slows down until it rests. Pure numbers in design px and ms: the
// scene keeps the place, the finger and the clock. A place runs from 0 to `max`.

export const DRAG_PX = 8; // a finger that moves this far scrolls and taps nothing
export const CATCH_PX = 24; // a page that still has this far to run is caught by a touch, and the touch taps nothing
const PULL_PX = 64; // how far a page gives way past its ends
const FAST = 4; // px per ms: no finger is faster. Two late events of a slow frame may say so
const FLICK = 0.12; // px per ms: from this speed on a page with steps never goes back against the finger

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Where a page stands that a finger holds at `at`: past an end it gives way less and less.
export function pulled(at, max) {
  const over = at < 0 ? at : at > max ? at - max : 0;
  if (!over) return at;
  return clamp(at, 0, max) + Math.sign(over) * PULL_PX * (1 - 1 / (Math.abs(over) / PULL_PX / 2 + 1));
}

// The last moment of a finger: `trail` holds its places as { p, ms }, and only what the speed is read from.
export function track(trail, p, ms) {
  trail.push({ p, ms });
  while (trail.length > 2 && trail.at(-1).ms - trail[0].ms > MOTION.sampleMs) trail.shift();
  return trail;
}

// How fast the page moves when the finger leaves it, px per ms. A finger that stood still before it left gives 0.
export function speedOf(trail, now) {
  const first = trail.find((t) => now - t.ms <= MOTION.sampleMs);
  const ms = first ? now - first.ms : 0;
  return ms > 0 ? clamp((first.p - trail.at(-1).p) / ms, -FAST, FAST) : 0;
}

// Where a page that is let go at `at` comes to rest, and the time constant of its way there: it leaves with the speed of
// the finger. step: it rests on a multiple of it (a shelf rests on a whole card).
export function runOn(at, speed, max, step = 0) {
  let to = clamp(at + speed * MOTION.glideMs, 0, max);
  if (step) {
    const round = speed > FLICK ? (n) => Math.max(Math.round(n), Math.ceil(at / step)) : speed < -FLICK ? (n) => Math.min(Math.round(n), Math.floor(at / step)) : Math.round;
    to = clamp(round(to / step) * step, 0, max);
  }
  const inside = at >= 0 && at <= max;
  return { from: at, to, tau: inside && speed ? clamp((to - at) / speed, MOTION.pressMs, MOTION.glideMs) : MOTION.pressMs };
}

// The place of a glide { from, to, tau } after `ms`. It is `to` itself once less than half a px is left.
export function glideAt({ from, to, tau }, ms) {
  const left = (from - to) * Math.exp(-Math.max(0, ms) / tau);
  return Math.abs(left) < 0.5 ? to : to + left;
}
