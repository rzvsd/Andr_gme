import { kitOf } from "../../../../src/config/powers.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
import { armForWorld, matchArm } from "../../../../src/config/armoury.js";
for (const n of [1, 2, 3]) {
  const bonus = bonusHearts({ levels: "2".repeat(n - 1) }, "dot");
  const kit = kitOf(null, "dot", { steps: { hearts: bonus } });
  const newest = matchArm({ levels: "2".repeat(n - 1) }).id;
  console.log(n, bonus, JSON.stringify(kit).slice(0, 200), newest, JSON.stringify(newest ? armForWorld({ id: newest, level: 1 }) : null).slice(0, 200));
}
