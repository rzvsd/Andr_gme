import { ball } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Dot, form 1 (Baby): a small blue planet with green land and nothing built on it yet.
const CENTRE = [0, 0.74, 0], R = 0.56;
const L = limbs({ hip: [0.2, 0.3], shoulder: [0.46, 0.7, 0.04], hand: [0.78, 0.56, 0.1], thick: 0.95 });
const LAND = [
  [[0.02, 1.3, 0], [0.42, 0.18, 0.4]], [[-0.3, 1.14, 0.24], [0.24, 0.16, 0.22]], [[-0.52, 0.82, -0.1], [0.22, 0.28, 0.32]],
  [[-0.4, 0.52, 0.2], [0.19, 0.12, 0.2]], [[0.5, 0.82, -0.08], [0.2, 0.22, 0.28]], [[0.05, 0.73, -0.56], [0.38, 0.32, 0.2]], [[0.3, 0.42, 0.34], [0.18, 0.11, 0.16]],
];

export default {
  id: "dot1", base: "dot", name: "Dot", kind: "BABY", kin: "rocky", size: 1.06, top: 1.32, height: 1.9, centre: CENTRE, radius: R,
  pal: ["#2f8cf5", "#58d264", "#3d9bff"],
  feel: { k: 190, c: 6.5, lean: 0.14, waddle: 0.12, bounce: 1.2 },
  hand: L.hand, bones: L.bones,
  parts: [{ name: "body", pal: 0, gloss: 0.6, ground: true, shape: ball(CENTRE, R) }, ...L.parts],
  paint: LAND.map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false, front: false })),
  eyes: { at: [0.19, 0.9, 0.47], size: [0.16, 0.18, 0.1], turn: [-10, 20, 0], lidPal: 0, lids: 0.06, slant: 0.05, pupilSize: 0.58 },
  mouth: { on: ["body"], at: [0.05, 0.64], width: 0.13, smile: 0.09, open: 0.24, rest: 0.45, minZ: 0.25 },
  quirk: "bounce", ko: "roll",
  bio: ["WANTS: a lit window", "SAYS: everyone home?", "ALWAYS: counts the lights"],
  sounds: { shot: "tink", hit: "buzz", land: "bong", ko: "buzz" },
  tellMark: "ring",
  haunt: { tint: "#ffe9a8", lights: true, says: "THE LITTLE LIGHTS OF ITS VILLAGE" }, // in the dark: its eyes and the lit windows of its world
  earn: { kind: "free" },
};
