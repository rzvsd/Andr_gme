# T-212 round 1, code review

Result: pass. 0 blockers, 0 majors, 3 minors.

## Checks
| Check | Result |
|---|---|
| `npx vitest run tests/progress.test.js` | 110 of 110 pass, 0.8 s for all cases |
| `npm test` | 23 files, 473 tests pass (the count includes T-200 cases that are in work in the same checkout) |
| Build | not run again here; the verifier log `try-1-verify-build.log` shows a pass |
| Owned files | T-212 touches `cards.js`, `progress.js`, `progress.test.js` only. The other changed files belong to T-200 or the orchestrator |
| Defaults | `foundEgg(state, id, key = dayKey())` keeps the one caller (`src/scenes/TowerScene.js:221`) working |
| Purity | `cards.js` has no storage, DOM, random or three.js use; no import cycle with `progress.js` |
| Input state | `recordMatch` works on a copy; `foundEgg` replaces lists and does not change the caller's state |
| Lint | the project has no lint script; no banned words or long dashes in `cards.js` |
| Hint lines | compared with the shot boxes in `src/tower/eggs.js` and the floors in `towerMaps.js`: all correct |
| Existing tests | the pace schedule is unchanged; the two edited save assertions follow the new fields |
| Own probe | a save loads the same twice; a Daily Duel over midnight counts on its own map; a version 1 write over a version 2 save keeps the pending ids |

## Findings
1. **minor**, `src/hero/lantern/cards.js:82` (shelf card in `makeCards`). The family card is always `ready: true`, but it
   counts creatures that have no def yet, because `kindled()` lists them. Probe: with Dottle put in the Oil family and 90
   stars, `moment.shelf.oil` is earned while Dottle cannot be drawn and its own card is held back. The present roster has
   no such family, so no player sees it today. Fix: add `ready: list.every((c) => c.ready)` to the shelf row.
2. **minor**, `src/config/progress.js:218`. A version 2 save from the T-207 build (`cards: []`, no `newCards`) is not
   back-filled. Probe: 60 stars and 12 wins give 11 old cards as new after one lost match. Only test builds of this branch
   have such saves. Same point as finding 1 of the behaviour review. Fix: also back-fill when `raw.newCards` is not an array.
3. **minor, handoff** (file not owned), `harness/DESIGN-DIRECTION-CHARACTERS.md` 7.7, Moment row. It lists a GLOW card for
   "each full kin shelf". The code gives it only to a family of 2 or more, so the table has none today. The reason is
   sound and is in the builder notes, but the direction doc does not say it. Fix: add a decision row A-9: "a full family
   card exists only for a family of 2 or more creatures".
