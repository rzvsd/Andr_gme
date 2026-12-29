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
  hush: "#7fd0ff", // the cold blue of the smile in the film: Hush, and every copy he makes (Dark Gulp, Boo's copy)
  dream: "#d9c8ff", // a dream bubble of Pillow Kingdom
  brass: "#c99a3a", // the Brass Latch of chapter 3, the lock Gulp bit
  brassDeep: "#6e4a16",
  spark: "#ffd76a", // the golden spark that flew out with the glass: Glim
  ember: "#ff5a2a", // Ruby's Ember Heart, chapter 4
  emberGlow: "#ffb347",
  volt: "#38f5e0", // the screen of Crash and of Thunder Arcade, chapter 5
  voltHot: "#ff3fb4",
  royal: "#ffe08a", // Eclipse's crown and the gold of his palace, chapter 7
  hollow: "#cfe4ff", // the far light in the Hollow King's helmet, chapter 8
  leaf: "#9be36a", // Thorn's seedlings and the roots of the garden, chapter 6
  root: "#4a3423",
  rock: "#1d1513", // the black stone of Mount Meltdown
  filmBlack: "#000000", // the black of the intro film: what stands beside it on a wider or taller screen is the same black
});

// The six windows of the lighthouse, one per family (docs/lights-out/02-CAST.md, codex): Voids, Dreamers, Embers,
// Bolts, Sprouts, Royals. Only their light shows, never a face.
export const LENS_COLORS = Object.freeze(["#b48cff", "#f3ead6", "#ff9a4a", "#7fd8ff", "#9be36a", "#ffd23f"]);

// The intro: twelve seconds in four beats of three (docs/lights-out/03-STORY.md, "First minute").
export const INTRO = Object.freeze({
  totalMs: 12000,
  beatMs: 3000,
  crackFromMs: 1600, // the hairline crack starts in the first beat
  handFromMs: 3000, // a purple hand reaches out of the dark
  crunchAtMs: 4600, // the bite
  blackAtMs: 5200, // all lights out
  grinFromMs: 9000, // the grin draws itself, then flies to where SHOOT stands in the match
  flyFromMs: 10800,
  captionInMs: 220, // a caption fades in this fast
  stillFadeMs: 400, // REDUCE FLASHING: the beats are still cards that cross-fade
});

// The intro as a film (ui/storyFilm.js). The file is in public/film/ and is made with scripts/film/.
// stills: REDUCE FLASHING shows the film as still pictures, each the film's own picture at that second, one fading
// into the next over stillFadeMs. None is a bright one and two are never less than a second and a half apart. They
// are the only numbers that follow the film's timing: a new cut with other timing needs new ones.
export const FILM = Object.freeze({
  file: "film/lights-out-intro.mp4",
  width: 1280, // of the file, until the file itself says so
  height: 592,
  aspect: 1280 / 592,
  waitMs: 5000, // no picture this long after it was started: the drawn intro plays instead
  stallMs: 6000, // a film that stands still this long has ended
  stillFadeMs: 700,
  hintMs: 6000, // TAP FOR SOUND shows this long
  stills: Object.freeze([2.9, 5.0, 9.2, 13.0, 14.9, 18.2, 21.2, 24.4, 26.7, 30.1, 33.9, 36.4, 40.05, 42.4, 45.3, 47.6, 49.4, 51.2, 55.1, 56.7, 58.3, 61.0, 63.3]),
});

