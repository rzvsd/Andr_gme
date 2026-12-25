// npx vite-node scan.mjs -- '{"island":5,"when":"arrive","deltas":[0,2,4],"seeds":50}'
// The champion level of an island with its hearts changed by each delta (every champion), played with the kit on
// arrival or after (the gate of src/config/championGate.js on top) the island's levels 1-9 (kits.mjs = kits-joint.mjs). One line per delta: wins / seeds.
import { loadMeshes, playMatch } from "./match.mjs";
import { CHAPTER, easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { islandSteps } from "./kits.mjs";
import { gatedChampion } from "../../../../src/config/championGate.js";

const spec = JSON.parse(process.argv.at(-1));
const curve = (n) => Math.min(9, (9 * n) / (n + 100));
await loadMeshes();
const hero = spec.hero ?? "dot";
const n = spec.island * CHAPTER;
const base = easedLevel(n, 0);
const playerPower = Math.max(0, curve(n) - 1);
const steps = islandSteps(spec.island - 1, spec.when === "after");
const kit = kitOf({ upgrades: { [hero]: steps } }, hero);
for (const d of spec.deltas) {
  const level = gatedChampion({ ...base, rivals: base.rivals.map((r) => ({ ...r, hp: Math.max(1, r.hp + d) })) }, spec.when === "arrive");
  let wins = 0;
  for (let s = 0; s < spec.seeds; s++) wins += playMatch({ level, hero, playerPower, kit, seed: (spec.seed0 ?? 1) + s * 7919 + n * 31 }).won ? 1 : 0;
  console.log(JSON.stringify({ island: spec.island, when: spec.when, hp: level.rivals.map((r) => r.hp).join("+"), delta: d, wins, seeds: spec.seeds }));
}
