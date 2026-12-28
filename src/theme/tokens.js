// Direction A "Blackout Arena" design tokens: the single source for colours, type, spacing,
// hit sizes and motion across scenes and UI. Scenes must not hard-code colours or font strings.
// Approved by the owner on 2026-10-31 from the mockups in harness/evidence/T-13/mockups/.

import { LIGHTS_OUT } from "../config/edition.js";

export const COLORS = Object.freeze({
  bg: "#05060a", // arena black
  surface: "rgba(255, 255, 255, 0.03)",
  surface2: "rgba(255, 255, 255, 0.06)",
  line: "rgba(255, 255, 255, 0.12)",
  lineStrong: "rgba(255, 255, 255, 0.22)",
  text: "#e8ecf4",
  muted: "#8e97a8",
  mutedOn: "#b4bccb", // muted words on a picture or on lit glass (4.5:1 there)
  dim: "#5d6577",
  structure: "#8fa3bf", // platform outlines, keylines
  structureSoft: "rgba(143, 163, 191, 0.32)", // solid ground on a small map
  accent: "#5ef0b8", // the one neon: primary button, selection, focus
  accentInk: "#06110d", // text on accent
  accentGlow: "rgba(94, 240, 184, 0.45)",
  p1: "#ff5e57", // player 1, always left
  p1Glow: "rgba(255, 94, 87, 0.55)",
  p2: "#4ea3ff", // player 2, always right
  p2Glow: "rgba(78, 163, 255, 0.55)",
  impact: "#ffffff",
  // Phase 8 additions (harness/DESIGN-DIRECTION.md 2.1). Existing values above stay as they are.
  surface3: "rgba(255, 255, 255, 0.10)", // pressed highlight, OFF pill
  dialog: "#0d0f15", // dialog panel
  scrim: "rgba(5, 6, 10, 0.82)", // behind a dialog
  floorGlow: "rgba(255, 255, 255, 0.06)", // stage floor glow, never accent
  accentSoft: "rgba(94, 240, 184, 0.12)", // selected chip fill, ON pill fill
  accentTop: "#a9ffdd", // top of a primary: light from above
  accentDeep: "#1fae7c", // the thick base under a primary
  coin: "#ffd23f", // a coin: money of the game, never sold
  coinEdge: "#c47a10",
  glass: "rgba(9, 11, 26, 0.72)", // every panel and button over the painted world (src/ui/menuWorld.js)
});

// Index 0 = P1, index 1 = P2.
export const TEAM_COLORS = Object.freeze([
  Object.freeze({ main: COLORS.p1, glow: COLORS.p1Glow }),
  Object.freeze({ main: COLORS.p2, glow: COLORS.p2Glow }),
]);

// The light of each hero of the Dot family: behind it on its stage, in the window of its card, its eyes far away in the
// menu world. Never on a card frame or in a badge.
// Rules (tests/tokens.test.js): CIEDE2000 12+ between two heroes, 20+ from accent, P1 and P2; 7 : 1 on bg.
// The heroes that are new in LIGHTS OUT!, by the same rules (tests/storyTeam.test.js).
export const NEW_TINTS = Object.freeze({
  bite: "#d29d79", // biscuit
  mochi: "#ffc4b8", // peach
  hush: "#a9b4ff", // first light
});
export const TINTS = Object.freeze({
  dot: "#cde0ff", // sky
  clunk: "#c6f25c", // lime
  zip: "#c4f6ff", // ice
  hoop: "#ffbfe6", // rose
  nova: "#ffe98a", // lemon
  nap: "#f3ead6", // cream
  ray: "#ffc078", // amber
  gulp: "#c9b0ff", // violet
  ...(LIGHTS_OUT ? NEW_TINTS : {}),
});

export const FONTS = Object.freeze({
  display: '"Chakra Petch", "Trebuchet MS", Arial, sans-serif',
  text: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
});

