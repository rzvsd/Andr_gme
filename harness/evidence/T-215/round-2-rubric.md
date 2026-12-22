# T-215 round 2, visual rubric review

Reviewer: visual rubric (gates.md section 2). Scope: `src/scenes/LanternBookScene.js`, the Locker diff, the
`main.js` diff, the book cases in `tests/menuLayout.test.js`. I did not build it and did not edit project files.

Result: **pass**. 0 blockers, 0 majors, 5 minors. Rubric average 2.84 over 19 scored items. Every starred item is at 3.

## Checks I ran
- `npx vitest run`: 23 files, 769 tests pass (both WPs' files at that moment).
- `npx vitest run tests/menuLayout.test.js`: the try-2 log shows 83 pass; 12 book and Locker book cases.
- `harness/evidence/T-215/browser.mjs` on my own no-watch server (a free port, 127.0.0.1), renders to my scratchpad,
  not saved here: ALL PASS, no page errors. Grid at every save: quads = shown, rigs 0. Bonkle open: quads 3 = shown 3,
  1 rig, webgl 8 = rig calls 8. Texts `bad: []` at both sizes.
- Renders judged (round-2 code): 891 full, 891 full open lit, 891 mid MOMENTS, 891 Locker, 844 fresh.

## Round 1 findings, now
- Major 1 (title off the scale): fixed. `LanternBookScene.js:293` draws the title at `TYPE.d2`, display face, left at
  x 160 (`:54`). In the render it ends near x 466 of 891; the tabs start at 603. A test checks the size, the edge and
  the 8 px gaps to BACK and the tabs.
- Major 2 (turn with reduceFlashing): fixed. `:237` sets `turn = to` at once. A new test covers it.
- Minor 1 (title pieces beside the open card): fixed. `:291` skips the title and the tabs when a card is open. The
  open-lit render shows only BACK, the scrim and the card.
- Minor 2 (Locker tab reset): fixed. `LockerScene.js:97` passes `{ tab, page }`; `:66-76` restores both, with guards.
- Minor 5 (snap rate): fixed. `:26` derives it from `MOTION.fadeMs`.
- Minor 7 (drag from the top bar): fixed. `:198` and `:210` give that drag the axis "none". A new test covers it.
- The code review's NOT SAVED reset (`:168`) and the off-stage rig only while turning to the detail (`:319`) are also in.

## Findings

### Minor 1 (V3, V1): the Locker's LANTERN BOOK button reads as a fourth tab
- where: `src/scenes/LockerScene.js:48` (`book: rect(204, 16, 160, 48)`); render 891 Locker.
- what: the button has the same shape and height as the three tabs and sits 8 px from HEROES, but 60 px from BACK. The
  row reads as four tabs, and one of them leaves the screen. Navigation (BACK, BOOK) and the tab group are not apart.
- fix: move it next to BACK so the two navigation buttons group and the tabs stand alone, for example
  `rect(160, 16, 160, 48)` (16 px after BACK, 52 px before HEROES). Still clear of the glow-up switch. Update the
  Locker book case in `tests/menuLayout.test.js` (it checks the 8 px gap to HEROES today).

### Minor 2 (T4): text offsets on the shelves are hand numbers
- where: `src/scenes/LanternBookScene.js:334-340` (`+16`, `+44`, `+62`, `+34`, `+5`, `-10`, `+7`).
- what: the label column and the card column use named edges, but the vertical steps inside a shelf head are not from
  `SPACE`. They look even in the renders, so this is only a token slip.
- fix: name them once (for example `SIGN_Y = SPACE.s4`, `NAME_Y`, `COUNT_Y` from the scale) or leave a comment that
  they follow the 12 / 11 px line heights. Low value; can wait for T-216.

### Minor 3 (V3, carried): CREATURES is mostly empty shelf
- where: `src/scenes/LanternBookScene.js:84-86`; renders 891 full, 844 fresh.
- what: one card per kin shelf, three cards on a screen, and the kin repeats on the card face ("TAPER / WICK" under
  WICK). It follows DDC 7.10. Not a defect of this WP.
- fix: none here. T-216 may take two kins per row, or a `lanternCard.js` option (T-217's file) to drop the kin line
  inside the book.

### Minor 4 (P1, carried, handoff to the T-216 phone run): slow first frames on MOMENTS
- where: `src/scenes/LanternBookScene.js:251-264`; my run: 68.7, 262, 245.8, 231.2, 227.9, 235.8 ms, then about 1 ms.
- what: one new still a frame is right; a still with a new prop rig costs about 0.25 s in software WebGL. The page is
  usable meanwhile (empty glass). Phone cost unknown. The book's still key also differs from the cache key in
  `lanternCard.js` (code review round 1, finding 3), so a turn can make one unbudgeted still.
- fix: time those frames on the phone in T-216. Export one still-key function from `lanternCard.js` (T-217's file)
  and call it in `picture()`.

### Minor 5 (R1, carried, handoff): Android Back in the book goes Home
- where: `src/platform/back.js` (not owned by T-215).
- what: Back skips the Locker or the Result the book came from, and does not close an open card first.
- fix: in the `backButton` listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`.

## Rubric

| # | Score | Notes |
|---|---|---|
| T1 star | 3 | Colours from `COLORS`, `KIN`, `CARD_COLORS`, `withAlpha`; sizes `TYPE.d2`, `t2`, `min`; motion from `MOTION`. No raw colour or font. |
| T2 | 3 | Display face for the title only; sans for shelf names, counts, buttons. All sizes on the scale. |
| T3 | 3 | No filled accent control. Tab selection is the kit outline. Kin tint only on the shelf sign and edge. |
| T4 | 2 | One label column at x 40, cards from x 160, title on the card edge. Shelf-head offsets are hand numbers (Minor 2). |
| V1 | 3 | Same kit buttons, same cards as Locker and Result. The open card is clean over the scrim. |
| V2 | 3 | `button`, `label`, `withPress`, `drawCard`, `cardRect`, `cardRig`, `cardStills`, Locker `chevron`. |
| V3 | 2 | No filled control, one band. CREATURES sparse (Minor 3); Locker book button groups with the tabs (Minor 1). |
| M1 | 3 | Card turn, press scale, shelf snap, live pose on the detail side. |
| M2 | 3 | Turn from `MOTION.revealMs`, snap from `MOTION.fadeMs`, no overshoot, nothing replays on scroll. |
| M3 star | 3 | reduceFlashing: no turn (side changes at once), no flicker in `drawCard` and the rig. Shelf snap follows the finger only. |
| H1 | 3 | No haptics. |
| A1 star | 3 | BACK 96x48, tabs 120x48, USE 140x48, Locker book 160x48; cards take a tap only on a seen part of 48x48 or more. |
| A2 star | 3 | Counts in `COLORS.muted` on bg; NOT SAVED in text colour; the grid under the scrim is decoration. |
| A3 star | n/a | Canvas game with no semantics layer (as in T-214). |
| A4 star | 3 | 11 px case passes on fresh, mid and full saves at both sizes; no clipping in the 844 render. |
| L1 | n/a | Dark only by design. |
| P1 | 2 | One quad per shown card, one rig at most, one new still a frame, stills cleared in `onExit`. First MOMENTS frames slow (Minor 4). |
| R1 star | 3 | Locker to book and back (tab and page kept), Result face to book and back to the ended Result, USE, NOT SAVED: all pass. Android Back is a handoff (Minor 5). |
| U1 star | 3 | 769 / 769 pass; 12 book and Locker book cases on behaviour. |
| C1 | 3 | "LANTERN BOOK n / N", "USE", "ON", "NOT SAVED ON THIS PHONE", "LIGHT IT UP". No banned words. |
| K1 | 3 | Every card opens its detail; Locker and Result faces open the book at the right place. |

Average: 54 / 19 = 2.84. Pass rule: no item at 0 (holds), every starred item at 3 (holds), average 2.3 or more
(holds). The rubric passes.
