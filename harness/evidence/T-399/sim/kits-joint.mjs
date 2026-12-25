// Runs only on a checkout with stream C merged (islandCoins etc. in config/progress.js); swap it in for kits.mjs there.
// Joint check (stream L on stream C a87def3): the upgrades from C's real island coins and endless tracks, with C's
// economy model (harness/evidence/T-384/economy.mjs): levels 1-9 won once with 2 flames after one loss, champion won after
// 2 losses with 2 flames, cheapest step first.
import { islandCoins, levelCoins, lossCoins } from "../../../../src/config/progress.js";
import { UPGRADES, priceOf } from "../../../../src/config/powers.js";

export function islandSteps(chapter, after) {
  const steps = { power: 0, charge: 0, hearts: 0, speed: 0 };
  let coins = 0;
  const buy = () => {
    for (;;) {
      const offers = UPGRADES.map((u) => ({ id: u.id, price: priceOf(steps, u.id) })).filter((o) => o.price !== null && o.price <= coins).sort((a, b) => a.price - b.price);
      if (!offers.length) return;
      coins -= offers[0].price;
      steps[offers[0].id] += 1;
    }
  };
  for (let island = 0; island <= chapter; island++) {
    if (island === chapter && !after) break;
    coins += islandCoins(island); buy();
    if (island === chapter) break;
    const n = island * 10 + 10;
    coins += levelCoins(n, 2) + 2 * lossCoins(n); buy();
  }
  return steps;
}
