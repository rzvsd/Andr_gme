
## Try 1
harness:verifier · 2026-12-17 10:15 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-68 npm test: each starter builds; stats() <= 16 calls, <= 6,000 triangles | npx vitest run --reporter=verbose | pass | harness/evidence/T-68/try-1-test.log: "builds every starter inside the phone budget, also with a cap and the glow-up on"; "Tests 227 passed (227)" |
| T-68 npm test: face y within 0.15 of 1.15 | same run | pass | try-1-test.log: "puts every face light within 0.15 u of the shared muzzle height" (checks def.face data against RULES.faceY 1.15, faceTol 0.15) |
| T-68 npm test: dispose fires for every owned resource, no shared one | same run | pass | try-1-test.log: "dispose fires for every resource the rig owns and never for a shared one"; "frees cached geometry only when the last rig of a creature goes" |
| T-68 npm test: two Bonkles, setReveal(1) on one leaves the other's emissive at 0 | same run | pass | try-1-test.log: "two Bonkles: a reveal on one leaves the other's emissive at 0" |
| T-68 npm test: uniqueness key holds | same run | pass | try-1-test.log: "keeps the uniqueness key (body class, signature side, personality) and 6 per class at most" |
| T-68 npm test: kin tints pass delta E and contrast (DDC 2.1) | same run | pass | try-1-test.log: "keeps delta E 12 or more between any two kins", "keeps every kin 20 or more from the accent and both team colours", "gives every kin 7 : 1 or more on the arena black" |
| T-68 npm run build | npm run build | pass | harness/evidence/T-68/try-1-build.log: "built in 8.29s", exit 0 (chunk size warning only) |
| T-68 measures.json: DDC 2.1 rows measured with the 2.2 method | read measures.json; re-ran measure-in-browser.js on vite :5187 (Claude Browser, WebGL 2) and diffed | pass | harness/evidence/T-68/try-1-measure-rerun.log: "compare: 74 fields, 0 differ from measures.json; starters: taper,bonkle,lug,fizz" |
| A-63 (part: rig, defs, rules in game code) | covered by rows above | pass (partial; A-63 stays open, needs T-69, T-202..T-216) | rows above |

Notes: measures.json omits the run frame IoU (stride 0.25), left to T-202 as the file says. DDC 2.2 text names "body emissive lift of 4.3" while RULES.bodyLift is 0.5; 4.3 reads as a DDC section reference, not checked further.

## Try 2
harness:verifier · 2026-12-17 19:08 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ harness/evidence/T-68/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-68 npm test: each starter builds; stats() <= 16 calls (RULES.drawCap), <= 6,000 tris (RULES.triCap) | npx vitest run --reporter=verbose | pass | harness/evidence/T-68/try-2-verify-test.log: "builds every starter inside the phone budget, also with a cap and the glow-up on"; "Tests 242 passed (242)", exit 0 |
| T-68 npm test: face y within 0.15 of 1.15 | same run | pass | try-2-verify-test.log: "puts every face light within 0.15 u of the shared muzzle height, and def.face inside the built lights" |
| T-68 npm test: dispose fires for every owned resource, no shared one | same run | pass | try-2-verify-test.log: "dispose fires for every resource the rig owns and never for a shared one"; "frees cached geometry only when the last rig of a creature goes" |
| T-68 npm test: two Bonkles, setReveal(1) on one leaves the other's emissive at 0 | same run | pass | try-2-verify-test.log: "two Bonkles: a reveal on one leaves the other's emissive at 0" |
| T-68 npm test: uniqueness key holds | same run | pass | try-2-verify-test.log: "keeps the uniqueness key (body class, signature side, personality) and 6 per class at most" |
| T-68 npm test: kin tints pass delta E and contrast (DDC 2.1) | same run | pass | try-2-verify-test.log: "keeps delta E 12 or more between any two kins", "keeps every kin 20 or more from the accent and both team colours", "gives every kin 7 : 1 or more on the arena black" |
| T-68 npm run build | npm run build | pass | harness/evidence/T-68/try-2-verify-build.log: "built in 3.43s", exit 0 (chunk size warning only) |
| T-68 measures.json: DDC 2.1 rows measured with the 2.2 method | re-ran measure-in-browser.js on vite :5187 (already running, serves this worktree), Claude Browser, WebGL 2; compared with measures.json | pass | harness/evidence/T-68/try-2-verify-measure-rerun.log: "compare: 74 fields, 0 differ from measures.json"; "pairs pass: 6/6" |
| A-63 (part: rig, defs, rules in game code) | covered by rows above | pass (partial; A-63 stays open, needs T-69, T-202..T-216) | rows above |

Notes: builder files try-2-test.log, try-2-build.log, try-2-measure.log were left as they are; verifier logs use the try-2-verify- prefix. The tint probe in try-2-measure.log (round 1 fix) was not re-run; the new tests "shows every creature's kin tint from the camera in both teams" and "keeps the team band off a tint accent bead when the bead count allows it" pass. The vite server on :5187 was not started by this verifier and was left running.
