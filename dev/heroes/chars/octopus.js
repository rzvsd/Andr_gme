import { egg, blend, tube } from "../sdf.js";

const YELLOW = "#ffd338", AMBER = "#ff9d2e", BLUE = "#2467ff";
// a curly leg that leaves the body at angle `a` (degrees, 0 = front)
const leg = (a, len = 1) => {
  const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180);
  const P = (r, y, w) => [s * r * len, y, c * r * len, w];
  return tube([P(0.16, 0.76, 0.24), P(0.32, 0.44, 0.2), P(0.5, 0.17, 0.155), P(0.7, 0.115, 0.115), P(0.82, 0.22, 0.085), P(0.76, 0.31, 0.065)]);
};
const LEGS = { legL: 40, legR: -52, t1: 118, t2: -140 };
const bone = (a) => { const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180); return { pivot: [s * 0.22, 0.66, c * 0.22], tip: [s * 0.8, 0.14, c * 0.8], k: 140, c: 7, loose: 0.4, curl: 1.3 }; };
const HEAD = [[0, 1.3, -0.04], [0.63, 0.6, 0.6]];
// a blue ring on the head, `az` degrees around from the front and `el` up
const ring = (az, el, R = 0.1) => {
  const A = (az * Math.PI) / 180, E = (el * Math.PI) / 180, n = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)], at = HEAD[0].map((v, i) => (v + n[i] * HEAD[1][i]).toFixed(3));
  return { on: "head", glsl: `abs(length(q-vec3(${at}))-${R.toFixed(3)})/.032`, color: BLUE, front: false };
};

export default {
  id: "octopus", name: "Noodle", what: "Octopus",
  family: "shark, crab, turtle, pufferfish, seahorse",
  height: 1.9, gait: "walk",
  feel: { k: 140, c: 5.6, stride: 9, lean: 0.12, waddle: 0.09, bounce: 1.2 },
  bones: {
    ...Object.fromEntries(Object.entries(LEGS).map(([n, a]) => [n, bone(a)])),
    armR: { pivot: [-0.38, 0.74, 0.18], tip: [-0.56, 0.5, 0.7], stiff: 0.6, limb: true },
    armL: { pivot: [0.4, 0.8, 0.14], tip: [0.95, 0.98, 0.2], k: 110, c: 6, loose: 0.35, curl: 1.2 },
  },
  parts: [
    { name: "head", color: YELLOW, color2: "#ffbf2f", fade: [0.6, 1.4], gloss: 0.7, shape: blend(0.28, egg(...HEAD), egg([0, 0.84, 0.0], [0.46, 0.3, 0.44])) },
    ...Object.entries(LEGS).map(([n, a]) => ({ name: n, color: "#ffc531", color2: AMBER, fade: [0.08, 0.5], gloss: 0.7, bone: n, shape: leg(a) })),
    { name: "armL", color: "#ffc531", gloss: 0.7, bone: "armL", shape: tube([[0.3, 0.78, 0.1, 0.2], [0.6, 0.74, 0.16, 0.15], [0.86, 0.92, 0.2, 0.115], [0.9, 1.14, 0.2, 0.085], [0.78, 1.2, 0.2, 0.065]]) },
    { name: "armR", color: "#ffc531", gloss: 0.7, bone: "armR", shape: tube([[-0.3, 0.76, 0.14, 0.2], [-0.54, 0.52, 0.32, 0.15], [-0.58, 0.45, 0.6, 0.12], [-0.46, 0.51, 0.7, 0.085]]) },
  ],
  paint: [
    ...[[22, 50, 0.11], [-40, 60, 0.14], [-80, 30, 0.12], [88, 26, 0.12], [150, 56, 0.13], [-140, 40, 0.12], [172, 8, 0.12], [-106, -8, 0.085], [112, -10, 0.085]].map((r) => ring(...r)),
    ...[[0.62, 0.86, 0.29, 0.05], [0.77, 0.96, 0.3, 0.045], [0.82, 1.1, 0.28, 0.035]].map(([x, y, z, r]) => ({ on: "armL", oval: [x, y, z], size: [r, r, 0.1], color: "#fff1c2", mirror: false })),
  ],
  eyes: { at: [0.27, 1.26, 0.45], size: [0.2, 0.22, 0.14], turn: [-2, 26, 0], pupilSize: 0.6, lid: YELLOW, lids: [0.3, 0.06], slant: 0.14, odd: [1.08, 0.96] },
  mouth: { on: ["head"], at: [0.05, 1.08], width: 0.17, smile: 0.055, open: 0.22, rest: 0.3, line: 0.022, ink: "#8a3b14", inside: "#7a1f35", minZ: 0.1 },
  hand: { at: [-0.52, 0.55, 0.68], bone: "armR", size: 1 },
  pose({ s, B, t, phase, run, add, act }) {
    for (const [i, n] of ["legL", "t1", "t2", "legR"].entries()) {
      add(n, Math.sin(t * 2.2 + i * 1.3) * 0.08, 0, Math.cos(t * 1.9 + i * 1.7) * 0.08);
      if (n[0] === "t") add(n, Math.sin(phase + i * 1.4) * 0.5 * run, 0, 0);
      if (s.air) B[n].toScale = 0.92;
    }
    if (act === "idle") add("armL", 0, 0, Math.sin(t * 5) * 0.26);
  },
};
