import { ball, blend, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// Zip: a comet. It cannot stand still, and its tail is always late.
const CENTRE = [0, 0.8, 0.08], R = 0.52;
const L = limbs({ hip: [0.2, 0.36], shoulder: [0.42, 0.76, 0.12], hand: [0.74, 0.64, 0.2], thick: 0.88 });
const tail = blend(0.12,
  tube([[0, 0.95, -0.12, 0.44], [0, 1.2, -0.62, 0.3], [0, 1.34, -1.06, 0.15], [0, 1.6, -1.42, 0.03]]),
  tube([[0.1, 0.72, -0.2, 0.36], [0.16, 0.78, -0.72, 0.18], [0.2, 0.96, -1.12, 0.03]]),
  tube([[-0.1, 1.2, -0.05, 0.3], [-0.12, 1.56, -0.42, 0.16], [-0.12, 1.86, -0.68, 0.03]]));

export default {
  id: "zip", name: "Zip", kind: "COMET", kin: "shiny", size: 1.12, top: 1.96, height: 1.9, centre: CENTRE, radius: R, yaw: [0.75, 0.95],
  pal: ["#38d6ff", "#e9fdff", "#1ba6dc", "#b9f6ff"],
  feel: { k: 260, c: 7.5, stride: 14, lean: 0.3, waddle: 0.06, bounce: 1.1, twirl: false },
  hand: L.hand,
  bones: {
    ...L.bones,
    tail: { pivot: [0, 0.95, -0.1], tip: [0, 1.4, -1.2], k: 46, c: 5, loose: 0.6, curl: 1.6, sway: [0.12, 6, 0, 0] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, ground: true, shape: ball(CENTRE, R) },
    { name: "tail", pal: 3, gloss: 0.6, glow: 0.25, cell: 0.046, bone: "tail", shape: tail },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, glsl: "min(length((q-vec3(-.3,1.12,.3))/vec3(.1,.08,.2)),min(length((q-vec3(.34,.5,.34))/vec3(.09,.07,.2)),length((q-vec3(-.36,.56,.3))/vec3(.06,.05,.2))))" },
    { on: "tail", pal: 0, front: false, mirror: false, soft: 0.5, glsl: "length((q-vec3(0.,.85,0.))/vec3(.62))" },
  ],
  eyes: { at: [0.18, 0.94, 0.49], size: [0.14, 0.165, 0.09], turn: [-10, 20, 0], lidPal: 0, lids: 0.2, slant: 0.45 },
  mouth: { on: ["body"], at: [0.05, 0.7], width: 0.18, smile: 0.09, open: 0.2, rest: 0.4, teeth: 2, minZ: 0.25 },
  pose({ B, run, s, act }) { // the tail lies flat behind a runner and a winner, and streams up behind a fall
    B.tail.toRot = [-0.35 * Math.max(run, act === "win" ? 1 : 0) - Math.max(-0.7, Math.min(0.9, -s.vy * 0.06)), 0, 0];
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: short cuts", "HIDES FROM: queues", "HABIT: arrives before it leaves"],
  sounds: { shot: "scratch", hit: "fizz", land: "click", ko: "puff" },
  tellMark: "spark",
  earn: { kind: "level", value: 3 },
};
