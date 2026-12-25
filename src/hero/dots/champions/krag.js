import { ball, blend, box, cut, meet } from "../sdf.js";
import { limbs } from "../limbs.js";
import { horn, spike } from "./kit.js";

// Krag: a meteor that never cooled down. Horns of rock, lava in its cracks.
const CENTRE = [0, 0.86, 0];
const L = limbs({ hip: [0.3, 0.34], shoulder: [0.6, 0.8, 0.04], hand: [0.94, 0.6, 0.18], thick: 1.45, foot: 1.35 });
const FACES = [
  [0, 1, 0.1, 0.66], [0.72, 0.7, 0.2, 0.66], [-0.75, 0.62, 0.12, 0.68], [1, 0.1, -0.05, 0.66], [-1, 0, 0.1, 0.68], [0.05, 0.1, 1, 0.58], [0.1, 0.2, -1, 0.58],
  [0.7, -0.7, 0.15, 0.66], [-0.68, -0.72, 0.1, 0.66], [0, -1, 0, 0.6], [0.66, 0.3, 0.72, 0.64], [-0.62, 0.35, 0.72, 0.66], [0.6, 0.2, -0.75, 0.64], [-0.6, 0.4, -0.7, 0.62],
].map(([x, y, z, h]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, h]; });
const rock = FACES.reduce((f, [a, b, c, h]) => meet(f, (x, y, z) => x * a + (y - CENTRE[1]) * b + z * c - h, 0.07), ball(CENTRE, 0.8));
const brow = box([0, 1.12, 0.52], [0.42, 0.07, 0.12], 0.06, [14, 0, 0]);
const body = blend(0.08, cut(rock, ball([0.6, 0.5, 0.46], 0.14), 0.05), brow);
const horns = blend(0.05,
  horn(1, [[0.42, 1.36, 0.02, 0.15], [0.66, 1.6, 0.0, 0.11], [0.7, 1.9, -0.06, 0.06], [0.58, 2.08, -0.1, 0.015]]),
  horn(-1, [[0.42, 1.36, 0.02, 0.15], [0.66, 1.6, 0.0, 0.11], [0.7, 1.9, -0.06, 0.06], [0.58, 2.08, -0.1, 0.015]]));
const shoulderSpikes = blend(0.04,
  spike([0.62, 1.0, -0.05], [0.88, 1.26, -0.12], 0.1), spike([0.5, 1.1, -0.2], [0.66, 1.42, -0.32], 0.09),
  spike([-0.62, 1.0, -0.05], [-0.88, 1.26, -0.12], 0.1), spike([-0.5, 1.1, -0.2], [-0.66, 1.42, -0.32], 0.09));

export default {
  id: "krag", name: "Krag", kind: "LAVA METEOR", kin: "champion", size: 1.42, top: 2.1, height: 1.9, centre: CENTRE, radius: 0.66,
  pal: ["#4b4157", "#ff6a1a", "#33293f", "#ffb63a"],
  feel: { k: 360, c: 15, stride: 7, lean: 0.06, waddle: 0.22, bounce: 0.5 },
  hand: L.hand, bones: L.bones,
  parts: [
    { name: "body", pal: 0, gloss: 0.3, ground: true, cell: 0.036, shape: body },
    { name: "horns", pal: 2, gloss: 0.6, cell: 0.03, shape: horns },
    { name: "spikes", pal: 2, gloss: 0.5, cell: 0.032, shape: shoulderSpikes },
    ...L.parts,
  ],
  paint: [ // the cracks are full of lava
    { on: "body", ground: true, pal: 1, glow: 1, mirror: false, front: false, glsl: "abs(q.x-.42+abs(fract(q.y*2.4)-.5)*.34)/.045+step(q.z,-.1)*9.+step(1.05,q.y)*9.+step(q.y,.36)*9." },
    { on: "body", ground: true, pal: 1, glow: 1, mirror: false, front: false, glsl: "abs(q.y-.56+abs(fract(q.x*2.2+.2)-.5)*.36)/.05+step(q.z,-.3)*9.+step(-.05,q.x)*9." },
    { on: "body", ground: true, pal: 3, glow: 1, mirror: false, front: false, glsl: "abs(q.x+.52+abs(fract(q.y*3.)-.5)*.3)/.04+step(q.z,-.2)*9.+step(.95,q.y)*9.+step(q.y,.5)*9." },
    { on: "horns", pal: 1, glow: 0.8, soft: 0.6, front: false, glsl: "(q.y-1.3)/.18" },
  ],
  eyes: { at: [0.2, 0.98, 0.6], size: [0.13, 0.1, 0.08], turn: [-6, 14, 0], white: "#ffd23a", glow: 0.9, pupil: "#7a1600", pupilSize: 0.4, lidPal: 0, lids: 0.28, slant: 0.9 },
  mouth: { on: ["body"], at: [0.03, 0.66], width: 0.26, smile: -0.06, open: 0.2, rest: 0.55, teeth: 1, tooth: 0.06, inside: "#2a0a04", minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["GUARDS: the first island", "HITS: like a falling rock", "WEAK SPOT: cold water"],
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
};
