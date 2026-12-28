import gulp4 from "./gulp4.js";

// LIGHTS OUT! Dark Gulp, the boss of chapter 1 (the ten-chapter story plan, 2026-12-27): not Gulp at all, but a copy that
// something made of him. Gulp's form 4 in black, with the cold blue grin of the intro film where his cream grin is: the
// colour of Hush and of every copy he makes. Same shape, rig, hit box and moves as gulp4, so only the look changes; the
// player's own form 4 stays COSMIC, so boss and hero never share a name.
const BLUE = "#7fd0ff", INK = "#07060f", NIGHT = "#141127";
const recolour = (p) => {
  if (p.sign) return { ...p, color: BLUE, glow: 1 }; // the grin
  if (p.on === "body" && p.color === "#e27dff") return { ...p, color: "#2a3f8f", glow: 0.35 }; // the galaxy swirl, nearly out
  if (p.on === "body" && p.color === "#8fe3ff") return { ...p, color: BLUE, glow: 0.6 };
  if (p.on === "body" && p.color === "#ffffff") return { ...p, color: "#6f86c8", glow: 0.4 }; // the belly stars, dim
  if (p.on === "body") return { ...p, color: INK };
  return { ...p, color: "#2b3350", glow: 0 }; // the boots
};
const dull = (part) => {
  if (part.name === "body") return { ...part, gloss: 0.25 };
  if (part.name === "sparkle" || part.name.startsWith("orbit")) return { ...part, color: "#3d5fa8", glow: 0.5 }; // the orbits, cold
  return part;
};

export default {
  ...gulp4,
  id: "gulpdark", base: "gulp", form: 4, name: "Dark Gulp", kind: "DARK", foeName: "DARK GULP",
  pal: [INK, NIGHT, "#1d1838", BLUE],
  parts: gulp4.parts.map(dull),
  paint: gulp4.paint.map(recolour),
  eyes: { ...gulp4.eyes, white: BLUE, glow: 1 },
  bio: ["WANTS: to be you", "SAYS: nothing, it only smiles", "ALWAYS: one step behind you"],
  haunt: { tint: BLUE, says: "GULP'S GRIN, IN THE WRONG COLOUR" }, // in the dark: Gulp's face, but cold blue (haunt.js)
};
