import { ball, blend, cut, limb, meet, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// Nap: a crescent moon that would rather be in bed. A hit wakes it up.
const CENTRE = [-0.08, 0.95, 0];
const L = limbs({ hip: [0.18, 0.36], shoulder: [0.18, 0.62, 0.02], hand: [0.6, 0.72, 0.12], thick: 0.9 });
L.bones.legR.pivot = [-0.18, 0.36, 0];
const moon = meet(cut(ball(CENTRE, 0.76), ball([0.4, 1.12, 0], 0.56), 0.1), (x, y, z) => Math.abs(z) - 0.33 + 0.22 * Math.max(0, Math.hypot(x + 0.3, y - 0.9) - 0.35), 0.24);
const cap = blend(0.05, limb([0.05, 1.6, 0], [-0.2, 1.86, -0.02], 0.2, 0.13), tube([[-0.2, 1.86, -0.02, 0.13], [-0.46, 1.9, -0.05, 0.09], [-0.68, 1.72, -0.06, 0.05]]));

export default {
  id: "nap", name: "Nap", kind: "MOON", kin: "rocky", size: 1.0, top: 2.0, height: 1.9, centre: [-0.3, 0.9, 0], radius: 0.5, yaw: [0.4, 0.5],
  pal: ["#fff0b8", "#e9cf7e", "#e2c56a", "#5b6cff"],
  feel: { k: 150, c: 6, lean: 0.08, waddle: 0.2, bounce: 1 },
  hand: L.hand,
  bones: { ...L.bones, cap: { pivot: [-0.1, 1.78, 0], tip: [-0.68, 1.68, -0.06], k: 34, c: 2.6, loose: 1.1 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.55, ground: true, shape: moon },
    { name: "cap", pal: 3, gloss: 0.4, bone: "cap", shape: cap },
    { name: "pom", color: "#ffffff", gloss: 0.3, bone: "cap", weight: () => 1, shape: ball([-0.7, 1.66, -0.06], 0.1) },
    ...L.parts,
  ],
  paint: [
    ...[[[-0.62, 1.2, 0.2], [0.12, 0.12, 0.3]], [[-0.5, 0.45, 0.3], [0.15, 0.13, 0.3]], [[-0.16, 1.52, 0.2], [0.08, 0.08, 0.3]], [[0.1, 0.36, 0.3], [0.08, 0.07, 0.3]]].map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false })),
    { on: "cap", color: "#ffffff", front: false, mirror: false, glsl: "abs(dot(q-vec3(.05,1.6,0.),vec3(-.69,.72,0.))+.1)/.055" },
  ],
  eyes: { at: [0.155, 1.0, 0.31], size: [0.135, 0.15, 0.07], shift: -0.4, lidPal: 1, lids: 0.62, slant: -0.25, pupilSize: 0.5 },
  mouth: { on: ["body"], at: [-0.33, 0.74], width: 0.11, smile: 0.02, open: 0.17, rest: 0.35, minZ: 0.1 },
  wakes: true,
  quirk: "yawn", ko: "roll",
  bio: ["LIKES: Mondays, asleep", "HIDES FROM: alarm clocks", "HABIT: snores in the dark"],
  sounds: { shot: "rustle", hit: "squelch", land: "pat", ko: "rustle" },
  tellMark: "leaf",
  earn: { kind: "secret", value: "depot" }, // any secret of the DEPOT map
};
