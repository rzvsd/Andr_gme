# T-41 evidence: Menu and result screen show only what works (A-39)

## Try 0 (baseline)
harness:verifier · 2026-12-09 20:06 · branch claude/project-thread-mjevk5 · HEAD e062b73 · changed: harness/TASKS.md

Evidence is kept in the worktree (harness/evidence/T-41/), not the main checkout: the main checkout is on another branch with uncommitted work and must not be touched.

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1 npm test passes | `npm test` | pass | harness/evidence/T-41/try-0-test.log: "Test Files 22 passed (22)", "Tests 158 passed (158)", exit 0 |
| 2 npm run build passes | `npm run build` | pass | harness/evidence/T-41/try-0-build.log: "built in 3.16s", exit 0 (chunk-size warning only) |
| 3 A-39 menu has no VS FRIEND cell and no P2 picker | grep src/config/versusMatchMode.js, src/scenes/MenuScene.js, tests/menuLayout.test.js | fail | harness/evidence/T-41/try-0-grep-menu.log: expected no VS FRIEND / P2 picker / saw versusMatchMode.js:10 `name: "VS Friend"` (key human-vs-human, p2Label "P2"); MenuScene.js:52 segmented cells "VS BOT, VS FRIEND", "friend" view with p2 stage chips (MenuScene.js:145, 985); tests/menuLayout.test.js:186 expects "VS FRIEND" text and :233 "lets P2 pick" |
| 4 A-39 result screen (VS BOT tower match) has no DODGED tile | grep src/scenes/GameOverScene.js, tests/resultLayout.test.js | fail | harness/evidence/T-41/try-0-grep-result.log: expected no DODGED tile / saw GameOverScene.js:506 `["DODGED", p1Dodges : p2Dodges]` for every versus result and :512 for the solo result; tests/resultLayout.test.js:213 and :314 expect "DODGED" |
| 5 A-39 screenshots of menu and result at 891x411 and 844x390 | not run | unproven | No headless browser in node_modules (no playwright or puppeteer); installing one needs owner approval: install dependencies. Optional at baseline per the task input. |

## Try 1
harness:verifier · 2026-12-09 20:16 · branch claude/project-thread-mjevk5 · HEAD e062b73 · changed: harness/TASKS.md src/config/versusMatchMode.js src/scenes/GameOverScene.js src/scenes/MenuScene.js tests/menuLayout.test.js tests/resultLayout.test.js tests/versusMatchMode.test.js tests/versusPause.test.js harness/evidence/T-41/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1 npm test passes | `npm test` | pass | harness/evidence/T-41/try-1-test.log: "Test Files 22 passed (22)", "Tests 152 passed (152)", exit 0 (menuLayout 13, resultLayout 15, versusMatchMode 2, versusPause 11) |
| 2 npm run build passes | `npm run build` | pass | harness/evidence/T-41/try-1-build.log: "built in 9.11s", exit 0 (chunk-size warning only) |
| 3 A-39 menu has no VS FRIEND cell and no P2 picker | grep src + runtime: read `__game.currentScene.controls` on the menu at 891x411 and 844x390 | pass | try-1-grep-menu.log: roster has one mode "human-vs-bot"; no "friend"/cycleVersusMatchModeKey in src (only a comment on old saved key). try-1-runtime-menu-891x411.log, try-1-runtime-menu-844x390.log: controls = sound, play, chip:p1:{pudd,chonk,ninja,vector}, prev, next; no mode cell, no chip:p2:* |
| 4 A-39 result after VS BOT tower match has no DODGED tile | grep GameOverScene.js + runtime: real PLAY click, 4 s tower match, `s.finish(g)` shortcut, read scene state | pass | try-1-grep-result.log: no "dodge" in GameOverScene.js. try-1-runtime-result-891x411.log: resultMeta matchModeKey "human-vs-bot", 2 tiles; screen text "KILLS 5 : 3", "TIME 0:00", REMATCH, MENU |
| 5 A-39 screenshots menu + result at 891x411 and 844x390, nothing overlaps or is clipped | Browser pane: resize_window, navigate, screenshot, copy file | pass | try-1-menu-891x411.jpg, try-1-result-891x411.jpg, try-1-menu-844x390.jpg, try-1-result-844x390.jpg; logs list all rects inside the design box, no overlap |

Observations (not A-39 failures, outside the T-41 diff):
- Result fighter lighting is not stable: at 844x390 the loser (BOT) is a black silhouette with white eyes and the winner is dim; at 891x411 the loser was fully lit. See try-1-runtime-result-844x390.log. GameOverScene hero code (spot/dim) is not in the diff.
- TIME showed 0:00 in the 891x411 run (stats.timeSeconds 0) after a ~4 s match with a hidden pane; 0:05 in the 844x390 run. Probably the slow hidden-pane frames, not proven.
- Screenshots are the pane's scaled JPEGs (800x369/370), not full-size PNGs; the pane was hidden (app window not available), so frames ran slowly.
