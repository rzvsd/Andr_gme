## Try 1

harness:verifier · 2026-12-22 10:57 · branch claude/festive-wiles-c20464 · HEAD 990f5ca · changed: DESIGN.md docs/ARCHITECTURE.md "project overview/BUGS.md" src/config/settings.js src/hero/cosmetics.js src/hero/heroLab.js src/hero/options/buildOptionFighter.js src/hero/options/directions.js src/hero/options/optionMotion.js src/hero/options/page.js src/scenes/GameOverScene.js src/scenes/LanternBookScene.js src/scenes/LockerScene.js src/scenes/TowerScene.js src/theme/playerRoster.js src/tower/fighterView.js src/tower/towerWorld.js src/ui/lanternCard.js tests/menuLayout.test.js tests/progress.test.js tests/settings.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-216/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-65 / `npm test` | `npx vitest run` (= npm test) | pass | `try-1-test.log`: "Test Files 23 passed (23)", "Tests 780 passed (780)" |
| A-65 / `npm run build` | `npx vite build --outDir <scratch>` (scratch outDir, dist/ untouched) | pass | `try-1-build.log`: "built in 2.81s", exit 0 |
| Old path out keeps `hero-lab.html` and the dev pages building | `vite build` of hero-lab.html, hero-gallery.html, character-options.html (scratch outDir) | pass | `try-1-devpages-build.log`: "built in 1.94s", exit 0 |
| Copy lint (DDC P13) clean over `src/` | own `rg -i -w` of the P13 list over src/, every raw hit read | pass | `try-1-copylint.log`: 0 hits for evolve, trainer, Pokedex, monster, pocket, deck, booster, pack, type-as-category; all "catch" hits are the JS keyword, Promise.catch, "catch up" comments, one motion.js comment, and `src/hero/options/directions.js:333` "catches a fly" (dev page, not in the game build) |
| Legacy path out; usage map with no unused module | copy of builder `check.mjs --fast` (usage map to scratch, not overwritten) | pass | `try-1-check-fast.log`: "modules in the game build: 51", "no unused import", "every module of the game build is used", "GREEN: every part passes"; usage map same as `usage-map.md`; `src/scenes/scenePointerUtils.js` used by nothing (outside the game build, not in owns) |
| T-216 handoffs (reduceFlashing kept, match glow-up P1 only from frame 1, BARE as ON, LANTERN BOOK next to BACK, Result double tap guard, stillKey, two families a row, dev page readouts and dead fields) | same `check.mjs --fast` copy + browser run | pass | `try-1-check-fast.log` section 4: all PASS; `try-1-verifier-browser.log`: "match: the player's Lug wears its glow-up from the first frame ... [true,false]" |
| Frame-time probe per map | copy of builder `browser.mjs`, headless Chrome, software WebGL, scripted 60 Hz clock, port 5187, own server stopped | pass | `try-1-verifier-probe.json`, `try-1-verifier-browser.log`: tower median 109.6 ms, depot 110.3 ms, spire 78.8 ms, 5 point lights each; one ~5 s frame at frame 47 on tower and depot (software WebGL, relative numbers only, phone step 4.7) |
| Browser screens at 891x411 and 844x390 (Locker, Lantern Book, dev pages) | same browser run | pass | `try-1-verifier-browser.log`: "0 failed"; `try-1-verifier-book-891-creatures.png`, `try-1-verifier-locker-891.png` (judged: no text touches, LANTERN BOOK beside BACK) |
| A-65 / phone run with FPS overlay: 55 fps or more average with two creatures | not run | unproven | owner-assisted phone run, no phone in this run; steps ready in `phone-run.md` |
| Owner plays 3 matches or more and judges Q-2 (also BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz) | not run | unproven | needs the owner; `phone-run.md` sections 3 to 6 |
| Evidence privacy (no absolute path, user name, temp path or IP in evidence) | grep over the evidence folder | pass | only hits are URL schemes and 127.0.0.1 in `browser.mjs` |


