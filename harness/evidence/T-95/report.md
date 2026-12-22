
## Try 1
harness:verifier · 2026-12-13 02:08 · branch phase/8-3 · HEAD 5dfcedd · changed: harness/PROGRESS.md scripts/render-screens.mjs src/config/progress.js src/scenes/MenuScene.js src/scenes/SettingsScene.js tests/menuLayout.test.js tests/progress.test.js tests/settings.test.js harness/evidence/T-96/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-58 / layout test: every rect of 5.1 within 0.5 px, touch, gap and grid rules | `npx vitest run tests/menuLayout.test.js --reporter=verbose` | pass | harness/evidence/T-95/try-1-v2-menuLayout.log: "Tests 8 passed (8)" (rect table, touch 56/10, grid, PLAY area) |
| npm test | `npm test` | pass | harness/evidence/T-95/try-1-v2-npm-test.log: "Test Files 23 passed (23), Tests 186 passed (186)" |
| build | `npm run build` | pass | harness/evidence/T-95/try-1-v2-build.log: "built in 2.73s", exit 0 |
| lint 0 on MenuScene | `node scripts/design-lint.mjs src/scenes/MenuScene.js` | pass | harness/evidence/T-95/try-1-v2-lint.log: "DESIGN-LINT 0 finding(s): src/scenes/MenuScene.js 0" |
| 4 states x 3 sizes render (first, mid, daily, all at 844x390, 891x411, 800x360 + 700x330 smoke) | `node scripts/render-screens.mjs --out <out> --only home` (dev server started by the verifier on 5183, stopped after) | pass | harness/evidence/T-95/try-1-v2-render.log: "RENDER 13 shots, 128 checks passed, 0 failed"; PNGs in try-1-v2-renders/ |
| at most 25 strings | same rig run, strings check | pass | try-1-v2-render.log: first/all 24, mid/daily 25 "(max 25)" at all sizes |
| accent share <= 7% outside stage, PLAY >= 85% | same rig run, accent check | pass | try-1-v2-render.log: max "outside stage 6.52%" (home-all-844x390), min "PLAY holds 87%" |

Notes: files try-1-verifier-* came from an earlier verifier run without a report; this try uses try-1-v2-* so nothing is overwritten. The 5183 server named in the task was not running; the verifier started one for this checkout and stopped it. scripts/render-screens.mjs has an uncommitted edit (width check, self-test string) that neither T-95 nor T-96 owns. Observation (not a check): in home-first-844x390 the fighter's hat rises above the stage top and touches the wordmark line.

## Try 2
harness:verifier · 2026-12-13 02:33 · branch phase/8-3 · HEAD 5dfcedd · changed: harness/PROGRESS.md scripts/render-screens.mjs src/config/progress.js src/scenes/MenuScene.js src/scenes/SettingsScene.js tests/menuLayout.test.js tests/progress.test.js tests/settings.test.js harness/evidence/T-95/ harness/evidence/T-96/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-58 / layout test: every rect of 5.1 within 0.5 px, touch, gap and grid rules | `npx vitest run tests/menuLayout.test.js --reporter=verbose` | pass | harness/evidence/T-95/try-2-verifier-menuLayout.log: "Tests 9 passed (9)" (rect table 5.1, touch 56 x 56 / 10 apart, grid, PLAY 1.3x) |
| npm test | `npm test` | pass | harness/evidence/T-95/try-2-verifier-npm-test.log: "Test Files 23 passed (23), Tests 187 passed (187)" |
| build | `npm run build` | pass | harness/evidence/T-95/try-2-verifier-build.log: "built in 1.88s", exit 0 |
| lint 0 on MenuScene | `node scripts/design-lint.mjs src/scenes/MenuScene.js` | pass | harness/evidence/T-95/try-2-verifier-lint.log: "DESIGN-LINT 0 finding(s): src/scenes/MenuScene.js 0" |
| 4 states x 3 sizes (first, mid, daily, all at 844x390, 891x411, 800x360 + 700x330 smoke) | `node scripts/render-screens.mjs --out <out> --only home` against the running 5183 server of this checkout ("6 files match the disk"); also with `--reduce` | pass | harness/evidence/T-95/try-2-verifier-render.log and try-2-verifier-render-reduce.log: "RENDER 13 shots, 128 checks passed, 0 failed" each; PNGs in try-2-verifier-renders/ and try-2-verifier-renders-reduce/ |
| at most 25 strings | same rig run, strings check | pass | try-2-verifier-render.log: first/all 24, mid/daily 25 "(max 25)" at all sizes |
| accent share <= 7% outside stage, PLAY >= 85% | same rig run, accent check | pass | try-2-verifier-render.log: max "outside stage 6.52%" (home-all-844x390), min "PLAY holds 87%" (home-all-844x390) |

Notes: try-2-* files without "verifier" came from the builder's round 2; this try uses try-2-verifier-* so nothing is overwritten. scripts/render-screens.mjs still has an uncommitted edit (width check, self-test string) that neither T-95 nor T-96 owns. In home-first-844x390 the hat no longer touches the wordmark line.

## Try 3
orchestrator · 2026-12-13 · branch phase/8-3

Swarm loop result: clean (T-95 round 2: 0 blockers, 0 majors, 9 minors, behaviour 4.8; T-96 round 1: 0 blockers, 0 majors, 15 minors, behaviour 4.6). Rig fixes from the T-96 handoff applied by the orchestrator in scripts/render-screens.mjs (toggle-track width limit only for row labels; self-test fixture uses the new goal label; self-test 62/62). Direction v1.1 records Home rig 172 and the plate STYLE rule (DESIGN-DIRECTION.md section 9). Keyboard focus wiring for Settings goes to T-97. Done.
