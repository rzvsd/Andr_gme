# Design direction: Home and Settings (Blind Duel)

**Superseded for Home on 2026-12-23 (T-360):** the owner asked for a lobby as in the best mobile games, with a richer
menu structure and smooth motion. `harness/design/lobby.md` wins over this file for Home, the menu structure and menu
motion. Of this file the kit parts, Settings, the touch sizes, the text floor and the token rules still hold. The
Home grid, "nothing loops on Home", "nothing 2D over the stage", "nothing opens by itself" and the 250 ms limit on a
control no longer hold for Home.

Version 1.0, final. Task T-90 drafted v0.1 (Phase 8-D, round 1); T-91 applied the critic panel (section 10).
Inputs: `DESIGN.md`, `~/.claude/design.md`, `harness/design/come-back-loop.md`, `harness/PRD.md` Phase 8,
`harness/research/` (audit-home-screens, browse-reference-sites, mobile-game-home-apps, android-canvas-playbook),
before picture `harness/evidence/T-57/home-before-844x390.jpg`, Phase 2 mockups (quality bar), critics
`harness/evidence/T-91/critic-{player,design,platform}.md`.
Mockups: `harness/evidence/T-90/` (PNG at 844x390, 891x411 and 800x360, rendered at 2x; source `mockups.src.html`,
built by `render-mockups.mjs`). Option 2 and Settings PNGs are v1.0. Option 1 PNGs are the v0.1 renders (reference only).
Grid overlays: `harness/evidence/T-91/grid-*.png`. Accent measure: `harness/evidence/T-91/accent-share.{py,txt}`.

**Version 1.3 (2026-12-22, T-99):** the owner found the menu "too simple, too plain". `harness/design/menu-world.md` now
wins over this file on the background, panels, logo, map chips, Star Road and PLAY. "Black, one light" (section 1), the
black field and "the background never animates" no longer hold for the menu. PLAY first, one filled mint button per
screen, the grid, touch sizes and text limits stay.

Units. "Design px" = px in the 891x411 box. "Real px" = CSS px on the screen after `designBoxTransform()`.
Box scale: 1.000 at 891x411, 0.947 at 844x390, 0.876 at 800x360. These are the three check sizes.
800x360 is the smallest supported viewport (2.2).

---

## 1. North star and principles

