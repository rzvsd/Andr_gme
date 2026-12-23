import { ball, both, box, egg, limb, blend, join, tube, turn, flipX } from "../sdf.js";

const RED = "#f0503f", DEEP = "#c42f3a", CREAM = "#ffe9b8", SPIKE = "#ffc531";
// a fat spike at (y, z) on the centre line, pointing away from the body at angle `a` (0 = up, 90 = back)
const spike = (y, z, s, a) => { const n = [0, Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)]; return limb([0, y - n[1] * 0.06, z - n[2] * 0.06], [0, y + n[1] * 0.24 * s, z + n[2] * 0.24 * s], 0.15 * s, 0.035); };
const leg = blend(0.12, limb([0.24, 0.42, 0], [0.26, 0.16, 0.02], 0.22, 0.16), egg([0.27, 0.1, 0.12], [0.19, 0.11, 0.26]));
const side = [[0, 0.5, -0.2], [0, 26, 0]];

export default {
  id: "dino", name: "Stomp", what: "Dinosaur",
  family: "triceratops, stegosaurus, long-neck, flying dino",
  height: 1.9, gait: "walk",
  feel: { k: 170, c: 6.6, stride: 9, lean: 0.12, waddle: 0.17, bounce: 1.1 },
  bones: {
    armR: { pivot: [-0.34, 0.86, 0.26], tip: [-0.42, 0.7, 0.56], stiff: 0.4, limb: true },
    armL: { pivot: [0.34, 0.88, 0.26], tip: [0.46, 0.8, 0.5], stiff: 0.5, limb: true },
    legL: { pivot: [0.24, 0.4, 0], tip: [0.26, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.24, 0.4, 0], tip: [-0.26, 0, 0.05], stiff: 0.6, limb: true },
    tail: { pivot: [0, 0.55, -0.3], tip: [-0.5, 0.4, -1.2], k: 55, c: 3.2, loose: 0.6, sway: [0.28, 2.8, 0, 1] },
  },
  parts: [
    { name: "body", color: RED, color2: DEEP, fade: [0.1, 0.9], gloss: 0.5, shape: blend(0.18, egg([0, 0.7, -0.02], [0.46, 0.54, 0.46]), egg([0, 1.42, -0.02], [0.5, 0.42, 0.44]), box([0, 1.31, 0.36], [0.37, 0.24, 0.38], 0.2)) },
    { name: "tail", color: RED, color2: DEEP, fade: [0.2, 0.7], gloss: 0.5, bone: "tail", shape: turn(tube([[0, 0.58, -0.16, 0.36], [0, 0.42, -0.6, 0.25], [0, 0.34, -0.98, 0.15], [0, 0.46, -1.28, 0.07]]), ...side) },
    { name: "spikes", color: SPIKE, gloss: 0.6, shape: join(spike(1.8, 0.02, 1.05, 0), spike(1.7, -0.27, 1.05, 34), spike(1.42, -0.45, 1, 68), spike(1.02, -0.46, 0.95, 78)) },
    { name: "tailSpikes", color: SPIKE, gloss: 0.6, bone: "tail", shape: turn(join(spike(0.8, -0.45, 0.85, 42), spike(0.62, -0.72, 0.7, 24), spike(0.49, -0.98, 0.55, 10)), ...side) },
    { name: "tusks", color: "#ffffff", gloss: 0.8, cell: 0.022, shape: both(blend(0.02, limb([0.2, 1.14, 0.68], [0.21, 1.31, 0.75], 0.062, 0.018))) },
    { name: "armL", color: RED, gloss: 0.5, bone: "armL", shape: blend(0.04, limb([0.34, 0.88, 0.26], [0.44, 0.8, 0.46], 0.08, 0.065), ball([0.45, 0.8, 0.48], 0.08)) },
    { name: "armR", color: RED, gloss: 0.5, bone: "armR", shape: blend(0.04, limb([-0.34, 0.84, 0.26], [-0.42, 0.62, 0.5], 0.085, 0.07), ball([-0.42, 0.6, 0.54], 0.095)) },
    { name: "legL", color: RED, color2: DEEP, fade: [0, 0.4], gloss: 0.5, bone: "legL", shape: leg },
    { name: "legR", color: RED, color2: DEEP, fade: [0, 0.4], gloss: 0.5, bone: "legR", shape: flipX(leg) },
  ],
  paint: [
    { on: "body", oval: [0, 0.62, 0.5], size: [0.32, 0.48, 0.5], color: CREAM },
    { on: "body", oval: [0, 1.06, 0.44], size: [0.48, 0.18, 0.5], color: CREAM, front: false },
    ...[[1.6, 1.42, 0.42, 50], [1.36, 1.42, 0.42, 72], [0.98, 0.7, 0.54, 66], [0.74, 0.7, 0.54, 78]].map(([y, cy, ry, reach]) => ({ on: "body", color: "#9a2038", front: false, width: 0.05,
      line: [0.12, 0.4, 0.7, 1].map((k, i) => { const a = (k * reach * Math.PI) / 180 + 0.05, r = 0.48 * Math.sqrt(1 - ((y - cy) / ry) ** 2); return [Math.sin(a) * r, y + 0.05 - 0.09 * k, -0.02 - Math.cos(a) * r * 0.96, [0.075, 0.07, 0.055, 0.02][i]]; }) })),
    { on: "body", oval: [0.12, 1.46, 0.74], size: [0.035, 0.03, 0.1], color: "#8f1f35" },
    ...[[0.17, 0.36], [0.28, 0.39], [0.39, 0.34]].map(([x, z]) => ({ on: ["legL", "legR"], oval: [x, 0.07, z], size: [0.045, 0.05, 0.08], color: CREAM })),
  ],
  eyes: { at: [0.35, 1.56, 0.24], size: [0.13, 0.15, 0.1], turn: [-6, 40, 0], pupilSize: 0.56, lid: RED, lids: 0.22, slant: 0.4 },
  mouth: { on: ["body"], at: [0, 1.24], wrap: [0.1, 0.46], width: 0.5, smile: 0.06, open: 0.3, rest: 0, line: 0.02, teeth: 1, tooth: 0.05, minZ: 0.2 },
  hand: { at: [-0.42, 0.63, 0.58], bone: "armR", size: 1.1 },
  pose({ add, act, t }) { if (act === "out" || act === "win") add("armL", 0, 0, Math.sin(t * 34) * 0.5); },
};
