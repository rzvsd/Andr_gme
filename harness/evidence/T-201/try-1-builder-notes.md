# T-201 builder notes (try 1)

Baseline: red. 11 of the new cases failed on the code before the change (try-0-baseline.log).

## What changed
- `src/tower/movement.js`: `JUMP_BUFFER_TICKS` and `SHOOT_BUFFER_TICKS` (6 each), the jump buffer inside `stepMove`, and the
  pure function `bufferShot(buffer, pressed, ready)`.
- `src/scenes/TowerScene.js` (shared file): a press sets `latch.jump` or `latch.shoot`. The next tick reads and clears it.
  `resetInput` and the new `setPhase` clear the latch and the shot buffer. Changed places: the import, `KEY_PRESS`, the
  constructor, `onKeyDown`, the four phase changes, `resetInput`, `readInput`, one line in `handlePointerDown`.
- `tests/towerMaps.test.js`: 16 new cases. They use the real `TowerScene` and the real `Game.loop`.

## Choices
- **Ticks count like coyote time.** A press 6 ticks before the landing (or before the cool-down end) works, 7 does not.
- **The jump buffer lives in `f.coyote`, below 0.** `towerWorld.js` is not in this task. It already sets `coyote` to 0 at
  a respawn and on a ladder, so a waiting press is dropped there too. A field of its own would need two edits in that
  file, or an old press could jump at the round start.
- **A buffered jump still reports the landing.** The landing sound plays, so a quick second jump does not hide the player.
- **The shot buffer is in the scene.** The scene knows the cool-down (`p1.cool`), so the world needs no change. The bot
  does not use it: it only shoots when it is ready.
- **An empty blaster has no buffer**, as before. DDC 5 names the cool-down only.

## Checks
| Check | Result | Log |
|---|---|---|
| `npm test` | 513 pass | try-1-checks.log |
| `npm run build` | pass | try-1-checks.log |
| One rule broken at a time | 11 of 11 make a case fail | mutations.log |
| Chrome, real page and events, 120 Hz clock | 10 of 10 taps jump once, 6 of 6 shoot once, a buffered jump works, taps in the replay do nothing in round 2, 0 page errors | browser.log |
| 5 bot matches per map in Chrome | 15 of 15 finished, 0 stalls, longest stay 8.3 s | bot-matches.log |
| Lint | this repo has no linter | package.json |

The tap in the replay is stopped twice: by the clear on the phase change, and by the round intro, which drops all input.
So the case that fails without the phase clear is the press on the last intro tick, not the replay case.
The Chrome check calls the loop with its own clock, because software WebGL is too slow for real time.

## Not done
- Up (arrow, W, stick) is still read once per tick. It also jumps when no ladder is near. A tap on it shorter than one tick
  is lost, as before. It is a held state for ladders, and DDC 5 asks for the latch on presses only.
