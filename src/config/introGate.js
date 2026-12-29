// LIGHTS OUT! The game opens with its film, every time (Razvan, 2026-12-28), and SKIP ends it: openGame, from main.js and
// from platform/back.js when the player left the game from the lobby with Back and comes again.
// A player who starts over (RESET PROGRESS) without closing the game meets it on the first way into level 1: introWaits,
// which ScreenBase.go asks. It is also in the book (scenes/StoryScene.js).
import { introSeen } from "../story/storyRules.js";
import { SMILE_LEVEL } from "../story/memories.js";
import { LIGHTS_OUT } from "./edition.js";
import { loadProgress, saveProgress } from "./progress.js";

// True when this way to `scene` starts the story for the first time.
export function introWaits(scene, payload) {
  if (!LIGHTS_OUT || scene !== "versus" || payload?.level !== 1) return false;
  const p = loadProgress();
  return !p.story.intro && !p.levels.length;
}

// A level that is no match: level 108, where the player is Hush (scenes/StorySmileScene.js). The scene to open in place
// of the match, or null.
export const specialScene = (scene, payload) => (LIGHTS_OUT && scene === "versus" && payload?.level === SMILE_LEVEL && !payload.challenge ? "story_smile" : null);

// The start of the game: the film, then the lobby.
export function openGame(game) {
  if (!LIGHTS_OUT) return game.switchScene("menu", { restart: true });
  introShown();
  return game.switchScene("story_intro", { next: { scene: "menu" } });
}

// The intro is on the screen: from now on PLAY goes straight to the match.
export const introShown = () => saveProgress(introSeen(loadProgress()));
