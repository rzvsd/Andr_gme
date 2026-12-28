import { ball, blend, egg, join, limb, ring, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Hush, the last of the Forgotten: the boss of chapter 10 (the ten-chapter story plan). Almost all black, and he
// floats. A huge, perfectly smooth blue smile, two tiny white eyes, six broken golden chains that hang from him, one for
// each family that promised to come back, and in his chest a golden spark: Glim. The only one who ever smiled at him was
// Gulp, so he has Gulp's rig, hit box and moves; free, he joins the team (hush1.js, base "hush"). Never his own colour before chapter 10.
const CENTRE = [0, 0.98, 0];
const L = limbs({ hip: [0.1, 0.34], shoulder: [0.42, 0.9, 0.06], hand: [0.8, 0.84, 0.2], thick: 0.8, foot: 0.4 });
const hem = (x, y, z) => (y < 0.6 ? 0.06 * Math.sin(Math.atan2(z, x) * 5) * (0.6 - y) * 2.6 : 0);
const body = wavy(blend(0.2, ball([0, 1.06, 0], 0.56), egg([0, 0.62, 0], [0.42, 0.4, 0.36]), ball([0, 0.3, 0], 0.18)), hem);
const wisps = blend(0.05, // what is not quite hair, not quite smoke: it leans to one side, like Gulp's crest
  tube([[0.12, 1.46, 0, 0.2], [0.02, 1.7, -0.02, 0.15], [-0.18, 1.86, -0.03, 0.09], [-0.42, 1.88, -0.03, 0.045], [-0.56, 1.78, -0.03, 0.012]], 0.05, 12),
  tube([[-0.12, 1.44, 0, 0.15], [-0.32, 1.56, 0.02, 0.09], [-0.54, 1.56, 0.02, 0.035], [-0.66, 1.46, 0.02, 0.01]], 0.05, 10));
// A broken chain: a few links from the body, then the last one, open.
const chain = (a, y, n) => {
  const dx = Math.cos(a), dz = Math.sin(a);
  return join(...Array.from({ length: n }, (_, i) => ring([dx * (0.42 + 0.05 * i), y - 0.13 * i, dz * (0.42 + 0.05 * i)], 0.062, 0.02, i % 2 ? [0, (a * 180) / Math.PI, 90] : [90, (a * 180) / Math.PI, 0])));
};
const chains = [[0.35, 0.78, 4], [2.79, 0.78, 5], [1.15, 0.62, 3], [1.99, 0.62, 4], [-0.6, 0.8, 4], [-2.5, 0.8, 3]].map(([a, y, n]) => chain(a, y, n));

export default {
  id: "hushdark", base: "hush", form: 4, name: "Hush", kind: "BOSS", foeName: "HUSH", kin: "champion", size: 1.42, top: 2.02, height: 1.9, centre: CENTRE, radius: 0.56, yaw: [0.4, 0.5],
  pal: ["#0b0a16", "#141228", "#0b0a16", "#7fd0ff"],
  feel: { k: 90, c: 5, lean: 0.14, waddle: 0.03, bounce: 0.8, twirl: false },
  hand: L.hand,
  bones: {
    ...L.bones,
    wisps: { pivot: [0, 1.5, 0], tip: [0, 2, 0], k: 30, c: 2.2, loose: 1.3 },
    chainA: { pivot: [0, 0.8, 0], tip: [0, 0.2, 0.3], k: 40, c: 2.4, loose: 1 },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.5, ground: true, cell: 0.036, shape: body },
    { name: "wisps", pal: 1, gloss: 0.3, cell: 0.03, bone: "wisps", shape: wisps },
    { name: "chains", color: "#ffc53a", gloss: 1, glow: 0.35, cell: 0.017, bone: "chainA", weight: () => 1, shape: join(...chains) },
    { name: "spark", color: "#ffd24a", gloss: 0.6, glow: 1, cell: 0.02, noShade: true, shape: ball([0, 0.66, 0.4], 0.085) },
    ...L.parts,
  ],
  paint: [
    // The smile: a thin moon from side to side, perfectly smooth, no tooth.
    { on: "body", color: "#7fd0ff", glow: 1, gloss: 0.6, mirror: false, sign: true, glsl: "max(length((q.xy-vec2(0.,1.2))/vec2(.5,.38)),2.-length((q.xy-vec2(0.,1.36))/vec2(.62,.42)))" },
    { on: "body", color: "#ffb52a", glow: 0.7, soft: 0.8, alpha: 0.55, mirror: false, glsl: "length(q.xy-vec2(0.,.66))/.2" }, // what glows round the spark
  ],
  eyes: { at: [0.17, 1.3, 0.485], size: [0.058, 0.064, 0.04], turn: [-10, 14, 0], white: "#ffffff", glow: 1, pupil: "#ffffff", pupilSize: 0.2, lidPal: 0, lids: 0, slant: 0 },
  mouth: { on: ["body"], at: [0, 1.0], width: 0.01, rest: 0.5, minZ: 9 }, // the smile is paint
  pose({ B, t, s, act }) {
    B.chainA.toRot = [0.1 * Math.sin(t * 1.2), 0.08 * Math.sin(t * 0.7), 0.08 * Math.sin(t * 0.9)];
    B.wisps.toScale = 1 + 0.06 * Math.sin(t * 2.4) + s.kick * 0.2;
    if (act === "out") B.wisps.toScale = 0.5;
  },
  quirk: "gulp", ko: "roll",
  bio: ["HAD: a window", "LEARNED: everything, by watching", "WANTS: somebody to stay"],
  sounds: { shot: "chime", hit: "pfft", land: "pat", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#7fd0ff", size: 2.2, says: "THE SMILE FROM THE GLASS" },
  earn: { kind: "free" },
};
