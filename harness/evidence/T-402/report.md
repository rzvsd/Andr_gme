## Try 1
harness:verifier · 2026-12-25 23:35 UTC · branch claude/project-thread-4o8trc · HEAD 13e176d · changed: docs/PRIVACY.md docs/STORE.md docs/playtest/ scripts/play-report.mjs tests/playReport.test.js tests/privacyText.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-402: the texts name exactly the count fields | `npx vitest run tests/privacyText.test.js` (red before: `try-0-red.log`, 2 failed) | pass | `harness/evidence/T-402/try-1-test.log`: Tests 2 passed (2) |
| Every sentence of the new bullet is true today | read against `src/config/playCounts.js`, `SettingsScene.js`; one match played at 844x390 | pass | six fields, no more; last 200 (`QUEUE_MAX`); `COUNT_SERVER = ""`, so `flush()` returns; the switch exists in `privacyDialogSpec` only with a server. `harness/evidence/T-409/try-1-walk.log`: saved count has six keys, requests outside: [] |
| The privacy page of the site holds the bullet | `npm run build:site`, then `dist-site/privacy/index.html` | pass | `harness/evidence/T-402/try-1-build-site.log`: exit 0, bullet printed at the end |
| break: seventh field; policy without the seconds; server on with old texts (scratch copy) | mutations M1, M3, M4 | pass | `harness/evidence/T-402/try-1-mutations.log`: the test goes red each time |

Note (for T-401, not a fault today): with a server on and the policy text exactly as `docs/STORE.md` proposes it, the test stays red (M2):
expected 'last 200 matches' / saw a text without it. The proposed text or the test needs a change then.
