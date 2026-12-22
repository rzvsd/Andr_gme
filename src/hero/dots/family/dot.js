import { ball } from "../sdf.js";
import { limbs } from "../limbs.js";

// Dot, the main hero: a tiny planet with a world on its head.
const CENTRE = [0, 0.76, 0], R = 0.6;
const L = limbs({});
const LAND = [
  [[0.02, 1.37, 0], [0.5, 0.2, 0.46]], [[-0.3, 1.2, 0.24], [0.26, 0.17, 0.24]], [[-0.55, 0.86, -0.1], [0.24, 0.3, 0.34]],
  [[-0.42, 0.56, 0.2], [0.2, 0.13, 0.22]], [[0.55, 0.84, -0.08], [0.22, 0.24, 0.3]], [[0.05, 0.75, -0.6], [0.4, 0.34, 0.2]], [[0.33, 0.42, 0.36], [0.2, 0.12, 0.17]],
];

export default {
  id: "dot", name: "Dot", kind: "PLANET", kin: "rocky", size: 1.16, top: 1.36, height: 1.9, centre: CENTRE, radius: R,
  pal: ["#3d9bff", "#5fd86a", "#2a78e2"],
  feel: { k: 190, c: 6.5, lean: 0.14, waddle: 0.12, bounce: 1.15 },
  hand: L.hand, bones: L.bones,
  parts: [{ name: "body", pal: 0, gloss: 0.8, ground: true, shape: ball(CENTRE, R) }, ...L.parts],
  paint: LAND.map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false, front: false })),
  eyes: { at: [0.2, 0.92, 0.5], size: [0.15, 0.17, 0.1], turn: [-10, 20, 0], lidPal: 0, lids: 0.16, slant: 0.2 },
  mouth: { on: ["body"], at: [0.05, 0.68], width: 0.17, smile: 0.08, open: 0.2, rest: 0.25, minZ: 0.25 },
  quirk: "bounce", ko: "roll",
  bio: ["LIKES: new neighbours", "HIDES FROM: vacuum cleaners", "HABIT: counts its trees twice"],
  sounds: { shot: "tink", hit: "buzz", land: "bong", ko: "buzz" },
  tellMark: "ring",
  earn: { kind: "free" },
};
