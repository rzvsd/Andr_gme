import { egg, limb, blend, disc, meet, flipX } from "../sdf.js";

const flat = (y0) => (x, y) => y0 - y;
// one square slice on the round patty; three fat drips hang down in front and at the sides
const CHEESE = (() => {
  const drip = (deg, len, r) => { const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return limb([s * 0.68, 0.82, c * 0.68], [s * 0.735, 0.82 - len, c * 0.735], r, r * 0.72); };
  return blend(0.1, disc([0, 0.84, 0], 0.72, 0.04, 0.035), drip(-46, 0.12, 0.09), drip(14, 0.2, 0.1), drip(62, 0.1, 0.085), drip(130, 0.18, 0.1), drip(-130, 0.14, 0.09), drip(180, 0.1, 0.09));
})();
const leg = limb([0.24, 0.42, 0], [0.25, 0.16, 0.01], 0.11, 0.09);
const shoe = blend(0.06, egg([0.26, 0.1, 0.1], [0.16, 0.105, 0.24]), limb([0.26, 0.16, -0.02], [0.26, 0.1, -0.04], 0.11, 0.11));
const arm = (hand) => blend(0.07, ...hand);

export default {
  id: "burger", name: "Patty", what: "Burger",
  family: "pizza, fries, donut, banana, taco",
  height: 1.8, gait: "walk",
  feel: { k: 180, c: 6, stride: 11.5, lean: 0.12, waddle: 0.14, side: 0.6, bounce: 1.1 },
  bones: {
    armR: { pivot: [-0.58, 0.66, 0.16], tip: [-0.64, 0.5, 0.72], stiff: 0.4, limb: true },
    armL: { pivot: [0.6, 0.7, 0.06], tip: [0.98, 0.52, 0.14], stiff: 0.5, limb: true },
    legL: { pivot: [0.24, 0.44, 0], tip: [0.25, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.24, 0.44, 0], tip: [-0.25, 0, 0.05], stiff: 0.6, limb: true },
    bun: { pivot: [0, 1.0, -0.58], tip: [0, 1.4, 0.2], k: 190, c: 6, loose: 0 },
    leaf: { pivot: [0, 0.96, 0], tip: [0.75, 0.9, 0], k: 120, c: 4, loose: 0 },
  },
  parts: [
    { name: "topBun", color: "#f7a540", color2: "#ffcf87", fade: [1.0, 1.18], gloss: 0.7, bone: "bun", weight: () => 1, shape: meet(egg([0, 1.0, 0], [0.71, 0.72, 0.69]), flat(1.03), 0.12) },
    { name: "tooth", color: "#ffffff", gloss: 0.8, bone: "bun", weight: () => 1, cell: 0.022, shape: limb([-0.13, 1.03, 0.55], [-0.13, 0.95, 0.56], 0.062, 0.05) },
    { name: "seeds", color: "#fff6da", gloss: 0.6, bone: "bun", weight: () => 1, cell: 0.018, shape: (() => {
      const a = [[0, 74, 20], [42, 56, -30], [-42, 58, 70], [92, 50, 50], [-92, 50, 0], [140, 54, 40], [-140, 56, 10], [180, 34, 80], [118, 26, 15], [-118, 26, -20], [66, 34, 60], [-68, 34, 0]].map(([az, el, tw]) => {
        const A = (az * Math.PI) / 180, E = (el * Math.PI) / 180, n = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)];
        return egg([n[0] * 0.7, 1.0 + n[1] * 0.71, n[2] * 0.68], [0.045, 0.035, 0.072], [E * 57 * Math.cos(A), az + tw, 0]);
      });
      return (x, y, z) => { let d = 1e9; for (const f of a) d = Math.min(d, f(x, y, z)); return d; };
    })() },
    { name: "maw", color: "#8a1c34", gloss: 0.4, shape: egg([0, 0.96, -0.06], [0.6, 0.16, 0.58]) },
    { name: "leaf", color: "#86e03f", color2: "#4fb02c", fade: [0.84, 1.0], gloss: 0.4, bone: "leaf", weight: (x, y, z) => Math.max(0, Math.hypot(x, z) - 0.5) * 3, cell: 0.036,
      shape: (() => { const d = disc([0, 0, 0], 0.79, 0.05, 0.045); return (x, y, z) => d(x, y - 0.95 - 0.06 * Math.sin(8 * Math.atan2(z, x)) * Math.min(1, Math.hypot(x, z) / 0.7) + 0.05 * Math.hypot(x, z), z) * 0.8; })() },
    { name: "cheese", color: "#ffc91f", gloss: 0.6, cell: 0.034, shape: CHEESE },
    { name: "patty", color: "#9a5630", color2: "#7a4020", fade: [0.6, 0.8], gloss: 0.35, shape: disc([0, 0.7, 0], 0.69, 0.12, 0.11) },
    { name: "lowBun", color: "#ffbe66", color2: "#f0983a", fade: [0.34, 0.58], gloss: 0.5, shape: disc([0, 0.48, 0], 0.65, 0.14, 0.13) },
    { name: "armL", color: "#ef9437", gloss: 0.4, bone: "armL", shape: arm([limb([0.58, 0.72, 0.06], [0.88, 0.56, 0.12], 0.1, 0.09), egg([0.95, 0.52, 0.13], [0.14, 0.13, 0.12]), limb([0.9, 0.6, 0.17], [0.88, 0.69, 0.21], 0.055, 0.05)]) },
    { name: "armR", color: "#ef9437", gloss: 0.4, bone: "armR", shape: arm([limb([-0.58, 0.64, 0.16], [-0.63, 0.44, 0.62], 0.1, 0.09), egg([-0.64, 0.42, 0.7], [0.14, 0.135, 0.15])]) },
    { name: "legL", color: "#ffc677", gloss: 0.4, bone: "legL", shape: leg },
    { name: "legR", color: "#ffc677", gloss: 0.4, bone: "legR", shape: flipX(leg) },
    { name: "shoeL", color: "#2f7bff", gloss: 0.6, bone: "legL", shape: shoe },
    { name: "shoeR", color: "#2f7bff", gloss: 0.6, bone: "legR", shape: flipX(shoe) },
  ],
  paint: [
    { on: "topBun", glsl: "1.+(nr.y+.55)*4.", color: "#8a1c34", front: false }, // the inside of the mouth
    { on: ["shoeL", "shoeR"], glsl: "(p.y-.0)/.055", color: "#ffffff", front: false },
  ],
  eyes: { at: [0.23, 1.33, 0.54], size: [0.175, 0.2, 0.11], turn: [-18, 20, 0], pupilSize: 0.56, lid: "#f7a540", lids: [0.36, 0.1], slant: 0.16, bone: "bun", weight: () => 1 },
  hand: { at: [-0.64, 0.48, 0.74], bone: "armR", size: 1 },
  // the gap between the buns is the mouth
  pose({ s, B, add, act, t }) {
    add("bun", -0.13 - s.open * 0.24 + (act === "win" ? Math.sin(t * 16) * 0.06 : 0) + Math.max(-0.1, Math.min(0.1, -s.sqV * 0.02)), 0, act === "hit" ? Math.sin(t * 30) * 0.12 : 0);
    B.leaf.toMove[1] = Math.max(-0.12, Math.min(0.14, -s.vy * 0.02 + s.sqV * 0.02));
  },
};
