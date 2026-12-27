// The form screen's plug (C: FormScene setFormSource): it reads and keeps the form through the story save, so the
// rule of form 4 lives in one place (storyRules.js). choose() answers whether the phone kept it.
import { chooseForm, formState } from "./storyRules.js";
import { loadStory, saveStory, storySaved } from "./storySave.js";

export const storyFormSource = Object.freeze({
  read: (hero) => formState(loadStory(), hero),
  choose(hero, form) {
    saveStory(chooseForm(loadStory(), hero, form));
    return storySaved();
  },
});
