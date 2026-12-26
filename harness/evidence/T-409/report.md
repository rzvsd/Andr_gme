## Try 1
harness:verifier · 2026-12-25 23:35 UTC · branch claude/project-thread-4o8trc · HEAD 13e176d · changed: docs/PRIVACY.md docs/STORE.md docs/playtest/ scripts/play-report.mjs tests/playReport.test.js tests/privacyText.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-409: under 60 lines | `wc -l docs/playtest/kids-test.md` | pass | `harness/evidence/T-409/try-1-print.log`: 42 |
| A-409: fits one printed A4 page | pandoc to HTML, Chromium PDF, 10, 11 and 12 px | pass | `try-1-print.log`, `try-1-print-standards.log`, `try-1-print-a4-1.png`: portrait 1 page at every size (landscape at 12 px: 2) |
| A-409: holds what to say, what to watch, a notes table | read | pass | all three sections are there |
| PLAY on Home, JUMP, ladders, POWER, TRY AGAIN, Zip at level 3 | played at 844x390 with touch, on a copy of the code (port 5192); loss set by script, wins recorded through `recordMatch` | pass | `try-1-walk.log`: level 1, ladders 20, power true; Zip false before the win of level 3, true after. `try-1-home.png`, `try-1-first-match.png`, `try-1-after-loss.png`. The POWER button shows only a sign, no word |
| "a new private tab: each child then starts from zero" | second tab in the same private session | fail | `try-1-walk.log`: expected an empty save / saw the save of the first tab (matches 1). In browsers whose private tabs share one session (Chrome on Android), all private tabs must be closed first |
| A-409: owner's notes in `harness/evidence/T-409/` | looked | open | no notes yet, the owner tests with children |

Not checked: that the public address opens (this machine may not reach it). The site is built from `main_2`, which holds PR 19.
