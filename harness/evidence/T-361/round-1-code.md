# T-361, round 1, code review

Result: **pass** (0 blockers, 0 majors, 1 minor).

## What was checked
Read in full: `src/ui/frame.js`, `src/ui/topBar.js`, `src/scenes/LevelsScene.js`, and the changes in `src/ui/uiKit.js` and
`src/ui/islandWorld.js`. Commit 84fffeb.

| Point | Seen |
|---|---|
| Named tests (10 files: frame, kitTouch, levels, starBook, records, settings, duel, result, home, versusHeroLayer) | 339 of 339 pass |
| `npm run lint:design` | 0 findings |
| Do the tests prove something | 12 faults were put one by one into a copy of the code: the tab drops the caller, the open tab is a control too, controls on under a card, the slide goes to the wrong side, a scene that is not there, the line glides after any travel or with REDUCE FLASHING, the dot goes in one frame or is not drawn, sprites of an old size are kept, a reward plays twice, a touch does not end the reward. The tests caught all 12 |
| Callers and tabs, in the running game | The caller stays through tabs and fast double taps. Payload of game and scene stay equal. No console error |
| Two fingers on the map | A tab tapped with a second finger during a drag works, and no drag or press sticks |
| Pictures of the bar at densities 1.1, 1.331 and 1.7 | No canvas was made in 40 frames at rest, and no bar picture was painted twice |

Not run here: the full test run and the build (not part of this review). Not verified: the feel on a phone.

## Findings
### Minor
1. **The old back button is still in the kit, and only a test uses it.**
   Where: `src/ui/uiKit.js:105` (`BACK_RECT`), `:1254` (`backButton`), `tests/kitTouch.test.js:763`.
   What: every page takes BACK from the bar now. The test still paints the part that no page has.
   See it: search `src` for `backButton(` and `BACK_RECT`: only the definitions in `uiKit.js` are left. `backButton` in
   `src/platform/back.js` is the event of the phone, not this part.
   Fix: remove both, and let the test paint the BACK of the bar.
