// Champion of island 1: power and hearts against a moving child, with and without the island's upgrades.
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { armForWorld, matchArm } from "../../../../src/config/armoury.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
import { modelArm, modelSteps } from "../../../../src/config/championGate.js";
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
const n = spec.n ?? 10, base = easedLevel(n, 0);
const bonus = bonusHearts({ levels: "2".repeat(n - 1) }, "dot");
const newest = matchArm({ levels: "2".repeat(n - 1) }).id;
for (const [power, hp] of spec.try) {
  const level = { ...base, rivals: base.rivals.map(() => ({ power, hp })) };
  const out = [`p${power} hp${hp}`];
  for (const model of spec.plain ? [false] : [false, true]) {
    const steps = model ? modelSteps(Math.ceil(n / 10), true) : {};
    const kit = kitOf(null, "dot", { steps: { ...steps, hearts: (steps.hearts ?? 0) + bonus } });
    const arm = armForWorld({ id: newest, level: model ? modelArm(Math.ceil(n / 10), true) : 1 });
    let won = 0;
    for (let s = 0; s < spec.seeds; s++) won += playMatch({ level, style: "mover", kit, arm, seed: 1 + s * 7919 }).won;
    out.push(`${model ? "upgraded" : "plain"} ${won}/${spec.seeds} (hearts ${5 + kit.hearts}, ${arm?.id} dmg ${arm?.damage})`);
  }
  console.log(out.join("\t"));
}
