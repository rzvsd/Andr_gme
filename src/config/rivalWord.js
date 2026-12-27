// What the game calls who you fight. Classic fights robots; LIGHTS OUT! fights heroes of its story, so every line that says
// ROBOT says RIVAL there. rivals("TWO ROBOTS") is the line as this edition says it.
import { LIGHTS_OUT } from "./edition.js";

export const rivals = LIGHTS_OUT
  ? (text) => text.replace(/ROBOT/g, "RIVAL").replace(/Robot/g, "Rival").replace(/robot/g, "rival")
  : (text) => text;
