import { ball, blade, blend, box, cut, egg, ring } from "../sdf.js";
import { limbs } from "../limbs.js";
import { spike } from "./kit.js";
import { tube } from "../sdf.js";

// Sir Crater: the moon in iron armour, a knight with a red plume. It never takes off its helmet.
const CENTRE = [0, 0.86, 0], R = 0.56;
const L = limbs({ hip: [0.24, 0.36], shoulder: [0.56, 0.8, 0.06], hand: [0.9, 0.62, 0.2], thick: 1.3 });
const shell = ball([0, 0.9, -0.02], 0.62);
const helmet = blend(0.04,
  cut(cut(shell, box([0, 0.4, 0], [1, 0.44, 1], 0.02), 0.02), box([0, 0.98, 0.7], [0.5, 0.055, 0.4], 0.02), 0.01), // visor slit
  cut(ring([0, 0.9, -0.02], 0.62, 0.045, [0, 0, 90]), box([0, 0.5, 0], [1, 0.5, 1], 0.02), 0.02)); // the ridge over the top
const plume = tube([[0, 1.5, 0.1, 0.07], [0, 1.66, -0.1, 0.12], [0, 1.68, -0.4, 0.14], [0, 1.5, -0.7, 0.11], [0, 1.18, -0.86, 0.05]], 0.04, 8);
const pauldron = (s) => blend(0.03, egg([s * 0.62, 0.98, 0], [0.24, 0.13, 0.22], [0, 0, s * -24]), spike([s * 0.7, 1.06, 0], [s * 0.92, 1.24, -0.02], 0.07));

export default {
  id: "crater", name: "Sir Crater", kind: "IRON MOON", kin: "champion", size: 1.42, top: 2.15, height: 1.9, centre: CENTRE, radius: R,
  pal: ["#c9ccd8", "#e63946", "#454c66", "#7ff3ff"],
  feel: { k: 300, c: 12, stride: 9, lean: 0.08, waddle: 0.14, bounce: 0.7 },
  hand: L.hand, bones: { ...L.bones, plume: { pivot: [0, 1.5, -0.2], tip: [0, 1.9, -0.8], k: 40, c: 4, loose: 0.6, curl: 1.4 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.5, ground: true, shape: ball(CENTRE, R) },
    { name: "helmet", pal: 2, gloss: 1, cell: 0.026, shape: helmet },
    { name: "plume", pal: 1, gloss: 0.3, cell: 0.03, bone: "plume", shape: plume },
    { name: "armour", pal: 2, gloss: 1, cell: 0.03, shape: blend(0.02, pauldron(1), pauldron(-1)) },
    ...L.parts.map((p) => ({ ...p, pal: 2, gloss: 1 })),
  ],
  paint: [ // craters
    { on: "body", ground: true, color: "#9196a8", front: false, mirror: false, glsl: "min(length((q-vec3(.3,.56,.42))/vec3(.09,.07,.3)),min(length((q-vec3(-.28,.48,.44))/vec3(.12,.09,.3)),length((q-vec3(.02,.4,.5))/vec3(.06,.05,.3))))" },
    { on: "helmet", pal: 1, glow: 0.2, front: false, mirror: false, glsl: "abs(q.y-.86)/.025+step(q.z,.2)*9." },
  ],
  eyes: { at: [0.17, 0.98, 0.54], size: [0.12, 0.06, 0.06], turn: [-4, 14, 0], white: "#7ff3ff", glow: 1, pupil: "#0d5f80", pupilSize: 0.3, lidPal: 2, lids: 0.1, slant: 0.7 },
  mouth: { on: ["body"], at: [0.03, 0.66], width: 0.24, smile: -0.02, open: 0.18, rest: 0.55, teeth: 1, tooth: 0.05, inside: "#1a1530", minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["GUARDS: the night islands", "HITS: like a lance", "WEAK SPOT: a rusty knee"],
  sounds: { shot: "clank", hit: "ring", land: "thud", ko: "creak" },
  tellMark: "gem",
};
