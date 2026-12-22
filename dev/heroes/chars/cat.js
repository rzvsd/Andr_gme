import { ball, egg, limb, blade, blend, cut, tube, flipX } from "../sdf.js";

const CREAM = "#fff4e4", ORANGE = "#ff9a35", DARK = "#645c82";
const ear = blade([[-0.22, -0.14], [-0.13, 0.16], [0.02, 0.37], [0.09, 0.35], [0.18, 0.12], [0.22, -0.14]], 0.13, 0.07, [0.37, 1.64, 0], [-6, 14, -22]);
const leg = blend(0.1, limb([0.22, 0.36, 0], [0.23, 0.14, 0.02], 0.17, 0.14), egg([0.23, 0.09, 0.09], [0.16, 0.1, 0.21]));

export default {
  id: "cat", name: "Biscuit", what: "Cat",
  family: "bunny, hedgehog, elephant, bat, raccoon",
  height: 1.9, gait: "walk",
  feel: { k: 160, c: 6, stride: 12, lean: 0.2, waddle: 0.1, bounce: 1.25 },
  bones: {
    armR: { pivot: [-0.38, 0.76, 0.1], tip: [-0.48, 0.5, 0.62], stiff: 0.4, limb: true },
    armL: { pivot: [0.38, 0.8, 0.04], tip: [0.72, 0.54, 0.1], stiff: 0.5, limb: true },
    legL: { pivot: [0.22, 0.36, 0], tip: [0.23, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.22, 0.36, 0], tip: [-0.23, 0, 0.05], stiff: 0.6, limb: true },
    earL: { pivot: [0.34, 1.6, 0], tip: [0.5, 2.02, -0.03], k: 170, c: 5, loose: 0.8 },
    earR: { pivot: [-0.34, 1.6, 0], tip: [-0.5, 2.02, -0.03], k: 170, c: 5, loose: 0.8 },
    tail: { pivot: [0, 0.42, -0.3], tip: [-0.42, 1.25, -0.9], k: 50, c: 3, loose: 0.6, sway: [0.3, 2.4, 0, 2] },
  },
  parts: [
    { name: "head", color: CREAM, gloss: 0.35, shape: blend(0.14, egg([0, 1.34, 0.02], [0.6, 0.47, 0.48]), egg([0.26, 1.18, 0.16], [0.34, 0.27, 0.3]), egg([-0.26, 1.18, 0.16], [0.34, 0.27, 0.3]), egg([0.1, 1.14, 0.44], [0.15, 0.11, 0.12]), egg([-0.1, 1.14, 0.44], [0.15, 0.11, 0.12])) },
    { name: "body", color: CREAM, color2: "#f3dcc0", fade: [0.15, 0.6], gloss: 0.35, shape: egg([0, 0.58, -0.02], [0.47, 0.46, 0.43]) },
    { name: "earL", color: DARK, gloss: 0.35, bone: "earL", shape: ear },
    { name: "earR", color: ORANGE, gloss: 0.35, bone: "earR", shape: cut(flipX(ear), ball([-0.7, 1.86, -0.02], 0.1), 0.02) },
    { name: "tail", color: ORANGE, gloss: 0.35, bone: "tail", shape: tube([[0, 0.42, -0.24, 0.1], [-0.12, 0.38, -0.6, 0.12], [-0.34, 0.62, -0.84, 0.135], [-0.44, 1.02, -0.8, 0.14], [-0.38, 1.3, -0.62, 0.09]]) },
    { name: "armL", color: CREAM, gloss: 0.35, bone: "armL", shape: blend(0.08, limb([0.36, 0.78, 0.04], [0.66, 0.58, 0.09], 0.14, 0.12), egg([0.68, 0.56, 0.1], [0.14, 0.13, 0.14])) },
    { name: "armR", color: ORANGE, gloss: 0.35, bone: "armR", shape: blend(0.08, limb([-0.36, 0.74, 0.1], [-0.48, 0.44, 0.54], 0.14, 0.12), egg([-0.48, 0.43, 0.6], [0.15, 0.135, 0.16])) },
    { name: "legL", color: CREAM, gloss: 0.35, bone: "legL", shape: leg },
    { name: "legR", color: DARK, gloss: 0.35, bone: "legR", shape: flipX(leg) },
    { name: "nose", color: "#ff6f91", gloss: 0.9, cell: 0.02, shape: egg([0, 1.25, 0.53], [0.062, 0.042, 0.045]) },
  ],
  paint: [
    { on: "head", oval: [-0.42, 1.56, 0.16], size: [0.36, 0.4, 0.5], color: ORANGE, mirror: false, front: false },
    { on: "head", oval: [0.44, 1.74, -0.06], size: [0.34, 0.28, 0.4], color: DARK, mirror: false, front: false },
    { on: "body", oval: [-0.3, 0.7, -0.36], size: [0.42, 0.34, 0.4], color: DARK, mirror: false, front: false },
    { on: "body", oval: [0.46, 0.5, -0.1], size: [0.24, 0.3, 0.3], color: ORANGE, mirror: false, front: false },
    { on: ["earL", "earR"], oval: [0.38, 1.7, 0.12], size: [0.11, 0.19, 0.16], rot: [0, 0, -22], color: "#ffb3c1" },
    { on: "tail", oval: [-0.38, 1.32, -0.64], size: [0.24, 0.28, 0.28], color: DARK, mirror: false, front: false },
    { on: "legR", oval: [0.23, 0.06, 0.24], size: [0.2, 0.12, 0.14], color: CREAM, front: false },
  ],
  eyes: { at: [0.25, 1.43, 0.41], size: [0.165, 0.175, 0.1], turn: [-6, 24, 0], iris: "#2fbf72", irisSize: 0.66, pupilSize: 0.4, lid: [ORANGE, CREAM], lids: 0.34, slant: 0.12 },
  mouth: { on: ["head"], at: [0, 1.12], width: 0.21, smile: 0.07, open: 0.22, rest: 0.18, teeth: 3, tooth: 0.07, minZ: 0.2 },
  hand: { at: [-0.48, 0.49, 0.64], bone: "armR", size: 0.95 },
  // a fright: tail and ears puff up
  pose({ B, act }) { if (act === "hit" || act === "shoot") { B.tail.toScale = act === "hit" ? 1.35 : 1.2; B.earL.toScale = B.earR.toScale = 1.1; } },
};
