import { ball, join, ring } from "../sdf.js";
import { limbs } from "../limbs.js";
import { onRing } from "./shared.js";

// LIGHTS OUT! Dot, form 4 (Cosmic): the planet grown into a little village (its world: lighthouse, houses,
// windmill, tree, moon, see FIRST_WORLDS) with a glowing orbit round it. The village is the game's own world things.
const CENTRE = [0, 0.78, 0], R = 0.6;
const L = limbs({});
const LAND = [
  [[0.02, 1.37, 0], [0.5, 0.2, 0.46]], [[-0.3, 1.2, 0.24], [0.26, 0.17, 0.24]], [[-0.55, 0.86, -0.1], [0.24, 0.3, 0.34]],
  [[-0.42, 0.56, 0.2], [0.2, 0.13, 0.22]], [[0.55, 0.84, -0.08], [0.22, 0.24, 0.3]], [[0.05, 0.75, -0.6], [0.4, 0.34, 0.2]], [[0.33, 0.42, 0.36], [0.2, 0.12, 0.17]],
];
const C = [0, 0.6, 0], OR = 0.86, TILT = [10, 0, 12];

export default {
  id: "dot4", base: "dot", name: "Dot", kind: "COSMIC", kin: "rocky", size: 1.16, top: 1.4, height: 1.9, centre: CENTRE, radius: R,
  pal: ["#2f8cf5", "#58d264", "#3d9bff", "#c58bff"],
  feel: { k: 190, c: 6.5, lean: 0.14, waddle: 0.12, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, orbit: { pivot: C, tip: [0, C[1], 0.5] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.7, ground: true, shape: ball(CENTRE, R) },
    { name: "orbit", pal: 3, glow: 1, gloss: 0.6, cell: 0.026, noShade: true, bone: "orbit", weight: () => 1,
      shape: join(ring(C, OR, 0.024, TILT), ball(onRing(C, OR, TILT, 40), 0.06), ball(onRing(C, OR, TILT, 220), 0.045)) },
    ...L.parts,
  ],
  paint: LAND.map(([oval, size]) => ({ on: "body", ground: true, oval, size, pal: 1, mirror: false, front: false })),
  eyes: { at: [0.2, 0.92, 0.5], size: [0.15, 0.17, 0.1], turn: [-10, 20, 0], lidPal: 0, lids: 0.14, slant: 0.2 },
  mouth: { on: ["body"], at: [0.05, 0.68], width: 0.17, smile: 0.09, open: 0.22, rest: 0.35, minZ: 0.25 },
  pose({ B, t, yaw }) {
    B.orbit.toRot = B.orbit.rot = [0, -yaw + t * 0.7, 0];
  },
  quirk: "bounce", ko: "roll",
  bio: ["WANTS: a dawn for the village", "SAYS: everyone home?", "ALWAYS: counts the lights"],
  sounds: { shot: "tink", hit: "buzz", land: "bong", ko: "buzz" },
  tellMark: "ring",
  haunt: { tint: "#ffe9a8", lights: true, says: "THE LITTLE LIGHTS OF ITS VILLAGE" }, // in the dark: its eyes and the lit windows of its world
  earn: { kind: "free" },
};