// Type scale at the 411 px reference height. d0 is for the result title only.
export const TYPE = Object.freeze({
  d0: 56,
  d1: 32,
  d2: 24,
  t1: 16,
  t2: 12,
  min: 11,
  trackCaps: 0.1, // em, for all-caps labels
  trackDisplay: 0.12, // em, for display labels
  floorReal: 12, // smallest real px of any kit text at the three check sizes
  kMax: 1.142, // 1 / 0.876: largest type factor (800 x 360)
  bodyLine: 26, // line pitch of every dialog body
  bodyWeight: 500, // of a sentence; labels are 600
});

// 8 px spacing scale plus the phone safe insets.
export const SPACE = Object.freeze({
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 24,
  s6: 32,
  s7: 48,
  insetX: 28, // visual side inset (punch hole)
  noTapX: 40, // no tap target starts within 40 px of the left or right edge (back gesture)
  insetTop: 14,
  insetBottom: 22, // gesture bar
});

// 12-column layout grid for Home and Settings, in design px (DESIGN-DIRECTION.md 2.3).
export const GRID = Object.freeze({
  left: 48, // content edges (right margin 51)
  right: 840,
  col: 44,
  gutter: 24,
  bandTop: 20, // top band = one 56 px touch row
  bandBottom: 76,
  top: 96, // content area
  bottom: 384,
  row: 12, // between stacked boxes
});

// Start x of column n (0..11).
export function colX(n) {
  return GRID.left + (GRID.col + GRID.gutter) * n;
}

// Width of a span of k columns.
export function span(k) {
  return (GRID.col + GRID.gutter) * k - GRID.gutter;
}

export const RADII = Object.freeze({ panel: 14, control: 12, tag: 10, bar: 5 });
// Star glyph radii: small (lock chips, Result rows, Home TODAY and road lines) and count (the Star Road count).
export const STAR_R = Object.freeze({ small: 5, count: 7 });

export const HIT = Object.freeze({
  min: 48, // every tap target, including padding
  gap: 8,
  primary: 64,
  secondary: 48,
  compact: 40,
  touch: 56, // smallest touch rect side on Home and Settings
  touchGap: 10, // gap between touch rects on Home and Settings
  row: 56, // Settings row, chip, secondary button
  hero: 88, // Home PLAY minimum height
});

export const MOTION = Object.freeze({
  pressMs: 90,
  releaseMs: 180,
  revealMs: 300,
  fadeMs: 150,
  pressScale: 0.96,
  baseMs: 250, // dialog in, Home entrance
  slowMs: 400, // road bar step after a match
  holdMs: 2000, // COPIED held in place of SHARE
  risePx: 8, // entrance and dialog rise
  flashMs: 600, // an upgrade lights up when it is bought
  walkMs: 1000, // the hero walks to the next stop of the level map
  cheerMs: 1300, // the hero is glad about an upgrade
  // Lobby, menu structure and menu motion (harness/design/lobby.md 6). The names above keep their values: the match
  // HUD and the pause overlay read them.
  tapInMs: 70, // a press goes down
  tapScale: 0.95, // height of a pressed control
  tapWide: 1.02, // width of a pressed control
  tapOutMs: 260, // a release comes back, through EASE.spring
  keySinkPx: 4, // the face of the primary key goes this deep into its base
  travelMs: 300, // a place opens from the touched control
  travelBackMs: 250, // a place closes into it
  slideMs: 220, // between tabs of one section
  slidePx: 24,
  hopPx: 14,
  irisMs: 240, // PLAY into a match
  heroInMs: 140,
  sheetInMs: 220,
  sheetOutMs: 120,
  staggerMs: 40, // between parts that arrive one after another
  popMs: 220,
  dropMs: 240, // the hero lands
  dropPx: 40,
  brandMs: 1000, // the cold start
  lightsMs: 300,
  flyMs: 480, // a star flies to its count
  flyGapMs: 60,
  bumpMs: 180, // a count answers a landing
  bumpScale: 1.18,
  showMs: 1600, // the whole reward show
  shineEveryMs: 6500,
  idleTurnMs: 4000, // one actor at rest gets a turn
  idleQuietMs: 60000, // without a touch, only breath, blink and the world go on
  seenMs: 400, // a new thing is seen when its tile was on screen this long
  // The lobby at rest and under a finger (lobby.md 4).
  shineMs: 900, // one band of light crosses the PLAY key
  glanceMs: 1200, // the hero looks at a thing: the bubble, PLAY, the finger
  breathMs: 900, // the bubble breathes once
  breathScale: 1.04,
  pokeRunMs: 2000, // three pokes inside it play a quirk
  blinkMs: 120, // the eyes in the dark shut and open once
  railTall: 0.88, // a pressed disc of the rail: small, so it squashes more than a button
  railWide: 1.05,
  glanceTurn: 0.1, // radians the hero turns with its eyes
  holdSquash: 0.07, // how far the hero gives way under a finger that rests on it
  giftHoldMs: 500, // a gift the road has just reached stays full before the next one comes
  // The Star Road (lobby.md 8).
  roadLightsMs: 600, // its lights come on up to the hero, and the ring of the next gift fills
  glideMs: 230, // the road runs on after a swipe: the time constant of its slowing down
  sampleMs: 90, // the speed of a swipe is read over its last moment
  streakEveryMs: 9000, // a shooting star
  streakMs: 800,
  glowTurnMs: 4000, // the light goes once round an open GLOW card
  // The reward show of the lobby (lobby.md 4), inside showMs from the first frame.
  flyRoomMs: 300, // the last star leaves at most this long after the first: many stars fly closer together
  coinGapMs: 45, // between two coins on their way
  tickGapMs: 45, // two landings closer than this make one sound
  giftPop: 1.45, // the ring of a gift the road has just reached
});

