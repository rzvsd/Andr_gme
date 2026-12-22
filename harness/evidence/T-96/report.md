## Try 1
builder · 2026-12-12 · branch phase/8-3 · HEAD 5dfcedd plus the working tree. T-96 files changed:
`src/scenes/SettingsScene.js`, `src/config/progress.js`, `tests/settings.test.js`, `tests/progress.test.js`.

Try 0 (baseline, before any change) was red: `try-0-baseline.log` (npm test 173 pass, build pass, lint 0 on the
stub; renders 84 checks fail: no kit log, bottom-line taps hit no control, no dialogs, no `buildSettingsLayout()`).

| Check | Result | Evidence |
|---|---|---|
| `npm test` | pass, 23 files, 186 tests (7 new Settings screen cases, 4 new progress cases) | try-1-checks.log |
| build (`vite build`, outDir in scratch; dist/ untouched) | pass | try-1-checks.log |
| design lint, SettingsScene | 0 findings | try-1-checks.log |
| `buildSettingsLayout()` per 5.2; touch, gap, grid, 12 px stacking, 40 px bottom gap | pass | tests/settings.test.js |
| reset, privacy, about dialogs per 5.2 / 5.3 (panel, title, body, buttons within 0.5 px) | pass | tests/settings.test.js |
| back closes a dialog with the safe answer; scrim keeps; RESET removes the 4 keys, settings byte-equal | pass | tests; try-1-browser-run.log |
| REPLAY TUTORIAL starts the tutorial match | pass | tests; try-1-browser-run.log (`tutorial: true`) |
| LEFT-HANDED hidden (`SHOW_LEFT_HANDED = false`) | pass | tests; try-1-browser-run.log |
| browser: each toggle applies at once and survives a reload | pass | try-1-browser-run.log (real mouse, 844x390, :5183) |
| renders, 3 sizes + 700x330 smoke, normal and `--reduce` | 23 of 26 shots pass; 3 FAIL `width` at 800x360 (reset, privacy, about) | try-1-renders.log, try-1-renders/ |
| the 3 width FAILs are a rig false positive | proven | try-1-width-probe.log |
| rig self-test | 61/62; `copy: goal label and PLAY sub line pass` fails | try-1-checks.log |

