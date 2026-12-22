## Try 1
harness:verifier · 2026-12-19 22:43 · branch claude/festive-wiles-c20464 · HEAD 98d7eff · changed:  M harness/PROGRESS.md; M src/config/progress.js; M src/tower/towerWorld.js; M tests/progress.test.js;?? src/hero/lantern/cards.js;?? src/tower/movement.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` passes | `npm test`, full suite | pass | `try-1-verify-test.log`: 23 files passed, 441 tests passed, exit 0 |
| Each rule earns its card once | `npx vitest run tests/progress.test.js --reporter=verbose`; own probe: 4 random careers of 400 matches | pass | `try-1-verify-progress-test.log`: 110 passed, 46 rule cases plus 2 free cards = 48 cards; `try-1-verify-probe-2.log`: "once each" ok 4 of 4 |
| Same input gives the same cards | same test file; own probe replays each career | pass | `try-1-verify-progress-test.log`: "gives the same cards for the same state, and changes nothing in it"; `try-1-verify-probe-2.log`: "repeatable" ok 4 of 4 |
| Finishes follow the table | same test file; own probe with the DDC 7.7 finishes typed by hand | pass | `try-1-verify-probe-2.log`: every finish line ok; creature card plain at 9 wins, gold at 10, glow at 50 |
| A full v1 save gets exactly the listed cards | same test file; own probe with its own list | pass | `try-1-verify-probe-2.log`: "v1 exact list 30 cards" ok; no flawless, glow-up or daily card |
| The pace test (DDC 7.4) passes with cards | same test file | pass | `try-1-verify-progress-test.log`: "a new card in each of the first 5 sessions" passed |
| `npm run build` | `npm run build` | pass | `try-1-verify-build.log`: built in 3.38s, exit 0 (chunk size warning only) |

Notes:
- `try-1-verify-probe.log` has 1 failed line and exit 1. The fault was in the probe: it expected every random career to find every secret. Career 99 never found `depot.chicken`. `try-1-verify-probe-2.log` has the corrected line and 0 failed.
- The T-200 files (`src/tower/movement.js`, `src/tower/towerWorld.js`) were being edited in the same checkout during the full suite and the build.
- The four factory creatures have no def yet. Their cards are in the table and their rules are tested, but the save does not get them until the def exists.
- No browser check was run: the task's check does not ask for one.
