// One level setup on every map: which maps are fair for a still player and a moving child. 
import { loadMeshes, playMatch } from "./match.mjs";
import { easedLevel } from "../../../../src/config/levels.js";
import { armForWorld } from "../../../../src/config/armoury.js";
const arm = armForWorld({ id: "twin", level: 1 });
const spec = JSON.parse(process.argv.at(-1));
await loadMeshes();
const base = easedLevel(spec.level ?? 4, 0);
for (const map of spec.maps) {
  const level = { ...base, map };
  const out = [map];
  for (const style of spec.styles ?? ["still", "mover"]) {
    let won = 0, rw = 0, rl = 0, secs = [], to = 0;
    for (let s = 0; s < spec.seeds; s++) {
      const r = playMatch({ level, style, arm: spec.noarm ? null : arm, seed: 1 + s * 7919 });
      won += r.won; rw += r.score[0]; rl += r.score[1]; secs.push(...r.rounds); to += r.timeouts;
    }
    secs.sort((a, b) => a - b);
    out.push(`${style} ${won}/${spec.seeds} (${rw}:${rl}) med ${secs[secs.length >> 1].toFixed(0)}s to${to}`);
  }
  console.log(out.join("\t"));
}
