import { ball, blade, blend, tube } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows, spike } from "./kit.js";

// Viper: a comet with the tail of a snake and a spiked crest. Fast, sneaky, and it bites.
const CENTRE = [0, 0.86, 0.06], R = 0.54;
const L = limbs({ hip: [0.22, 0.38], shoulder: [0.46, 0.78, 0.12], hand: [0.82, 0.62, 0.22], thick: 1.05 });
const crest = blade([[0, 0], [0.12, 0.3, 1], [0.2, 0.06], [0.36, 0.34, 1], [0.42, 0.04], [0.6, 0.3, 1], [0.66, -0.04], [0.3, -0.12]], 0.04, 0.015, [0, 1.26, 0.36], [0, 90, -30]);
const TAIL = [[0, 0.8, -0.3, 0.3], [0.05, 0.6, -0.8, 0.22], [0.25, 0.5, -1.2, 0.16], [0.1, 0.8, -1.5, 0.1], [-0.15, 1.15, -1.55, 0.05], [-0.18, 1.35, -1.4, 0.012]];
const tail = tube(TAIL, 0.04, 8);
const tailSpikes = blend(0.02, ...[1, 2, 3].map((i) => { const [x, y, z, r] = TAIL[i]; return spike([x, y + r * 0.6, z], [x, y + r + 0.16, z - 0.04], r * 0.5); }));

export default {
  id: "viper", name: "Viper", kind: "SNAKE COMET", kin: "champion", size: 1.42, top: 2.0, height: 1.9, centre: CENTRE, radius: R, yaw: [0.75, 0.95],
  pal: ["#6a2fa0", "#c8ff3a", "#43207a", "#ff3fa4"],
  feel: { k: 280, c: 7.5, stride: 14, lean: 0.3, waddle: 0.05, bounce: 1.1, twirl: false },
  hand: L.hand,
  bones: { ...L.bones, tail: { pivot: [0, 0.8, -0.3], tip: [0, 1.2, -1.5], k: 40, c: 4, loose: 0.6, curl: 1.5, sway: [0.16, 5, 0, 0] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, ground: true, shape: ball(CENTRE, R) },
    { name: "crest", pal: 1, gloss: 0.7, glow: 0.4, cell: 0.024, shape: crest },
    { name: "tail", pal: 0, gloss: 0.8, cell: 0.04, bone: "tail", shape: blend(0.04, tail, tailSpikes) },
    { name: "brows", pal: 2, gloss: 0.6, cell: 0.022, shape: brows([0.18, 0.96, 0.5], { up: 0.13 }) },
    ...L.parts,
  ],
  paint: [ // snake scales: a light belly and dark diamonds
    { on: "tail", pal: 1, glow: 0.3, front: false, mirror: false, glsl: "abs(fract(q.z*3.)-.5)/.12+abs(fract(q.y*3.+q.z*1.5)-.5)/.4" },
    { on: "body", ground: true, pal: 2, front: false, mirror: false, alpha: 0.9, glsl: "min(length((q-vec3(.32,1.14,.2))/vec3(.11,.09,.3)),length((q-vec3(-.34,1.1,.2))/vec3(.1,.08,.3)))" },
    { on: "body", ground: true, color: "#e8ffb0", alpha: 0.9, soft: 0.2, glsl: "length((q.xy-vec2(0.,.62))/vec2(.3,.22))" },
  ],
  eyes: { at: [0.18, 0.96, 0.5], size: [0.13, 0.11, 0.08], turn: [-6, 18, 0], white: "#c8ff3a", glow: 0.9, pupil: "#1a0a26", pupilSize: 0.22, lidPal: 2, lids: 0.24, slant: 0.9 },
  mouth: { on: ["body"], at: [0.03, 0.72], width: 0.22, smile: 0.06, open: 0.24, rest: 0.6, teeth: 1, tooth: 0.08, inside: "#2a0a3a", tongue: "#ff3fa4", minZ: 0.2 },
  pose({ B, run, s, act }) {
    B.tail.toRot = [-0.3 * Math.max(run, act === "win" ? 1 : 0) - Math.max(-0.6, Math.min(0.8, -s.vy * 0.05)), 0, 0];
  },
  quirk: "spin", ko: "roll",
  bio: ["GUARDS: the jungle islands", "HITS: like a snake bite", "WEAK SPOT: being tickled"],
  sounds: { shot: "scratch", hit: "fizz", land: "click", ko: "puff" },
  tellMark: "spark",
};
