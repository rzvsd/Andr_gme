// LIGHTS OUT! The story starts with its film: the first way into level 1, from any PLAY of the menu, leads over the intro
// (scene story_intro), once. After that it is watched from the book (scenes/StoryScene.js). ScreenBase.go asks here.
import { introSeen } from "../story/storyRules.js";
import { LIGHTS_OUT } from "./edition.js";
import { loadProgress, saveProgress } from "./progress.js";

// True when this way to `scene` starts the story for the first time.
export function introWaits(scene, payload) {
  if (!LIGHTS_OUT || scene !== "versus" || payload?.level !== 1) return false;
  const p = loadProgress();
  return !p.story.intro && !p.levels.length;
}

// The intro is on the screen: from now on PLAY goes straight to the match.
export const introShown = () => saveProgress(introSeen(loadProgress()));
