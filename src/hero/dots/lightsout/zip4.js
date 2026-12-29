import { ball, blade, blend, join, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Zip, form 4 (Cosmic): sharing his light. His tail has split into three forks of lightning, and four little
// bolts race round him and never catch each other. Same rig and hit box.
const CENTRE = [0, 0.8, 0.08], R = 0.5;
const L = limbs({ hip: [0.2, 0.36], shoulder: [0.42, 0.76, 0.12], hand: [0.74, 0.64, 0.2], thick: 0.9 });
const fork = (x, y, z, k) => tube([[0.3 * x, 0.95, -0.12, 0.3 * k], [0.5 * x, y - 0.3, z * 0.45, 0.2 * k], [0.3 * x, y - 0.12, z * 0.62, 0.13 * k], [x * 0.9, y, z, 0.02]], 0.04, 10);
const tail = blend(0.08, fork(0, 1.98, -0.9, 0.8), fork(0.75, 1.5, -1.24, 0.68), fork(-0.75, 1.6, -1.16, 0.68));
const streaks = blend(0.02,
  tube([[0.1, 1.26, 0.38, 0.022], [0.22, 1.32, 0.32, 0.04], [0.42, 1.26, 0.14, 0.012]], 0.02, 8),
  tube([[-0.1, 1.26, 0.38, 0.022], [-0.22, 1.32, 0.32, 0.04], [-0.42, 1.26, 0.14, 0.012]], 0.02, 8));
const BOLT = [[-0.02, 0.13], [0.07, 0.13], [0.02, 0.02], [0.08, 0.02], [-0.05, -0.15], [-0.01, -0.03], [-0.07, -0.03]];
const racers = join(...[20, 110, 200, 290].map((a) => {
  const r = (a * Math.PI) / 180;
  return blade(BOLT, 0.03, 0.012, [0.94 * Math.cos(r), 0.92 + 0.14 * Math.sin(2 * r), 0.94 * Math.sin(r)], [0, 90 - a, 0]);
}));

export default {
  id: "zip4", base: "zip", name: "Zip", kind: "COSMIC", kin: "shiny", size: 1.14, top: 1.98, height: 1.9, centre: CENTRE, radius: R, yaw: [0.6, 0.8],
  pal: ["#1a63e0", "#ffe14a", "#123f9c", "#7fe6ff"],
  feel: { k: 260, c: 7.5, stride: 14, lean: 0.3, waddle: 0.06, bounce: 1.1, twirl: false },
  hand: L.hand,
  bones: {
    ...L.bones,
    tail: { pivot: [0, 0.95, -0.1], tip: [0, 1.7, -1], k: 46, c: 5, loose: 0.6, curl: 1.4, sway: [0.12, 6, 0, 0] },
    racers: { pivot: CENTRE, tip: [0, 1.4, 0] },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.95, ground: true, shape: ball(CENTRE, R) },
    { name: "tail", pal: 3, gloss: 0.6, glow: 0.7, cell: 0.04, bone: "tail", shape: tail },
    { name: "streaks", pal: 1, gloss: 0.5, glow: 1, cell: 0.02, shape: streaks },
    { name: "racers", pal: 1, glow: 1, gloss: 0.5, cell: 0.022, noShade: true, bone: "racers", weight: () => 1, shape: racers },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 3, glow: 0.7, mirror: false, front: false, glsl: "abs(q.y-.62+abs(fract(q.x*2.2+.3)-.5)*.3)/.03+step(q.z,-.2)*9." }, // a current that runs round him
    { on: "tail", pal: 1, glow: 0.8, front: false, mirror: false, soft: 0.4, glsl: "length((q-vec3(0.,.9,-.05))/vec3(.5))" },
  ],
  eyes: { at: [0.18, 0.96, 0.47], size: [0.14, 0.165, 0.09], turn: [-10, 20, 0], glow: 0.35, lidPal: 0, lids: 0.18, slant: 0.4 },
  mouth: { on: ["body"], at: [0.05, 0.76], width: 0.18, smile: 0.1, open: 0.2, rest: 0.45, teeth: 2, minZ: 0.25 },
  pose({ B, t, run, s, act }) {
    B.tail.toRot = [-0.35 * Math.max(run, act === "win" ? 1 : 0) - Math.max(-0.7, Math.min(0.9, -s.vy * 0.06)), 0, 0];
    B.racers.toRot = [0, t * 2.6, 0];
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: a race with everyone", "SAYS: ready, set... done", "ALWAYS: waits for you now"],
  sounds: { shot: "scratch", hit: "fizz", land: "click", ko: "puff" },
  tellMark: "spark",
  haunt: { tint: "#ffe14a", says: "STREAKS OF LIGHT AND FOUR RACING BOLTS" },
  earn: { kind: "free" },
};
