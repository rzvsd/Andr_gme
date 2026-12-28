// The owner's version of the game (Razvan, 2026-12-28: "I should be able to play anything from chapter 1 to 4 anytime.
// Just me"). It exists only in a build made with `npm run build:owner` (vite.config.js sets __OWNER__), which goes on the
// owner's own phone. The public web game and the store build are made without it: this code is not in them at all, so
// there is no switch, link or tap that a player could find.
//
// It opens every told level by playing on a save of its own (OWNER_SAVE), a copy of the player's save with these levels
// won. The real save is not written while it is on. The switch is in Settings, ABOUT: off is the game as every player has it.
import { ROSTER } from "../hero/roster.js";
import { CARD_LEVELS, TOLD_LEVELS } from "../story/foes.js";
import { FORM_WINS } from "../story/storyRules.js";
import { load, save } from "../utils/storage.js";
import { LIGHTS_OUT } from "./edition.js";

export const OWNER_BUILD = typeof __OWNER__ === "boolean" && __OWNER__ && LIGHTS_OUT;
export const OWNER_SAVE = "progress_owner";
export const OWNER_COINS = 9000; // the copy starts with at least this many, to try any upgrade
const SWITCH = "owner_all_levels";

// Ask OWNER_BUILD first, always: then a build for players drops the code behind it.
export const allLevelsOpen = () => load(SWITCH, true) !== false;
export const openAllLevels = (on) => save(SWITCH, Boolean(on));

// A save with every told level won (the results it has stay), every memory seen and form 4 of every hero open.
// Done on each load, so chapters told by a later build open too.
export function withAllLevels(p) {
  const wins = Object.fromEntries(ROSTER.map(({ id }) => [id, Math.max(FORM_WINS, p.story?.wins?.[id] ?? 0)]));
  return {
    ...p,
    firstTimes: true, // every level is met as for the first time (story/team.js); never saved, set on each load
    levels: p.levels.padEnd(TOLD_LEVELS, "3"),
    tutorialDone: true,
    story: { ...p.story, intro: true, cards: [...CARD_LEVELS], wins },
  };
}
