import { blend, both, box, join, limb, tube, turn } from "../sdf.js";

// Shapes the champions share: spikes, horns, claws. Same units as sdf.js (a hero is about 1.9 tall, looks along +z).

// A cone from `base` (radius r) to a sharp `tip`.
export const spike = (base, tip, r) => limb(base, tip, r, 0.012);

// `n` spikes round a centre in the x-y plane (a crown, a corona): from radius `from` to `to`, every other one short
// when `alt` < 1. `z` moves them back or forward.
export function corona(c, n, from, to, r, { alt = 1, z = 0, start = 90, spread = 360 } = {}) {
  return join(...Array.from({ length: n }, (_, i) => {
    const deg = spread >= 360 ? start + (360 / n) * i : start - spread / 2 + (spread / n) * (i + 0.5);
    const a = (deg * Math.PI) / 180;
    const len = i % 2 ? to * alt + from * (1 - alt) : to;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    return spike([c[0] + cx * from, c[1] + cy * from, c[2] + z], [c[0] + cx * len, c[1] + cy * len, c[2] + z], r);
  }));
}

// A curved horn on the side `s` (1 or -1): a tube from root to tip that gets thin.
export const horn = (s, pts) => tube(pts.map(([x, y, z, r]) => [s * x, y, z, r]), 0.04, 8);

// A heavy arm and leg set, like limbs.js but with a mitten of three claws at the hand.
export function claws(hand, r = 0.05, len = 0.16) {
  return blend(0.03, ...[-1, 0, 1].map((k) => spike([hand[0] + 0.04, hand[1] - 0.02 + k * 0.06, hand[2] + 0.05], [hand[0] + len, hand[1] - 0.06 + k * 0.08, hand[2] + 0.1], r)));
}

export { turn };

// Two angry brows over the eyes: bars that tip down toward the nose. `eye` is the eyes' `at` (x > 0 side).
export function brows(eye, { up = 0.13, len = 0.15, thick = 0.035, tilt = 24, out = 0.02 } = {}) {
  return both(box([eye[0] + 0.01, eye[1] + up, eye[2] + out], [len, thick, 0.05], 0.03, [-10, 14, tilt]));
}
