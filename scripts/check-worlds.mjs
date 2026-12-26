// Tries the map maker on many numbers: can every map be made, is it fair, and is it far from the maps before it?
//   node scripts/check-worlds.mjs [from] [to]      default 1 1000, about two minutes
// Nothing here is in the game: how many maps the ladder has is WORLDS_IN_LADDER in src/config/levels.js.
import { makeWorld } from "../src/worlds/build.js";
import { distance, faultsOf } from "../src/worlds/check.js";
import { recipeOf } from "../src/worlds/plan.js";

const [from, to] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 1000)];
const NEAR = 0.6; // two maps in a row are this far apart at least
const kinds = new Map(), wrong = [];
let before = null, least = { d: Infinity }, sum = 0, slowest = 0, again = Infinity;
for (let n = from; n <= to; n += 1) {
  const recipe = recipeOf(n), t = performance.now(), map = makeWorld(recipe);
  slowest = Math.max(slowest, performance.now() - t);
  if (!map) wrong.push(`${n} ${recipe.name}: no fair map`);
  else for (const fault of faultsOf(map)) wrong.push(`${n} ${recipe.name}: ${fault}`);
  if (map && before) {
    const d = distance(before, map);
    sum += d;
    if (d < least.d) least = { d, n, name: map.name };
    if (d < NEAR) wrong.push(`${n} ${recipe.name}: too much like the map before`);
  }
  const kind = [recipe.world, recipe.shape, ...recipe.rules].join(" + ");
  if (kinds.has(kind)) again = Math.min(again, n - kinds.get(kind));
  kinds.set(kind, n);
  before = map;
}
console.log(`maps ${from} to ${to}: ${to - from + 1 - wrong.length} good, ${wrong.length} wrong`);
console.log(`kinds (world + shape + rule): ${kinds.size}; the same kind comes back after ${again === Infinity ? "never" : `${again} maps at the earliest`}`);
console.log(`distance between two maps in a row: ${(sum / (to - from)).toFixed(2)} on average, least ${least.d.toFixed(2)} (map ${least.n}, ${least.name}); 0 is the same map, 1 nothing alike`);
console.log(`slowest map to make: ${Math.round(slowest)} ms`);
for (const line of wrong) console.log(`WRONG ${line}`);
process.exitCode = wrong.length ? 1 : 0;
