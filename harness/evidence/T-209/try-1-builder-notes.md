# T-209 builder notes, try 1

Files: `src/scenes/LockerScene.js`, `src/hero/cosmetics.js`, `src/scenes/versus/versusHeroLayer.js` (helper field only),
`tests/menuLayout.test.js`.

| Part of the check | Result | Evidence |
|---|---|---|
| Baseline before the change | red: no pages, old colours in the swatches, HATS tab | `try-0-baseline.log` |
| 30 fake entries: 3 pages, 48 px targets, 8 px gaps, nothing over DONE | pass | `tests/menuLayout.test.js`, `try-1-browser-*-30-page-*.png` |
| Taps on the arrows at 891x411 and 844x390 | pass | the same test, `try-1-browser.log` |
| Paint delta E: 6 or more apart, 20 or more from the accent and team colours | pass; lowest 6.81 (default and mint) and 20.8 (mint and accent) | `tests/menuLayout.test.js` |
| Selection ring 3 : 1 against every paint | pass, 14 : 1 or more; also read from the pixels | test, `try-1-browser.log` |
| No text leaves its tile or touches another text | pass | `try-1-browser.log` |
| The new tests fail when the code is wrong | 6 of 6 changes found | `try-1-mutations.log` |
| Full suite and build | build pass; 12 failures, all in `tests/towerMaps.test.js`, which T-205 was editing at that moment | `try-1-checks.log` |

Choices
- The ring: the accent is as bright as the paints (1.00 to 1.27 : 1), so an accent ring cannot have 3 : 1 on its own. A
  2 px dark gap sits between the paint and the accent line. The gap has 14 : 1 or more to both.
- The arrows go round (last page to first page), so no arrow is ever dead. They show only with 13 or more creatures.
- A locked creature shows `LIGHT IT UP: <rule>` from the card table, and a count when the rule has more than one step.
- The order of the creatures is the order of `ROSTER`, so locked Taper is first for a new player.
- OWN COLOUR shows the body colour of the creature in use. On Bonkle and Lug it is near MINT (delta E 3.0), and on Fizz
  near LEMON (4.8). DDC 6.8 measures the paints against `#f4f1e2` only.
- "WEARS ITS OWN LOOK" is gone: every creature wears caps and paints.
- The hero lab reads the same palettes, so its old fighters now get the pale body colours too.
- 516 to 675 px in the bottom row is free for the glow-up switch (T-211) and the Lantern Book button (T-215).

Run the browser check: `npx vite --config harness/evidence/T-209/vite.mjs`, then
`node harness/evidence/T-209/browser.mjs`. Start the server again after a code change: it does not watch files.
