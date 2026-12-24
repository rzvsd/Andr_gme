# T-365, round 2, code review

Result: **pass** (0 blockers, 0 majors, 6 minors, 2 of them handoffs).
Reviewed: HEAD 3712fd6 with the uncommitted fixes in `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js` and
`tests/home.test.js`.

## Findings of round 1, checked again
| Finding | Now |
|---|---|
| Major: PLAY never leads to the reward show | Not wired, and it can not be here: the level map is no file of this task. Its part is done: `beforeMatch`, `planReward`, `VisitClock` and `RewardRun` can be used by another page, and a test proves that a win is paid once. What is left is handoff 1. Minor now: the brief puts the show "on the lobby" (section 4) and sends a level to the map (section 2), so this package breaks no rule of it. A-364 is not proven for a level |
| The hero blinks when a sheet closes | Fixed for the still, with a test. The eyes of the cold start are left, finding 3 |
| A late frame eats the show | Fixed: `VisitClock` moves on by 90 ms at most in a frame. Counts, flights, goal lights, bubble and hop read it |
| The measured stops are partly the tool | Finding 4 |
| The win jump plays with REDUCE FLASHING | Unchanged, for the review of the whole menu |
| One commit does not run | Unchanged, history is not rewritten |

## What was checked
- The whole diff, `MenuScene.js` and the reward part of `lobbyParts.js` read against `motion.js`, `LevelsScene.js` and the hero
  layer. No reader of the old clock is left. The memory of the save is taken on each arrival on Home, kept through a
  rematch, and dropped when the event bus changes.
- Package rules: only files the task owns are changed, no hot spot, no changed token.
- `tests/home.test.js` and `tests/tokens.test.js`: 78 of 78 pass. `npm run lint:design`: 0 findings.
- The new tests against broken code (six small faults put in while the tests load, no file changed): a clock without its
  limit, the two halves of the sheet fix and a win that is paid twice are each caught. Two faults are not, finding 2.
- Two cold starts in the browser with the shader calls timed.

## Findings

### Minor
1. **Handoff to T-366: the stars of a level still do not fly.**
   Where: `src/scenes/LevelsScene.js:97` (`onEnter`), A-364.
   What: PLAY on Home starts a level, and its Result leads to MAP, which shows the new totals at once.
   Fix: entered from `game_over`, the map calls `planReward(beforeMatch.take(), progress, today)`, ticks a `VisitClock` from its
   first frame, gives `run.show(ms)` to its bar and calls `run.draw`. End it on any touch, key and exit; none with REDUCE
   FLASHING. Keep A-364 open until this is filmed, or write the exception into it.
2. **The test says that the hop waits too, but does not check it.**
   Where: `tests/home.test.js:540`; `src/scenes/MenuScene.js:565`, `:882`.
   What: with the hop, or the goal lights, put back on the plain clock, all 55 tests of the file still pass.
   Fix: after the stop of 900 ms expect the hop in its first part, and a goal light that is not yet lit.
3. **The eyes of the dark can show after a sheet on a cold start.**
   Where: `src/scenes/MenuScene.js:1020` (`drawBrand`).
   What: confirmed in the code. While a sheet is up `land()` is not called, so `landAtMs` stays empty and the ended brand
   moment draws two open eyes, also in the frames in which the sheet leaves. Only with a challenge link on a cold start.
   Fix: draw no brand eyes while a dialog is up, `heroGone` is true or `heroBackAtMs` is set. Extend the test of the sheet.
4. **Cold start: the long wait is not a shader that was left out of the build ahead.**
   Where: `src/scenes/versus/versusHeroLayer.js` (`isAvailable`, `isBuilt`); not a file of this task.
   What: the behaviour review measured 0.76 to 1.34 s in `getProgramInfoLog` and suggests to look for a shader that is not
   covered. In two cold starts here every shader was reported ready before that call, and the call took 1 to 95 ms. It is
   the error check the 3D library does at the first draw of each shader: a question to the graphics process that has to
   wait for all work queued before it. So on a busy computer it can be long although the shader is built. Stops of 128 to
   349 ms were seen in the first start, 152 ms in the second; not all of them have such a call in them, so this is a likely
   part of the cause and not all of it.
   Fix: handoff: set `renderer.debug.checkShaderErrors = false` in the production build and measure again, also on the
   phone. The first read of the uniforms asks the same process, so the wait may move and not vanish.
5. **Handoff: three tests of other tasks depend on the speed of the computer.**
   Where: `try-2-npm-test.log`: `tests/hall.test.js`, `tests/starBook.test.js`, `tests/workshop.test.js`; clock in
   `tests/helpers/menuScreens.js:139`.
   What: the full run failed with 3 of 1372, then passed 1372 of 1372, and the three files pass alone. No source file
   changed between the runs. The helper adds a shift to the real clock, so a slow computer moves fades and marks. That is
   the likely cause; it was not reproduced here. A red run in the CI would say nothing about the code.
   Fix: let the helper hold a clock that only the test moves, as `tests/home.test.js` does.
6. **In the show the bubble says one thing and leads to another.**
   Where: `src/scenes/MenuScene.js:252`, `drawNext`.
   What: as in round 1. The target is that of the new thing from the first frame, the words are still the old ones.
   Fix: accept it, or ask for the target of the thing that is drawn.

## Not checked
A real phone, sound and vibration, the full test run and the build (the verifier's).
