# Design direction: Home and Settings (Blind Duel)

Version 0.1, draft. Task T-90 (Phase 8-D, round 1). Critic panel: T-91.
Inputs: `DESIGN.md`, `~/.claude/design.md`, `harness/design/come-back-loop.md`, `harness/PRD.md` Phase 8,
`harness/research/` (audit-home-screens, browse-reference-sites, mobile-game-home-apps, android-canvas-playbook),
before picture `harness/evidence/T-57/home-before-844x390.jpg`, Phase 2 mockups (quality bar).
Mockups: `harness/evidence/T-90/` (PNG at 844x390, 891x411 and 800x360, rendered at 2x; source `mockups.html`).

Units. "Design px" = px in the 891x411 box. "Real px" = CSS px on the screen after `designBoxTransform()`.
Box scale: 1.000 at 891x411, 0.947 at 844x390, 0.876 at 800x360. The three check sizes are these three.

---

## 1. North star and principles

A player of 10 to 16 opens the game and sees, in one look, **who they are** (their fighter, big, under a
spotlight), **what to do** (PLAY, the only lit button, under the right thumb) and **why to come back** (today's
goals, the Daily Duel, the next thing on the Star Road). Home is a stage, not a dashboard: black, one light, one
mint button, quiet grey text that only states facts. Settings is a calm control room a parent can read in ten
seconds: every option one tap, every state written as a word, nothing that leaves the game. Both screens must
look like the dark tower match and the Phase 2 mockups: the same blackout, the same mint, the same type.

Principles. Each has a check a reviewer can run on a render or in code.

1. **One loud thing.** Each screen has at most 1 filled accent control (Home: PLAY; Settings: none; dialogs:
   their safe button). Check: count filled `COLORS.accent` rects per render.
2. **PLAY wins by size and light.** On Home, PLAY's area is at least 1.3 times the area of every other drawn box
   (filled or outlined), and it is the only box with a glow. Check: layout test on `buildMenuLayout()`.
3. **Accent is a budget.** Accent-hue pixels are at most 8% of a Home render, and PLAY holds at least 60% of
   them. Full-strength accent appears only on: PLAY, the current selection (map chip, ON half of a toggle), done
   marks (goal check), the road bar and the star glyph. Check: accent-share script on the renders.
4. **Real-pixel type floor.** No text renders under 12 real px at 800x360, 844x390 and 891x411. Check: the
   kit's `label()` logs the real size; render sweep at the three sizes.
5. **Four sizes, two families.** A screen uses only `d1 32, d2 24, t1 16, t2 12` (plus `d0 56` on Result),
   Chakra Petch for display (titles, PLAY, names, the star count), Inter for everything else. Size 11 and 13 are
   gone. Check: design lint (no number literal passed as a size outside `tokens.js`).
6. **Touch in real px.** Every touch rect is at least 56x56 design px (49 real px at 800x360), touch rects are
   at least 10 design px apart (8.8 real px), and no touch rect starts within 48 design px of the left or right
   box edge. Check: layout tests for Home and Settings.
7. **One grid.** Home and Settings use one set of lines: left 48, right 843, band top 20, band bottom 76,
   content top 96, content bottom 384, gutter 24, row gap 12. Every box edge sits on a grid line or on a
   12 px step from one. Check: overlay render of the grid lines.
8. **Facts, not help.** A text string on Home or Settings is allowed only if it is a name, a value, a count, a
   condition (lock), a label of a control, or one of the two dialog bodies in 5.2 and 5.3. No instruction,
   tagline or meta line. Home draws at most 25 text strings in any state. Check: copy review of the string list
   per state.
9. **Never colour alone.** Every state shown by colour has a second sign: selected = 2 px stroke and text
   colour; locked = lock glyph and number; done = check glyph; toggle = the word ON or OFF in the active half.
   Check: greyscale render review.
10. **One tap to a duel.** From a cold start, one tap on PLAY starts a match (first launch: the tutorial match).
    Nothing opens by itself on Home. Check: browser run from a clean storage.
11. **Back always does something.** Dialog: closes with the safe answer. Settings: Home. Home: the app goes to
    the background. Match: pause. Check: back-key run on every screen (section 5.4).
12. **Motion from tokens, short and rare.** Every duration and easing comes from `MOTION` / `EASE`. Nothing on a
    control lasts over 250 ms; nothing loops on Home or Settings except the fighter's idle. Check: grep for
    number literals next to `dt` or `ms` in scenes.
13. **Press is visible.** Every tappable shows its pressed state for at least 90 ms before the screen changes.
    Check: frame capture of a PLAY tap.
14. **Settings apply at once and survive a restart.** No Save button. Check: toggle, reload, read the value.
15. **Nothing leaves the game from these screens.** No link, no browser, no store page. Privacy is shown in the
    game. Check: grep for `open(`, `href`, `Browser` in the two scenes.

---

## 2. Design system (tokens)

All values live in `src/theme/tokens.js`. "Keep" = exists today. "Add" = new name. "Change" = new value.

