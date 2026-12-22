# T-214 builder notes, try 1

Baseline: red (`try-0-baseline.log`). After: `try-1-checks.log` (tests and build), `try-1-browser.log` (cases and
pictures at 891x411 and 844x390), `try-1-timing.log` with the frame logs `try-1-timing-frames.log` and
`try-1-timing-frames-reduce.log`. The project has no lint script.

Changed files: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`. Nothing else.

## How to run the browser check
`npx vite --config harness/evidence/T-213/vite.mjs` (port 5188, no watcher: restart it after an edit), then
`node harness/evidence/T-214/browser.mjs <name> harness/evidence/T-214 http://127.0.0.1:5188/ screens` and the same
with `timing`. Each part takes about one minute in software WebGL. The match result comes from the real `recordMatch`
and `saveProgress`; the game loop runs on a scripted 60 Hz clock.

## Layout (891 x 411 design box)
- No new card: as before, with the Star Road panel at the right. The buttons moved from y 300 to y 323 in every case,
  so REMATCH is at one place whatever the match gave. The free row at y 300 holds the next-card line.
- New cards: the first card (a creature if there is one) is 225 x 300 at the right, in the place of the Star Road
  panel (the reveal is reused, not doubled). 225 is the smallest card whose detail side holds every text. The road
  becomes one line under the stars panel: total, bar, and the new item ("NEW CAP: BEANIE") or the next step.
- The other new cards: faces of 48 x 64 px in the bottom row under the stage, left of REMATCH. Up to 4; with more,
  3 faces and "+N".
- A new creature: PLAY IT (secondary) and MENU share the right button slot.
- Text: the next-card line at y 309 (with a card) or y 300; NOT SAVED takes its place.

## Timeline (DDC 7.8), ms after the card starts
The moment starts 400 ms after the screen opens; in those frames the card and face pictures are made, one a frame, at
alpha 0, so the moment itself makes none (unit test and the frame log).
- Slide in 0 to 250 from the right edge, light up 250 to 550 (unlit and lit card cross-faded), turn 550 to 850
  (front to detail side), settle 850 to 1000 (3 % larger during the turn, back to 1).
- A creature card: 1000 to 1500 the creature leaves its picture (the card draws `live: true`) and hops to the stage
  beside the player's fighter; it plays its full win on landing, then idles. 1500 to 2000 its picture comes back
  into the card. End 2000. Faces and PLAY IT fade in from 1000 over 150 ms.
- reduceFlashing: no slide, no light-up and no turn: the card fades in over 400 ms in its end state; the guest
  stands on the stage and fades in with it (`dim`).
- A tap on the card goes to the end. REMATCH works at every point (unit test and taps in the browser at 6 points).
  The old 0.8 s input guard stays (a finger still on SHOOT must not press a button); the moment starts at 0.4 s.

## Decisions
1. NOT SAVED without an edit in progress.js: every match gives at least one star, so the Result screen loads the
   save and compares `stars` with `summary.starsTo`. Different means the phone refused the match. Then the screen
   shows no card, no unlock, no rank change and "NOT SAVED ON THIS PHONE"; REMATCH says the rank that is really
   saved. PLAY IT reads the save back the same way.
2. Brightness: the card is drawn at alpha 0.78. Its brightest pixel on the 2D canvas is then 0.644 relative
   luminance, under the REMATCH fill (0.682). The guest creature on the hero layer is brighter (its face light 0.93);
   it is the creature, not the card, so it is not dimmed.
3. Next-card line: the unearned, ready card with the largest part of its rule done. The words come from the card's
   own rule ("WIN 2 MORE DUELS: 10 WINS", "WIN WITH 2 MORE CREATURES: GLINT"), so new cards need no change here.
   Cards for stars are left out: the Star Road beside the line already names the next step and its stars. The
   longest of 52 possible lines is 289 px of the 300 px column.
4. A face tap calls `switchScene("book", { card: id })`. While no "book" scene exists it returns false, and the face
   changes places with the big card instead, so the tap is never dead.
5. A glow-up card has a creature but is not a creature card: no guest and no PLAY IT.
6. The player's fighter gets `win: won` (DDC D-21 handoff).

## Readings (software WebGL, not a phone)
- Frame log: every part ends on the frame it should (250, 550, 850, 1000, 1500, 2000; reduce 400).
- Real time per frame in the moment: middle 1.2 ms, most 12 ms. The first frames before the moment take up to 1 s
  in software WebGL (picture and shader builds); with reduceFlashing the guest rig is built in the first frame of the
  fade (137 ms here). On a phone these should be far shorter, but T-216 should look at it in the phone run.
- GPU memory: the same after 1 and after 5 Result screens.
