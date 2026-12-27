// What knocks hearts off in a match of one style: npx vite-node why.mjs -- '{"levels":[17],"style":"still","seeds":4}'
// Per level: the hits on the robots by weapon, distance and whether the robot stood, and the hits on the player.
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { armForWorld, matchArm } from "../../../../src/config/armoury.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
import { modelArm, modelSteps } from "../../../../src/config/championGate.js";
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
for (const n of spec.levels) {
  const island = Math.ceil(n / 10), after = n % 10 === 0 || n % 10 >= 5;
  const level = easedLevel(n, 0), steps = modelSteps(island, after), won = "2".repeat(n - 1);
  const kit = kitOf(null, "dot", { steps: { ...steps, hearts: steps.hearts + bonusHearts({ levels: won }, "dot") } });
  const arm = armForWorld({ id: matchArm({ levels: won }).id, level: modelArm(island, after) });
  const hits = {};
  let wins = 0;
  for (let s = 0; s < spec.seeds; s += 1) {
    wins += playMatch({ level, style: spec.style, kit, arm, seed: 1 + s * 7919 + n * 31, onHit: (h) => {
      const key = `${h.on} ${h.weapon} ${h.far < 3 ? "near" : h.far < 8 ? "mid" : "far"} ${h.on === "robot" ? (h.air ? "in the air" : "standing") : ""}`;
      hits[key] = (hits[key] ?? 0) + 1;
    } }).won;
  }
  console.log(`${n} ${level.kind} ${level.map} start ${level.start} arm ${arm.id} x${arm.damage} robots ${level.rivals.map((r) => `${r.power.toFixed(1)}/${r.hp}`)} hero hearts ${5 + kit.hearts}: won ${wins}/${spec.seeds}`);
  for (const [key, count] of Object.entries(hits).sort((a, b) => b[1] - a[1]).slice(0, 7)) console.log(`   ${count}  ${key}`);
}
