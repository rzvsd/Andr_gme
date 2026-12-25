## Try 1
harness:verifier · 2026-12-24 10:43 · branch claude/project-thread-68to8e · HEAD 3712fd6 (the run began on d7ec5d5 with the T-362 fixes not committed; they were committed while it ran) · changed: harness/evidence/T-365/ 

How the films were made: Home, a real match scene ended with a set score through its own finish(), the real Result page, a touch on its MENU or MAP key, then Home with the page clock stepped (a frame every 34 ms). The numbers are the words drawn on the canvas, read beside the saved progress.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `tests/home.test.js` (with `tests/tokens.test.js`) | `npx vitest run` on the two files | pass | `try-1-home-test.log`: 75 passed, exit 0 |
| Strip: a win with 4 stars | free duel 3-0, 27 stars before | pass | `try-1-strip-win-4-stars.png`, `try-1-reward-show.log`: 27, 28, 29, 30, 31, the ring of the gift at 30 pops, coins 240 to 255; last frame of the show 1575 ms; save 31 and 255 |
| Strip: a loss with 1 star | free duel 1-3, 10 stars before | pass | `try-1-strip-loss-1-star.png`, `try-1-reward-show.log`: one star, 10 to 11, coins 40 to 45, last frame 1406 ms, no hop |
| Strip: a tap in the middle | empty sky at 723 ms; also at 76 and 1261 ms, on ROAD, on PLAY, and the Tab key | pass | `try-1-strip-tap-in-the-middle.png`, `try-1-strip-tap-on-road.png`, `try-1-reward-show.log`: the next frame shows 31 and 255, no star flies on; ROAD opens, PLAY starts the match |
| Strip: calm mode | the same win with REDUCE FLASHING | pass | `try-1-strip-calm-mode.png`: 31 and 255 from the first frame, no star flies (the hero still hops) |
| A-364 after a free duel and after the Daily: counts true, 1.6 s at most | also 11 stars and a goal, a rematch paid together, the last gift, a stop of 0.9 s, a reload in the middle | pass | `try-1-strip-daily-11-stars-goal.png`, `try-1-strip-last-gift.png`, `try-1-reward-show.log`: counts never fall, last frame of the show at 1580 ms at the latest, end equals the save each time |
| A-364 after a level, the match that PLAY on Home starts | touch PLAY, win level 5 3-0, Result, its MAP key, BACK to Home | fail | expected the stars fly to their count after a win / saw no show: the map and Home show 31 from their first frame (27 before the match). `try-1-reward-show.log` (lines "level"), `try-1-strip-level-win-home.png`, `try-1-shot-level-win-map.png` |
| `npm test`, `npm run build`, `npm run lint:design` | as written | pass | `try-1-npm-test.log`: 1369 passed (1369), exit 0; `try-1-build.log`: built in 19.50s, exit 0; `try-1-lint-design.log`: 0 finding(s) |

Notes:
1. The failed row: after a level the Result shows no key that leads straight to Home (NEXT LEVEL, PLAY IT, MAP); by the code only Android Back or Escape does (not run), and Home plays the show only when it is entered from the match or the Result. So by the keys on the screen the show is seen after a free duel or the Daily, not after a level, won or lost. The brief says "LOBBY, or MAP after a level" and does not say where the stars of a level fly. The Result page does count the stars up, without flying stars. Needs a decision, or a show on the map or at the next Home.
2. Frame gaps in real time, headless browser, under 1 GB of memory free (`try-1-frame-gaps.log`): cold start up to 533 ms; Home after a match 84 to 334 ms in five of six runs and 1781 ms in one; the four longest are at the first frame of Home. The profile of the worst gaps names no function of the game: the time is "(program)" and "(idle)", so not the script of Home. The cause is not proven; the browser, its graphics process or the memory of this PC are likely. The phone (T-367) must tell.
3. After a match on another map Home shows the world of that map for about 400 ms while it fades to the player's own (`try-1-strip-daily-11-stars-goal.png`, 46 to 420 ms).
4. In these saves the bubble said NEW HERO or NEW COLOUR before and after the show, so its turn to a new gift was seen only in the unit test.
5. The gap script was ended by its time limit after its last reading; no browser of this run is left. No verify file was named. Not checked here: the phone.

## Try 2
harness:verifier · 2026-12-24 12:04 · branch claude/project-thread-68to8e · HEAD 3712fd6 · changed: src/scenes/MenuScene.js, src/ui/lobbyParts.js, tests/home.test.js, harness/evidence/T-365/ (the fixes of round 1, not committed; the same files at the start and the end of this run)

