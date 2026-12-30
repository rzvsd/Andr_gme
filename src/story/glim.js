// LIGHTS OUT! Glim, the golden spark beside the player (the ten-chapter story plan, 2026-12-27; Razvan, 2026-12-28).
// He is the small piece of Hush that slipped out when Gulp bit the lock, and he becomes the player's real friend while he
// leads them to free the rest of himself. The player learns that at the end; until then he is a friend who cheers, helps
// and comforts, with small odd moments that make sense on a second play.
//
// Writer's test for every line (story plan, "Glim"): it must still be true after the player knows he is Hush. He hides
// things, he never says anything false, never hurts Gulp, never mocks a loss.
//
// Pure: a save and a moment in, { mood, line } out. Drawing is ui/glim.js, words ui/glimWords.js. Room to grow (Razvan:
// "Glim must develop emotionally"): `stage` says how far the friendship has come, so his look and lines can change with
// the chapters, and `favourite` is the hero the player wins with most, which he remembers.

import { GLIM_LINES } from "../ui/glimWords.js";
import { LAST_MEMORY } from "./memories.js";
import { cosmicWaits } from "./storyRules.js";

export const GLIM_SLEEP_MS = 60000; // alone on Home this long, he falls asleep
const MOODS = Object.freeze(["happy", "cheer", "sad", "sleep", "dim", "flat", "hum"]);
export const glimMoods = MOODS;

const levelsWon = (p) => (typeof p?.levels === "string" ? p.levels.length : 0);
// The chapter the player is in (0-9), from the levels won; 10 once Hush is free (level 110): Glim is back.
export const glimChapter = (p) => (levelsWon(p) >= LAST_MEMORY ? 10 : Math.min(9, Math.floor(levelsWon(p) / 10)));
// How far the friendship has come: 0 just met (no level won), 1 friends, 2 old friends (chapter 3 on). Later chapters add
// more (his glow, his reflection turning blue in chapter 9).
export const glimStage = (p) => (levelsWon(p) === 0 ? 0 : levelsWon(p) < 20 ? 1 : 2);

// How Glim looks in each chapter (story plan, "How Glim changes"): he grows a little, because a few sparks of every upgrade
// go to him. Nothing in the game explains it. One row a chapter; ui/glim.js draws it.
//   size: of his body, 1 as in chapter 1; eyes, smile: his face; heart: a golden heart that beats on him
//   alone: the shadow moves by itself; mirror: a reflection under him that smiles a moment before he does
//   glow: of his halo, 1 where left out; shadow: how dark a shadow lies behind him, though a light has none
export const FULL_LOOK = Object.freeze({ size: 1.2, eyes: true, smile: true, heart: true });
const BRIGHT_LOOK = Object.freeze({ ...FULL_LOOK, size: 1.4, glow: 1.4 });
const SHADOW_LOOK = Object.freeze({ ...BRIGHT_LOOK, shadow: 0.4 });
const ALONE_LOOK = Object.freeze({ ...SHADOW_LOOK, shadow: 0.5, alone: true });
const MIRROR_LOOK = Object.freeze({ ...ALONE_LOOK, mirror: true });
const PALE_LOOK = Object.freeze({ ...MIRROR_LOOK, size: 1.5, glow: 1.6, pale: true });
const BACK_LOOK = Object.freeze({ ...BRIGHT_LOOK, size: 1.5, glow: 1.6, mirror: true, sync: true });
export const GONE_LOOK = Object.freeze({ ...PALE_LOOK, gone: true });
export const GLIM_LOOKS = Object.freeze([
  Object.freeze({ size: 0.85, eyes: false, smile: false, heart: false }), // 1: a tiny golden spark
  Object.freeze({ size: 1, eyes: true, smile: false, heart: false }), // 2: two little eyes
  Object.freeze({ size: 1.1, eyes: true, smile: true, heart: false }), // 3: a small smile
  FULL_LOOK, // 4: a golden heart that beats
  BRIGHT_LOOK, // 5: bigger and brighter
  SHADOW_LOOK, // 6: a faint shadow; blue for one second in the talk after level 59 only (scenes/StoryTalkScene.js)
  ALONE_LOOK, // 7: the shadow moves on its own
  MIRROR_LOOK, // 8: his reflection smiles before he does
  PALE_LOOK, // 9: almost white-gold
  GONE_LOOK, // 10: gone. His place on every screen stays empty; he is a golden spark inside Hush (tower/bossTricks.js createHush)
  BACK_LOOK, // after level 110: gold again, and his reflection smiles at the very same moment he does
]);
export const glimLook = (p) => GLIM_LOOKS[glimChapter(p)];
// From the lamp door (level 90) on he is not with the player any more: nothing is drawn, nothing is said.
export const glimGone = (p) => Boolean(glimLook(p).gone);

// The hero the player has won most story levels with, or null before any win.
export function favourite(p) {
  const wins = p?.story?.wins ?? {};
  let best = null;
  for (const [hero, n] of Object.entries(wins)) if (n > 0 && (!best || n > wins[best])) best = hero;
  return best;
}

// A line by the number of things already shown, so a player sees them change but the same save always gets the same one.
const pick = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];

// What Glim does on Home: a greeting the first time, then a nudge to the next level or a word about the favourite hero.
// `idleMs`: how long Home has had no touch. Asleep after GLIM_SLEEP_MS, with no line.
export function glimOnHome(p, { idleMs = 0, next = levelsWon(p) + 1 } = {}) {
  if (glimGone(p)) return { mood: "sleep", line: "" };
  if (idleMs >= GLIM_SLEEP_MS) return { mood: "sleep", line: "" };
  if (glimStage(p) === 0) return { mood: "happy", line: GLIM_LINES.hello };
  if (levelsWon(p) === LAST_MEMORY) return { mood: "cheer", line: GLIM_LINES.back }; // the first thing he says
  const waits = cosmicWaits(p);
  if (waits) return { mood: "cheer", line: GLIM_LINES.cosmicWaits(waits.toUpperCase()) };
  const fav = favourite(p);
  if (fav && next % 3 === 0) return { mood: "happy", line: GLIM_LINES.favourite(fav.toUpperCase()) };
  return { mood: "happy", line: GLIM_LINES.next(next) };
}

// What Glim does on the result of a story level. Clue moments first (levels 5, 10, 15, 20, 30, 35, 50 ...: the clue
// ladder of chapters 1 to 9), then a cheer for a win or comfort after a loss.
// near: the lost match was nearly won (config/closeMatch.js).
export function glimOnResult({ n, won, losses = 0, near = false }) {
  const clue = won ? GLIM_LINES.clues[n] : null;
  if (clue) return { mood: clue.mood, line: clue.line };
  if (won) return { mood: "cheer", line: pick(GLIM_LINES.win, n) };
  return { mood: "sad", line: near ? GLIM_LINES.almost : pick(GLIM_LINES.loss, n + losses) };
}

// The map: he floats by the next level.
export const glimOnMap = (p) => ({ mood: "happy", line: glimGone(p) ? "" : glimStage(p) === 0 ? GLIM_LINES.firstMap : "" });
