## Try 1
harness:verifier · 2026-12-20 21:20 · branch claude/festive-wiles-c20464 · HEAD 0a73488 · changed: M src/audio/AudioManager.js;M src/audio/synthAudio.js;M src/hero/lantern/creatures.js;M src/hero/options/directions.js;M src/hero/options/optionMotion.js;M src/hero/options/page.js;M src/scenes/TowerScene.js;M src/tower/fighterView.js;M tests/audioMusic.test.js;M tests/menuLayout.test.js;M tests/towerMaps.test.js;M tests/versusHeroLayer.test.js;?? src/hero/lantern/voices.js;?? src/hero/options/lanternOption.js;?? src/ui/lanternCard.js;

Owned by T-213: src/ui/lanternCard.js, tests/menuLayout.test.js. The other changed files are of T-206.
All files are in harness/evidence/T-213/.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test`, full suite | npm test | pass | try-1-verify-test.log: Test Files 23 passed (23), Tests 613 passed (613), exit 0 |
| `npm test`: card ratio 3 : 4 and the arch | vitest on tests/menuLayout.test.js (48, 88, 225, 264 px), and pixels of a drawn card in Chrome | pass | try-1-verify-menuLayout.log: Tests 33 passed (33); try-1-verify-extra.log: page shows in the arch corners, brass on the edge |
| `npm test`: text 11 px or more | same test file (all 48 cards, 3 saves, both sides), and measured text in Chrome | pass | try-1-verify-menuLayout.log; try-1-verify-browser.log: "n":1264,"bad":[] at 891x411 and at 844x390 |
| Renders of each kind and finish, earned and unlit | headless Chrome, own rerun of browser.mjs plus an own script for all 12 kind and finish pairs | pass | try-1-verify-extra-891-kinds-lit.png, -kinds-unlit.png, -open-daily.png; try-1-browser-*.png (rerun gives the same bytes for 6 of 7 at the same state; open-glow differs only in the phase of the moving light) |
| reduceFlashing on and off | 72 states (12 cards, lit and unlit, grid, opened front, opened detail) compared on a CPU canvas | pass | try-1-verify-extra3.log: "states":72,"moveWithReduce":0,"plainOnOff":0, all 6 opened GLOW states move when it is off. The FAIL in try-1-verify-extra2.log is the probe: Chrome moves a canvas that is read often to the CPU once (extra3, first line) |
| A critic checks the banned card parts | verifier looked at every render against DDC 7.7; word search in code and card texts | pass | try-1-verify-words.log: no hits. No energy or element icon, cost circle, attack or HP number, stat box, star, rarity mark, set number, holo rainbow or 5 : 7 shape seen. No separate critic file is in this folder; the reviewer signs that |
| Cache after opening 40 cards, 24 MB or less | Chrome, 264 px, both sides, 2 px per css px; counted by the cache and, apart from it, by live ImageBitmaps | pass | try-1-verify-browser.log: "opened":40,"mostStills":20,"mostMB":23.91; try-1-verify-extra.log: "peakMB":23.91,"aliveAfterClear":0 |
| `npm run build` | npm run build | pass | try-1-verify-build.log: built in 6.81s, exit 0. No scene imports lanternCard.js yet, so this build does not bundle it |

A-63 is not closed by this task: it closes in T-216.
Corrections to the table: the word search hits only `TYPE`, the font size token, in lanternCard.js; the 110 card texts have no hit.
BONKLE and LUG are lit from the start, so they have no unlit render; the unlit creature renders are TAPER and FIZZ.
The scripts of the try-1-verify-extra logs were in the scratchpad and are not kept. Cache and renders were read at 2 device px per css px, in software WebGL; not on a phone.

## Try 2
harness:verifier · 2026-12-20 21:58 · branch claude/festive-wiles-c20464 · HEAD 0a73488 · changed:  M src/audio/AudioManager.js; M src/audio/synthAudio.js; M src/hero/lantern/creatures.js; M src/hero/options/directions.js; M src/hero/options/optionMotion.js; M src/hero/options/page.js; M src/scenes/TowerScene.js; M src/tower/fighterView.js; M tests/audioMusic.test.js; M tests/menuLayout.test.js; M tests/towerMaps.test.js; M tests/versusHeroLayer.test.js;?? harness/evidence/T-206/;?? harness/evidence/T-213/;?? src/hero/lantern/voices.js;?? src/hero/options/lanternOption.js;?? src/ui/lanternCard.js;

Owned by T-213: src/ui/lanternCard.js, tests/menuLayout.test.js (both last saved 21:44, before every run below). The other changed files are of T-206.
All files are in harness/evidence/T-213/.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test`, full suite | npm test | pass | try-2-verify-test.log: Test Files 23 passed (23), Tests 621 passed (621), exit 0 |
| `npm test`: card ratio 3 : 4 and the arch | vitest on tests/menuLayout.test.js (48, 88, 225, 264 px), and pixels of a drawn card in Chrome | pass | try-2-verify-menuLayout.log: Tests 41 passed (41); try-2-verify-shape.log: 0 failed, brass at the border, page in the arch corners |
| `npm test`: text 11 px or more | same test file, and measured text in Chrome | pass | try-2-verify-menuLayout.log; try-2-verify-browser.log: "n":1264,"bad":[] at 891x411 and at 844x390 |
| Renders of each kind and finish, earned and unlit | headless Chrome: rerun of browser.mjs (0 failed) and an own script with Taper worn | pass | try-2-verify-extra-891-kinds-lit.png, -kinds-unlit.png, -open-finishes.png, try-2-verify-browser-891-open-unlit.png |
| reduceFlashing on and off | 72 states of 12 cards on a CPU copy, and the picture of both settings | pass | try-2-verify-extra.log: "states":72,"moveOn":0,"gridOnOff":0,"plainOnOff":0, all 6 opened GLOW states move when it is off; try-2-verify-browser.log: GLOW light "off":27,"on":0; try-2-verify-extra-891-open-glow-off-on.png |
| A critic checks the banned card parts | critic file round-2-rubric.md; own look at every render; word search | pass | round-2-rubric.md: "None seen"; try-2-verify-words.log: 48 cards, 110 strings, hits: [] |
| Cache after opening 40 cards, 24 MB or less | Chrome, 264 px, both sides, 2 px per css px; counted by the cache and, apart from it, by live bitmaps | pass | try-2-verify-browser.log: "opened":40,"mostStills":22,"mostMB":23.84; try-2-verify-extra.log: "peakMB":23.84,"aliveAfterClear":0 |
| `npm run build` | npm run build | pass | try-2-verify-build.log: built in 29.44s, exit 0. No scene imports lanternCard.js yet, so this build does not bundle it |

Round 1 majors, checked again: the live win of Taper, Bonkle, Lug and Fizz at 225 and 264 px, 75 samples each, has 0 pixels past the gold edge zone and 0 outside the card (try-2-verify-extra.log). Taper beside a prop stays inside the frame (kinds-lit, open-finishes).
try-2-verify-extra.log ends with "1 failed": that line is a fault of the probe. It compared a card corner with a page pixel at another place, and the page is a soft gradient (11,13,18 against 12,14,19). try-2-verify-shape.log compares the same pixels without and with the card, and passes.
In try-2-verify-words.log the only hit of the second list is the JavaScript word `catch`.
A-63 is not closed by this task: it closes in T-216.
BONKLE and LUG are lit from the start, so they have no unlit render. Cache and renders were read in software WebGL, not on a phone. The own scripts were in the scratchpad and are not kept.