// The films at the end of a chapter: codex's painted films, about 20 s each (Razvan, 2026-12-29: "use these"), four pictures and a
// line under each, already in the video. scripts/film/codex/ holds our edits to them.
// and endings_last.py).
// stills: the seconds REDUCE FLASHING keeps, as for the intro.
export const END_FILMS = Object.freeze({
  1: Object.freeze({ file: "film/chapter-1.mp4", stills: Object.freeze([1.2, 6, 10.5, 15.4]) }),
  2: Object.freeze({ file: "film/chapter-2.mp4", stills: Object.freeze([1.2, 6.2, 11.2, 16.3]) }),
  3: Object.freeze({ file: "film/chapter-3.mp4", stills: Object.freeze([1.2, 5.2, 10.8, 15.6]) }),
  4: Object.freeze({ file: "film/chapter-4.mp4", stills: Object.freeze([1.2, 6, 10, 15.7]) }),
  5: Object.freeze({ file: "film/chapter-5.mp4", stills: Object.freeze([1.2, 6, 11.6, 17.6]) }),
  6: Object.freeze({ file: "film/chapter-6.mp4", stills: Object.freeze([1.2, 6.2, 11.7, 17.6]) }),
  7: Object.freeze({ file: "film/chapter-7.mp4", stills: Object.freeze([1.2, 7, 11.2, 16.6]) }),
  8: Object.freeze({ file: "film/chapter-8.mp4", stills: Object.freeze([1.2, 6.2, 11.5, 15.9]) }),
  9: Object.freeze({ file: "film/chapter-9.mp4", stills: Object.freeze([1.2, 6, 11.2, 18.3]) }),
  10: Object.freeze({ file: "film/chapter-10.mp4", stills: Object.freeze([1.2, 3.2, 4.6, 6.4, 8.8, 11.8, 14.8]) }),
  // The true ending, after level 110.
  11: Object.freeze({ file: "film/chapter-11.mp4", stills: Object.freeze([1.0, 3.6, 6.4, 8.8, 10.6, 14.9, 17.3, 20.2, 24.0, 26.0, 28.7, 30.6, 34.4]) }),
});

// Glim's words on Home and on the Result: when they come and how long they stay.
export const GLIM_TIME = Object.freeze({ waitMs: 600, inMs: 300, outMs: 400, sayMs: 6500, resultAfterMs: 900 });

// A talk of two friends (scenes/StoryTalkScene.js): a line fades in, stays at least so long, and Glim's blue second.
export const TALK = Object.freeze({ inMs: 220, leastMs: 700, hideMs: 700, blueAfterMs: 900, blueMs: 1000, blueFadeMs: 180 });

// 100% CAMPAIGN COMPLETED breaks to 90.9%, three knocks, ten new levels (scenes/StoryFinaleScene.js). No knock comes faster
// than a third of a second, so nothing on the screen changes more than three times a second.
// Level 108, the first smile (scenes/StorySmileScene.js). grins: how wide each of the three smiles is.
export const SMILE_TIME = Object.freeze({ comeMs: 2200, grinMs: 500, stareMs: 1100, runMs: 1200, backMs: 1500, lastMs: 3600, grins: Object.freeze([1, 0.35, 0.65]) });
// Level 110, the key (scenes/StoryKeyScene.js).
export const KEY_TIME = Object.freeze({ turnMs: 700, fallMs: 900, endMs: 1900 });
export const FINALE_TIME = Object.freeze({ countMs: 1400, inMs: 300, breakMs: 3600, tearMs: 420, knockMs: Object.freeze([5200, 5750, 6300]), hitMs: 260, foundMs: 7400 });

// The six relics (ui/relicGlyphs.js).
export const RELIC_PAINT = Object.freeze({
  line: "#1c1530", white: "#fffbe8", glass: "#b9c8ff", cork: "#c08a55", brass: "#e0b04a", brassDeep: "#8a6420",
  ember: "#f0501f", emberGlow: "#ffc35a", cart: "#7a5cff", leaf: "#58c46a", seed: "#a8733f",
});

// Glim in his Workshop. Of a bought step `count` sparks fly to the hero in heroMs; every `every`th one goes to Glim, slowly
// (glimMs), so a child can touch him while it is on its way.
export const GLIM_SHOP = Object.freeze({ x: 298, y: 146, sayY: 80, r: 14, touch: 30, sayMs: 3600, count: 12, every: 4, heroMs: 620, glimMs: 2600, gapMs: 45, spark: 7 });
// GO COSMIC on the form screen: the sparks fly from Glim to the hero, who lights up in lightMs; every fifth stays with Glim.
export const COSMIC_FLIGHT = Object.freeze({ count: 16, every: 5, gapMs: 55, ms: 720, glimMs: 1800, lightMs: 900 });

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
});
export const STORY_SHAPE = Object.freeze({
  lampRadius: 6, // the glass of the lamp room
  cardRadius: 16, // a memory card
  pictureRadius: 10, // the window of its picture
  crackBlur: 6, // the glow of the hairline crack
  reflection: 0.8, // how bright the grin far off in the frozen lens is
  rays: 0.4, // the lamp's rays on memory card 10
});
