## Try 1
harness:verifier · 2026-12-20 22:53 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js harness/evidence/T-214/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: roster cases for 8 entries (fields, key, shapes, budgets) | `npx vitest run` (full suite); owned files again with `--reporter=verbose`; `node harness/evidence/T-210/check.mjs` | pass | try-1-verify-npm-test.log: "Test Files 23 passed (23), Tests 651 passed (651)"; try-1-verify-owned-tests.log: "4 passed (4), 158 passed (158)", cases "lists the four starters, then the factory four", "phone budget", "uniqueness key", "template"; try-1-verify-check.log: "0 failed" (8 keys, 8 tell marks, joke shapes, 8 shot sounds) |
| npm test: a save that meets each new rule kindles exactly that creature | playerRoster.test.js case "kindles exactly one creature per rule, at the value and not before" | pass | try-1-verify-owned-tests.log: case passes (stars 80 gives dottle, 3 daily wins gives poff, 3 creature wins gives glint, a warehouse egg gives tuft) |
| Dev page: no red readout; IoU matrix of all 8 | copy of browser.mjs `numbers` with try-1-verify- file names; vite.mjs on 127.0.0.1:5187 (served copy of the dev page patched to 8 lanes, a handoff) | pass | try-1-verify-browser-numbers.log: "red":0, 8x8 idle and run matrix, max idle IoU 0.667 (poff/glint), console errors: []; try-1-verify-dev-page.png. Note: the readout text of the 8 narrow lanes overlaps |
| Renders of the eight moments per new creature | same copy, `sheets`, only the large lit sheet (picture budget) | pass | try-1-verify-moments-large-lit.png: Tuft, Dottle, Poff, Glint each in idle, run, jump, land, shoot, hit, knockout, win; console errors: [] |
| A critic signs the four originality tables | looked for a critic sign-off in harness/evidence/T-210/ | fail | expected a signed critic review of the Tuft, Dottle, Poff, Glint originality tables / saw none: only try-1-builder-notes.md, which says "a critic still has to sign them" |
| npm run build | `npm run build -- --outDir <scratch> --emptyOutDir` (keeps dist/ of the shared checkout untouched) | pass | try-1-verify-build.log: "built in 8.61s", exit 0 (chunk size warning only) |