A player of 10 to 16 opens the game and sees, in one look, **what to do** (PLAY, the only lit button, under the
right thumb), **who they are** (their fighter, big, under a spotlight) and **why to come back** (the Star Road
count and next unlock, today's goals with their reward, the Daily Duel). The order is fixed: PLAY first, fighter
second, everything else quiet. Home is a stage, not a dashboard: black, one light, one mint button, grey text
that only states facts. Settings is a calm control room a parent can read in ten seconds: every option one tap,
every state written as a word, nothing that leaves the game. Both screens must look like the dark tower match
and the Phase 2 mockups: the same blackout, the same mint, the same type.

Principles. Each has a check a reviewer can run on a render or in code. "Kit log" = the DEV-only
`window.__kitLog` list of `{ text, realPx, kind, rect, owner }` the kit writes each frame (WP-1b).

1. **One loud thing.** At most 1 filled `COLORS.accent` control per screen (Home: PLAY; Settings: none; each
   dialog: its safe button). Check: kit log, count entries with `kind: "primary"`.
2. **PLAY wins by size and light.** On Home, PLAY's area is at least 1.3 times the area of every other drawn box
   (filled or outlined; the stage is a touch rect, not a drawn box), and PLAY is the only thing with an accent-hue
   glow. Check: layout test on `buildMenuLayout()`; the accent check (3).
3. **Accent is a budget, measured outside the stage.** Mint pixels (hue 144 to 180 degrees, saturation > 0.25,
   value > 0.35, glow included) outside the stage rect are at most **7%** of all pixels of a Home render, and the
   PLAY rect grown by 16 design px holds at least **85%** of them. Measured on the v1.0 mockups: mid progress
   844x390 **6.19%** (PLAY 93%); 891x411 6.15%; 800x360 5.95%; first launch 5.90%; daily done 6.07%; all unlocked
   6.57% (PLAY 88%). Full-strength accent appears only on: PLAY, the selected chip stroke, the ON pill stroke, a
   done check, the road bar fill, the road star glyph and the new-item dot. The stage has no accent-hue glow:
   the floor glow is `COLORS.floorGlow` (grey). Check: `accent-share.py` (ported into the WP-1c rig) on the four
   Home states at the three sizes.
4. **Text floor in real px.** At 800x360, 844x390 and 891x411 every text renders at its token value in real px
   (t2 = 12, t1 = 16, d2 = 24, d1 = 32), within 0.5 px, so no text is under 12 real px. Check: kit log `realPx`
   for every entry, at the three sizes (method in 2.2).
5. **Four sizes, two families, one weight per role.** Sizes `d1 32, d2 24, t1 16, t2 12` (plus `d0 56` on
   Result). Chakra Petch 700 for display (titles, PLAY, the fighter name, the star count). Inter 600 for every caps
   label. Inter 500 for dialog body (sentence case). No other weight. Tracking: `TYPE.trackDisplay 0.12` em on
   display, `TYPE.trackCaps 0.10` em on caps, 0 on body. Check: design lint (no size, weight or tracking literal in
   the three scenes) and kit log.
6. **Touch in design px.** Every Home and Settings touch rect is at least `HIT.touch` 56x56, touch rects are at
   least `HIT.touchGap` 10 apart, and every touch rect lies inside x 48..840 (`GRID.left`..`GRID.right`).
   `SPACE.noTapX` 40 stays the hard floor that existing tests pin; 48 is the layout rule. Check: layout tests on the
   exact touch rects the kit hit-tests (no implicit padding, E-23).
7. **One grid that can fail.** 12 columns from 48 to 840: column n starts at `colX(n) = 48 + 68n` and ends at
   `colX(n) + 44`; a span of k columns is `68k - 24` wide. Every box and touch rect on Home and Settings starts on
   a column start and ends on a column end, with three named exceptions: (a) a row of n equal controls (map chips)
   starts on a column start, ends on a column end and has inner gaps of exactly `HIT.touchGap`; (b) a child inside
   another box (plate in the stage, toggle in a row, glyphs) is placed by the parent's padding; (c) dialog content
   sits on the dialog's inner box (panel inset 32). Vertically every box edge is a multiple of 4, boxes sit inside
   the band (20..76) or the content area (96..384), and stacked boxes are exactly `GRID.row` 12 apart (one named
   exception: the 40 px gap above the Settings bottom line). Check: layout test asserts these for every rect of
   `buildMenuLayout()` and `buildSettingsLayout()`; overlay renders `harness/evidence/T-91/grid-*.png`.
8. **Facts, not help.** A string is one kit `label()` call. On Home and Settings a string is allowed only if it
   is a name, a value, a count, a condition (lock), a control label, or one of the four dialog bodies (reset 5.3,
   privacy 5.2, about 5.2, Daily result 5.1). No instruction, tagline or meta line. Home draws at most 25 strings
   in any state (v1.0: first launch 24, mid 25, daily done 25, all unlocked 24). Check: kit log string count per
   state; copy review.
9. **Never colour alone.** Every state shown by colour has a second sign: selected = 2 px stroke plus `text`
   label; locked = lock glyph plus "AT n"; done = check glyph; toggle = the active word in a pill. Check:
   greyscale render review.
10. **One tap to a duel.** From a cold start, one tap on PLAY starts a match (first launch: the tutorial match).
    Nothing opens by itself on Home. Check: browser run from clean storage.
11. **Back always does something.** Dialog: closes with the safe answer. Settings: Home. Home: app to the
    background (web: nothing). Match: pause. Check: back run on every screen, desktop Escape and Android (5.4).
12. **Motion from tokens, short and rare.** Every duration and easing comes from `MOTION` / `EASE`. Nothing on a
    control lasts over 250 ms. Nothing loops on Home or Settings except the fighter's idle. The Home entrance
    plays only on a cold start and after a match. Check: design lint flags any number literal passed to the kit's
    motion helpers or used as a duration in the three scenes.
13. **Press is visible.** Every tappable shows its pressed state for at least `MOTION.pressMs` 90 ms before the
    action fires. Check: frame capture of a PLAY tap.
14. **Settings apply at once and survive a restart.** No Save button. Check: toggle, reload, read the value.
15. **Nothing leaves the game from these screens.** No link, no browser, no store page. The share sheet opens
    only from the SHARE button inside the Daily result card. Check: grep for `open(`, `href`, `Browser` in the
    scenes.
16. **One word, one meaning.** LOCKER is the map object only. The wardrobe screen and the plate say STYLE (the
    code name `LockerScene` stays). There is no player name anywhere. Check: copy lint over the string list.

---

## 2. Design system (tokens)

All values live in `src/theme/tokens.js`. **Additive only:** existing names keep their values, because pinned
tests and the match read them (`HIT.gap`, `HIT.secondary`, `TYPE.min`, `RADII.panel`, `HIT.compact`). New rules
use new names. "Keep" = exists today. "Add" = new name. New rgba strings use the spaced form
`rgba(255, 255, 255, 0.10)` (the token test's regex).

### 2.1 Colour roles
| Role | Token | Value | Status | Use |
|---|---|---|---|---|
| Field | `COLORS.bg` | `#05060a` | keep | Every screen. `CANVAS_BACKGROUND_COLOR` in `src/config/constants.js:1` must equal it (WP-INT) |
| Surface 1 | `COLORS.surface` | `rgba(255, 255, 255, 0.03)` | keep | Settings rows |
| Surface 2 | `COLORS.surface2` | `rgba(255, 255, 255, 0.06)` | keep | Every other resting tappable (chips, Daily, plate, pills, secondary buttons), toggle track, bar track |
| Surface 3 | `COLORS.surface3` | `rgba(255, 255, 255, 0.10)` | add | Pressed highlight, OFF pill |
| Dialog | `COLORS.dialog` | `#0d0f15` | add | Dialog panel |
| Scrim | `COLORS.scrim` | `rgba(5, 6, 10, 0.82)` | add | Behind a dialog |
| Floor glow | `COLORS.floorGlow` | `rgba(255, 255, 255, 0.06)` | add | Stage floor glow (never accent) |
| Line | `COLORS.line` | `rgba(255, 255, 255, 0.12)` | keep | Row and chip strokes, unboxed block rule |
| Line strong | `COLORS.lineStrong` | `rgba(255, 255, 255, 0.22)` | keep | Secondary, outline, pill and dialog strokes |
| Ink 1 | `COLORS.text` | `#e8ecf4` | keep | Names, values, control labels, open goals |
| Ink 2 | `COLORS.muted` | `#8e97a8` | keep | Secondary only: headers, meta, done rows, locked labels |
| Ink 3 | `COLORS.dim` | `#5d6577` | keep | **Disabled only** (3.5:1) |
| Structure | `COLORS.structure` | `#8fa3bf` | keep | **Match and Locker only.** Not on Home or Settings |
| Accent | `COLORS.accent` | `#5ef0b8` | keep | Principle 3 list only |
| Accent ink | `COLORS.accentInk` | `#06110d` | keep | Text on accent |
| Accent soft | `COLORS.accentSoft` | `rgba(94, 240, 184, 0.12)` | add | Selected chip fill, ON pill fill |
| Accent glow | `COLORS.accentGlow` | `rgba(94, 240, 184, 0.45)` | keep | PLAY / primary glow sprite only |
| Accent base | `COLORS.accentBase` | `rgba(6, 17, 13, 0.30)` | add | 4 px base under a primary |
| Team | `COLORS.p1`, `COLORS.p2` | `#ff5e57`, `#4ea3ff` | keep | Match and Result only. Not on Home |

No `hairline` token (v0.1 had one): unboxed blocks use `line`.
Contrast on `bg` (WCAG): text 17:1, muted 6.9:1, dim 3.5:1, accent 14:1; accentInk on accent 13:1; muted on
surface2 6.3:1. Small text uses text or muted only.

### 2.2 Type
| Token | Value | Status | Role |
|---|---|---|---|
| `TYPE.d0` | 56 | keep | Result title only |
| `TYPE.d1` | 32 | keep | PLAY on Home |
| `TYPE.d2` | 24 | keep | Screen and dialog titles, primary labels in dialogs, the fighter name on the plate |
| `TYPE.t1` | 16 | keep | Row and secondary labels, Daily title, star count (display), dialog body (Inter 500) |
| `TYPE.t2` | 12 | keep | Headers, counts, chip labels, meta lines, pill labels |
| `TYPE.min` | 11 | keep | Match clamp inside `font()`. Not used by the kit |
| `TYPE.trackCaps` | 0.1 | keep | Caps labels (em) |
| `TYPE.trackDisplay` | 0.12 | add | Display labels (em) |
| `TYPE.floorReal` | 12 | add | Smallest real px of any kit text at the three check sizes |
| `TYPE.kMax` | 1.142 | add | 1 / 0.876: largest type factor (800x360) |
| `TYPE.bodyLine` | 26 | add | Line pitch of every dialog body |

**How the floor works (one place, `fontPx()`).** The whole ladder scales by one factor, so the ratios hold:
`k = min(TYPE.kMax, max(1, 1 / box.scale))`, drawn size in design px = `token * k`. So at 891x411, 844x390 and
800x360 each token renders at its own value in real px (t2 12, t1 16). Above 891x411 the type grows with the box.
Below 800x360 `k` stays at `kMax`, the kit first removes tracking, then lets the text shrink with the box and logs
a DEV warning. `fontPx(token, scale)` rounds in real px to 0.5 px; it is the only rounding. `font()` keeps its
signature and its whole-px rounding for match code (E-02). The kit draws text in screen space (playbook F3): it sets
the transform to `dpr`, maps the position through the box transform, and rounds size and position to whole
backing px. F4 (higher menu backing resolution) is out of this phase.

**Width rule.** At 800x360 every label stays inside its box minus the box padding (16; 12 in chips). Check: kit
log `rect` against `owner` rect on the 800x360 renders; one 700x330 smoke render checks for overlap only.

### 2.3 Spacing and grid
| Token | Value | Status |
|---|---|---|
| `SPACE.s1..s7` | 4, 8, 12, 16, 24, 32, 48 | keep |
| `SPACE.insetX`, `noTapX`, `insetTop`, `insetBottom` | 28, 40, 14, 22 | keep (tests pin them; `noTapX` is the hard floor) |
| `GRID.left` / `GRID.right` | 48 / 840 | add (content edges; right margin 51) |
| `GRID.col` / `GRID.gutter` | 44 / 24 | add (12 columns) |
| `GRID.bandTop` / `GRID.bandBottom` | 20 / 76 | add (top band = one 56 touch row) |
| `GRID.top` / `GRID.bottom` | 96 / 384 | add (content area; bottom margin = gesture inset 22 + 5) |
| `GRID.row` | 12 | add (between stacked boxes) |
| `colX(n)`, `span(k)` | `48 + 68n`, `68k - 24` | add (exported functions) |

Useful spans: 2 col 112, 3 col 180, 4 col 248, 5 col 316, 6 col 384, 7 col 452, 8 col 520.
**Side rule.** In real px `side = max(40, safe inset + 8)`. The box keeps 28 px side insets; every touch rect and
text is at 48 design px or more from the box edge (42 real px at 800x360, plus letterbox). If a phone reports a
cut-out inset over 34 real px, the kit clamps the touch rects (playbook section 1).

### 2.4 Radii and hit sizes
| Token | Value | Status | Use |
|---|---|---|---|
| `RADII.control` | 12 | keep | Every new box: buttons, chips, rows, plate, Daily, dialog panel |
| (pill) | h / 2 | rule | Icon pills, toggle track and pill: the kit computes h / 2. No token |
| `RADII.panel` | 14 | keep | Match HUD and old `panel()` only. Not used by new parts |
| `HIT.min` | 48 | keep | Smallest visual control height (also the icon pill's visual height) |
| `HIT.gap` | 8 | keep | Old kit, Locker, Pause (pinned) |
| `HIT.primary` | 64 | keep | Standard primary (dialogs, Result) |
| `HIT.secondary` | 48 | keep | Old kit, Pause QUIT (pinned) |
| `HIT.compact` | 40 | keep | Pause toggles only (pinned) |
| `HIT.touch` | 56 | add | Smallest touch rect side on Home and Settings |
| `HIT.touchGap` | 10 | add | Gap between touch rects on Home and Settings |
| `HIT.row` | 56 | add | Settings row, chip, secondary button, dialog outline is 64 (matches the primary) |
| `HIT.hero` | 88 | add | Home PLAY minimum height |

### 2.5 Motion tokens
| Token | Value | Status | Use |
|---|---|---|---|
| `MOTION.pressMs` | 90 | keep | Minimum visible press before the action fires |
| `MOTION.releaseMs` | 180 | keep | Press fades back |
| `MOTION.pressScale` | 0.96 | keep | |
| `MOTION.fadeMs` | 150 | keep | Fast: scene fade-in, dialog out, toggle pill, chip select, scrim |
| `MOTION.revealMs` | 300 | keep | Fighter `dim` ramp on Home (cold start, after a match) |
| `MOTION.baseMs` | 250 | add | Dialog in, Home entrance |
| `MOTION.slowMs` | 400 | add | Road bar step after a match |
| `MOTION.holdMs` | 2000 | add | COPIED held in place of SHARE |
| `MOTION.risePx` | 8 | add | Entrance and dialog rise |
| `EASE.outQuad` | `t => 1 - (1 - t) ** 2` | add | Press, release, fades |
| `EASE.outQuart` | `t => 1 - (1 - t) ** 4` | add | Entrances, dialog in, star count |
| `EASE.inOutCubic` | `t < .5 ? 4t³ : 1 - (-2t + 2)³ / 2` | add | A to B: toggle pill, bar step |

Removed from v0.1: `selectMs`, `staggerMs`, `staggerMax`, `textDelayMs`, `toastMs`, `EASE.backOut`.

---

## 3. Component library

All new parts live in `src/ui/uiKit.js` **under new names**: `primary()`, `secondary()`, `outline()`,
`iconPill()`, `backButton()`, `chip()`, `toggle()`, `row()`, `progressBar()`, `block()`, `dialog()`,
`fighterStage()`, and the real-px `kitLabel()`. The old `button()`, `roundIcon()`, `panel()`, `bar()` and
`label()` keep their signatures and looks until the Locker adopts the new parts (H-1); a later task removes them.
The design lint allow-list holds the Locker until then. Scenes draw no button, chip, toggle or dialog by hand.

Every new control carries two rects: `touch` (hit-tested, exactly what layout tests check, no implicit padding)
and `visual` (drawn). `toDesign` stays the single pointer transform.
States: **rest**; **pressed** (scale 0.96 and `surface3` highlight in the pointer-down frame; back over 180 ms
outQuad); **focused** (keyboard only: 2 px `text` ring 3 px outside); **disabled** (`dim` label, no press, not in
the hit list); **locked** (lock glyph plus "AT n"; a tap plays a 3 px shake over 150 ms and the click sound, no
action). Press logic: pointer-down sets `pressed`; `handlePointerMove` clears it when the pointer leaves the touch
rect; pointer-up on the same control stores `pending = { id, fireAtMs, onPress }` with
`fireAtMs = downMs + MOTION.pressMs`; the kit fires it when `performance.now() >= fireAtMs`; `exitBase` clears it;
a new press replaces it. `ui_click` plays on pointer-up. Animation progress is computed in `render` from
`performance.now()` (120 Hz safe); gradients and the glow sprite are built in `onResize`, never per frame.

| # | Part | Anatomy | Sizes | Replaces |
|---|---|---|---|---|
| 1 | **Primary** | `accent` fill, radius 12, 4 px `accentBase` base, cached glow sprite (blur 28), label Chakra 700 `accentInk` (d1 hero, d2 standard), optional t2 sub line `accentInk` | hero 248x88 min (Home), standard 64 tall | old `button("primary")`. Never disabled or locked |
| 2 | **Secondary** | `surface2`, 1 px `lineStrong`, radius 12, centred label t1 Inter 600 `text` | 56 tall | old `button("secondary")`, `highlight` variant dropped (accent stroke = selection only) |
| 3 | **Outline** | as 2 without fill. **Only for destructive actions that need a second step** | 56 (page), 64 (dialog) | RESET PROGRESS, dialog RESET |
| 4 | **Icon pill** | touch 56 tall; visual 48 tall (`HIT.min`), radius 24, `surface2` fill, 1 px `lineStrong`; glyph 20 and t2 label centred as a group | width from the grid (2 or 3 col) | `roundIcon()`. SETTINGS on Home, BACK on Settings. No control without a visible label |
| 5 | **Chip** | radius 12; rest `surface2` + 1 px `line`, label t2 `muted`; selected `accentSoft` + 2 px `accent`, label `text`; locked: name `muted` on top, lock glyph + "AT n" + star glyph below, all `muted`, same fill as rest | 56 tall | hand-drawn map chips (Menu:150-166) |
| 6 | **Toggle** | track 104x36, radius 18, `surface2`; halves of 52 with OFF (left) and ON (right) in t2; the active half carries a 46x30 pill: ON = `accentSoft` + 2 px `accent`, OFF = `surface3` with no stroke; active word `text`, other `muted` | inside a row | new (Pause keeps its own chips this phase) |
| 7 | **Slider** | not built (on/off only) | | |
| 8 | **Row** | whole row is the touch target; `surface`, 1 px `line`, radius 12; label t1 Inter 600 caps at x+16; trailing control right-aligned at x+w-16 (toggle, or a 2 px right arrow for a row that acts) | 56 tall, 6 col | new |
| 9 | **Progress bar** | track `surface2`, fill `accent`, radius h/2, no glow, no shadow | 4 tall on Home | old `bar()` (live shadow) |
| 10 | **Unboxed block** | header line (t2 `muted` left, value right), then its rule (1 px `line`, or a progress bar), then rows. No panel | width from the grid | `panel()` behind road and goals |
| 11 | **Dialog** | `scrim` full screen; panel 8 col (184..704), `dialog` fill, 1 px `lineStrong`, radius 12, padding 32, inside 76..384 and centred there; title d2 at panel y+48; body t1 Inter 500 sentence case at y+96 or y+100, pitch `TYPE.bodyLine`, at most 4 lines of at most 44 characters; buttons 64 tall, gap 12, in one row on the bottom padding: safe action = primary on the right, other action on the left (outline if destructive, else secondary) | 520 wide | new |
| 12 | **Back button** | icon pill (4) with back arrow and BACK | (48, 20, 112, 56) | Locker BACK later (H-1) |
| 13 | **Fighter stage** | spotlight cone from y 76 (never behind the wordmark) + grey floor glow (cached) + Three.js rig + plate (`surface2`, 1 px `lineStrong`; name d2 Chakra at x+16, STYLE t2 `muted` right at x+w-16, new-item dot r 4.5 accent at the top right); the whole stage is one touch rect; no accent glow; nothing 2D is drawn over the stage rect except the plate | rig 172 (v1.1, see 9) | `spotlight()`, `renderHeroes()`, LOCKER button, separate fighter tap |
| 14 | **Label** | `kitLabel()`: real-px size (2.2), screen-space draw, centred and right caps corrected for the trailing letter space; pushes to the kit log in DEV | | old `label()` (kept for the Locker) |

**No toast.** v0.1's toast part is removed. After a clipboard share, the SHARE button's label becomes a check
glyph plus COPIED for `MOTION.holdMs`, then goes back. Result does the same (WP-INT).
Glyphs (kit, 1.6 to 2 px strokes, `text` or `muted`): star, lock, check (in a circle), gear, back arrow, right
arrow, share, hands (LEFT-HANDED diagram, 40x24: stick ring on one side, two button dots on the other; it mirrors
with the toggle), speaker (match HUD only).

---

## 4. Motion system

| Moment | What moves | Tokens | Reduced motion (REDUCE FLASHING on) |
|---|---|---|---|
| Press (every tappable) | Scale 0.96 and `surface3` in the pointer-down frame; fires on pointer-up, not before 90 ms after pointer-down; back over 180 ms outQuad; slide-off cancels | pressMs, pressScale, releaseMs | Highlight only, no scale |
| Scene change | `switchScene` stays synchronous. `Game` draws a black overlay after `scene.render` that fades from 1 to 0 over 150 ms outQuad, and sets `#hero-canvas` `style.opacity` to the same value. No "out" half: the 90 ms press hold is the beat before the switch | fadeMs | Cut, no overlay |
| Home enter (cold start, or `transition.from` is `versus` or `game_over`) | Fighter: `dim` ramp 0 to 1 over 300 ms from `MenuScene` (existing `versusHeroLayer` entry field; no flicker). Blocks: fade in and rise 8 px together over 250 ms outQuart; PLAY with them | revealMs, baseMs, risePx | Fighter dim ramp stays (it is a fade); blocks fade 150 ms, no rise |
| Home enter from Settings or STYLE | Scene fade only. No reveal, no entrance | fadeMs | Cut |
| Home after a match | Road bar steps old to new over 400 ms inOutCubic; the star count counts up over 400 ms outQuart; a goal that became done gets its check with a 150 ms fade | slowMs, fadeMs | Bar and count show the new value at once; check appears at once |
| Toggle | Pill slides 150 ms inOutCubic; words swap colour at the midpoint; click sound at once; VIBRATION ON buzzes once | fadeMs | Pill moves at once |
| Chip select | Stroke and fill change 150 ms outQuad | fadeMs | Same (colour only) |
| Locked tap | 3 px horizontal shake, 150 ms, 2 cycles | fadeMs | Stroke turns `lineStrong` for 150 ms, no shake |
| Dialog | Scrim fades 150; panel fades and rises 8 px over 250 outQuart; closes with a 150 fade | baseMs, fadeMs, risePx | Fades only |
| Result enter (v1.1) | Old Result timing kept: breakdown rows fade in `fadeMs` apart (`baseMs` each, outQuad), the rank line as the next step; road bar fills after `slowMs` over `slowMs` (inOutCubic); unlock card at `slowMs` x 2. Input guard 0.8 s (`RESULT_INPUT_GUARD_SECONDS`, not motion) | fadeMs, baseMs, slowMs | Everything shows at once |
| COPIED | SHARE label swaps to check + COPIED for 2000 ms, then back | holdMs | Same |
| Music on Home | On the first music start of a session, the music gain ramps from 0 over 1000 ms (constant in `MusicManager.js`; audio, not UI motion) | | Same |

**Never animates:** the background, the spotlight cone, rules, headers, the settings rows, text content (except
the star count after a match), anything in a loop except the fighter's idle. No pulse or shimmer on PLAY. No
entrance on Settings.

**Reduced motion** (`settings.reduceFlashing`): ON means no translation, no scale, no loop other than the fighter
idle, no flicker, no full-screen white frame, nothing changes brightness more than 3 times in 1 second. Information
is never removed. Default: follows the system (`prefers-reduced-motion`) until the player taps the toggle (4.1).
In the match it applies when the maps and characters threads land H-2 (accepted by the maps thread).

**Haptics** (`src/platform/haptics.js`). The module loads `@capacitor/haptics` with `await import()` inside a
`try`, like `back.js:17`. Without the plugin or on the web every call is a no-op, so tests and the browser are not
affected. Each call reads `getSettings().vibration` at call time. `subscribe(eventBus)` is wired in `main.js` like
`AudioManager.subscribe()`. No change in `src/tower`.
| Event | Effect | Source |
|---|---|---|
| VIBRATION switched ON | `impact Light`, once | Settings row |
| Player hit (`versus:player_hit`, payload team = the player's) | `impact Medium` | existing bus event (`TowerScene.js:149`) |
| Knockout (`versus:kill`, either fighter) | `impact Heavy` | existing bus event (`TowerScene.js:156`) |
| Match won | `notification Success` | `GameOverScene.onEnter` when the player won |
| Plain taps, PLAY, chips, other toggles | none | |
The WP checks the payload shape once in a test with a fake bus.

### 4.1 Settings keys and migration
`DEFAULT_SETTINGS` grows from 5 to 8 keys: `soundEnabled true`, `musicEnabled true`, `musicVolume 0.7`,
`sfxVolume 0.8`, `controlScheme "touch"` (dead key, kept), `vibration true`, `leftHanded false`,
`reduceFlashing null`.
- **Migration.** Old saves have 5 keys. `normalizeSettings` fills `vibration` and `leftHanded` from the defaults.
  `reduceFlashing` is stored as `true`, `false` or `null` (= follow the system); a missing or non-boolean value
  normalises to `null`. Nothing is written on load.
- **Reading.** `loadSettings({ systemReduce } = {})` and the new `getSettings()` return the effective object:
  `reduceFlashing = stored ?? systemReduce ?? globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false`.
  `getSettings()` returns the module's current copy (frozen) without parsing storage; haptics and the kit call it
  per use.
- **Writing.** `saveSettings(partial)` persists the stored object, so a tap on SOUND keeps `reduceFlashing: null`
  and does not freeze the system value. Only a tap on REDUCE FLASHING writes a boolean.
- **Side effects** in the Settings scene after `saveSettings`: `game.audioManager.setEnabled`,
  `game.musicManager.setEnabled`, `haptics.impactLight()` for VIBRATION ON.
- **Tests.** The two `toEqual` objects in `tests/settings.test.js` grow to the 8 keys; tests pass
  `systemReduce: false`; one case each for `systemReduce: true`, a saved `false` that beats a system `true`, and an
  old 5-key save.

---

## 5. Per-screen plan

### 5.1 HOME

All three critics and the default chose **Option 2 "Corner PLAY"**. The owner has seen both (A-57 records the
go). Option 1 stays as the described alternative.

#### Option 1 "Centre stage" (alternative, not planned in detail)
Today's arrangement repaired: stage left, PLAY 267x120 at the top of the centre column with chips and Daily under
it, road and goals unboxed in the right column. Mockups (v0.1 renders): `home-option1-mid-{844x390,891x411,800x360}.png`,
`home-option1-first-844x390.png`. Why it is not the plan: PLAY's centre is 513 design px from the bottom right
corner (needs a grip change), it draws 29 strings (cap 25), and its accent share was 13.3%. If the owner picks
it, it must be re-laid on the 12-column grid (stage 4 col, centre 4 col, right 4 col) and re-checked against
section 1 before WP-3a starts.

#### Option 2 "Corner PLAY" (the plan)
Mockups v1.0: `home-option2-{first,mid,daily,all}-{844x390,891x411,800x360}.png`. Grid overlay:
`harness/evidence/T-91/grid-home-option2-mid-844x390.png`.
Left: the stage (cols 0-4). Right (cols 5-11): the road line, the TODAY block, the map chips, then Daily (cols
5-7) and PLAY (cols 8-11) on the bottom line.

| Element | x | y | w | h | Touch | Notes |
|---|---|---|---|---|---|---|
| Wordmark BLIND DUEL (t1 display) | 48 | 38 (centre) | - | - | no | always at y 38 (no jump) |
| DAY n (t2 muted) | 48 | 62 (centre) | - | - | no | row empty while `dayCount` is 0 |
| SETTINGS icon pill | 660 | 20 | 180 | 56 | yes | cols 9-11; visual 48 tall at y 24..72; gear + SETTINGS |
| Stage (touch) | 48 | 96 | 316 | 288 | yes | cols 0-4; opens STYLE; fighter x 206, feet 316, rig 172 (v1.1) |
| Plate (drawn, inside the stage) | 116 | 328 | 180 | 56 | (stage) | cols 1-3; PUDD d2, STYLE t2 muted, new-item dot |
| Road header line | 388..840 | 104 (centre) | - | - | no | star glyph (395, 104) r 7 accent; count t1 display at x 408; right-aligned at 840: `{KIND} {NAME}` (text) + `AT {n}` (muted), 8 apart |
| Road bar (the block's rule) | 388 | 116 | 452 | 4 | no | fill = progress from the previous step to the next |
| TODAY header line | 388..840 | 140 (centre) | - | - | no | TODAY (muted) left; `+2` (muted) + star glyph (muted) right at 840: the reward per goal (`STARS.goal`) |
| Goal rows | 388..840 | 164 / 186 / 208 (centres) | - | - | no | check r 7 at x 395; label at x 410; count right at 840. Open: label and count `text`. Done: accent check, label and count `muted` |
| Map chips | 388 / 542 / 696 | 228 | 144 | 56 | yes | equal split of cols 5-11, gaps 10 |
| Daily tile | 388 | 296 | 180 | 88 | yes | cols 5-7; `surface2` in every state |
| PLAY | 592 | 296 | 248 | 88 | yes | cols 8-11; 21 824 px²; centre (716, 340) is 189 design px from the bottom right corner |

Area check (principle 2): PLAY 21 824 vs Daily 15 840 (1.38x), plate 10 080 and SETTINGS 10 080 (2.17x), chip
8 064 (2.7x). Touch check: smallest 56; gaps: chips 10, chips to Daily and PLAY 12, Daily to PLAY 24, stage to
right block 24, band to content 20; all x in 48..840; all y in 20..384. Grid: every rect is on column lines or
exception (a)/(b) of principle 7. Strings: first launch 24, mid 25, daily done 25, all unlocked 24.

Copy on Home. Road item kinds: HAT, COLOUR, MAP, HERO (the Locker's own tab words). The PLAY sub line is
`{RANK} · FIRST TO 3` while `matches < 3` (first launch: `ROOKIE · FIRST TO 3`), then `VS {RANK}`. A goal label
is at most 5 words and uses words from the match HUD and the tutorial; `WIN A ROUND UNHIT` becomes
`WIN A ROUND, NO HITS` (`GOALS.clean.label`, WP-3b). A twist name is 1 to 2 words and names the thing that
changes (open question 8.2 for renames).

What moved compared with today, and why:
| Change | Why |
|---|---|
| PLAY bottom right, under the right thumb | Thumb zone; 4 of 4 landscape lobbies in the sweep |
| PLAY first, fighter second; no mint glow on the stage | The main action is the most visible thing (D-01) |
| Stage 5 col, rig 150 → 226, plate name in d2 | "Me" on the screen, Phase 2 look (D-18) |
| Road = one full-width header line with its bar; TODAY block under it with `+2 ★` | Room for the item kind and name; reward back (P-01, P-07, D-04) |
| Map chips get the whole middle row, 144 wide | Locked chips fit "AT 52 ★" at 800x360 with room (D-04) |
| Lock reads "AT 52 ★", never "52 ★" | A lock with a number reads like a price (P-02) |
| Speaker → SETTINGS pill | Settings entry; mute lives in Settings and the match HUD |

#### States
| State | PLAY sub | Chips | Daily tile | Road | Goals | Other |
|---|---|---|---|---|---|---|
| First launch (`matches` 0, `tutorialDone` false) | ROOKIE · FIRST TO 3 | TOWER selected; DEPOT locked AT 15; SPIRE locked AT 52 | **locked**: DAILY DUEL (t1 muted), lock + AFTER 1 DUEL; tap shakes | ★ 0, HAT BEANIE AT 4, empty bar | basic pool only (PLAY 3 DUELS, WIN 2 DUELS, WIN 5 ROUNDS) while `tutorialDone` is false | no DAY, no dot |
| Mid progress | VS {rank} | unlocked maps plain, selected one in accent | DAILY DUEL, #n · MAP, twist name | ★ n, {KIND} {NAME} AT m, bar | open rows `text`, done rows checked and muted | DAY n; plate dot when an unlock is unseen |
| Daily done | VS {rank} | as mid | check + WON 3-1 (or LOST 1-3), DAILY #n, NEW TOMORROW; tap opens the Daily result card | as mid | daily goal checked | |
| All unlocked | VS {rank} | all three open | as mid | ★ n, ROAD DONE (muted) + BEST STREAK n (`bestStreak`), full bar | as mid | |
| Over midnight | `MenuScene` adds a `visibilitychange` listener in `onEnter` (removed in `onExit`); on visible it runs `openDay` again and rebuilds the controls. A tap on a stale Daily first refreshes the tile | | | | | |
| No WebGL | The stage draws a 2D disc in the hero colour with the plate (AGENTS.md fallback rule) | | | | | |

The Daily lock condition is `progress.matches === 0` (not `tutorialDone`), so REPLAY TUTORIAL (5.2) never locks
the Daily again.
**Daily result card** (dialog 11): title `DAILY #11`; body `Won 3-1 on Spire.` / `Twist: no lamps.`; buttons
SHARE (secondary, left) and CLOSE (primary, right). SHARE uses the existing share path; a clipboard fallback
shows COPIED in place. Back and a scrim tap close it.

### 5.2 SETTINGS
Mockups v1.0: `settings-{844x390,891x411,800x360}.png` (rest, LEFT-HANDED hidden), `settings-lefthanded-844x390.png`
(after T-108), `settings-privacy-*.png`, `settings-reset-confirm-*.png`. Grid overlay:
`harness/evidence/T-91/grid-settings-844x390.png`. One page, no scroll, no tabs, no Save.

| Element | x | y | w | h | Control | Key / action |
|---|---|---|---|---|---|---|
| BACK | 48 | 20 | 112 | 56 | back button | Home |
| Title SETTINGS (d2, left) | 184 | 48 (centre) | - | - | - | same band structure as Home: control, then name |
| SOUND EFFECTS | 48 | 96 | 384 | 56 | row + toggle | `soundEnabled` → `audioManager.setEnabled` |
| MUSIC | 48 | 164 | 384 | 56 | row + toggle | `musicEnabled` → `musicManager.setEnabled` |
| VIBRATION | 48 | 232 | 384 | 56 | row + toggle | `vibration`; ON buzzes once |
| REDUCE FLASHING | 456 | 96 | 384 | 56 | row + toggle | `reduceFlashing` (4.1) |
| REPLAY TUTORIAL | 456 | 164 | 384 | 56 | row + arrow | `replayTutorial()` then `switchScene("versus")` |
| LEFT-HANDED | 456 | 232 | 384 | 56 | row + hands glyph + toggle | `leftHanded`. **Hidden until the maps thread lands T-108** (decision 9) |
| RESET PROGRESS | 48 | 328 | 384 | 56 | outline, centred label | opens the reset dialog (5.3); disabled while `isFreshProgress()` |
| PRIVACY | 456 | 328 | 180 | 56 | secondary | privacy dialog |
| ABOUT | 660 | 328 | 180 | 56 | secondary | about dialog (version, credits, licences) |

Order: frequent to rare; destructive and legal on the bottom line, 40 under the rows. RESET PROGRESS sits bottom
left, far from where PLAY sits on Home (bottom right); the bottom right holds two harmless dialogs. Touch check:
rows 56 tall, 12 apart, columns 24 apart; x 48..840; y 20..384. Width check at 800x360 (k = 1.142): REDUCE
FLASHING about 198 design px in a label slot of 384 - 16 - 16 - 104 - 16 = 232 (fits).
Until T-108 the right column's third slot is empty. That is honest: a row that saves a value with no effect would
be a dead control, and a note "applies after the next update" would be help text.

**REPLAY TUTORIAL** needs no match change: `replayTutorial()` in `progress.js` sets `tutorialDone = false`;
`TowerScene` already starts the tutorial when `tutorialDone` is false (`TowerScene.js:70`), and `recordMatch` sets
it back (`progress.js:297`). The result counts as a normal duel.

**Privacy dialog.** Title PRIVACY; four lines, each true today: "No ads, and nothing to buy." / "No account. The
game collects nothing." / "Your progress is saved on this phone only." (true since `allowBackup=false`) / "Share
sends only the result text you see." One primary CLOSE (3 col). Panel y 76, h 308. H-5 keeps `docs/PRIVACY.md` the
same.
**About dialog.** Same frame. Title ABOUT; lines: "Blind Duel {__APP_VERSION__}." / "Made by {credit}." (owner
supplies the credit line; until then the line is left out) / "Fonts: Chakra Petch, Inter (OFL 1.1)." / "3D: Three.js
(MIT License)." One primary CLOSE. The full licence texts ship in the bundle (H-5). No link out.
**How this fits "no help text".** The dialog bodies are content the player opened on purpose; they state facts
about the game. Nothing on Settings explains a control.

### 5.3 Reset confirm
| Element | x | y | w | h |
|---|---|---|---|---|
| Scrim | full screen | | | |
| Panel | 184 | 76 | 520 | 264 |
| Title START OVER? (d2) | 216 | 124 (centre) | - | - |
| Body lines 1 and 2 (t1 Inter 500, text) | 216 | 164, 190 (centre) | - | - |
| Body line 3 (t1 Inter 500, muted) | 216 | 216 (centre) | - | - |
| RESET (outline, t1) | 216 | 244 | 128 | 64 |
| KEEP PROGRESS (primary, d2) | 356 | 244 | 316 | 64 |

Body: "You lose {n} levels, {n} stars, {n} coins" / "and all you unlocked." / "Settings stay. This cannot be undone." (numbers
from the save). Two actions in two places: the RESET PROGRESS button (bottom left) then RESET in the dialog, 20 px over
it and never on it, so two taps on one spot erase nothing;
the safe primary is on the right. Back, Escape and a scrim tap choose KEEP PROGRESS.
**Reset rules (WP-3b, `src/config/progress.js`).**
- `isFreshProgress(p)` = `p.stars === 0 && p.matches === 0 && p.unlocked.length === 0 && !p.tutorialDone`.
  RESET PROGRESS is disabled while it is true.
- `resetProgress()` calls `remove()` from `src/utils/storage.js` for exactly four keys:
  `PROGRESS_STORAGE_KEY` (`progress_v1`), `PLAYER_CHARACTER_STORAGE_KEY`, `PLAYER2_CHARACTER_STORAGE_KEY` (imported
  from `playerRoster.js:3-4`, read-only use) and `VERSUS_MATCH_MODE_STORAGE_KEY` (`versusMatchMode.js:3`). It never
  calls `localStorage.clear()` and never touches `settings`. `dayCount` resets with the save (fix the "never resets"
  comment at `progress.js:133`).
- Then `switchScene("menu")`: Home shows the first-launch state. Every scene reloads progress in `onEnter`
  (keep this as a rule).
- Test (`tests/progress.test.js`): seed the four keys and `settings`; call `resetProgress()`; the four keys are
  gone and `settings` is byte-equal.

### 5.4 Back behaviour
`src/platform/back.js` gets one router, `handleBack(game)`: if `game.currentScene?.onBack?.(game) === true` the
scene handled it; otherwise it runs `backAction(game.currentSceneName)`, **unchanged** (so
`tests/progress.test.js:155-161` needs no edit): `pause` toggles pause, `minimize` calls `App.minimizeApp()` on
native and does nothing on the web, `menu` switches to Home. Two callers: the `@capacitor/app` `backButton`
listener and a `window` `keydown` Escape listener. The Escape listener skips `versus` and `game_over`, which own
their Escape (`TowerScene.js:48`, `GameOverScene.js:50`; `versusPause.test.js:201-338` pins the match one), so
nothing fires twice. `onBack` joins the scene contract in `docs/ARCHITECTURE.md` (optional method).
Android: the `onBackPressed` override in `MainActivity.java` is already removed on this branch (commit 2bb0256),
so Android 15 and older reach the `@capacitor/app` callback. H-7 asks the launch thread to confirm it on an
Android 15-or-older device or emulator.

| Screen | On-screen | Android back / Escape |
|---|---|---|
| Home | none | app to the background, no confirm (web: nothing) |
| Settings | BACK → Home | Home |
| Settings, dialog open | KEEP PROGRESS / CLOSE | `onBack` closes the dialog with the safe answer |
| Home, Daily result card open | CLOSE | `onBack` closes the card |
| STYLE (Locker) | BACK → Home | Home |
| Match | pause button | pause; second back resumes |
| Result | MENU | Home |

### 5.5 Cross-screen checklist
| Screen | Change only to match | Owner | Route |
|---|---|---|---|
| STYLE (Locker) | kit back button and chips, title STYLE, fighter at x 206, feet 316, rig 172 (same as Home, v1.1), right edges on 840, name in `text`, 10 px gaps once on `HIT.touchGap` | characters thread | H-1 |
| Result | kit primary and secondary; COPIED in place of the toast; "WEAR IT IN THE LOCKER" → "WEAR IT IN STYLE"; no size 11 or 13; haptics `win()` | this run | WP-INT |
| Pause | **not touched this phase** (its toggles are pinned 150x40) | - | - |
| Match controls | LEFT-HANDED mirrors STICK, BTN_SHOOT, BTN_JUMP and the `p.x < 330` stick zone through `buildControlLayout(leftHanded)` read once in `onEnter` (mirror x as `891 - x`; pause and skip stay) | maps thread (claimed `TowerScene.js`) | H-8, task T-108 |
| Match effects | REDUCE FLASHING: no flicker, white frame or shake | maps thread (accepted), characters thread | H-2 |

### 5.6 Handoff requests (files this run does not own)
| Id | To | Files | Ask | Status |
|---|---|---|---|---|
| H-1 | characters thread | `src/scenes/LockerScene.js` | 5.5 STYLE row | to send |
| H-2 | maps thread, characters thread | `src/tower/*` effects, `src/scenes/versus/versusHeroLayer.js` | read `getSettings().reduceFlashing`: no flicker, no full-screen white, no shake, ≤ 3 brightness changes per second | maps thread accepted; characters thread to send |
| H-5 | launch thread | `docs/PRIVACY.md`, `docs/STORE.md`, licence texts in the bundle | same four privacy sentences; declare Share in Data safety; ship the OFL and MIT texts | to send |
| H-6 | launch thread | `android/` (cap sync output), store listing | `npx cap sync android` for `@capacitor/haptics`; confirm the merged `VIBRATE` permission in Data safety; `versionName` = `package.json` version | to send after WP-0 |
| H-7 | launch thread | `android/app/src/main/java/com/andr/gme/MainActivity.java` | override already removed (2bb0256); confirm back on Android 15 or older | to send |
| H-8 | maps thread | `src/scenes/TowerScene.js` | `buildControlLayout(leftHanded)` (5.5), task T-108 | sent, firm |
Dropped: H-3 (bus events exist, haptics subscribe), H-4 (storage keys already exported).

---

## 6. Phased build plan

WP tasks go into `harness/TASKS.md` (orchestrator, end of T-91). Rule: each path has one owner at a time. A WP
reads other files but does not edit them. A path that passes from WP-0 to a later WP changes owner only after WP-0
is merged. New test files: none; all test changes are edits to existing files.

| WP | Owns (exact paths) | Depends (output read) | Delivers | Checks |
|---|---|---|---|---|
| **WP-0 Seams** (day-0 serial commit by the orchestrator, merged before any parallel WP) | `src/theme/tokens.js`, `tests/tokens.test.js`, `src/config/settings.js`, `tests/settings.test.js`, `src/platform/back.js`, `src/platform/haptics.js` (new), `src/scenes/SettingsScene.js` (new stub: ScreenBase, BACK, title), `src/main.js`, `package.json`, `package-lock.json`, `vite.config.js` | - | Additive tokens 2.1 to 2.5 with `colX`/`span`/`fontPx`; 8 settings keys, `getSettings()`, `systemReduce` (4.1); `handleBack` + Escape router, `backAction()` unchanged (5.4); haptics module with dynamic import and `subscribe(bus)`; `@capacitor/haptics` in `package.json` only; Settings scene registered; `"version": "1.0.0"` and `define: { __APP_VERSION__ }` | `npm test` (all existing tests pass unchanged except the two edited `toEqual` objects in `settings.test.js` and new cases there and in `tokens.test.js`); `npm run build`; desktop: Escape on the Settings stub → Home, Escape in a match pauses once |
| **WP-1b Kit** | `src/ui/uiKit.js` | WP-0 tokens, `getSettings()` | Section 3 parts under new names, old API frozen; press hold, slide-off cancel, `pending` cleared on exit; F3 screen-space text with real-px size; cached gradients and glow sprite; explicit touch and visual rects; DEV kit log | `npm test`, build; rig: Locker and Result renders before and after identical pixel for pixel; kit sheet at the three sizes |
| **WP-1c Rig and lint** | `scripts/render-screens.mjs`, `scripts/design-lint.mjs`, `scripts/design-lint.allow.json`, `dev/screens.html` | WP-0 (Settings scene registered) | Playwright run from a scratch folder (no `package.json` change), date frozen with `page.clock.install()`, fixture saves seeded into `localStorage` before the first `switchScene`; renders of Home (4 states) and Settings (rest, reset, privacy, about) at 844x390, 891x411, 800x360 plus a 700x330 smoke; checks from the kit log: type floor (principle 4), string count (8), filled-accent count (1), width rule (2.2); accent share (3) and grid (7); design lint: raw colours, raw sizes, weights, radii, font strings, duration literals in the three scenes; copy lint: no "!", no em dash, no "Are you sure", label word counts, LOCKER only for the map object | lint self-test passes; "before" PNGs of today's Home at the three sizes |
| **WP-3a Home** | `src/scenes/MenuScene.js`, `tests/menuLayout.test.js` (whole file) | WP-1b kit API; WP-1c rig; A-57 option | Option 2, all states (5.1), SETTINGS entry, Daily lock by `matches`, Daily result card, reveal only from cold start / match, midnight listener, fallback disc | layout test: every rect of 5.1 within 0.5 px, principle 2, 6 and 7 on `HIT.touch` / `HIT.touchGap` / `colX`; `npm test`, build; lint 0 on MenuScene; 4 states x 3 sizes; kit log: ≤ 25 strings, all text at token real px; accent share ≤ 7% outside the stage, PLAY ≥ 85% |
| **WP-3b Settings** | `src/scenes/SettingsScene.js` (from WP-0), `src/config/progress.js`, `tests/progress.test.js`, `tests/settings.test.js` (after WP-0, layout cases) | WP-1b kit; WP-0 keys and haptics; WP-1c rig | `buildSettingsLayout()` (5.2); dialogs (privacy, about, reset); `onBack` closes a dialog with the safe answer; `isFreshProgress`, `resetProgress`, `replayTutorial`; first-launch goal pool; `GOALS.clean.label`; LEFT-HANDED row behind a flag `SHOW_LEFT_HANDED = false` in `SettingsScene.js` | `npm test`, build, lint 0; renders rest / reset / privacy / about at 3 sizes; browser: each toggle → reload → value kept; reset → Home first-launch state, `settings` unchanged; REPLAY TUTORIAL → tutorial match |
| **WP-INT** | `src/core/Game.js`, `src/config/constants.js`, `src/scenes/GameOverScene.js`, `src/audio/MusicManager.js`, `tests/gameCore.test.js` (fade case), `DESIGN.md`, `docs/ARCHITECTURE.md` | WP-3a and WP-3b merged | Fade overlay + `#hero-canvas` opacity, `switchScene` stays synchronous; clear colour = `COLORS.bg`; Result on kit parts, COPIED in place, STYLE wording, haptics win; music fade-in; `onBack` in the scene contract; DESIGN.md rules updated (48/56/10 layout rule, 12 real px floor); the phase panel | `npm test`, build; back run: desktop Escape on every screen and one Android device; `?fps=1` on the phone: Home at rest average ≥ 110 fps, no Long Task over 8 ms during a PLAY press |

Order: WP-0 → (WP-1b ∥ WP-1c) → (WP-3a ∥ WP-3b) → WP-INT. Not in any WP: `src/scenes/TowerScene.js` (maps
thread), `src/ui/VersusPauseOverlay.js` and `tests/versusPause.test.js` (Pause not touched), `android/`.
After T-108 lands, a one-line follow-up (orchestrator) sets `SHOW_LEFT_HANDED = true` and renders
`settings-lefthanded` again.

Handoffs: H-1, H-2, H-5, H-6, H-7, H-8 as in 5.6.

---

## 7. Review rubric

**Gates (pass or fail; every gate must pass):**
| # | Gate | Check |
|---|---|---|
| H0 | Hierarchy: on a render blurred with an 8 px Gaussian, PLAY is the highest-contrast region; accent share ≤ 7% outside the stage, PLAY ≥ 85% of it | rig, accent script |
| T1 | No raw colour, size, weight, radius, duration or font string in `MenuScene.js`, `SettingsScene.js`, `GameOverScene.js` | design lint = 0 |
| T2 | Type: only the tokens of principle 5; display face only for titles, PLAY, the fighter name, the star count | lint + kit log |
| T3 | Colour: accent only on the principle 3 list; no team red on Home; `dim` only on disabled; no `structure` on Home or Settings | grep + render |
| T4 | Grid: every rect obeys principle 7; tables 5.1 / 5.2 / 5.3 match the code within 0.5 px | layout tests, overlay render |
| A1 | Touch: principle 6 at all three sizes | layout tests |
| A2 | Contrast: text tokens ≥ 4.5:1 on their surface | contrast script |
| A3 | Type floor: principle 4 at the three sizes | kit log |
| A4 | Small widths: width rule (2.2) at 800x360; numbers never cut; 700x330 smoke has no overlap | renders |
| M3 | Reduced motion: with REDUCE FLASHING on, no scale, rise, shake or flicker on Home and Settings; the Home fighter reveal is a fade; nothing lost | renders with the flag |
| R1 | No regressions: one tap to a match; STYLE, Result, Pause, Daily, Share, map pick work; back per 5.4 | browser run + back run |
| U1 | `npm test` and `npm run build` pass; edited tests cover the new layout and keys | command output |
| C1 | Copy: caps labels 1 to 3 words (goal labels ≤ 5, PLAY sub line excepted); no "!", no em dash, no "Are you sure"; only the four dialog bodies are sentences; principle 16 | copy lint |
| G1 | First launch: Daily cannot start before the first duel; PLAY starts the tutorial | browser run, clean save |
| G2 | Settings truth: each toggle changes the game within 100 ms and survives a reload; privacy lines true | browser run |
| G3 | Reset safety: two actions in two places; back and scrim keep; only the four keys go; `settings` stays; Home is first launch | browser run + test |

**Scored items (0 to 3; pass = each ≥ 2 and average ≥ 2.5):**
| # | Item | 1 | 2 | 3 |
|---|---|---|---|---|
| V1 | Coherence | bg, mint, faces or radii differ from the match | same tokens, but the screen reads as a different product next to `a-menu-default.jpg` / `a-match-idle.jpg` | side-by-side PNGs: sampled bg, mint, faces and radii equal, and the screens read as one game |
| V3 | Restraint | a panel behind road or goals, or > 1 filled control | rules hold, but one element pulls the eye before PLAY | rules hold and the blur test shows PLAY, then the fighter, then the rest |
| M1 | Motion presence | press missing anywhere | press everywhere, scene fade, but no after-match bar step | press, fade, entrance (cold / match only), after-match step all present |
| M2 | Motion quality | literals in scenes | tokens only, but an easing used outside its row in section 4 | tokens only and every easing as in section 4 |

---

## 8. Open questions

Each goes to `harness/PRD.md` Open questions with its default (orchestrator).
1. **Home option.** Default: Option 2 "Corner PLAY" (three critics agree). The owner confirms on the mockups (A-57).
2. **Twist names.** The rule is "1 to 2 words, names the thing that changes". The player critic did not
   understand NO LAMPS. Default: keep the names in this phase (they are game copy in `DAILY_TWISTS`, not Home
   layout); the owner may rename any of FLARE NIGHT, WHISPER ONLY, BOOMER BRAWL, SHORT FUSE, NO LAMPS.
3. **After the road ends.** Default: the road line shows ROAD DONE + BEST STREAK n (existing stat). New road
   content is a later phase.
4. **ABOUT credit line.** Default: the line is left out until the owner gives the credit text.
5. **REDUCE FLASHING in the match** depends on H-2. The maps thread accepted it; the characters thread part is
   pending. Default: the row ships; menus honour it at once; a gap is logged in BUGS.md if H-2 is refused.

---

## 9. Appendix: decisions log

| Topic | Decision | Source |
|---|---|---|
| Accent | Mint `#5ef0b8` stays the one accent; budget measured outside the stage: ≤ 7%, PLAY ≥ 85% (v1.0 mid 6.19%) | DESIGN.md; D-01 |
| Order | PLAY first, fighter second; no mint glow on the stage | D-01 |
| Tokens | Additive only; no value of an existing token changes | E-01, E-02 |
| Grid | 12 columns 48..840, columns 44, gutters 24; three named exceptions | D-02, D-03 |
| Smallest type | Each token at its own value in real px at the three sizes (ladder factor `k`, cap `kMax`); `TYPE.min` 11 stays for the match | D-05, E-02, E-11 |
| Weights | Inter 600 caps, Inter 500 body, Chakra Petch 700 display; fixed tracking tokens | D-06 |
| Touch size | 56 design px touch, gaps 10 (new names), 48 from the box edge; `noTapX` 40 stays the floor | E-01, D-21 |
| Third check size | 800x360 joins 891x411 and 844x390; it is the smallest supported viewport | playbook 5; E-11 |
| Settings entry | SETTINGS icon pill (3 col) top right replaces the speaker; mute lives in Settings and the match HUD | sweep; P-17 |
| Settings shape | One page, two 6-col columns, bottom line for rare and destructive items, no scroll, no Save | sweep; P-03; D-22 |
| On/off control | Words OFF and ON; only the ON pill is outlined | D-14 |
| Volume | No sliders | sweep |
| LEFT-HANDED | Row **hidden** until the maps thread lands T-108 (`SHOW_LEFT_HANDED` flag in `SettingsScene.js`), then shown with the hands glyph. Chosen over "applies from the next update" because that needs help text, and a visible toggle with no effect is a dead control | coordinator 2026-12-11; P-15; DESIGN.md "no dead buttons" |
| Replay tutorial | In Settings, via `replayTutorial()`; no match change | P-04 |
| About | ABOUT button with version, credits and licence names, in game | P-14 |
| Privacy | Four sentences in a dialog, no link out | owner; research 7 |
| Reset | Bottom left, outline, dialog with numbers, safe primary on the right; clears exactly four keys, keeps `settings` | P-03; E-15 |
| Daily on first launch | Locked until the first duel (`matches > 0`) | audit 5 |
| Daily done | Tap opens an in-game result card; SHARE is inside it; NEW TOMORROW on the tile | P-09, P-10 |
| Toast | Removed; COPIED shows in place of SHARE | D-09 |
| Road and goals on Home | Unboxed; road = one header line with its bar; TODAY with `+2 ★` | D-04; P-01 |
| Lock wording | "AT n ★" on chips and Daily, the same phrasing as the road | P-02 |
| Wardrobe word | STYLE; LOCKER is the map object | P-06 |
| Player name | None: nothing typed, nothing personal in the share text | P-13 |
| Hero name colour | `text`, not team red | audit 8.9 |
| Back | `handleBack` router with scene `onBack`; `backAction()` unchanged; Escape on desktop; `onBackPressed` override removed (2bb0256) | E-05 |
| Haptics | `@capacitor/haptics` via dynamic import with a no-op fallback; bus subscribe; cap sync by the launch thread | E-04, E-17 |
| Scene fade | One 150 ms fade-in overlay plus hero canvas opacity; `switchScene` synchronous | E-08 |
| Pause | Not touched this phase | E-22 (D-17 rejected) |
| Copy | CAPS labels; no "!", no em dash; dialog bodies sentence case; goal labels ≤ 5 words; twist names 1 to 2 words | owner brief; P-05, P-12 |
| Home rig (v1.1, 2026-12-13) | 172, not 226. `HERO_RIG_HEIGHT_UNITS` 1.5 is not the whole figure: the tallest look (Ninja + top hat) is 2.06 units, so 226 put hats into the top band next to the wordmark. 172 keeps every look between y 76 and the feet at 316 | T-95 review round 1 major |
| Plate STYLE word (v1.1) | STYLE is left out when name + 12 + STYLE is wider than 148 (180 minus 2 x 16). The name stands alone; the plate still opens STYLE and keeps its new-item dot. Overlap would be worse | T-95 handoff |
| Menu flow (v1.2, 2026-12-22) | Wins over every STYLE, rig 172 and "LEFT-HANDED hidden" line above. The plate says "3 / 8 CREATURES" with an arrow; the screen behind it has picture tiles and PLAY (`harness/design/menu-flow.md`). Home rig 180: the Lantern Folk are at most 2.52 units tall. LEFT-HANDED is shown: the match supports it since T-108. The first-launch goals are PLAY 3, WIN 2 and the Daily Duel, which keeps the star pace of DDC 7.4 | T-98 |

---

## 10. Critique log

65 points: 52 adopted, 12 partly, 1 rejected. Summary: `harness/evidence/T-91/summary.md`.

| # | Critic | Point (short) | Verdict | Change or reason |
|---|---|---|---|---|
| P-01 | player | Goals show no reward | Adopted | `+2 ★` right on the TODAY header line (5.1); cap 25 still holds (mid 25) |
| P-02 | player | Lock + 52 ★ reads like a price | Adopted | Chips and Daily say "AT 52 ★" / "AFTER 1 DUEL" (3 #5, 5.1) |
| P-03 | player | RESET sits where PLAY sits on Home | Adopted | RESET PROGRESS bottom left; bottom right holds PRIVACY and ABOUT (harmless dialogs, not a match start) |
| P-04 | player | No REPLAY TUTORIAL | Adopted | Row at (456, 164); `replayTutorial()` uses the existing `tutorialDone` path, no match change |
| P-05 | player | NO LAMPS means nothing | Partly | Copy rule added (1 to 2 words, names the change). Renames are game copy: open question 8.2 with the list |
| P-06 | player | LOCKER means two things | Adopted | Wardrobe = STYLE (plate, Locker title via H-1, Result line); principle 16 |
| P-07 | player | CORAL does not say what it is | Adopted | Road shows `{KIND} {NAME} AT n` with the Locker's tab words |
| P-08 | player | ROAD DONE leaves nothing to chase | Partly | Road line shows BEST STREAK n (existing stat); new content is open question 8.3 |
| P-09 | player | No sign of tomorrow's Daily | Adopted | Done tile shows NEW TOMORROW |
| P-10 | player | Done tile shares on the first tap | Adopted | Tap opens an in-game result card; SHARE inside, CLOSE safe |
| P-11 | player | First-launch goals ask for unknown things | Adopted | Basic goal pool (PLAY 3 DUELS, WIN 2 DUELS, WIN 5 ROUNDS) while `tutorialDone` is false (WP-3b) |
| P-12 | player | UNHIT is not a kid's word | Adopted | `WIN A ROUND, NO HITS`; copy rule: goal words from HUD and tutorial |
| P-13 | player | Name: me or the fighter? | Adopted | Decision: no player name; plate = fighter name + STYLE |
| P-14 | player | No CREDITS / ABOUT | Partly | ABOUT adopted (version, credits, licences in game) as a bottom-right button, not a band pill: the band keeps BACK + title only (D-10) |
| P-15 | player | LEFT-HANDED does not show what it changes | Partly | Label kept, 40x24 hands glyph that mirrors added; row hidden until T-108 (coordinator) |
| P-16 | player | REDUCE FLASHING must also fade the Home reveal | Adopted | Home reveal is a `dim` ramp (fade) in every mode; M3 gate checks it |
| P-17 | player | Mute two taps away | Adopted | Kept in Settings; music ramps in over 1000 ms on the first start (WP-INT owns `MusicManager.js`) |
| P-18 | player | Road text crowds the TOWER chip | Adopted | Road is a full-width header line now; width rule checked at 800x360 |
| P-19 | player | FIRST TO 3 dropped | Adopted | `{RANK} · FIRST TO 3` while `matches < 3`, then `VS {RANK}` |
| D-01 | design | Option 2 fails its own accent budget | Partly | Order PLAY first; no stage glow, grey floor glow; budget outside the stage adopted. Limit 7% not 6%: PLAY grew to 248 wide (D-03), measured 6.19%; PLAY share 85% adopted (measured 93%) |
| D-02 | design | Grid rule cannot fail | Adopted | 12 columns 48..840, `colX`/`span`, three named exceptions, layout test (principle 7) |
| D-03 | design | Four different column gaps | Adopted | Stage 5 col, right 7 col, Daily 3 col, PLAY 4 col; vertical gaps 12; Settings 6 + 6 |
| D-04 | design | Road and chips share a row that does not line up | Partly | Chips get the full middle row (3 x 144, gaps 10). Road not on the TODAY line: that line carries the reward, and a bar under TODAY would read as goal progress. Road gets its own header line with its bar as the rule |
| D-05 | design | Floor squashes the ladder; rounding conflict | Partly | Whole ladder scales by `k` (ratios hold); rounding only in `fontPx()` in real px. `font()` keeps its rounding for the match (E-02) |
| D-06 | design | Weights and tracking left open | Partly | One weight per role, `trackDisplay`/`trackCaps` adopted. Done goals go muted as D-07 says, not stay `text` |
| D-07 | design | Done state sends opposite signals | Adopted | Done = check + whole row muted; open = label and count `text` |
| D-08 | design | Outline means three things | Adopted | Lock = glyph + muted label on the rest fill (chips and Daily); outline = destructive only |
| D-09 | design | Toast looks like a button | Adopted | Toast part removed; COPIED shows in place of SHARE |
| D-10 | design | Top band changes structure | Adopted | Settings band: BACK at 48, title d2 left at 184; right empty |
| D-11 | design | Icon pill has two looks; 44 < 48 | Adopted | One pill: `surface2` fill, visual 48 (`HIT.min`), radius h/2 |
| D-12 | design | Six radii, three tokens | Partly | New parts: 12 or h/2 only. `RADII.panel` 14 stays (match HUD reads it) but no new part uses it |
| D-13 | design | Too many near greys | Partly | `hairline` dropped; resting tappables `surface2`; `structure` marked match only. `HIT.compact` kept (Pause pins it) |
| D-14 | design | OFF pill looks active | Adopted | OFF pill `surface3`, no stroke; ON 2 px; stroke widths 1 and 2 only |
| D-15 | design | Dialog button heights mixed | Adopted | Both 64, gap 12, primary d2 and outline t1, `TYPE.bodyLine` 26 for all bodies |
| D-16 | design | Ten durations, entrance every time | Adopted | Durations 90/180/150/250/300/400 + hold; 3 easings; entrance only on cold start and after a match |
| D-17 | design | Pause and Settings show two toggle looks | Rejected | Pause toggles are pinned 150x40 by `versusPause.test.js:122-136`; adoption can only fail the test (E-22). Pause stays out of this phase; a later phase can move both |
| D-18 | design | PLAY smaller than Phase 2; small name | Partly | Name in d2 on the plate adopted. PLAY 248x88 (not 100): the middle row still holds the chips |
| D-19 | design | Small details: jump, cone, margins, block anatomy | Adopted | Wordmark always y 38; cone from y 76; bottom margin = inset + 5 written down; one block anatomy (header, rule, rows) |
| D-20 | design | Rubric cannot fail hierarchy | Adopted | H0 gate; binary items are gates; 4 scored items with written anchors |
| D-21 | design | Principles 8, 12, 6 not testable | Adopted | String = one `label()` call; motion lint on kit helpers; 48 layout rule vs 40 floor |
| D-22 | design | Settings bottom unfinished; RESET looks broken | Adopted | Bottom line 328..384: RESET centred outline (6 col), PRIVACY, ABOUT; VERSION moves into ABOUT |
| E-01 | platform | Token value changes break pinned tests | Adopted | Additive names `HIT.touch/touchGap/row/hero`; no value changes |
| E-02 | platform | `TYPE.min` 12 changes the match HUD | Adopted | `TYPE.min` stays 11; floor only in the kit |
| E-03 | platform | Owns not disjoint; cycle | Adopted | WP-0 seams; `menuLayout.test.js` whole to WP-3a; settings layout cases in `settings.test.js`; `backAction` unchanged |
| E-04 | platform | Haptics changes package and android | Adopted | WP-0 adds the dependency; dynamic import, no-op fallback; H-6 for cap sync and VIBRATE |
| E-05 | platform | `onBackPressed` override blocks back on Android ≤ 15 | Adopted | `handleBack` + Escape router (skips `versus`, `game_over`); override already removed (2bb0256); H-7 verifies |
| E-06 | platform | First-run reduced motion is not detectable | Adopted | Stored `null` = follow system; `systemReduce` injected; never written on load (4.1) |
| E-07 | platform | No live settings value | Adopted | `getSettings()`; side effects listed |
| E-08 | platform | Fade through black breaks sync switch and misses the hero canvas | Adopted | Fade-in overlay + `#hero-canvas` opacity; `switchScene` synchronous |
| E-09 | platform | Press hold and slide-off need kit state | Adopted | `pending` with `fireAtMs`, cleared on exit, move cancels, time from `performance.now()` |
| E-10 | platform | Soft text at dpr 3.5 | Adopted | F3 screen-space text in WP-1b; F4 out |
| E-11 | platform | Spare width only down to 800x360 | Adopted | 800x360 is the smallest supported viewport; `kMax`; tracking first; 700x330 smoke |
| E-12 | platform | Judder at 120 Hz, per-frame gradients, live shadows | Adopted | Progress in `render` from `performance.now()`; cached gradients and glow; bar has no shadow; fps check |
| E-13 | platform | Reveal flicker is another thread's code; overlay above 2D | Adopted | `dim` ramp from MenuScene; nothing 2D over the stage; reveal only from cold / match |
| E-14 | platform | LEFT-HANDED touches more than the cited lines | Partly | `buildControlLayout(leftHanded)` spec adopted, but the maps thread claimed `TowerScene.js`: it is H-8 / T-108, not WP-INT |
| E-15 | platform | Fresh-save check never true; `dayCount` comment | Adopted | `isFreshProgress`, `resetProgress` with four exact keys, comment fix, test |
| E-16 | platform | H-4 not needed | Adopted | H-4 dropped; keys imported read-only |
| E-17 | platform | H-3 not needed | Adopted | `haptics.subscribe(bus)` on existing events; H-3 dropped |
| E-18 | platform | One kit restyles the Locker | Adopted | New parts under new names; old API frozen until H-1; pixel-identical Locker check |
| E-19 | platform | Checks need data the code does not produce | Adopted | Kit log, frozen clock, fixture saves, scratch Playwright, lint on motion helpers |
| E-20 | platform | `versionName` source | Adopted | `package.json` version + `__APP_VERSION__` in WP-0; H-6 keeps `versionName` equal |
| E-21 | platform | Clear colour lives in constants.js | Adopted | `src/config/constants.js` in WP-INT |
| E-22 | platform | Pause adoption can only fail | Adopted | Pause out of this phase |
| E-23 | platform | Hit padding overlaps | Adopted | Explicit `touch` and `visual` rects, no implicit padding |
| E-24 | platform | Midnight listener owned by no WP | Adopted | `visibilitychange` in MenuScene `onEnter`/`onExit` (WP-3a) |
