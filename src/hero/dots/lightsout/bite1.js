import { ball, blend, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Bite, the rival of chapter 3, Bottomless Kitchen (the ten-chapter story plan): a tiny Void with enormous
// teeth, new to the game (codex hero). Long ago he ate the first page of the lighthouse plans (the Voids' secret). A Void,
// so he has Gulp's rig and hit box. He joins when Maw is beaten (level 30), with a power of his own, BIG BITE; bite4 is his
// Cosmic form. A level link sent before he joined names him "gulp" (config/challenge.js).
const CENTRE = [0, 0.74, 0], R = 0.44;
const L = limbs({ hip: [0.17, 0.32], shoulder: [0.36, 0.58, 0.1], hand: [0.6, 0.5, 0.18], thick: 0.85, foot: 1.05 });
const fuzz = (x, y, z) => 0.02 * Math.sin(x * 23 + 0.7) * Math.sin(y * 21 + 1.9) * Math.sin(z * 22 + 0.3);
// Two stubby ears that point up and out, like a hungry little bat.
const ears = blend(0.04,
  tube([[0.2, 1.06, 0, 0.09], [0.3, 1.26, -0.02, 0.05], [0.36, 1.36, -0.03, 0.012]], 0.03, 10),
  tube([[-0.2, 1.06, 0, 0.09], [-0.3, 1.26, -0.02, 0.05], [-0.36, 1.36, -0.03, 0.012]], 0.03, 10));

export default {
  id: "bite1", base: "bite", form: 1, name: "Bite", kind: "RIVAL", foeName: "BITE", kin: "shiny", size: 0.98, top: 1.42, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#24324f", "#3f5a8a", "#1a2440", "#ffd23a"],
  feel: { k: 170, c: 5, lean: 0.14, waddle: 0.16, bounce: 1.35 },
  hand: L.hand,
  bones: { ...L.bones, ears: { pivot: [0, 1.04, 0], tip: [0, 1.36, 0], k: 60, c: 3, loose: 0.8 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.4, ground: true, shape: wavy(ball(CENTRE, R), fuzz) },
    { name: "ears", pal: 2, gloss: 0.4, cell: 0.026, bone: "ears", shape: ears },
    ...L.parts,
  ],
  paint: [
    { on: "body", pal: 1, alpha: 0.7, soft: 0.5, mirror: false, glsl: "length(q.xy-vec2(0.,.42))/.24" }, // a lighter tummy
  ],
  eyes: { at: [0.13, 0.98, 0.38], size: [0.07, 0.08, 0.05], turn: [-10, 14, 0], white: "#fff6d8", glow: 0.5, pupilSize: 0.5, lidPal: 2, lids: 0.2, slant: 0.5 },
  // The teeth are the whole face: a mouth wider than his eyes are apart, two rows of zigzag teeth.
  mouth: { on: ["body"], at: [0, 0.7], width: 0.34, smile: 0.1, open: 0.2, rest: 0.9, teeth: 1, tooth: 0.11, inside: "#0b0a1a", tongue: "#ff6f9a", minZ: 0.12 },
  quirk: "gulp", ko: "roll",
  bio: ["WANTS: one more bite", "SAYS: I didn't eat it. Much", "ALWAYS: chewing something"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#fff6d8", smile: 0.14, wide: 1.2, size: 2.2, says: "A ROW OF ENORMOUS TEETH, AND NOTHING ELSE" }, // in the dark: two dots and the teeth
  earn: { kind: "free" },
};