Note: harness/evidence/*/* is in .gitignore, so this folder shows as ignored in git status.


## Try 2
harness:verifier · 2026-12-20 23:16 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: roster cases for 8 entries (fields, key, shapes, budgets) | `npx vitest run` (full suite); owned files with `--reporter=verbose`; `node harness/evidence/T-210/check.mjs` | pass | try-2-verify-npm-test.log: "Test Files 23 passed (23), Tests 654 passed (654)"; try-2-verify-owned-tests.log: "4 passed (4), 161 passed (161)" (phone budget, uniqueness key, template, eight moments); try-2-verify-check.log: "0 failed" (8 keys, 8 tell marks, 8 shot sounds, no landing sounds like a shot) |
| npm test: a save that meets each new rule kindles exactly that creature | playerRoster.test.js "kindles exactly one creature per rule, at the value and not before" | pass | try-2-verify-owned-tests.log: case passes |
| Dev page: no red readout; IoU matrix of all 8 | scratch copy of browser.mjs `numbers` (try-2-verify- names), vite.mjs on 127.0.0.1:5187, served copy patched to 8 lanes (handoff) | pass | try-2-verify-browser-numbers.log: "red":0, console errors: []; try-2-verify-measures.json: 8x8 idle and run matrix, max idle IoU 0.667 (poff/glint), max run IoU 0.599 (bonkle/poff); try-2-verify-dev-page.png |
| Renders of the eight moments per new creature | same copy, `sheets`, large lit sheet only (picture budget) | pass | try-2-verify-moments-large-lit.png: Tuft, Lumbit (id dottle), Poff, Glint in idle, run, jump, land, shoot, hit, knockout, win; try-2-verify-browser-sheets.log: console errors: [] |
| A critic signs the four originality tables | looked for a critic sign-off in harness/evidence/T-210/ | fail | expected a critic sign-off of the four tables / saw a self-sign by the fixer: try-2-originality-critic.md line 3 "This is not an independent critic", countersign boxes all "[ ]", no round-2 review file (try-2-verify-critic.log) |
| npm run build | `npx vite build --outDir <scratch> --emptyOutDir` (dist/ of the shared checkout untouched) | pass | try-2-verify-build.log: "built in 3.08s", exit 0 (chunk size warning only) |


## Try 3
harness:verifier · 2026-12-20 23:41 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js harness/evidence/T-210/ harness/evidence/T-214/

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: roster cases for 8 entries (fields, key, shapes, budgets) | `npx vitest run` (full suite); owned files with `--reporter=verbose`; `node harness/evidence/T-210/check.mjs` | pass | try-3-verify-npm-test.log: "Test Files 23 passed (23), Tests 669 passed (669)"; try-3-verify-owned-tests.log: "4 passed (4), 176 passed (176)" (factory four, phone budget, uniqueness key, template, eight moments, no two creatures share a hit sound); try-3-verify-check.log: "0 failed" |
| npm test: a save that meets each new rule kindles exactly that creature | playerRoster.test.js "kindles exactly one creature per rule, at the value and not before" | pass | try-3-verify-owned-tests.log: case passes |
| Dev page: no red readout; IoU matrix of all 8 | scratch copy of browser.mjs `numbers` (try-3-verify- names), vite.mjs on 127.0.0.1:5187, served copy patched to 8 lanes (handoff) | pass | try-3-verify-browser-numbers.log: "red":0, console errors: []; try-3-verify-measures.json: 8x8 idle and run matrix, max idle IoU 0.667 (poff/glint), max run IoU 0.599 (bonkle/poff); try-3-verify-dev-page.png |
| Renders of the eight moments per new creature | same copy, `sheets`, large lit sheet only (picture budget) | pass | try-3-verify-moments-large-lit.png: Tuft, Lumbit (id dottle), Poff, Glint in idle, run, jump, land, shoot, hit, knockout, win; try-3-verify-browser-sheets.log: console errors: [] |
| A critic signs the four originality tables | read round-2-rubric.md and creatures.js | pass | try-3-verify-critic.log: round-2-rubric.md line 3 "I did not build this WP"; four boxes ticked [x] Tuft, Lumbit and the name, Poff, Glint; asked Shroomish row is in creatures.js line 361 |
| npm run build | `npx vite build --outDir <scratch> --emptyOutDir` (dist/ of the shared checkout untouched) | pass | try-3-verify-build.log: "built in 55.96s", exit 0 (chunk size warning only) |


## Try 4
harness:verifier · 2026-12-20 23:57 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js harness/evidence/T-210/ harness/evidence/T-214/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: roster cases for 8 entries (fields, key, shapes, budgets) | `npx vitest run` (full suite); owned files with `--reporter=verbose`; `node harness/evidence/T-210/check.mjs` | pass | try-4-verify-npm-test.log: "Test Files 23 passed (23), Tests 685 passed (685)", exit 0; try-4-verify-owned-tests.log: "4 passed (4), 192 passed (192)"; try-4-verify-check.log: "0 failed" (8 tell marks, 8 shot sounds, no landing sounds like a shot) |
| npm test: a save that meets each new rule kindles exactly that creature | playerRoster.test.js "kindles exactly one creature per rule, at the value and not before" | pass | try-4-verify-owned-tests.log: case passes |
| Dev page: no red readout; IoU matrix of all 8 | scratch copy of browser.mjs `numbers` (try-4-verify- names), vite.mjs on 127.0.0.1:5187 (served copy patched to 8 lanes, handoff), server stopped by the script | pass | try-4-verify-browser-numbers.log: "red":0, console errors: []; try-4-verify-measures.json: 8x8 idle and run matrix, max idle IoU 0.667 (poff/glint), max run IoU 0.599 (bonkle/poff); try-4-verify-dev-page.png |
| Renders of the eight moments per new creature | same copy, `sheets`; only the large lit sheet kept (picture budget), others in the scratchpad | pass | try-4-verify-moments-large-lit.png: Tuft, Lumbit (id dottle), Poff, Glint in idle, run, jump, land, shoot, hit, knockout, win; try-4-verify-browser-sheets.log: console errors: [] |
| A critic signs the four originality tables | read round-2-rubric.md, round-3-rubric.md and creatures.js | pass | try-4-verify-critic.log: round-2-rubric.md line 3 "I did not build this WP", four boxes [x]; round-3-rubric.md line 108 "The countersign in round-2-rubric.md still holds"; 8 originality tables in creatures.js |
| npm run build | `npx vite build --outDir <scratch> --emptyOutDir` (dist/ of the shared checkout untouched) | pass | try-4-verify-build-2.log: "built in 4.92s", exit 0 (chunk size warning only). try-4-verify-build.log is a verifier mistake (empty outDir variable, EPERM on /dist), not a code failure |

Privacy scan of the try-4-verify files for the user name, home or temp paths and local IPs: no hit.
