# T-214 round 1, visual rubric review

Reviewer: visual rubric (gates.md section 2). Scope: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`,
the try-1 renders in this folder, the verifier's logs. I did not edit project files.

Result: **fail**. 2 majors, 7 minors. Rubric average 2.37 over 19 scored items, but a starred item (A2) is under 3,
so the rubric fails its pass rule.

## Checks I ran
- `npx vitest run`: 23 files, 651 tests pass (T-210 tests now pass too).
- Contrast of card text, measured on the saved renders (brightest text pixel against the card glass under it):
  muted 11 px card text ("STRIKE FAMILY", "WICK FAMILY", "REACH 15 STARS") is (115, 123, 137) on (19, 20, 24):
  **4.32 : 1** at 891 and **4.27 : 1** at 844. The gold facts line is 7.2 : 1. The next-card line under the stars
  panel is 6.9 : 1.
- Renders judged: `try-1-browser-891-{none,five,creature-0650,creature-1250,creature-end,loss,not-saved,reduce-0200}.png`,
  `try-1-browser-844-{one,five}.png`.

## Findings

### Major 1 (A2 star item): muted text on the big card is under 4.5 : 1
- where: `src/scenes/GameOverScene.js:25` (`CARD_ALPHA = 0.78`) and `:265`; renders `try-1-browser-891-creature-end.png`,
  `try-1-browser-891-loss.png`, `try-1-browser-844-one.png`.
- what: the whole card is drawn at alpha 0.78 to keep its brightest pixel under REMATCH. That also dims the 11 px
  muted text rows of the card (family line, rule line) to 4.3 : 1, under the AA 4.5 : 1 for small text. A2 is a
  starred item, so the rubric fails.
- fix: dim only the picture, not the text plate. In the scene: draw the card at alpha 1, then lay a veil of
  `withAlpha(COLORS.bg, 0.22)` over the glass only (clip with `cardPath` from `lanternCard.js`, down to the plate top
  that `drawCard` uses). Re-run the luminance check of `browser.mjs timing` (card peak must stay under 0.682) and
  measure the text again. If the plate top is not reachable from the scene, that is a handoff to the owner of
  `lanternCard.js` for a `dim` option that darkens the glass and picture only. Raising `CARD_ALPHA` alone does not
  work: about 0.85 is needed for 4.5 : 1, and the peak then goes over the REMATCH fill.

### Major 2 (DDC C18 "no overlap"; T4): the guest creature crosses the title on its way to the stage
- where: `src/scenes/GameOverScene.js:17` (`HOP = 70`) and `:292-298`; render `try-1-browser-891-creature-1250.png`.
- what: from 1000 to 1500 ms the creature moves on the hero canvas, which is above the 2D canvas, on an arc from the
  card to x 222. At 1250 ms it covers the "W" of YOU WIN and the "R" of "VS ROOKIE". C18 asks for no overlap, and
  DESIGN.md keeps fighters out of the text bands. Any straight or arched path from the card to the stage crosses the
  centre text column.
- fix: do not carry the rig across the text column. For example: the creature steps out of the card in place
  (a short drop to the card floor, 200 ms), then it fades out there and fades in at `stage.guestX` (300 ms), and its
  win starts on the stage. Or move it under the text column only (feet at the button gap is not free either), so the
  fade is the simple choice. Keep the frame log parts (stepEnd 1500, end 2000). Add a render at the middle of the
  step to prove it.

### Minor 1 (R1, DDC 7.8 "REMATCH always works at once"): the moment starts 400 ms before the input guard ends
- where: `src/scenes/GameOverScene.js:20` and `:52`.
- what: the moment starts at 0.4 s, REMATCH listens from 0.8 s. A tap in the first 400 ms of the slide and light-up
  does nothing. The browser check taps from card ms 450 only. The guard has a real reason (a finger still on SHOOT).
- fix: start the moment at the end of the guard (`CARD_START_MS = INPUT_GUARD_SECONDS * 1000`), so every frame of the
  moment has a live REMATCH. The warm-up then has 800 ms, which also helps the reduceFlashing hitch (minor 6).

### Minor 2 (V1, DESIGN.md "loser dimmed"): on a loss the guest is full bright and plays its win
- where: `src/scenes/GameOverScene.js:296`; render `try-1-browser-891-loss.png`.
- what: on BOT WINS the player's fighter is dimmed (0.45) and does not win, but the new creature beside it stands at
  full light and plays a win. The left half reads as two different moods.
- fix: `dim: m.alpha * (won ? 1 : 0.45)`, and `win: m.step === 1 && won` (or keep the win as the reward, but then say
  so in the builder notes; DDC 7.8 does not split win and loss).

### Minor 3 (V3): the same creature shows twice at the end
- where: `src/scenes/GameOverScene.js:279` (picture back into the card from 1500 ms); render
  `try-1-browser-891-creature-end.png`.
- what: at the end the creature stands on the stage and also in the card picture, both at the same size class. DDC 7.8
  says it steps out of the card; it does not ask for the picture to come back.
- fix: keep the card glass empty (or a dim silhouette) while the guest is on the stage. If the picture must come back
  for the Book, bring it back only when the guest leaves (scene exit).

### Minor 4 (M2): the moment timings are raw numbers, not motion tokens
- where: `src/scenes/GameOverScene.js:54-66`.
- what: light 300 and turn 300 are `MOTION.revealMs`, settle 150 is `MOTION.fadeMs`, but the code writes 250, 300, 550,
  850, 150 by hand. `lanternCard.js:320` says the turn runs over `MOTION.revealMs`.
- fix: build the times from `MOTION.revealMs` and `MOTION.fadeMs` (slide 250 can stay a named local constant with the
  DDC reference).

### Minor 5 (M1): the big card has no press feedback
- where: `src/scenes/GameOverScene.js:268-282`.
- what: faces and buttons use `withPress`; the big card is a control (tap skips to the end) but is not drawn through
  `withPress`, so the tap shows no 0.96 press.
- fix: wrap the big card drawing in `this.withPress(ctx, c("card"), ...)` while the control is enabled.

### Minor 6 (P1): first frame of the reduceFlashing fade takes 124 ms
- where: `try-1-verify-timing.log` ("most 124.2" with reduceFlashing); `src/scenes/GameOverScene.js:292-298`.
- what: with reduceFlashing the guest rig is built in the first frame of the fade. Software WebGL, so the phone number
  will be smaller, but it is a hitch inside the moment.
- fix: hand the guest to `renderHeroes` at alpha 0 during the warm-up frames (ms < 0) so the rig exists before the fade;
  minor 1 gives the time for it.

### Minor 7 (handoff, not done and not noted): Locker NOT SAVED
- where: TASKS.md T-214 handoff line 3; `try-1-builder-notes.md`.
- what: the handoff asks for the same NOT SAVED line in the Locker if it is a small edit. `LockerScene.js` is not in
  the T-214 owns, so the builder could not do it, but the notes do not say so.
- fix: one line in the builder notes: "Locker NOT SAVED: not owned by T-214; handoff to T-215 (LockerScene owner):
  after `saveProgress(equip(...))`, reload and show NOT SAVED ON THIS PHONE when `equipped.hero` did not change."

## Rubric

| # | Score | Notes |
|---|---|---|
| T1 star | 3 | No hex, rgba or font strings in the new code; colours from `COLORS`, `withAlpha`. Sizes are scale values passed as numbers, the project convention (DESIGN.md bans hex, rgba and font strings only). |
| T2 | 2 | Only scale sizes (11, 12, 16, 24, 56) but as raw numbers, not `TYPE.*`. Display face for the title and "+N", sans for the rest. |
| T3 | 2 | REMATCH stays the only filled accent control. "NEW" (`:281`) and "NEW COLOUR: MINT" (`:340`) use accent text outside the primary, the same as the old unlock panel. |
| T4 | 1 | Buttons on one row at y 323 for every case (good), 8 px gaps, faces 48 px from the edge. Major 2: the guest crosses the title. Text y values are hand numbers (282, 300, 309). |
| V1 | 2 | Reads as the same game. Loss mood split (minor 2). The four small faces in `891-five` look almost the same at 48 px (T-213 picture-only face; not this WP's file). |
| V2 | 3 | Uses `drawCard`, `cardRect`, `cardRig`, `button`, `panel`, `label`, `bar` from the kit. No private card or button. |
| V3 | 2 | One filled control, one hero band. Creature shown twice at the end (minor 3). |
| M1 | 2 | Slide, light-up, turn, settle and the step-out exist (frame log). No press on the big card (minor 5). |
| M2 | 2 | Small 3 % lift in the turn only, no overshoot on data. Raw timings (minor 4). |
| M3 star | 3 | reduceFlashing: no slide, no light-up, no turn, 400 ms fade; the guest stands still on the stage (`891-reduce-0200`). No information lost. |
| H1 | 3 | No haptics added. |
| A1 star | 3 | Faces 48 x 64, PLAY IT 113 x 64, MENU 114 x 64, 8 px gaps; nothing tappable within 40 px of an edge. |
| A2 star | 1 | Card muted text 4.3 : 1 (major 1). Other new text passes. |
| A3 star | n/a | Canvas game with no semantics layer in the project; not scored. |
| A4 star | 3 | Tests keep every text in the design box at 891 x 411 and 844 x 390 with 0, 1, 4, 5 and 9 cards; longest next line 289 of 300 px. |
| L1 | n/a | Dark only by design (DESIGN.md); not scored. |
| P1 | 2 | Pictures warmed one a frame before the moment; stills cleared on exit; GPU memory flat over 5 screens. Reduce hitch (minor 6). |
| R1 star | 3 | REMATCH works at 6 points of the moment at 891 and 2 at 844; SHARE path kept; NOT SAVED path; MENU in both layouts. Guard window note in minor 1. |
| U1 star | 3 | 651 / 651 pass; 12 new cases test behaviour (timeline, taps, PLAY IT, NOT SAVED, warm-up, next line). |
| C1 | 3 | "NOT SAVED ON THIS PHONE", "PLAY IT", "ON", "1 TO GO: BEANIE": short and honest. |
| K1 | 2 | Faces open the book (fall back to a swap until T-215). The big card and the "+N" open nothing. |

Average: 45 / 19 = **2.37**. Pass rule: no 0 (met), every starred item at 3 (not met: A2 = 1), average 2.3 or more (met).
