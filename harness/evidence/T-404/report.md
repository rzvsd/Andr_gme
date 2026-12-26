## Try 1
harness:verifier · 2026-12-25 23:47 UTC · branch claude/project-thread-4o8trc · HEAD 5779737 · changed: src/scenes/TowerScene.js src/tower/firstMinutes.js tests/firstMinutes.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-404: the task's tests | `npx vitest run tests/firstMinutes.test.js` | pass | `harness/evidence/T-404/try-1-firstMinutes.log`: Tests 11 passed (11) |
| The tests guard the behaviour | 12 mutations on a temporary copy, control green | fail | `harness/evidence/T-404/try-1-mutations.log`: 9 go red (robot not asleep, lesson with tutorialDone, start ignored, lesson in every round, ...). Expected red / saw green for 3: M5 round clock runs during the lesson, M6 `update()` never calls `stepLesson`, M10 `drawLesson` never called |
| New save through the menu (Enter on Home), 844x390: words and rings, one tap on SHOOT lights the lamp | `try-1-a-main.mjs` (Chromium, touch tap) | pass | `harness/evidence/T-404/try-1-a-main.log`: ALL PASSED; `try-1-a2-dark.png`, `try-1-a3-light.png` |
| The robot sleeps and the round clock stands, then both go on | same script | pass | same log: clock 0 and robot at 29.98 until the lamp; then robot at 4.08 with the clock at 3.75 s |
| A player who does nothing gets the match after about 25 s | `try-1-b-others.mjs 1` | pass | `harness/evidence/T-404/try-1-b-others-1.log`: let go 25.1 s into play |
| Runs away, jumps, POWER first, knockout in the dark, taps in the intro: not stuck | `try-1-b-others.mjs 1`, `2`, `3` | pass | `harness/evidence/T-404/try-1-b-others-1.log`, `-2.log`, `-3.log`. The one FAIL line in `-3.log` is note 1, without effect for the player |
| Left-handed, LESS FLASHING, keyboard, pause and resume in each step, quit and start again, 640x360 | `try-1-c-settings.mjs` | pass | `harness/evidence/T-404/try-1-c-settings.log`: ALL PASSED; rings steady (1 size in 1.2 s) |
| The match can be finished; round 2, round 3 and the second match have no lesson | `try-1-a-main.mjs` (test aid: the player is put near the robot; shots are key presses) | pass | `harness/evidence/T-404/try-1-a-main.log`: match finished and saved, second match lesson null, clock runs |
| Daily, challenge (new save) and TOWER, WAREHOUSE, SPIRE (tutorial done) start as before | `try-1-d-maps.mjs` | pass | `harness/evidence/T-404/try-1-d-maps.log`: lesson null, first start, the map's tip shows |
| Maps other than TOWER start as before: REPLAY TUTORIAL with WAREHOUSE or SPIRE in use | `try-1-d-maps.mjs` | fail | `harness/evidence/T-404/try-1-d-maps.log`: expected no lesson and the map's tip / saw the lesson, and `map.warehouse` saved as seen while SHOOT THE STAR CRATE (SPIRE: SHOOT THE ROPE) was never shown |
| Stills of dark, light and find at 844x390: words readable, nothing over the HUD | looked at | pass | `harness/evidence/T-404/try-1-a2-dark.png`, `try-1-a3-light.png`, `try-1-a4-find.png`, `try-1-b-missed.png`, `try-1-c-left-lessflash.png` |
| break: MOON SLEEP (hero NAP) in the find step, REPLAY TUTORIAL | `try-1-e-nap2.mjs` (test aid: the robot is put 4 in front) | fail | `harness/evidence/T-404/try-1-e-nap2.log`: expected the robot asleep for 2.5 s / saw 0 s; after the lesson the same power works |
| Full suite | `npm test` | pass | `harness/evidence/T-404/try-1-full-suite.log`: Tests 1930 passed (1930), 57 files |
| Build | `npm run build` | pass | `harness/evidence/T-404/try-1-build.log`: built in 4.01s, exit 0 |

