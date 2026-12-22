# T-205 round 1: code review

Verdict: pass. No blocker, no major, 2 minor.

The reviewer did not build this WP and changed no project file.

## What was checked

| Check | Result |
|---|---|
| `npx vitest run`, whole suite | 589 of 589 pass, 23 files. The worker crash in `try-1-checks.log` did not come back |
| Production build, to a folder outside the repo | passes |
| Owned files | The T-205 changes are in `TowerScene.js`, `towerWorld.js`, `fighterView.js`, `towerReplay.js` and `towerMaps.test.js` only. All are owned. The other changed files belong to T-209 or the orchestrator |
| Hot spots | `src/core/Game.js` is not changed. It already passes alpha to the scene |
| Defaults | `world.render(alpha = 1)` keeps old callers right. `addShot` has a new last argument `id` and one caller in `src/` |
| Lint | The repo has no lint script. `git diff --check` gives no whitespace error |
| Rules of the game | Read from the code: `draw` writes only `drawX`, `drawY`, meshes, lights and the drawn camera in play. A test compares 240 ticks with and without draws |
| Jumps of place | Round start, resize, SKIP and the first replay frame set the last place and the new place together. Locker entry hides the fighter |
| Replay | A draw can apply the next recorded frame early. Each frame is still applied once, and shots are matched by id |
| Dispose | The new `limbs` group of the old fighters leaves the scene. Geometry and materials are freed as before |
| Tests | 17 new cases. The builder's log has 21 of 21 rule breaks caught (read, not run again) |

## Findings

### 1. Minor: the picture can step back for one frame after a pause
- Where: `src/scenes/TowerScene.js:497`.
- What: alpha is kept in a pause, but the loop clock runs on. The first frame after the resume can have a smaller alpha and
  no tick, so the picture goes back. A probe at 144 Hz on a copy of the code got 2 of 18 pauses in play, at most 0.039 u
  for the fighter. The same probe got 0 of 18 in the replay. The behaviour review found the same defect.
- Fix: in `update`, after the `if (this.paused) { ... }` block, add `this.alpha = 0;`. In `render`, write
  `if (!this.paused) this.alpha = Math.max(this.alpha, alpha);`. With this patch on the copy the probe got 0 of 18, and
  the 17 cases still pass. Add a resume at 144 Hz to the pause case, which checks only the paused frames today.

### 2. Minor: the frame log after the change is not saved
- Where: `harness/evidence/T-205/`, check row of T-205.
- What: `try-0-baseline.log` has the browser frame log before the change. No file has the raw log after it.
  `try-1-checks.log` stops at `npm run build` with no result. The numbers after the change are only in the table of
  `round-1-behaviour.md`, and the build result is in `try-1-verify-build.log`.
- Fix: run `browser.mjs` again and save its output as a new log in this folder.

## Note, not a finding

Map surprises, pickups, sparks and dust still move once per tick. DDC 4.5 does not list them, so this WP is right to leave them.
