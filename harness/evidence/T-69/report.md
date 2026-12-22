## Try 1

harness:verifier · 2026-12-19 18:34:30 +0200 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: M harness/PROGRESS.md;M "project overview/BUGS.md";M src/config/progress.js;M src/theme/playerRoster.js;M src/tower/fighterView.js;M src/tower/towerWorld.js;M tests/playerRoster.test.js;M tests/progress.test.js;M tests/towerMaps.test.js;M tests/versusHeroLayer.test.js;?? src/hero/lantern/motion.js;?? src/hero/lantern/rigState.js;?? src/hero/roster.js;

(T-69's own files: src/tower/fighterView.js, src/tower/towerWorld.js, project overview/BUGS.md, tests/towerMaps.test.js. The rest belongs to parallel WPs or the orchestrator.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` with the new cases | `npm test` | pass | try-1-verify-test.log: "Test Files 23 passed (23), Tests 310 passed (310)", exit 0 |
| `ARMS.plumb.fire` start and every base bullet start are feet + 1.15 and x + facing x 0.75: standing, mid-jump, landing tick, seeded world | `npx vitest run tests/towerMaps.test.js --reporter=verbose`; then the start was moved 0.1 in memory | pass | try-1-verify-towerMaps.log: "90 passed (90)". try-1-verify-mutations.log: baseY "6 failed", armsX "5 failed", so the cases catch a wrong start |
| The bot's `colDx` uses the constant | same run; read `towerWorld.js` (`colDx = foe.x - muzzleX(f)`); then `colDx` was set to the feet in memory | pass | 5 "bot PLUMB column check" cases pass; mutation colDxFeet "5 failed" |
| `npm run build` | `npm run build` | pass | try-1-verify-build.log: "built in 8.04s", exit 0 (chunk size warning only) |
| Screenshot per hero firing | Vite on port 5187, headless Chrome 844x390, each hero def put straight into the world (try-1-hero-shots.mjs) | pass | try-1-hero-*.png, try-1-hero-sheet.png, try-1-hero-run.log: all 5 heroes and PLUMB have bullet and flash at [0.75,1.15]; "page errors: 0" |

Notes
- Do not use try-1-verify-chonk, -ninja, -original and -vector images as hero proof: all show PUDD. `shots.mjs` picks the hero through the save, and the parallel T-207 edit now maps old hero ids to creature ids there. The try-1-hero-* files replace them.
- Outside this check, for the orchestrator: with T-69 and T-207 together, a match draws PUDD for every saved hero, because `getHeroDef` does not know the creature ids yet.
- Outside this check: BUG-043 is a behaviour change made by T-69. A standing shot (except BOOMER) no longer starts the DEPOT firework crate. The builder logged it; the fix is in `src/tower/mapEvents.js`, which T-69 does not own. Not rerun here.
- The test total includes cases of parallel WPs in the same checkout.

## Try 2

harness:verifier · 2026-12-19 19:18:26 +0200 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md; M "project overview/BUGS.md"; M src/config/progress.js; M src/theme/playerRoster.js; M src/tower/fighterView.js; M src/tower/towerWorld.js; M tests/playerRoster.test.js; M tests/progress.test.js; M tests/towerMaps.test.js; M tests/versusHeroLayer.test.js;?? harness/evidence/T-202/;?? harness/evidence/T-207/;?? harness/evidence/T-69/;?? src/hero/lantern/motion.js;?? src/hero/lantern/rigState.js;?? src/hero/roster.js;

(T-69's own files: src/tower/fighterView.js, src/tower/towerWorld.js, project overview/BUGS.md, tests/towerMaps.test.js. The rest belongs to parallel WPs or the orchestrator.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` with the new cases | `npm test` | pass | try-2-verify-test.log: "Test Files 23 passed (23), Tests 328 passed (328)", exit 0 |
| `ARMS.plumb.fire` start and every base bullet start are feet + 1.15 and x + facing x 0.75: standing, mid-jump, landing tick, seeded world | `npx vitest run tests/towerMaps.test.js --reporter=verbose`; then the start was moved 0.1 in memory | pass | try-2-verify-towerMaps.log: "99 passed (99)". try-2-verify-mutations.log: baseY "6 failed", baseX "6 failed", armsX "5 failed", so the cases catch a wrong start |
| The bot's `colDx` uses the constant | same run; read `towerWorld.js` (`colDx = foe.x - muzzleX(f)`); then `colDx` was set to the feet in memory | pass | 5 "bot PLUMB column check" cases pass; mutation colDxFeet "5 failed" |
| `npm run build` | `npm run build` | pass | try-2-verify-build.log: "built in 4.55s", exit 0 (chunk size warning only) |
| Screenshot per hero firing | Vite on port 5187, headless Chrome 844x390, each hero def put straight into the world (try-1-hero-shots.mjs) | pass | try-2-hero-*.png, try-2-hero-sheet.png, try-2-hero-run.log: all 5 heroes and PLUMB have bullet and flash at [0.75,1.15]; "page errors: 0" |

Notes
- The heroes are the five old ones, put into the world directly. Through a save, a match still draws PUDD for all of them (T-207 ids, see Try 1; read in code only). The test total includes cases of parallel WPs in the same checkout.
- Outside this check: BUG-043 (a level shot no longer starts the DEPOT firework crate), BUG-044 (player side) and BUG-045 (BOOMER over a single crate) are logged as open (N) in BUGS.md. All three come from the T-69 shot height. The BUG-043 fix is in `src/tower/mapEvents.js`, which T-69 does not own. Not rerun here.
- `try-0-baseline.log` still holds the local user name in paths (round 1 code review, finding 4). Redact it before the commit.

## Try 3

harness:verifier · 2026-12-19 20:10:02 +0200 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md; M "project overview/BUGS.md"; M src/config/progress.js; M src/theme/playerRoster.js; M src/tower/fighterView.js; M src/tower/towerWorld.js; M tests/playerRoster.test.js; M tests/progress.test.js; M tests/towerMaps.test.js; M tests/versusHeroLayer.test.js;?? harness/evidence/T-202/;?? harness/evidence/T-207/;?? harness/evidence/T-69/;?? src/hero/lantern/motion.js;?? src/hero/lantern/rigState.js;?? src/hero/roster.js;

(T-69's own files: src/tower/fighterView.js, src/tower/towerWorld.js, project overview/BUGS.md, tests/towerMaps.test.js. The rest belongs to parallel WPs or the orchestrator.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` with the new cases | `npm test` | pass | try-3-verify-test.log: "Test Files 23 passed (23), Tests 363 passed (363)", exit 0 |
| `ARMS.plumb.fire` start and every base bullet start are feet + 1.15 and x + facing x 0.75: standing, mid-jump, landing tick, seeded world | `npx vitest run tests/towerMaps.test.js --reporter=verbose`; then the start was moved 0.1 in memory | pass | try-3-verify-towerMaps.log: "132 passed (132)". try-3-verify-mutations.log: baseY "6 failed", baseX "6 failed", armsX "5 failed", armsY "5 failed", so the cases catch a wrong start |
| The bot's `colDx` uses the constant | same run; read `towerWorld.js` (`colDx = foe.x - muzzleX(f)`); then `colDx` was set to the feet in memory | pass | 5 "bot PLUMB column check" cases pass; mutation colDxFeet "5 failed" |
| `npm run build` | `npm run build` | pass | try-3-verify-build.log: "built in 4.12s", exit 0 (chunk size warning only) |
| Screenshot per hero firing | Vite on port 5187, headless Chrome 844x390, each hero def put straight into the world (try-1-hero-shots.mjs) | pass | try-3-hero-*.png, try-3-hero-sheet.png, try-3-hero-run.log: all 5 heroes and PLUMB have bullet and flash at [0.75,1.15]; "page errors: 0" |

Notes
- The heroes are the five old ones, put into the world directly, not through a save. The test total includes cases of parallel WPs in the same checkout.
- Outside this check: BUG-043 (DEPOT firework crate) is now fixed in `stepBullet`. The 6 "DEPOT firework crate" cases pass in this run (stub renderer). Not checked in the browser.
- Outside this check: BUG-044 (player side), BUG-045 and BUG-046 are logged as open in BUGS.md. Not rerun here.
- The bullet and flash show above the drawn blaster of the old heroes. This is the accepted hand gap, BUG-041.
- `try-0-baseline.log` still holds the local user name in paths. Redact it before the commit.

## Try 4

harness:verifier · 2026-12-19 21:55:44 +0200 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md;  M harness/evidence/T-67/try-2-verifier-vite.log;  M harness/evidence/T-67/try-3-verifier-vite.log;  M harness/evidence/T-67/try-5-verifier-vite.log;  M "project overview/BUGS.md";  M src/config/progress.js;  M src/theme/playerRoster.js;  M src/tower/fighterView.js;  M src/tower/towerWorld.js;  M tests/playerRoster.test.js;  M tests/progress.test.js;  M tests/towerMaps.test.js;  M tests/versusHeroLayer.test.js; ?? src/hero/lantern/motion.js; ?? src/hero/lantern/rigState.js; ?? src/hero/roster.js; ?? harness/evidence/T-202/, T-207/, T-69/

(T-69's own files: src/tower/fighterView.js, src/tower/towerWorld.js, project overview/BUGS.md, tests/towerMaps.test.js. The rest belongs to parallel WPs or the orchestrator.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` with the new cases | `npm test` | pass | try-4-verify-test.log: "Test Files 23 passed (23), Tests 380 passed (380)", exit 0 |
| `ARMS.plumb.fire` start and every base bullet start are feet + 1.15 and x + facing x 0.75: standing, mid-jump, landing tick, seeded world | `npx vitest run tests/towerMaps.test.js --reporter=verbose`; then the start was moved 0.1 in memory | pass | try-4-verify-towerMaps.log: "141 passed (141)". try-4-verify-mutations.log: no mutation "141 passed", baseY "6 failed", baseX "36 failed", armsX "5 failed", armsY "5 failed", so the cases catch a wrong start |
| The bot's `colDx` uses the constant | same run; read `towerWorld.js` (`colDx = foe.x - muzzleX(f)`, `MUZZLE = RULES.muzzle`); then `colDx` was set to the feet in memory | pass | 5 "bot PLUMB column check" cases pass; mutation colDxFeet "5 failed" |
| `npm run build` | `npm run build` | pass | try-4-verify-build.log: "built in 3.67s", exit 0 (chunk size warning only) |
| Screenshot per hero firing | Vite on port 5187, headless Chrome 844x390, each hero def put straight into the world (try-1-hero-shots.mjs) | pass | try-4-hero-*.png, try-4-hero-sheet.png, try-4-hero-run.log: all 5 heroes and PLUMB have bullet and flash at [0.75,1.15]; "page errors: 0" |

Notes
- The heroes are the five old ones, put into the world directly, not through a save. The test total includes cases of parallel WPs in the same checkout.
- Round 3 finding (bot freezes beside a crate): the 6 "does not freeze against a crate" cases pass in this run (stub renderer). Not checked in the browser.
- Outside this check: BUG-044 (player side), BUG-045 and BUG-046 are logged as open in BUGS.md. Not rerun here.
- The bullet and flash show above the drawn blaster of the old heroes. This is the accepted hand gap, BUG-041.
- Round 3 safety blocker: the network addresses in try-1-verify-server.log and try-1-verify-server2.log now read [REDACTED].
- `try-0-baseline.log:163` still holds the local user name in a path (minor, safety finding 2). I did not change it. Redact it before the commit.