Films made as in try 1. "ms" in the log is the clock of the visit, which waits when the picture stops; "clock" is the plain time since the first frame.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `tests/home.test.js` (with `tests/tokens.test.js`) | `npx vitest run` on the two files | pass | `try-2-home-test.log`: 78 passed (78), exit 0 |
| Strip: a win with 4 stars | free duel 3-0, 27 stars before | pass | `try-2-strip-win-4-stars.png`, `try-2-reward-show.log`: 27, 28, 29, 30, 31, the ring of the gift pops, coins 240 to 255; last frame of the show 1569 ms; save 31 and 255 |
| Strip: a loss with 1 star | free duel 1-3, 10 stars before | pass | `try-2-strip-loss-1-star.png`, `try-2-reward-show.log`: 10 to 11, coins 40 to 45, last frame 1406 ms, no hop |
| Strip: a tap in the middle | empty sky at 720 ms; also the hero at 880 ms and ROAD at 720 ms | pass | `try-2-strip-tap-in-the-middle.png`, `try-2-reward-show.log`: the next frame shows 31 and 255 and no star; ROAD opens |
| Strip: calm mode | the same win with REDUCE FLASHING | pass | `try-2-strip-calm-mode.png`, `try-2-reward-show.log`: 31 and 255 from the first frame, no star flies (the hero still hops) |
| A-364 after a free duel, a rematch, the Daily and the last gift: counts true, 1.6 s at most | the real match, Result and MENU key | pass | `try-2-reward-show.log`: no count falls, each ends at the save (31/255, 31/260, 38/280, 242/10005), last frame of the show at 1599 ms at the latest |
| A-364 after a level, the match that PLAY on Home starts | touch PLAY, win level 5 3-0, Result, its MAP key, BACK to Home | fail | expected the stars fly to their count after a win / saw no show: the map and Home show 31 and 300 from their first frame (27 and 240 before the match). `try-2-reward-show.log` (lines "level"), `try-2-shot-level-win-map.png`, `try-2-shot-level-win-result.png` |
| Fix of round 1: a stop does not eat the show | the page clock jumps 1700 ms after the first frame, and 900 ms at 400 ms | pass | `try-2-strip-stop-after-first-frame.png`, `try-2-reward-show.log` (lines "gapfirst", "gap"): 27, 28, 29, 30, 31 are all seen after the stop |
| Fix of round 1: the hero does not blink when a sheet closes | a plain test sheet on Home closed by its own code, a frame every 17 ms | pass | `try-2-strip-sheet-closes.png`, `try-2-reward-show.log` (lines "sheet closes"): the still is never drawn, the hero fades in once from 0 to 1 |
| `npm test` | as written, with nothing beside it | pass | `try-2-npm-test-again.log`: 1372 passed (1372), exit 0. See note 2: a first run failed 3 tests |
| `npm run build`, `npm run lint:design` | as written | pass | `try-2-build.log`: built in 45.41s, exit 0; `try-2-lint-design.log`: 0 finding(s) |

Notes:
1. The failed row is the open major of round 1. The parts a page needs (the memory of the save, the plan, the clock, the flights) are now in `src/ui/lobbyParts.js` and tested, but no page except Home uses them: `src/scenes/LevelsScene.js` is not owned by this task. A level lost has no show either.
2. The first `npm test` (`try-2-npm-test.log`) ran beside the build and failed 3 tests: `tests/hall.test.js` (expected 0 to be greater than 0), `tests/starBook.test.js` (RING WORLD: expected 10.94 to be 11 or more), `tests/workshop.test.js` (expected [ 'thing:moon' ] to equal []). Those files alone: 76 passed (`try-2-three-files-alone.log`). None is changed here. They likely depend on the speed of the computer (the test clock goes on with real time); not proven.
3. With a stop the show ends later on the plain clock: 2402 ms after a stop of 900 ms. It is 1.6 s of the visit clock. A-364 says "1.6 s at most" and names no stop.
4. Frame gaps in real time, headless, no profile (`try-2-frame-gaps.log`): four cold starts up to 150 ms; six returns after a match: none over 50 ms in two, up to 150 ms in two, 238 ms in one, and in the last one stop of 1182 ms about 3.5 s after the first frame, so after the show. The cause is still not found.
5. The project path was replaced by "[project]" in the logs of this try. No page error was seen. No verify file was named. Not checked: the phone.

## Try 3
harness:verifier · 2026-12-24 13:01 · branch claude/project-thread-68to8e · HEAD 3712fd6 · changed: harness/PRD.md, harness/TASKS.md, harness/design/lobby.md, src/scenes/LevelsScene.js, src/scenes/MenuScene.js, src/ui/lobbyParts.js, tests/home.test.js, tests/levels.test.js, harness/evidence/T-365/ (not committed)

