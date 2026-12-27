// The champion of an island waits for the upgrades of its island (A-372, T-399). Hearts decide a champion fight, and the
// kit a player brings grows a little with every island, so the hearts of a champion alone cannot tell a player who spent
// the island's coins from one who did not. The gate does: a player who still holds as many coins as the island's levels
// 1-9 give meets its champion with more hearts (SHORT_HEARTS), and the ticket says UPGRADE. The coins in hand are the
// player's, whatever hero they were spent on, so a player who upgrades two heroes or plays a beaten champion is never
// held back for good (review round 1, M2). Prices rise in a straight line, so those coins always buy steps.
// A challenge link says whether the sender met the champion so (config/challenge.js), and the friend meets it the same.
// The model player (modelSteps) is the same as stream C's economy (harness/evidence/T-384/economy.md): levels 1-9 won
// once with 2 flames after one loss each, the champion won with 2 flames after 2 losses, the cheapest step bought first.

import { CHAMPION_EVERY } from "../hero/dots/world.js";
import { islandCoins, levelCoins, lossCoins } from "./progress.js";
import { armPrice } from "./armPower.js";
import { UPGRADES, priceAt } from "./powers.js";
import { LIGHTS_OUT } from "./edition.js";
import { STORY_LEVELS } from "../story/foes.js";

// More hearts of a champion that meets a hero short of its island's upgrades: one champion, and each of two.
// At least SHORT_HEARTS, and far up the ladder SHORT_SHARE of its hearts: 3 more of 11 on island 25 still let 10 in 30 win.
export const SHORT_HEARTS = Object.freeze([3, 2]);
export const SHORT_SHARE = 0.45;

// The model player: plays every island as the economy model says and buys the cheapest step whenever it can.
// kits[k]: { arrive, after } of island k + 1 (from 0): the steps when it lands, and after levels 1-9 with their coins.
const kits = [];
function modelKit(island) {
  const steps = { power: 0, charge: 0, hearts: 0, speed: 0 };
  let coins = 0;
  let arm = 1; // the level of its weapon (T-421): one more thing to buy
  const last = kits.at(-1);
  if (last) {
    Object.assign(steps, last.after.steps);
    arm = last.after.arm;
    coins = last.after.coins + champCoins(kits.length);
  }
  const buy = () => {
    for (;;) {
      let best = null;
      for (const u of UPGRADES) {
        const price = priceAt(u.id, steps[u.id]);
        if (price !== null && price <= coins && (!best || price < best.price)) best = { id: u.id, price };
      }
      const next = armPrice(arm);
      if (next !== null && next <= coins && (!best || next < best.price)) best = { id: "arm", price: next };
      if (!best) return;
      coins -= best.price;
      if (best.id === "arm") arm += 1;
      else steps[best.id] += 1;
    }
  };
  for (let k = kits.length; k < island; k += 1) {
    buy();
    const arrive = { steps: { ...steps }, arm, coins };
    coins += islandCoins(k);
    buy();
    kits.push(Object.freeze({ arrive, after: { steps: { ...steps }, arm, coins } }));
    coins += champCoins(k + 1);
  }
  return kits[island - 1];
}
// The coins of the champion of island k (from 1), won with 2 flames after 2 losses.
const champCoins = (k) => levelCoins(k * CHAMPION_EVERY, 2) + 2 * lossCoins(k * CHAMPION_EVERY);

// The steps of the model player at the champion of island (from 1): when it lands there (after false), or after the
// island's levels 1-9 with their coins spent (after true). The automatic matches of A-372 play with these.
export const modelSteps = (island, after) => ({ ...modelKit(island)[after ? "after" : "arrive"].steps });

// The level of its weapon there.
export const modelArm = (island, after) => modelKit(island)[after ? "after" : "arrive"].arm;

// The coins in hand that make a champion wait: what the levels 1-9 of its island (from 1) give.
export const championNeed = (island) => islandCoins(island - 1);

// The player waits for the upgrades of the island of level n: it holds at least the island's coins.
// A champion already beaten is played again as it is.
// The first champion never waits (T-461): on island 1 a child has not learned the shop yet, and 3 more hearts there were
// a wall to the owner reviewer. In LIGHTS OUT! no level of the story waits: the story is for who never saw the shop too,
// and an old player arrives with the coins of its old upgrades back in hand (progress.js carryOver).
export function championShort(progress, n) {
  if (LIGHTS_OUT && n <= STORY_LEVELS) return false;
  return n % CHAMPION_EVERY === 0 && n > CHAMPION_EVERY && n > (progress?.levels?.length ?? 0) && (Number(progress?.coins) || 0) >= championNeed(n / CHAMPION_EVERY);
}

// The level as a player meets it: a champion met short (championShort, or a link that says so) has SHORT_HEARTS more
// hearts, and says so (extra: the hearts it has more). Any other level is the level.
export function gatedChampion(level, short) {
  if (level?.kind !== "champion" || !short) return level;
  const least = SHORT_HEARTS[Math.min(level.rivals.length, SHORT_HEARTS.length) - 1];
  const more = Math.max(least, Math.round(level.rivals[0].hp * SHORT_SHARE));
  return Object.freeze({ ...level, extra: more, rivals: level.rivals.map((r) => ({ ...r, hp: r.hp + more })) });
}
