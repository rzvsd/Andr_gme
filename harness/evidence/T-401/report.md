## Try 1
harness:verifier · 2026-12-26 06:45 UTC · branch claude/project-thread-4o8trc · HEAD 5779737 · changed: docs/PRIVACY.md docs/STORE.md src/config/playCounts.js src/scenes/TowerScene.js src/tower/towerWorld.js tests/playCounts.test.js tests/privacyText.test.js harness/evidence/T-404/ scripts/play-counts-check.mjs server/ src/tower/firstMinutes.js tests/countServer.test.js tests/firstMinutes.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1. A-401: insert accepted, public read refused | `NODE_USE_ENV_PROXY=1 node scripts/play-counts-check.mjs` (live) | pass | `try-1-live-check.log`: 204, 403, 405, 404, exit 0 |
| 2. Live server refuses or ignores the rest; no answer holds counts or an error detail | 25 requests, `try-1-probes.mjs`; rows read back | pass | `try-1-probes.log`: "25 requests, 0 failed"; `try-1-account-readback.log`: only check rows stored, live file = repo file (same sha256) |
| 3. Rate limit and SQL in the local runtime | `cd /tmp/cf && node /tmp/cf/run.mjs` (same as `local-runtime.mjs`) | pass | `try-1-local-runtime.log`: "130 more, last answer 429 121"; six columns, integer seconds, level 3 integer, daily text. Limit not tried on the live server |
| 4a. Finished match and left match: one POST, exactly six fields | production build at the true origin, Chromium, answered locally | pass | `try-1-e2e-b-finish.log` (loss, 78 s), `try-1-e2e-a-switch.log` (quit, 4 s); no cookie, no referer |
| 4b. Switch off in Settings > PRIVACY stops it and empties the queue | same, by taps; then a match, a restart, a match | pass | `try-1-e2e-a-switch.log`: newPosts 0, queue []; `try-1-e2e-privacy-off.png` |
| 4c. Server unreachable: the game plays on and keeps the count | refused, hanging, 503, offline | pass | `try-1-e2e-c-unreachable.log`: median frame 33.4 / 33.3 ms, 3 kept, then one batch of 4 |
| 4d. A real browser against the live server (own preflight, not intercepted; only version check lines) | seeded queue of 2 check lines, page load | pass | `try-1-e2e-d-live-dev.log`: "OPTIONS Preflight 204", "POST Fetch 204" |
| 4e. Development server sends nothing | http://localhost:5173, one left match | pass | `try-1-e2e-d-live-dev.log`: posts 0, one count kept, server false |
| 5. Privacy text against code (PRIVACY.md, STORE.md, dialog, site page) | read against worker.js, playCounts.js, the live settings | fail | expected every sentence true / saw "Then nothing more is sent" broken by the two rows below. All other claims hold (EU: jurisdiction eu; logs off; last 200; address not read or stored); the site page holds the full text of PRIVACY.md |
| 6. Unit tests | `npx vitest run` of the three files | pass | `try-1-vitest.log`: "Tests  26 passed (26)" |
| break: game starts with the switch off and a line waiting | seeded save | fail | `try-1-e2e-c-unreachable.log`: expected 0 posts / saw 1 |
| break: switch off in a second tab while a match runs in the first, then a fresh start | two real tabs, taps only | fail | `try-1-e2e-e-off-two-tabs.log`: expected 0 posts / saw 1 (tab 1), and 1 more at a fresh start with playCounts false |
| break: save with extra fields and junk; counts from before the server; 201 waiting | seeded saves | pass | `try-1-e2e-c-unreachable.log`: six fields only; 0 posts; last 200 |

Cause of the failures: `playCounts.open()` runs when `src/config/playCounts.js` is imported, before `loadSettings()` in `src/main.js:29`. At that
moment `getSettings().playCounts` is still the default `true`, so the first send never sees the saved switch. In one tab the queue is
already empty when the switch is off, so the usual path is safe; a line gets there from a second tab, or when the phone refused to save the
emptied queue. Also, a tab that is already open does not see the switch of another tab.

Notes (minor):
- `docs/STORE.md` line 68 lists only `VIBRATE`; the manifest also has `INTERNET`, which the counts now use.
- The in-game dialog says "We count: ..." but not that the counts are sent to us. True, but weaker than PRIVACY.md.
- "one line for each match": a lost answer sends a batch twice (known, TASKS.md T-400).
- The Origin header can be faked outside a browser: 120 batches x 200 lines a minute can fill the table with false counts. README says "quickly" only.
- Live requests used: 31. Rows to delete: 5 with version check.

