// LIGHTS OUT! Story mode: its own save, apart from Classic's progress_v1, which it never reads or writes.
// Shape (version 1):
//   { version: 1, introSeen, won: [n...] (story levels won at least once), losses: { n: count } (until won),
//     cards: [10, 20] (memory cards shown), team: ["dot", ...] (heroes the player has), hero: the one picked,
//     heroes: { dot: { wins, form }, ... } }
// Every reader goes through normalizeStory, so a broken or old save never crashes the game.

import { load, save } from "../utils/storage.js";
import { STARTER, STORY_HEROES, isStoryLevel } from "./storyLevels.js";

export const STORY_STORAGE_KEY = "story_v1";
export const STORY_VERSION = 1;

const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
const levels = (list) => [...new Set((Array.isArray(list) ? list : []).map(Number).filter(isStoryLevel))].sort((a, b) => a - b);

export function emptyStory() {
  return {
    version: STORY_VERSION,
    introSeen: false,
    won: [],
    losses: {},
    cards: [],
    team: [STARTER],
    hero: STARTER,
    heroes: Object.fromEntries(STORY_HEROES.map((h) => [h, { wins: 0, form: 1 }])),
  };
}

export function normalizeStory(raw) {
  const s = emptyStory();
  if (!raw || typeof raw !== "object") return s;
  s.introSeen = raw.introSeen === true;
  s.won = levels(raw.won);
  s.cards = levels(raw.cards);
  if (raw.losses && typeof raw.losses === "object") {
    for (const [n, c] of Object.entries(raw.losses)) if (isStoryLevel(Number(n)) && !s.won.includes(Number(n)) && nat(c)) s.losses[Number(n)] = nat(c);
  }
  const team = Array.isArray(raw.team) ? raw.team.filter((h) => STORY_HEROES.includes(h)) : [];
  s.team = [STARTER, ...STORY_HEROES.filter((h) => h !== STARTER && team.includes(h))];
  s.hero = s.team.includes(raw.hero) ? raw.hero : STARTER;
  for (const h of STORY_HEROES) {
    const r = raw.heroes?.[h];
    s.heroes[h] = { wins: nat(r?.wins), form: r?.form === 4 ? 4 : 1 };
  }
  return s;
}

export const loadStory = () => normalizeStory(load(STORY_STORAGE_KEY, null));

let lastOk = true;
// Saves and returns the normalized state; storySaved() says whether storage took it.
export function saveStory(state) {
  const s = normalizeStory(state);
  lastOk = save(STORY_STORAGE_KEY, s);
  return s;
}
export const storySaved = () => lastOk;