// The cold start of the lobby (lobby.md 4): when each part begins, in ms after the first drawn frame. The last part
// (PLAY, MOTION.popMs long) ends at MOTION.brandMs; one shine follows.
export const BRAND = Object.freeze({
  eyesAtMs: 0, // two eyes open in the dark
  wordAtMs: 60, // the wordmark, large, under them
  blinkAtMs: 300,
  lightsAtMs: 420, // the world fades in
  heroAtMs: 500, // the hero lands, or later when its rig is built
  slotAtMs: 540, // the wordmark goes to its small place
  railAtMs: 600, // the discs, MOTION.staggerMs apart
  cardAtMs: 680,
  bubbleAtMs: 740,
  playAtMs: 780,
  nameAtMs: 790, // the name stands where the large wordmark was: when that is gone
  waitMs: 1600, // not a part: the longest wait in the dark, before the lights, for a hero whose shader is new to this phone
});

// Easing curves for t in 0..1 (clamped).
const unit = (t) => Math.min(1, Math.max(0, Number(t) || 0));

// A CSS cubic-bezier(x1, y1, x2, y2) as a curve for t in 0..1: exact at 0 and 1, rising when y1 and y2 are in 0..1.
// x1 and x2 are held in 0..1, so there is one y for every t. Also exported by src/ui/motion.js.
export function bezier(x1, y1, x2, y2) {
  const [px1, px2] = [unit(x1), unit(x2)];
  const [py1, py2] = [Number(y1) || 0, Number(y2) || 0];
  // x(s) and y(s) of the curve from (0, 0) to (1, 1), as ((a s + b) s + c) s.
  const cx = 3 * px1;
  const bx = 3 * (px2 - px1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * py1;
  const by = 3 * (py2 - py1) - cy;
  const ay = 1 - cy - by;
  const xAt = (s) => ((ax * s + bx) * s + cx) * s;
  const slopeAt = (s) => (3 * ax * s + 2 * bx) * s + cx;
  return (t) => {
    const x = unit(t);
    if (x === 0 || x === 1) return x;
    // Newton first; where the curve is too flat for it, halve the range.
    let s = x;
    for (let i = 0; i < 8; i += 1) {
      const dx = xAt(s) - x;
      if (Math.abs(dx) < 1e-9) return ((ay * s + by) * s + cy) * s;
      const slope = slopeAt(s);
      if (Math.abs(slope) < 1e-6) break;
      s -= dx / slope;
    }
    let [lo, hi] = [0, 1];
    s = x;
    for (let i = 0; i < 48 && hi - lo > 1e-12; i += 1) {
      if (xAt(s) < x) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return ((ay * s + by) * s + cy) * s;
  };
}

// A curve that goes past 1 once and comes back, without ringing: 1 + (c + 1)(t - 1)^3 + c(t - 1)^2.
// The share it goes past grows with c: 10 % at 1.70158, 42 % at 4.3.
function back(c) {
  return (t) => {
    const u = unit(t);
    if (u === 0 || u === 1) return u;
    return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
  };
}

// Every entry is a curve, except `back`, which makes one.
export const EASE = Object.freeze({
  outQuad: (t) => 1 - (1 - unit(t)) ** 2,
  outQuart: (t) => 1 - (1 - unit(t)) ** 4,
  inOutCubic: (t) => {
    const u = unit(t);
    return u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
  },
  outQuint: (t) => 1 - (1 - unit(t)) ** 5,
  inCubic: (t) => unit(t) ** 3,
  decel: bezier(0.05, 0.7, 0.1, 1), // a place opens: fast, then a long rest
  accel: bezier(0.3, 0, 0.8, 0.15), // a place leaves
  back,
  settle: back(1.70158), // 10 % past: arrivals
  spring: back(4.3), // a press at 0.95 peaks near 1.02 and rests at 1
  toss: (t) => 0.45 * unit(t) + 0.55 * (4 * (unit(t) - 0.5) ** 3 + 0.5), // thrown out fast, slower at the top, then drawn in
});

// Screens are laid out in a fixed 891 x 411 design box (Galaxy S24 Ultra landscape) and scaled
// uniformly to the viewport, centred. The bars are invisible on the black background.
export const DESIGN_BOX = Object.freeze({ width: 891, height: 411 });

export function designBoxTransform(viewWidth, viewHeight) {
  const w = Math.max(1, Number(viewWidth) || 1);
  const h = Math.max(1, Number(viewHeight) || 1);
  const scale = Math.min(w / DESIGN_BOX.width, h / DESIGN_BOX.height);
  return {
    scale,
    offsetX: (w - DESIGN_BOX.width * scale) / 2,
    offsetY: (h - DESIGN_BOX.height * scale) / 2,
  };
}

// Scale factor for type and controls on other viewport heights (phones are 390 to 430 px tall
// in landscape; tablets and desktop windows are taller). Clamped so nothing shrinks below legibility.
export function typeScale(viewHeight) {
  const h = Number(viewHeight);
  if (!Number.isFinite(h) || h <= 0) {
    return 1;
  }
  return Math.min(1.3, Math.max(0.85, h / 411));
}

export function font(weight, px, family = "text") {
  const size = Math.max(TYPE.min, Math.round(Number(px) || TYPE.t1));
  return `${weight} ${size}px ${FONTS[family] ?? FONTS.text}`;
}

export function displayFont(px, weight = 700) {
  return font(weight, px, "display");
}

export function textFont(px, weight = 600) {
  return font(weight, px, "text");
}

// Kit text size in real (CSS) px for a type token at a design-box scale (DESIGN-DIRECTION.md 2.2).
// The ladder grows by k = min(kMax, max(1, 1 / scale)), so at 800x360 to 891x411 each token renders at its own
// value in real px, and above 891x411 it grows with the box. Rounded to 0.5 real px: the only rounding.
// font() keeps its whole-px rounding for match code.
export function fontPx(token, scale) {
  const s = Number(scale) > 0 ? Number(scale) : 1;
  const k = Math.min(TYPE.kMax, Math.max(1, 1 / s));
  return Math.round(Number(token) * k * s * 2) / 2;
}

// Canvas letter spacing for an all-caps label at the given size (ctx.letterSpacing = `${n}px`).
export function trackingPx(px) {
  return Math.round((Number(px) || TYPE.t1) * TYPE.trackCaps);
}

// One frame for every lantern card and one edge for GOLD and GLOW (DDC D-13, D-14). soft: the light in a lit lantern of
// the level ladder. The names with Off are for a card that is not won yet. The light of a card is the colour of its hero or
// of its shelf (lookOfCard in ui/lanternCard.js).
export const CARD_COLORS = Object.freeze({
  frame: "#d8c9a3", edge: "#e8cf7a", soft: "rgba(232, 207, 122, 0.24)", peach: "#f2c2b4",
  frameOff: "rgba(216, 201, 163, 0.5)",
  evening: Object.freeze(["rgba(27, 39, 96, 0.42)", "rgba(27, 39, 96, 0)"]), // over the window, from its top to its foot
  eveningOff: Object.freeze(["rgba(27, 39, 96, 0.86)", "rgba(27, 39, 96, 0.5)"]),
  plate: "rgba(5, 6, 10, 0.66)", plateOff: "rgba(5, 6, 10, 0.76)", // the ground of the words, over the colour of the card
  star: "rgba(232, 207, 122, 0.9)", starOff: "rgba(232, 207, 122, 0.45)", // in the window of a card "AT NIGHT"
  glowLow: "rgba(232, 207, 122, 0.03)", glowHigh: "rgba(232, 207, 122, 0.047)", // one stroke of the light round an open GLOW card
});

// The lobby (harness/design/lobby.md 3): the look of its glass, softer and rounder than a page panel, its key, and the
// paint of the four small pictures on the rail (an island, two heroes, a star on a road, a card of the Star Book).
export const LOBBY = Object.freeze({
  radius: Object.freeze({ key: 22, card: 20, bubble: 22, bar: 2 }),
  keyBase: 8, // design px of the deep base under PLAY
  soft: Object.freeze({ blur: 16, drop: 5 }), // the shade under a glass part, design px
  glow: 26, // the blur of the light under PLAY, design px
  edge: "rgba(255, 255, 255, 0.10)", // the hairline round a glass part
  disc: "rgba(50, 58, 98, 0.85)", // a disc of the rail: lighter than the night behind it
  discEdge: "rgba(255, 255, 255, 0.18)", // its rim, all the way round
  rim: "rgba(255, 255, 255, 0.38)", // its upper rim, lit from above
  rimOff: "rgba(255, 255, 255, 0)",
  sheen: "rgba(255, 255, 255, 0.07)", // the light on the upper part of the glass
  sheenOff: "rgba(255, 255, 255, 0)",
  shade: "rgba(5, 6, 10, 0.5)", // the soft dark under a part and behind a word that stands on the world
  shadeOff: "rgba(5, 6, 10, 0)",
  gloss: "rgba(255, 255, 255, 0.30)", // the light on the upper half of the PLAY key
  glossOff: "rgba(255, 255, 255, 0)",
  keyFoot: "#0d7a55", // the lowest line of the base of the key
  keyShade: "rgba(13, 122, 85, 0.42)", // the face of the key turns away at its lower edge
  keyShadeOff: "rgba(13, 122, 85, 0)",
  track: "rgba(255, 255, 255, 0.16)", // the road bar before it is filled
  dim: 0.4, // the picture of a thing that is still locked
  shine: 0.42, // the band of light on PLAY
  aura: 0.34, // the light of the hero's own colour behind it
  // The stars and coins that fly to their counts after a match: how many at most, how big they start (design px), how
  // high the way arcs (the coins pass under the stars), how far two ways lie apart, how far a star turns (radians), the light round it.
  fly: Object.freeze({ stars: 12, coins: 5, star: 19, coin: 13, lift: 58, coinLift: -12, fan: 22, turn: 1.4, glow: 10 }),
  paint: Object.freeze({
    sea: "#2aa7e0", seaDeep: "#0f6fbd", foam: "#d9f3ff", sand: "#ffe7a8", land: "#6cc63f", landTop: "#a5ea62", flag: "#f0564f", pole: "#f3efe6",
    friend: "#ff7fc0", friendDeep: "#d9489a", eye: "#ffffff", ink: "#10131c",
    road: "#d5dbf7", roadDeep: "#7f8ac0", roadLine: "#3a426e",
    card: "#efe3c2", cardDeep: "#b9a878", night: "#1b2760", nightTop: "#3a3f8c", gold: "#ffd766",
  }),
});

// The Star Road (ui/roadWorld.js): the paint of the evening sky, the city under it, the road dark and lit, and the glass
// round each gift.
export const ROAD_LOOK = Object.freeze({
  px: 1.3, // painted px of the road per CSS px, at most: its light is soft
  dim: 0.5, // the picture of a gift that is still far
  far: 0.62, // its glass
  soft: 0.55, // the weaker end of a light that breathes
  sky: Object.freeze([[0, "#080b28"], [0.24, "#151850"], [0.5, "#38297a"], [0.7, "#7a3f8f"], [0.86, "#d96a86"], [1, "#ffb27d"]]),
  sun: "rgba(255, 190, 130, 0.55)", sunOff: "rgba(255, 190, 130, 0)",
  haze: "rgba(140, 120, 255, 0.20)", hazeOff: "rgba(140, 120, 255, 0)",
  star: "rgba(232, 236, 255, 0.85)", starFar: "rgba(200, 208, 255, 0.45)",
  cloud: "rgba(255, 190, 200, 0.16)", cloudOff: "rgba(255, 190, 200, 0)",
  farCity: "#43296f", city: "#1d1440", foot: "rgba(9, 8, 28, 0.94)", footOff: "rgba(9, 8, 28, 0)",
  windows: Object.freeze(["rgba(255, 214, 140, 0.85)", "rgba(255, 176, 120, 0.7)", "rgba(159, 208, 255, 0.6)"]),
  windowFar: "rgba(255, 200, 150, 0.35)",
  dark: Object.freeze({ top: "#6a64ae", shade: "#4b4688", side: "#2d2960", edge: "#9a95dc", mark: "rgba(214, 214, 255, 0.42)", post: "#5a5599", globe: "#7d78bb", pad: "#8883cc", padSide: "#45408a" }),
  lit: Object.freeze({ top: "#ffeec4", shade: "#ffd183", side: "#c07a3c", edge: "#fffaf0", mark: "#e39a3f", post: "#e2a55c", globe: "#fffbe8", pad: "#fff6dc", padSide: "#d99343" }),
  lamp: "rgba(255, 226, 160, 0.75)", lampOff: "rgba(255, 226, 160, 0)",
  puff: "#d9d2ff", puffShade: "#9088cf",
  glass: Object.freeze(["#5a55b8", "#2b2770", "#171440"]), // from the light at its top to its foot
  glassLit: Object.freeze(["#7f8cff", "#3f45ae", "#23256b"]),
  rim: "rgba(214, 214, 255, 0.45)", rimLit: "#ffd766", gloss: "rgba(255, 255, 255, 0.55)", glossOff: "rgba(255, 255, 255, 0)",
  beam: "rgba(255, 226, 160, 0.38)", beamFar: "rgba(170, 165, 240, 0.20)", beamOff: "rgba(255, 226, 160, 0)", beamFarOff: "rgba(170, 165, 240, 0)",
  halo: "rgba(94, 240, 184, 0.42)", haloOff: "rgba(94, 240, 184, 0)",
  tag: "rgba(12, 11, 34, 0.82)",
  moreShade: "rgba(9, 8, 28, 0.38)", // behind a number on a ball: how many more gifts there are, the next level at the end of the road
  shadow: "rgba(30, 20, 60, 0.45)", shadowOff: "rgba(30, 20, 60, 0)",
  bigStar: "#ffd766", bigStarDeep: "#c98a2a", bigStarOff: "#7d78bb", bigStarOffDeep: "#4b4688",
  cardShade: "rgba(9, 8, 28, 0.88)", cardShadeOff: "rgba(9, 8, 28, 0)",
  ticket: "#1b1948", ticketStub: "#2b2870", ticketEdge: "rgba(214, 214, 255, 0.35)",
});

// The page RECORDS of the Star Book (ui/recordsPage.js): the paint of its trophies, and of one that still waits.
export const TROPHY = Object.freeze({
  gold: "#ffd766", goldDeep: "#c98a2a", goldLight: "#fff3c2", step: "#ffb347", stepDeep: "#e0662a",
  ice: "#bfe6ff", iceDeep: "#4f8fd6", flame: "#ff8a4c", flameCore: "#ffe08a", sun: "#ff9f6b", sunDeep: "#e8596a",
  target: "#f0564f", targetLight: "#fff4e6", gem: "#c9a4ff", gemDeep: "#7a4fd0", gemLight: "#f0e2ff",
  wait: "#39426c", // not won yet: its shape in the dark
  glow: "rgba(255, 215, 102, 0.30)", glowMid: "rgba(255, 215, 102, 0.10)", glowOff: "rgba(255, 215, 102, 0)",
  wire: "rgba(232, 236, 244, 0.28)", lamp: "#ffe6a3", lampGlow: "rgba(255, 226, 160, 0.42)", lampOff: "#2b3358",
});

// The room of the Star Book (ui/bookWorld.js): a bookcase in the evening light of the Star Road. Lists go from top to foot,
// or from the middle of a light outwards.
export const BOOK_LOOK = Object.freeze({
  wall: Object.freeze(["#171440", "#2b2770", "#5a55b8"]),
  light: Object.freeze(["rgba(127, 140, 255, 0.3)", "rgba(127, 140, 255, 0.1)", "rgba(127, 140, 255, 0)"]), // of the room
  shelfLight: Object.freeze(["rgba(127, 140, 255, 0.24)", "rgba(127, 140, 255, 0.08)", "rgba(127, 140, 255, 0)"]),
  paper: Object.freeze(["rgba(127, 140, 255, 0.15)", "rgba(127, 140, 255, 0.22)", "rgba(127, 140, 255, 0.29)"]), // the stars on the wall
  bar: Object.freeze(["rgba(5, 6, 10, 0.4)", "rgba(5, 6, 10, 0.16)"]), // the quiet ground of the top bar
  corner: Object.freeze(["rgba(5, 6, 10, 0)", "rgba(5, 6, 10, 0.3)"]), // where the wall meets a board
  shade: Object.freeze(["rgba(5, 6, 10, 0.5)", "rgba(5, 6, 10, 0)"]), // of a board on the wall under it
  board: Object.freeze(["#e39a3f", "#c07a3c", "rgba(192, 122, 60, 0.8)"]),
  boardTurn: Object.freeze(["rgba(23, 20, 64, 0.06)", "rgba(23, 20, 64, 0.6)"]), // it turns away from the light
  boardEdge: "#ffd183",
  behind: "rgba(5, 6, 10, 0.88)", // behind an open card
});

// The six robots of the free duel, ROOKIE to LEGEND (ui/robotRanks.js): from soft to fierce.
export const ROBOTS = Object.freeze([
  { body: "#b9c7dc", deep: "#7285a3", eye: "#5fd0ff" },
  { body: "#7fc4ea", deep: "#3a7ba8", eye: "#fff3c2" },
  { body: "#f2c063", deep: "#b0772a", eye: "#fff9e8" },
  { body: "#f08a4b", deep: "#a84a22", eye: "#ffe08a" },
  { body: "#8064c8", deep: "#46318a", eye: "#ff8fd0" },
  { body: "#e0484f", deep: "#8a1f35", eye: "#ffe08a" },
].map(Object.freeze));

// "#rrggbb" -> "rgba(r, g, b, a)". Non-hex input is returned unchanged.
export function withAlpha(hex, alpha) {
  const match = /^#([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!match) {
    return String(hex);
  }
  const value = parseInt(match[1], 16);
  const a = Math.min(1, Math.max(0, Number(alpha)));
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${a})`;
}
