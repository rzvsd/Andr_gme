import { COLORS, TINTS, withAlpha } from "./tokens.js";

// LIGHTS OUT! story screens (T-486..T-488): the colours and times of the intro, the memory cards and the form screen.
// They add to src/theme/tokens.js and never change it; the story screens read colours from here and from tokens.js only.
// The joining step (T-489) may fold them into tokens.js.

export const STORY_COLORS = Object.freeze({
  skyTop: "#070a1c", // the night before the blackout
  skyLow: "#1a1840",
  sea: "#0a1026",
  seaLine: "#24305e",
  stone: "#2b2f4a", // the lighthouse
  stoneLit: "#4a5078",
  stoneEdge: "#6c7398",
  lamp: "#fff3c4", // the great lamp at the top
  lampGlow: "#ffd76a",
  crack: "#ffffff",
  grin: "#fff1d6", // Gulp's painted grin, cream as in the approved looks
  gulp: TINTS.gulp, // the violet of his hand and of his eyes
  gulpDeep: "#5b30a8",
  paper: "#f4ead2", // a memory card
  paperEdge: "#c9b68a",
  ink: "#2a2140",
  inkSoft: "#5d5470",
  ice: "#bfe9ff", // the frozen lens of Ice Peak
  iceDeep: "#3d6f96",
  clock: "#e9dcb4", // the face of the Tower clock
  clockEdge: "#8a6a32",
  shadow: "#0b0716", // the shadow at level 20, a first hint of Hush
});

// The six windows of the lighthouse, one per family (docs/lights-out/02-CAST.md, codex): Voids, Dreamers, Embers,
// Bolts, Sprouts, Royals. Only their light shows, never a face.
export const LENS_COLORS = Object.freeze(["#b48cff", "#f3ead6", "#ff9a4a", "#7fd8ff", "#9be36a", "#ffd23f"]);

// The intro: forty seconds, ten beats of four (owner, 2026-12-27: "don't make it short... a nice story around the
// idea of the game, ending in suspense, 30 s or more"). The story is docs/lights-out/03-STORY.md (codex), told from
// the start: the lighthouse, its six families, the keeper's game, the crack, the bite, the dark, the quest, the shadow.
export const INTRO = Object.freeze({
  totalMs: 40000,
  beatMs: 4000,
  beats: 10,
  // Beats by name, in order.
  beat: Object.freeze({ light: 0, families: 1, game: 2, crack: 3, bite: 4, gulp: 5, dark: 6, quest: 7, shadow: 8, title: 9 }),
  crunchAtMs: 18200, // the bite, in beat 4
  blackAtMs: 18800, // all lights out
  shotAtMs: 25200, // beat 6: one shot in the dark lights its shooter for a moment
  hushAtMs: 34400, // beat 8: a second pair of eyes opens, far from the grin
  flyFromMs: 38200, // beat 9: the grin flies to where SHOOT stands in the match
  captionInMs: 260, // a caption fades in this fast
  stillFadeMs: 400, // REDUCE FLASHING: the beats are still cards that cross-fade
});

// A memory card (levels 10 and 20).
export const CARD = Object.freeze({
  riseMs: 420, // the card rises and turns face up
  replayMs: 1800, // the light runs once over its picture: the memory plays
  quoteAtMs: 900, // the hero's line comes after the picture has begun
  joinAtMs: 1500, // then the ribbon: X JOINS YOU
});

// Light that fades out: every see-through colour the story screens paint, made here once (the design lint keeps
// withAlpha() out of the screens). glowOf(hex): { core, soft, edge } of any colour, for the glow of a window, an eye, a
// grin or a hero's floor; kept, so a frame makes no new strings.
const glows = new Map();
export function glowOf(hex) {
  let g = glows.get(hex);
  if (!g) {
    g = Object.freeze({ core: withAlpha(hex, 0.55), soft: withAlpha(hex, 0.28), edge: withAlpha(hex, 0) });
    glows.set(hex, g);
  }
  return g;
}
export const STORY_LIGHT = Object.freeze({
  beam: withAlpha(STORY_COLORS.lampGlow, 0.42),
  lampHalo: withAlpha(STORY_COLORS.lamp, 0.75),
  lampHaloBitten: withAlpha(STORY_COLORS.lamp, 0.2),
  lampFace: withAlpha(STORY_COLORS.lamp, 0.9),
  lampFaceBitten: withAlpha(STORY_COLORS.lamp, 0.35),
  band: withAlpha(STORY_COLORS.lamp, 0.35), // the light that runs over a memory
  clockHalo: withAlpha(STORY_COLORS.lampGlow, 0.18),
  cardShadow: withAlpha(COLORS.bg, 0.5),
  shadowEyes: withAlpha(COLORS.text, 0.8),
  tracer: withAlpha(STORY_COLORS.lamp, 0.9), // a shot of the keeper's game
  windowOff: withAlpha(STORY_COLORS.stoneEdge, 0.35), // a family window with no light in it
});
export const STORY_SHAPE = Object.freeze({
  lampRadius: 6, // the glass of the lamp room
  cardRadius: 16, // a memory card
  pictureRadius: 10, // the window of its picture
  crackBlur: 6, // the glow of the hairline crack
  reflection: 0.8, // how bright the grin far off in the frozen lens is
});
