# T-215 round 1, visual rubric review

Reviewer: visual rubric (gates.md section 2). Scope: `src/scenes/LanternBookScene.js` (new), the book button in
`src/scenes/LockerScene.js`, the scene line in `src/main.js`, the new cases in `tests/menuLayout.test.js`, and the
try-1 renders and logs in this folder. I did not edit project files.

Result: **fail**. 0 blockers, 2 majors (both are starred rubric items at 2, so the rubric fails its pass rule),
7 minors. Rubric average 2.58 over 19 scored items.

## Checks I ran
- `npx vitest run`: 23 files, 767 tests pass (full suite, both WPs' files at that moment).
- `npx vite build` into a scratch outDir: exit 0.
- Read `try-1-browser.log`: 29 PASS lines, ALL PASS, no page errors. Draw readout is one quad per card that shows,
  plus 8 WebGL calls for the one rig when a lit creature card is open.
- Renders judged: `891-fresh`, `891-full`, `891-full-open-lit`, `891-mid-open-unlit`, `891-mid-moments`,
  `891-full-moments-scrolled`, `891-locker`, `844-mid`, `844-full`.
- Read the full scene, the Locker diff, the main.js diff and the names of the new test cases (behaviour cases, no
  source-string checks).

## Findings

### Major 1 (T1 star, T2): the title uses a size that is not on the type scale
- where: `src/scenes/LanternBookScene.js:287` (`size: 20`); every render with the top bar.
- what: DESIGN.md line 16 allows four sizes (`TYPE.d1 32 / d2 24 / t1 16 / t2 12`, d0 only for the result title).
  20 px is outside the theme. It is the only `size: 20` in `src/`. T1 is starred, so the rubric fails.
- fix: use a scale size. `TYPE.d2` centred does not fit: at 24 px the title is about 313 px wide, so it runs from
  about x 289 to 602, and the CREATURES tab starts at 603. Draw it left-aligned after BACK instead:
  `label(ctx, ..., 160, box.title.y, { size: TYPE.d2, display: true })` (BACK ends at 144, plus `SPACE.s4`), and set
  `title: { x: 160, y: 40 }` in `buildBookLayout`. It then ends near x 474. The alternative is `TYPE.t1` centred. Keep
  the 11 px text case in `tests/menuLayout.test.js` and add the title to the "clear of the tabs" check if there is one.

### Major 2 (M3 star): the card still turns with reduceFlashing on
- where: `src/scenes/LanternBookScene.js:167` (`openCard`, `turn: 0`) and `:234` (the turn in `update`).
- what: the game has no separate reduced-motion setting. `reduceFlashing` is the setting that stands for it. On the
  Result screen (T-214, round 2 rubric, M3 at 3) reduceFlashing means "no slide, no turn, no step". The book always
  runs the 300 ms flip (a horizontal scale through 0). So the two screens that show the same card disagree, and the
  book has a scale animation in the reduced mode. No information is lost, but the starred item is at 2.
- fix: in `update`, when `this.reduceFlashing` is true, set `o.turn = o.to` at once (no scale). The rig then comes
  on in the same frame as the detail side, as on the Result. Add one case to the "opens a card with a tap" test: with
  reduceFlashing, one frame after the tap `opened.turn` is 1. A short fade (`MOTION.fadeMs`) instead of a jump is
  also fine.

### Minor 1 (V1, T4): the open card covers the title, and pieces of it show on both sides
- where: `src/scenes/LanternBookScene.js:51` (detail at y 29.5, 352 tall) and `:296-299`; renders
  `891-full-open-lit.png`, `891-mid-open-unlit.png`.
- what: the card top reaches y 30, inside the top bar (y 16 to 64). Under the 0.88 scrim the title still reads as
  "LANTE" and "42 / 48" on each side of the arch. It looks like a layering slip.
- fix: skip the title and the tabs when a card is open (draw only BACK over the scrim, which the code already does a
  second time), or move the title out of the bar's middle as in Major 1 so the card does not cross it.

### Minor 2 (R1): BACK to the Locker always lands on the HEROES tab
- where: `src/scenes/LockerScene.js:91` and `:69` (`onEnter` calls `setTab("hero")`).
- what: the book button shows on every Locker tab. From CAPS page 2, the book and then BACK return to HEROES page 1.
- fix: pass the state on: `{ back: { scene: "locker", payload: { tab: this.tab, page: this.page } } }`, and in
  `onEnter(game, transition)` use `transition?.payload?.tab ?? "hero"` (and the page). Both edits are in files this
  WP owns.

### Minor 3 (R1, handoff): Android Back in the book goes Home
- where: `src/platform/back.js:5-9` and `:21` (not owned by T-215; the builder notes list it).
- what: Back from a book opened on the Result or the Locker skips them and goes Home. With a card open it also goes
  Home instead of closing the card.
- fix (handoff to T-216 or the owner of back.js): in the `backButton` listener, before `else game.switchScene("menu")`,
  add `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`. `goBack` already closes an open
  card first.

### Minor 4 (V3): the CREATURES tab is mostly empty
- where: `src/scenes/LanternBookScene.js:84-86`; renders `891-fresh.png`, `891-full.png`, `844-mid.png`.
- what: each of the 8 kin shelves has one card today, so a screen shows 3 cards and about 80 % empty shelf, and the
  player scrolls about 714 px to see 8 cards. The card face also repeats the shelf name ("TAPER / WICK" under the
  "WICK" shelf). This follows DDC 7.10 to the letter, so it is not a defect now; it grows better as kins fill.
- fix: none needed for this WP. Note it for T-216: if the roster ships with one creature per kin, consider two kins
  per row, or drop the kin line on the card face inside the book (a `lanternCard.js` option, T-217's file).

### Minor 5 (M2): the shelf snap rate is not a motion token
- where: `src/scenes/LanternBookScene.js:26` (`SNAP_RATE = 16`) and `:238`.
- what: an exponential ease with a hand rate. It has no overshoot, so it is fine to the eye, but it is the one motion
  value in the scene not taken from `MOTION`.
- fix: derive it from a token, for example `const SNAP_RATE = 1000 / MOTION.releaseMs * 3` with a comment, or add a
  `snapMs` to `MOTION` later in T-216 (tokens.js is not owned here).

### Minor 6 (P1, handoff to the T-216 phone run): six slow frames when MOMENTS opens
- where: `src/scenes/LanternBookScene.js:247-260`; `try-1-browser.log` ("first frames of the full MOMENTS page":
  226.6, 310, 265.9, 245.4, 241.5, 246.6 ms, then about 1 ms).
- what: one new still a frame is right, but a still that needs a new prop rig costs about 0.25 s in software WebGL.
  The page is usable during those frames (empty glass), so it is not a freeze of input. Phone cost is not known.
- fix: none in this WP. Keep the builder's T-216 note: time those frames on the phone; if one is over about 50 ms,
  look at what a first still builds in `lanternCard.js` / `versusHeroLayer.js`.

### Minor 7 (R1): a vertical drag can start on the top bar
- where: `src/scenes/LanternBookScene.js:194-207`.
- what: a press on BACK or a tab that moves 8 px becomes a shelf scroll (`shelf` is null, so the axis is "y"). The
  press is cancelled, which is right, but the shelves move under a drag that began on the bar.
- fix: when `p.y < TOP`, set `this.drag = null` (or keep it but never take an axis), so a drag on the bar only cancels
  the press.

## Rubric

| # | Score | Notes |
|---|---|---|
| T1 star | 2 | Colours from `COLORS`, `KIN`, `CARD_COLORS`, `withAlpha`. Title at 20 px, off the scale (Major 1). |
| T2 | 2 | Display face for the title; sans for labels and counts. Off-scale 20 px (Major 1); other sizes are tokens. |
| T3 | 3 | No filled accent control (the book has no primary, D-20). Tab selection is the kit outline. Kin tint only on the shelf sign and shelf edge. |
| T4 | 2 | One label column at x 40, cards from x 160 with 12 px gaps (DDC 7.10). Text offsets are hand numbers; open card over the title (Minor 1). |
| V1 | 2 | Reads as the same game as the Locker and Result (same kit buttons, same cards). Title pieces show beside the open card (Minor 1). |
| V2 | 3 | `button`, `label`, `withPress`, `drawCard`, `cardRect`, `cardRig`, `cardStills`, Locker `chevron`. The shelf sign is the DDC 7.3 mark, drawn once here. |
| V3 | 2 | No filled control; chevrons are scroll marks at shelf ends, not list disclosure. CREATURES is sparse (Minor 4). |
| M1 | 3 | Card turn on open, press scale on cards and buttons, shelf snap, live pose on the detail side. |
| M2 | 2 | Turn from `MOTION.revealMs`, no overshoot, nothing animates in the grid. Snap rate is a hand number (Minor 5). |
| M3 star | 2 | reduceFlashing is passed to `drawCard` and the rig (no flicker), but the card still turns (Major 2). |
| H1 | 3 | No haptics. |
| A1 star | 3 | BACK 96 x 48, tabs 120 x 48, USE 140 x 48, Locker book 160 x 48 with 8 px to HEROES and clear of the glow-up switch. A card takes a tap only on a seen part of 48 x 48 or more. |
| A2 star | 3 | Counts in `COLORS.muted` on bg (about 6.7 : 1); NOT SAVED in `COLORS.text`; the dimmed title is decoration under the scrim. |
| A3 star | n/a | Canvas game with no semantics layer; not scored (as in T-214). |
| A4 star | 3 | The 11 px case passes on fresh, mid and full saves at both sizes; no clipping in the 844 renders. |
| L1 | n/a | Dark only by design; not scored. |
| P1 | 2 | One quad per shown card, one rig at most, at most one new still a frame, stills cleared in `onExit`. First MOMENTS frames are slow in software WebGL (Minor 6). |
| R1 star | 3 | Locker to book and back, Result face to book and back to the ended Result, USE and NOT SAVED all pass in the browser log. Android Back is a handoff (Minor 3); Locker tab reset is minor (Minor 2). |
| U1 star | 3 | 767 / 767 pass; 10 new behaviour cases in `tests/menuLayout.test.js`. |
| C1 | 3 | "LANTERN BOOK n / N", "USE", "ON", "NOT SAVED ON THIS PHONE", "LIGHT IT UP"; no banned words seen. |
| K1 | 3 | Every card opens its detail; the Locker and the Result faces open the book at the right place. |

Average: 49 / 19 = 2.58. Pass rule: no item at 0 (holds), every starred item at 3 (fails: T1 and M3 at 2),
average 2.3 or more (holds). The rubric fails, which is a major finding (Majors 1 and 2). Both fixes are a few lines
in `src/scenes/LanternBookScene.js` plus one test case.
