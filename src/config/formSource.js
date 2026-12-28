// The plug of the form screen (scenes/FormScene.js setFormSource): it reads, opens and keeps the form of a hero through the one
// save of the player, so the rule of form 4 lives in one place (story/storyRules.js). choose() says whether the phone kept it.
import { chooseForm, formState, openCosmic } from "../story/storyRules.js";
import { loadProgress, progressSaved, saveProgress } from "./progress.js";

export const formSource = Object.freeze({
  read: (hero) => formState(loadProgress(), hero),
  choose(hero, form) {
    saveProgress(chooseForm(loadProgress(), hero, form));
    return progressSaved();
  },
  // Opens Cosmic for the Light it costs, and puts it on.
  open(hero) {
    saveProgress(openCosmic(loadProgress(), hero));
    return progressSaved();
  },
});