### 2.1 Colour roles
| Role | Token | Value | Status | Use |
|---|---|---|---|---|
| Field | `COLORS.bg` | `#05060a` | keep | Every screen background. `Game.js` clear colour must match (today `#0b1020`, audit 1) |
| Surface 1 | `COLORS.surface` | `rgba(255,255,255,0.03)` | keep | Rows, chips at rest |
| Surface 2 | `COLORS.surface2` | `rgba(255,255,255,0.06)` | keep | Secondary buttons, toggle track, plate |
| Surface 3 | `COLORS.surface3` | `rgba(255,255,255,0.10)` | add | Pressed highlight, OFF pill in a toggle |
| Dialog | `COLORS.dialog` | `#0d0f15` | add | Dialog panel and toast (opaque, over the scrim) |
| Scrim | `COLORS.scrim` | `rgba(5,6,10,0.82)` | add | Behind a dialog |
| Hairline | `COLORS.hairline` | `rgba(255,255,255,0.08)` | add | Unboxed block rules on Home |
| Line | `COLORS.line` | `rgba(255,255,255,0.12)` | keep | Row and chip strokes |
| Line strong | `COLORS.lineStrong` | `rgba(255,255,255,0.22)` | keep | Secondary button, outline button, dialog stroke |
| Ink 1 | `COLORS.text` | `#e8ecf4` | keep | Names, values, labels of controls |
| Ink 2 | `COLORS.muted` | `#8e97a8` | keep | Headers, counts, sub lines |
| Ink 3 | `COLORS.dim` | `#5d6577` | keep | **Disabled only.** Never for text that carries state (contrast 3.5:1) |
| Accent | `COLORS.accent` | `#5ef0b8` | keep | See principle 3 |
| Accent ink | `COLORS.accentInk` | `#06110d` | keep | Text on accent |
| Accent soft | `COLORS.accentSoft` | `rgba(94,240,184,0.12)` | add | Selected chip fill, ON pill fill (replaces `withAlpha(accent, 0.12)` in Menu:154) |
| Accent glow | `COLORS.accentGlow` | `rgba(94,240,184,0.45)` | keep | Primary glow sprite only |
| Accent base | `COLORS.accentBase` | `rgba(6,17,13,0.30)` | add | 4 px base under a primary (one press language with Pause, which uses the same value as `RESUME_BASE_SHADE`) |
| Team | `COLORS.p1`, `COLORS.p2` | `#ff5e57`, `#4ea3ff` | keep | Match and Result only. **Not on Home** (the hero name turns `text`, audit 8.9) |

Contrast on `bg` (computed, WCAG): text 17:1, muted 6.9:1, dim 3.5:1, accent 14:1; accentInk on accent 13:1;
muted on surface2 6.3:1. Small text uses text or muted only (both pass 4.5:1).

### 2.2 Type
| Token | Size (design px) | Family, weight | Role |
|---|---|---|---|
| `TYPE.d0` | 56 | Chakra Petch 700 | Result title only (keep) |
| `TYPE.d1` | 32 | Chakra Petch 700, tracking 0.16 em | PLAY on Home |
| `TYPE.d2` | 24 | Chakra Petch 700, tracking 0.12 to 0.16 em | Screen titles (SETTINGS), dialog titles, standard primary label |
| `TYPE.t1` | 16 | Inter 600/700, or Chakra Petch 700 for names and the star count | Row labels, secondary labels, hero name, dialog body (Inter 500, sentence case) |
| `TYPE.t2` | 12 | Inter 600/700, caps, tracking 0.1 em | Headers, counts, chip labels, sub lines, version |
| `TYPE.min` | 12 | | change (11 → 12): smallest design size |
| `TYPE.floorReal` | 12 | | add: smallest real size after the box scale |

**The floor after scale (how).** The kit computes the drawn size as
`drawPx = max(designPx, TYPE.floorReal / box.scale)` and draws in design space. So `t2` is 12 design px at
891x411, 12.7 at 844x390 and 13.7 at 800x360: always 12 real px. Every `t2` label needs 15% spare width in its
box (13.7 / 12 = 1.14). Sizes snap to 0.5 real px. This is option F1 + F2 of the playbook (section 5); F3 (draw
text in screen space) and F4 (higher backing resolution on menus) are allowed later and do not change the rule.
`font()` (tokens:105) keeps its signature; the kit adds `fontPx(designPx, scale)`.

### 2.3 Spacing and grid
| Token | Value | Status |
|---|---|---|
| `SPACE.s1..s7` | 4, 8, 12, 16, 24, 32, 48 | keep |
| `GRID.left` / `GRID.right` | 48 / 843 | add (side rule, below) |
| `GRID.bandTop` / `GRID.bandBottom` | 20 / 76 | add (top band: one 56 px touch row) |
| `GRID.top` / `GRID.bottom` | 96 / 384 | add (content area; 384 is 5 px above the 22 px gesture inset) |
| `GRID.gutter` | 24 | add (between columns) |
| `GRID.row` | 12 | add (between stacked boxes) |
| `SPACE.insetX`, `noTapX`, `insetTop`, `insetBottom` | 28, 40, 14, 22 | keep (tests pin them) |

**Side rule.** In real px: `side = max(40, safe inset + 8)`. The design box already keeps 28 px side insets
(coordinator, 2026-12-11), and the layout keeps every touch rect and every text at `GRID.left` 48 or more from
the box edge: 48 x 0.876 = 42 real px at 800x360, plus the letterbox. So the rule holds without a runtime clamp
on known phones. If a phone reports a cut-out inset over 34 real px, the kit clamps the touch rects (playbook
section 1 sketch); decoration may run under the cut-out.

### 2.4 Radii and hit sizes
| Token | Value | Status | Use |
|---|---|---|---|
| `RADII.panel` | 14 | keep | Dialog |
| `RADII.control` | 12 | keep | Buttons, chips, rows |
| `RADII.pill` | 22 | add | Icon pill (44 tall), toast uses 20 = height / 2 |
| `HIT.min` | 48 | keep | Smallest visual control height |
| `HIT.touch` | 56 | add | Smallest touch rect side (design px) |
| `HIT.gap` | 10 | change (8 → 10) | Gap between touch rects (8.8 real px at 800x360). Test needs ≥ 8: passes |
| `HIT.secondary` | 56 | change (48 → 56) | Secondary button, chip, row |
| `HIT.primary` | 64 | keep | Standard primary (dialog, Result, Pause) |
| `HIT.hero` | 88 | add | Home PLAY, minimum height |
| `HIT.icon` | 44 | add | Visual height of an icon pill inside a 56 touch rect |

