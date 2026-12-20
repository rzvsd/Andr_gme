# T-214 round 1, behaviour review

Reviewer: behaviour (gates.md section 3). Scope: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`, the
handoff lines of T-214. I did not edit project files.

Result: **pass**. 0 blockers, 0 majors, 7 minors. Score 4.6 / 5.

## Checks I ran
- `npx vitest run tests/menuLayout.test.js`: 68 pass. `npx vitest run`: 23 files, 651 tests pass.
- `npm run build`: pass (chunk size warning only).
- `browser.mjs ... screens` on my own server (127.0.0.1:5188, no watcher, stopped by PID after the run), output in
  the scratchpad: 0 failed, no page errors or warnings. Cases: 0, 1, 5 and 8 new cards, a loss with a creature, a
  refused save, reduceFlashing, the Daily result, a face tap, at 891x411 and 844x390.
- A node probe (scratchpad, not saved) on the real scene with a stubbed storage and canvas:
  - a render every 50 ms over the whole creature moment: 0 errors;
  - face taps from a creature card to a second creature, then to a moment card: no error (see minor 2);
  - entry with no payload: no error, shows "BOT WINS", "0 - 0", "VS BOT" (old behaviour, see minor 1);
  - re-entry with the same payload: the moment and "NEW" play again (see minor 1);
  - a face tap with a "book" scene: `switchScene("book", { card })`, nothing else is passed.
- `harness/research/` does not exist, so there is no audit list. I checked each Result action by hand in code and
  in the runs above: REMATCH (at 6 points of the moment, in the browser log), MENU, SHARE on the Daily result, Enter
  and Space (still `controls[0]`, so REMATCH or SHARE), Escape and Android Back (`back.js`: Result goes to menu, not
  changed), the 0.8 s input guard (kept), card tap to the end, PLAY IT, and the faces.
- Failure paths: refused match save shows NOT SAVED, no card, no rank change, and REMATCH names the saved rank
  (unit test and browser). Refused PLAY IT write shows NOT SAVED and keeps "PLAY IT" (unit test). No WebGL:
  `renderHeroes` returns false and `drawCard` skips a null still, so the screen draws without the rigs. No summary:
  no cards, no crash. Hero layer slots: `exitBase` clears the layer, and unlisted slots are removed, so no stale guest.

## Findings

### Minor 1: a face tap gives the book no way back to this Result screen
- where: `src/scenes/GameOverScene.js:162` (`pressFace`), handoff to T-215.
- what: once T-215 registers "book", a face tap leaves the Result screen with only `{ card }`. The book cannot
  return to this result: a bare `switchScene("game_over")` shows "BOT WINS 0 - 0 · VS BOT" (probe), and REMATCH for
  this match is gone. If the book does pass the payload back, the whole moment and "NEW" play again.
- fix: pass the way back now, for example `switchScene("book", { card: card.id, back: { scene: "game_over",
  payload: { ...this.result, seen: true } } })`, and in `onEnter` start at the end when `payload.seen` is true
  (`this.cardMs = this.times.end`). Add a line to the T-215 handoff: BACK from the book uses `payload.back`.

### Minor 2: after a face swap, PLAY IT and the guest belong to a card that is no longer the big one
- where: `src/scenes/GameOverScene.js:162-168`, `:219-225`.
- what: probe: with Fizz, Taper and FIRST WIN, tap face 0 (Taper), then the FIRST WIN face. The big card is now a
  moment card, but Taper still stands on the stage and PLAY IT equips Taper. Fizz, the creature of the first big
  card, is only a small face. A swap from one creature to another also replaces the guest at once, with no step.
- fix: keep the guest bound to the first creature card and swap only the picture, or hide PLAY IT (and the guest)
  while `this.cards[0].kind !== "creature"`. The book of T-215 will take this tap later, so the simple fix is fine.

### Minor 3: the PLAY IT control can be pressed while it is not drawn
- where: `src/scenes/GameOverScene.js:118` (the `disabled` getter) against `:220` (drawn only when `isUnlocked`).
- what: the control is live from `times.shown` whatever `isUnlocked` says. Today a ready creature card always means a
  kindled, ready creature, so it does not happen. If the two ever differ, a tap on the empty slot writes the save,
  `equip` returns the old state, and the screen says "NOT SAVED ON THIS PHONE" when the save was fine.
- fix: `get disabled() { return scene.cardMs < scene.times.shown || !isUnlocked(scene.progress, "hero", scene.guest); }`.

### Minor 4: a road card and the road line name the same new item twice
- where: `src/scenes/GameOverScene.js:338` (`drawRoadLine`); render `r1beh-891-one` (same as `try-1-browser-891-one.png`).
- what: a road card (DEPOT, "REACH 15 STARS") is the big card, and the road line beside it says "NEW MAP: DEPOT".
  DDC 7.8 says the unlock reveal is reused, not doubled. The filter only leaves out new creatures.
- fix: also leave out an unlock whose road card is in `this.cards`; then the line shows the next step ("N TO GO: ...").

### Minor 5: "+N" has no tap target
- where: `src/scenes/GameOverScene.js:278` (label) and `:121` (controls).
- what: with more than 5 new cards, the hidden cards are shown only as "+4". DDC 7.8 says a tap on the small cards
  opens the book; "+N" is a dead area.
- fix: add a control on `box.more.rect` that calls `switchScene("book")` (and does nothing more until T-215).

### Minor 6 (handoff, file not owned): the Locker NOT SAVED handoff is not done and not recorded
- where: handoff line 3 of T-214; `src/scenes/LockerScene.js` (owned by T-211, then T-215).
- what: the Locker still shows a pick as ON when the save was refused. The builder notes do not say it was left out.
- fix: hand it to T-215: after `saveProgress` in the Locker pick, compare `loadProgress().equipped[kind]` with the
  pick and show "NOT SAVED ON THIS PHONE" in the same 11 px style when they differ.

### Minor 7 (old, not T-214): the reduceFlashing fade cannot be reached by a player on this branch
- where: `src/ui/uiKit.js:91` reads `loadSettings().reduceFlashing`; `src/config/settings.js` has no such key, so
  `normalizeSettings` drops it.
- what: the 400 ms fade path works in tests and in the browser only because the tests set the flag by hand.
- fix: handoff to T-216 or the settings owner: add `reduceFlashing` to the settings defaults and the Settings screen.

## Score
4.6 / 5. Every action works, REMATCH works at every point, both refused-save paths are handled, and nothing breaks
with no payload, no WebGL or many cards. Points off for the book way back (minor 1) and the face swap state (minor 2).
