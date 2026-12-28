// LIGHTS OUT! Who waits on each level of the ladder (branch codex, docs/lights-out/08-FIRST-20.md, cut to the pilot the
// owner approved): Gulp the suspect on island 1, Nap the witness on Ice Peak, a shadow beside Nap at 20 (the first sign of
// Hush). The levels themselves are the ladder's (config/levels.js: map, goal, strength), so its rules hold for the story.
// After the story the ladder goes on with the same three heroes: its champions are Gulp and Nap in their form 4.
// Pure data, with no import of the ladder: levels.js reads it.

import { baseOf, formOf, loLook } from "../hero/dots/lightsout/index.js";

export const STORY_LEVELS = 20; // the first two chapters: their champions never wait for upgrades (config/championGate.js)
export const TOLD_LEVELS = 40; // the chapters built so far (1-4); the rest of the ladder goes on as before
// The levels whose first win opens a memory card (ui/storyWords.js MEMORY_CARDS) and may bring a hero (hero/roster.js).
export const CARD_LEVELS = Object.freeze([10, 20, 30, 40]);

const foe = (look, more) => Object.freeze({ look, ...more });
const NAP = foe("nap1");
const GULP4 = foe("gulp4"), NAP4 = foe("nap4");
const DARK_GULP = foe("gulpdark", { trick: "echo" }); // the boss of chapter 1: a copy of Gulp, not Gulp; it does what you did half a second ago
// Level 20: Boo, the boss of chapter 2, with a copy of himself: the copy shows its eyes in the dark and never its smile
// or its body (the shadow rule of the match). It never shoots, and a flash makes it go (tower/towerWorld.js TRICKS).
const BOO = foe("boo"), BOO_COPY = foe("boo", { shadow: true, trick: "decoy" });
// Chapter 3, Bottomless Kitchen: Bite on 21-29, Maw at 30, who swallows shots and spits them back. Chapter 4, Mount
// Meltdown: Clunk, an Ember now, on 31-39, Ruby at 40, who is stone in the dark (tower/towerWorld.js TRICKS).
const BITE = foe("bite1"), CLUNK = foe("clunk1");
const MAW = foe("mawking", { trick: "swallow" }), RUBY = foe("ruby", { trick: "stone" });
const CHAPTERS = Object.freeze({ 2: Object.freeze({ rival: BITE, boss: MAW }), 3: Object.freeze({ rival: CLUNK, boss: RUBY }) });
// Levels 1-9: a stranger in the dark (Razvan, 2026-12-28, after the first kids test: "we always fight him?"). One sees
// only its eyes and its smile, even in the light: a black shape with Gulp's outline, so one suspects Gulp, and its name
// stays "???". Level 10 shows who it was: Dark Gulp, the thing from the mirror.
const STRANGER = foe("gulp1", { shadow: true, smile: true });
const STORY = [
  [STRANGER], [STRANGER], [STRANGER], [STRANGER], [STRANGER], [STRANGER, STRANGER], [STRANGER], [STRANGER], [STRANGER], [DARK_GULP],
  [NAP], [NAP], [NAP, NAP], [NAP], [NAP], [NAP], [NAP, NAP], [NAP], [NAP], [BOO, BOO_COPY],
].map(Object.freeze);
const PAIR = Object.freeze([GULP4, NAP4]);
const ALONE = Object.freeze([Object.freeze([NAP4]), Object.freeze([GULP4])]);

// The rivals the story or a champion level sets, one { look, shadow?, smile? } per rival, or null where the ladder deals them out
// (levels.js rivalCreatures: any hero but the player's own). island: from 0. count: the rivals of the level.
// story: the level is of today's story (config/levels.js storyChapter), not of an old link: those keep their rivals.
export function foesOf(n, { island, champion, count, story = true }) {
  if (n <= STORY_LEVELS) return STORY[n - 1];
  const told = story && n <= TOLD_LEVELS ? CHAPTERS[island] : null;
  if (told) return Object.freeze(champion ? [told.boss] : Array.from({ length: count }, () => told.rival));
  if (!champion) return null;
  return count > 1 ? PAIR : ALONE[Math.floor(island / 2) % 2]; // one champion waits on islands 3, 5, 7 ...: they take turns
}

// The name of a rival by its look: "GULP", "COSMIC GULP", a boss by its own name ("DARK GULP"), "DARK NAP" for a copy of a
// hero of the team (team.js), and "???" for the shadow.
export const foeName = ({ look, shadow, copy }) => (copy ? `DARK ${baseOf(look).toUpperCase()}` : shadow ? "???" : loLook(look)?.foeName ?? `${formOf(look) === 4 ? "COSMIC " : ""}${baseOf(look).toUpperCase()}`);
