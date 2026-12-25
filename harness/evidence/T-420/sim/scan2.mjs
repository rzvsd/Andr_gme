// Win rate per level for a FIXED player skill (a child does not aim better on level 100), with the model player's kit.
// node: npx vite-node scan2.mjs -- '{"levels":[..],"seeds":40,"player":0,"ease":0}'
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel, levelForPlayer } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { modelSteps } from "../../../../src/config/championGate.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
for (const n of spec.levels) {
  const island = Math.ceil(n / 10);
  const steps = modelSteps(island, n % 10 === 0 || (n % 10) >= (spec.afterFrom ?? 5));
  const level = easedLevel(n, spec.ease ?? 0);
  const hero = spec.hero ?? "dot";
  // T-420: the hero's own hearts (tier, designs won by level n - 1) ride in its HEARTS steps, as in TowerScene.
  const bonus = spec.noBonus ? 0 : bonusHearts({ levels: "2".repeat(n - 1) }, hero);
  const kit = kitOf(null, hero, { steps: { ...steps, hearts: steps.hearts + bonus } });
  let won = 0, rounds = [0, 0];
  for (let s = 0; s < spec.seeds; s++) {
    const r = playMatch({ level, hero, playerPower: spec.player, kit, seed: 1 + s * 7919 + n * 31 });
    won += r.won; rounds[0] += r.score[0]; rounds[1] += r.score[1];
  }
  console.log(`${n}\t${level.kind}\t${level.rivals.map((r) => r.power.toFixed(2) + "/" + r.hp).join(" ")}\thearts ${5 + kit.hearts}\twon ${won}/${spec.seeds}\trounds ${rounds.join(":")}`);
}
