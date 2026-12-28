import hush from "./hushdark.js";
import { ball } from "../sdf.js";

// LIGHTS OUT! Hush, free (joins when level 110 is won, never bought). The chains are gone, he is smaller than he looked in
// the dark, a night blue instead of black, his eyes are open wide, and the smile he once practised alone is soft now. The
// golden spark in his chest burns brighter: he gave a piece of it to a friend, and it came back.
const without = (names) => hush.parts.filter((p) => !names.includes(p.name));

export default {
  ...hush,
  id: "hush1", base: "hush", form: 1, kind: "FREE", foeName: "HUSH", kin: "shiny", size: 1.12, haunt: { tint: "#7fd0ff", says: "A SOFT BLUE SMILE" },
  pal: ["#2a2a5e", "#4a4c94", "#1d1d44", "#9adcff"],
  bones: { wisps: hush.bones.wisps, ...Object.fromEntries(Object.entries(hush.bones).filter(([k]) => k !== "wisps" && k !== "chainA")) },
  parts: [
    ...without(["chains", "spark"]),
    { name: "spark", color: "#ffd24a", gloss: 0.6, glow: 1, cell: 0.02, noShade: true, shape: ball([0, 0.66, 0.4], 0.1) },
  ],
  paint: [
    { on: "body", color: "#9adcff", glow: 0.9, gloss: 0.6, mirror: false, sign: true, glsl: "max(length((q.xy-vec2(0.,1.08))/vec2(.3,.24)),2.-length((q.xy-vec2(0.,1.2))/vec2(.4,.27)))" },
    { on: "body", color: "#ffb52a", glow: 0.7, soft: 0.8, alpha: 0.6, mirror: false, glsl: "length(q.xy-vec2(0.,.66))/.24" },
  ],
  eyes: { at: [0.19, 1.27, 0.47], size: [0.11, 0.13, 0.06], turn: [-8, 16, 0], white: "#ffffff", glow: 0.6, pupil: "#1a1a3c", pupilSize: 0.55, lidPal: 0, lids: 0.05, slant: -0.12 },
  pose({ B, t, s, act }) {
    B.wisps.toScale = act === "out" ? 0.5 : 1 + 0.06 * Math.sin(t * 2.4) + s.kick * 0.2;
  },
  bio: ["HAS: friends", "LEARNS: how to wave back", "LIKES: the sunrise, every day"],
};
