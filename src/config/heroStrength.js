// What makes a hero stronger besides the Workshop (T-420). The owner, 2026-12-25: "our personas must be stronger as a new
// one is used, as more designs or more weapons are added or used." Before, a new hero, a new design and a new weapon gave
// the player nothing in the fight. Now:
// - A hero that opens later in the hall brings more hearts of its own (tierHearts): the four starters none, the four the
//   ladder opens 1, 1, 2, 2, a beaten champion 2 and one more every 3 islands.
// - Every two designs the champions gave (hero/dots/world.js DESIGNS) are one more heart for every hero (designHearts).
// - Every hero starts each round with the newest blaster the ladder has given (config/levels.js `hand`); robots start
//   with the plain BLASTER.
// - In LIGHTS OUT! the three heroes start alike, and form 4 brings one heart (story/storyRules.js).
// - The Ember Heart, a relic of LIGHTS OUT!, is one heart for every hero (story/relics.js).
// - A new hero starts fair: at least FAIR_SHARE of the steps of the best hero (config/powers.js stepsOf).
// These hearts go into the steps a match is played with (matchSteps), so a challenge link carries them and the friend
// meets the same hero.
import { DESIGNS, CHAMPION_EVERY } from "../hero/dots/world.js";
import { championEntry, creatureId, heroOrder } from "../hero/roster.js";
import { formBonus } from "../story/storyRules.js";
import { relicHearts } from "../story/relics.js";
import { LIGHTS_OUT } from "./edition.js";
import { stepsMax, stepsOf } from "./powers.js";

const STARTER_COUNT = 4;

// Hearts a hero brings of its own, by when it opens.
export function tierHearts(hero) {
  const champion = championEntry(String(hero ?? "").split("-")[0]);
  if (champion) return 2 + Math.floor((champion.island - 1) / 3);
  if (LIGHTS_OUT) return 0; // the three start alike: with more hearts Gulp and Nap won island 1 and 2 standing still
  const at = heroOrder().indexOf(creatureId(hero));
  return at < STARTER_COUNT ? 0 : Math.floor((at - 2) / 2);
}

// The designs a player has won: one with each champion count of DESIGNS (the first is free).
export const designsWon = (progress) => {
  const beaten = Math.floor((progress?.levels?.length ?? 0) / CHAMPION_EVERY);
  return DESIGNS.filter((d) => d.champions > 0 && d.champions <= beaten).length;
};
export const designHearts = (progress) => Math.floor(designsWon(progress) / 2);

// All the hearts a hero has on top of its HEARTS steps.
export const bonusHearts = (progress, hero) => tierHearts(hero) + designHearts(progress) + formHearts(progress, hero) + (LIGHTS_OUT ? relicHearts(progress) : 0);
// Form 4 of a LIGHTS OUT! hero is one heart more (story/storyRules.js); Classic has no forms.
const formHearts = (progress, hero) => (LIGHTS_OUT ? formBonus(progress, creatureId(hero))?.hearts ?? 0 : 0);

// The steps a match is played with: the hero's steps, with its bonus hearts as more HEARTS steps (one step = one heart).
export function matchSteps(progress, hero) {
  const steps = stepsOf(progress, hero);
  return { ...steps, hearts: Math.min(stepsMax("hearts"), steps.hearts + bonusHearts(progress, hero)) }; // a link holds no more
}
