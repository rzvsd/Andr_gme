import { ball, blade, blend, box, cut, egg, join, limb, meet, tube } from "../sdf.js";
import { limbs } from "../limbs.js";
import { starOutline } from "./shared.js";

// LIGHTS OUT! Nap, form 4 (Cosmic): the crescent with its starry nightcap, pink bunny slippers, the pillow with a
// gold star, a purple star cape with a white trim, and a ring of little gold stars over its head.
const CENTRE = [-0.08, 0.95, 0];
const L = limbs({ hip: [0.18, 0.36], shoulder: [0.16, 0.62, 0.1], hand: [0.3, 0.64, 0.4], thick: 0.95, foot: 1.2 });
L.bones.legR.pivot = [-0.18, 0.36, 0];
const moon = meet(cut(ball(CENTRE, 0.76), ball([0.4, 1.12, 0], 0.56), 0.1), (x, y, z) => Math.abs(z) - 0.33 + 0.22 * Math.max(0, Math.hypot(x + 0.3, y - 0.9) - 0.35), 0.24);
const cap = blend(0.05, limb([0.02, 1.62, 0], [-0.22, 1.9, -0.02], 0.22, 0.14), tube([[-0.22, 1.9, -0.02, 0.14], [-0.5, 1.95, -0.05, 0.1], [-0.74, 1.74, -0.06, 0.055]]));
const pillow = blend(0.06, box([-0.08, 0.6, 0.38], [0.25, 0.16, 0.08], 0.08, [0, -10, -10]), ball([0.14, 0.64, 0.39], 0.07), ball([-0.3, 0.56, 0.38], 0.07));
const ears = (s) => join(...[-0.05, 0.05].map((dx) => egg([s * (0.21 + dx), 0.2, 0.2], [0.035, 0.08, 0.025], [0, 0, s * dx * 300])));
const cape = blade([[-0.42, 1.12], [-0.1, 1.2], [0.2, 1.1], [0.42, 0.5], [0.5, 0.14], [0.2, 0.1], [-0.15, 0.16], [-0.5, 0.1], [-0.88, 0.16], [-0.78, 0.6]], 0.035, 0.02, [0, 0, -0.32]);
const trim = tube([[0.5, 0.14, -0.3, 0.06], [0.2, 0.1, -0.3, 0.065], [-0.15, 0.16, -0.3, 0.06], [-0.5, 0.1, -0.3, 0.065], [-0.88, 0.16, -0.3, 0.06]], 0.04, 10);
const badge = blade(starOutline(0.085, 0.45), 0.025, 0.01, [-0.08, 0.6, 0.47]);
const halo = join(...[-60, -25, 10, 45, 80, 115].map((a, i) => {
  const r = (a * Math.PI) / 180;
  return blade(starOutline(i % 2 ? 0.065 : 0.085, 0.46), 0.04, 0.02, [-0.2 + 0.62 * Math.cos(r), 2.0 + 0.16 * Math.sin(r), 0]);
}));

export default {
  id: "nap4", base: "nap", name: "Nap", kind: "COSMIC", kin: "rocky", size: 1.04, top: 2.15, height: 1.9, centre: [-0.3, 0.9, 0], radius: 0.5, yaw: [0.4, 0.5],
  pal: ["#ffd84a", "#e8b92e", "#f2c43a", "#4b3bb8"],
  feel: { k: 140, c: 6, lean: 0.08, waddle: 0.2, bounce: 1 },
  hand: L.hand,
  bones: {
    ...L.bones,
    cap: { pivot: [-0.1, 1.8, 0], tip: [-0.74, 1.72, -0.06], k: 34, c: 2.6, loose: 1.1 },
    pillow: { pivot: [0.1, 0.6, 0.2], tip: [0.1, 0.9, 0.38], k: 60, c: 3, loose: 0.7 },
    cape: { pivot: [0, 1.28, -0.3], tip: [0, 0.1, -0.3], k: 40, c: 3, loose: 0.9 },
    halo: { pivot: [-0.2, 2.0, 0], tip: [-0.2, 2.5, 0] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.4, ground: true, shape: moon },
    { name: "cape", color: "#3b2a8f", gloss: 0.5, bone: "cape", shape: cape },
    { name: "trim", color: "#fbf7ee", gloss: 0.2, bone: "cape", shape: trim },
    { name: "cap", pal: 3, gloss: 0.4, bone: "cap", shape: cap },
    { name: "pom", color: "#ffc93d", glow: 0.4, gloss: 0.8, bone: "cap", weight: () => 1, shape: ball([-0.76, 1.68, -0.06], 0.1) },
    { name: "pillow", color: "#f4efe4", gloss: 0.25, bone: "pillow", weight: () => 0.6, shape: pillow },
    { name: "badge", color: "#ffc93d", glow: 0.4, gloss: 0.9, cell: 0.018, bone: "pillow", weight: () => 0.6, shape: badge },
    { name: "halo", color: "#ffd23a", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, bone: "halo", weight: () => 1, shape: halo },
    ...L.parts,
    { name: "earL", color: "#ffb3cc", gloss: 0.4, cell: 0.02, bone: "legL", shape: ears(1) },
    { name: "earR", color: "#ffb3cc", gloss: 0.4, cell: 0.02, bone: "legR", shape: ears(-1) },
  ],
  paint: [
    ...[[[-0.62, 1.2, 0.2], [0.12, 0.12, 0.3]], [[-0.5, 0.45, 0.3], [0.15, 0.13, 0.3]], [[-0.16, 1.52, 0.2], [0.08, 0.08, 0.3]], [[-0.66, 0.86, 0.2], [0.07, 0.07, 0.3]], [[-0.32, 1.38, 0.3], [0.05, 0.05, 0.3]]]
      .map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false })),
    { on: "cap", color: "#ffd23a", glow: 0.5, front: false, mirror: false, glsl: "length(fract(q.xy*vec2(6.,5.)+vec2(q.z*4.,0.))-.5)/.12" },
    { on: "cape", color: "#ffd23a", glow: 0.5, front: false, mirror: false, glsl: "length(fract(q.xy*vec2(4.5,4.)+.3)-.5)/.1" },
    { on: ["legL", "legR"], color: "#ffc2d6", gloss: 0.5, glsl: "q.y/.2" },
  ],
  eyes: { at: [0.155, 1.0, 0.31], size: [0.135, 0.15, 0.07], shift: -0.4, lidPal: 1, lids: 0.58, slant: -0.25, pupilSize: 0.5 },
  mouth: { on: ["body"], at: [-0.33, 0.8], width: 0.1, smile: 0.0, open: 0.14, rest: 0.3, minZ: 0.1 },
  pose({ B, t }) {
    B.halo.toRot = [0, Math.sin(t * 0.8) * 0.25, Math.sin(t * 1.3) * 0.05];
  },
  wakes: true,
  quirk: "yawn", ko: "roll",
  bio: ["WANTS: real night", "SAYS: I was awake", "ALWAYS: hugs the pillow"],
  sounds: { shot: "rustle", hit: "squelch", land: "pat", ko: "rustle" },
  tellMark: "leaf",
  haunt: { tint: "#b8ccff", smile: 0.07, wide: 1.6, size: 2.3, says: "TWO SLEEPY EYES THAT NEVER OPEN ALL THE WAY" }, // in the dark: half-shut eyes in moon blue, a crooked smile
  earn: { kind: "free" },
};
