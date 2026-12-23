import { ball, egg, limb, blade, blend, join } from "../sdf.js";

const WHITE = "#fffaf2", SHADE = "#e8dccf", RED = "#f5364f", ORANGE = "#ff9a1f", TIP = "#ffb648";
const foot = (s) => blend(0.03, limb([0.22 * s, 0.42, -0.02], [0.23 * s, 0.08, 0], 0.085, 0.075), ...[-30, 0, 30].map((a) => { const r = (a * Math.PI) / 180; return limb([0.23 * s, 0.065, 0.02], [0.23 * s + Math.sin(r) * 0.27, 0.06, 0.02 + Math.cos(r) * 0.27], 0.065, 0.055); }), limb([0.23 * s, 0.06, 0], [0.23 * s, 0.055, -0.14], 0.055, 0.045));
// one fan of three fat feathers with a common root, turned a little to the viewer
const tail = blade([[-0.16, -0.1], [-0.22, 0.3], [-0.12, 0.62], [0.06, 0.7], [0.18, 0.61], [0.32, 0.68], [0.47, 0.56], [0.48, 0.41], [0.6, 0.31], [0.62, 0.12], [0.46, -0.04], [0.12, -0.16]], 0.14, 0.08, [-0.04, 0.88, -0.36], [0, 128, 0]);

export default {
  id: "chicken", name: "Cluck", what: "Chicken",
  family: "peacock, flamingo, owl, toucan, penguin",
  height: 1.85, gait: "walk",
  feel: { k: 230, c: 7.4, stride: 14, lean: 0.12, waddle: 0.17, bounce: 1.1 },
  bones: {
    armR: { pivot: [-0.44, 0.9, 0.1], tip: [-0.54, 0.58, 0.66], stiff: 0.4, limb: true },
    armL: { pivot: [0.46, 1.0, 0], tip: [0.88, 0.62, -0.04], k: 150, c: 6, loose: 0.5 },
    legL: { pivot: [0.22, 0.44, 0], tip: [0.23, 0, 0.02], stiff: 0.5, limb: true },
    legR: { pivot: [-0.22, 0.44, 0], tip: [-0.23, 0, 0.02], stiff: 0.5, limb: true },
    comb: { pivot: [0, 1.66, 0.04], tip: [0.05, 2.15, -0.12], k: 90, c: 3, loose: 1 },
    tail: { pivot: [0, 0.85, -0.4], tip: [-0.1, 1.5, -0.8], k: 100, c: 3.8, loose: 0.8 },
    wattle: { pivot: [0, 1.16, 0.42], tip: [0, 0.96, 0.46], k: 90, c: 3, loose: 1 },
    beak: { pivot: [0, 1.32, 0.34], tip: [0, 1.28, 0.7], stiff: 0.2, limb: true },
  },
  parts: [
    { name: "body", color: WHITE, color2: SHADE, fade: [0.3, 0.8], gloss: 0.35, shape: blend(0.26, egg([0, 0.76, -0.02], [0.56, 0.46, 0.54]), egg([0, 1.38, 0.04], [0.39, 0.39, 0.38])) },
    { name: "comb", color: RED, gloss: 0.6, bone: "comb", shape: blend(0.07, egg([0, 1.78, 0.24], [0.1, 0.15, 0.13]), egg([0.01, 1.92, 0.03], [0.11, 0.24, 0.15]), egg([0.02, 1.84, -0.2], [0.1, 0.2, 0.14])) },
    { name: "beakTop", color: ORANGE, gloss: 0.6, shape: blend(0.05, egg([0, 1.34, 0.42], [0.17, 0.09, 0.17]), limb([0, 1.35, 0.46], [0, 1.27, 0.72], 0.1, 0.035)) },
    { name: "beakLow", color: "#ee7a10", gloss: 0.6, bone: "beak", shape: blend(0.04, egg([0, 1.24, 0.42], [0.13, 0.055, 0.15]), limb([0, 1.24, 0.46], [0, 1.22, 0.62], 0.06, 0.03)) },
    { name: "tongue", color: "#ff7f93", gloss: 0.6, bone: "beak", weight: () => 0.7, cell: 0.025, shape: egg([0, 1.285, 0.46], [0.075, 0.025, 0.12]) },
    { name: "wattle", color: RED, gloss: 0.6, bone: "wattle", shape: blend(0.03, egg([0.055, 1.08, 0.43], [0.062, 0.15, 0.055], [0, 0, 8]), egg([-0.055, 1.08, 0.43], [0.062, 0.15, 0.055], [0, 0, -8])) },
    { name: "tail", color: TIP, gloss: 0.35, bone: "tail", shape: tail },
    { name: "armL", color: TIP, gloss: 0.35, bone: "armL", shape: blend(0.07, egg([0.6, 0.84, -0.02], [0.14, 0.3, 0.24], [0, 0, 40]), limb([0.66, 0.78, 0.08], [0.86, 0.62, 0.16], 0.09, 0.075), limb([0.68, 0.74, -0.02], [0.9, 0.55, -0.01], 0.09, 0.075), limb([0.64, 0.74, -0.12], [0.84, 0.54, -0.18], 0.085, 0.07)) },
    { name: "armR", color: TIP, gloss: 0.35, bone: "armR", shape: blend(0.06, limb([-0.42, 0.86, 0.08], [-0.54, 0.54, 0.5], 0.19, 0.14), limb([-0.56, 0.56, 0.52], [-0.56, 0.54, 0.72], 0.08, 0.07), limb([-0.56, 0.46, 0.5], [-0.56, 0.42, 0.7], 0.08, 0.07)) },
    { name: "legL", color: ORANGE, gloss: 0.5, bone: "legL", cell: 0.034, shape: foot(1) },
    { name: "legR", color: ORANGE, gloss: 0.5, bone: "legR", cell: 0.034, shape: foot(-1) },
  ],
  paint: [],
  eyes: { at: [0.18, 1.52, 0.31], size: [0.155, 0.175, 0.11], turn: [-6, 24, 0], pupilSize: 0.4, odd: [1.04, 1.04], cross: 0.12, lid: WHITE, lids: [0.4, 0] },
  hand: { at: [-0.55, 0.54, 0.68], bone: "armR", size: 0.95 },
  pose({ s, add, act, t }) {
    add("beak", s.open * 0.8, 0, 0);
    if (s.air || act === "win") add("armL", 0, 0, 0.9 + Math.sin(t * 38) * 0.7);
    if (act === "hit") add("armL", 0, 0, Math.sin(t * 40) * 0.6);
  },
};
