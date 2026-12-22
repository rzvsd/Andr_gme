# T-214 round 2, visual rubric review

Reviewer: visual rubric (gates.md section 2). Scope: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`,
the try-2 renders and logs in this folder, plus the try-1 renders of cases that try 2 did not change. I did not edit
project files.

Result: **pass**. 0 blockers, 0 majors, 6 minors. Rubric average 2.58 over 19 scored items. Every starred item is
at 3.

## Checks I ran
- `npx vitest run`: 23 files, 654 tests pass.
- Read `try-2-browser.log`, `try-2-timing.log`, `try-2-timing-frames.log` and `try-2-verify-build.log` (build exit 0).
- Renders judged: `try-2-browser-891-creature-1200.png`, `-1300.png`, `-end.png`, `try-2-browser-891-loss.png`,
  `try-2-browser-844-one.png`; from try 1, `891-none`, `891-five`, `891-reduce-0200` (code paths not changed).
- Read the rig code to check the turn of the guest: `src/hero/lantern/motion.js:947-948` (facing is a spring) and
  `src/scenes/versus/versusHeroLayer.js:264` (`snapshot` draws with facing 1).

## Round 1 findings, checked
- Major 1 (A2, muted card text 4.3 : 1): fixed. The card draws at alpha 1 and only the stills are dimmed. The family
  and rule lines measure 6.16 : 1 at 891 and 844. The glass peaks at 0.663, under the REMATCH fill (0.682).
- Major 2 (guest crosses the title): fixed. The guest goes dark in the card, then comes on at `guestX`. The frame log
  has no frame with the guest over the middle column (`try-2-timing.log`).
- Minors 1 to 7: all done or written as a handoff in `try-2-builder-notes.md`.

## Findings

### Minor 1 (M2, V1): the guest turns edge-on twice in the step
- where: `src/scenes/GameOverScene.js:353` (`facing: there ? 1 : -1`) and `:299` (warm-up actor, facing 1); render
  `try-2-browser-891-creature-1300.png`.
- what: the rig turns with a spring (`motion.js:947`, the mirror scale goes through 0). The warm-up actor faces 1. At
  1000 ms the guest takes facing -1 in the card, so it turns edge-on at full light in front of the card. At 1250 ms it
  takes facing 1 on the stage and turns again. The 1300 ms render shows a thin edge-on shape on the stage. Also the
  card still is drawn with facing 1 (`versusHeroLayer.js` `snapshot`), so the rig at -1 is the mirror of the picture it
  replaces.
- fix: use `facing: 1` in all three places (warm-up, card, stage). The rig then matches the still in the card and
  needs no turn. Add one render at about 1050 ms to show it.

### Minor 2 (V2, P1): the dim of the pictures wraps `ctx.drawImage` each frame
- where: `src/scenes/GameOverScene.js:84-99`, used at `:329` and `:340`.
- what: the scene replaces `ctx.drawImage` on the live context while `drawCard` runs. It works today because the still
  is the only `drawImage` in `drawCard` (`lanternCard.js:402`). A later `drawImage` in `drawCard` (a cached frame, an
  icon) would be dimmed with no warning. It also makes a new closure two times each frame.
- fix: handoff to the owner of `lanternCard.js` (T-215 or T-216): add `pictureAlpha` to `drawCard` opts and apply it at
  `lanternCard.js:402`. Then remove `withDimPictures` and pass `pictureAlpha: PICTURE_ALPHA`. The builder notes already
  list this as Handoff 4; it should be a firm handoff, not optional.

### Minor 3 (V1): the big glass is empty at the end
- where: `src/scenes/GameOverScene.js:331` (`live: out`); renders `try-2-browser-891-creature-end.png`,
  `try-2-browser-891-loss.png`.
- what: about half of the card (225 x 170 px) is a dark glow with nothing in it for as long as the screen stays. It
  reads as a picture that did not load. It is the fix of round 1 minor 3, so it is not a regression.
- fix: optional. Show a faint floor mark or the unlit outline at low alpha in the glass while the guest is on the
  stage, or accept it and note it for the T-216 phone run.

### Minor 4 (P1): long frames in the warm-up before the moment
- where: `src/scenes/GameOverScene.js:300-314`; `try-2-timing.log` ("before it: most 224.6", and "most 1996.4" with
  reduceFlashing).
- what: the stills and the guest rig are made in the input guard. In software WebGL one frame there takes 0.2 s, and
  2 s with reduceFlashing. The screen is still then, so the player sees a pause, not a broken moment. Try 1 had the
  same numbers, so this is not new. A phone number is not known.
- fix: none in this WP. T-216 should log the warm-up frames on the phone; if one is over about 50 ms, make the guest
  rig one frame and the stills on later frames.

### Minor 5 (K1): the big card opens nothing after the moment
- where: `src/scenes/GameOverScene.js:154` (`disabled` once `cardMs >= end`).
- what: the small cards open the Lantern Book at their card, but the big card does not. A player who taps the big
  card at the end gets no response.
- fix: after the moment, give the `card` control `onPress: (g) => this.openBook(g, this.cards[0])`, with the swap
  fallback not needed (no book: keep it disabled).

### Minor 6 (T2, T3): carried from round 1, project convention
- where: `src/scenes/GameOverScene.js:264`, `:334`, `:341`, `:399`.
- what: type sizes are raw numbers (11, 16), not `TYPE.*`, and "NEW" uses accent text outside the primary. Both match
  the rest of this scene and the old unlock panel.
- fix: none in this WP; for the T-216 cleanup if the kit gets type tokens.

## Rubric

| # | Score | Notes |
|---|---|---|
| T1 star | 3 | No hex, rgba or font strings. Colours from `COLORS` and `withAlpha`. |
| T2 | 2 | Scale sizes as raw numbers (minor 6). Display face for title and "+N". |
| T3 | 2 | REMATCH is the only filled accent control. "NEW" in accent text (minor 6). |
| T4 | 2 | Buttons on one row for every case; the guest stays out of the text column. Text y values are hand numbers; empty glass (minor 3). |
| V1 | 2 | Reads as the same game; loss mood now matches (guest dim 0.45, no win). Edge-on turn (minor 1). |
| V2 | 2 | Uses `drawCard`, `cardRect`, `cardRig`, `button`, `panel`, `label`, `bar`. The `drawImage` wrap is a private workaround (minor 2). |
| V3 | 3 | One filled control, one hero band, the creature shows once at the end. |
| M1 | 3 | Slide, light-up, turn, settle, step-out and stage entry all exist (frame log). The big card has press feedback. |
| M2 | 2 | Times now from `MOTION.revealMs` and `MOTION.fadeMs` and named constants. Turn spring shows edge-on (minor 1). |
| M3 star | 3 | reduceFlashing: 400 ms fade, no slide, no turn, no step; guest at facing 1 on the stage, so no turn there. No information lost. |
| H1 | 3 | No haptics added. |
| A1 star | 3 | Faces 48 x 64, "+N" 48 x 64, PLAY IT 113 x 64, MENU 114 x 64, card 225 x 300. |
| A2 star | 3 | Card family and rule lines 6.16 : 1; muted lines on bg about 6.7 : 1; NOT SAVED in `COLORS.text`. |
| A3 star | n/a | Canvas game with no semantics layer; not scored. |
| A4 star | 3 | Every text inside the design box at 891 x 411 and 844 x 390 with 0, 1, 4, 5 and 8 cards; longest next line 289 of 300 px. |
| L1 | n/a | Dark only by design; not scored. |
| P1 | 2 | Moment middle 1.3 ms a frame; reduce first frame 4 ms (was 124). Warm-up frames (minor 4), per-frame wrap (minor 2). |
| R1 star | 3 | REMATCH works at 7 points from card ms 0 at 891 and 2 at 844; card tap skips; NOT SAVED path; back from the book opens at the end. |
| U1 star | 3 | 654 / 654 pass; 3 new behaviour cases this round. |
| C1 | 3 | "NOT SAVED ON THIS PHONE", "PLAY IT", "ON", road line no longer repeats a carded item. |
| K1 | 2 | Faces and "+N" open the book; the big card does not after the moment (minor 5). |

Sum 49 / 19 = **2.58**. Pass rule: no 0 (met), every starred item at 3 (met), average 2.3 or more (met).