### 2.5 Motion tokens
Durations from the sweep's shared vocabulary (browse-reference-sites, "Shared easing and timing").
| Token | Value | Status | Use |
|---|---|---|---|
| `MOTION.pressMs` | 90 | keep | Minimum visible press before the action fires |
| `MOTION.releaseMs` | 180 | keep | Press scale and highlight fade back |
| `MOTION.pressScale` | 0.96 | keep | |
| `MOTION.fadeMs` | 150 | keep | Scene change through black (total), toast in and out, dialog out |
| `MOTION.selectMs` | 200 | add | Toggle pill slide, chip selection |
| `MOTION.baseMs` | 250 | add | Dialog in, block entrance |
| `MOTION.revealMs` | 300 | keep | Fighter reveal on Home enter and on Locker change |
| `MOTION.slowMs` | 400 | add | Road bar step after a match |
| `MOTION.staggerMs` / `staggerMax` | 30 / 6 | add | Home blocks on enter |
| `MOTION.textDelayMs` | 100 | add | Text after its box |
| `MOTION.toastMs` | 2000 | add | Toast hold |
| `MOTION.risePx` | 8 | add | Entrance rise |
| `EASE.outQuad` | `t => 1 - (1 - t) ** 2` | add | Default: press, release, fades |
| `EASE.outQuart` | `t => 1 - (1 - t) ** 4` | add | Entrances |
| `EASE.inOutCubic` | `t < .5 ? 4t³ : 1 - (-2t + 2)³ / 2` | add | Movement A to B: toggle pill, bar fill |
| `EASE.backOut` | `1 + 2.70158(t-1)³ + 1.70158(t-1)²` | add | Reward landing only (star count tick, goal check). Never on PLAY |

---

## 3. Component library

All parts live in `src/ui/uiKit.js` (one kit). Scenes draw no button, chip, toggle or toast by hand.
States: **rest**, **pressed** (scale 0.96 at once, highlight `surface3` at 0 ms, both back over 180 ms
outQuad), **focused** (keyboard only, desktop tests: 2 px `text` ring 3 px outside the box), **disabled**
(`dim` label, no stroke change, no press, not in the hit list), **locked** (lock glyph plus condition; tap
plays a 200 ms 3 px shake and the click sound, no action).

| # | Part | Anatomy | Sizes | States | Replaces |
|---|---|---|---|---|---|
| 1 | **Primary button** | `accent` fill, radius 12, 4 px `accentBase` base, cached glow sprite (blur 28), label `d1` (hero) or `d2` (standard) Chakra Petch 700 in `accentInk`, optional sub line `t2` Inter 700 `accentInk` | hero ≥ 88 tall (Home PLAY), standard 64 | rest, pressed (base shrinks to 2 px, glow +20%), focused. Never disabled or locked | uiKit `button(kind "primary")` (B1) and Pause `drawPrimary` (B4): one look, one glow cache |
| 2 | **Secondary button** | `surface2` fill, 1 px `lineStrong`, radius 12, label `t1` Inter 700 `text`; optional sub `t2` muted; optional leading glyph 16 | 56 tall, width from the grid | all five | uiKit `button(kind "secondary")` (B2), the `highlight` variant B2h (removed: accent stroke means selection only), Pause B5 |
| 3 | **Outline button** | as 2 without fill | 56 | rest, pressed, focused, disabled | used for RESET PROGRESS and dialog RESET |
| 4 | **Icon pill** | touch 56 tall; visual 44 tall pill, radius 22, 1 px `lineStrong`, no fill; glyph 20 at x+24; label `t2` Inter 700 `text` | width 128 | rest, pressed, focused | `roundIcon()` (B3) and the HUD mute B7 later. The global rule "no control without a visible label" holds: the gear carries SETTINGS, back carries BACK |
| 5 | **Chip** | radius 12; rest: `surface` + 1 px `line`, label `t2` 700 `muted`; selected: `accentSoft` + 2 px `accent`, label `text`; locked: label muted on top, lock glyph + number + star below | 56 tall | rest, pressed, selected, locked | hand-drawn map chips (Menu:150-166) and Locker tiles later (characters thread) |
| 6 | **Toggle (ON/OFF)** | track 104x36, radius 18, `surface2`; two halves of 52 with the words OFF (left) and ON (right) in `t2` 700; the active half carries a 46x30 pill: ON = `accentSoft` + 1.5 px `accent`, OFF = `surface3` + 1.5 px `lineStrong`; active word `text`, other word `muted` | inside a row | rest, pressed (row), disabled; pill slides 200 ms inOutCubic | Pause toggle chips B6 (Pause may adopt it later, see 5.5) |
| 7 | **Segmented control** | the toggle generalised to 2 to 3 halves with words | inside a row | as 6 | not used on these screens (left-handed is ON/OFF by owner choice); defined so Pause and later settings reuse it |
| 8 | **Slider** | not built | | | Decision: on/off only (sweep "Volume": kids games skip sliders; costly on canvas) |
| 9 | **Row** | whole row is the touch target; `surface` fill, 1 px `line`, radius 12; label `t1` Inter 600 caps at x+20; trailing control right-aligned at x+w-20 (toggle, or a 2 px arrow glyph for a row that opens a dialog) | 56 tall, width from the grid | rest, pressed, disabled | new |
| 10 | **Progress bar** | track `surface2`, fill `accent`, radius h/2, no glow | 8 tall | static; animated step on return from a match (400 ms inOutCubic) | uiKit `bar()` (10 tall, live shadow) |
| 11 | **Unboxed block** | `t2` muted header, 1 px `hairline` rule, content rows; no panel | width from the grid | static | `panel()` for the road and goals on Home (the boxes that out-weighed PLAY, audit 3.1) |
| 12 | **Confirm dialog** | `scrim` full screen; panel `dialog` fill, 1 px `lineStrong`, radius 14, padding 32; title `d2`; body `t1` Inter 500 sentence case, at most 2 lines of at most 52 characters; buttons in one row, safe action = primary on the right, other action = outline on the left | 475 wide, height from content | open (fade 150 + rise 8 px 250 ms outQuart), close (fade 150); back and a tap on the scrim choose the safe action | new |
| 13 | **Toast** | pill 40 tall, radius 20, `dialog` fill, 1 px `lineStrong`, one `t2` 700 label, padding 24 | width from text, max 320 | in 150 ms, hold 2000, out 150; one at a time; never covers a control | the two hand toasts (Menu:182-186, Result:111-114) |
| 14 | **Back button** | icon pill (4) with a back arrow and BACK | 128x56 at (48, 20) | as 4 | Locker BACK (characters thread, handoff) |
| 15 | **Fighter stage** | spotlight cone + floor glow (2D, cached) + Three.js rig + plate (secondary-style box: name `t1` Chakra Petch, LOCKER `t2` muted right, new-item dot 4.5 r accent); the whole stage is one touch rect | rig 226 (55% of 411) | rest, pressed (plate), new-item dot | `spotlight()` + `renderHeroes()` + LOCKER button + the separate fighter tap area (audit 8.18) |
| 16 | **Label** | `label()` with the real-px floor (2.2), centred and right caps corrected for the trailing letter space (as Pause does) | | | uiKit `label()` |

