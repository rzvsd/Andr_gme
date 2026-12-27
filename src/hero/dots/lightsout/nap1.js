import { ball, blend, box, cut, meet } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Nap, form 1 (Baby): a sleepy cheese-yellow crescent with drooping lids, hugging a pillow. No cap and
// no slippers yet: those come with the later forms. Same rig and hit box as today's Nap.
const CENTRE = [-0.08, 0.95, 0];
const L = limbs({ hip: [0.18, 0.36], shoulder: [0.16, 0.62, 0.1], hand: [0.3, 0.64, 0.4], thick: 0.9 });
L.bones.legR.pivot = [-0.18, 0.36, 0];
const moon = meet(cut(ball(CENTRE, 0.76), ball([0.4, 1.12, 0], 0.56), 0.1), (x, y, z) => Math.abs(z) - 0.33 + 0.22 * Math.max(0, Math.hypot(x + 0.3, y - 0.9) - 0.35), 0.24);
const pillow = blend(0.06, box([-0.08, 0.6, 0.36], [0.24, 0.15, 0.075], 0.08, [0, -10, -10]), ball([0.13, 0.64, 0.37], 0.065), ball([-0.3, 0.56, 0.36], 0.065));

export default {
  id: "nap1", base: "nap", name: "Nap", kind: "BABY", kin: "rocky", size: 1.0, top: 1.75, height: 1.9, centre: [-0.3, 0.9, 0], radius: 0.5, yaw: [0.4, 0.5],
  pal: ["#ffd84a", "#e8b92e", "#f2c43a", "#5b6cff"],
  feel: { k: 140, c: 6, lean: 0.08, waddle: 0.22, bounce: 1 },
  hand: L.hand,
  bones: { ...L.bones, pillow: { pivot: [0.1, 0.6, 0.2], tip: [0.1, 0.9, 0.36], k: 60, c: 3, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.4, ground: true, shape: moon },
    { name: "pillow", color: "#f4efe4", gloss: 0.25, bone: "pillow", weight: () => 0.6, shape: pillow },
    ...L.parts,
  ],
  paint: [
    ...[[[-0.62, 1.2, 0.2], [0.12, 0.12, 0.3]], [[-0.5, 0.45, 0.3], [0.15, 0.13, 0.3]], [[-0.16, 1.52, 0.2], [0.08, 0.08, 0.3]], [[-0.66, 0.86, 0.2], [0.07, 0.07, 0.3]], [[-0.32, 1.38, 0.3], [0.05, 0.05, 0.3]]]
      .map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false })),
  ],
  eyes: { at: [0.155, 1.0, 0.31], size: [0.135, 0.15, 0.07], shift: -0.4, lidPal: 1, lids: 0.6, slant: -0.25, pupilSize: 0.5 },
  mouth: { on: ["body"], at: [-0.33, 0.8], width: 0.09, smile: -0.02, open: 0.12, rest: 0.25, minZ: 0.1 },
  wakes: true,
  quirk: "yawn", ko: "roll",
  bio: ["WANTS: real night", "SAYS: I was awake", "ALWAYS: hugs the pillow"],
  sounds: { shot: "rustle", hit: "squelch", land: "pat", ko: "rustle" },
  tellMark: "leaf",
  haunt: { tint: "#b8ccff", smile: 0.07, wide: 1.6, size: 2.3, says: "TWO SLEEPY EYES THAT NEVER OPEN ALL THE WAY" }, // in the dark: half-shut eyes in moon blue, a crooked smile
  earn: { kind: "free" },
};
