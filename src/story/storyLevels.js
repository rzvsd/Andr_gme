// LIGHTS OUT! Story mode, the pilot of 20 levels (plan: https://claude.ai/artifact/JPHK1yh2GksjZtpz7P3DV7, codex
// docs/lights-out/08-FIRST-20.md). Story is laid over the Classic ladder: level n of the story is level n of Classic
// (config/levels.js: the same map, goal, rivals' power and hearts, eases), so the live rules stay in one place and the
// map rules (harness/design/map-rules.md) keep holding. Only who the rivals look like changes: Gulp the suspect on
// island 1, Nap the witness on Ice Peak, and a shadow next to Nap at 20 (the first sign of Hush).
// Pure data and functions: no save, no DOM, no match. Classic and its saves never read this file.

import { easedLevel, levelFor } from "../config/levels.js";

export const STORY_LEVELS_MAX = 20;
export const STORY_HEROES = Object.freeze(["dot", "gulp", "nap"]);
export const STARTER = "dot";

// The rivals' looks per level (B: src/hero/dots/lightsout/). A level with more rivals than looks repeats the last one
// (ROBOT RUSH sends robots in waves). `shadow: true` marks the Hush hint: the match keeps that rival in the dark, its
// eyes only, always (T-489 draws it with rig.setHaunt).
const GULP1 = Object.freeze({ look: "gulp1" });
const NAP1 = Object.freeze({ look: "nap1" });
const SHADOW = Object.freeze({ look: "nap1", shadow: true });
const FOES = [
  [GULP1], [GULP1], [GULP1], [GULP1], [GULP1], [GULP1, GULP1], [GULP1], [GULP1], [GULP1], [Object.freeze({ look: "gulp4" })],
  [NAP1], [NAP1], [NAP1, NAP1], [NAP1], [NAP1], [NAP1], [NAP1, NAP1], [NAP1], [NAP1], [Object.freeze({ look: "nap4" }), SHADOW],
];
// Who joins the player's team when the level is won for the first time.
const JOINS = Object.freeze({ 10: "gulp", 20: "nap" });
// The levels whose first win opens a memory card (C: src/scenes/StoryCardScene.js, MEMORY_CARDS).
export const CARD_LEVELS = Object.freeze([10, 20]);

export const isStoryLevel = (n) => Number.isInteger(n) && n >= 1 && n <= STORY_LEVELS_MAX;

// One story level: { n, level (the Classic level object, eased), map, goal, champion, foes: [{ look, shadow? }] one per
// rival, joins, card }. `ease` is the number of story losses on it (the same easing as Classic).
export function storyLevel(n, ease = 0) {
  if (!isStoryLevel(n)) return null;
  const level = ease ? easedLevel(n, ease) : levelFor(n);
  const looks = FOES[n - 1];
  const foes = level.rivals.map((_, i) => looks[Math.min(i, looks.length - 1)]);
  return Object.freeze({
    n,
    level,
    map: level.map,
    goal: level.goal,
    champion: level.kind === "champion",
    foes: Object.freeze(foes),
    joins: JOINS[n] ?? null,
    card: CARD_LEVELS.includes(n) ? n : null,
  });
}

// The level at which a story hero joins (0: the starter).
export const joinsAt = (hero) => (hero === STARTER ? 0 : Number(Object.keys(JOINS).find((n) => JOINS[n] === hero) ?? NaN));
