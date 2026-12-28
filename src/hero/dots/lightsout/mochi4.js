import { ball, blend, cut, egg, join, limb } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Mochi, form 4 (Cosmic): sharing her light. Two caps, one over the other, in the violet of a night garden, a
// ring of tiny glowing mushrooms on the brim, and spores that drift round her. Same rig and hit box.
const CENTRE = [0, 0.68, 0];
const L = limbs({ hip: [0.19, 0.29], shoulder: [0.4, 0.64, 0.08], hand: [0.7, 0.54, 0.16], thick: 0.92, foot: 1.1 });
const stem = blend(0.16, ball([0, 0.64, 0], 0.44), ball([0, 0.88, 0], 0.34));
const low = cut(egg([0, 1.14, -0.02], [0.84, 0.42, 0.8]), egg([0, 0.74, 0.05], [0.84, 0.42, 0.84]), 0.06);
const high = cut(egg([0, 1.56, -0.03], [0.5, 0.34, 0.48]), egg([0, 1.3, 0], [0.5, 0.26, 0.5]), 0.05);
const caps = blend(0.06, low, limb([0, 1.3, -0.02], [0, 1.6, -0.02], 0.2, 0.18), high);
const garden = join(...[25, 75, 125, 175, 230, 310].map((a) => {
  const r = (a * Math.PI) / 180, x = 0.62 * Math.cos(r), z = -0.02 + 0.58 * Math.sin(r), y = 1.38;
  return blend(0.02, limb([x, y, z], [x * 1.06, y + 0.13, z * 1.06], 0.03, 0.025), egg([x * 1.07, y + 0.16, z * 1.07], [0.085, 0.055, 0.085]));
}));
const spores = join(...[0, 72, 144, 216, 288].map((a) => {
  const r = (a * Math.PI) / 180;
  return ball([1.0 * Math.cos(r), 0.96 + 0.2 * Math.sin(2 * r + 1), 1.0 * Math.sin(r)], 0.045);
}));

export default {
  id: "mochi4", base: "mochi", form: 4, name: "Mochi", kind: "COSMIC", foeName: "COSMIC MOCHI", kin: "rocky", size: 1.12, top: 1.92, height: 1.9, centre: CENTRE, radius: 0.46, yaw: [0.4, 0.5],
  pal: ["#fbeedd", "#8a4fd8", "#e6c9f2", "#a8ffcf"],
  feel: { k: 180, c: 6, lean: 0.12, waddle: 0.16, bounce: 1.2 },
  hand: L.hand,
  bones: { ...L.bones, cap: { pivot: [0, 0.98, 0], tip: [0, 1.8, 0], k: 90, c: 4, loose: 0.7 }, spores: { pivot: CENTRE, tip: [0, 1.4, 0] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.4, ground: true, shape: stem },
    { name: "cap", pal: 1, gloss: 0.7, cell: 0.038, bone: "cap", shape: caps },
    { name: "garden", pal: 3, gloss: 0.5, glow: 0.9, cell: 0.022, bone: "cap", shape: garden },
    { name: "spores", pal: 3, glow: 1, gloss: 0.5, cell: 0.02, noShade: true, bone: "spores", weight: () => 1, shape: spores },
    ...L.parts,
  ],
  paint: [
    ...[[0.02, 1.78, 0.32, 0.11], [0.3, 1.66, 0.3, 0.08], [-0.3, 1.68, 0.3, 0.09], [0.3, 1.24, 0.66, 0.1], [-0.36, 1.26, 0.62, 0.11], [0.7, 1.2, 0.3, 0.09], [-0.74, 1.2, 0.2, 0.08], [0.1, 1.8, -0.28, 0.12]]
      .map(([x, y, z, r]) => ({ on: "cap", pal: 3, glow: 0.85, mirror: false, front: false, glsl: `length(q-vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}))/${r.toFixed(2)}` })),
    { on: "body", pal: 1, alpha: 0.45, soft: 0.5, mirror: true, glsl: "length(q.xy-vec2(.27,.66))/.07" },
  ],
  eyes: { at: [0.16, 0.8, 0.37], size: [0.115, 0.14, 0.07], turn: [-6, 16, 0], glow: 0.3, lidPal: 2, lids: 0.12, slant: -0.1, pupilSize: 0.62 },
  mouth: { on: ["body"], at: [0.02, 0.62], width: 0.11, smile: 0.08, open: 0.16, rest: 0.4, minZ: 0.2 },
  pose({ B, t }) {
    B.spores.toRot = [0, t * 0.6, 0];
  },
  quirk: "bounce", ko: "roll",
  bio: ["GROWS: a garden on her hat", "SNEEZES: a path of light", "ALWAYS: watches Glim"],
  sounds: { shot: "pop", hit: "pfft", land: "pat", ko: "puff" },
  tellMark: "leaf",
  haunt: { tint: "#a8ffcf", lights: true, says: "A RING OF TINY GLOWING MUSHROOMS" },
  earn: { kind: "free" },
};
