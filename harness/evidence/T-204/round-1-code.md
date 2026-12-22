# T-204 round 1, code review

Result: pass. 0 blockers, 0 majors, 2 minors.

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `src/tower/towerReplay.js:7` | `TICKS_PER_SECOND = 60` repeats `FIXED_UPS` from `src/config/constants.js:3`. The ring size depends on it. If the tick rate goes up, the ring holds less than 4 s and nothing fails. | Import `FIXED_UPS` and use it for the ring length. |
| 2 | minor | `harness/evidence/T-204/none-sheet.png`, `none-replay-ko-screen.png` | The old fighter renders are older than the last edit of the `src/tower` files (the verifier found this). With the T-208 edits, a page without `?fighters=` shows creatures, so `browser.mjs none` no longer draws old fighters. The unit cases still prove the tilt (3 maps, more than 1 rad). | Say in the notes that the unit cases are the proof for old fighters, or let the script build the world with the old defs. |

## What was checked
- **Scope.** The T-204 edits are in its four owned files. The other changed files belong to T-208.
- **Recorder.** The ring drops the oldest frame by time, and also when it is full. `clear` and reuse are right. A used frame starts with 0 shots and no `extra`. 24 bits of colour fit a `Float32Array` with no loss. 24 shots are more than the magazines, uses and ranges of two fighters allow.
- **Replay.** Each recorded frame is applied once with its own dt. `alpha` stays in 0 to 1. The motion and the dust reset at `startReplay`. Old rows keep `tilt`.
- **Winning bot.** It gets empty input while the player is down. `ko` stays at 0.001 until the next round, so no real bot input comes back on the last tick.
- **Tests.** `tests/towerMaps.test.js`: 246 of 246 pass in my run. I read the new cases: they test behaviour, and the builder's log shows 15 of 15 broken rules caught. I did not run the full suite or the build again; the verifier's logs show 557 pass and a good build.
- **Own probe (not saved in the repo).** Real bot rounds with random player input: 3 maps, 2 creature pairs and the old pair, 3 seeds, up to 3 rounds each. I compared the motion readout of both creatures with the live tick, from 90 frames after the start of the replay. 53 of 8160 readouts differ, and the ones printed differ only by 0.001 to 0.004 in squash. That is spring history from before the recording, so it is expected. 0 NaN positions and 0 bot shots during a player knockout.
- **Shader errors.** I did not run a browser. The verifier's three runs show 0 failed links.
- **Lint.** The repo has no linter.

## For T-205 (known, not a finding)
Replay bullets step from frame to frame and the creature blends, so a bullet can be one recorded frame ahead. The builder gave this to T-205.