Glyphs (drawn in the kit, 1.6 to 2 px strokes, `text` or `muted`): star, lock, check (in a circle), gear,
back arrow, right arrow, share, speaker (match HUD only).

---

## 4. Motion system

| Moment | What moves | Tokens | Reduced motion |
|---|---|---|---|
| Press (every tappable) | Scale to 0.96 and `surface3` highlight on pointer-down in the same frame. The action fires on pointer-up, but not before 90 ms after pointer-down. Back to rest over 180 ms outQuad. A finger that slides off cancels the press | pressMs, pressScale, releaseMs | Highlight only, no scale |
| Scene change | Through black, 150 ms total: 60 ms out (outQuad), switch at black, 90 ms in | fadeMs | Same (opacity only) |
| Home enter | Fighter reveal 300 ms (the match flicker); blocks rise 8 px and fade in 250 ms outQuart, 30 ms apart, at most 6; text 100 ms after its box; PLAY arrives with the first block, never last | revealMs, staggerMs, baseMs, textDelayMs, risePx | Fighter fades in 300 ms; blocks appear at once with a 150 ms fade |
| Home after a match (the one hero motion) | Road bar steps from the old to the new value, 400 ms inOutCubic; the star count ticks and lands with backOut; a goal that was done gets its check with backOut 250 ms | slowMs, baseMs | Bar steps (no overshoot), count shows the new value at once |
| Toggle | Pill slides 200 ms inOutCubic; words change colour at the midpoint; the click sound plays at once; VIBRATION ON buzzes once | selectMs | Pill moves at once (cross-fade 150) |
| Chip select | Stroke and fill change 200 ms outQuad | selectMs | Same (colour only) |
| Locked tap | 3 px horizontal shake, 200 ms, 2 cycles | selectMs | Stroke brightens to `lineStrong` for 200 ms, no shake |
| Dialog | Scrim fades 150; panel fades and rises 8 px 250 outQuart; closes with a 150 fade | baseMs, fadeMs, risePx | Fades only |
| Toast | Fade in 150, hold 2000, fade out 150 | fadeMs, toastMs | Same |

**Never animates:** the background, the spotlight cone, hairlines, headers, the version, the settings rows,
text content (except the star count after a match), anything in a loop except the fighter's idle (breathing,
blinks). No pulse or shimmer on PLAY. No entrance on Settings (it is a tool; rows are there at once).

**Reduced motion** (`settings.reduceFlashing`): ON means no translation, no scale, no loop other than the
fighter idle, no flicker (fades instead), no full-screen white frame, and nothing changes brightness more than
3 times in 1 second. Information is never removed: the bar still steps and the count still updates.
Default: on the first run the value is taken from `matchMedia("(prefers-reduced-motion: reduce)")` and saved;
after that the player's choice wins.

