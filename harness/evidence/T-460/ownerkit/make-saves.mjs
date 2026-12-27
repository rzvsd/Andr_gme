// A save for each level, as a usual player has it there (the model player of championGate.js), for the owner kit only:
// npx vite-node harness/evidence/T-460/ownerkit/make-saves.mjs -- /home/user/ownerkit/saves.json
import { writeFileSync } from "node:fs";
import { createProgress, normalizeProgress } from "../../../../src/config/progress.js";
import { modelArm, modelSteps } from "../../../../src/config/championGate.js";
import { matchArm } from "../../../../src/config/armoury.js";
const arms = ["quiet", "wide", "flare", "twin", "bouncer", "popper", "punch", "trap", "lance", "plumb", "firefly"];
const SEEN = ["map.tower", "rule.glow", "rule.quick", "rule.spray", "lost.move", "lost.close", "lost.reload", "power", "style.SNIPER", "style.RUSHER", "style.HOPPER", ...arms.map((id) => `weapon.${id}`)];
const saves = {};
for (let n = 1; n <= 110; n += 1) {
  const island = Math.ceil(n / 10), last = n % 10 === 0;
  const p = { ...createProgress(), tutorialDone: n > 1, levels: "2".repeat(n - 1), wins: n - 1, matches: n - 1, stars: 4 * (n - 1), coins: n > 1 ? 60 : 0 };
  const arm = matchArm(p).id;
  if (n > 10) p.upgrades = { dot: modelSteps(island, last) };
  if (n > 10 && arm) p.arms = { [arm]: modelArm(island, last) };
  // Who has come this far has seen the first hints (T-470: the eleventh owner met them on level 64).
  if (n > 10) p.seenTips = SEEN;
  saves[n] = normalizeProgress(p);
}
writeFileSync(process.argv.at(-1), JSON.stringify(saves));
console.log("levels", Object.keys(saves).length, JSON.stringify(saves[45].upgrades), JSON.stringify(saves[45].arms));
