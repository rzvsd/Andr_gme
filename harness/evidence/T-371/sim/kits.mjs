// The upgrades a player has at an island, from the coins of today (config/progress.js COINS) and the prices of today
// (config/powers.js UPGRADES). A stand-in until stream C (T-380) gives coins and endless tracks; T-399 re-runs with those.
// Model: each level 1..9 won at its first try with 2 flames, plus one lost match on each level; a champion won once.
// The player buys greedily: HEARTS first, then the cheapest next step (SPEED, POWER, CHARGE on a tie).
import { COINS } from "../../../../src/config/progress.js";
import { UPGRADES } from "../../../../src/config/powers.js";

const LEVEL = COINS.level + 2 * COINS.flame + COINS.loss; // levels 1..9, each
const CHAMPION = COINS.level + 2 * COINS.flame + COINS.champion;
const ORDER = ["hearts", "speed", "power", "charge"];

function buy(coins, steps) {
  for (;;) {
    const next = ORDER.map((id) => ({ id, price: UPGRADES.find((u) => u.id === id).prices[steps[id]] }))
      .filter((o) => o.price !== undefined)
      .sort((a, b) => (a.id === "hearts" ? -1 : b.id === "hearts" ? 1 : a.price - b.price))[0];
    if (!next || next.price > coins) return coins;
    coins -= next.price;
    steps[next.id] += 1;
  }
}

// chapter: island index from 0. after: true = with the coins of levels 1..9 of this island too.
export function islandSteps(chapter, after) {
  const steps = { power: 0, charge: 0, hearts: 0, speed: 0 };
  let coins = 0;
  for (let c = 0; c <= chapter; c++) {
    if (c === chapter && !after) break;
    coins = buy(coins + 9 * LEVEL, steps);
    if (c < chapter) coins = buy(coins + CHAMPION, steps);
  }
  return steps;
}
