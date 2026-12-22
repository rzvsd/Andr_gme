import { egg, limb, blend, tube } from "../sdf.js";

const PALE = "#e2d6ff", LILAC = "#7f62ee";
const sheet = blend(0.24, egg([0, 1.34, 0.02], [0.55, 0.53, 0.5]), egg([0, 0.86, 0], [0.47, 0.42, 0.44]),
  tube([[0, 1.74, -0.04, 0.22], [-0.05, 1.95, -0.14, 0.12], [-0.17, 2.03, -0.26, 0.065]]), // a curl on top
  tube([[0, 0.72, -0.04, 0.4], [-0.08, 0.42, -0.22, 0.27], [-0.3, 0.24, -0.5, 0.16], [-0.56, 0.3, -0.62, 0.09], [-0.64, 0.46, -0.58, 0.05]]));

export default {
  id: "ghost", name: "Peek", what: "Ghost",
  family: "pumpkin, bat, spider, witch, mummy",
  height: 1.9, gait: "float",
  feel: { k: 120, c: 5, stride: 6, lean: 0.3, bounce: 1.2, lagK: 85, lagC: 4.6 },
  bones: {
    armR: { pivot: [-0.44, 0.96, 0.14], tip: [-0.54, 0.62, 0.64], stiff: 0.4, limb: true },
    armL: { pivot: [0.46, 1.06, 0.1], tip: [0.84, 1.3, 0.3], stiff: 0.6, limb: true },
    skirt: { pivot: [0, 0.8, 0], tip: [-0.4, 0.26, -0.55], k: 55, c: 3.2, loose: 0.7, curl: 1.4, sway: [0.22, 2.3, 0, 1] },
  },
  parts: [
    { name: "sheet", color: PALE, color2: LILAC, fade: [0.2, 1.05], gloss: 0.4, bone: (x, y) => (y < 0.8 ? "skirt" : null), shape: sheet },
    { name: "armL", color: PALE, gloss: 0.4, bone: "armL", shape: blend(0.08, limb([0.42, 1.04, 0.08], [0.78, 1.28, 0.24], 0.17, 0.12), egg([0.84, 1.26, 0.32], [0.11, 0.12, 0.15], [30, 0, 0])) },
    { name: "armR", color: "#b39bff", gloss: 0.4, bone: "armR", shape: blend(0.08, limb([-0.42, 0.9, 0.12], [-0.54, 0.53, 0.56], 0.16, 0.13), egg([-0.54, 0.51, 0.62], [0.135, 0.13, 0.15])) },
  ],
  paint: [],
  eyes: { at: [0.2, 1.44, 0.44], size: [0.125, 0.18, 0.09], turn: [-6, 20, 0], white: "#241c3a", pupil: "#241c3a", pupilSize: 0.95, lid: PALE, lids: 0.14, slant: 0.4, odd: [1.18, 0.84] },
  mouth: { on: ["sheet"], at: [0, 1.2], width: 0.27, smile: 0.09, open: 0.26, rest: 0.42, teeth: 2, minZ: 0.1 },
  hand: { at: [-0.54, 0.56, 0.66], bone: "armR", size: 1 },
  // knocked out, it melts into a puddle instead of falling over
  pose({ s, act, at, dt, set, add }) {
    if (act !== "out") return;
    set({ roll: 0, bob: 0 });
    if (at < 2) { s.sqV += (0.2 - s.sq) * 420 * dt; add("skirt", 0.5, 0, 0); }
  },
};
