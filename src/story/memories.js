// LIGHTS OUT! Levels 101-110: Hush's memories (the plan "the story from chapter 1 to the end", after the first ending). The
// player falls through the cracked glass into them. The rivals are faded figures of the old families; nobody of today is
// there. 108 is no match at all (scenes/StorySmileScene.js), and 110 ends with the key (scenes/StoryKeyScene.js).
// Pure data; config/levels.js makes the levels, ui/storyWords.js has the words.
//   name: the title of the level; goal: tower/matchGoals.js or tower/memoryGoals.js, null for a duel; twist: "smile" (the star is Gulp's smile),
//   "still" (the light never moves); lit: a match in full light; foes: looks; trick: of the first of them
//   hearts, power: more or less than a duel of island 11 has (check-lessons)

import { STORY_COLORS } from "../theme/storyTokens.js";

const old = (look, more) => Object.freeze({ look, faded: true, ...more });
const memory = (name, map, goal, foes, more = {}) => Object.freeze({ name, map, goal, foes: Object.freeze(foes), hearts: 0, power: 0, rush: 0, ...more });

export const FIRST_MEMORY = 101, LAST_MEMORY = 110;
export const SMILE_LEVEL = 108; // the player is Hush, with one button
export const KEY_LEVEL = 110;
const MEMORIES = Object.freeze({
  101: memory("EVERYBODY TOGETHER", "w3", "stars", [old("mochi1"), old("nap1")], { lit: true }), // the seven families together: the only match in full light
  102: memory("THE LIGHTHOUSE", "spire", "build", [old("clunk1")]), // building the lighthouse
  103: memory("WHO WILL BE THE LIGHT?", "lantern", "last", [old("ruby")]), // the lamp needs a living light
  104: memory("SIX AGAINST ONE", "w6", "rush", [old("ray1"), old("nova1")], { rush: 4, hearts: -1, power: -0.8 }), // the decision: everybody against one
  105: memory("THE PROMISE", "w1", "light", [old("nap4")], { twist: "still" }), // the promise: one last lamp
  106: memory("A THOUSAND YEARS", "lantern", null, [Object.freeze({ look: "hushdark", trick: "alone", tint: STORY_COLORS.hush })]), // a thousand years alone, with nobody but his reflection
  107: memory("SOMEBODY CAME", "w2", "stars", [old("keeper")], { twist: "smile" }), // Gulp's first visit
  108: memory("THE FIRST SMILE", "lantern", null, [old("gulp1")]), // the first smile
  109: memory("THE SPARK GETS OUT", "tower", "climb", [old("hollow")]), // becoming Glim: out through the broken glass
  110: memory("THE OTHER WAY", "lantern", "six", [old("keeper")]), // freedom
});
export const memoryOf = (n) => MEMORIES[n] ?? null;
