# LIGHTS OUT! hero mockups (not merged, not in the game)

Forms 1 (Baby) and 4 (Cosmic) of Gulp, Nap and Dot from branch `codex` (docs/lights-out), drawn with the game's own
renderer. Defs: `src/hero/dots/lightsout/`. Bake: `node scripts/bake-dots.mjs gulp1 gulp4 nap1 nap4 dot1 dot4`.

- Big view: `npm run dev`, open `/harness/evidence/LO-mock/lab.html?ids=gulp,gulp1,gulp4` (`&dark=1` for the dark look).
- Real match: `/?fighters=gulp1,nap1` on the dev server, then `__game.switchScene("versus", { level: 3 })`.
- Clips: `labclip.mjs`, `matchclip.mjs` (Playwright, frame-stepped), page: https://claude.ai/artifact/1GusNqmDFSbW7axR7N2d8P
