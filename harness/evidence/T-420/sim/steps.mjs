import { islandSteps } from "./kits.mjs";
import { islandCoins } from "../../../../src/config/progress.js";
import { priceOf } from "../../../../src/config/powers.js";
for (const i of [1,2,3,4,5,6,8,10,15,20,30,50]) {
  const a = islandSteps(i - 1, false), b = islandSteps(i - 1, true);
  console.log(i, "coins", islandCoins(i - 1), "arrive", JSON.stringify(a), "after", JSON.stringify(b), "hearts price", priceOf(b, "hearts"));
}
