# T-214 round 2: code review

Reviewer: code (correctness, swarm.md section 5 rules, tests). I did not build this WP. I edited no project file.

## What I checked
- Owned files only: `src/scenes/GameOverScene.js` and `tests/menuLayout.test.js`. The other changed files in the
  checkout belong to T-210. `LockerScene.js`, `lanternCard.js`, `progress.js`, `main.js`, `uiKit.js` and `Game.js`
  are not touched by T-214. The cache (`cardStills`) is only used, not edited.
- The one change in the "lantern card" part of the test file (`creature.tuft` became a copy of fizz with
  `ready: false`) removes a dependence on the count of ready creatures. Good for T-210.
- New parameter: `buildResultLayout({ cards = 0, guest = false } = {})` has defaults. The old `buildResultLayout(daily)`
  had no caller outside the test, and nothing read `box.daily`.
- No creature count in the code: creature data comes through `CARDS`, `cardDef`, `cardProgress`, `isCardLit`,
  `cardRig` and `drawCard`. The layout case loops over every ready card.
- Round 1 findings: unused `equip` import removed; PLAY IT is disabled while the guest is not unlocked (control and
  drawing now use one rule); `FACE_W` is now `SMALL_CARD_W`; the guest no longer crosses the text column; the
  Locker handoff and the departure from DDC 7.8 are in `try-2-builder-notes.md`; the rig height is deferred with a
  reason. All closed.
- Correctness, read and traced:
  - `cardRig` returns null for a card that is not a lit creature. It is only called while `0 < step < 0.5`, and then
    `cards[0]` is always the guest card: a face swap and BACK from the book both jump to the end (`step` 1). After
    `recordMatch` the guest card is in `state.cards`, so it is lit. No null path.
  - Still keys (`look prop lit WxH`) of the warm-up match the keys of the moment (front unlit, front lit, detail
    lit, faces). `open` does not change a key. The warm-up is not wasted.
  - Every `globalAlpha` change inside the moment is inside `withPress` (save and restore) or reset by hand.
  - `withDimPictures` restores `drawImage` in `finally`, on a real context (prototype method) and on the test mock
    (own property).
  - `kept`: every match gives 1 star or more (`STARS.loss` 1, `STARS.win` 3), so `stars !== starsTo` means the
    write was refused. The save is written in `TowerScene.js:358` before the scene switch.
  - `seen` (BACK from the book) re-enters with `t = 2` and `cardMs = end`: no input guard, no NEW, no moment.
  - `nextCardLine` over 400 simulated matches (scratch script, not saved): no "0 MORE", no negative count, no card
    whose rule is met but not lit. The longest line is 37 characters, about 250 px by the test measure, in 300 px.
- Privacy scan of `harness/evidence/T-214/`: only `127.0.0.1`; no user name, home path or LAN address.
- No lint script and no ESLint in `node_modules`. By reading: no unused import or local in the two files.

## Test runs (this review)
- `npx vitest run tests/menuLayout.test.js`: 71 passed. No T-214 case reaches the 300 ms slow mark.
- `npx vitest run` (full suite): 23 files, 654 passed.

## Findings

No blockers. No majors.

1. **minor**, evidence, `harness/evidence/T-214/*.png`. There are 20 pictures; the cap is about 15. Six try-1 pictures
   show behaviour that try 2 changed: the guest path over the title (`try-1-browser-891-creature-0400.png`,
   `-0650.png`, `-1250.png`), and the old card and stage (`try-1-browser-891-creature-end.png`,
   `try-1-browser-891-loss.png`, `try-1-browser-844-one.png`). They have try-2 versions and can mislead T-216.
   Fix: remove the superseded try-1 pictures (the orchestrator or the next builder), so 14 pictures stay.

2. **minor**, `src/scenes/GameOverScene.js:142` and `:300`. On BACK from the book (`seen`), `cardMs` starts at
   `times.end`, so the warm-up (`ms < 0`) never runs. The book's `onExit` and this scene's `onExit` clear
   `cardStills`, so the first frame makes every still at once: up to 4 small cards, plus the big card when a face
   swap put a non-creature card there. The try-1 notes measured 124 to 137 ms for a first frame that built stills and a
   rig together. Not reachable until T-215 adds the book. Fix (in this file): when `seen`, still make one still a
   frame, for example draw a small card only after its warm entry has run, or start `seen` with the warm queue and
   draw the faces when it is empty.

3. **minor**, `tests/menuLayout.test.js:517` ("names the unearned card that is nearest to its end, in a line that
   fits"). The name says "fits", but the case checks four strings only and measures no width. T-210 adds creatures
   whose names go into these lines. Fix: for each ready card that is not a star card, build a save that has every
   other card, call `nextCardLine`, and expect the width (the `measureText` rule of `openResult`, 11 px) to be
   300 px or less.

4. **minor**, process (HANDOFF, `harness/TASKS.md` is not owned by any WP). The T-215 row has no line for the two
   handoffs in `try-2-builder-notes.md`: BACK in the book must call
   `switchScene(payload.back.scene, payload.back.payload)`, and the Locker must show NOT SAVED ON THIS PHONE when
   `loadProgress().equipped[kind]` differs from the pick after `saveProgress`. Fix: the orchestrator adds both as
   `handoff:` lines to T-215.

## Result
pass: no blockers, no majors. 4 minors; none needs another round.
