import { ball, egg, limb, blade, blend, cut, turn, flipX } from "../sdf.js";

const TEAL = "#2ccbdc", DEEP = "#18a3c6", WHITE = "#f7fdff";
const body = blend(0.2,
  egg([0, 0.84, 0], [0.55, 0.7, 0.5]),
  egg([0, 1.32, 0.04], [0.52, 0.42, 0.47]),
  egg([0, 1.1, 0.26], [0.42, 0.2, 0.32]),
  limb([0, 1.36, 0.28], [0, 1.4, 0.58], 0.3, 0.17));
const leg = blend(0.1, limb([0.24, 0.36, 0], [0.25, 0.14, 0.02], 0.17, 0.13), egg([0.26, 0.09, 0.1], [0.17, 0.1, 0.24]));
// the fin grows out of the upper back and has one bite missing
const fin = cut(blade([[0.34, -0.2], [0.2, 0.2], [-0.04, 0.44], [-0.36, 0.56], [-0.4, 0.5], [-0.3, 0.26], [-0.28, 0.06], [-0.4, -0.2]], 0.17, 0.08, [0, 1.62, -0.16], [0, -90, 0]), ball([0, 1.86, -0.53], 0.085), 0.03);

export default {
  id: "shark", name: "Chomp", what: "Shark",
  family: "octopus, crab, turtle, pufferfish, lamp fish",
  height: 1.9, gait: "walk",
  feel: { k: 200, c: 7, stride: 11, lean: 0.2, waddle: 0.13 },
  bones: {
    armR: { pivot: [-0.46, 0.86, 0.1], tip: [-0.5, 0.54, 0.62], stiff: 0.4, limb: true },
    armL: { pivot: [0.46, 0.94, 0.02], tip: [0.86, 0.6, 0.04], stiff: 0.5, limb: true },
    legL: { pivot: [0.24, 0.34, 0], tip: [0.26, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.24, 0.34, 0], tip: [-0.26, 0, 0.05], stiff: 0.6, limb: true },
    fin: { pivot: [0, 1.55, -0.22], tip: [0, 2.15, -0.55], k: 190, c: 4.6, loose: 0.55 },
    tail: { pivot: [0, 0.5, -0.36], tip: [-0.45, 0.72, -1.05], k: 70, c: 3.6, loose: 0.7, sway: [0.24, 3.1, 0, 1] },
  },
  parts: [
    { name: "body", color: TEAL, color2: DEEP, fade: [0.1, 0.9], gloss: 0.6, shape: body },
    { name: "fin", color: TEAL, gloss: 0.6, bone: "fin", shape: fin },
    { name: "tail", color: TEAL, color2: DEEP, fade: [0.3, 0.8], gloss: 0.6, bone: "tail", shape: turn(blend(0.12, limb([0, 0.5, -0.25], [0, 0.66, -0.86], 0.27, 0.12),
      blade([[-0.06, -0.1], [0.16, -0.26], [0.38, -0.36], [0.44, -0.3], [0.32, 0.04], [0.48, 0.44], [0.42, 0.52], [0.16, 0.36], [-0.06, 0.12]], 0.12, 0.065, [0, 0.68, -0.76], [0, 90, 0])), [0, 0.5, -0.25], [0, 32, 0]) },
    { name: "armL", color: TEAL, gloss: 0.6, bone: "armL", shape: blend(0.08, limb([0.44, 0.94, 0.02], [0.8, 0.64, 0.05], 0.15, 0.1), egg([0.8, 0.62, 0.05], [0.13, 0.19, 0.08], [0, 0, 38])) },
    { name: "armR", color: TEAL, gloss: 0.6, bone: "armR", shape: blend(0.08, limb([-0.44, 0.84, 0.08], [-0.52, 0.45, 0.56], 0.15, 0.12), egg([-0.52, 0.45, 0.62], [0.14, 0.13, 0.15])) },
    { name: "legL", color: DEEP, gloss: 0.5, bone: "legL", shape: leg },
    { name: "legR", color: DEEP, gloss: 0.5, bone: "legR", shape: flipX(leg) },
  ],
  paint: [
    { on: "body", oval: [0, 0.66, 0.5], size: [0.42, 0.62, 0.6], color: WHITE },
    { on: "body", oval: [0, 1.08, 0.5], size: [0.5, 0.2, 0.5], color: WHITE },
    ...[0.12, 0.02, -0.08].map((z, i) => ({ on: "body", line: [[0.56, 1.08 - i * 0.02, z], [0.56, 0.88 + i * 0.02, z - 0.02]], width: 0.022, color: "#0f7391", front: false })),
  ],
  eyes: { at: [0.31, 1.46, 0.31], size: [0.155, 0.17, 0.12], turn: [-6, 34, 0], pupilSize: 0.56, lid: TEAL, lids: 0.2, slant: 0.38 },
  mouth: { on: ["body"], at: [0, 1.17], wrap: [0, 0.5], width: 0.42, smile: 0.1, open: 0.3, rest: 0.5, teeth: 1, tooth: 0.062, minZ: 0.12 },
  hand: { at: [-0.52, 0.51, 0.66], bone: "armR", size: 1 },
};
