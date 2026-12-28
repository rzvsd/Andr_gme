import { ball, blade, blend, join, ring, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";
import { onRing, starOutline } from "./shared.js";

// LIGHTS OUT! Bite, form 4 (Cosmic): he ate a night full of stars and now lights the way with them. The same tiny Void,
// grown: tall ears with a gold star, a belly of stars, one gold tooth, and a biscuit moon that circles him with a bite
// taken out of it. He never finishes it: the rest is for whoever is hungry. Same rig, hit box, speed and jump as bite1.
const CENTRE = [0, 0.86, 0], R = 0.54;
const L = limbs({ hip: [0.21, 0.37], shoulder: [0.43, 0.67, 0.1], hand: [0.74, 0.58, 0.2], thick: 1.02, foot: 1.2 });
const fuzz = (x, y, z) => 0.02 * Math.sin(x * 21 + 0.7) * Math.sin(y * 19 + 1.9) * Math.sin(z * 20 + 0.3);
const ear = (s) => tube([[s * 0.24, 1.22, 0, 0.12], [s * 0.4, 1.52, -0.02, 0.08], [s * 0.46, 1.72, -0.03, 0.03], [s * 0.42, 1.84, -0.03, 0.01]], 0.03, 12);
const ears = blend(0.04, ear(1), ear(-1));
const star = blade(starOutline(0.11, 0.42), 0.025, 0.012, [0.02, 1.62, 0.06]);
const ORBIT = { C: [0, 0.74, 0], R: 0.8, tilt: [10, 0, -12] };
const [mx, my, mz] = onRing(ORBIT.C, ORBIT.R, ORBIT.tilt, 20);
// A biscuit with a bite out of it: a thick open ring round a crumb reads as a bitten disc from every side.
const biscuit = join(ball([mx, my, mz], 0.12), ball([mx - 0.07, my - 0.07, mz], 0.09), ball([mx + 0.08, my - 0.06, mz], 0.08));

export default {
  id: "bite4", base: "bite", form: 4, name: "Bite", kind: "COSMIC", kin: "shiny", size: 1.18, top: 1.9, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#1d2a5c", "#4f6fd8", "#141c3f", "#ffd23a"],
  feel: { k: 170, c: 5, lean: 0.13, waddle: 0.14, bounce: 1.25 },
  hand: L.hand,
  bones: {
    ...L.bones,
    ears: { pivot: [0, 1.24, 0], tip: [0, 1.84, 0], k: 60, c: 3, loose: 0.8 },
    orbit: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.45, ground: true, shape: wavy(ball(CENTRE, R), fuzz) },
    { name: "ears", pal: 2, gloss: 0.4, cell: 0.026, bone: "ears", shape: ears },
    { name: "star", color: "#ffe27a", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, shape: star },
    { name: "orbit", color: "#ffc23d", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, bone: "orbit", weight: () => 1, shape: ring(ORBIT.C, ORBIT.R, 0.03, ORBIT.tilt) },
    { name: "biscuit", color: "#e8b06a", glow: 0.5, gloss: 0.3, cell: 0.022, noShade: true, bone: "orbit", weight: () => 1, shape: biscuit },
    ...L.parts,
  ],
  paint: [
    { on: "body", pal: 1, alpha: 0.75, soft: 0.5, mirror: false, glsl: "length(q.xy-vec2(0.,.48))/.3" }, // the belly, full of night
    { on: "body", color: "#8fe3ff", glow: 0.9, mirror: false, soft: 0.6, glsl: "length(q.xy-vec2(0.,.47))/.1" },
    { on: "body", color: "#ffffff", glow: 1, mirror: false, front: false, glsl: "length(fract(q.xy*vec2(7.1,6.3)+vec2(q.z*2.3,0.))-.5)/.055+step(.3,fract(sin(dot(floor(q.xy*vec2(7.1,6.3)+vec2(q.z*2.3,0.)),vec2(12.9898,78.233)))*43758.5))*9." },
    { on: ["legL", "legR"], color: "#ffc23d", gloss: 0.9, glow: 0.2, glsl: "q.y/.075" },
  ],
  eyes: { at: [0.16, 1.15, 0.46], size: [0.095, 0.105, 0.06], turn: [-12, 14, 0], white: "#fff6d8", glow: 0.7, pupilSize: 0.46, lidPal: 2, lids: 0.15, slant: 0.45 },
  mouth: { on: ["body"], at: [0, 0.8], width: 0.42, smile: 0.13, open: 0.24, rest: 0.9, teeth: 1, tooth: 0.13, inside: "#0b0a1a", tongue: "#ff6f9a", minZ: 0.14 },
  pose({ B, t, s, yaw, act }) {
    B.orbit.toRot = B.orbit.rot = [0, -yaw + t * 0.7, 0];
    B.orbit.toScale = act === "out" ? 0.75 : 1 + s.kick * 0.14;
  },
  quirk: "gulp", ko: "roll",
  bio: ["WANTS: the real biter found", "SAYS: Half of it is for you", "ALWAYS: chewing something"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#fff6d8", smile: 0.16, wide: 1.2, size: 2.1, says: "ENORMOUS TEETH, FULL OF STARS" },
  earn: { kind: "free" },
};