## Try 2

harness:verifier · 2026-12-22 11:24 · branch claude/festive-wiles-c20464 · HEAD 990f5ca · changed: DESIGN.md docs/ARCHITECTURE.md "project overview/BUGS.md" src/config/settings.js src/hero/cosmetics.js src/hero/heroLab.js src/hero/options/buildOptionFighter.js src/hero/options/directions.js src/hero/options/optionMotion.js src/hero/options/page.js src/scenes/GameOverScene.js src/scenes/LanternBookScene.js src/scenes/LockerScene.js src/scenes/TowerScene.js src/theme/playerRoster.js src/tower/fighterView.js src/tower/towerWorld.js src/ui/lanternCard.js tests/menuLayout.test.js tests/progress.test.js tests/settings.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-216/

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-65 / `npm test` | `npx vitest run` (= npm test), full suite once | pass | `try-2-test.log`: "Test Files 23 passed (23)", "Tests 781 passed (781)", exit 0 |
| A-65 / `npm run build` | `npx vite build --outDir <scratch>` (dist/ untouched) | pass | `try-2-build.log`: "built in 2.41s", exit 0 |
| Old path out keeps `hero-lab.html` and the dev pages building | `vite build` of hero-lab.html, hero-gallery.html, character-options.html (scratch outDir) | pass | `try-2-devpages-build.log`: "built in 1.90s", exit 0 |
| Copy lint (DDC P13) clean over `src/` | own `rg -n -i -w` of every P13 word over src/ | pass | `try-2-copylint.log`: 0 hits for evolve, evolution, trainer, pokedex, digivolve, monster, gotta, pocket, deck, booster, pack; 40 "catch" hits, all JS catch, Promise .catch or "catch-up"/"catch up" comments; 0 "type" as creature category |
| Legacy path out; usage map with no unused module; T-216 handoffs | copy of builder `check.mjs --fast` (usage map to scratch) | pass | `try-2-check-fast.log`: "modules in the game build: 51", "no unused import", "GREEN: every part passes"; scratch usage map identical to `usage-map.md`; `src/scenes/scenePointerUtils.js` used by nothing (outside the game build and owns, handoff) |
| Frame-time probe per map (and the try-1 5 s first-landing frame is gone) | copy of builder `browser.mjs`, headless Chrome, software WebGL, scripted 60 Hz clock, port 5187, own server stopped; plus `try-2-hitch.mjs tower` | pass | `try-2-verifier-probe.json`, `try-2-verifier-browser.log`: tower median 111.6 ms max 293 ms, depot 112.7 / 299 ms, spire 77.5 / 156 ms, 5 point lights each (try 1: one ~5 s frame); `try-2-verifier-hitch-tower.log`: no play frame over 250 ms and no first program use in 160 frames (software WebGL, relative numbers only) |
| Match glow-up from frame 1 (P1 only), switch OFF plain | same browser run | pass | `try-2-verifier-browser.log`: "first":[true,false] ; OFF [false,false]; `try-2-verifier-match-glint-glowup-near.png` |
| Browser screens at 891x411 and 844x390 (Locker, Lantern Book, dev pages) | same browser run, pictures judged | pass | `try-2-verifier-browser.log`: "0 failed", "page errors and warnings: []"; `try-2-verifier-book-891-creatures.png` (labels at left of each half, cards aligned, no text touches), `try-2-verifier-locker-891.png` (LANTERN BOOK beside BACK) |
| A-65 / phone run with FPS overlay: 55 fps or more average with two creatures | not run | unproven | owner-assisted phone run, no phone in this run; steps in `phone-run.md` |
| Owner plays 3 matches or more and judges Q-2 (also BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz, early hitch) | not run | unproven | needs the owner; `phone-run.md` |
| Evidence privacy (no absolute path, user name, temp path or IP in evidence) | grep over try-2-* and *.md in the evidence folder | pass | 0 files with a hit |

