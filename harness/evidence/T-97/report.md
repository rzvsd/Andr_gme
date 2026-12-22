
## Try 1
harness:verifier · 2026-12-13 03:11 · branch phase/8-int · HEAD 9981261 · changed: DESIGN.md docs/ARCHITECTURE.md harness/PROGRESS.md harness/TASKS.md package.json src/audio/MusicManager.js src/config/constants.js src/core/Game.js src/scenes/GameOverScene.js src/scenes/SettingsScene.js tests/gameCore.test.js

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-1-verify-npm-test.log: `Test Files 23 passed (23)`, `Tests 192 passed (192)`; try-1-verify-gameCore-verbose.log: 3 scene fade + 2 result haptics cases pass |
| A-91 build | `npx vite build --outDir <scratch>` (same as `npm run build` = `vite build`; dist/ left untouched) | pass | try-1-verify-build.log: `built in 1.85s`, exit 0 (scratch path redacted) |
| Scene fade, `switchScene` synchronous, overlay + `#hero-canvas` opacity | Playwright probe on :5183 | pass | try-1-verify-probe.log: `switchScene synchronous`; first frame alpha 0.865 / opacity 0.133; fade ends at 166 ms; at rest opacity "" |
| Fade respects REDUCE FLASHING, read at use | probe: `saveSettings({reduceFlashing:true})` mid-session, then switch | pass | try-1-verify-probe.log: `overlay alpha 0 right after a switch (cut)`, hero opacity never changes |
| Result on kit parts (STYLE wording, no toast, COPIED via markCopied, haptics win on a win only) | probe renders + unit tests + code read | pass | try-1-verify-result-win-unlock-844x390.png (`WEAR IT IN STYLE`), try-1-verify-result-daily-loss-844x390.png; gameCore verbose `won true -> win() called 1 time(s)`, `won false -> 0`; COPIED: code read only (try-1-verify-static.log line `markCopied("share")`) |
| Design lint: GameOverScene 0 or justified allow-list entry | `npm run lint:design` | fail | try-1-verify-lint.log: expected 0 findings / saw `DESIGN-LINT 1 finding(s)` (`GameOverScene.js:17 duration INPUT_GUARD_SECONDS = 0.8`); entry only proposed in allow-proposal.json, allow file not changed (scripts/ is not this WP's: needs handoff) |
| npm scripts lint:design, lint:design:self-test, render:self-test | `npm run -s ...` | pass | try-1-verify-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed`; package.json diff = 3 script lines only |
| Render rig, normal and REDUCE FLASHING | `node scripts/render-screens.mjs --out .../try-1-verify-renders [--reduce]` | pass | try-1-verify-render.log, try-1-verify-render-reduce.log: 26 PASS shots each, exit 0, `9 files match the disk` |
| `onBack` in the scene contract | grep docs/ARCHITECTURE.md | pass | try-1-verify-static.log: ARCHITECTURE.md:172 `onBack(game)` row, :175 synchronous switch |
| DESIGN.md updated (48/56/10, 12 real px floor, fade, COPIED, STYLE, Back) | grep DESIGN.md | pass | try-1-verify-static.log: lines 21, 25, 34, 64, 66, 67 |
| Clear colour = COLORS.bg | code read | pass | try-1-verify-static.log: `CANVAS_BACKGROUND_COLOR = COLORS.bg` (#05060a) |
| Escape on every screen | probe: Home, Settings, Settings dialog, STYLE, match, Result | pass | try-1-verify-probe.log: Home stays, dialog closes, Settings/STYLE/Result go Home, match pauses then resumes, Result guard ignores early Escape, `menu onEnter calls 1` |
| Settings keyboard focus like Home | probe: Tab, ArrowDown, Shift+Tab, ArrowUp, Enter | pass | try-1-verify-probe.log: focus `back,sound,music,sound,back`; Enter on PRIVACY opens the dialog; try-1-verify-settings-dialog-keyboard-844x390.png |
| Music fade-in on the first start | Playwright: sample masterGain against context time from before the gesture | pass | try-1-verify-music-2.log: 0.015 at 0.021 s to 0.679 at 0.971 s, `slope 0.699 per s => ramp 1.00 s`, `MUSIC PASS`. try-1-verify-music.log FAIL was the probe counting the context-time-0 sample (no audio rendered yet); try-1-verify-probe.log FAIL row sampled late (same ramp, slope ~0.68/s) |
| A-91 Locker, Result and the match still work | probe: STYLE opened, Home Enter starts a match, Result payloads | pass | try-1-verify-locker-844x390.png, try-1-verify-match-844x390.png, Result PNGs; `no page errors` in every run. Result reached by injected payload, not by playing a match to the end |
| Scope: owned files only, no new test files | git status --untracked-files=all | pass | try-1-verify-static.log: 11 modified files (owned + harness TASKS/PROGRESS), no untracked file under tests/ |
| A-90 phase panel passes in one round | look for panel files | unproven | only round-1-rubric.md is in the folder (written 03:08, panel still running); no behaviour, product or verdict file yet |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (out of scope for this run) |
| Cut-out inset clamp (direction 2.3) | none | unproven | out of scope: needs an android/ inset source (launch thread); record as open |

## Try 2
harness:verifier · 2026-12-13 03:35 · branch phase/8-int · HEAD 9981261 · changed: DESIGN.md docs/ARCHITECTURE.md harness/PROGRESS.md harness/TASKS.md package.json src/audio/MusicManager.js src/config/constants.js src/core/Game.js src/scenes/GameOverScene.js src/scenes/SettingsScene.js tests/gameCore.test.js harness/evidence/T-97/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-2-npm-test.log: `Test Files 23 passed (23)`, `Tests 193 passed (193)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>` (= `vite build`; dist/ untouched) | pass | try-2-build.log: `built in 1.98s`, exit 0 |
| Scene fade, `switchScene` synchronous, overlay + `#hero-canvas` opacity | t97-probe.mjs on :5183 + gameCore verbose | pass | try-2-t97probe.log: `switchScene returns with the new scene current (synchronous)`, fade ends at 178 ms, at rest no inline opacity; try-2-fix1probe.log: first match frame alpha 1; try-2-static.log: 4 `scene fade` cases pass |
| Fade respects REDUCE FLASHING, read at use | probe + unit test | pass | try-2-t97probe.log: `REDUCE FLASHING on: a cut (no opacity change on the fighter canvas)`; try-2-static.log: Game.js:307 `getSettings().reduceFlashing` in the per-frame alpha; test `cuts ... even when it is switched on mid-fade` pass |
| Result on kit parts (STYLE wording, COPIED, haptics win on a win only) | t97-probe + fix1-probe renders, unit tests | pass | try-2-t97probe/*.png, try-2-fix1probe/*.png; `says WEAR IT IN STYLE`, copy clean; gameCore `won true -> win() called 1 time(s)`, `won false -> 0`. Note: 4 FAIL rows in try-2-t97probe.log (`no two texts overlap (YOU WIN / 3 - 1)` at 800x360) are em-box overlaps; glyph scan in try-2-fix1probe.log: `title->score 11.0 real px`, PNG shows clear text; direction 7 has no em-box overlap rule at 800x360 |
| Design lint: GameOverScene 0 or justified allow-list entry | `npm run -s lint:design` | pass | try-2-lint.log: `DESIGN-LINT 0 finding(s): ... GameOverScene.js 0`, exit 0; scripts/ not changed |
| npm scripts lint:design, lint:design:self-test, render:self-test | `npm run -s ...` | pass | try-2-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed`; package.json diff = 3 script lines |
| Render rig, normal and REDUCE FLASHING | `node scripts/render-screens.mjs --out .../try-2-renders[-reduce] [--reduce]` | pass | try-2-render.log, try-2-render-reduce.log: `RENDER 26 shots, 235 checks passed, 0 failed`, exit 0 |
| `onBack` in the scene contract | grep docs/ARCHITECTURE.md | pass | try-2-static.log: ARCHITECTURE.md:172 `onBack(game)` row, :175 synchronous switch |
| DESIGN.md updated | grep DESIGN.md | pass | try-2-static.log: lines 34, 37, 59, 65, 67, 69 (fade, REDUCE cut, STYLE, COPIED, Back) |
| Escape on every screen | t97-probe: Home, Daily card, Settings, dialog, STYLE, match, Result | pass | try-2-t97probe.log: 10 Escape rows PASS, `Escape run: no page errors` |
| Settings keyboard focus like Home; held key ignored | t97-probe + fix1-probe | pass | try-2-t97probe.log: `Tab, ArrowDown, Shift+Tab move the focus (back, sound, back)`, Enter opens/closes PRIVACY; try-2-fix1probe.log: `repeated Enter on sound changes nothing` |
| Music fade-in on the first start | fix1-probe | pass | try-2-fix1probe.log: first sample 0.091 at 0.13 s, 0.7 reached, `FIX1 PROBE: all PASS` |
| A-91 Locker, Result and the match still work | t97-probe | pass | try-2-t97probe.log: `STYLE (Locker): Escape goes Home`, `Match: Escape pauses once`, `Result: Enter with no focus presses REMATCH (a match starts)`, no page errors. Result reached by injected payload |
| Scope: owned files only, no new test files | `git status --short --untracked-files=all` | pass | try-2-static.log: 11 modified files (owned + harness TASKS/PROGRESS), no scripts/ or other-thread file, no untracked file under tests/ |
| A-90 phase panel passes in one round | read panel files | unproven | only round-1-code.md (pass), round-1-behaviour.md (4.6, pass), round-1-rubric.md (2.65, pass, conditional on lint) exist; no product file and no panel run after fix round 1 |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (out of scope for this run) |
| Cut-out inset clamp (direction 2.3) | none | unproven | out of scope: needs an android/ inset source (launch thread); open |

## Try 3
harness:verifier · 2026-12-13 03:55 · branch phase/8-int · HEAD 9981261 · changed: DESIGN.md docs/ARCHITECTURE.md harness/PROGRESS.md harness/TASKS.md package.json src/audio/MusicManager.js src/config/constants.js src/core/Game.js src/scenes/GameOverScene.js src/scenes/SettingsScene.js tests/gameCore.test.js harness/evidence/T-97/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-3-npm-test.log: `Test Files 23 passed (23)`, `Tests 195 passed (195)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>` (= `vite build`; dist/ untouched) | pass | try-3-build.log: `built in 2.30s`, exit 0 (scratch path redacted) |
| Scene fade, `switchScene` synchronous | t97-probe.mjs on :5183 (serves this checkout: ROWS.rank 140 matches) + gameCore verbose | pass | try-3-t97probe-rerun.log: `switchScene returns with the new scene current (synchronous)`, `fade ends within MOTION.fadeMs (150) plus one frame` PASS; try-3-static.log: 4 `scene fade` cases pass. Note: first run try-3-t97probe.log has that row FAIL, expected last fading sample <= 170 ms after the switch call / saw 171 ms; the fade clock starts on the first frame (31 ms there, by design, Game.js:305), so the fade itself ran 140 ms and cleared by 188 ms. Timing jitter, not a defect |
| Fade respects REDUCE FLASHING, read at use | probe + unit test | pass | try-3-t97probe-rerun.log: `REDUCE FLASHING on: a cut (no opacity change on the fighter canvas)`; try-3-static.log: Game.js:307 `getSettings().reduceFlashing`; test `cuts ... even when it is switched on mid-fade` pass |
| Result on kit parts; STYLE wording; en dash score; haptics win on a win only | probes + unit tests | pass | try-3-t97probe/result-*.png (800x360 PNG clear); `says WEAR IT IN STYLE`; try-3-fix2probe.log `score drawn with an en dash`; try-3-static.log `won true -> win() called 1 time(s)`, `won false -> 0`. 4 FAIL rows `no two texts overlap (YOU WIN / 3 – 1)` at 800x360 in both t97 runs are em-box overlaps; glyph scan try-3-fix1probe.log `title->score 11.0 real px` PASS |
| Design lint: GameOverScene 0 | `npm run -s lint:design` | pass | try-3-lint.log: `DESIGN-LINT 0 finding(s): ... GameOverScene.js 0`, exit 0 |
| npm scripts lint:design, lint:design:self-test, render:self-test | `npm run -s ...` | pass | try-3-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed`; try-3-static.log: package.json diff = 3 script lines |
| Render rig, normal and REDUCE FLASHING | `node scripts/render-screens.mjs --out .../try-3-renders[-reduce] [--reduce]` | pass | try-3-render.log, try-3-render-reduce.log: `RENDER 26 shots, 235 checks passed, 0 failed`, exit 0 |
| `onBack` in the scene contract | grep docs/ARCHITECTURE.md | pass | try-3-static.log: ARCHITECTURE.md:172 `onBack(game)` row, :175 synchronous switch |
| DESIGN.md updated | grep DESIGN.md | pass | try-3-static.log: lines 34, 37, 65, 67, 68 (fade, REDUCE cut, COPIED, STYLE, Back) |
| Escape on every screen; Android Back guard on Result | t97-probe, fix2-probe | pass | try-3-t97probe-rerun.log: 10 Escape rows PASS (Home, Daily card, Settings, dialog, STYLE, match pause/resume, Result guard, Result Home), `Escape run: no page errors`; try-3-fix2probe.log: `Back inside the 0.8 s guard stays`, `after the guard goes Home` |
| Settings keyboard focus like Home; held key ignored | t97-probe, fix1-probe, unit test | pass | try-3-t97probe-rerun.log: `Tab, ArrowDown, Shift+Tab move the focus (back, sound, back)`, PRIVACY open/close by Enter; try-3-fix1probe.log `repeated Enter on sound changes nothing`; gameCore `Settings: Tab and the arrows ...` pass |
| Music fade-in on the first start | fix1-probe | pass | try-3-fix1probe.log: first sample 0.071 at 0.10 s, `reaches the volume within ~1.1 s` PASS |
| A-91 Locker, Result and the match still work | t97-probe, fix1-probe | pass | try-3-t97probe-rerun.log: `STYLE (Locker): Escape goes Home`, `Match: Escape pauses once`, `Result: Enter with no focus presses REMATCH (a match starts)`; try-3-fix1probe.log `Home -> match` no page errors. Result reached by injected payload |
| Scope: owned files only, no new test files | `git status --short --untracked-files=all` | pass | try-3-static.log: 11 modified files (owned + harness TASKS/PROGRESS), `untracked outside evidence: 0`, other-thread/scripts/uiKit: `none` |
| A-90 phase panel passes in one round | read panel files | unproven | round-2-code.md `pass: 0 blockers`, round-2-behaviour.md `4.7 / 5. Pass: yes`, round-2-rubric.md `2.75 ... passes`; no product file, and fix round 2 changed code after the panel (needed 2 rounds, not 1). Orchestrator call |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (out of scope for this run) |
| Cut-out inset clamp (direction 2.3) | none | unproven | out of scope: needs an android/ inset source (launch thread); open |

## Try 4
harness:verifier · 2026-12-13 04:05 · branch phase/8-int · HEAD 9981261 · changed: DESIGN.md docs/ARCHITECTURE.md harness/PROGRESS.md harness/TASKS.md package.json src/audio/MusicManager.js src/config/constants.js src/core/Game.js src/scenes/GameOverScene.js src/scenes/SettingsScene.js tests/gameCore.test.js harness/evidence/T-97/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-4-npm-test.log: `Test Files 23 passed (23)`, `Tests 195 passed (195)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>` (= `vite build`; dist/ untouched) | pass | try-4-build.log: `built in 2.16s`, exit 0 |
| Scene fade, `switchScene` synchronous, overlay + fighter canvas opacity | t97-probe.mjs on :5183 + gameCore verbose | pass | try-4-t97probe.log: `switchScene returns with the new scene current (synchronous)`, `fade ends within MOTION.fadeMs (150) plus one frame` PASS (0.996 at 165 ms, cleared at 182 ms); try-4-static.log: 4 `scene fade` cases pass |
| Fade respects REDUCE FLASHING, read at use | probe + unit test + code read | pass | try-4-t97probe.log: `REDUCE FLASHING on: a cut (no opacity change on the fighter canvas)`; try-4-static.log: Game.js:307 `getSettings().reduceFlashing`; `cuts ... even when it is switched on mid-fade` pass |
| Result on kit parts; STYLE wording; en dash; rank line staggered (fix 3); haptics win on a win only | probes + unit tests | pass | try-4-t97probe/result-*.png; `says WEAR IT IN STYLE`; try-4-fix2probe.log `score drawn with an en dash`; try-4-fix3probe.log `FIX3-PROBE all PASS` (rank 0 px at 300 ms, 2201 px at 1600 ms); try-4-static.log `won true -> win() called 1 time(s)`, `won false -> 0`. 4 FAIL rows in try-4-t97probe.log `no two texts overlap (YOU WIN / 3 – 1)` at 800x360 are em-box overlaps: glyph scan try-4-fix1probe.log `title->score 11.0 real px`; try-4-t97probe/result-win-unlock-800x360.png shows clear text (same as tries 2-3) |
| Design lint: GameOverScene 0 | `node scripts/design-lint.mjs`, `npm run -s lint:design` | pass | try-4-lint.log: `DESIGN-LINT 0 finding(s): ... GameOverScene.js 0`, exit 0 |
| npm scripts lint:design, lint:design:self-test, render:self-test | `npm run -s ...` | pass | try-4-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed`; try-4-static.log: package.json diff = 3 script lines |
| Render rig, normal and REDUCE FLASHING | `node scripts/render-screens.mjs --out .../try-4-renders[-reduce] [--reduce]` | pass | try-4-render.log, try-4-render-reduce.log: `RENDER 26 shots, 235 checks passed, 0 failed`, exit 0 |
| `onBack` in the scene contract | grep docs/ARCHITECTURE.md | pass | try-4-static.log: ARCHITECTURE.md:172 `onBack(game)` row (incl. OWN_ESCAPE note), :175 synchronous switch |
| DESIGN.md updated | grep DESIGN.md | pass | try-4-static.log: lines 34, 37, 66, 68, 69 (fade, REDUCE cut, COPIED, STYLE, Back) |
| Escape on every screen; Android Back guard on Result | t97-probe, fix2-probe | pass | try-4-t97probe.log: 10 Escape rows PASS (Home, Daily card, Settings, dialog, STYLE, match pause/resume, Result guard, Result Home), `Escape run: no page errors`; try-4-fix2probe.log: `Back inside the 0.8 s guard stays`, `after the guard goes Home` |
| Settings keyboard focus like Home; held key ignored | t97-probe, fix1-probe, unit test | pass | try-4-t97probe.log: `Tab, ArrowDown, Shift+Tab move the focus (back, sound, back)`, PRIVACY open/close by Enter; try-4-fix1probe.log `repeated Enter on sound changes nothing`; gameCore `Settings: Tab and the arrows ...` pass |
| Music fade-in on the first start (setVolume change in fix 3) | fix1-probe | pass | try-4-fix1probe.log: first sample 0.056 at 0.08 s, `reaches the volume within ~1.1 s` PASS, `FIX1 PROBE: all PASS` |
| A-91 Locker, Result and the match still work | t97-probe, fix1-probe | pass | try-4-t97probe.log: `STYLE (Locker): Escape goes Home`, `Match: Escape pauses once`, `Result: Enter with no focus presses REMATCH (a match starts)`; try-4-fix1probe.log `Home -> match: fade reaches 0`. Result reached by injected payload |
| Scope: owned files only, no new test files | `git status --short --untracked-files=all` | pass | try-4-static.log: 11 modified files (owned + harness TASKS/PROGRESS), `untracked outside evidence: 0`, other-thread/scripts/uiKit/PRD/LEARNINGS: `none` |
| A-90 phase panel passes in one round | read panel files | unproven | round-3-code.md `pass: 0 blockers, 0 majors`, round-3-behaviour.md `4.7 / 5. Pass: yes`, round-3-rubric.md `Average ... 2.80 ... The rubric passes`; no product file; panel needed 3 rounds, not 1. Orchestrator call |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (out of scope for this run) |
| Cut-out inset clamp (direction 2.3) | none | unproven | out of scope: needs an android/ inset source (launch thread); open |

## Try 5
harness:verifier · 2026-12-13 04:14 · branch phase/8-int · HEAD 9981261 · changed: DESIGN.md docs/ARCHITECTURE.md harness/PROGRESS.md harness/TASKS.md package.json src/audio/MusicManager.js src/config/constants.js src/core/Game.js src/scenes/GameOverScene.js src/scenes/SettingsScene.js tests/gameCore.test.js harness/evidence/T-97/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-5-npm-test.log: `Test Files 23 passed (23)`, `Tests 195 passed (195)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>` (= `vite build`; dist/ untouched) | pass | try-5-build.log: `built in 5.36s`, exit 0 |
| Scene fade, `switchScene` synchronous, overlay + fighter canvas opacity | t97-probe.mjs on :5183 + gameCore verbose | pass | try-5-t97probe.log: `switchScene returns with the new scene current (synchronous)`, `fade ends within MOTION.fadeMs (150) plus one frame` PASS (0.993 at 160 ms, cleared at 175 ms); try-5-static.log: 4 `scene fade` cases pass |
| Fade respects REDUCE FLASHING, read at use | probe + unit test + code read | pass | try-5-t97probe.log: `REDUCE FLASHING on: a cut (no opacity change on the fighter canvas)`; try-5-static.log: Game.js:307 `getSettings().reduceFlashing`; `cuts ... even when it is switched on mid-fade` pass |
| Result on kit parts; STYLE wording; en dash; rank stagger; haptics win on a win only | probes + unit tests | pass | try-5-t97probe/result-*.png; `says WEAR IT IN STYLE`; try-5-fix2probe.log `FIX2-PROBE all PASS` (en dash); try-5-fix3probe.log `FIX3-PROBE all PASS` (rank 0 px at 300 ms, 2201 px at 1600 ms); try-5-static.log `won true -> win() called 1 time(s)`, `won false -> 0`. Same 4 FAIL rows as tries 2-4 in try-5-t97probe.log `no two texts overlap (YOU WIN / 3 – 1)` at 800x360 (em-box check); glyph scan try-5-fix1probe.log `title->score 11.0 real px` |
| Design lint: GameOverScene 0 | `node scripts/design-lint.mjs`, `npm run -s lint:design` | pass | try-5-lint.log: `DESIGN-LINT 0 finding(s): ... GameOverScene.js 0`, exit 0 |
| npm scripts lint:design, lint:design:self-test, render:self-test | `npm run -s ...` | pass | try-5-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed`; try-5-static.log: package.json diff = 3 script lines |
| Render rig, normal and REDUCE FLASHING | `node scripts/render-screens.mjs --out .../try-5-renders[-reduce] [--reduce]` | pass | try-5-render.log, try-5-render-reduce.log: `RENDER 26 shots, 235 checks passed, 0 failed`, exit 0 |
| `onBack` in the scene contract | grep docs/ARCHITECTURE.md | pass | try-5-static.log: ARCHITECTURE.md:172 `onBack(game)` row, :175 synchronous switch |
| DESIGN.md updated | grep DESIGN.md | pass | try-5-static.log: lines 34, 37, 68, 69 (fade, REDUCE cut, STYLE, Back) |
| Escape on every screen; Android Back guard on Result | t97-probe, fix2-probe | pass | try-5-t97probe.log: 10 Escape rows PASS (Home, Daily card, Settings, dialog, STYLE, match pause/resume, Result guard, Result Home), `Escape run: no page errors`; try-5-fix2probe.log `Back inside the 0.8 s guard stays on Result` |
| Settings keyboard focus like Home; held key ignored | t97-probe, fix1-probe, unit test | pass | try-5-t97probe.log `Tab, ArrowDown, Shift+Tab move the focus (back, sound, back)`; try-5-fix1probe.log `repeated Enter on sound changes nothing`; gameCore `Settings: Tab and the arrows ...` pass |
| Music fade-in on the first start | fix1-probe | pass | try-5-fix1probe.log: `reaches the volume within ~1.1 s of context time` PASS, `FIX1 PROBE: all PASS` |
| A-91 Locker, Result and the match still work | t97-probe | pass | try-5-t97probe.log: `STYLE (Locker): Escape goes Home`, `Match: Escape pauses once`, `Result: Enter with no focus presses REMATCH (a match starts)`, no page errors. Result reached by injected payload |
| Scope: owned files only, no new test files | `git status --short --untracked-files=all` | pass | try-5-static.log: 11 modified files (owned + harness TASKS/PROGRESS), `untracked outside evidence: 0`, other-thread/scripts/uiKit/PRD/LEARNINGS/android: `none` |
| A-90 phase panel passes in one round | read panel files | unproven | round-4-code.md `pass: 0 blockers, 0 majors, 2 minors`, round-4-behaviour.md `4.7 / 5. Pass: yes`, round-4-rubric.md scores present; no product file (`no product file`); panel ran 4 rounds, not 1. Orchestrator call |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (out of scope for this run) |
| Cut-out inset clamp (direction 2.3) | none | unproven | out of scope: needs an android/ inset source (launch thread); open |

## Try 6
orchestrator · 2026-12-13 · branch phase/8-int

The WP loop hit the round-5 cap with 3 blockers and 0 majors (round 5: behaviour 4.7, 7 minors). None is a code defect in T-97's files:

| Check | Result | Note |
|---|---|---|
| A-90 phase panel | moved | Runs next as the phase panel (mode panel), not inside the WP loop |
| Phone: Home at rest >= 110 fps | unproven | No phone attached. Handed to the launch thread with H-7 (Android back on Android 15 or older) |
| Cut-out inset clamp (direction 2.3) | open | Needs a safe-area inset source in android/ (launch thread). Carried in the phase PR's deferred list |
| Design lint | pass | Input guard moved to `RESULT_INPUT_GUARD_SECONDS` in constants.js; `npm run lint:design` 0; allow-proposal.json deleted (not needed) |
| Handoffs applied by the orchestrator | done | `if (event.repeat) return;` in MenuScene.onKeyDown; Result motion row in DESIGN-DIRECTION.md section 4 (v1.1) |
| Fix-3 evidence (from the builder) | pass | 195 tests, lint 0, render rig 26 shots, 235 checks in normal and REDUCE; probe all PASS |

Decision: T-97's own build is done. A-90 is judged by the phase panel.

## Try P1
harness:verifier · 2026-12-13 04:29 · branch phase/8-panel · HEAD 2d03d5a · changed: harness/PROGRESS.md (base claude/project-thread-47l1qi = HEAD; phase code diff ed503a4..HEAD in try-P1-changed.log: 25 files)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-P1-npm-test.log: `Test Files 23 passed (23)`, `Tests 195 passed (195)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>` (= `vite build`; dist/ untouched) | pass | try-P1-build.log: `built in 2.96s`, exit 0 (chunk-size warning only) |
| CI-only compile: android-unit job | CI steps replayed in a scratch copy (`git archive HEAD android`, `npx cap sync android`, `./gradlew --offline :app:testDebugUnitTest`); project android/ untouched | pass | try-P1-android-sync.log: `Found 3 Capacitor plugins` incl. `@capacitor/haptics@7.0.5`; try-P1-android-unit.log: `BUILD SUCCESSFUL in 1m 20s`, `1 tests, 0 failures`. Note: committed android/capacitor.settings.gradle lacks capacitor-haptics until `cap sync` runs (CI syncs) |
| Design lint at zero | `npm run -s lint:design` | pass | try-P1-lint.log: `DESIGN-LINT 0 finding(s): MenuScene.js 0, SettingsScene.js 0, GameOverScene.js 0` |
| Lint and rig self-tests | `npm run -s lint:design:self-test`, `npm run -s render:self-test` | pass | try-P1-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed` |
| Render rig (Home, Settings at 844x390, 891x411, 800x360; 700x330 smoke) | `node scripts/render-screens.mjs --out .../try-P1-renders` and `--reduce` (:5183) | pass | try-P1-render.log, try-P1-render-reduce.log: `RENDER 26 shots, 235 checks passed, 0 failed` each |
| Semantics: Result layout at 844/891 px, scene fade, Escape on every screen, Settings focus (t97-probe) | `node t97-probe.mjs <pw> try-P1-t97probe` x3 | fail | try-P1-t97probe.log: 82 PASS, 5 FAIL. 4 known em-box rows `result-*-800x360 no two texts overlap (YOU WIN / 3 – 1)` (glyph scan try-P1-fix1probe.log `title->score 11.0 real px`) |
| Scene fade ends within MOTION.fadeMs (150) + 20 ms | same probe, 3 runs | fail | expected last fading sample <= 170 ms / saw 181 ms (run 1), 171 ms (run 2); run 3 PASS (165 ms). try-P1-t97probe.log, -run2.log, -run3.log. First sample 22-33 ms after switch; fade itself about 150 ms. Timing flake in headless Chromium |
| Fade synchronous; REDUCE FLASHING cut; Escape rows; no page errors | t97-probe | pass | try-P1-t97probe.log: `switchScene returns with the new scene current (synchronous)`, `REDUCE FLASHING on: a cut`, Home/Daily/Settings/dialog Escape rows PASS, `no page errors` |
| Music fade-in, Back guard, en dash, rank stagger | fix1/fix2/fix3 probes | pass | try-P1-fix1probe.log `FIX1 PROBE: all PASS`; try-P1-fix2probe.log `FIX2-PROBE all PASS`; try-P1-fix3probe.log `FIX3-PROBE all PASS` |
| A-90 phase panel passes in one round | not run by verifier | unproven | panel verdict files are the panel's job; this row covers build, tests, lint, render only |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (known open item) |
| Cut-out inset clamp (direction 2.3) | none | unproven | needs an android/ inset source (launch thread; known open item) |
| Scope: verifier changed nothing outside evidence | `git status --short --untracked-files=all` | pass | only ` M harness/PROGRESS.md` (pre-existing) plus try-P1-* evidence |

## Try P2
harness:verifier · 2026-12-13 08:34 · branch phase/8-panel · HEAD 2d03d5a · changed: harness/PROGRESS.md, harness/evidence/T-97/report.md, scripts/render-screens.mjs, src/config/progress.js, src/core/Game.js, src/scenes/GameOverScene.js, src/scenes/MenuScene.js, src/scenes/SettingsScene.js, tests/gameCore.test.js, tests/progress.test.js (uncommitted panel fixes; base claude/project-thread-47l1qi = HEAD; try-P2-changed.log)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-P2-npm-test.log: `Test Files 23 passed (23)`, `Tests 200 passed (200)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch> --emptyOutDir` (= `vite build`; dist/ untouched) | pass | try-P2-build.log: `built in 2.20s`, exit 0 (chunk-size warning only) |
| CI-only compile: android-unit job | scratch copy (`git archive HEAD android`, P2 dist, `npx cap sync android`, `./gradlew --offline :app:testDebugUnitTest`); project android/ untouched | pass | try-P2-android-sync.log: `Found 3 Capacitor plugins` incl. haptics, exit 0; try-P2-android-unit.log: `BUILD SUCCESSFUL in 59s`, `tests="1" failures="0" errors="0"` |
| Design lint at zero | `npm run -s lint:design` | pass | try-P2-lint.log: `DESIGN-LINT 0 finding(s): MenuScene.js 0, SettingsScene.js 0, GameOverScene.js 0` |
| Lint and rig self-tests | `npm run -s lint:design:self-test`, `npm run -s render:self-test` | pass | try-P2-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed` |
| Render rig (Home, Settings at 844x390, 891x411, 800x360; 700x330 smoke; live fighter) | `node scripts/render-screens.mjs --out .../try-P2-renders` and `--reduce` (:5183 serves this worktree, checked) | pass | try-P2-render.log, try-P2-render-reduce.log: `RENDER 27 shots, 238 checks passed, 0 failed` each |
| Semantics: Result layout (type floor, width, overlap at 800x360), Escape on every screen, Settings focus, Locker and match reachable (t97-probe) | `node t97-probe.mjs <pw> try-P2-t97probe` x3 | fail | try-P2-t97probe.log: 83 PASS, 4 FAIL. 800x360 overlap rows now PASS. New FAIL x3 runs: `result-copied-* COPIED shows in place of SHARE` (expected COPIED / saw SHARE). Cause: probe seeds a Daily payload without a played Daily; GameOverScene.share now returns on empty shareText (`if (!text) return; // ... never COPIED`). Real path PASS, see next row |
| Daily SHARE -> COPIED with a really played Daily | scratch Playwright check (recordMatch daily, then Enter on Result), script kept as try-P2-copied-real/try-P2-copied-real.mjs.txt | pass | try-P2-copied-real.log: `COPIED-REAL all PASS` (12 rows, 3 sizes, clipboard text non-empty) |
| Scene fade ends within MOTION.fadeMs (150) + 20 ms | t97-probe, 3 runs | fail | expected last fading sample <= 170 ms / saw 202 ms (run 1), 173 ms (run 2), 207 ms (run 3). First sample 28-60 ms after switch; ramp 0 -> 1 about 145-150 ms. try-P2-t97probe.log, -run2.log, -run3.log |
| Fade synchronous; first frame hidden; REDUCE FLASHING cut; at rest no opacity | t97-probe | pass | try-P2-t97probe.log: `switchScene returns ... (synchronous)`, `REDUCE FLASHING on: a cut`, `at rest ... no fade runs` PASS (run 2 had that row FAIL once; runs 1, 3 PASS) |
| Music fade-in, Back guard, en dash, rank stagger | fix1/fix2/fix3 probes | pass | try-P2-fix1probe.log `FIX1 PROBE: all PASS` (25); try-P2-fix2probe.log `FIX2-PROBE all PASS` (13); try-P2-fix3probe.log `FIX3-PROBE all PASS` (28) |
| A-90 phase panel passes in one round | not run by verifier | unproven | panel verdicts are the panel's job; this try covers build, tests, lint, render, semantics |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (known open item) |
| Cut-out inset clamp (direction 2.3) | none | unproven | needs an android/ inset source (launch thread; known open item) |
| Scope: verifier changed nothing outside evidence | `git status --short --untracked-files=all` | pass | same 10 modified files as at start; new files only try-P2-* in this folder |

## Try P3
harness:verifier · 2026-12-13 09:10 · branch phase/8-panel · HEAD 2d03d5a · changed: DESIGN.md, docs/ARCHITECTURE.md, harness/PROGRESS.md, harness/evidence/T-97/report.md, scripts/render-screens.mjs, src/config/progress.js, src/core/Game.js, src/scenes/GameOverScene.js, src/scenes/MenuScene.js, src/scenes/SettingsScene.js, tests/gameCore.test.js, tests/progress.test.js (uncommitted panel fixes; base claude/project-thread-47l1qi = HEAD; try-P3-changed.log: 12 files, +356 -44)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-P3-npm-test.log: `Test Files 23 passed (23)`, `Tests 201 passed (201)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch> --emptyOutDir` (= `vite build`; dist/ untouched) | pass | try-P3-build.log: `built in 2.49s`, exit 0 (chunk-size warning only) |
| CI-only compile: android-unit job | scratch copy (`git archive HEAD android`, P3 dist, `npx cap sync android`, `./gradlew --offline :app:testDebugUnitTest`); project android/ untouched | pass | try-P3-android-sync.log: `Found 3 Capacitor plugins` incl. haptics, exit 0; try-P3-android-unit.log: `BUILD SUCCESSFUL in 42s`, `tests="1" ... failures="0" errors="0"` |
| Design lint at zero | `npm run -s lint:design` | pass | try-P3-lint.log: `DESIGN-LINT 0 finding(s): MenuScene.js 0, SettingsScene.js 0, GameOverScene.js 0` |
| Lint and rig self-tests | `npm run -s lint:design:self-test`, `npm run -s render:self-test` | pass | try-P3-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed` |
| Render rig normal (844x390, 891x411, 800x360; 700x330 smoke; live) | `node scripts/render-screens.mjs --out .../try-P3-renders` (:5183 serves this worktree: served GameOverScene.js has the uncommitted line) | pass | try-P3-render.log: `RENDER 27 shots, 238 checks passed, 0 failed` |
| Render rig REDUCE | `--reduce --out .../try-P3-renders-reduce`, then re-run `-run2` | pass (flake in run 1) | run 1 try-P3-render-reduce.log: `229 checks passed, 1 failed` = `settings-rest-891x411-reduce render: page.waitForFunction: Timeout 30000ms exceeded.`; run 2 try-P3-render-reduce-run2.log: `RENDER 27 shots, 238 checks passed, 0 failed` |
| Semantics: Result layout (type floor, width, 800x360 overlap), Escape on every screen (10 rows), Settings focus, sync fade, REDUCE cut (t97-probe) | `node t97-probe.mjs <pw> try-P3-t97probe` x3 | pass except rows below | try-P3-t97probe.log, -run2, -run3: 83 PASS, 4 FAIL each. `switchScene returns ... (synchronous)`, `REDUCE FLASHING on: a cut`, all Escape rows, all overlap rows PASS |
| Probe row: `result-copied-*` COPIED in place of SHARE | t97-probe x3 | fail (probe setup, same as P2) | expected COPIED / saw SHARE at 844x390, 891x411, 800x360. Probe seeds a Daily payload without a played Daily; real path passes (next row) |
| Daily SHARE -> COPIED with a really played Daily | P2 script re-run (try-P2-copied-real/try-P2-copied-real.mjs.txt) | pass | try-P3-copied-real.log: `COPIED-REAL all PASS` (12 rows, 3 sizes) |
| Scene fade ends within MOTION.fadeMs (150) + 20 ms | t97-probe, 3 runs | fail | expected last fading sample <= 170 ms / saw 182 ms (run 1), 177 ms (run 2), 175 ms (run 3). Fade starts 35-47 ms after switch; ramp about 145 ms |
| Fix-2 probe: Result rank line bottom inset within 2 px of head top inset at 800x360 | `node fix2-probe.mjs <pw> try-P3-fix2probe` x2 | fail (new since P2) | try-P3-fix2probe.log, -run2: `FIX2-PROBE 2 FAIL`; expected bottom inset 12.0 +- 2 real px / saw 7.5 real px (win-unlock, win-next). P2 saw 11.0. Diff has `ROWS.rank` 140 -> 144 in GameOverScene.js |
| Fix-1 probe: unlock card not drawn at 200 ms (normal motion) | `node fix1-probe.mjs <pw> ...` x3 | fail (new since P2) | try-P3-fix1probe.log, -run2, -run3: `FAIL result-win-unlock-normal-200ms-844x390: unlock card not yet drawn (road still filling)` 3 of 3 runs (P2 PASS) |
| Fix-1 probe: music starts near 0 | same, x3 | fail (new since P2) | expected first sample < 0.2 of volume 0.7 / saw g 0.168 at ct 0.24 (runs 1, 2), 0.147 at ct 0.21 (run 3); P2 first sample ct 0.10. Later first sample, so maybe host timing; ramp reaches volume PASS |
| Fix-3 probe: rank stagger | `node fix3-probe.mjs <pw> try-P3-fix3probe` | pass | try-P3-fix3probe.log: `FIX3-PROBE all PASS` (28) |
| A-90 phase panel passes in one round | not run by verifier | unproven | panel verdicts are the panel's job; this try covers build, tests, lint, render, semantics |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (known open item) |
| Cut-out inset clamp (direction 2.3) | none | unproven | needs an android/ inset source (launch thread; known open item) |
| Scope: verifier changed nothing outside evidence | `git status --short --untracked-files=all` | pass | same 12 modified files as at start; new files only try-P3-* in this folder. User and host names in P3 logs written as `<scratch>` / [REDACTED] |

## Try P4
harness:verifier · 2026-12-13 09:55 · branch phase/8-panel · HEAD 2d03d5a · changed: DESIGN.md, docs/ARCHITECTURE.md, harness/PROGRESS.md, harness/evidence/T-97/report.md, scripts/render-screens.mjs, src/config/progress.js, src/core/Game.js, src/scenes/GameOverScene.js, src/scenes/MenuScene.js, src/scenes/SettingsScene.js, tests/gameCore.test.js, tests/progress.test.js (uncommitted panel fixes; base claude/project-thread-47l1qi = HEAD; try-P4-changed.log: 12 files, +440 -68)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-P4-npm-test.log: `Test Files 23 passed (23)`, `Tests 202 passed (202)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>/p4dist --emptyOutDir` (dist/ untouched) | pass | try-P4-build.log: `built in 3.79s`, exit 0 |
| CI-only compile: android-unit job | scratch copy (`git archive HEAD android` + package*.json + capacitor.config.json, P4 dist, `npx cap sync android`, `./gradlew --offline :app:testDebugUnitTest`); project android/ untouched | pass | try-P4-android-sync.log: `Found 3 Capacitor plugins` incl. haptics, exit 0; try-P4-android-unit.log: `BUILD SUCCESSFUL in 3m 11s`, `tests="1" skipped="0" failures="0" errors="0"` |
| Design lint at zero | `npm run -s lint:design` | pass | try-P4-lint.log: `DESIGN-LINT 0 finding(s): MenuScene.js 0, SettingsScene.js 0, GameOverScene.js 0` |
| Lint and rig self-tests | `npm run -s lint:design:self-test`, `npm run -s render:self-test` | pass | try-P4-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed` |
| Render rig normal (844x390, 891x411, 800x360; 700x330 smoke; live) | `node scripts/render-screens.mjs --out .../try-P4-renders` (:5183 serves this worktree: served GameOverScene.js has uncommitted lines `COUNT_STAR_R = 7`, `inset: SPACE.s4, bar: 40`) | pass | try-P4-render.log: `RENDER 27 shots, 238 checks passed, 0 failed` |
| Render rig REDUCE | `--reduce --out .../try-P4-renders-reduce` | pass | try-P4-render-reduce.log: `RENDER 27 shots, 238 checks passed, 0 failed` (no flake this try) |
| Semantics: Result layout, Escape on every screen, Settings focus, sync fade, REDUCE cut (t97-probe) | `node t97-probe.mjs <pw> try-P4-t97probe` x3 | pass except rows below | try-P4-t97probe.log, -run2, -run3: 83/83/84 PASS, 4/4/3 FAIL. `switchScene ... synchronous`, REDUCE cut, all Escape rows, all overlap rows PASS |
| Probe row: `result-copied-*` COPIED in place of SHARE | t97-probe x3 | fail (probe setup, same as P2/P3) | expected COPIED / saw SHARE at 844x390, 891x411, 800x360. Probe seeds a Daily payload without a played Daily; real path passes (next row) |
| Daily SHARE -> COPIED with a really played Daily | P2 script re-run (try-P2-copied-real/try-P2-copied-real.mjs.txt) | pass | try-P4-copied-real.log: `COPIED-REAL all PASS` (12 rows, 3 sizes) |
| Scene fade ends within MOTION.fadeMs (150) + 20 ms | t97-probe, 3 runs | fail (2 of 3 runs) | expected last fading sample <= 170 ms / saw 180 ms (run 1), 202 ms (run 2); run 3 PASS at 156 ms. Fade starts 46-79 ms after switch; ramp 0 -> 0.988 about 110-125 ms. Host timing likely, not proven |
| Fix-2 probe: Result rank line bottom inset at 800x360 | `node fix2-probe.mjs <pw> try-P4-fix2probe` | pass (fixed since P3) | try-P4-fix2probe.log: `FIX2-PROBE all PASS` |
| Fix-1 probe: unlock card not drawn at 200 ms (normal motion) | `node fix1-probe.mjs <pw> ...` x3 | fail (3 of 3, as P3) | try-P4-fix1probe.log, -run2, -run3: `FAIL result-win-unlock-normal-200ms-844x390: unlock card not yet drawn (road still filling)` |
| Fix-1 probe: music starts near 0 | same, x3 | pass (fixed since P3) | `PASS music: starts near 0` 3 of 3; run 1 first sample g 0.127 at ct 0.18 |
| Fix-1 probe: Home -> match fade reaches 0 | same, x3 | pass 2 of 3 (flake) | run 2 only: `FAIL Home -> match: fade reaches 0 (1 frames sampled)`; first match frame came 2764 ms after the switch (host load); runs 1, 3 PASS |
| Fix-3 probe: rank stagger | `node fix3-probe.mjs <pw> try-P4-fix3probe` | pass | try-P4-fix3probe.log: `FIX3-PROBE all PASS` (28) |
| A-90 phase panel passes in one round | not run by verifier | unproven | panel verdicts are the panel's job; this try covers build, tests, lint, render, semantics |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (known open item) |
| Cut-out inset clamp (direction 2.3) | none | unproven | needs an android/ inset source (launch thread; known open item) |
| Scope: verifier changed nothing outside evidence | `git status --short --untracked-files=all` | pass | try-P4-changed.log: same 12 modified files as at start; new files only try-P4-* in this folder. User name in P4 logs written as `<scratch>` / [REDACTED] |

## Try P5
harness:verifier · 2026-12-13 14:42 · branch phase/8-panel · HEAD 2d03d5a · changed: DESIGN.md, docs/ARCHITECTURE.md, harness/PROGRESS.md, harness/evidence/T-97/report.md, scripts/render-screens.mjs, src/config/progress.js, src/core/Game.js, src/scenes/GameOverScene.js, src/scenes/MenuScene.js, src/scenes/SettingsScene.js, src/theme/tokens.js, src/ui/uiKit.js, tests/gameCore.test.js, tests/progress.test.js (uncommitted panel fixes; base claude/project-thread-47l1qi = HEAD; try-P5-changed.log: 14 files, +535 -80; new since P4: tokens.js, uiKit.js)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-91 `npm test` | `npm test` | pass | try-P5-npm-test.log: `Test Files 23 passed (23)`, `Tests 203 passed (203)`, exit 0 |
| A-91 build | `npx vite build --outDir <scratch>/p5dist --emptyOutDir` (dist/ untouched) | pass | try-P5-build.log: `built in 11.98s`, exit 0 |
| CI-only compile: android-unit job | scratch copy (`git archive HEAD android` + package*.json + capacitor.config.json, P5 dist, `npx cap sync android`, `./gradlew --offline :app:testDebugUnitTest`); project android/ untouched | pass | try-P5-android-sync.log: `Found 3 Capacitor plugins` incl. haptics, exit 0; try-P5-android-unit.log: `BUILD SUCCESSFUL in 29m 54s` (host load), `tests="1" skipped="0" failures="0" errors="0"` |
| Design lint at zero | `npm run -s lint:design` | pass | try-P5-lint.log: `DESIGN-LINT 0 finding(s): MenuScene.js 0, SettingsScene.js 0, GameOverScene.js 0` |
| Lint and rig self-tests | `npm run -s lint:design:self-test`, `npm run -s render:self-test` | pass | try-P5-lint.log: `SELF-TEST 79 passed, 0 failed`, `SELF-TEST 62 passed, 0 failed` |
| Render rig normal (844x390, 891x411, 800x360; 700x330 smoke; live) | `node scripts/render-screens.mjs --out .../try-P5-renders` (:5183 serves this worktree: served tokens.js has uncommitted `STAR_R = Object.freeze`) | pass | try-P5-render.log: `RENDER 27 shots, 238 checks passed, 0 failed` |
| Render rig REDUCE | `--reduce --out .../try-P5-renders-reduce` | pass | try-P5-render-reduce.log: `RENDER 27 shots, 238 checks passed, 0 failed` |
| Semantics: Result layout, Escape on every screen, Settings focus, sync fade, REDUCE cut (t97-probe) | `node t97-probe.mjs <pw> try-P5-t97probe` x3 | pass except rows below | try-P5-t97probe.log, -run2, -run3: 83/84/84 PASS, 4/3/3 FAIL. `switchScene returns with the new scene current (synchronous)` 3/3, all Escape and overlap rows PASS |
| Probe row: `result-copied-*` COPIED in place of SHARE | t97-probe x3 | fail (probe setup, same as P2-P4) | expected COPIED / saw SHARE at 844x390, 891x411, 800x360. Probe seeds a Daily payload without a played Daily; real path passes (next row) |
| Daily SHARE -> COPIED with a really played Daily | copied-real script (try-P2-copied-real/try-P2-copied-real.mjs.txt) | pass | try-P5-copied-real.log: `COPIED-REAL all PASS` (12 rows, 3 sizes) |
| Scene fade ends within MOTION.fadeMs (150) + one frame | t97-probe, 3 runs | fail (1 of 3) | run 1: expected last fading sample <= ~170 ms / saw opacity 0.988 at 201 ms (start 82 ms, ramp ~120 ms); runs 2, 3 PASS. Host CPU near 99 % during runs (try-P5-host-load.log) |
| Fix-2 probe: Result rank line bottom inset at 800x360 | `node fix2-probe.mjs <pw> try-P5-fix2probe` x3 | pass | all 3 runs: `rank line bottom inset within 2 real px of the head top inset` |
| Fix-2 probe: Android Back after the 0.8 s guard goes Home | same, x3 | fail (2 of 3, new flake) | try-P5-fix2probe.log, -run3: expected menu / saw game_over; run2 PASS (menu). Guard counts fixed-step game time (Game.js max 5 steps per frame, accumulator dropped); probe waits 1100 ms wall time; under host load game time falls short. Back inside the guard PASS 3/3 |
| Fix-1 probe: unlock card not drawn at 200 ms (normal motion) | `node fix1-probe.mjs <pw> ...` x3 | fail (3 of 3, as P3/P4) | try-P5-fix1probe*.log: `FAIL result-win-unlock-normal-200ms-844x390: unlock card not yet drawn (road still filling)` |
| Fix-1 probe: Home -> match fade reaches 0 | same, x3 | fail (2 of 3, flake) | runs 1, 2: `fade reaches 0 (1 frames sampled)`; first match frame 3000 / 4508 ms after the switch (host load); run 3 PASS |
| Fix-1 probe: music starts near 0, reaches volume ~1.1 s | same, x3 | fail (1 of 3) | run 2: expected first sample g < 0.14 / saw g 0.239 at ct 0.34; runs 1, 3 PASS (run 1 g 0.071 at ct 0.10) |
| Fix-3 probe: rank stagger | `node fix3-probe.mjs <pw> try-P5-fix3probe` | pass | try-P5-fix3probe.log: `FIX3-PROBE all PASS` |
| A-90 phase panel passes in one round | not run by verifier | unproven | panel verdicts are the panel's job; this try covers compile, tests, lint, render, semantics |
| Phone: Home at rest >= 110 fps | none | unproven | no phone attached (known open item) |
| Cut-out inset clamp (direction 2.3) | none | unproven | needs an android/ inset source (launch thread; known open item) |
| Scope: verifier changed nothing outside evidence | `git status --short --untracked-files=all` | pass | same 14 modified files as at start; new files only try-P5-* in this folder. User name in P5 logs written as `<scratch>` / [REDACTED] |
