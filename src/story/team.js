// LIGHTS OUT! The first rule of the story: a hero of your team is never the enemy, anywhere (Razvan, 2026-12-28, after
// meeting Dot as a rival on level 41). Who the ladder, the Daily, the event, a free duel or a friend's link sets stays the
// same; what the player meets in its place is a dark copy: a black shape with blue eyes and Hush's smile, "DARK NAP".
// Copies step out of dark glass (the plan, "How the dark works"). Only what is seen and said: never the strength of a
// rival, and never what a link holds, so the same duel is the same duel for two friends with different teams.
// Pure: a save in, foes out.

import { FORMS, baseOf, formLook, formOf } from "../hero/dots/lightsout/index.js";
import { ROSTER, creatureId, kindled } from "../hero/roster.js";
import { STORY_COLORS } from "../theme/storyTokens.js";
import { foeName } from "./foes.js";

// The look of a hero in one of its forms ("nap1", "gulp4"), not of a boss built on its rig (Dark Gulp, Boo, Maw, Ruby).
export const isHeroLook = (look) => Boolean(FORMS[baseOf(look)]) && formLook(baseOf(look), formOf(look)) === look;

// Who is on the team: the heroes who joined, and the hero in use. n: the level that is played, for the owner's build
// (config/owner.js): all its levels are open, and each is met as for the first time, so who joins later is still a rival.
export function onTeam(p, hero, n = null) {
  if (creatureId(p.equipped?.hero) === hero) return true;
  if (p.firstTimes && n) return ROSTER.some((c) => c.id === hero && (c.earn.value ?? 0) < n);
  return kindled(p).includes(hero);
}

const copyOf = (foe) => Object.freeze({ ...foe, shadow: true, smile: true, copy: true, tint: STORY_COLORS.hush });

// The foes a player meets: { look, shadow?, smile?, trick?, copy?, tint? } each. foes: who is set there, a look each, or
// a hero id where no look is. A faded figure of a memory (story/memories.js) lived long before the team: never a copy. Two of one hero cannot both be him: the second is a copy too.
export function facing(p, foes, n = null) {
  const seen = new Set();
  return foes.map((f) => {
    const foe = typeof f === "string" ? { look: formLook(creatureId(f), 1) } : f;
    if (foe.shadow || foe.faded || !isHeroLook(foe.look)) return foe;
    const hero = baseOf(foe.look);
    const twice = seen.has(hero);
    seen.add(hero);
    return twice || onTeam(p, hero, n) ? copyOf(foe) : foe;
  });
}

// How a copy stands in a menu: the black shape with the blue face, as in the match (an entry of the hero layer, `haunt`).
const COPY_DRESS = Object.freeze({ shade: true, eyes: 1, grin: 0.7, tint: STORY_COLORS.hush });
export const dressOfFoe = (foe) => (foe?.copy ? COPY_DRESS : null);

// The names of who a player meets, each once: "NAP + DARK NAP".
export const facingNames = (foes) => [...new Set(foes.map(foeName))].join(" + ");
