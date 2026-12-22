# T-202 try 1: builder notes

Baseline before the change: RED. `motion.js` and `rigState.js` did not exist (`try-0-baseline.log`).

Files: `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js`, new cases in `tests/versusHeroLayer.test.js`.

Checks
- `npm test`: 310 passed (`try-1-test.log`). `npm run build`: passed (`try-1-build.log`). The repo has no lint script.
- Mutations: 8 wrong versions of the code, each one fails at least one test (`try-1-mutations.log`).
- Renders: moments, ko, win, quirk, plus dark, reduced flashing and match size. They come from `sheet.html`.

Known limits
- The drawn stretch is cut where the pose would leave the hit box + 4 px. Taper shows 1.135, not 1.20.
- Lug is 0.7 px too wide on each side in a hit lean. The test allows 1 px.
- `step` makes no objects or arrays. The engine still makes about 170 bytes of temporary numbers per step.
- Bonkle's `tapGlass` quirk is small on screen.
- The smoke uses the trail beads, so some puffs have the team colour.
