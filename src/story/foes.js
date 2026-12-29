// LIGHTS OUT! Who waits on each level of the ladder (branch codex, docs/lights-out/08-FIRST-20.md, cut to the pilot the
// owner approved): Gulp the suspect on island 1, Nap the witness on Ice Peak, a shadow beside Nap at 20 (the first sign of
// Hush). The levels themselves are the ladder's (config/levels.js: map, goal, strength), so its rules hold for the story.
// After the story the ladder goes on with the same three heroes: its champions are Gulp and Nap in their form 4.
// Pure data, with no import of the ladder: levels.js reads it.

import { FORMS, baseOf, formOf, loLook } from "../hero/dots/lightsout/index.js";
import { STORY_COLORS } from "../theme/storyTokens.js";

export const STORY_LEVELS = 20; // the first two chapters: their champions never wait for upgrades (config/championGate.js)
export const TOLD_LEVELS = 110; // the ten chapters and Hush's memories (story/memories.js); the rest of the ladder goes on as before
export const STORY_ENDS = 100; // the first ending: after its card the 90.9% screen (scenes/StoryFinaleScene.js)
// The levels whose first win opens a memory card (ui/storyWords.js MEMORY_CARDS) and may bring a hero (hero/roster.js).
export const CARD_LEVELS = Object.freeze([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]);
// The levels whose first win brings a talk of two friends (ui/storyWords.js TALKS).
export const TALK_LEVELS = Object.freeze([59, 99]);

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
// Chapter 5, Thunder Arcade: Zip on 41-49, who wants to beat whoever has the top score, Crash at 50, who flips the light,
// the bridges or the shots. Chapter 6, Upside-Down Garden: Mochi on 51-59, who tries to stop Glim, Thorn at 60, whose
// flowers are eyes in the dark (tower/bossTricks.js).
const ZIP = foe("zip1"), MOCHI = foe("mochi1");
const CRASH = foe("crash", { trick: "glitch" }), THORN = foe("thorn", { trick: "eyes" });
// Chapter 7, Golden Palace: Ray on 61-69, who guards a door and was never told why, Eclipse at 70, whose face lies and whose
// crown does not. Chapter 8, Fractured Worlds: the six guardians on 71-79, one at a time and in pairs (duo levels 73 and
// 78), then the Hollow King at 80, an armour of six plates with nobody inside.
const RAY = foe("ray1"), ECLIPSE = foe("eclking", { trick: "lie" }), HOLLOW = foe("hollow", { trick: "plates" });
const [KRAG, BOLT, CRATER, FROST, VIPER, ZORG] = ["kragg", "boltg", "craterg", "frostg", "viperg", "zorgg"].map((look) => foe(look));
const GUARD = Object.freeze([[VIPER], [FROST], [VIPER, FROST], [KRAG], [BOLT], [ZORG], [CRATER], [KRAG, BOLT], [CRATER]].map(Object.freeze));
// Chapter 9, The Lost Lighthouse: dark copies of the player's own team, one hero after the other (Hush is this close to
// somebody at last, and he wants to play; three of them do what the player did half a second ago), then the Keeper at 90,
// whose ring of light is fed by his lamps. Chapter 10, The Last Light: a copy of each boss with its own trick, for these
// are Hush's favourite memories, then Hush himself at 100, one match in three parts (tower/bossTricks.js createHush).
const copy = (look, more) => foe(look, { shadow: true, smile: true, copy: true, tint: STORY_COLORS.hush, ...more });
const ECHO = Object.freeze({ trick: "echo" });
const TEAM = Object.freeze([
  [copy("dot1", ECHO)], [copy("gulp1")], [copy("nap1", ECHO)], [copy("bite1")], [copy("clunk1")], [copy("zip1")],
  [copy("mochi1"), copy("ray1")], [copy("nova1")], [copy("dot4"), copy("gulp4")],
].map(Object.freeze));
const AGAIN = Object.freeze([
  [copy("gulpdark", ECHO)], [copy("boo")], [copy("mawking", { trick: "swallow" })], [copy("ruby", { trick: "stone" })], [copy("crash", { trick: "glitch" })],
  [copy("eclking", { trick: "lie" })], [copy("thorn", { trick: "eyes" })], [copy("hollow", { trick: "plates" })], [copy("boo"), copy("keeper")],
].map(Object.freeze));
const KEEPER = foe("keeper", { trick: "ring" }), HUSH = foe("hushdark", { trick: "hush" });
// rival: who waits on the nine levels before the boss: one hero for all, or a list with the rivals of each.
const chapter = (rival, boss) => Object.freeze({ rival, boss });
const CHAPTERS = Object.freeze({ 2: chapter(BITE, MAW), 3: chapter(CLUNK, RUBY), 4: chapter(ZIP, CRASH), 5: chapter(MOCHI, THORN), 6: chapter(RAY, ECLIPSE), 7: chapter(GUARD, HOLLOW), 8: chapter(TEAM, KEEPER), 9: chapter(AGAIN, HUSH) });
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
// toldTo: how far the story was told when a link was sent (config/levels.js TOLD_THEN).
// story: the level is of today's story (config/levels.js storyChapter), not of an old link: those keep their rivals.
export function foesOf(n, { island, champion, count, story = true, toldTo = TOLD_LEVELS }) {
  if (n <= STORY_LEVELS) return STORY[n - 1];
  const told = story && n <= toldTo ? CHAPTERS[island] : null;
  if (told && champion) return Object.freeze([told.boss]);
  if (told) return Object.freeze(Array.from({ length: count }, (_, i) => (Array.isArray(told.rival) ? told.rival[(n - 1) % 10][i % told.rival[(n - 1) % 10].length] : told.rival)));
  if (!champion) return null;
  return count > 1 ? PAIR : ALONE[Math.floor(island / 2) % 2]; // one champion waits on islands 3, 5, 7 ...: they take turns
}

// The name of a rival by its look: "GULP", "COSMIC GULP", a boss by its own name ("DARK GULP"), "DARK NAP" for a copy of a
// hero of the team (team.js), and "???" for the shadow.
export const foeName = ({ look, shadow, copy, faded }) => (faded && FORMS[baseOf(look)] && look === `${baseOf(look)}${formOf(look)}` ? `OLD ${baseOf(look).toUpperCase()}` : copy ? `DARK ${FORMS[baseOf(look)] && look === `${baseOf(look)}${formOf(look)}` ? baseOf(look).toUpperCase() : loLook(look).foeName.replace("DARK ", "")}` : shadow ? "???" : loLook(look)?.foeName ?? `${formOf(look) === 4 ? "COSMIC " : ""}${baseOf(look).toUpperCase()}`);
