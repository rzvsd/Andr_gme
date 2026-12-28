import { ball, blend, ring, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";
import { grinGlsl, onRing } from "./shared.js";

// LIGHTS OUT! Gulp, form 1 (Baby): a soft purple puff with a swept three-tuft crest, one big eye and one squinting
// eye, the chipped grin, and one thin orbit with an orange bead. Same rig, size and hit box as today's Gulp.
const CENTRE = [0, 0.84, 0], R = 0.52;
const L = limbs({ hip: [0.2, 0.36], shoulder: [0.4, 0.64, 0.1], hand: [0.7, 0.58, 0.2], thick: 0.95, foot: 1.15 });
const fluff = (x, y, z) => 0.016 * Math.sin(x * 19 + 1.3) * Math.sin(y * 17 + 0.4) * Math.sin(z * 18 + 2.1);
const S = 1;
const tip = (pts) => tube(pts.map(([x, y, z, r]) => [x * S, 1.0 + (y - 1.0) * S, z * S, r * S]), 0.04, 12);
const crest = blend(0.035,
  tip([[0.1, 1.16, 0, 0.15], [0.04, 1.46, 0, 0.11], [-0.14, 1.68, 0, 0.055], [-0.32, 1.76, 0, 0.012]]),
  tip([[0.0, 1.16, 0.1, 0.14], [-0.16, 1.4, 0.13, 0.095], [-0.4, 1.5, 0.15, 0.045], [-0.62, 1.44, 0.16, 0.01]]),
  tip([[-0.08, 1.1, -0.1, 0.13], [-0.28, 1.3, -0.12, 0.085], [-0.52, 1.34, -0.13, 0.035], [-0.7, 1.22, -0.13, 0.01]]));
const ORBIT_C = [0, 0.66, 0], ORBIT_R = 0.66, ORBIT_TILT = [8, 0, -12];

export default {
  id: "gulp1", base: "gulp", name: "Gulp", kind: "BABY", kin: "shiny", size: 1.1, top: 1.66, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#4a2a8c", "#7d4ae0", "#5b30a8", "#ff9a2e"],
  feel: { k: 150, c: 5, lean: 0.12, waddle: 0.14, bounce: 1.2 },
  hand: L.hand,
  bones: {
    ...L.bones,
    crest: { pivot: [0.05, 1.3, 0], tip: [-0.46, 1.5, 0], k: 40, c: 2.4, loose: 1.2 },
    orbit: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.35, ground: true, shape: wavy(ball(CENTRE, R), fluff) },
    { name: "crest", pal: 1, gloss: 0.4, cell: 0.03, bone: "crest", shape: crest },
    { name: "orbit", color: "#2fe6ff", glow: 1, gloss: 0.5, cell: 0.026, noShade: true, bone: "orbit", weight: () => 1, shape: ring(ORBIT_C, ORBIT_R, 0.022, ORBIT_TILT) },
    { name: "bead", pal: 3, glow: 0.6, gloss: 0.9, cell: 0.022, noShade: true, bone: "orbit", weight: () => 1, shape: ball(onRing(ORBIT_C, ORBIT_R, ORBIT_TILT, 25), 0.075) },
    ...L.parts,
  ],
  paint: [
    { on: "body", color: "#fff1cf", glow: 0.75, gloss: 0.5, mirror: false, sign: true, glsl: grinGlsl(0.8, 0.45, 0.33, 0.95, 0.14, 0.05, 0.09) },
  ],
  eyes: { at: [0.15, 1.06, 0.41], size: [0.13, 0.14, 0.08], odd: [0.78, 1.22], turn: [-14, 16, 0], white: "#fff1cf", glow: 0.6, pupilSize: 0.38, lidPal: 0, lids: [0.48, 0.04], slant: 0.25 },
  mouth: { on: ["body"], at: [0, 0.8], width: 0.01, rest: 0.5, minZ: 9 }, // the grin is paint; the mouth only feeds motion.js
  pose({ B, t, s, yaw, act }) { // the orbit faces the player, like today's Gulp
    B.orbit.toRot = B.orbit.rot = [0, -yaw + t * 0.9, 0];
    B.orbit.toScale = 1 + 0.03 * Math.sin(t * 3) + s.kick * 0.14;
    if (act === "out") B.orbit.toScale = 0.75;
  },
  quirk: "gulp", ko: "roll",
  bio: ["WANTS: a snack", "SAYS: I only wanted to help", "ALWAYS: hungry"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#fff1cf", says: "A HUGE GRIN WITH A TOOTH MISSING" }, // in the dark: the big eye, the squint and the chipped grin (haunt.js)
  earn: { kind: "free" },
};
