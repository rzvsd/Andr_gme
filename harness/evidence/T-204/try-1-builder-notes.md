# T-204 builder notes (try 1)

Baseline: red. 18 cases failed on the old code (`try-0-baseline.log`): the new cases, and the old replay cases that now read the rows by name.

## What changed
- `src/tower/towerReplay.js` (shared file): the recorder is a ring of 242 frames that are made once. Each frame has one
  `Float32Array` row per fighter and one buffer for 24 shots. `ROW` names the columns. New in a row: `climbing`, `reveal`,
  `hitDir`, `ev`. `push(dt)` returns the frame to fill. `frameAt` is gone, because the world now keeps its place in the replay.
- `src/tower/fighterView.js`: the lantern view resets its motion and dust at `startReplay`, steps the motion once per recorded
  frame, and draws the blend of two frames (`drawReplay(alpha)`). The old view reads the same row and keeps `tilt`.
- `src/tower/towerWorld.js` (shared file), new line numbers: 6 import; 688-689 bot input; 767-770 recording; 786, 795 replay
  state; 803-825 `applyFrame`; 826-845 `replayStep`.
- `tests/towerMaps.test.js`: the recorder cases, the group "replay with moments", and the row names in the T-67 cases.

## Choices
- **Every recorded frame is applied, also when a step is longer than a frame.** So no shot or hit bit is lost.
- **The winning bot** gets empty input while the player is down. It stops in a few ticks and plays its win.
- **Dust** also goes at a respawn. Without this, the dust of a skipped replay shows in the next round.
- **Old fighters** get the recorded dt too. Their shots and hits do not play again: they have no `ev` path, and T-216 removes them.
- **24 shots per frame.** Two fighters cannot have more in flight: one shot per 0.25 s, and the ranges end a shot soon.

## Checks
| Check | Result | File |
|---|---|---|
| `npm test` and `npm run build` | 557 pass (with the T-208 edits of that moment), build pass | try-1-checks.log |
| One rule broken at a time | 15 of 15 make a case fail | mutations.log |
| Real page: each replayed frame shows what its live tick showed | 240 of 240, two pairs | taper-bonkle-browser.log, lug-fizz-browser.log |
| Real page: shots in the round, recoil starts in the replay | 2 and 2 | same files |
| Page and shader errors | 0 in all three runs | `*-browser.log` |
| Replay of a shot, a hit and a knockout | crops and screens | `*-sheet.png`, `*-replay-shot-screen.png`, `*-replay-ko-screen.png` |
| Replay knockout of an old fighter tips over | yes | none-sheet.png |
| Lint | this repo has no linter | package.json |

## For other tasks
- T-205: bullets, camera and old fighters still step from frame to frame in the replay. Only the lantern creature blends, so a
  bullet can be up to one recorded frame ahead of it. The place in the replay is `replay.index`, `replay.end` and `alpha`.
- `mapEvents.replayState()` still makes one small object per tick while a map surprise runs (`src/tower/mapEvents.js`).
- The replay shows the weapon that a fighter holds at the end of the round, also for earlier shots. It was so before.
