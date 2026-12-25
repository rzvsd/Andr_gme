// node: npx vite-node run.mjs -- <json spec>   spec: { levels: [n...], seeds: k, seed0, ease, player: "curve"|number, steps: {power,charge,hearts,speed} | null, hero }
// Prints one JSON line per match. "curve" = a reference player who keeps up with the ladder of today (T-330 curve, no kind bonus).
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { kitOf } from "../../../../src/config/powers.js";

const spec = JSON.parse(process.argv.at(-1));
const curve = (n) => Math.min(9, (9 * n) / (n + 100));
await loadMeshes();
for (const n of spec.levels) {
  const level = easedLevel(n, spec.ease ?? 0);
  const hero = spec.hero ?? "dot";
  const kit = spec.steps === null ? null : kitOf({ upgrades: { [hero]: spec.steps ?? {} } }, hero);
  const playerPower = Math.max(-3, (spec.player === "curve" || spec.player === undefined ? curve(n) : spec.player) + (spec.offset ?? 0));
  for (let s = 0; s < (spec.seeds ?? 10); s++) {
    const r = playMatch({ level, hero, playerPower, kit, seed: (spec.seed0 ?? 1) + s * 7919 + n * 31 });
    console.log(JSON.stringify({ n, kind: level.kind, rivals: level.rivals.length, power: +level.rivals[0].power.toFixed(2), hp: level.rivals[0].hp, playerPower: +playerPower.toFixed(2), steps: spec.steps ?? {}, ...r }));
  }
}
