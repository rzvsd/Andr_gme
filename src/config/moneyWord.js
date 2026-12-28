// What the game calls what a match earns. Classic: coins. LIGHTS OUT!: Light, the sparks of the stolen light that every
// fight wins back (the story plan, "Getting stronger"). Only the word and the picture (ui/powerGlyphs.js coinGlyph) change:
// the numbers and the names in the save stay `coins`, so every save goes on as it was.
import { LIGHTS_OUT } from "./edition.js";

export const MONEY = LIGHTS_OUT ? "LIGHT" : "COINS";
// "12 coins", "1 coin"; Light has no plural.
export const moneyOf = (n) => (LIGHTS_OUT ? `${n} Light` : `${n} ${n === 1 ? "coin" : "coins"}`);