Scope note: `src/hero/options/buildOptionFighter.js`, `directions.js`, `optionMotion.js` are changed for the T-216 dead-dev-page-field handoff; they are not named in `owns` or in the extra handoff file list. The builder flags this for the commit (try-2-builder-notes.md).

## Try 3

harness:verifier · 2026-12-22 11:51 · branch claude/festive-wiles-c20464 · HEAD 990f5ca · changed: DESIGN.md docs/ARCHITECTURE.md "project overview/BUGS.md" src/config/settings.js src/hero/cosmetics.js src/hero/heroLab.js src/hero/options/buildOptionFighter.js src/hero/options/directions.js src/hero/options/optionMotion.js src/hero/options/page.js src/scenes/GameOverScene.js src/scenes/LanternBookScene.js src/scenes/LockerScene.js src/scenes/TowerScene.js src/theme/playerRoster.js src/tower/fighterView.js src/tower/towerWorld.js src/ui/lanternCard.js tests/menuLayout.test.js tests/progress.test.js tests/settings.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-216/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-65 / `npm test` | `npx vitest run` (= npm test), full suite once | pass | `try-3-test.log`: "Test Files 23 passed (23)", "Tests 782 passed (782)", exit 0 |
| A-65 / `npm run build` | `npx vite build --outDir <scratch>` (dist/ untouched) | pass | `try-3-build.log`: "built in 3.79s", exit 0 |
| Old path out keeps `hero-lab.html` and the dev pages building | `vite build` of hero-lab.html, hero-gallery.html, character-options.html (scratch outDir) | pass | `try-3-devpages-build.log`: "built in 1.88s", exit 0 |
| Copy lint (DDC P13) clean over `src/` | own `rg -n -i -w` of every P13 word over src/ | pass | `try-3-copylint.log`: 0 hits for evolve, evolution, trainer, pokedex, digivolve, monster, gotta, pocket, deck, booster, pack; 40 "catch" hits, all JS catch, Promise .catch or "catch up" comments; 0 "type" as creature category |
| Legacy path out; usage map with no unused module; T-216 handoffs | copy of builder `check.mjs --fast` (usage map to scratch) | pass | `try-3-check-fast-rerun.log`: "modules in the game build: 51", "no unused import", "GREEN: every part passes"; scratch usage map identical to `usage-map.md`. `try-3-check-fast.log` (5 FAIL "Cannot find module") is my first copy run with wrong relative import paths in the scratch copy, not a code fault |
| Frame-time probe per map | copy of builder `browser.mjs`, headless Chrome, software WebGL, scripted 60 Hz clock, port 5187, own server stopped | pass | `try-3-verifier-probe.json`, `try-3-verifier-browser.log`: tower median 114.1 ms max 294 ms, depot 113.7 / 300 ms, spire 79.9 / 158 ms, 5 point lights each (software WebGL, relative numbers only) |
| Match glow-up from frame 1 (P1 only), switch OFF plain | same browser run | pass | `try-3-verifier-browser.log`: "first":[true,false]; OFF [false,false]; `try-3-verifier-match-glint-glowup-near.png` |
| Browser screens at 891x411 and 844x390 (Locker, Lantern Book, dev pages) | same browser run, pictures judged | pass | `try-3-verifier-browser.log`: "0 failed", "page errors and warnings: []"; `try-3-verifier-book-891-creatures.png` (two families a row, no text touches), `try-3-verifier-locker-891.png` (LANTERN BOOK beside BACK) |
| A-65 / phone run with FPS overlay: 55 fps or more average with two creatures | not run | unproven | owner-assisted phone run, no phone in this run; steps in `phone-run.md` |
| Owner plays 3 matches or more and judges Q-2 (also BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz) | not run | unproven | needs the owner; `phone-run.md` |
| Evidence privacy (no absolute path, user name, temp path or IP in evidence) | grep over try-3-* files | pass | 0 real hits (one false match on the regex text in the copy lint log; PNG binary noise) |
