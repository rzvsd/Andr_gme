## Try 1
harness:verifier · 2026-12-21 09:03 · branch claude/festive-wiles-c20464 · HEAD 99fe1d7 · changed: src/config/progress.js src/hero/cosmetics.js src/hero/lantern/buildLantern.js src/hero/lantern/cards.js src/hero/lantern/creatures.js src/main.js src/scenes/GameOverScene.js src/scenes/LockerScene.js src/scenes/MenuScene.js src/scenes/versus/versusHeroLayer.js src/tower/fighterView.js src/ui/lanternCard.js src/ui/uiKit.js tests/menuLayout.test.js tests/progress.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js src/scenes/LanternBookScene.js (T-215 owns: src/scenes/LanternBookScene.js, src/scenes/LockerScene.js, src/main.js, tests/menuLayout.test.js; the rest is T-217)

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-215 npm test: layout cases (book and Locker book button) | `npx vitest run tests/menuLayout.test.js` and `-t "lantern book" --reporter=verbose` | pass | harness/evidence/T-215/try-1-verify-menuLayout.log: `81 passed (81)`; try-1-verify-book-cases.log: `10 passed, 71 skipped` (9 book cases at 891x411 and 844x390, 1 Locker book button case) |
| T-215 npm test: full suite | `npx vitest run` | pass | harness/evidence/T-215/try-1-verify-fullsuite.log: `23 passed (23)`, `767 passed (767)` |
| T-215 browser: draw calls on the book are one rig plus one quad per visible card | harness/evidence/T-215/browser.mjs on a fresh vite.mjs server (127.0.0.1:5187), scripted 60 Hz clock, headless Chrome | pass | harness/evidence/T-215/try-1-verify-browser.log: grid at every save `quads = shown, rigs 0, webgl 0`; Bonkle open `quads 3 = shown 3, rigs 1, webgl 8 = rigCalls 8`; `ALL PASS` (29 PASS, 0 FAIL) |
| T-215 browser: screenshots with a fresh, a mid and a full save at 891x411 and 844x390 | same run | pass | builder set try-1-browser-{891,844}-{fresh,mid,full}.png; verifier rerun copies try-1-verify-browser-891-full.png, try-1-verify-browser-844-fresh.png, try-1-verify-browser-891-full-open-lit.png; texts check `bad: []` at all six |
| T-215 entry from the Locker and the Result card faces | same run | pass | try-1-verify-browser.log: `Locker: LANTERN BOOK opens the book, BACK comes back: ["book","locker"]`; Result `back: ["game_over",true]` |
| T-215 npm run build | `npx vite build --outDir <scratch dir>` (not dist/) | pass | harness/evidence/T-215/try-1-verify-build.log: `built in 3.40s`, exit 0 |
| A-63 (part, this WP's check only) | rows above | pass | closes in T-216 |


## Try 2
harness:verifier · 2026-12-21 09:27 · branch claude/festive-wiles-c20464 · HEAD 99fe1d7 · changed: src/config/progress.js src/hero/cosmetics.js src/hero/lantern/buildLantern.js src/hero/lantern/cards.js src/hero/lantern/creatures.js src/main.js src/scenes/GameOverScene.js src/scenes/LockerScene.js src/scenes/MenuScene.js src/scenes/versus/versusHeroLayer.js src/tower/fighterView.js src/ui/lanternCard.js src/ui/uiKit.js tests/menuLayout.test.js tests/progress.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js src/scenes/LanternBookScene.js (T-215 owns: src/scenes/LanternBookScene.js, src/scenes/LockerScene.js, src/main.js, tests/menuLayout.test.js; the rest is T-217)

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-215 npm test: layout cases (book and Locker book button) | `npx vitest run tests/menuLayout.test.js` and `-t "lantern book\|Lantern Book" --reporter=verbose` | pass | harness/evidence/T-215/try-2-verify-menuLayout.log: `83 passed (83)`; try-2-verify-book-cases.log: `12 passed, 71 skipped` (11 book cases incl. 891x411 and 844x390, 1 Locker book button case) |
| T-215 npm test: full suite | `npx vitest run` | pass | harness/evidence/T-215/try-2-verify-fullsuite.log: `23 passed (23)`, `769 passed (769)` |
| T-215 browser: draw calls on the book are one rig plus one quad per visible card | harness/evidence/T-215/browser.mjs on a fresh vite.mjs server (127.0.0.1:5187), scripted 60 Hz clock, headless Chrome | pass | harness/evidence/T-215/try-2-verify-browser.log: grid at every save `quads = shown, rigs 0, webgl 0`; Bonkle open `shown 3, quads 3, rigs 1, webgl 8 = rigCalls 8`; `ALL PASS` (29 PASS, 0 FAIL); still cost median grid 2.9 ms, open 3.5 ms |
| T-215 browser: screenshots with a fresh, a mid and a full save at 891x411 and 844x390 | same run (full set of 11 pictures kept in scratch; builder set try-1-browser-*.png covers all six) | pass | texts check `bad: []` at all six; copies try-2-verify-browser-844-mid.png, try-2-verify-browser-891-full-open-lit.png |
| T-215 entry from the Locker and the Result card faces | same run | pass | try-2-verify-browser.log: `Locker: LANTERN BOOK opens the book, BACK comes back: ["book","locker"]`; Result `inBook ["book","moment.firstWin"]`, `back: ["game_over",true]`; `no page errors: []` |
| T-215 npm run build | `npx vite build --outDir <scratch dir> --emptyOutDir` (not dist/) | pass | harness/evidence/T-215/try-2-verify-build.log: `built in 4.09s`, exit 0 |
| A-63 (part, this WP's check only) | rows above | pass | closes in T-216 |
