// The superpower of each champion, shaped like the entries of POWERS (src/config/powers.js): a name, a line that says
// what it does, and the one number the POWER upgrade makes better, one value per step. `move` is the power of the Dot
// family it is built on in the match (src/tower/powerMoves.js), always bigger or stronger than the hero's own. `tint`:
// the colour of its light and its parts in the match.
import { COLORS, TINTS } from "../theme/tokens.js";
import { baseOf } from "./dots/lightsout/index.js";
import { rivals } from "../config/rivalWord.js";

export const CHAMPION_POWERS = Object.freeze({
  krag: { name: "LAVA SLAM", line: "JUMPS UP, THEN LAVA HITS ALL AROUND", move: "clunk", tint: "#ff8a3a", gain: { label: "REACH", unit: " M", steps: [5, 6, 7, 8] } },
  bolt: { name: "THUNDER STRIKE", line: rivals("LIGHTNING FLIES OUT AND FINDS ROBOTS"), move: "nova", tint: "#fff27a", gain: { label: "BOLTS", unit: "", steps: [6, 7, 8, 9] } },
  eclipse: { name: "BLACKOUT", line: rivals("YOU SEE ALL, ROBOTS CANNOT SHOOT"), move: "ray", tint: "#ff7a3a", gain: { label: "LASTS", unit: " S", steps: [3, 3.5, 4, 4.5] } },
  crater: { name: "LANCE CHARGE", line: rivals("RUSHES THROUGH SHOTS, HITS ROBOTS"), move: "zip", tint: "#8ff6ff", gain: { label: "RUSHES", unit: " M", steps: [8, 9.5, 11, 12.5] } },
  frost: { name: "DEEP FREEZE", line: rivals("ROBOTS NEAR YOU FREEZE SOLID"), move: "nap", tint: "#bff4ff", gain: { label: "FREEZE", unit: " S", steps: [3, 3.5, 4, 4.5] } },
  viper: { name: "TAIL WHIP", line: "THE TAIL HITS AND COMES BACK", move: "hoop", tint: "#c8ff3a", gain: { label: "REACH", unit: " M", steps: [10, 12, 14, 16] } },
  maw: { name: "GREAT MAW", line: rivals("PULLS ROBOTS IN AND EATS SHOTS"), move: "gulp", tint: "#ff6ae0", gain: { label: "LASTS", unit: " S", steps: [2.5, 3, 3.5, 4] } },
  zorg: { name: "FORCE FIELD", line: "A FIELD STOPS EVERY SHOT", move: "dot", tint: "#9cff7a", gain: { label: "LASTS", unit: " S", steps: [2.5, 2.9, 3.3, 3.7] } },
});
export const championPower = (id) => CHAMPION_POWERS[String(id ?? "").split("-")[0]] ?? null;
// The colour of a hero's light: the family's own (TINTS), a champion's (its power's tint), else plain text colour.
// A LIGHTS OUT! form ("gulp4") has the tint of its hero.
export const heroTint = (id) => TINTS[baseOf(id)] ?? championPower(id)?.tint ?? COLORS.text;
