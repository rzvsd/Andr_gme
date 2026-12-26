# T-400 try 1: wide review (what the change breaks outside the task)
2026-12-25, branch claude/project-thread-4o8trc, uncommitted diff. Reviewer did not build it.

Blockers: none. While `COUNT_SERVER` is "" nothing is sent and play is not touched. Findings 1 to 3 should be closed before T-401 sets a server.

| # | Mark | Where | expected / saw |
|---|---|---|---|
| 1 | minor (fix before T-401) | `src/scenes/TowerScene.js:151`, `src/config/settings.js` loadSettings, `src/config/playCounts.js` start | expected COUNTS: OFF to hold until the player turns it on / saw: when the phone refuses the save (storage full or blocked), the next match calls `loadSettings()`, which reads the old save or the default `true`, so counting and sending start again. Probe: off, `loadSettings()`, one match: 1 count sent |
| 2 | minor (fix before T-401) | `src/config/playCounts.js:103,107` | expected an abandoned match to be in the queue and go out / saw: a match swiped away stays in `open` until the next match starts; nothing flushes at boot. Probe: reopened without a new match: waiting 0, sent 0. The level on which a player swipes away for good is never reported, which is what the counts are for |
| 3 | minor (for T-401) | `tests/settings.test.js:314-328`, `tests/playCounts.test.js:37,235` | expected T-401 to set the address in the one file it owns / saw 3 tests fail in a copy with an address set: they read the live `COUNT_SERVER` through `privacyDialogSpec()`. The dialog with a server also drops the two lines on what Share and Challenge send (`src/scenes/SettingsScene.js:66-71`) |
| 4 | minor | `src/config/playCounts.js:83-88` | expected one match, one count / saw a batch that arrived but whose answer was lost (10 s limit, app closed) sent again whole. Probe: server holds the same win twice. A batch has no mark, so the server cannot tell |
| 5 | minor (web) | `src/config/playCounts.js:54-60,103` | expected one count for each match with the game in two tabs / saw the second tab count the match still open in the first as a quit, then the first count it as a win. Probe: `1:quit, 1:win, 2:win`. The tabs also overwrite each other's queue |
| 6 | minor | `src/config/playCounts.js:117` | expected `end()` to keep the seconds that `keep()` saved / saw seconds 0 when no `start()` ran on this page (`secondsNow` is null). In the game only when `onEnter` throws before line 190 (no WebGL) with an old match open |
| 7 | minor | `src/scenes/TowerScene.js:378,434` | expected a match that is decided to count as win or loss / saw `quit` when the player leaves during the last knockout or its replay: `finish()` runs only after the replay. The progress save has the same rule, so the two agree |

Checked and fine
- Match ends: win, loss, pause and quit, rematch, next level. Every way goes through `Game.#enter`, which runs `onExit` once; after `finish()` the `end("quit")` in `onExit` does nothing. Android Back and Escape only pause.
- Kinds: level, `daily`, `friend` (also a challenge on a level), `duel` (also REPLAY TUTORIAL). The first match of a new player counts as level 1.
- `settings.js` users: the pause menu saves only sound and music, `playCounts` stays. Older saves get `true`.
- Import cycles: `playCounts.js` reaches 47 modules, never itself; no scene or UI module among them.
- Frame: worst `start` + `end` with a full queue of 200 is 0.54 ms on this machine (18 KB), at scene change only, never in a play tick.
- Identity: six checked fields, no id, no time. All 16 hero and champion ids pass the pattern. A request still shows the phone's internet address to the server (for the text of T-402).

Tests: `npx vitest run` on the 12 files that cover the scenes, settings, back, levels and progress: 12 files, 1024 tests passed.
Not run: `npm test` (another agent), a browser, a phone. Probes ran in /tmp on the repo's modules with a fake storage and server.