**Haptics map (H1)** through `@capacitor/haptics` (coordinator: added in this run's build), one module
`src/platform/haptics.js`, always guarded by `settings.vibration`:
| Event | Effect | Owner |
|---|---|---|
| VIBRATION switched ON | `impact Light`, once | this run (Settings) |
| Hit taken in a match | `impact Medium` | maps thread (handoff H-3) |
| Knockout | `impact Heavy` | maps thread (handoff H-3) |
| Match won | `notification Success` | this run (Result) or characters thread if it owns Result changes |
| Plain taps, PLAY, chips, toggles other than VIBRATION | none | |

---

## 5. Per-screen plan

### 5.1 HOME: two options for the owner

Shared by both options:
- Gear button = icon pill "SETTINGS" at (715, 20, 128, 56). It replaces the speaker; mute moves into Settings
  (the match HUD keeps its own mute).
- The fighter stage is one touch rect that opens the Locker; the plate under the fighter names the hero and
  says LOCKER. Hero name in `text`, not team red.
- Road and goals are **unboxed** blocks (hairline + text). The only boxes are controls.
- PLAY sub line = the bot rank (`VS HUNTER`); "FIRST TO 3" is dropped (a rule, not state).
- First launch: Daily is **locked** (outline tile, lock glyph, DAILY DUEL, AFTER 1 DUEL) until `tutorialDone`.
  Reason: a Daily played first skips the tutorial for ever (audit 5). Locked, not hidden, so the grid does not
  change between states.
- Locked map chip: lock + star count; a tap shakes it. The toast "DEPOT OPENS AT 15 STARS" is removed.
- Toast slot is fixed per option and covers nothing. Only one toast exists on Home: COPIED (after SHARE falls
  back to the clipboard).

#### Option 1 "Centre stage" (today's arrangement, repaired)
Mockups: `home-option1-mid-{844x390,891x411,800x360}.png`, `home-option1-first-844x390.png`.
Three columns on one grid: 48..288 | 312..579 | 603..843 (gutters 24, margins 48, symmetric).

| Element | x | y | w | h | Tappable | Notes |
|---|---|---|---|---|---|---|
| DAY n (t2 muted, left) | 48 | 48 (centre) | - | - | no | hidden while `dayCount` is 0 |
| Wordmark BLIND DUEL (d2, centre) | 445.5 | 48 (centre) | - | - | no | hidden while the toast shows (toast slot) |
| Toast slot | 445.5 centre | 28 | ≤ 320 | 40 | no | |
| Settings | 715 | 20 | 128 | 56 | yes | |
| Locker stage (touch) | 48 | 96 | 240 | 288 | yes | fighter x 168, feet 316, rig 226 |
| Plate (inside the stage) | 88 | 328 | 160 | 56 | (stage) | |
| PLAY | 312 | 96 | 267 | 120 | yes | 32 040 px² |
| Map chips | 312 / 405 / 498 | 228 | 81 | 56 | yes | gaps 12 |
| Daily | 312 | 296 | 267 | 88 | yes | 23 496 px² (PLAY = 1.36x) |
| Road block | 603 | 96 | 240 | 120 | no | hairline y 96, header and count y 116, bar y 140 (8), NEXT y 176, item y 198, "n TO GO" right y 198 |
| Goals block | 603 | 228 | 240 | 156 | no | hairline y 228, TODAY y 248, rows y 284 / 320 / 356 |

Touch check: smallest touch 56; gaps: chips 12, chips to PLAY 12, chips to Daily 12, stage to centre column 24;
all x in 48..843, y in 20..384. Passes principles 2 and 6.
Fails research rule P3 (thumb zone): PLAY's centre (445.5, 156) is 513 design px from the bottom right corner.
Text strings, mid state: 29 (over the cap of 25: Option 1 must drop the STAR ROAD and NEXT headers if chosen).

What moved compared with today, and why:
| Change | Why (audit) |
|---|---|
| One symmetric grid; columns 240 / 267 / 240, gutters 24 | 3.1 items 1-7: three top lines, uneven gutters 72 / 29, composition 19 px off centre |
| PLAY 251x76 → 267x120; aligned with the road block (top 96) | 3.1: each right panel was bigger than PLAY |
| Road and goals panels → unboxed blocks | 3.1 weight table: right column 18% of the screen |
| Map row width = PLAY width (no 2.5 px overhang, no half pixels) | 3.1 item 1 |
| 46 px toast hole removed; Daily sits 12 under the chips | 3.1 item 5 |
| Fighter rig 150 → 226; one stage target; name white | 8.17, 8.18, 8.9 |
| Speaker → SETTINGS pill | 7: Settings entry, sound moves inside |

#### Option 2 "Corner PLAY" (recommended)
Mockups: `home-option2-mid-{844x390,891x411,800x360}.png`, `home-option2-first-{...}.png` (first launch),
`home-option2-daily-844x390.png` (daily done, toast), `home-option2-all-844x390.png` (all unlocked).
Left: the stage. Right: two columns, A 416..588 and B 600..843. PLAY with its map chips sits bottom right.

| Element | x | y | w | h | Tappable | Notes |
|---|---|---|---|---|---|---|
| Wordmark BLIND DUEL (t1 display, tracked) | 48 | 38 (centre; 48 while `dayCount` is 0) | - | - | no | |
| DAY n (t2 muted) | 48 | 62 (centre) | - | - | no | hidden while `dayCount` is 0 |
| Toast slot | 445.5 centre | 28 | ≤ 320 | 40 | no | top band, between wordmark and gear |
| Settings | 715 | 20 | 128 | 56 | yes | |
| Locker stage (touch) | 48 | 96 | 344 | 288 | yes | fighter x 220, feet 316, rig 226 |
| Plate (inside the stage) | 140 | 328 | 160 | 56 | (stage) | |
| TODAY block | 416 | 96 | 427 | 120 | no | header y 106, hairline y 124, rows y 148 / 176 / 204: check r 8 at x 424, label x 442, count right at 843 |
| Road line (col A) | 416 | 224 | 172 | 56 | no | star (423, 240), count x 436; "NAME AT n" right at 588; bar (416, 264, 172, 8) |
| Map chips (col B) | 600 / 685 / 770 | 224 | 73 | 56 | yes | gaps 12 |
| Daily (col A) | 416 | 296 | 172 | 88 | yes | 15 136 px² |
| PLAY (col B) | 600 | 296 | 243 | 88 | yes | 21 384 px² (1.41x Daily); centre (721.5, 340) is 184 design px from the bottom right corner |

Touch check: smallest touch 56; gaps: chips 12, chips to PLAY 16, Daily to PLAY 12, stage to right column 24;
all x in 48..843, y in 20..384. Text strings: first launch 23, mid 25, daily done 25, all unlocked 22.

What moved compared with today, and why:
| Change | Why |
|---|---|
| PLAY from centre-top to bottom right, under the right thumb, chips directly above it | Thumb zone; 4 of 4 landscape lobbies in the sweep (Brawl Stars, Fall Guys, KartRider, CoD) |
| Fighter is the biggest thing: stage 344 wide, rig 150 → 226 (55% of the height) | "Me" on the screen (research P1, audit 9) |
| Goals move top right as an unboxed TODAY block; road shrinks to one line (count, next item, bar) | Research P4, P5: one number and one bar for progress; the full road is a later surface |
| Daily sits beside PLAY as the second, quieter action | The brief's "PLAY group with the Daily" |
| Title shrinks to a t1 wordmark top left | Frees the top band; identity stays |
| Speaker → SETTINGS pill | Same as option 1 |

#### States (both options; mockups show option 2)
| State | PLAY sub | Chips | Daily tile | Road | Goals | Other |
|---|---|---|---|---|---|---|
| First launch (`tutorialDone` false, 0 stars) | VS ROOKIE | TOWER selected; DEPOT lock 15; SPIRE lock 52 | **locked**: outline, lock, DAILY DUEL, AFTER 1 DUEL; tap shakes | ★ 0, BEANIE AT 4, empty bar | 3 rows at 0 | no DAY, no dot |
| Mid progress | VS {rank} | unlocked maps plain, selected one in accent | open: DAILY DUEL, #n · MAP, TWIST | ★ n, NEXT AT m, bar | rows with counts, done rows checked and muted | DAY n; plate dot when an unlock is unseen |
| Daily done | VS {rank} | as mid | share glyph, SHARE, DAILY #n, check + WON 3-1 (or LOST 1-3); tap shares | as mid | daily goal checked | COPIED toast after a clipboard share |
| All unlocked | VS {rank} | all three plain or selected | as mid | ★ n, ROAD DONE (option 2) / ROAD COMPLETE (option 1), full bar | as mid | "EVERY STAR STILL COUNTS" is removed (not true, audit 5) |
| Over midnight | Home re-reads the day on focus and on each Daily tap; a tap on a stale Daily first refreshes the tile (audit 5) | | | | | |
| No WebGL | The stage draws a 2D disc in the hero colour with the plate (audit 5, AGENTS.md fallback rule) | | | | | |

#### Recommendation: Option 2
It is the only option that meets the thumb-zone pattern, makes the fighter the heaviest thing, and stays under
the 25-string cap without cutting content. Option 1 keeps today's muscle memory but needs PLAY at 120 px tall to
beat the side columns, and still needs a grip change to reach PLAY. The owner picks on the mockups (A-57).

### 5.2 SETTINGS
Mockups: `settings-{844x390,891x411,800x360}.png`, `settings-reset-confirm-{...}.png`,
`settings-privacy-844x390.png`. One page, no scroll, no tabs, no Save. Reached by the SETTINGS pill on Home.

| Element | x | y | w | h | Control | Key / action | New code |
|---|---|---|---|---|---|---|---|
| BACK | 48 | 20 | 128 | 56 | back button | to Home | Settings scene |
| Title SETTINGS (d2, centre) | 445.5 | 48 | - | - | - | - | |
| SOUND EFFECTS | 48 | 96 | 385 | 56 | row + toggle | `soundEnabled` (exists) → `audioManager.setEnabled` | none beyond the scene |
| MUSIC | 48 | 164 | 385 | 56 | row + toggle | `musicEnabled` (exists) → `musicManager.setEnabled` | none beyond the scene |
| VIBRATION | 48 | 232 | 385 | 56 | row + toggle | `vibration` (new, default true) | `src/config/settings.js`, `src/platform/haptics.js`, `@capacitor/haptics` (build adds it) |
| LEFT-HANDED | 458 | 96 | 385 | 56 | row + toggle | `leftHanded` (new, default false): mirrors stick and SHOOT/JUMP in the match | `settings.js`; match control positions (`src/scenes/TowerScene.js:24-26, 317`, see 5.5) |
| REDUCE FLASHING | 458 | 164 | 385 | 56 | row + toggle | `reduceFlashing` (new; first run from the system setting) | `settings.js`; readers in the match effects (handoff H-2) and the kit motion |
| PRIVACY | 458 | 232 | 385 | 56 | row + arrow | opens the privacy dialog | Settings scene |
| RESET PROGRESS | 458 | 320 | 385 | 56 | outline row | opens the reset dialog (5.3) | `resetProgress()` in `src/config/progress.js` |
| VERSION 1.0.0 (t2 muted) | 48 | 348 (centre) | - | - | - | from the build (`versionName`, injected at build time) | Vite `define` |

Order: frequent to rare, sound first, legal and destructive last; RESET is last, 32 px under the rows above it
(research 6.2: at least 24), outline only, never accent or red.
Touch check: rows 56 tall, 12 apart vertically, columns 25 apart; x 48..843; y 20..376. Width check at 800x360:
the longest label REDUCE FLASHING (t1 at 16 real px = 18.3 design px, about 190 design px) + toggle 104 + 52
padding = 346 ≤ 385.

**Settings keys.** `tests/settings.test.js` pins the five keys exactly (`toEqual`, lines 43-49, 66-72). The
three new keys (`vibration`, `leftHanded`, `reduceFlashing`) extend `normalizeSettings` and change those two
expectations (an edit to an existing test, not a new file). `controlScheme` stays (dead key, audit 7; removal
is not in scope). Volumes stay at their saved values; no volume UI.

**Privacy dialog (in game, no link).** Title PRIVACY; four sentences, each one line, each true today:
"No ads, and nothing to buy." / "No account. The game collects nothing." / "Your progress is saved on this phone
only." (true since `allowBackup=false`, coordinator 2026-12-11) / "Share sends only the result text you see."
One primary CLOSE. The launch thread must keep `docs/PRIVACY.md` saying the same (handoff H-5).

**How this fits "no help text".** The privacy sentences and the reset body are the content of a screen the
player opened on purpose to read them; they are facts about the game, not instructions on how to use the UI.
The rule in principle 8 names these two bodies as the only sentences allowed. Nothing on Settings explains a
control: each row label is the setting's name, each state is a word.

### 5.3 Reset confirm
| Element | x | y | w | h |
|---|---|---|---|---|
| Scrim | full screen | | | |
| Panel | 208 | 76 | 475 | 260 |
| Title START OVER? (d2) | 240 | 120 (centre) | - | - |
| Body line 1 (t1, Inter 500, text) | 240 | 168 | - | - |
| Body line 2 (t1, Inter 500, muted) | 240 | 194 | - | - |
| RESET (outline) | 240 | 244 | 128 | 56 |
| KEEP PROGRESS (primary, standard) | 384 | 240 | 267 | 64 |

Body: "You lose {stars} stars, {unlocks} unlocks and {days} days played." / "Settings stay. This cannot be undone."
(numbers from the save; at least 2 numbers, research rule 30). Two steps on two positions: the RESET PROGRESS
row (bottom right) then RESET in the dialog (left); the safe button sits on the right, nearer the first tap.
Back, Escape and a tap on the scrim choose KEEP PROGRESS. RESET PROGRESS is disabled while the save equals a
fresh save (nothing to lose). After RESET: clear `progress_v1`, `selected_character`, `selected_character_p2`,
`versus_match_mode` (playbook 7); keep `settings`; go to Home in the first-launch state with no toast.

### 5.4 Back behaviour
The launch thread's handler is merged: `src/platform/back.js` (`@capacitor/app` backButton, phone-verified):
`versus` → pause, `menu` → minimize the app, any other scene → `switchScene("menu")`. So Settings → Home and
Locker → Home already work on Android. No Android change is needed.

| Screen | On-screen | Android back / Escape |
|---|---|---|
| Home | none | app goes to the background, no confirm (back.js "minimize") |
| Settings | BACK → Home | Home (back.js default) |
| Settings, dialog open | KEEP / CLOSE | **closes the dialog with the safe answer** (needs the hook below) |
| Locker | BACK → Home | Home (back.js default) |
| Match | pause button | pause; second back resumes (back.js "pause") |
| Result | MENU | Home |

Web-side hook (this run, WP-INT): `backAction()` first asks the scene: if `game.currentScene.onBack?.(game)`
returns true, the scene handled it (Settings closes its dialog); otherwise the table above applies. The same
call serves Escape on desktop, so the browser and the phone behave the same.

### 5.5 Cross-screen checklist (Locker, Result, Pause)
| Screen | Change only to match | File owner | Route |
|---|---|---|---|
| Locker | BACK becomes the kit back button at (48, 20, 128, 56); DONE removed or made a 64 standard primary; tiles become kit chips (56 tall, accentSoft selected); fighter at the same x/feet/rig as Home option 2 (x 220, feet 316, rig 226) so it does not jump on open; right edges on 843; name in `text` | characters thread (`src/scenes/LockerScene.js`) | handoff H-1 |
| Result | Primary uses the kit primary (64); MENU uses the kit secondary (56); toast uses the kit toast; road panel uses the same road parts as Home; no size 11 or 13; star rows show all rows or a total | this run (`src/scenes/GameOverScene.js` is not claimed by another thread) | WP-INT |
| Pause | SFX and MUSIC chips may adopt the kit toggle; RESUME and QUIT keep their geometry (pinned by `tests/versusPause.test.js`) | this run (`src/ui/VersusPauseOverlay.js`) | WP-INT, optional |
| Match controls | LEFT-HANDED mirrors `STICK` and `BTN_SHOOT` / `BTN_JUMP` and the stick zone | `src/scenes/TowerScene.js` is not in another thread's list; coordinator to confirm | WP-SET or handoff |
| Match effects | REDUCE FLASHING: reveal flicker → fade, no white frame, no shake; haptics on hit and knockout | maps thread (`src/tower/*`), characters thread (`versusHeroLayer.js` rim flicker) | handoffs H-2, H-3 |

### 5.6 Handoff requests (files this run does not own)
| Id | To | File | Change | Reason |
|---|---|---|---|---|
| H-1 | characters thread | `src/scenes/LockerScene.js` | kit back button, kit chips, same fighter position as Home, DONE 64 or gone | 5.5 |
| H-2 | maps thread, characters thread | `src/tower/*` effects; `src/scenes/versus/versusHeroLayer.js` | read `settings.reduceFlashing`: flicker → 300 ms fade, no full-screen white, no shake, ≤ 3 brightness changes per second | principle 12, motion 4 |
| H-3 | maps thread | `src/tower/*` hit and knockout events | call `haptics.hit()` / `haptics.ko()` from `src/platform/haptics.js` | haptics map |
| H-4 | characters thread | `src/theme/playerRoster.js` | expose the storage keys of the selected fighter so `resetProgress()` clears them through one function | 5.3 |
| H-5 | launch thread | `docs/PRIVACY.md`, `docs/STORE.md` | keep the four in-game sentences and the store text in step; declare the Share feature in Data safety | 5.2 |

---

## 6. Phased build plan

WP tasks are in `harness/TASKS.md` (added by the orchestrator at the end of T-91). Proposed WPs, with disjoint
`owns`:

| WP | Phase | Owns | Delivers | Depends |
|---|---|---|---|---|
| WP-1a Tokens | 8-1 | `src/theme/tokens.js`, `tests/tokens.test.js` | 2.1 to 2.5: new colours, `GRID`, `HIT.touch/hero/icon`, `HIT.gap 10`, `TYPE.min 12`, `TYPE.floorReal`, `fontPx()`, `MOTION` additions, `EASE` | - |
| WP-1b Kit | 8-1 | `src/ui/uiKit.js` | components 1 to 16 with states, press hold 90 ms, press cancel on slide-off, glow sprite cache, toast, dialog, real-px `label()` | WP-1a |
| WP-1c Render rig and lint | 8-1 | `scripts/render-screens.mjs`, `scripts/design-lint.mjs`, `scripts/design-lint.allow.json`, `dev/screens.html` | PNGs of Home (4 states) and Settings (rest, reset dialog, privacy dialog) at 844x390, 891x411 and 800x360 through the dev page with fixture saves; design lint (raw colours, raw sizes and radii, font strings, size literals under 12) with a self-test; accent-share count; copy lint (no "!", no em dash, no "Are you sure") | - (uses Playwright from a scratch folder, or adds it as a devDependency with the owner's yes) |
| WP-3a Home | 8-3 | `src/scenes/MenuScene.js`, `tests/menuLayout.test.js` (home cases) | the chosen option, all states, settings entry, Daily lock, fallback disc | WP-1b, A-57 |
| WP-3b Settings | 8-3 | `src/scenes/SettingsScene.js` (new), `src/config/settings.js`, `tests/settings.test.js`, `src/platform/haptics.js` (new), `src/config/progress.js` (`resetProgress()`), `tests/progress.test.js` (reset case) | 5.2, 5.3; layout builder `buildSettingsLayout()` tested in `tests/menuLayout.test.js` cases added by WP-INT | WP-1b |
| WP-INT | 8-3 | `src/main.js`, `src/core/Game.js`, `src/platform/back.js`, `src/scenes/GameOverScene.js`, `src/ui/VersusPauseOverlay.js`, `src/scenes/TowerScene.js` (hand swap only, if the coordinator confirms), `tests/menuLayout.test.js` (settings cases), `DESIGN.md` (stale lines 46-47, 50) | register the scene, fade through black, `onBack` hook, Result and Pause matching edits, version define, reduced-motion read, the phase panel | WP-3a, WP-3b |

New test files: none. All test changes are edits to existing files (owner rule).

---

## 7. Review rubric

Score 0 to 3 per item. Pass: no 0, every ★ item at 3, average at least 2.3.

| # | Item | A 3 looks like | Check |
|---|---|---|---|
| T1 ★ | Tokens | No raw colour, size, radius, duration or font string in `MenuScene.js`, `SettingsScene.js`, `GameOverScene.js` | design lint = 0 |
| T2 | Type | Only d1 / d2 / t1 / t2 (d0 on Result); display face only for titles, PLAY, names, star count; ≤ 4 sizes per screen | lint + render |
| T3 | Colour | Principle 3 budget holds; no team red on Home; `dim` only on disabled | accent-share script, grep |
| T4 | Layout | Every edge on the grid (2.3); rect tables in 5.1 / 5.2 match the code within 0.5 px | grid overlay render; layout test |
| V1 | Coherence | Home and Settings next to the match and the Phase 2 menu read as one game | PNG pairs |
| V2 | Reuse | No button, chip, toggle, row, toast or dialog drawn outside the kit | grep for `roundRect` and `fillText` in scenes |
| V3 | Restraint | ≤ 1 filled control per screen; ≤ 25 strings on Home; no panel behind road or goals; no chevrons except the PRIVACY arrow | render review, string count |
| M1 | Motion presence | Press on every tappable; Home enter and after-match bar step exist; fade through black on every scene change | frame captures |
| M2 | Motion quality | Values from `MOTION` / `EASE` only; backOut only on the star count and goal check | grep |
| M3 ★ | Reduced motion | With REDUCE FLASHING on: no scale, no rise, no shake, no flicker; nothing lost | renders with the flag |
| H1 | Haptics | Only the map in section 4; none on plain taps; off when VIBRATION is off | code review |
| A1 ★ | Touch | Touch rects ≥ 56 design px, ≥ 10 apart, x in 48..843, at all three sizes | layout tests |
| A2 ★ | Contrast | Text tokens ≥ 4.5:1 on their surface (table 2.1); `dim` never carries state | contrast script |
| A4 ★ | Small widths | No clipping or overlap at 800x360 with the 12 real px floor; numbers never cut | 800x360 renders |
| R1 ★ | No regressions | One tap to a match; Locker, Result, Pause, Daily, Share, map pick still work; back per 5.4 | browser run + back-key run |
| U1 ★ | Tests | `npm test` and `npm run build` pass; edited tests cover the new layout and keys | command output |
| C1 | Copy | Caps labels of 1 to 3 words; no "!", no em dash, no "Are you sure"; only the two dialog bodies are sentences | copy lint |
| G1 | First launch safe | Daily cannot start before `tutorialDone`; PLAY starts the tutorial | browser run from a clean save |
| G2 | Settings truth | Each toggle changes the game within 100 ms and survives a reload; privacy sentences are true | browser run |
| G3 | Reset safety | Two actions on two positions; back and scrim keep; settings survive; Home returns to first launch | browser run |

---

## 8. Open questions

Critical only. Each goes to `harness/PRD.md` Open questions with its default (orchestrator).
1. **Home option.** Default: Option 2 "Corner PLAY". The owner picks on the mockups (A-57).
2. **Who owns `src/scenes/TowerScene.js`** for the LEFT-HANDED swap (3 constants and the stick zone)? Default:
   this run (WP-INT), unless the maps thread claims it; then handoff.
3. **REDUCE FLASHING in the match** depends on the maps and characters threads (H-2). Default: the Settings row
   ships and the kit honours it on Home and Settings; the match effects follow when H-2 lands. If H-2 is refused,
   the row stays (it already removes flicker in menus) and the gap is logged in BUGS.md.

---

## 9. Appendix: decisions log

| Topic | Decision | Source |
|---|---|---|
| Accent | Mint `#5ef0b8` stays the one accent | DESIGN.md, Phase 2 owner pick |
| Smallest type | 12 real px after scale (`floorReal`), sizes 11 and 13 removed | audit 3.4; playbook 5 F1 + F2 |
| Touch size | 56 design px touch (49 real at 800x360), gaps 10 | research rule 17; audit 3.4 |
| Third check size | 800x360 joins 891x411 and 844x390 | playbook 5; research 9 |
| Settings entry | SETTINGS icon pill top right replaces the speaker; mute lives in Settings and the match HUD | sweep, Settings patterns |
| Settings shape | One page, two columns of rows, no scroll, no tabs, no Save | sweep 1a, 1g, 3 |
| On/off control | Toggle with the words OFF and ON, active half outlined | sweep 4, 12 (never colour alone) |
| Volume | No sliders; on/off only | sweep "Volume" |
| Left-handed | ON/OFF toggle, not a segmented LEFT/RIGHT | owner's option list 2026-12-11 |
| Reduced flashing | ON/OFF, first value from `prefers-reduced-motion` | playbook 4 |
| Replay tutorial, language, control size | Not in this phase | not asked; no string table |
| Privacy | Four sentences in a dialog, no link out | owner; Families policy reading (research 7) |
| Backup | `allowBackup=false` done, so "saved on this phone only" is true | coordinator 2026-12-11 |
| Reset | Last row, outline, dialog with numbers, safe primary on the right, RESET outline on the left | research 6.2 |
| Daily on first launch | Locked until the first duel is done | audit 5 |
| Road and goals on Home | Unboxed blocks; one line of road in option 2 | audit 3.1; research P4 |
| Hero name colour | `text`, not team red | audit 8.9 |
| Back | Via `src/platform/back.js`; scene `onBack()` hook for dialogs; Home minimizes with no confirm | coordinator 2026-12-11; playbook 2 |
| Haptics | `@capacitor/haptics`, one module, map in section 4 | coordinator 2026-12-11 |
| Side insets | Box keeps 28 px; layout keeps touch at 48 design px | coordinator 2026-12-11; playbook 1 |
| Primary base | 4 px `accentBase` under every primary, glow from a cached sprite | Pause B4, audit 2 |
| Copy | CAPS labels; no "!", no em dash; dialog bodies sentence case | owner brief; research 6.1 |

---

## 10. Critique log

Filled by T-91.

| # | Critic | Point | Verdict (adopted / partly / rejected) | Change or reason |
|---|---|---|---|---|
