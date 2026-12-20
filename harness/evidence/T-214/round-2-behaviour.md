# T-214 round 2, behaviour review

Reviewer: behaviour (gates.md section 3). Scope: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`, the
handoff lines of T-214, and the round 1 behaviour findings. I did not edit project files.

Result: **pass**. 0 blockers, 0 majors, 3 minors. Score 4.8 / 5.

## Checks I ran
- `npx vitest run tests/menuLayout.test.js`: 71 pass.
- `npx vitest run`: 23 files, 654 tests pass.
- `npm run build`: pass (chunk size warning only).
- `try-2-browser.mjs ... screens` on my own server (127.0.0.1:5188, T-213/vite.mjs, no watcher, stopped by PID after
  the run). Output and pictures in the scratchpad, not saved here: 0 failed, page errors and warnings: [].
- A scratch vitest probe (scratchpad, not saved) on the real scene with the `openResult` helper of the test file:
  - no payload: no error; "BOT WINS", "0 - 0", " · VS BOT", REMATCH, MENU (old behaviour).
  - face tap with a "book" scene: `switchScene("book", { card: "moment.firstWin", back: { scene: "game_over",
    payload: { ...result, seen: true } } })`. The back payload keeps `progress`.
  - re-entry with that back payload: `t` 2 (no input guard), `cardMs` = end, kept, not NOT SAVED, the same 3 cards.
  - "+N" without a book: the small cards rotate, no scene change. With a book: `switchScene("book", { back })`, no card.
  - Enter at t 0: nothing (input guard). Enter at 900 ms: REMATCH to versus.
  - PLAY IT with the save refused: NOT SAVED ON THIS PHONE, the button still says PLAY IT. Retry with the save working:
    the line goes away and the button says ON.
  - Daily with a creature: SHARE, PLAY IT, MENU, card, 3 faces; SHARE stays the primary.
  - Lost match with a creature: fighter and guest both dim 0.45, no win.
  - Unknown card id and no ready card: 0 cards, no card rect, no crash.
  - Face tap before the card is shown: nothing happens.
  - Face swap to a second creature: the guest (Fizz) stays at x 222, PLAY IT equips Fizz.
- `harness/research/` does not exist, so there is no audit list. I checked each Result action in code and in the
  runs above: REMATCH (unit test at 6 points, browser at 7), MENU, SHARE, Enter and Space (`controls[0]`), Escape and
  Android Back (`back.js`: Result goes to menu, not changed), the 0.8 s input guard, card tap to the end, PLAY IT,
  faces, "+N".

## Round 1 findings, now
| Round 1 | State |
|---|---|
| 1 book way back | fixed: `openBook` passes `back`; `payload.seen` opens at the end, no NEW, no guard. Handoff 1 for T-215 is written. |
| 2 face swap state | fixed: guest and PLAY IT stay with the first creature card. |
| 3 PLAY IT hidden but live | fixed: `disabled` also checks `isUnlocked`. |
| 4 road card and road line twice | fixed: `ROAD_ITEMS` leaves out carded items (DEPOT case shows "6 TO GO: TOP HAT"). |
| 5 "+N" no target | fixed: `more` control; book, or rotate. |
| 6 Locker NOT SAVED | recorded as handoff 2 for T-215 in try-2-builder-notes.md. |
| 7 reduceFlashing not reachable | recorded as handoff 3 for T-216. |

## Findings

### Minor 1: back from the book, both creatures play their full win again
- where: `src/scenes/GameOverScene.js:288` (`win: won` on `result-p1`) and `:354` (`win: there && won` on the guest).
- what: `exitBase` clears the hero layer when the book opens. On the way back with `payload.seen`, the screen opens at
  the end of the moment, but both actors are new on the layer with `win: true`, so the fighter and the guest play the
  whole win a second time. The screen says "as it ended", the creatures do not.
- fix: `win: won && !this.seen` for `result-p1`, and `win: there && won && !this.seen` for the guest. If the layer has
  no "already won" pose, leave it as is and note it for T-215.

### Minor 2: the COPIED toast now covers the road line and the next-up line
- where: `src/scenes/GameOverScene.js:281` (toast at y 285 to 315), against `box.roadLine` (y 282 to 300) and
  `box.nextLine` (y 300 or 309).
- what: after SHARE on a Daily result, the toast hides the road line (with cards) or the next-up line for 2.5 s. It
  is a short message on a 0.95 panel, so nothing is lost for good, and REMATCH or SHARE is not covered.
- fix: none needed now. If wanted, put the toast over the stars panel bottom (for example y 240), where it was before
  (y 262), or hide the two lines while the toast shows.

### Minor 3 (old, not T-214): an entry with no payload shows " · VS BOT"
- where: `src/scenes/GameOverScene.js:253-255`.
- what: with no map the head line starts with " · ". Same as before T-214. Only a broken caller can reach it.
- fix: join the parts that are not empty: `[map, `VS ${rank}`].filter(Boolean).join(" · ")`.

## Score
4.8 / 5. Every action works at every point of the moment, both refused-save paths are handled, no payload, unknown
cards, no WebGL and many cards do not break the screen, and the way back from the book is in place. A point off for
the win that plays again on the way back (minor 1).
