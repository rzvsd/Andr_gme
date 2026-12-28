import { ball, blade, blend, join, ring, tube, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";
import { grinGlsl, onRing, starOutline } from "./shared.js";

// LIGHTS OUT! Gulp, form 4 (Cosmic): the same puff, bigger and bolder: a tall crest, a galaxy belly full of
// stars, two gold orbits with orange beads, gold-soled boots. The grin, the chipped tooth and the odd eyes stay.
const CENTRE = [0, 0.88, 0], R = 0.56;
const L = limbs({ hip: [0.22, 0.38], shoulder: [0.44, 0.68, 0.1], hand: [0.76, 0.6, 0.2], thick: 1.1, foot: 1.25 });
const fluff = (x, y, z) => 0.018 * Math.sin(x * 19 + 1.3) * Math.sin(y * 17 + 0.4) * Math.sin(z * 18 + 2.1);
const S = 1.14;
const tip = (pts) => tube(pts.map(([x, y, z, r]) => [x * S, 1.0 + (y - 1.0) * S, z * S, r * S]), 0.04, 12);
const crest = blend(0.035,
  tip([[0.1, 1.16, 0, 0.15], [0.04, 1.46, 0, 0.11], [-0.14, 1.68, 0, 0.055], [-0.32, 1.76, 0, 0.012]]),
  tip([[0.0, 1.16, 0.1, 0.14], [-0.16, 1.4, 0.13, 0.095], [-0.4, 1.5, 0.15, 0.045], [-0.62, 1.44, 0.16, 0.01]]),
  tip([[-0.08, 1.1, -0.1, 0.13], [-0.28, 1.3, -0.12, 0.085], [-0.52, 1.34, -0.13, 0.035], [-0.7, 1.22, -0.13, 0.01]]));
const C = [0, 0.6, 0];
const A = { R: 0.72, tilt: [8, 0, -10] }, B2 = { R: 0.82, tilt: [-6, 0, 9] };
const sparkle = blade(starOutline(0.1, 0.42), 0.025, 0.012, [0.2, 1.74, 0.02]);

export default {
  id: "gulp4", base: "gulp", name: "Gulp", kind: "COSMIC", kin: "shiny", size: 1.2, top: 1.86, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#40237f", "#8f5cff", "#5b30a8", "#ff9a2e"],
  feel: { k: 160, c: 5, lean: 0.12, waddle: 0.12, bounce: 1.15 },
  hand: L.hand,
  bones: {
    ...L.bones,
    crest: { pivot: [0.05, 1.36, 0], tip: [-0.56, 1.66, 0], k: 40, c: 2.4, loose: 1.2 },
    orbitA: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] },
    orbitB: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.4, ground: true, shape: wavy(ball(CENTRE, R), fluff) },
    { name: "crest", pal: 1, gloss: 0.5, glow: 0.15, cell: 0.03, bone: "crest", shape: crest },
    { name: "sparkle", color: "#ffe27a", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, bone: "crest", shape: sparkle },
    { name: "orbitA", color: "#ffc23d", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, bone: "orbitA", weight: () => 1,
      shape: join(ring(C, A.R, 0.036, A.tilt), ball(onRing(C, A.R, A.tilt, 30), 0.08)) },
    { name: "orbitB", color: "#ffc23d", glow: 1, gloss: 0.8, cell: 0.02, noShade: true, bone: "orbitB", weight: () => 1,
      shape: join(ring(C, B2.R, 0.032, B2.tilt), ball(onRing(C, B2.R, B2.tilt, 200), 0.07)) },
    ...L.parts,
  ],
  paint: [
    { on: "body", color: "#2a1a5e", alpha: 1, mirror: false, soft: 0.3, glsl: "length(q.xy-vec2(0.,.5))/.3" },
    { on: "body", color: "#e27dff", alpha: 1, glow: 0.9, mirror: false, soft: 0.3,
      glsl: "abs(fract(atan(q.x,q.y-.5)*.3183+length(q.xy-vec2(0.,.5))*5.)-.5)/.17+smoothstep(.2,.3,length(q.xy-vec2(0.,.5)))*3." },
    { on: "body", color: "#8fe3ff", glow: 1, mirror: false, soft: 0.6, glsl: "length(q.xy-vec2(0.,.5))/.08" },
    { on: "body", color: "#ffffff", glow: 1, mirror: false, front: false, glsl: "length(fract(q.xy*vec2(7.7,6.9)+vec2(q.z*2.3,0.))-.5)/.055+step(.3,fract(sin(dot(floor(q.xy*vec2(7.7,6.9)+vec2(q.z*2.3,0.)),vec2(12.9898,78.233)))*43758.5))*9." },
    { on: "body", color: "#fff1cf", glow: 0.8, gloss: 0.5, mirror: false, sign: true, glsl: grinGlsl(1.0, 0.44, 0.26, 1.0, 0.14, 0.05, 0.085) },
    { on: ["legL", "legR"], color: "#ffc23d", gloss: 0.9, glow: 0.2, glsl: "q.y/.075" },
  ],
  eyes: { at: [0.16, 1.2, 0.42], size: [0.14, 0.14, 0.08], odd: [0.78, 1.2], turn: [-14, 16, 0], white: "#fff1cf", glow: 0.7, pupilSize: 0.36, lidPal: 0, lids: [0.5, 0.18], slant: 0.6 },
  mouth: { on: ["body"], at: [0, 0.8], width: 0.01, rest: 0.5, minZ: 9 }, // the grin is paint; the mouth only feeds motion.js
  pose({ B, t, s, yaw, act }) {
    B.orbitA.toRot = B.orbitA.rot = [0, -yaw + t * 0.8, 0];
    B.orbitB.toRot = B.orbitB.rot = [0, -yaw - t * 0.6, 0];
    const k = 1 + 0.03 * Math.sin(t * 3) + s.kick * 0.14;
    B.orbitA.toScale = k;
    B.orbitB.toScale = k;
    if (act === "out") { B.orbitA.toScale = 0.75; B.orbitB.toScale = 0.75; }
  },
  quirk: "gulp", ko: "roll",
  bio: ["WANTS: the whole sky for dinner", "SAYS: I only wanted to help", "ALWAYS: hungry"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#fff1cf", says: "A HUGE GRIN WITH A TOOTH MISSING" }, // in the dark: the big eye, the squint and the chipped grin (haunt.js)
  earn: { kind: "free" },
};
