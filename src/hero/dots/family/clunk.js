import { ball, cut, meet } from "../sdf.js";
import { limbs } from "../limbs.js";

// Clunk: a big slow rock that fell from the sky. Warm inside.
const CENTRE = [0, 0.8, 0];
const L = limbs({ hip: [0.27, 0.32], shoulder: [0.52, 0.72, 0.06], hand: [0.86, 0.58, 0.16], thick: 1.18, foot: 1.2 });
const FACES = [
  [0, 1, 0.12, 0.6], [0.72, 0.68, 0.2, 0.6], [-0.75, 0.6, 0.1, 0.64], [1, 0.08, -0.05, 0.6], [-1, -0.02, 0.1, 0.62], [0.05, 0.12, 1, 0.5], [0.1, 0.2, -1, 0.5],
  [0.7, -0.7, 0.15, 0.6], [-0.68, -0.72, 0.1, 0.6], [0, -1, 0, 0.56], [0.66, 0.3, 0.72, 0.58], [-0.62, 0.35, 0.72, 0.6], [0.6, 0.2, -0.75, 0.58], [-0.6, 0.4, -0.7, 0.56], [0.05, -0.62, 0.78, 0.56], [-0.05, 0.75, -0.68, 0.56],
].map(([x, y, z, h]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, h]; });
const rock = FACES.reduce((f, [a, b, c, h]) => meet(f, (x, y, z) => x * a + (y - CENTRE[1]) * b + z * c - h, 0.07), ball(CENTRE, 0.72));
const dented = cut(cut(rock, ball([-0.52, 1.24, 0.26], 0.17), 0.05), ball([0.62, 0.52, 0.36], 0.13), 0.05);

export default {
  id: "clunk", name: "Clunk", kind: "METEOR", kin: "rocky", size: 1.18, top: 1.42, height: 1.9, centre: CENTRE, radius: 0.6,
  pal: ["#38bd74", "#ecff5e", "#279a5b"],
  feel: { k: 330, c: 13, stride: 8, lean: 0.07, waddle: 0.2, bounce: 0.6 },
  hand: L.hand, bones: L.bones,
  parts: [{ name: "body", pal: 0, gloss: 0.3, ground: true, cell: 0.036, shape: dented }, ...L.parts],
  paint: [ // the cracks glow
    { on: "body", ground: true, pal: 1, glow: 0.9, mirror: false, front: false, glsl: "abs(q.x-.5+abs(fract(q.y*2.6)-.5)*.3)/.04+step(q.z,-.1)*9.+step(1.2,q.y)*9.+step(q.y,.42)*9." },
    { on: "body", ground: true, pal: 1, glow: 0.9, mirror: false, front: false, glsl: "abs(q.y-.6+abs(fract(q.x*2.4+.2)-.5)*.34)/.05+step(q.z,-.3)*9.+step(-.1,q.x)*9." },
  ],
  eyes: { at: [0.19, 0.97, 0.5], size: [0.15, 0.15, 0.09], odd: [1.12, 0.82], turn: [-6, 10, 0], lidPal: 2, lids: 0.34, slant: 0.4 },
  mouth: { on: ["body"], at: [0.04, 0.68], width: 0.2, smile: -0.03, open: 0.14, rest: 0.6, teeth: 2, minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["LIKES: soft landings", "HIDES FROM: windows", "HABIT: says sorry to floors"],
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
  earn: { kind: "free" },
};