## Try 2
harness:verifier · 2026-12-26 06:53 UTC · branch claude/project-thread-4o8trc · HEAD 51d5fd5 · changed: docs/PRIVACY.md docs/STORE.md src/config/playCounts.js src/config/settings.js src/scenes/SettingsScene.js tests/playCounts.test.js tests/privacyText.test.js harness/evidence/T-401/ scripts/play-counts-check.mjs server/ tests/countServer.test.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1a. Two tabs, off in tab 2, leave the match in tab 1 | real tabs, taps, production build at the true origin | pass | `try-2-e2e-e-two-tabs.log`: 0 posts, queue []; another match 0 posts; fresh start 0 posts |
| 1b. Fresh start with `playCounts: false`, a line and an open match waiting | seeded save (also "false" and 0) | pass | `try-2-e2e-f-start-settings.log`: posts 0, queue [], open null |
| 1c. Normal path: one POST, six fields | `try-2-e2e-a-switch.mjs` (left match; a finished match by the unit tests, in the browser in try 1); server away again | pass | `try-2-e2e-a-switch.log`, `try-2-e2e-c-unreachable.log`: "ALL PASSED" |
| 2. Settings not harmed; a new save has counts on | each switch of Settings by a tap, then a restart | pass | `try-2-e2e-f-start-settings.log`: "ALL PASSED"; no settings key = counts on |
| 3a. Live server: insert, refused read | `node scripts/play-counts-check.mjs` | pass | `try-2-live-check.log`: 204, 403, 405, 404, exit 0 |
| 3b. Live server: "event" taken, free text left out, over 64 KB refused | `try-2-probes.sh`, 7 requests; rows read back | pass | `try-2-probes.log`: 204, 204, 413 (honest length), 413 (chunked); `try-2-account-readback.log`: 3 rows, all version check |
| 3c. Live server: wrong Content-Length over 64 KB refused | body of 3 bytes that says 70000 | unproven | `try-2-probes.log`: expected 413 / saw no answer in 12 s (something before the server waits for the missing bytes); nothing stored. In the local runtime the same file says 413: `try-2-local-length.log` |
| 3d. Limit by lines, yearly clean-up (local runtime) | `cd /tmp/cf5 && node run.mjs` (= local-runtime.mjs) | pass | `try-2-local-runtime.log`: "204 204 429 429 429 rows 402", "after the yearly clean-up 0"; the cron is set live |
| 4. Privacy text against code | read against the code, the live settings, the site page | fail | expected every sentence true / saw "Then nothing more is sent" broken by the two rows below; "deletes all counts" a little too strong (note 1). The rest holds |
| 5a. Unit tests | `npx vitest run` of the four files | pass | `try-2-vitest.log`: "Tests  47 passed (47)" |
| 5b. Mutations on a copy | six | pass | `try-2-mutations.log`: five caught (saved switch, empty at open, limit by lines, clean-up, free text); one survives: without the Content-Length line all 29 pass |
| break: off in tab 2, then SOUND tapped in the pause of tab 1, match left | real tabs, taps only | fail | `try-2-e2e-e-two-tabs.log`: expected 0 posts and still off / saw 1 post and playCounts true in the save |
| break: off in tab 2, then VIBRATION tapped in the open Settings of tab 1, then a match | real tabs, taps only | fail | `try-2-e2e-e-two-tabs.log`: expected 0 posts and still off / saw playCounts true, 1 post |
| break: the phone refuses to save the switch | setItem throws, taps | pass | `try-2-e2e-f-start-settings.log`: 0 posts |

Cause of the failures: `saveSettings()` (`src/config/settings.js`) merges a change into the settings this tab holds in memory and writes all of
them, so a tab that still holds `playCounts: true` writes the switch back on. It then stays on for good. Only the web game with two open tabs;
the Android app has one page. Merging into the settings as saved on the phone would close it.

Notes (minor):
1. "Once a year ... our server deletes all counts": D1 Time Travel can bring them back for 7 more days, and README invites the owner to save
   a report before. PRIVACY.md mentions neither.
2. Contact points to the email on the Google Play listing; until the listing is public, only the public project page works.
3. "level results ... are stored only on your device" stands just above the bullet that sends the result of each match.
4. A tab that is already open shows "COUNTS: ON" after another tab switched it off.
5. The limit lets in up to one batch over it (402 rows locally); README "about 300 lines a minute" is fair.
6. Live requests used: 11. Rows to delete: 3 with version check.

