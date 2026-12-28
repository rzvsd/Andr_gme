// The lessons of the owner reviews, tried on every level and on new maps (harness/design/map-rules.md, T-469).
//   npx vite-node scripts/check-lessons.mjs -- levels 1 110 [seeds]    the levels of the ladder
//   npx vite-node scripts/check-lessons.mjs -- maps 11 60 [seeds]      maps the ladder does not have yet, with the robots of level 31
//   GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 1 20 3 gulp bare 1    as another hero; bare: nothing ever upgraded; 1: after one loss
// Several parts can run at the same time. Whole matches on the real match code, so 100 levels take some minutes.
// Lazy play must lose: "still" never moves and taps SHOOT, "bouncer" also taps JUMP. A child that moves must have a chance.
import { loadMeshes, playMatch } from "../harness/evidence/T-460/sim/match.mjs";
import { easedLevel } from "../src/config/levels.js";
import { getMap } from "../src/tower/towerMaps.js";
import { kitOf } from "../src/config/powers.js";
import { armForWorld, matchArm } from "../src/config/armoury.js";
import { bonusHearts } from "../src/config/heroStrength.js";
import { freshStory } from "../src/story/storyRules.js";
import { relicsWorn } from "../src/story/relics.js";
import { LIGHTS_OUT } from "../src/config/edition.js";
import { modelArm, modelSteps } from "../src/config/championGate.js";

const [what, from, to, seeds = "3", hero = "dot", shop = "model", ease = "0"] = process.argv.slice(process.argv.findIndex((a) => a === "levels" || a === "maps"));
const MOST = { still: 0.5, bouncer: 0.7 }, LEAST_CHILD = 0.34; // of all matches of one level
const GOAL_TURN = [null, "stars", "light"]; // a new map is tried with every kind of match in turn (T-470)
await loadMeshes();
const sum = {}, wrong = [];
for (let n = Number(from); n <= Number(to); n += 1) {
  const at = what === "maps" ? 31 : n;
  const island = Math.ceil(at / 10), after = at % 10 === 0 || at % 10 >= 5, won = "2".repeat(at - 1);
  const level = what === "maps" ? { ...easedLevel(31, 0), map: `w${n}`, goal: GOAL_TURN[n % GOAL_TURN.length] } : easedLevel(n, Number(ease));
  const steps = at > 10 && shop !== "bare" ? modelSteps(island, after) : {};
  // LIGHTS OUT!: with the relics a player wears by then. RELICS=latch,heart: these instead (none: no relic).
  const save = { levels: won, ...(process.env.RELICS ? { story: { ...freshStory(), relics: process.env.RELICS.split(",") } } : {}) };
  const relics = LIGHTS_OUT ? relicsWorn(save) : [];
  const kit = kitOf(null, hero, { steps: { ...steps, hearts: (steps.hearts ?? 0) + bonusHearts(save, hero) } });
  const arm = at > 10 ? armForWorld({ id: matchArm({ levels: won }).id, level: shop === "bare" ? 1 : modelArm(island, after) }) : null;
  const line = [], got = {};
  for (const style of ["still", "bouncer", "child"]) {
    let wins = 0, slow = 0, played = 0;
    // A few matches say little: a level over a limit plays more of them before it counts as wrong.
    const bad = () => wins / played > (MOST[style] ?? 1) || (style === "child" && wins / played < LEAST_CHILD);
    while (played < Number(seeds) || (bad() && played < Number(seeds) + 6)) {
      const match = playMatch({ level, hero, style, kit, arm, relics, seed: 1 + played * 7919 + n * 31 });
      played += 1;
      wins += match.won;
      slow += match.timeouts;
    }
    got[style] = wins / played;
    sum[style] = (sum[style] ?? 0) + wins / played;
    if (style === "still") sum.levels = (sum.levels ?? 0) + 1;
    line.push(`${style} ${wins}/${played}`);
    if (slow) wrong.push(`${n}: ${slow} rounds without an end (${style})`);
    if (style !== "child" && bad()) wrong.push(`${n} ${getMap(level.map).name}: ${style} wins ${wins}/${played}`);
  }
  if (got.child < LEAST_CHILD) wrong.push(`${n} ${getMap(level.map).name}: a moving child wins ${Math.round(got.child * 100)}%`);
  console.log(`${n}\t${level.goal ?? level.kind}\t${level.map}\t${line.join("\t")}`);
}
console.log(`ALL ${sum.levels}: still ${Math.round((100 * sum.still) / sum.levels)}%, bouncer ${Math.round((100 * sum.bouncer) / sum.levels)}%, child ${Math.round((100 * sum.child) / sum.levels)}%`);
for (const line of wrong) console.log(`WRONG ${line}`);
process.exit(wrong.length ? 1 : 0); // at once: the loader keeps the process open
