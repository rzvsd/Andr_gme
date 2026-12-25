import { ball, blend, cut, disc, ring } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows, corona } from "./kit.js";

// Maw: the king of the black holes, Gulp's big boss. A crown of thorns, and it eats light.
const CENTRE = [0, 0.92, 0], R = 0.6;
const L = limbs({ hip: [0.24, 0.4], shoulder: [0.5, 0.74, 0.1], hand: [0.84, 0.62, 0.22], thick: 1.2 });
const TILT = [14, 0, 8];
const disk = cut(disc(CENTRE, 1.0, 0.04, 0.03, TILT), disc(CENTRE, 0.74, 0.2, 0.02, TILT), 0.02);
const thorns = corona([0, CENTRE[1], -0.12], 9, 0.62, 1.0, 0.1, { alt: 0.6, start: 90, spread: 200 });

export default {
  id: "maw", name: "Maw", kind: "BLACK HOLE KING", kin: "champion", size: 1.42, top: 2.05, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#1c0c38", "#ff2fd0", "#4c1f8c", "#ffd23a"],
  feel: { k: 180, c: 5.5, lean: 0.12, waddle: 0.12, bounce: 1.0 },
  hand: L.hand,
  bones: { ...L.bones, disk: { pivot: CENTRE, tip: [0, CENTRE[1] + 0.5, 0], k: 50, c: 3, loose: 0.6 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.95, ground: true, shape: ball(CENTRE, R) },
    { name: "thorns", pal: 2, gloss: 0.9, glow: 0.2, cell: 0.028, shape: blend(0.04, thorns, ring([0, CENTRE[1], -0.12], 0.66, 0.05, [90, 0, 0])) },
    { name: "disk", pal: 1, glow: 0.9, gloss: 0.6, cell: 0.032, noShade: true, bone: "disk", weight: () => 1, shape: disk },
    { name: "brows", pal: 2, gloss: 0.8, cell: 0.022, shape: brows([0.19, 1.1, 0.48], { up: 0.12, len: 0.15 }) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, alpha: 0.6, glow: 0.4, front: false, mirror: false, soft: 0.2, glsl: "abs(fract(atan(q.x,q.y-.92)*.4775+length(q.xy-vec2(0.,.92))*2.6)-.5)/.1+smoothstep(.5,.1,length(q.xy-vec2(0.,.92)))*9." },
    { on: "disk", pal: 3, glow: 1, soft: 0.6, front: false, mirror: false, glsl: "(length(q.xz)-.76)/.12" },
    { on: "thorns", pal: 3, glow: 0.8, soft: 0.5, front: false, mirror: false, glsl: "(.98-length(q.xy-vec2(0.,.92)))/.14" },
  ],
  eyes: { at: [0.19, 1.1, 0.48], size: [0.13, 0.1, 0.08], turn: [-14, 18, 0], white: "#ffd23a", glow: 1, pupil: "#3a0a4a", pupilSize: 0.32, lidPal: 0, lids: 0.26, slant: 0.9 },
  mouth: { on: ["body"], at: [0.02, 0.84], width: 0.34, smile: 0.12, open: 0.3, rest: 0.8, teeth: 1, tooth: 0.08, inside: "#0a0218", tongue: "#ff3fa4", minZ: 0.15 },
  pose({ B, t, s }) {
    B.disk.toRot = [Math.sin(t * 2) * 0.1, 0, Math.cos(t * 2) * 0.1];
    B.disk.toScale = 1 + s.kick * 0.15;
  },
  quirk: "gulp", ko: "roll",
  bio: ["GUARDS: the far islands", "HITS: like gravity", "WEAK SPOT: a full tummy"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
};
