
## Try 0 (baseline)
harness:verifier · 2026-12-25 23:16 · branch claude/project-thread-4o8trc · HEAD d05f56b · changed: none

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-400 / `npx vitest run tests/playCounts.test.js` | as written (with --no-install) | fail | harness/evidence/T-400/try-0-playcounts.log: expected the play count tests to pass / saw "No test files found, exiting with code 1" |
| `npm test` | as written | pass | harness/evidence/T-400/try-0-test.log: Test Files 51 passed (51), Tests 1881 passed (1881) |
| `npm run build` | as written | fail | harness/evidence/T-400/try-0-build.log: expected a finished build / saw "Rollup failed to resolve import "@capacitor/app" from src/platform/back.js", exit 1 |

Note: the build failure is not T-400 code. `@capacitor/app`, `@capacitor/haptics` and `@capacitor/share` are in package.json
and package-lock.json but not in this container's node_modules. `npm ci` would install them; not run (needs owner approval: install dependencies).

## Try 1
harness:verifier · 2026-12-25 23:28 · branch claude/project-thread-4o8trc · HEAD d05f56b · changed: harness/PRD.md harness/TASKS.md src/config/settings.js src/scenes/SettingsScene.js src/scenes/TowerScene.js tests/settings.test.js; new: src/config/playCounts.js tests/playCounts.test.js harness/evidence/T-400/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-400 / `npx vitest run tests/playCounts.test.js` | as written | pass | harness/evidence/T-400/try-1-playcounts.log: Tests 16 passed (16), exit 0 |
| `npm test` | as written | pass | harness/evidence/T-400/try-1-test.log: Test Files 52 passed (52), Tests 1897 passed (1897), exit 0 |
| `npm run build` | as written | pass | harness/evidence/T-400/try-1-build.log: built in 5.59s, exit 0 (one chunk-size warning) |
| A-400 app: finished and abandoned matches add one count with the six fields only | dev server 5191, Chromium 844x390, `try-1-app-check-b.cjs` | pass | harness/evidence/T-400/try-1-app-run2.log: quit, win, loss, duel, daily and a reload in a match gave one count each; an untouched match of 65.5 s gave "loss", 66 (first run, try-1-app.log) |
| No server set: nothing is sent, no request leaves localhost | all requests of the page logged, dev server and production build | pass | try-1-app-run2.log part A and C: outside [], no POST; try-1-run2-privacy-no-server.png |
| A-400 app: one batch when online and a server is set, never blocks a frame, failure keeps the queue | the page got playCounts.js with a local test server (localhost:5192); the file in the repo was not touched | pass | try-1-app-run2.log part B: 500, offline and no answer keep the queue; back online 1 POST with 3 counts, queue empty; median frame 33.4 ms, with a hanging server 33.3 ms; no cookie, no referer |
| A-400 app: the Settings switch off stops both | PRIVACY and COUNTS tapped in the app (same local test server) | pass | try-1-app-run2.log: playCounts false, queue [], then 0 counts and 0 POSTs, also after a reload; on again sends; try-1-privacy-counts-on.png, try-1-privacy-counts-off.png |

Notes:
- Win and loss in the short matches were ended by calling the scene's own end step with a set score; the untouched match ended by itself.
- Not covered: a real Android phone (platform "app", a swipe away from the recent apps). A reload in a match stood in for it.
- The text with a server says "win or loss"; the counts also hold "quit". It also drops the line about Share and Challenge that the text without a server has. For A-402 to settle.
- The first run of the app script (try-1-app.log) stopped at the Settings tap by a mistake in the script (wrong field names of a rect); try-1-app-check-b.cjs is the corrected script, all 23 checks pass.
