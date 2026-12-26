## Try 1
harness:verifier · 2026-12-25 23:35 UTC · branch claude/project-thread-4o8trc · HEAD 13e176d · changed: docs/PRIVACY.md docs/STORE.md docs/playtest/ scripts/play-report.mjs tests/playReport.test.js tests/privacyText.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-410: 10 minutes on the owner's phone, no crash | not run | unproven | waiting for the owner; no run log in `harness/evidence/T-410/` |
| Step 2: MAP, HEROES, ROAD, BOOK, gear, and back | tapped once each at 844x390 | pass | `harness/evidence/T-409/try-1-walk.log`: each opens with one tap and BACK leads Home; `try-1-door-*.png` |
| Step 3: triple tap top left shows the frame counter with an average | three taps at 30,30 in a match | pass | same log: counter true, paused false; `try-1-triple-tap.png`; `src/core/Game.js` 689-704 |
| Steps 6, 7: the match waits | page hidden 3 s in a match | pass | same log: paused true, clock moved 0; `try-1-pause.png` (browser, not a phone) |
| Build commands | compared with `package.json`, `AGENTS.md`, `docs/RELEASE.md`, `PROGRESS.md` | pass | same commands; not run here |

Note: `phone-run.md` is ignored by git (`.gitignore` line 20). The owner gets it with `git pull` only if it is added with `git add -f`.
Note: "The phone has the PR 19 version since 2026-12-25" has no record in `PROGRESS.md`; not confirmed. Step 5 says "workshop"; the screens say UPGRADE and UPGRADES.
