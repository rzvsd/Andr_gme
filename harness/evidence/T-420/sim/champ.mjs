// npx vite-node champ.mjs -- '{"islands":[1,2,5],"seeds":20,"offset":-1,"ease":0}'
// For each island (from 1): the champion level, played with the upgrades on arrival and after levels 1..9 (kits.mjs).
import { loadMeshes, playMatch } from "./match.mjs";
import { CHAPTER, easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";
import { islandSteps } from "./kits.mjs";
import { gatedChampion } from "../../../../src/config/championGate.js";

const spec = JSON.parse(process.argv.at(-1));
const curve = (n) => Math.min(9, (9 * n) / (n + 100));
await loadMeshes();
const hero = spec.hero ?? "dot";
for (const island of spec.islands) {
  const n = island * CHAPTER;
  const base = easedLevel(n, spec.ease ?? 0);
  // spec.override { power (over the curve), hp }: a trial champion, to tune levels.js
  const o = spec.override;
  const level = o ? { ...base, rivals: base.rivals.map((_, i) => ({ power: curve(n) + o.power, hp: [o.hp].flat()[i] ?? [o.hp].flat()[0] })) } : base;
  const playerPower = Math.max(0, curve(n) + (spec.offset ?? -1));
  for (const when of spec.when ?? ["arrive", "after"]) {
    const steps = spec.steps ?? islandSteps(island - 1, when === "after");
    const kit = kitOf({ upgrades: { [hero]: steps } }, hero);
    const met = gatedChampion(level, when === "arrive"); // T-399: on arrival the player holds the island's coins: the champion waits
    for (let s = 0; s < (spec.seeds ?? 20); s++) {
      const r = playMatch({ level: met, hero, playerPower, kit, seed: (spec.seed0 ?? 1) + s * 7919 + n * 31 });
      console.log(JSON.stringify({ island, n, when, ease: level.ease, count: met.rivals.length, power: +met.rivals[0].power.toFixed(2), hp: met.rivals.map((r) => r.hp).join("+"), playerPower: +playerPower.toFixed(2), steps, ...r }));
    }
  }
}