Notes
1. A knockout does not stop the lesson in the running game: `update()` calls `stepLesson` only in the play phase, so its `phase !== "play"` branch never runs. No effect today (words show in play only, the next round clears the lesson), but the comment and the test say otherwise.
2. `resetRound(2)` skips the per-match reset of surprises and secrets, which runs for round 0 only (`towerWorld.js`). No effect today: the world is new in each match.
3. The words that say what to do (SHOOT THE LAMP) are the small line, about 13 px at 844x390; in all steps a floor line runs through that line. Readable.
4. The locker and QUIET WALK hints now wait for rounds 3 and 4: a 3-0 first match never shows QUIET WALK.
5. `try-1-e-nap.log` is a broken first try of the NAP check (the save did not hold that hero); `try-1-e-nap2.log` replaces it.

## Try 2
harness:verifier · 2026-12-25 23:56 UTC · branch claude/project-thread-4o8trc · HEAD 5779737 · changed: src/scenes/TowerScene.js src/tower/towerWorld.js src/tower/firstMinutes.js tests/firstMinutes.test.js (server/ and tests/countServer.test.js: another task)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-404: the task's tests | `npx vitest run tests/firstMinutes.test.js` | pass | `harness/evidence/T-404/try-2-firstMinutes.log`: Tests 11 passed (11) |
| Try 1 fail 1: the tests guard the behaviour | 16 mutations on a temporary copy, control green | pass | `harness/evidence/T-404/try-2-mutations.log`: M5 (clock) and M6 (`stepLesson`) RED, 14 of 16 red. Green: M10 (`drawLesson`, accepted: stills only) and new M16 (note 1) |
| Try 1 fail 2: REPLAY TUTORIAL with WAREHOUSE or SPIRE in use | `try-2-d-maps.mjs` (Chromium) | pass | `harness/evidence/T-404/try-2-d-maps.log`: ALL PASSED; no lesson, SHOOT THE STAR CRATE / SHOOT THE ROPE show, only that tip is saved |
| Try 1 fail 3: MOON SLEEP (NAP) in the find step | `try-2-e-nap.mjs` (test aid: the robot is put 4 in front) | pass | `harness/evidence/T-404/try-2-e-nap.log`: ALL PASSED; asleep 2.2 s counting down in find, the same after the lesson |
| Both fighters hold the BLASTER in the lesson round; pickups are back in round 2 | `try-2-a-main.mjs` | pass | `harness/evidence/T-404/try-2-a-main.log`: round 1 0/4 pickups, base/base also after the lesson; round 2 4/4. The one FAIL line there is note 2 |
| Walk to the sleeping robot and hit it: it wakes, the lesson ends, nothing sticks | `try-2-b3-walk.mjs` (real keys and one tap, no test aid), `try-2-b-robot.mjs` (test aid: put beside it) | pass | `harness/evidence/T-404/try-2-b3-walk.log`: ALL PASSED; dark to done, hearts 3 to 2, clock runs, the robot shoots back. The FAIL lines in `try-2-b-robot.log`, `try-2-b2-walk.log` are note 3 |
| The match can be finished | `try-2-a-main.mjs`, `try-2-b-robot.mjs` (test aid: the player is put near the robot) | pass | `harness/evidence/T-404/try-2-a-main.log`, `harness/evidence/T-404/try-2-b-robot.log`: finished and saved, tutorialDone true, matches 1, both ways |
| One tap on SHOOT lights the lamp; clock and robot wait, then go on | `try-2-a-main.mjs` (new save, Enter on Home, touch tap) | pass | `harness/evidence/T-404/try-2-a-main.log`: clock 0 and robot at 29.98 until the lamp; then clock 3.77, robot at 5.25 |
| Doing nothing hands over after about 25 s | `try-2-c-idle.mjs` | pass | `harness/evidence/T-404/try-2-c-idle.log`: let go 25.0 s into play, robot moves after it |
| The second match has no lesson | `try-2-a-main.mjs` | pass | `harness/evidence/T-404/try-2-a-main.log`: lesson null, 5/5 pickups, clock runs |
| Daily, challenge (new save), TOWER with the tutorial done: as before | `try-2-d-maps.mjs` | pass | `harness/evidence/T-404/try-2-d-maps.log`: no lesson, 11/11 pickups, map tip shows |
| Stills 844x390 dark, light, find, missed: readable, clear of HUD, minimap and floor line | looked at | pass | `harness/evidence/T-404/try-2-a2-dark.png`, `try-2-a3-light.png`, `try-2-a4-find.png`, `try-2-c-missed.png` |
| Stills 640x360 | looked at | pass | `harness/evidence/T-404/try-2-c-640x360-dark.png`, `try-2-c-640x360-light.png`, `try-2-c-640x360-find.png` |
| No other HUD line over the lesson's words, for a player who waits | `try-2-f-power-line.mjs` (new save, no input) | fail | `harness/evidence/T-404/try-2-f-power-line.log`, `harness/evidence/T-404/try-2-f-power-ready-dark.png`: expected no overlap / saw POWER IS READY: TAP THE ROUND SIGN (y 118) printed through SHOOT THE LAMP (y 130) for 3 s, 10.6 s into play; also in find: `try-2-b-walk-after-hit.png` |
| Extra: REPLAY TUTORIAL on TOWER with each of the 9 kept weapons | `try-2-d-maps.mjs` | pass | `harness/evidence/T-404/try-2-d-maps.log`: one tap lights the lamp with all 9 (the player then holds that weapon, not the BLASTER) |
| Full suite and build | run by the builder, not rerun | unproven here | builder: 1,930 pass, build exit 0 |

