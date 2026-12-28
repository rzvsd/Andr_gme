// LIGHTS OUT! The rules of the story over the save of the player (config/progress.js): the forms, the memory cards, the
// intro. The ladder of the save says which levels are won and who has joined; `story` in the save keeps only what the
// ladder cannot say:
//   { intro: seen, cards: [10, 20] (memory cards shown), wins: { hero: levels won with it }, forms: { hero: 4 },
//     cosmic: [heroes whose Cosmic form the player opened],
//     relics: [ids worn], only when the player has chosen (story/relics.js) }
// Pure: a state in, a new state out, no storage.

import { formLook } from "../hero/dots/lightsout/index.js";
import { CHAMPION_EVERY } from "../hero/dots/world.js";
import { ROSTER, kindled } from "../hero/roster.js";
import { CARD_LEVELS, TALK_LEVELS } from "./foes.js";
import { cleanRelics, relicOfLevel, withNewRelic } from "./relics.js";

// Form 4, Cosmic, is ready one chapter after its hero joined (Dot, who is there from the start: after chapter 2, with
// Gulp). Opening it is the player's own step: Glim does it, for Light (the story plan, "Two forms", 2026-12-28). After
// that both forms stay free to choose.
const CHAPTER = CHAMPION_EVERY;
export const cosmicLevel = (hero) => Math.max(2 * CHAPTER, (ROSTER.find((c) => c.id === hero)?.earn?.value ?? 0) + CHAPTER);
// About four first wins of that chapter: 300 Light at level 20, 60 more each chapter.
export const cosmicPrice = (hero) => 300 + 60 * (cosmicLevel(hero) / CHAPTER - 2);
// Before that it opened by itself after 8 wins with the hero and a beaten champion. A save from then keeps what was open.
export const FORM_WINS = 8;
// What form 4 gives in the match: a heart more (config/heroStrength.js) and a slightly stronger power (TowerScene).
export const FORM4_BONUS = Object.freeze({ hearts: 1, power: 1.2 });

export const freshStory = () => ({ intro: false, cards: [], wins: {}, forms: {}, cosmic: [] });

// Reads `story` from a save with so many levels won; anything else in it is dropped.
export function cleanStory(raw, levels = 0) {
  const s = freshStory();
  if (!raw || typeof raw !== "object") return s;
  s.intro = raw.intro === true;
  s.cards = CARD_LEVELS.filter((n) => Array.isArray(raw.cards) && raw.cards.includes(n));
  for (const { id } of ROSTER) {
    const wins = Math.max(0, Math.floor(Number(raw.wins?.[id])) || 0);
    if (wins) s.wins[id] = wins;
    if (raw.forms?.[id] === 4) s.forms[id] = 4;
  }
  const opened = Array.isArray(raw.cosmic) ? (id) => raw.cosmic.includes(id) : (id) => s.wins[id] >= FORM_WINS && levels >= CHAPTER;
  s.cosmic = ROSTER.map((c) => c.id).filter(opened);
  const relics = cleanRelics(raw.relics);
  if (relics) s.relics = relics;
  return s;
}

const storyOf = (p) => p?.story ?? freshStory();
const has = (p, hero) => kindled(p).includes(hero);

export const formWins = (p, hero) => storyOf(p).wins[hero] ?? 0;
export const formOpen = (p, hero) => Boolean(storyOf(p).cosmic?.includes(hero));
// It can be opened now: the hero is on the team and its chapter is won.
export const formReady = (p, hero) => has(p, hero) && !formOpen(p, hero) && p.levels.length >= cosmicLevel(hero);
// The first hero the player can take to Cosmic right now, with the Light there is, or null.
export const cosmicWaits = (p) => ROSTER.find((c) => cosmicPrice(c.id) <= p.coins && formReady(p, c.id))?.id ?? null;
// The form a hero is in: the chosen one, but 4 only while it is open.
export const formInUse = (p, hero) => (storyOf(p).forms[hero] === 4 && formOpen(p, hero) ? 4 : 1);
export const heroForm = (p, hero) => formLook(hero, formInUse(p, hero));
export const formBonus = (p, hero) => (formInUse(p, hero) === 4 ? FORM4_BONUS : null);

// What the form screen shows for one hero (ui/storyFlow.js formView).
export const formState = (p, hero) => ({
  hero, form: formInUse(p, hero), open: formOpen(p, hero), ready: formReady(p, hero), level: cosmicLevel(hero), price: cosmicPrice(hero), light: p.coins,
});

// Glim opens Cosmic for the Light it costs, and the hero wears it. The same state when it cannot be.
export function openCosmic(p, hero) {
  const price = cosmicPrice(hero);
  if (!formReady(p, hero) || price > p.coins) return p;
  const s = storyOf(p);
  return { ...p, coins: p.coins - price, story: { ...s, cosmic: [...(s.cosmic ?? []), hero], forms: { ...s.forms, [hero]: 4 } } };
}

// The player picks a form. The same state when it cannot: the hero has not joined, or form 4 is not open.
export function chooseForm(p, hero, form) {
  if (!has(p, hero) || ![1, 4].includes(form) || formInUse(p, hero) === form || (form === 4 && !formOpen(p, hero))) return p;
  const forms = { ...storyOf(p).forms };
  if (form === 4) forms[hero] = 4;
  else delete forms[hero];
  return { ...p, story: { ...storyOf(p), forms } };
}

// A match on the ladder is written into `state` (config/progress.js recordMatch, a copy it owns): the level is recorded
// already. Returns what it changed: { card: the memory card to show, formReady: the hero whose Cosmic form can
// be opened from now on, relic: the relic of the boss that fell,
// talk: the level whose talk to show }.
export function recordStory(state, before, { n, won, first, hero }) {
  if (!won) return { card: null, formReady: null, relic: null, talk: null };
  const s = storyOf(state);
  const card = first && CARD_LEVELS.includes(n) && !s.cards.includes(n) ? n : null;
  state.story = { ...s, wins: { ...s.wins, [hero]: (s.wins[hero] ?? 0) + 1 }, cards: card ? [...s.cards, card] : s.cards };
  const talk = first && TALK_LEVELS.includes(n) ? n : null;
  // The hero of the match first: its win is what the player just did.
  const newly = [hero, ...ROSTER.map((c) => c.id)].find((id) => formReady(state, id) && before.levels.length < cosmicLevel(id)) ?? null;
  const relic = first ? relicOfLevel(n) : null;
  const relics = withNewRelic(state, relic);
  if (relics) state.story.relics = relics;
  return { card, formReady: newly, relic, talk };
}

export const introSeen = (p) => (storyOf(p).intro ? p : { ...p, story: { ...storyOf(p), intro: true } });
