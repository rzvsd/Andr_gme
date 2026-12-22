import { ball, blend, box, cut, disc, grow, join, limb, meet, ring } from "./sdf.js";

// How a weapon looks in a hand of the Dot family: big soft toys, each with the colour of its shots and its pad
// (towerData.js), so it reads in the dark. The barrel points along +x, the grip is at 0, 0, 0. What a weapon does is in src/tower (towerData.js,
// mapArms.js, levelArms.js); the ids here are the ids there. The order is part of the baked mesh: only add at the end.

const DARK = "#3b4070", STEEL = "#cfd6ee", WHITE = "#ffffff", HOLE = "#15122b";
const tube = (x0, x1, r, r1 = r, y = 0.1) => limb([x0, y, 0], [x1, y, 0], r, r1);
const plate = (x, r, h, y = 0.1) => disc([x, y, 0], r, h, Math.min(0.03, h * 0.9), [0, 0, 90]); // a round plate across the barrel
const grip = limb([0, 0.05, 0], [-0.05, -0.1, 0], 0.062);
const fine = 0.022;

const LIST = {
  base: [
    { color: "#ffd23f", gloss: 0.9, shape: blend(0.05, box([0.12, 0.13, 0], [0.24, 0.1, 0.09], 0.07), grip) },
    { color: "#2ee6a8", gloss: 0.9, cell: fine, shape: join(limb([0.34, 0.14, 0], [0.5, 0.14, 0], 0.075), plate(0.54, 0.115, 0.04, 0.14)) },
    { color: HOLE, cell: 0.014, shape: plate(0.572, 0.062, 0.016, 0.14) },
    { color: "#ff5c9a", gloss: 1, cell: fine, shape: disc([0.08, 0.245, 0], 0.075, 0.07, 0.05) },
  ],
  quiet: [ // WHISPER: small, with a long soft silencer
    { color: DARK, gloss: 0.7, shape: blend(0.04, box([0.08, 0.1, 0], [0.18, 0.07, 0.06], 0.05), grip) },
    { color: "#4fd1c0", gloss: 0.5, cell: fine, shape: tube(0.3, 0.68, 0.095) },
    { color: "#c9fff4", gloss: 0.6, cell: fine, shape: join(plate(0.38, 0.106, 0.02), plate(0.5, 0.106, 0.02), plate(0.62, 0.106, 0.02)) },
    { color: HOLE, cell: 0.014, shape: plate(0.772, 0.045, 0.012) },
  ],
  wide: [ // BOOMER: two fat barrels that open like a trumpet
    { color: "#ff7a2f", gloss: 0.8, shape: blend(0.05, box([0.02, 0.1, 0], [0.17, 0.1, 0.1], 0.07), grip) },
    { color: STEEL, gloss: 1, cell: fine, shape: join(limb([0.12, 0.19, 0], [0.5, 0.21, 0], 0.075, 0.12), limb([0.12, 0.03, 0], [0.5, 0.0, 0], 0.075, 0.12)) },
    { color: HOLE, cell: 0.016, shape: join(plate(0.6, 0.082, 0.02, 0.215), plate(0.6, 0.082, 0.02, -0.005)) },
    { color: "#ffd23f", gloss: 0.8, cell: fine, shape: box([0.24, 0.105, 0], [0.045, 0.2, 0.11], 0.03) },
  ],
  bouncer: [ // a launcher with a rubber ball in its mouth
    { color: "#93d83e", gloss: 0.8, shape: blend(0.05, tube(-0.06, 0.28, 0.12), grip) },
    { color: DARK, gloss: 0.6, cell: fine, shape: ring([0.42, 0.1, 0], 0.13, 0.045, [0, 0, 90]) },
    { color: "#fff04a", gloss: 1, glow: 0.35, cell: fine, shape: ball([0.45, 0.1, 0], 0.125) },
  ],
  twin: [ // two little blasters side by side
    { color: "#ff8ad8", gloss: 0.9, shape: join(box([0.14, 0.22, 0.03], [0.22, 0.065, 0.06], 0.05), box([0.14, 0.0, 0.03], [0.22, 0.065, 0.06], 0.05), box([0, 0.1, 0], [0.06, 0.16, 0.05], 0.04)) },
    { color: WHITE, gloss: 0.9, cell: fine, shape: join(tube(0.36, 0.5, 0.05, 0.05, 0.22), tube(0.36, 0.5, 0.05, 0.05, 0)) },
    { color: HOLE, cell: 0.013, shape: join(plate(0.548, 0.032, 0.012, 0.22), plate(0.548, 0.032, 0.012, 0)) },
  ],
  flare: [ // a short fat signal gun
    { color: "#ffcb2e", gloss: 0.8, shape: blend(0.05, tube(-0.02, 0.24, 0.12), grip) },
    { color: "#ff6a2f", gloss: 0.8, cell: fine, shape: limb([0.3, 0.1, 0], [0.42, 0.1, 0], 0.13, 0.17) },
    { color: "#fff27a", glow: 1, cell: 0.018, shape: plate(0.57, 0.11, 0.03) },
  ],
  popper: [ // a party popper
    { color: "#ff5cc0", gloss: 0.8, shape: limb([0.0, 0.08, 0], [0.42, 0.14, 0], 0.05, 0.17) },
    { color: "#ffe95c", gloss: 0.7, cell: fine, shape: meet(grow(limb([0.0, 0.08, 0], [0.42, 0.14, 0], 0.05, 0.17), 0.01), (x) => Math.abs(((x + 0.05) % 0.18) - 0.09) - 0.035, 0.01) },
    { color: "#3ddcff", glow: 0.3, gloss: 0.8, cell: 0.018, shape: join(ball([0.6, 0.2, 0.05], 0.05), ball([0.58, 0.06, 0.1], 0.045), ball([0.63, 0.12, -0.07], 0.045)) },
    { color: "#ffe95c", glow: 0.3, gloss: 0.8, cell: 0.018, shape: join(ball([0.66, 0.28, -0.02], 0.04), ball([0.68, 0.06, 0.02], 0.04)) },
  ],
  punch: [ // a boxing glove on a spring
    { color: "#93d83e", gloss: 0.6, shape: blend(0.04, box([0.02, 0.1, 0], [0.11, 0.09, 0.08], 0.05), grip) },
    { color: STEEL, gloss: 1, cell: 0.018, shape: join(...[0.15, 0.21, 0.27, 0.33].map((x) => ring([x, 0.1, 0], 0.07, 0.02, [0, 0, 80]))) },
    { color: "#ff2f3f", gloss: 0.9, shape: blend(0.06, ball([0.54, 0.12, 0], 0.175), ball([0.5, 0.24, 0.08], 0.08), limb([0.4, 0.1, 0], [0.44, 0.1, 0], 0.11)) },
    { color: WHITE, gloss: 0.6, cell: fine, shape: plate(0.38, 0.13, 0.03) },
  ],
  trap: [ // SNARE: a round snapper with teeth
    { color: "#a57bff", gloss: 0.8, shape: cut(disc([0.2, 0.1, 0], 0.24, 0.05, 0.04, [90, 0, 0]), disc([0.2, 0.1, 0.05], 0.13, 0.04, 0.03, [90, 0, 0]), 0.02) },
    { color: WHITE, gloss: 0.7, cell: 0.018, shape: join(...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const [c, s] = [Math.cos(a), Math.sin(a)]; return limb([0.2 + c * 0.22, 0.1 + s * 0.22, 0], [0.2 + c * 0.33, 0.1 + s * 0.33, 0], 0.05, 0.012); })) },
    { color: "#ff3b47", glow: 0.7, gloss: 1, cell: 0.018, shape: ball([0.2, 0.1, 0.05], 0.07) },
  ],
  lance: [ // one long needle of light
    { color: DARK, gloss: 0.8, shape: blend(0.05, box([0.02, 0.1, 0], [0.2, 0.08, 0.07], 0.05), grip) },
    { color: "#c6fbff", glow: 0.8, gloss: 1, cell: 0.018, shape: limb([0.2, 0.1, 0], [0.92, 0.1, 0], 0.05, 0.016) },
    { color: "#ff8ad8", gloss: 0.9, cell: fine, shape: join(plate(0.24, 0.12, 0.025), plate(0.36, 0.09, 0.022), plate(0.47, 0.07, 0.02)) },
  ],
  plumb: [ // a water pump
    { color: "#93d83e", gloss: 0.9, shape: blend(0.05, tube(-0.05, 0.4, 0.085), grip) },
    { color: "#8fe3ff", gloss: 1, glow: 0.2, shape: ball([0.08, 0.31, 0], 0.15) },
    { color: "#ffd23f", gloss: 0.9, cell: fine, shape: join(plate(0.46, 0.1, 0.04), plate(0.08, 0.075, 0.02), box([0.27, -0.03, 0], [0.09, 0.04, 0.05], 0.03)) },
    { color: HOLE, cell: 0.014, shape: plate(0.505, 0.05, 0.012) },
  ],
  firefly: [ // a lantern full of light
    { color: DARK, gloss: 0.7, shape: blend(0.03, box([0.0, 0.1, 0], [0.12, 0.05, 0.05], 0.04), grip) },
    { color: "#d8ff5a", glow: 1, gloss: 1, shape: ball([0.32, 0.1, 0], 0.15) },
    { color: "#ff8ad8", gloss: 0.7, cell: fine, shape: join(plate(0.16, 0.12, 0.03), plate(0.48, 0.09, 0.03), ring([0.32, 0.1, 0], 0.158, 0.02, [0, 0, 0]), ring([0.32, 0.1, 0], 0.158, 0.02, [90, 0, 0])) },
  ],
};

export const ARM_IDS = Object.freeze(Object.keys(LIST));
export const ARMS_DEF = {
  id: "arms", centre: [0, 0, 0],
  parts: ARM_IDS.flatMap((id, i) => LIST[id].map((p, j) => ({ cell: 0.028, gloss: 0.4, ...p, name: `${id}${j}`, only: i + 1, arm: id }))),
};
