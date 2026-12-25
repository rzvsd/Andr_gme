// T-384: what the islands pay and what those coins buy, for stream L's champion check (A-372) and T-399.
// node harness/evidence/T-384/economy.mjs > harness/evidence/T-384/economy.md
// Model: each of levels 1-9 of an island won once with 2 flames after one loss (islandCoins), the champion won after
// `champLosses` losses with 2 flames. Buying: cheapest step first, one hero (the one a child plays), as the bubble leads.
import { islandCoins, levelCoins, lossCoins } from "../../../src/config/progress.js";
import { UPGRADES, kitOf, priceOf } from "../../../src/config/powers.js";
import { FIGHTER } from "../../../src/tower/towerData.js";

const champLosses = 2;
let coins = 0;
const steps = { power: 0, charge: 0, hearts: 0, speed: 0 };
const buy = () => {
  for (;;) {
    const offers = UPGRADES.map((u) => ({ id: u.id, price: priceOf(steps, u.id) })).filter((o) => o.price !== null && o.price <= coins).sort((a, b) => a.price - b.price);
    if (!offers.length) return;
    coins -= offers[0].price;
    steps[offers[0].id] += 1;
  }
};
const rows = ["| island | levels 1-9 pay | champion pay | steps at the champion (P/C/H/S) | hit points at the champion | speed | charge s |", "|---|---|---|---|---|---|---|"];
for (let island = 0; island < 100; island += 1) {
  const pay = islandCoins(island);
  coins += pay;
  buy();
  const k = kitOf({ upgrades: { dot: steps } }, "dot");
  const n = island * 10 + 10;
  const champ = levelCoins(n, 2) + champLosses * lossCoins(n);
  if ([0, 1, 2, 3, 4, 7, 11, 15, 19, 29, 39, 49, 74, 99].includes(island)) {
    rows.push(`| ${island + 1} | ${pay} | ${champ} | ${steps.power}/${steps.charge}/${steps.hearts}/${steps.speed} | ${FIGHTER.hp + k.hearts} | ${k.speed.toFixed(3)} | ${k.chargeSeconds.toFixed(2)} |`);
  }
  coins += champ;
  buy();
}
console.log(["# Island coins and what they buy (T-384)", "", "Cheapest step first, one hero (Dot). Levels 1-9: won once with 2 flames after one loss each; champion: 2 losses, then a win with 2 flames.", "", ...rows].join("\n"));
