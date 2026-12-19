// Serves the game with the T-207 handoff edits applied in memory, to prove them without touching files other WPs own.
// npx vite --config harness/evidence/T-207/handoff.vite.mjs --port 5189 --strictPort   (PLAIN=1: without the edits)
const EDITS = {
  "src/scenes/versus/versusHeroLayer.js": [
    ['import { PUDD, ROSTER } from "../../hero/characterDef.js";', 'import { PUDD, ROSTER } from "../../hero/characterDef.js";\nimport { creatureId } from "../../hero/roster.js";'],
    ["ROSTER.find((def) => def.id === id) ?? PUDD", "ROSTER.find((def) => def.id === id) ?? ROSTER.find((def) => creatureId(def.id) === id) ?? PUDD"],
  ],
  "src/scenes/TowerScene.js": [
    ['import { pickRandomPlayerCharacterKey } from "../theme/playerRoster.js";', 'import { pickBotCreature } from "../hero/roster.js";'],
    ["pickRandomPlayerCharacterKey(this.playerKey)", "pickBotCreature(this.botRank, this.playerKey)"],
    ["      flares: this.stats.flares,\n    });", "      flares: this.stats.flares,\n      botHero: this.botKey,\n    });"],
  ],
  "src/scenes/LockerScene.js": [
    ['["pudd", "chonk", "ninja", "vector"]', '["bonkle", "lug", "fizz", "taper"]'],
  ],
};
export default {
  cacheDir: process.env.T207_CACHE,
  server: { watch: { ignored: ["**/android/**", "**/dist/**", "**/harness/**"] } },
  plugins: process.env.PLAIN ? [] : [{
    name: "t207-handoff",
    enforce: "pre",
    transform(code, id) {
      const key = Object.keys(EDITS).find((k) => id.split("?")[0].endsWith(k));
      if (!key) return null;
      let out = code.replaceAll("\r\n", "\n");
      for (const [from, to] of EDITS[key]) {
        if (out.split(from).length !== 2) throw new Error(`T-207 handoff: no single match in ${key}: ${from}`);
        out = out.replace(from, to);
      }
      return out;
    },
  }],
};
