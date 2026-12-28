import { ball, blade, blend, join, ring, tube } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows } from "../champions/kit.js";
import { emberCracks, emberRock } from "./embers.js";

// LIGHTS OUT! Clunk, form 4 (Cosmic): sharing his light. The cracks of the stone are mended in gold, like his grandma's
// china; a ring of little embers floats around him, and he holds a teacup that never spills. Same rig and hit box.
const CENTRE = [0, 0.84, 0];
const L = limbs({ hip: [0.28, 0.32], shoulder: [0.54, 0.74, 0.06], hand: [0.88, 0.6, 0.18], thick: 1.22, foot: 1.25 });
const EYE = [0.2, 1.02, 0.53];
const cup = blend(0.02,
  tube([[0.92, 0.5, 0.34, 0.1], [0.94, 0.66, 0.34, 0.13]], 0.02, 10), // the cup
  ring([1.06, 0.58, 0.34], 0.05, 0.015, [90, 0, 0])); // its handle
const embers = join(...[0, 60, 120, 180, 240, 300].map((a) => {
  const r = (a * Math.PI) / 180;
  return ball([0.9 * Math.cos(r), 1.55 + 0.08 * Math.sin(r), 0.9 * Math.sin(r)], 0.07);
}));
const flame = blade([[0, 0], [0.06, 0.08], [0.02, 0.2], [-0.04, 0.12], [-0.05, 0.05]], 0.03, 0.01, [0.02, 1.66, 0]); // a small flame on top

export default {
  id: "clunk4", base: "clunk", name: "Clunk", kind: "COSMIC", kin: "rocky", size: 1.22, top: 1.9, height: 1.9, centre: CENTRE, radius: 0.62,
  pal: ["#4a3530", "#ffc44a", "#33231e", "#ff8a2e"],
  feel: { k: 320, c: 12, stride: 8, lean: 0.07, waddle: 0.18, bounce: 0.65 },
  hand: L.hand,
  bones: { ...L.bones, embers: { pivot: CENTRE, tip: [0, 1.4, 0] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.45, ground: true, cell: 0.036, shape: emberRock(CENTRE, 1.04, [[-0.52, 1.3, 0.26, 0.15]]) },
    { name: "brows", pal: 3, glow: 1, gloss: 0.6, cell: 0.022, shape: brows(EYE, { up: 0.15, len: 0.13, thick: 0.04, tilt: -12 }) },
    { name: "flame", pal: 3, glow: 1, gloss: 0.4, cell: 0.02, shape: flame },
    { name: "cup", color: "#f6f1ea", gloss: 0.8, cell: 0.018, bone: "armR", shape: cup },
    { name: "embers", pal: 3, glow: 1, gloss: 0.5, cell: 0.024, noShade: true, bone: "embers", weight: () => 1, shape: embers },
    ...L.parts,
  ],
  paint: [
    ...emberCracks({ pal: 1, gloss: 0.9 }), // gold seams
    { on: "cup", color: "#3f7fd1", mirror: false, glsl: "abs(q.y-.6)/.02" }, // a blue line round the cup
  ],
  eyes: { at: EYE, size: [0.15, 0.15, 0.09], odd: [1.1, 0.86], turn: [-6, 10, 0], white: "#fff3dc", glow: 0.3, lidPal: 2, lids: 0.3, slant: -0.2 },
  mouth: { on: ["body"], at: [0.04, 0.72], width: 0.18, smile: 0.08, open: 0.12, rest: 0.4, minZ: 0.2 },
  pose({ B, t }) {
    B.embers.toRot = [0, t * 0.7, 0];
  },
  quirk: "stomp", ko: "roll",
  bio: ["LIKES: tea for everyone", "MENDS: what breaks, in gold", "ALWAYS: says sorry"],
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
  haunt: { tint: "#ffc44a", says: "LAVA BROWS AND A RING OF EMBERS" },
  earn: { kind: "free" },
};
