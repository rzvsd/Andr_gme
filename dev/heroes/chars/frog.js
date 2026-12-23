import { ball, egg, limb, blend, flipX } from "../sdf.js";

const GREEN = "#7ddc34", DEEP = "#43b13a", CREAM = "#fbf6c0", TOES = "#ffd83a";
const toes = (x, z, spread, l, r) => [-spread, 0, spread].map((a) => { const k = (a * Math.PI) / 180, p = [x + Math.sin(k) * l, r * 0.9, z + Math.cos(k) * l]; return blend(0.03, limb([x, 0.06, z], p, 0.055, 0.05), ball(p, r)); });
const foot = blend(0.06, egg([0.42, 0.07, 0.1], [0.13, 0.07, 0.2]), ...toes(0.43, 0.16, 32, 0.24, 0.075));
const thigh = egg([0.48, 0.3, -0.12], [0.21, 0.27, 0.34], [0, 14, 0]);

export default {
  id: "frog", name: "Boing", what: "Frog",
  family: "toad, snail, turtle, duck, crocodile",
  height: 1.85, gait: "hop",
  feel: { k: 130, c: 5, stride: 8, lean: 0.16, bounce: 1.35, jump: 1.12, lagK: 110, lagC: 5 },
  bones: {
    armR: { pivot: [-0.46, 0.66, 0.24], tip: [-0.54, 0.44, 0.76], stiff: 0.4, limb: true },
    armL: { pivot: [0.48, 0.68, 0.2], tip: [0.78, 0.4, 0.4], stiff: 0.5, limb: true },
    legL: { pivot: [0.4, 0.36, -0.1], tip: [0.44, 0, 0.2], stiff: 0.9, limb: true },
    legR: { pivot: [-0.4, 0.36, -0.1], tip: [-0.44, 0, 0.2], stiff: 0.9, limb: true },
    throat: { pivot: [0, 0.74, 0.3], tip: [0, 0.6, 0.66], k: 120, c: 5, loose: 0 },
  },
  parts: [
    { name: "body", color: GREEN, color2: DEEP, fade: [0.15, 0.95], gloss: 0.7, shape: blend(0.16, egg([0, 0.62, -0.04], [0.55, 0.52, 0.5]), egg([0, 1.13, 0.06], [0.62, 0.38, 0.5]), ball([0.32, 1.52, 0.08], 0.19), ball([-0.32, 1.52, 0.08], 0.19)) },
    { name: "throat", color: CREAM, gloss: 0.6, bone: "throat", weight: () => 1, shape: egg([0, 0.72, 0.3], [0.34, 0.24, 0.2]) },
    { name: "legL", color: GREEN, color2: DEEP, fade: [0.05, 0.5], gloss: 0.7, bone: "legL", shape: thigh },
    { name: "legR", color: GREEN, color2: DEEP, fade: [0.05, 0.5], gloss: 0.7, bone: "legR", shape: flipX(thigh) },
    { name: "footL", color: TOES, gloss: 0.7, bone: "legL", cell: 0.034, shape: foot },
    { name: "footR", color: TOES, gloss: 0.7, bone: "legR", cell: 0.034, shape: flipX(foot) },
    { name: "armL", color: GREEN, gloss: 0.7, bone: "armL", shape: limb([0.46, 0.68, 0.2], [0.74, 0.46, 0.36], 0.115, 0.085) },
    { name: "handL", color: TOES, gloss: 0.7, bone: "armL", cell: 0.034, shape: blend(0.05, ball([0.77, 0.42, 0.39], 0.095), ball([0.88, 0.4, 0.38], 0.06), ball([0.84, 0.36, 0.49], 0.06), ball([0.74, 0.34, 0.5], 0.06)) },
    { name: "armR", color: GREEN, gloss: 0.7, bone: "armR", shape: limb([-0.46, 0.66, 0.24], [-0.54, 0.42, 0.64], 0.115, 0.09) },
    { name: "handR", color: TOES, gloss: 0.7, bone: "armR", shape: egg([-0.55, 0.4, 0.72], [0.13, 0.125, 0.14]) },
  ],
  paint: [
    { on: "body", oval: [0, 0.5, 0.42], size: [0.4, 0.42, 0.4], color: CREAM },
    { on: "body", oval: [0, 0.9, 0.5], size: [0.56, 0.17, 0.5], color: CREAM },
    ...[[0.3, 1.2, -0.36, 0.14], [0.12, 0.88, -0.52, 0.11], [0.42, 0.8, -0.36, 0.1], [0.61, 1.16, 0.0, 0.1], [0.5, 0.92, 0.05, 0.06], [0.13, 1.47, 0.2, 0.08]].map(([x, y, z, r]) => ({ on: "body", oval: [x, y, z], size: [r, r, r + 0.05], color: "#2f9a36", front: false })),
    ...[[0.62, 0.42, -0.16, 0.08], [0.6, 0.26, 0.04, 0.055]].map(([x, y, z, r]) => ({ on: ["legL", "legR"], oval: [x, y, z], size: [r, r, r], color: "#2f9a36", front: false })),
    { on: "body", oval: [0.07, 1.26, 0.56], size: [0.024, 0.02, 0.1], color: "#2f7d2c" },
  ],
  eyes: { at: [0.33, 1.57, 0.16], size: [0.22, 0.225, 0.19], turn: [-2, 26, 0], iris: "#ff6a2b", irisSize: 0.6, pupilSize: 0.4, lid: GREEN, odd: [1.06, 0.94], cross: -0.14 },
  mouth: { on: ["body"], at: [0, 1.08], wrap: [0, 0.55], width: 0.5, smile: 0.13, open: 0.3, rest: 0.42, line: 0.02, ink: "#1f5a24", minZ: 0.1 },
  hand: { at: [-0.55, 0.46, 0.76], bone: "armR", size: 1 },
  // the throat blows up like a balloon
  pose({ B, act, at, t, hump }) {
    B.throat.toScale = act === "shoot" ? 1 + hump(at, 0, 0.4) * 0.5 : act === "win" || act === "poke" ? 1.45 : 1 + Math.max(0, Math.sin(t * 2.1)) * 0.14;
  },
};
