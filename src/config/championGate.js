// The champion of an island waits for the upgrades of its island (A-372, T-399). Hearts decide a champion fight, and the
// kit a player brings grows a little with every island, so the hearts of a champion alone cannot tell a player who spent
// the island's coins from one who did not. The gate does: a hero that has not spent at least half of the island's coins
// on upgrades meets its champion with more hearts (SHORT_HEARTS). Spent coins, not steps, are counted, so a hero that
// saved up for HEARTS counts as much as one that bought many cheap steps.
// The coins an island gives come from the same model as stream C's economy (harness/evidence/T-384/economy.md): levels
// 1-9 won once with 2 flames after one loss each, the champion won with 2 flames after 2 losses.

import { CHAMPION_EVERY } from "../hero/dots/world.js";
import { islandCoins, levelCoins, lossCoins } from "./progress.js";
import { UPGRADES, priceAt } from "./powers.js";

// More hearts of a champion that meets a hero short of its island's upgrades: one champion, and each of two.
export const SHORT_HEARTS = Object.freeze([3, 2]);
export const NEED_SHARE = 0.5; // of what the island's coins (levels 1-9) buy, that must be bought

// The coins spent on these upgrade steps ({ power, charge, hearts, speed }).
export function spentOn(steps = {}) {
  let sum = 0;
  for (const u of UPGRADES) {
    const n = Math.max(0, Math.floor(Number(steps[u.id]) || 0));
    for (let s = 0; s < n; s += 1) {
      const price = priceAt(u.id, s);
      if (price === null) break;
      sum += price;
    }
  }
  return sum;
}

// The model player: plays every island as the economy model says and buys the cheapest step whenever it can.
// kits[k]: { arrive, after } of island k + 1 (from 0): the steps when it lands, and after levels 1-9 with their coins.
const kits = [];
function modelKit(island) {
  const steps = { power: 0, charge: 0, hearts: 0, speed: 0 };
  let coins = 0;
  const last = kits.at(-1);
  if (last) {
    Object.assign(steps, last.after.steps);
    coins = last.after.coins + champCoins(kits.length);
  }
  const buy = () => {
    for (;;) {
      let best = null;
      for (const u of UPGRADES) {
        const price = priceAt(u.id, steps[u.id]);
        if (price !== null && price <= coins && (!best || price < best.price)) best = { id: u.id, price };
      }
      if (!best) return;
      coins -= best.price;
      steps[best.id] += 1;
    }
  };
  for (let k = kits.length; k < island; k += 1) {
    buy();
    const arrive = { steps: { ...steps }, coins };
    coins += islandCoins(k);
    buy();
    kits.push(Object.freeze({ arrive, after: { steps: { ...steps }, coins } }));
    coins += champCoins(k + 1);
  }
  return kits[island - 1];
}
// The coins of the champion of island k (from 1), won with 2 flames after 2 losses.
const champCoins = (k) => levelCoins(k * CHAMPION_EVERY, 2) + 2 * lossCoins(k * CHAMPION_EVERY);

// The steps of the model player at the champion of island (from 1): when it lands there (after false), or after the
// island's levels 1-9 with their coins spent (after true). The automatic matches of A-372 play with these.
export const modelSteps = (island, after) => ({ ...modelKit(island)[after ? "after" : "arrive"].steps });

// The coins a hero must have spent to meet the champion of island (from 1) as it is: half way from what the model
// player has spent when it lands on the island to what it has spent after the island's levels.
export function championNeed(island) {
  const { arrive, after } = modelKit(island);
  return Math.round(spentOn(arrive.steps) + (spentOn(after.steps) - spentOn(arrive.steps)) * NEED_SHARE);
}

// The level as a hero with these steps meets it: a champion it is short for has SHORT_HEARTS more hearts, and says so
// (short: the coins still to spend, extra: the hearts it has more). Any other level is the level.
export function gatedChampion(level, steps) {
  if (level?.kind !== "champion") return level;
  const island = Math.round(level.n / CHAMPION_EVERY);
  const missing = championNeed(island) - spentOn(steps);
  if (missing <= 0) return level;
  const more = SHORT_HEARTS[Math.min(level.rivals.length, SHORT_HEARTS.length) - 1];
  return Object.freeze({ ...level, short: missing, extra: more, rivals: level.rivals.map((r) => ({ ...r, hp: r.hp + more })) });
}