## Try 3
harness:verifier · 2026-12-26 07:00 UTC · branch claude/project-thread-4o8trc · HEAD 51d5fd5 · changed: docs/PRIVACY.md docs/STORE.md src/config/playCounts.js src/config/settings.js src/scenes/SettingsScene.js src/scenes/TowerScene.js tests/playCounts.test.js tests/privacyText.test.js tests/settings.test.js harness/evidence/T-401/ scripts/play-counts-check.mjs server/ tests/countServer.test.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1a. Off in tab 2, then SOUND in the pause of tab 1, match left | real tabs, taps, `dist-site` at the true origin | pass | `try-3-e2e-e-two-tabs.log`: 0 posts, playCounts false; the same script on a build with the old `saveSettings` fails: `try-3-e2e-e-two-tabs-old-saveSettings.log` "3 FAILED" |
| 1b. Off in tab 2, then VIBRATION in the open Settings of tab 1, then a match | same | pass | `try-3-e2e-e-two-tabs.log`: playCounts false, 0 posts, "ALL PASSED"; `try-3-e2e-tabA-privacy.png` shows COUNTS: OFF |
| 1c. The same on a build of the current files | copy in /tmp, because `TowerScene.js` changed (06:54:56) after `dist-site` was built (06:54:13) | pass | `try-3-build-snapshot.log` exit 0; `try-3-e2e-e-two-tabs-snapshot.log`: "ALL PASSED" |
| 2a. One match, one POST, six fields | a left match, and a match played to its end | pass | `try-3-e2e-a-switch.log`, `try-3-e2e-b-finish.log`: "ALL PASSED" |
| 2b. Every toggle saves and stays after a reload | taps on all six switches | pass | `try-3-e2e-f-start-settings.log`: "ALL PASSED" |
| 2c. Storage refuses writes: two toggles one after the other both hold | setItem throws, taps | pass | `try-3-e2e-g-refused.log`: second save holds the first change; still so after Home and back (`try-3-e2e-refused-2-settings-again.png`) |
| 2d. ... and hold for the visit, also after a match | same script | fail | `try-3-e2e-g-refused.log`: expected SOUND, VIBRATION and counts still off / saw all three on again after one match. 0 posts all the same. Older than this change: `try-3-e2e-g-refused-old-saveSettings.log` fails alike |
| 3. Privacy text: changed bullets against the code and D1 Time Travel | read; Cloudflare docs; repo settings | pass | `try-3-privacy-check.log`: 7 days free, 30 paid, so "at most 30 days" is true; allowBackup false; issues page public and on. No untrue sentence found (notes 1, 3) |
| 4a. Unit tests | `npx vitest run` of the four files | pass | `try-3-vitest.log`: "Tests  49 passed (49)" |
| 4b. Mutations on a copy: old `saveSettings`; no Content-Length check; (extra) merge also after a refused save | three copies in /tmp | pass | `try-3-mutations.log`: each "1 failed, 48 passed" |
| break: one refused save in tab 1, counts switched off in tab 2 (saved), SOUND in tab 1 (saves again), then a match | real tabs, taps, setItem throws once | fail | `try-3-e2e-h-corners.log`: expected still off and 0 posts / saw playCounts true, 1 post |

Causes:
- 2d: `TowerScene.js` lines 95 and 155 call `loadSettings()`, which replaces the settings of the visit by the old ones of the phone. The switch
  `stopped` in `playCounts.js` still keeps the counts off until the game closes, but PRIVACY then says COUNTS: ON. The comment "it holds until the
  game closes" (`settings.js`) is not true after a match.
- break: after a refused save `saveSettings()` takes the settings of the visit as its base, and they hold the old `playCounts: true`. Needs two tabs
  and a refusal that goes away again, so very rare. The comment in `settings.js` names this choice.

Notes (minor):
1. README lets Claude save all rows as `counts.json` for the report. PRIVACY.md says we keep only totals after 1 July: delete that file after the report.
2. MUSIC off in tab 2, then SOUND in the pause of tab 1: MUSIC goes on again (`try-3-e2e-h-corners.log`), because the pause saves both sound
   switches from its own copy (`TowerScene.js`, about line 602). No effect on the counts.
3. PRIVACY.md "Then nothing more is sent" does not hold in the rare break above, nor after a restart when the phone refused to save the switch
   (Settings shows NOT SAVED then).
4. `dist-site` lacks the last edit of `TowerScene.js`; build again before it goes online.