Notes
1. M16: `resetRound` in `towerWorld.js` ignoring `pickups: false` stays green, because the test uses a fake world. The browser run proves it today (0/4 pickups).
2. `try-2-a-main.log` FAIL "round 3: every pickup there" (2/4) is my check being too strict: round 3 starts both fighters on a WHISPER, as TOWER always does.
3. In `try-2-b-robot.log` and `try-2-b2-walk.log` the scripted player fell through the gap in the middle of the floor and never reached the robot. `try-2-b3-walk.mjs` takes the ladder there and replaces both.
4. The POWER IS READY tip is saved as seen at that moment (`seenTips`: power), so a player who could not read it does not get it again.

## Try 3
harness:verifier · 2026-12-26 06:43 UTC · branch claude/project-thread-4o8trc · HEAD 5779737 · changed: src/scenes/TowerScene.js src/tower/towerWorld.js src/tower/firstMinutes.js tests/firstMinutes.test.js (server/, scripts/play-counts-check.mjs, playCounts.js, their tests, docs/PRIVACY.md, docs/STORE.md: another task)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-404: the task's tests | `npx vitest run tests/firstMinutes.test.js` | pass | `harness/evidence/T-404/try-3-firstMinutes.log`: Tests 12 passed (12) |
| The new test guards the fix | mutations on a temporary copy, control green | pass | `harness/evidence/T-404/try-3-mutations.log`: condition removed: RED, 1 failed, 11 passed; tip never shown: RED. Green: N3 (note 1) |
| Try 2 fail: no HUD line over the lesson's words for a player who waits | `try-3-f-idle.mjs`, 844x390, new save, no input, two runs; every text drawn there is recorded | pass | `harness/evidence/T-404/try-3-f-idle.log`: ALL PASSED; power ready after 10.9 s, SHOOT THE LAMP drawn alone from 1.62 to 26.62 s, FIND THE ROBOT for all of find (only the clock above it); `try-3-f-A-power-ready-dark.png`, `try-3-f-A-find.png` |
| The tip is not marked as seen in the lesson | same run | pass | `harness/evidence/T-404/try-3-f-idle.log`: seenTips [] after the lesson, both runs |
| The tip shows later in the same match | run A: power used once after the lesson, then the recharge | pass | `harness/evidence/T-404/try-3-f-idle.log`: tip in round 1 with no lesson words, then saved; `try-3-f-A-tip-later.png` |
| The tip shows in the next match when the power was never used | run B (test aid: the player is put near the robot to win match 1) | pass | `harness/evidence/T-404/try-3-f-idle.log`: match 1 saved with seenTips [], tip 10.7 s into match 2; `try-3-f-B-tip-later.png` |
| Smoke: one tap lights the lamp, the match goes on, no page errors | `try-3-a-smoke.mjs` (Enter on Home, one touch, real keys) | pass | `harness/evidence/T-404/try-3-a-smoke.log`: ALL PASSED; here the power is ready after the lesson and the tip shows at once; `try-3-a-light.png`, `try-3-a-tip.png` |
| Full suite and build | run by the builder, not rerun | unproven here | builder: 1,937 pass, build exit 0 |

Note
1. N3: the tip held back only in the dark and light steps, not in find (`holds` instead of `words`), stays green: the new test covers the dark step only. The code is right today; in the browser find showed no tip, but no power became ready in that step.
