// The weapons a player keeps (T-421). The owner, 2026-12-26: yes to shots that take more than one heart and to weapons the
// player keeps and upgrades. A weapon the ladder has shown is the player's for good. The one in use fills up with every
// clip, and its level says how many hearts each hit of the player takes. Robots have none: they use what lies on the map.
import { armsKnown } from "./levels.js";
import { KEPT_ARMS, armDamage, armPrice } from "./armPower.js";
import { FAIR_SHARE } from "./powers.js";

const beaten = (progress) => progress?.levels?.length ?? 0;

// The BLASTER, then the weapons in the order the ladder gives them. The first ones come with the first level beaten.
export const ownedArms = (progress) => ["base", ...armsKnown(beaten(progress) + 1)];

// The level whose win brings a weapon.
const opens = new Map();
export function armOpensAt(id) {
  if (!opens.has(id)) {
    let n = 1;
    while (!armsKnown(n + 1).includes(id)) n += 1;
    opens.set(id, n);
  }
  return opens.get(id);
}

// The weapon in use: the one the player chose, else the newest. On island 1 the BLASTER, unless the player chose
// another (T-462: a newest weapon in hand from level 3 let random tapping win the tour; the island's levels still put
// their new weapons in hand as pickups).
export const TOUR_LEVELS = 10;
export function armInUse(progress) {
  const owned = ownedArms(progress);
  if (owned.includes(progress?.arm)) return progress.arm;
  return beaten(progress) < TOUR_LEVELS ? "base" : owned.at(-1);
}

// The level of a weapon: the bought one, or a fair start near the best other weapon, as a new hero has (powers.js).
export function armLevel(progress, id) {
  const levels = progress?.arms ?? {};
  const best = Math.max(1, ...KEPT_ARMS.filter((other) => other !== id).map((other) => levels[other] ?? 1));
  return Math.max(levels[id] ?? 1, 1 + Math.floor(FAIR_SHARE * (best - 1)));
}

export const chooseArm = (progress, id) => (ownedArms(progress).includes(id) ? { ...progress, arm: id } : progress);

// Buys the next level of a weapon, which is then the one in use. The same state when the coins are too few.
export function buyArm(progress, id) {
  const level = armLevel(progress, id);
  const price = armPrice(level);
  if (price === null || price > progress.coins || !ownedArms(progress).includes(id)) return progress;
  return { ...progress, coins: progress.coins - price, arm: id, arms: { ...progress.arms, [id]: level + 1 } };
}

// What a match is played with: { id, level }. A challenge link carries it (challenge.js).
export function matchArm(progress) {
  const id = armInUse(progress);
  return Object.freeze({ id, level: armLevel(progress, id) });
}
// The same for the world (towerWorld.js): the weapon that fills up, and the hearts a hit takes.
export const armForWorld = (arm) => (arm ? { id: arm.id, damage: armDamage(arm.level) } : null);
