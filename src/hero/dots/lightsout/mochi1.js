import { ball, blend, cut, egg } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Mochi, form 1 (Baby): the rival of chapter 6, Upside-Down Garden, who joins when Thorn is beaten (the
// ten-chapter story plan). A Sprout, new to the game (codex hero): a small round mushroom with a big soft cap, Dot's friend
// since they were small. She knows it is the real Dot, and tries to stop Glim. In the dark: the spots of her cap.
const CENTRE = [0, 0.66, 0];
const L = limbs({ hip: [0.18, 0.28], shoulder: [0.38, 0.62, 0.08], hand: [0.66, 0.52, 0.16], thick: 0.88, foot: 1.05 });
const stem = blend(0.16, ball([0, 0.62, 0], 0.42), ball([0, 0.86, 0], 0.32));
const cap = cut(blend(0.08, egg([0, 1.14, -0.02], [0.74, 0.46, 0.7]), egg([0, 1.3, -0.04], [0.5, 0.4, 0.48])), egg([0, 0.72, 0.05], [0.72, 0.42, 0.72]), 0.06);

export const SPOTS = [[0.02, 1.52, 0.3, 0.15], [0.42, 1.34, 0.36, 0.12], [-0.4, 1.4, 0.34, 0.13], [0.66, 1.16, 0.1, 0.09], [-0.64, 1.16, 0.18, 0.1], [0.1, 1.62, -0.2, 0.14], [0.4, 1.4, -0.4, 0.13], [-0.36, 1.4, -0.44, 0.13]];

export default {
  id: "mochi1", base: "mochi", form: 1, name: "Mochi", kind: "BABY", foeName: "MOCHI", kin: "rocky", size: 1.04, top: 1.66, height: 1.9, centre: CENTRE, radius: 0.44, yaw: [0.4, 0.5],
  pal: ["#fbeedd", "#ff6f8f", "#f0cfb4", "#fff6c8"],
  feel: { k: 180, c: 6, lean: 0.12, waddle: 0.16, bounce: 1.25 },
  hand: L.hand,
  bones: { ...L.bones, cap: { pivot: [0, 0.98, 0], tip: [0, 1.6, 0], k: 90, c: 4, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.35, ground: true, shape: stem },
    { name: "cap", pal: 1, gloss: 0.6, cell: 0.036, bone: "cap", shape: cap },
    ...L.parts,
  ],
  paint: [
    ...SPOTS.map(([x, y, z, r]) => ({ on: "cap", pal: 3, glow: 0.75, mirror: false, front: false, glsl: `length(q-vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}))/${r.toFixed(2)}` })),
    { on: "body", pal: 1, alpha: 0.5, soft: 0.5, mirror: true, glsl: "length(q.xy-vec2(.26,.64))/.07" }, // rosy cheeks
  ],
  eyes: { at: [0.15, 0.78, 0.35], size: [0.11, 0.135, 0.07], turn: [-6, 16, 0], lidPal: 2, lids: 0.12, slant: -0.1, pupilSize: 0.62 },
  mouth: { on: ["body"], at: [0.02, 0.6], width: 0.1, smile: 0.06, open: 0.16, rest: 0.35, minZ: 0.2 },
  quirk: "bounce", ko: "roll",
  bio: ["LIKES: Dot, since we were small", "SNEEZES: glowing dust", "ALWAYS: watches Glim"],
  sounds: { shot: "pop", hit: "pfft", land: "pat", ko: "puff" },
  tellMark: "leaf",
  haunt: { tint: "#fff6c8", lights: true, says: "THE GLOWING SPOTS OF HER CAP" },
  earn: { kind: "free" },
};