Rig failures (scripts/ is not T-96's; handoffs):
1. **width, 800x360 dialog states.** `checkWidth` limits a text whose owner rect contains a toggle track to
   `track.x - 16`. The Settings rows stay drawn under the scrim, so their tracks (x 312; y 106, 174, 242) lie inside
   the dialog panel and each dialog title and body line gets the row-label limit 296. Without the toggle entries, or
   with the dialog texts alone, the rig's own `checkWidth` passes; the widest body line ends at 585.1, limit 672.
   Fix in `scripts/render-screens.mjs` `checkWidth`: apply the track limit only when `e.kind === "row"`.
2. **self-test fixture.** WP-3b renames `GOALS.clean.label` to `WIN A ROUND, NO HITS` (direction 5.1). The case at
   `scripts/render-screens.mjs:500` still uses `WIN A ROUND UNHIT`, no longer a goal label, so the 3-word limit
   applies. Fix: use `GOALS.clean.label` there.

Notes:
- Scene methods are `flip`, `startTutorial`, `startOver`. A scene method named `toggle` shadows the kit's `toggle()`
  that `row()` draws with (the first render drew no toggles and saved settings each frame; fixed before the tests).
- `openDay` gives `BASIC_GOALS` (PLAY 3 DUELS, WIN 2 DUELS, WIN 5 ROUNDS) while `tutorialDone` is false. A day opened
  after REPLAY TUTORIAL and before the next match also gets the basic pool.
- After RESET, Home's `onEnter` writes a fresh first-launch save (stars 0, basic goals); the browser run checks that
  and that the other three keys stay gone.
- Probe scripts kept here: `browser-run.mjs`, `width-probe.mjs` (run from a scratch copy, Playwright folder as argument).

## Try 1 (verifier)
harness:verifier · 2026-12-12 03:40 · branch phase/8-3 · HEAD 5dfcedd · changed: harness/PROGRESS.md, src/config/progress.js, src/scenes/MenuScene.js (T-95), src/scenes/SettingsScene.js, tests/menuLayout.test.js (T-95), tests/progress.test.js, tests/settings.test.js, harness/evidence/T-96/

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (incl. buildSettingsLayout 5.2, dialogs, resetProgress keeps settings, SHOW_LEFT_HANDED) | `npm test` | pass | try-1-verify-test.log: `Test Files 23 passed (23)`, `Tests 186 passed (186)` |
| build | `npx vite build --outDir <scratch> --emptyOutDir` (same vite build as `npm run build`; dist/ left untouched) | pass | try-1-verify-build.log: `built in 17.48s`, exit 0 |
| lint 0 on SettingsScene | `node scripts/design-lint.mjs src/scenes/SettingsScene.js` | pass | try-1-verify-lint.log: `DESIGN-LINT 0 finding(s): src/scenes/SettingsScene.js 0` (GameOverScene 26 findings are T-97's) |
| renders at 3 sizes incl. reset, privacy, about dialog states (+700x330 smoke), normal and `--reduce` | `node scripts/render-screens.mjs --out <out> --only settings [--reduce]` | fail | try-1-verify-renders.log: `RENDER 13 shots, 104 checks passed, 3 failed` (x2). Failing: settings-reset/privacy/about-800x360: `FAIL width: "START OVER?" ... in (184, 96, 520, 264) pad 32, ends by 296 (toggle)`. expected dialog texts within panel minus 32 / saw limit 296 taken from a row toggle track drawn under the scrim. PNG try-1-verify-renders/settings-reset-800x360.png shows the text inside the panel, so this looks like the rig false positive the builder reported (rig fix in scripts/, not T-96's), but the check as run fails |
| rig self-test (regression from T-96's GOALS.clean.label rename) | `node scripts/render-screens.mjs --self-test` | fail | try-1-verify-renders.log: `SELF-TEST 61 passed, 1 failed`; `FAIL copy: goal label and PLAY sub line pass` (fixture still uses `WIN A ROUND UNHIT`; progress.js now `WIN A ROUND, NO HITS`) |
| browser: each toggle applies at once and survives a reload | Playwright real mouse taps, 844x390, :5183 (scratch script) | pass | try-1-verify-browser.log: 4 x `tap flips and saves at once` + `survives a reload` PASS; `BROWSER PASS: 0 failed` |
| privacy, about, reset dialogs; back closes a dialog with the safe answer; RESET keeps settings | same browser run | pass | try-1-verify-browser.log: `Escape = safe answer (progress kept)`, `RESET keeps settings byte-equal`; PNGs try-1-verify-settings-{privacy,about,reset}-844x390.png |
| REPLAY TUTORIAL starts the tutorial match | same browser run | pass | try-1-verify-browser.log: `{"scene":"versus","tutorial":true}` |
| LEFT-HANDED row hidden | same browser run + tests | pass | try-1-verify-browser.log: `LEFT-HANDED row hidden` |
| A-59: Settings one tap from Home; Escape on Settings returns Home | same browser run (tap on Home control `settings`) | pass | try-1-verify-browser.log: `Home -> Settings (via settings)`, `Escape on Settings returns Home` |

## Try 1 (verifier rerun)
harness:verifier · 2026-12-13 02:13 · branch phase/8-3 · HEAD 5dfcedd · changed: harness/PROGRESS.md, scripts/render-screens.mjs, src/config/progress.js, src/scenes/MenuScene.js (T-95), src/scenes/SettingsScene.js, tests/menuLayout.test.js (T-95), tests/progress.test.js, tests/settings.test.js, harness/evidence/T-95/, harness/evidence/T-96/

Files of this rerun use the prefix `try-1-v2-` so that the earlier try-1 files stay. The dev server on :5183 was down; the verifier started `npx vite --port 5183` for this run.
Note: the rig now passes because of an uncommitted edit in `scripts/render-screens.mjs` (checkWidth track limit only for `kind === "row"`; self-test fixture `WIN A ROUND, NO HITS`). That file is not owned by T-96; it is the fix of the two rig handoffs from the earlier try. The orchestrator must commit it with T-96.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (buildSettingsLayout 5.2, dialogs, resetProgress keeps settings, SHOW_LEFT_HANDED) | `npm test` | pass | try-1-v2-test.log: `Test Files 23 passed (23)`, `Tests 186 passed (186)` |
| build | `npx vite build --outDir <scratch> --emptyOutDir` (dist/ untouched) | pass | try-1-v2-build.log: `built in 1.90s`, exit 0 |
| lint 0 on SettingsScene | `node scripts/design-lint.mjs src/scenes/SettingsScene.js` | pass | try-1-v2-lint.log: `DESIGN-LINT 0 finding(s): src/scenes/SettingsScene.js 0` |
| renders at 3 sizes incl. reset, privacy, about dialog states (+700x330 smoke), normal and `--reduce` | `node scripts/render-screens.mjs --out <out> --only settings [--reduce] --pw <pw>` | pass | try-1-v2-renders.log: `RENDER 13 shots, 107 checks passed, 0 failed` (x2); PNGs in try-1-v2-renders/ |
| rig self-test | `node scripts/render-screens.mjs --self-test` | pass | try-1-v2-renders.log: `SELF-TEST 62 passed, 0 failed` |
| browser: each toggle applies at once and survives a reload | Playwright real mouse taps, 844x390, :5183 (scratch copy of browser-run.mjs) | pass | try-1-v2-browser.log: `after a reload the game reads the same values` PASS; `BROWSER RUN all passed` |
| reset dialog; back closes it with the safe answer; RESET keeps settings | same run | pass | try-1-v2-browser.log: `Escape closes the dialog, stays on Settings`, `scrim tap keeps progress`, `settings byte-equal` PASS |
| privacy and about dialogs | rig dialog states + tests | pass | try-1-v2-renders.log: `dialog: dialog "PRIVACY", expected "PRIVACY"`; settings-about-* PASS |
| REPLAY TUTORIAL starts the tutorial match | same browser run | pass | try-1-v2-browser.log: `{"scene":"versus","tutorial":true}` |
| LEFT-HANDED row hidden | same browser run + tests | pass | try-1-v2-browser.log: `LEFT-HANDED row hidden` PASS |
| A-59: Settings one tap from Home; Escape and BACK return Home | scratch home-tap.mjs (real tap on Home `settings`) + browser run | pass | try-1-v2-browser.log: `one tap on Home SETTINGS opens Settings`, `Escape on Settings returns Home`, `BACK goes Home`; try-1-v2-settings-rest-844x390.png |

## Try 3
orchestrator · 2026-12-13 · branch phase/8-3

Swarm loop result: clean (T-95 round 2: 0 blockers, 0 majors, 9 minors, behaviour 4.8; T-96 round 1: 0 blockers, 0 majors, 15 minors, behaviour 4.6). Rig fixes from the T-96 handoff applied by the orchestrator in scripts/render-screens.mjs (toggle-track width limit only for row labels; self-test fixture uses the new goal label; self-test 62/62). Direction v1.1 records Home rig 172 and the plate STYLE rule (DESIGN-DIRECTION.md section 9). Keyboard focus wiring for Settings goes to T-97. Done.
