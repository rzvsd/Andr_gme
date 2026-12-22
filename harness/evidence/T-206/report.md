## Try 1

harness:verifier · 2026-12-20 21:33 · branch claude/festive-wiles-c20464 · HEAD 0a73488 · changed: src/audio/AudioManager.js src/audio/synthAudio.js src/hero/lantern/creatures.js src/hero/options/directions.js src/hero/options/optionMotion.js src/hero/options/page.js src/scenes/TowerScene.js src/tower/fighterView.js tests/audioMusic.test.js tests/menuLayout.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-206/ harness/evidence/T-213/ src/hero/lantern/voices.js src/hero/options/lanternOption.js src/ui/lanternCard.js (shared checkout: menuLayout.test.js, lanternCard.js and evidence/T-213 belong to T-213)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (full suite) | `vitest run --reporter=verbose` (what `npm test` runs) | pass | `try-1-verify-test.log`: `Tests 613 passed (613)`, 23 files |
| `npm test`: every preset has the same peak gain | case in `audioMusic.test.js` | pass | `try-1-verify-test.log` line 209. See note 1 |
| `npm test`: tell marks differ only in shape | cases in `versusHeroLayer.test.js` and `towerMaps.test.js`; match picture | pass | `try-1-verify-test.log` lines 298 and 588; `match-dark-*.png` |
| Dev page: no red readout for the four | headless Chrome, numbers on, lights on, large | pass | `try-1-verify-measures.json`: `"redReadouts": 0`; `dev-page-idle.png` |
| IoU matrix (idle, run phase 0.25) | same run | pass | `try-1-verify-measures.json`: highest idle 0.653, highest run 0.549 (both Bonkle and Lug; limit 0.70) |
| Renders of the eight moments, 40 px and large, dark and lit, with and without reduceFlashing | rendered again with a copy of `browser.mjs` that writes outside the repo | pass | `moments-*.png` (8 sheets): all 8 byte-identical to the new renders; `try-1-verify-browser.log`: `console errors: []` |
| `npm run build` | as written | pass | `try-1-verify-npm-build.log`: `built in 2.47s`, exit 0 |

Notes
1. The peak test adds up the envelope gains (0.4 each). It does not count the `boost` gain of the noise layers. In an
   offline audio context the 11 presets have sample peaks of 0.29 to 0.48 and a loudest 50 ms of -22.4 to -17.7 dB.
   Nobody has listened to them.
2. The handoff "finish Fizz's smoke ring" is not done. The builder says the fix is in `motion.js`, which T-206 does not
   own. It is not part of the check.
3. `check.mjs` was run too: `0 failed` (`try-1-verify-check.log`).
4. `try-1-verify-build.log` is a first build into a temp folder. Its folder path is redacted.
