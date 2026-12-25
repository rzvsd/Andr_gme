## Try 1
harness:verifier · 2026-12-25 23:35 UTC · branch claude/project-thread-4o8trc · HEAD 13e176d · changed: docs/PRIVACY.md docs/STORE.md docs/playtest/ scripts/play-report.mjs tests/playReport.test.js tests/privacyText.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-403: the table for the sample | `node scripts/play-report.mjs --file harness/evidence/T-403/sample.json` | pass | `harness/evidence/T-403/try-1-report.log`: exit 0, 13 rows (12 levels and daily) |
| Unit test | `npx vitest run tests/playReport.test.js` | pass | `harness/evidence/T-403/try-1-test.log`: Tests 3 passed (3) |
| Recompute on my own | separate Python script over all 657 lines, all 13 rows | pass | `harness/evidence/T-403/try-1-recompute.log`: level 10 = 88, 24, 60, 4, 27.3%, 82; level 4 = 56, 39, 12, 5, 69.6%, 88.5 (printed 89, rounded) |
| break: no file, bad lines, empty list, no list, unknown version | five runs | pass | `harness/evidence/T-403/try-1-break.log`: usage or clear error with exit 1; bad lines "Skipped 2 lines" |

Note: `sample.json` is ignored by git (`.gitignore` line 20). The check cannot run in a fresh clone unless it is added with `git add -f`.
Note: the report reads a saved file only; reading from the server waits for T-401.
