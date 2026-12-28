// LIGHTS OUT! The rules of the story over the save of the player (config/progress.js): the forms, the memory cards, the
// intro. The ladder of the save says which levels are won and who has joined; `story` in the save keeps only what the
// ladder cannot say:
//   { intro: seen, cards: [10, 20] (memory cards shown), wins: { hero: levels won with it }, forms: { hero: 4 } }
// Pure: a state in, a new state out, no storage.

import { formLook } from "../hero/dots/lightsout/index.js";
import { CHAMPION_EVERY } from "../hero/dots/world.js";
import { ROSTER, kindled } from "../hero/roster.js";
import { CARD_LEVELS, TALK_LEVELS } from "./foes.js";

// Form 4 opens for a hero with FORM_WINS wins on the ladder AND a beaten champion (level 10, by any hero). The player
// chooses when to wear it and may go back to form 1 (the owner's plan, 2026-12-27).
export const FORM_WINS = 8;
// What form 4 gives in the match: a heart more (config/heroStrength.js) and a slightly stronger power (TowerScene).
export const FORM4_BONUS = Object.freeze({ hearts: 1, power: 1.2 });

export const freshStory = () => ({ intro: false, cards: [], wins: {}, forms: {} });

// Reads `story` from a save; anything else in it is dropped.
export function cleanStory(raw) {
  const s = freshStory();
  if (!raw || typeof raw !== "object") return s;
  s.intro = raw.intro === true;
  s.cards = CARD_LEVELS.filter((n) => Array.isArray(raw.cards) && raw.cards.includes(n));
  for (const { id } of ROSTER) {
    const wins = Math.max(0, Math.floor(Number(raw.wins?.[id])) || 0);
    if (wins) s.wins[id] = wins;
    if (raw.forms?.[id] === 4) s.forms[id] = 4;
  }
  return s;
}

const storyOf = (p) => p?.story ?? freshStory();
const has = (p, hero) => kindled(p).includes(hero);

export const formWins = (p, hero) => storyOf(p).wins[hero] ?? 0;
export const championBeaten = (p) => p.levels.length >= CHAMPION_EVERY;
export const formOpen = (p, hero) => formWins(p, hero) >= FORM_WINS && championBeaten(p);
// The form a hero is in: the chosen one, but 4 only while it is open.
export const formInUse = (p, hero) => (storyOf(p).forms[hero] === 4 && formOpen(p, hero) ? 4 : 1);
export const heroForm = (p, hero) => formLook(hero, formInUse(p, hero));
export const formBonus = (p, hero) => (formInUse(p, hero) === 4 ? FORM4_BONUS : null);

// What the form screen shows for one hero (ui/storyFlow.js formView).
export const formState = (p, hero) => ({
  hero, form: formInUse(p, hero), wins: formWins(p, hero), winsNeeded: FORM_WINS, championBeaten: championBeaten(p), open: formOpen(p, hero),
});

// The player picks a form. The same state when it cannot: the hero has not joined, or form 4 is not open.
export function chooseForm(p, hero, form) {
  if (!has(p, hero) || ![1, 4].includes(form) || formInUse(p, hero) === form || (form === 4 && !formOpen(p, hero))) return p;
  const forms = { ...storyOf(p).forms };
  if (form === 4) forms[hero] = 4;
  else delete forms[hero];
  return { ...p, story: { ...storyOf(p), forms } };
}

// A match on the ladder is written into `state` (config/progress.js recordMatch, a copy it owns): the level is recorded
// already. Returns what it changed: { card: the memory card to show, formOpened: the hero whose form 4 just opened,
// talk: the level whose talk to show }.
export function recordStory(state, before, { n, won, first, hero }) {
  if (!won) return { card: null, formOpened: null, talk: null };
  const s = storyOf(state);
  const open = ROSTER.filter((c) => formOpen(before, c.id)).map((c) => c.id);
  const card = first && CARD_LEVELS.includes(n) && !s.cards.includes(n) ? n : null;
  state.story = { ...s, wins: { ...s.wins, [hero]: (s.wins[hero] ?? 0) + 1 }, cards: card ? [...s.cards, card] : s.cards };
  const talk = first && TALK_LEVELS.includes(n) ? n : null;
  // The hero of the match first: its win is what the player just did.
  const formOpened = [hero, ...ROSTER.map((c) => c.id)].find((id) => has(state, id) && formOpen(state, id) && !open.includes(id)) ?? null;
  return { card, formOpened, talk };
}

export const introSeen = (p) => (storyOf(p).intro ? p : { ...p, story: { ...storyOf(p), intro: true } });
