import gulp1 from "./gulp1.js";
import gulp4 from "./gulp4.js";
import nap1 from "./nap1.js";
import nap4 from "./nap4.js";
import dot1 from "./dot1.js";
import dot4 from "./dot4.js";

// LIGHTS OUT! mockup looks (branch codex, docs/lights-out): forms 1 (Baby) and 4 (Cosmic) of Gulp, Nap and Dot, drawn by
// the game's own renderer. Mockup only: not in ROSTER, never a bot, never in a save. Shown with ?fighters=gulp1,nap4
// on the dev server and on the private mockup page.
export const LO_LOOKS = [gulp1, gulp4, nap1, nap4, dot1, dot4];
export const loLook = (id) => LO_LOOKS.find((d) => d.id === id) ?? null;

// The worlds the mockups wear. Dot's Cosmic form is the village; the others wear nothing.
export const LO_WORLDS = {
  dot4: { colour: "default", design: 0, things: [
    { id: "light", size: 3, down: 0, round: 0 }, { id: "house", size: 2, down: 9, round: 14 }, { id: "mill", size: 2, down: 10, round: 50 },
    { id: "tree", size: 2, down: 15, round: 60 }, { id: "shroom", size: 1, down: 16, round: 26 }, { id: "moon", size: 2, down: 0, round: 30 },
  ] },
};
