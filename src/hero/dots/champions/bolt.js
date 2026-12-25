import { ball, blade, blend, join } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows } from "./kit.js";

// Bolt: a thundercloud with a crown of lightning. It rumbles before it strikes.
const CENTRE = [0, 0.92, 0];
const L = limbs({ hip: [0.26, 0.4], shoulder: [0.6, 0.82, 0.06], hand: [0.94, 0.66, 0.2], thick: 1.25 });
const cloud = blend(0.07, ball(CENTRE, 0.52), ball([0.46, 0.8, 0.04], 0.36), ball([-0.46, 0.82, 0.04], 0.36), ball([0.26, 1.24, 0], 0.32), ball([-0.28, 1.22, 0], 0.3), ball([0, 1.36, -0.08], 0.26), ball([0, 0.62, 0.12], 0.4), ball([0.3, 0.58, 0.18], 0.26), ball([-0.3, 0.58, 0.18], 0.26));
// a lightning bolt with its sharp end up, foot at v = 0
const zig = [[-0.02, 0], [-0.2, 0], [-0.1, 0.2], [-0.2, 0.2], [0, 0.5], [-0.06, 0.28], [0.04, 0.28]].map(([u, v]) => [u + 0.08, v, 1]);
const boltAt = (x, y, rot, s = 1) => blade(zig.map(([u, v, k]) => [u * s, v * s, k]), 0.05, 0.015, [x, y, -0.02], rot);
const crown = join(boltAt(-0.1, 1.42, [0, 0, 0], 1.6), boltAt(0.36, 1.32, [0, 0, -26], 1.25), boltAt(-0.58, 1.3, [0, 0, 28], 1.25));

export default {
  id: "bolt", name: "Bolt", kind: "STORM CLOUD", kin: "champion", size: 1.42, top: 2.05, height: 1.9, centre: CENTRE, radius: 0.6,
  pal: ["#3e4c70", "#ffe23a", "#29334f", "#a9e4ff"],
  feel: { k: 200, c: 6, stride: 10, lean: 0.14, waddle: 0.08, bounce: 1.0 },
  hand: L.hand,
  bones: { ...L.bones, crown: { pivot: [0, 1.4, 0], tip: [0, 1.9, 0], k: 140, c: 6, loose: 0.4 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.5, ground: true, cell: 0.036, shape: cloud },
    { name: "crown", pal: 1, glow: 1, gloss: 0.8, cell: 0.024, bone: "crown", shape: crown },
    { name: "brows", color: "#151b2e", gloss: 0.4, cell: 0.022, shape: brows([0.2, 1.0, 0.5], { up: 0.13, len: 0.17 }) },
    ...L.parts,
  ],
  paint: [ // a darker belly and a flicker of lightning inside
    { on: "body", ground: true, color: "#232b44", alpha: 0.7, soft: 0.4, front: false, mirror: false, glsl: "(q.y-.36)/.4" },
    { on: "body", ground: true, color: "#7d8fb8", alpha: 0.8, soft: 0.6, front: false, mirror: false, glsl: "(1.5-q.y)/.3" },
  ],
  eyes: { at: [0.2, 1.0, 0.5], size: [0.16, 0.12, 0.08], turn: [-6, 18, 0], white: "#fff6a8", glow: 1, pupil: "#2a3a8a", pupilSize: 0.35, lidPal: 2, lids: 0.3, slant: 0.85 },
  mouth: { on: ["body"], at: [0.03, 0.74], width: 0.24, smile: -0.05, open: 0.22, rest: 0.5, teeth: 1, tooth: 0.05, inside: "#0e1430", minZ: 0.2 },
  pose({ B, t, s }) { // the crown crackles
    B.crown.toScale = 1 + 0.05 * Math.sin(t * 17) * Math.sin(t * 3.1) + s.kick * 0.2;
  },
  quirk: "bounce", ko: "roll",
  bio: ["GUARDS: the storm islands", "HITS: like lightning", "WEAK SPOT: sunny days"],
  sounds: { shot: "fizz", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "spark",
};
