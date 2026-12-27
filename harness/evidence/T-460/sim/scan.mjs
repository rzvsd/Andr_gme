if (process.env.NOPOWER) globalThis.NOPOWER = true;
// Levels 1..10 for both styles. npx vite-node scan.mjs -- '{"levels":[1,2],"seeds":20,"styles":["still","mover"],"player":-2.5}'
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { armForWorld, matchArm } from "../../../../src/config/armoury.js";
import { bonusHearts } from "../../../../src/config/heroStrength.js";
import { modelArm, modelSteps } from "../../../../src/config/championGate.js";
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
for (const n of spec.levels ?? [1,2,3,4,5,6,7,8,9,10]) {
  const level = easedLevel(n, spec.ease ?? 0);
  const hero = "dot";
  const bonus = bonusHearts({ levels: "2".repeat(n - 1) }, hero);
  // spec.model: the hero has spent the island's coins as the economy expects (config/championGate.js).
  const steps = spec.model ? modelSteps(Math.ceil(n / 10), n % 10 === 0) : {};
  const kit = kitOf(null, hero, { steps: { ...steps, hearts: (steps.hearts ?? 0) + bonus } });
  const newest = matchArm({ levels: "2".repeat(n - 1) }).id;
  const arm = newest ? armForWorld({ id: newest, level: spec.model ? modelArm(Math.ceil(n / 10), n % 10 === 0) : 1 }) : null;
  const out = [`${n}\t${level.kind.padEnd(8)}\t${level.map.padEnd(6)}\t${level.rivals.map((r) => r.power.toFixed(2) + "/" + r.hp).join(" ")}`];
  for (const style of spec.styles ?? ["still", "masher", "mover"]) {
    let won = 0, rw = 0, rl = 0, secs = [];
    for (let s = 0; s < spec.seeds; s++) {
      const r = playMatch({ level, hero, style, playerPower: spec.player ?? -2.5, kit, arm, seed: 1 + s * 7919 + n * 31 });
      won += r.won; rw += r.score[0]; rl += r.score[1]; secs.push(...r.rounds);
    }
    secs.sort((a, b) => a - b);
    out.push(`${style} ${won}/${spec.seeds} (${rw}:${rl}) med ${secs[secs.length >> 1].toFixed(0)}s`);
  }
  console.log(out.join("\t"));
}
