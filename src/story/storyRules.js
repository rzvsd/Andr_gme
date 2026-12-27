// LIGHTS OUT! Story mode rules: what comes next, what a win gives, the form 4 rule. Pure: each takes a story state
// (storySave.js) and returns a new one, never touching storage, so the match, the screens and the tests share them.

import { formLook } from "../hero/dots/lightsout/index.js";
import { CARD_LEVELS, STORY_HEROES, STORY_LEVELS_MAX, isStoryLevel, storyLevel } from "./storyLevels.js";
import { normalizeStory } from "./storySave.js";

// Form 4 opens for a hero with FORM_WINS story wins AND a beaten story champion (level 10 or 20, by anyone: the
// champion is the island's, the account cleared it). The player chooses when to wear it and may go back to form 1.
export const FORM_WINS = 8;
// What form 4 gives in the match (T-489 applies it): one heart more and a slightly stronger power.
export const FORM4_BONUS = Object.freeze({ hearts: 1, power: 1.2 });

const copy = (s) => normalizeStory(JSON.parse(JSON.stringify(s)));

// The level PLAY starts: the first one not yet won; 20 again when all are won.
export function nextStoryLevel(s) {
  for (let n = 1; n <= STORY_LEVELS_MAX; n += 1) if (!s.won.includes(n)) return n;
  return STORY_LEVELS_MAX;
}
export const storyDone = (s) => s.won.length >= STORY_LEVELS_MAX;
// A level can be played when it is won already or is the next one.
export const storyOpen = (s, n) => isStoryLevel(n) && (s.won.includes(n) || n === nextStoryLevel(s));
// The story level as this player gets it now (eased by its losses).
export const storyLevelFor = (s, n) => storyLevel(n, s.losses[n] ?? 0);

export const championBeaten = (s) => s.won.some((n) => storyLevel(n).champion);
export const formOpen = (s, hero) => (s.heroes[hero]?.wins ?? 0) >= FORM_WINS && championBeaten(s);
// The form a hero fights in: its chosen form, but 4 only while it is open (a save that says 4 without the right fights in 1).
export const formInUse = (s, hero) => (s.heroes[hero]?.form === 4 && formOpen(s, hero) ? 4 : 1);
// The look id the match and the screens draw for a hero of the team ("gulp4").
export const heroLook = (s, hero) => formLook(hero, formInUse(s, hero));
// The bonus of the form in use (null in form 1).
export const formBonus = (s, hero) => (formInUse(s, hero) === 4 ? FORM4_BONUS : null);

// What the form screen reads (C: FormScene setFormSource read()).
export function formState(s, hero) {
  return { hero, form: formInUse(s, hero), wins: s.heroes[hero]?.wins ?? 0, winsNeeded: FORM_WINS, championBeaten: championBeaten(s), open: formOpen(s, hero) };
}

// The player picks a form. Form 4 only when open; a hero not in the team keeps its form. Returns the new state.
export function chooseForm(s, hero, form) {
  if (!s.team.includes(hero) || ![1, 4].includes(form) || (form === 4 && !formOpen(s, hero))) return s;
  const next = copy(s);
  next.heroes[hero].form = form;
  return next;
}

export function pickHero(s, hero) {
  if (!s.team.includes(hero) || s.hero === hero) return s;
  const next = copy(s);
  next.hero = hero;
  return next;
}

// A story match is over. `won` with `hero` (a base id: "gulp", not "gulp4") on level n. Returns
// { state, first (first win of n), joined (hero id or null), card (level of a memory card to show, or null),
// formOpened (hero whose form 4 just opened, or null) }. A loss counts toward easing until the level is won.
// Replaying a won level adds a hero win (mastery) but never a second join or card.
export function recordStoryMatch(s, n, { won, hero } = {}) {
  const none = { state: s, first: false, joined: null, card: null, formOpened: null };
  if (!isStoryLevel(n) || !storyOpen(s, n)) return none;
  const next = copy(s);
  if (!won) {
    if (!next.won.includes(n)) next.losses[n] = (next.losses[n] ?? 0) + 1;
    return { ...none, state: next };
  }
  const was = STORY_HEROES.filter((h) => formOpen(s, h));
  const first = !next.won.includes(n);
  if (first) {
    next.won = [...next.won, n].sort((a, b) => a - b);
    delete next.losses[n];
  }
  if (STORY_HEROES.includes(hero) && next.team.includes(hero)) next.heroes[hero].wins += 1;
  const lvl = storyLevel(n);
  let joined = null;
  if (first && lvl.joins && !next.team.includes(lvl.joins)) {
    next.team = STORY_HEROES.filter((h) => h === lvl.joins || next.team.includes(h));
    joined = lvl.joins;
  }
  const card = CARD_LEVELS.includes(n) && !next.cards.includes(n) ? n : null;
  const formOpened = STORY_HEROES.find((h) => next.team.includes(h) && formOpen(next, h) && !was.includes(h)) ?? null;
  return { state: next, first, joined, card, formOpened };
}

// The memory card was shown (so a replayed level 10 does not show it again).
export function cardSeen(s, n) {
  if (!CARD_LEVELS.includes(n) || s.cards.includes(n)) return s;
  const next = copy(s);
  next.cards = [...next.cards, n].sort((a, b) => a - b);
  return next;
}
export function introSeen(s) {
  if (s.introSeen) return s;
  const next = copy(s);
  next.introSeen = true;
  return next;
}
