// Later islands, the moving child with the model player's kit: before (main_2) and after must climb alike.
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { armForWorld, matchArm } from "../../../../src/config/armoury.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
import { modelArm, modelSteps } from "../../../../src/config/championGate.js";
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
let all = 0, tot = 0;
for (const n of spec.levels) {
  const island = Math.ceil(n / 10), after = n % 10 === 0 || n % 10 >= 5;
  const level = easedLevel(n, 0);
  const steps = modelSteps(island, after);
  const kit = kitOf(null, "dot", { steps: { ...steps, hearts: steps.hearts + bonusHearts({ levels: "2".repeat(n - 1) }, "dot") } });
  const arm = armForWorld({ id: spec.arm ?? matchArm({ levels: "2".repeat(n - 1) }).id, level: spec.armLevel ?? modelArm(island, after) });
  let won = 0;
  for (let s = 0; s < spec.seeds; s++) won += playMatch({ level, style: spec.style ?? "mover", playerPower: spec.player ?? -2.5, kit, arm, seed: 1 + s * 7919 + n * 31 }).won;
  all += won; tot += spec.seeds;
  console.log(`${n}\t${level.kind}\t${level.map}\t${level.rivals.map((r) => r.power.toFixed(2) + "/" + r.hp).join(" ")}\twon ${won}/${spec.seeds}`);
}
console.log(`all ${all}/${tot}`);
