# T-454: private test page with a map picker and clips

## Try 1 (2026-12-26)

Page (opens only for the owner): https://claude.ai/artifact/8gitGMPmABvnXBCc46i8tD
Made with `npx vite build -c harness/evidence/T-454/page/vite.page.config.js`, then the pictures and clips beside it.

| Check | Result |
|---|---|
| Every map starts | 19 of 19 cards (TOWER, w1..w10, and w11, w12, w14, w16, w18, w20, w22, w24) open their own map, 844x390, headless Chromium |
| Way back | PAUSE, then ALL MAPS, from each of the 19; from Home too |
| Normal game, new player | Home opens; START AS A NEW PLAYER leaves only a fresh save |
| Requests | only the page's own files; the address of the count server is not in the page's code |
| Errors | none on the page, no file missing |
| Upright phone, 390x844 | the picker fits; matches were not tried upright |

Clips (real matches of an automatic player, no sound): `fight.mp4`, level 3, 13 s, and `islands.mp4`, levels 13 to 103, 40 s;
above main_2 (fd94358), below this branch.

Found on the way and fixed in the game: ROUND 1 stood behind PAUSED when one paused in the first second; the second row of
buttons in the pause had no plate, so the painted map ran through its words.

Tests: 2068 of 2068, build passes, `lint:design` 0. Not checked here: a real phone (A-454), sound by ear.
