# T-214 round 1: code review

Reviewer: code (correctness, swarm.md section 5 rules, tests). I did not build this WP and I edited no project file.

## What I checked
- Diff of `src/scenes/GameOverScene.js` and `tests/menuLayout.test.js` (the two owned files). The other changed files in
  the checkout (`creatures.js`, `motion.js`, `voices.js`, `roster.js`, `buildLantern.js`, `synthAudio.js`,
  `tests/audioMusic.test.js`, `tests/versusHeroLayer.test.js`) are in the `owns` of T-210, not T-214.
- Hot spots: `src/main.js`, `progress.js`, `uiKit.js`, `lanternCard.js` and `Game.js` are not touched by T-214.
- Creature data comes only through `cards.js` (`CARDS`, `cardDef`, `cardProgress`) and `lanternCard.js`. No code or test
  depends on the number of creatures. The layout test loops over `CARDS.filter(ready)`, so it holds with 8 creatures.
- The new parameter of `buildResultLayout({ cards = 0, guest = false } = {})` has defaults. It has no other caller.
- `switchScene("book")` returns false while no book scene exists (`Game.js:70`), so the face fallback works.
- heroLayer `win` plays once when it changes from false to true (`versusHeroLayer.js:251`), so `win: m.step === 1`
  on the guest and `win: won` on `result-p1` behave as the notes say.
- NOT SAVED without a change to `progress.js`: every match gives 1 star or more (`STARS.loss` is 1), so a refused
  write always leaves `stars !== summary.starsTo`. The logic is sound.
- `nextCardLine` over every ready card rule: the number replacement and the singular forms give correct lines; star cards
  are left out by the regex.
- Road line text: the widest case ("NN TO GO: BUCKET HAT") is about 156 px by the test's measure, in 160 px of room.
- Privacy scan of `harness/evidence/T-214/`: only `127.0.0.1`; no user name, home path or LAN address. 15 pictures.

## Test runs (this review)
- `npx vitest run tests/menuLayout.test.js`: 68 passed, 3.1 s. Every new case is well under 1 s.
- `npx vitest run` (full suite): 23 files, 651 passed.
- The project has no lint script and no ESLint config, so "lint zero" is judged by reading.

## Findings

No blockers. No majors.

1. **minor**, `tests/menuLayout.test.js:5`. `equip` is imported but never used. It would be a lint error with any
   standard config. Fix: remove `equip` from the import.

2. **minor**, `src/scenes/GameOverScene.js:120`. The `play` control is enabled as soon as `cardMs >= times.shown`,
   but the button is drawn only when `isUnlocked(this.progress, "hero", this.guest)` (line 223). If that is ever false,
   the slot is an invisible tap target: `playGuest` writes the save and then shows NOT SAVED, because `equip` returned
   the old state. Fix: add `|| !isUnlocked(scene.progress, "hero", scene.guest)` to the `disabled` getter, so the
   control and its drawing use one rule.

3. **minor**, handoff. The T-214 handoff "the Locker also shows a pick as ON when the save was refused: use the same NOT
   SAVED line there" is not done and not listed as deferred in `try-1-builder-notes.md`. `LockerScene.js` is not in this
   WP's `owns` (T-215 owns it next), so it cannot be done here. Fix: list it in the notes as a deferred handoff to T-215
   with that reason. The check for T-215 is the same idea: `loadProgress().equipped.hero !== id` after `saveProgress`.

4. **minor**, `src/scenes/GameOverScene.js:38` (render `try-1-browser-891-creature-end.png`). DDC 7.8 says the card
   "sits under the stat tiles". Here it takes the place of the Star Road panel at the top right (y 15, next to the title).
   It does not cover REMATCH, and the notes give the reason (reuse the reveal place), but the change from the direction
   doc is not recorded as a decision. Fix: add one line to the builder notes "Decisions" that names the departure from
   DDC 7.8, so T-216 and the rubric reviewer can accept or reject it.

5. **minor**, `src/scenes/GameOverScene.js:17` and `:293` (render `try-1-browser-891-creature-1250.png`). On its way
   from the card to the stage, the guest passes over the title "YOU WIN" and the STARS panel. The hero layer draws
   over the 2D canvas, so the creature covers the text for part of the 500 ms. It is short, but the title is the first
   thing read. Fix (optional): a lower arc (smaller `HOP`), or a path that drops below the panel row before it goes
   left. Judge it in the behaviour review.

6. **minor**, `src/scenes/GameOverScene.js:23`. The local `FACE_W = 48` has the same name as the exported
   `FACE_W = 72` of `lanternCard.js`, which has another meaning ("under this width a card is the picture only").
   A later edit that imports both gets a name clash, and a reader can mix them up. Fix: rename the local one, for
   example `SMALL_CARD_W`.

7. **minor**, `src/scenes/GameOverScene.js:293`. `cardRig` returns a `rig` height for the creature in the card, but
   `renderHeroes` takes one rig height for all actors, so the guest is drawn at the stage size from the first frame of
   the step out. In the renders the difference is small (about 8 % by eye), so no fix is needed now. If T-216 sees a
   jump on the phone, ease the stage rig from `cardRig(...).rig` to `PAIR.rig` over the step, or pass a per-actor rig.

## Result
pass: no blockers, no majors. 7 minors; none needs another round.