The folder changed during this run, not by the verifier: at 12:32 the show on the level map (`src/scenes/LevelsScene.js`, `tests/levels.test.js`) and at 12:33 the new words of A-364, of the brief and of the files this task owns. The level rows, `npm test`, the build and the lint below were run after that. The other films were made before or around it; the files of Home are the same from start to end.
Films made as in try 1 and 2. "ms" is the clock of the visit, which waits when the picture stops; "clock" is the plain time.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `tests/home.test.js` (with `tests/tokens.test.js`, then also `tests/levels.test.js`) | `npx vitest run` on the files | pass | `try-3-home-test.log`: 79 passed (79), exit 0; `try-3-levels-home-test.log`: 92 passed (92), exit 0 |
| Strip: a win with 4 stars | free duel 3-0, 27 stars before | pass | `try-3-strip-win-4-stars.png`, `try-3-reward-show.log`: 27, 28, 29, 30, 31, the ring of the gift pops, coins 240 to 255; last frame of the show 1568 ms; save 31 and 255 |
| Strip: a loss with 1 star | free duel 1-3, 10 stars before | pass | `try-3-strip-loss-1-star.png`, `try-3-reward-show.log`: 10 to 11, coins 40 to 45, last frame 1408 ms, no hop |
| Strip: a tap in the middle | empty sky at 720 ms; also ROAD at 704 ms and PLAY at 512 ms | pass | `try-3-strip-tap-in-the-middle.png`, `try-3-strip-tap-on-road.png`, `try-3-reward-show.log`: the next frame shows 31 and 255 and no star; ROAD opens, PLAY starts the match |
| Strip: calm mode | the same win with REDUCE FLASHING | pass | `try-3-strip-calm-mode.png`, `try-3-reward-show.log`: 31 and 255 from the first frame, no star flies (the hero still hops) |
| A-364 on Home: counts true, 1.6 s at most | Daily with 11 stars and a goal, a rematch, the last gift, Escape on the Result of a level | pass | `try-3-strip-daily-11-stars-goal.png`, `try-3-reward-show.log`, `try-3-level-map-show.log` (lvesc): no count falls, each ends at the save (38/280, 31/260, 242/10005, 31/300), last frame 1580 ms at the latest |
| A-364 on the map after a level | PLAY on Home, level 5 ended 3-0 and 0-3, Result, its MAP key; also lost, tried again and won | pass | `try-3-strip-level-win-map.png`, `try-3-level-map-show.log`: 27 to 31 and 240 to 300; 27 to 28 and 240 to 245; 27 to 32 and 240 to 305; last frame 1584 ms at the latest; Home after it shows the same numbers and no second show |
| A-364 on the map: any tap ends it | sea at 736 ms, PLAY, BACK and the Tab key; REDUCE FLASHING | pass | `try-3-strip-level-map-tap.png`, `try-3-strip-level-map-calm.png`, `try-3-level-map-show.log`: the next frame shows 31 and 300; PLAY and BACK still work; calm: true numbers from the first frame |
| Fixes of the reviews: a stop does not eat the show | the page clock jumps 1700 ms after the first frame on Home, 900 ms on the map | pass | `try-3-strip-stop-after-first-frame.png`, `try-3-reward-show.log` (gapfirst), `try-3-level-map-show.log` (lvgap): 27 to 31 all seen after the stop |
| Fixes of the reviews: a sheet that closes | a real challenge link on a cold start and LATER; a plain test sheet on Home | pass | `try-3-strip-challenge-sheet-closes.png`, `try-3-strip-sheet-closes.png`, `try-3-reward-show.log`: no eyes of the dark, no still, the hero fades in once |
| `npm test` | as written, with nothing beside it | pass | `try-3-npm-test.log`: 1375 passed (1375), exit 0 |
| `npm run build`, `npm run lint:design` | as written | pass | `try-3-build.log`: built in 33.58s, exit 0; `try-3-lint-design.log`: 0 finding(s) |

Notes:
1. Before the change of 12:32 the map showed the new totals at once, as in try 1 and 2 (`try-3-before-map-show-*.png`, the lines "level" in `try-3-reward-show.log`). That state is gone.
2. On the map the flying coins pass over the arrow to the next island and over the words LEVEL and TWO RIVALS on the ticket (`try-3-strip-level-win-map.png`, 816 to 1156 ms). On Home they fly behind the bubble, so that no word is crossed. For the review.
3. With a stop the show ends later on the plain clock: 2362 ms on the map after a stop of 900 ms. It is under 1.6 s of the visit clock.
4. Frame gaps in real time, headless (`try-3-frame-gaps.log`): cold starts up to 185 ms; six returns to Home after a match: none over 50 ms in four, up to 183 ms and 106 ms in the other two. No stop near a second was seen this time. The cause of the earlier ones is not found.
5. The first run of the calm film ended in an error of the film script (the page clock was set to a time already past); it was run again with more time and that error is left out of the log.
6. The project path was replaced by "[project]" in the logs. No page error was seen. No verify file was named. Not checked: the phone, sound and vibration.
