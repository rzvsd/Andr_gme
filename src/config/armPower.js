// The levels of a kept weapon (T-421): what a level costs and how hard its shots hit. Pure numbers, so that the save, the
// ladder and the model player can all read them. Which weapons the player has and uses: config/armoury.js.
import { WEAPONS } from "../tower/towerData.js";

// The weapons a player can keep. FLARE, SNARE and PLUMB do not shoot ahead: they stay finds of the map.
export const KEPT_ARMS = Object.freeze(["base", "quiet", "wide", "twin", "bouncer", "popper", "punch", "lance", "firefly"]);

export const ARM_LEVEL_MAX = 999;
const LEVEL_PRICE = 200; // level 2 costs 200, level 3 400 ...: a straight line, as the pay of the islands
const LEVEL_DAMAGE = 0.25; // quarters: exact in binary, so four hits of 1.25 take 5 hearts and leave nothing

export const armPrice = (level) => (level >= ARM_LEVEL_MAX ? null : LEVEL_PRICE * level);
// The hearts one hit of the player takes, with the weapon at this level. A hit of a robot always takes one.
export const armDamage = (level) => 1 + LEVEL_DAMAGE * (level - 1);

const levelIn = (n) => Math.min(ARM_LEVEL_MAX, Math.max(1, Math.floor(Number(n)) || 1));
// The levels in a save: { weapon id: level }, only what was bought.
export function cleanArms(raw) {
  const saved = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return Object.fromEntries(KEPT_ARMS.filter((id) => Object.hasOwn(saved, id)).map((id) => [id, levelIn(saved[id])]).filter(([, n]) => n > 1));
}
export const armName = (id) => WEAPONS[id].name;
