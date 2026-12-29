import hush1 from "./hush1.js";
import { ball, join } from "../sdf.js";

// LIGHTS OUT! Cosmic Hush, the first morning: the sky before sunrise. Night blue above, and a glow of orange and rose rises
// from his feet; stars on his back; six small lights, one from each family, stay close to him because they want to.
const LIGHTS = ["#b48cff", "#f3ead6", "#ff9a4a", "#7fd8ff", "#9be36a", "#ffd23f"];
const spot = (i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return [Math.cos(a) * 0.86, 0.5 + 0.09 * Math.sin(a * 2), Math.sin(a) * 0.86]; };
const STARS = [[-0.3, 1.5, 0.3, 0.03], [0.3, 1.52, 0.28, 0.025], [0.44, 1.2, 0.3, 0.03], [-0.46, 1.1, 0.26, 0.025], [0.1, 1.6, 0.2, 0.02], [-0.42, 0.84, 0.34, 0.02], [0.4, 0.86, 0.36, 0.022]];

export default {
  ...hush1,
  id: "hush4", form: 4, kind: "COSMIC", foeName: "COSMIC HUSH", size: 1.2, haunt: { tint: "#ffc88a", lights: true, says: "SIX LITTLE LIGHTS AROUND A SMILE" },
  pal: ["#23285f", "#ff9d6a", "#1a1c46", "#ffe0b0"],
  bones: { ...hush1.bones, orbit: { pivot: [0, 0.5, 0], tip: [0, 1, 0], k: 40, c: 3, loose: 0.4 } },
  parts: [
    ...hush1.parts,
    ...LIGHTS.map((color, i) => ({ name: `light${i}`, color, gloss: 0.4, glow: 1, cell: 0.02, noShade: true, bone: "orbit", weight: () => 1, shape: join(ball(spot(i), 0.075)) })),
  ],
  paint: [
    { on: "body", color: "#ff7a4a", glow: 0.45, soft: 1, alpha: 0.9, mirror: false, glsl: "max(0.,(q.y-.1)/.62)" },
    { on: "body", color: "#ff5f8f", glow: 0.3, soft: 1, alpha: 0.45, mirror: false, glsl: "abs(q.y-.62)/.26" },
    ...STARS.map(([x, y, z, r]) => ({ on: "body", color: "#ffffff", glow: 1, mirror: false, glsl: `length(q-vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}))/${(r + 0.02).toFixed(3)}` })),
    ...hush1.paint,
  ],
  pose({ B, t, s, act }) {
    B.wisps.toScale = act === "out" ? 0.5 : 1 + 0.08 * Math.sin(t * 2.4) + s.kick * 0.2;
    B.orbit.toRot = [0, 0.5 * Math.sin(t * 0.5), 0.05 * Math.sin(t * 0.9)];
  },
  bio: ["IS: the first morning", "CARRIES: a light of each family", "SMILES: because he wants to"],
};
