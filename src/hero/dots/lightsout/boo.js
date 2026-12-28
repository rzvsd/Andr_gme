import { ball, blend, both, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Boo, the Nightmare Collector: the boss of chapter 2, Pillow Kingdom (the ten-chapter story plan). A small
// floating ghost in an oversized sleeping cap, pale as a pillow, with heavy sleepy lids. He keeps every lost dream in a
// jar, and he is afraid of one of them. In the dark his body is gone: one huge sleepy eye and a wobbly smile (haunt).
// A Dreamer, so he has Nap's rig, hit box and moves (base "nap"): a level link still names him "nap".
const CENTRE = [0, 1.0, 0];
// Tiny arms, no feet to speak of: the hem of his sheet floats over the ground.
const L = limbs({ hip: [0.14, 0.3], shoulder: [0.4, 0.86, 0.08], hand: [0.62, 0.74, 0.18], thick: 0.75, foot: 0.55 });
const hem = (x, y, z) => (y < 0.62 ? 0.05 * Math.sin(Math.atan2(z, x) * 6) * (0.62 - y) * 3 : 0); // the wavy hem
const sheet = wavy(blend(0.22, ball(CENTRE, 0.5), ball([0, 0.6, 0], 0.4), ball([0, 0.34, 0], 0.3)), hem);
const cap = blend(0.05,
  tube([[0.02, 1.36, 0, 0.42], [-0.08, 1.62, 0, 0.3], [-0.34, 1.82, 0, 0.17], [-0.66, 1.78, 0, 0.09], [-0.86, 1.58, 0, 0.05]], 0.05, 14),
  both(ball([0.38, 1.3, 0.04], 0.07))); // its rim folds over the ears
const pom = ball([-0.9, 1.5, 0], 0.13);

export default {
  id: "boo", base: "nap", form: 1, name: "Boo", kind: "BOSS", foeName: "BOO", kin: "rocky", size: 1.0, top: 1.85, height: 1.9, centre: CENTRE, radius: 0.5, yaw: [0.4, 0.5],
  pal: ["#efe8ff", "#c9b8f0", "#d9ccf7", "#3b3f8f"],
  feel: { k: 120, c: 5, lean: 0.1, waddle: 0.06, bounce: 1.25 },
  hand: L.hand,
  bones: { ...L.bones, cap: { pivot: [0, 1.5, 0], tip: [-0.86, 1.58, 0], k: 36, c: 2.2, loose: 1.3 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.35, glow: 0.12, ground: true, shape: sheet },
    { name: "cap", color: "#2e3478", gloss: 0.3, cell: 0.03, bone: "cap", shape: cap },
    { name: "pom", color: "#f4efe4", gloss: 0.2, bone: "cap", shape: pom },
    ...L.parts,
  ],
  paint: [
    // little stars on the cap
    ...[[-0.2, 1.7], [-0.5, 1.8], [0.08, 1.52], [-0.72, 1.7]].map(([x, y]) => ({ on: "cap", color: "#ffe27a", glow: 0.8, mirror: false, glsl: `length(q.xy-vec2(${x},${y}))/.035` })),
    { on: "body", pal: 1, alpha: 0.6, soft: 0.4, mirror: true, glsl: "length(q.xy-vec2(.24,.86))/.07" }, // sleepy cheeks
  ],
  eyes: { at: [0.17, 1.08, 0.42], size: [0.12, 0.13, 0.07], lidPal: 1, lids: 0.68, slant: -0.2, pupilSize: 0.5 },
  mouth: { on: ["body"], at: [0, 0.86], width: 0.08, smile: 0.06, open: 0.08, rest: 0.2, minZ: 0.1 },
  wakes: true,
  quirk: "yawn", ko: "roll",
  bio: ["WANTS: every lost dream, safe in a jar", "SAYS: shhh, they're sleeping", "ALWAYS: afraid of one dream"],
  sounds: { shot: "rustle", hit: "squelch", land: "pat", ko: "rustle" },
  tellMark: "leaf",
  haunt: { tint: "#d9c8ff", smile: 0.14, wide: 2.4, size: 2.6, says: "ONE HUGE SLEEPY EYE AND A WOBBLY SMILE" },
  earn: { kind: "free" },
};
