import { ball, blend, cut, disc, join, limb } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows, spike } from "./kit.js";

// Zorg: a flying saucer with a boss inside. It lands, it grumbles, it lifts off again.
const DOME = [0, 1.02, 0], R = 0.46;
const L = limbs({ hip: [0.28, 0.5], shoulder: [0.7, 0.72, 0.04], hand: [0.98, 0.56, 0.18], thick: 1.15 });
const saucer = blend(0.1, disc([0, 0.8, 0], 0.8, 0.13, 0.12), disc([0, 0.62, 0], 0.46, 0.16, 0.1));
const dome = cut(ball(DOME, R), disc([0, 0.62, 0], 1, 0.3, 0.02), 0.02);
const lamps = join(...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return ball([Math.sin(a) * 0.79, 0.8, Math.cos(a) * 0.79], 0.07); }));
const antenna = (s) => blend(0.02, limb([s * 0.18, 1.4, -0.04], [s * 0.36, 1.78, -0.08], 0.03), ball([s * 0.37, 1.8, -0.08], 0.07));
const fins = blend(0.03, spike([0.7, 0.76, -0.2], [1.12, 0.62, -0.5], 0.08), spike([-0.7, 0.76, -0.2], [-1.12, 0.62, -0.5], 0.08), spike([0, 1.3, -0.3], [0, 1.6, -0.62], 0.08));

export default {
  id: "zorg", name: "Zorg", kind: "SAUCER BOSS", kin: "champion", size: 1.42, top: 2.05, height: 1.9, centre: DOME, radius: R, yaw: [0.5, 0.6],
  pal: ["#7cff5a", "#ff3b3b", "#4a5266", "#9aa3b8"],
  feel: { k: 220, c: 7, lean: 0.1, waddle: 0.06, bounce: 0.8 },
  hand: L.hand,
  bones: { ...L.bones, antennae: { pivot: [0, 1.4, 0], tip: [0, 1.8, 0], k: 60, c: 3, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, glow: 0.12, ground: true, shape: dome },
    { name: "saucer", pal: 3, gloss: 1, cell: 0.032, shape: saucer },
    { name: "lamps", pal: 1, glow: 1, gloss: 1, cell: 0.024, shape: lamps },
    { name: "fins", pal: 2, gloss: 0.9, cell: 0.028, shape: fins },
    { name: "antennae", pal: 2, gloss: 0.9, cell: 0.024, bone: "antennae", shape: blend(0.02, antenna(1), antenna(-1)) },
    { name: "brows", color: "#1d5a16", gloss: 0.6, cell: 0.022, shape: brows([0.16, 1.14, 0.38], { up: 0.12, len: 0.13 }) },
    ...L.parts.map((p) => ({ ...p, pal: 2, gloss: 1 })),
  ],
  paint: [
    { on: "saucer", pal: 2, front: false, mirror: false, glsl: "abs(q.y-.86)/.025" },
    { on: "body", ground: true, color: "#2fae2a", alpha: 0.6, soft: 0.5, front: false, mirror: false, glsl: "(q.y-.68)/.3" },
  ],
  eyes: { at: [0.16, 1.14, 0.38], size: [0.12, 0.1, 0.07], turn: [-8, 18, 0], white: "#ffffff", pupil: "#ff1a1a", pupilSize: 0.45, lidPal: 0, lids: 0.3, slant: 1.0, glow: 0.3 },
  mouth: { on: ["body"], at: [0.02, 0.92], width: 0.2, smile: -0.06, open: 0.16, rest: 0.5, teeth: 1, tooth: 0.05, inside: "#0a2a08", minZ: 0.15 },
  quirk: "bounce", ko: "roll",
  bio: ["GUARDS: the islands in space", "HITS: like a laser", "WEAK SPOT: no batteries"],
  sounds: { shot: "clank", hit: "donk", land: "clank", ko: "wheeze" },
  tellMark: "spark",
};
