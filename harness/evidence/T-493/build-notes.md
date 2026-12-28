# T-493 build notes: steps 1 to 3 of the story spine

Builder's notes (report.md is the verifier's). Plan: https://claude.ai/artifact/3Kii6pf28v1qE36RSPmSEa, "Build order" 1-3.

## What changed
- Step 1, chapters 1-4 make sense: `src/story/team.js` (a hero of the team is never the enemy: a dark copy stands there),
  the rivals' own reasons (storyWords.js), Bite joins at 30 (forms bite1 and bite4, power BIG BITE), coins are Light
  (`src/config/moneyWord.js`, same numbers, same save key), Glim runs the Workshop and grows with each chapter.
- Step 2, relics: `src/story/relics.js` (which, slots 20/40/60, choice, links), `src/tower/relicPowers.js` (the match).
  Dream Jar (20): an empty clip leaves a copy that rivals chase for 2.4 s, fills in 11 s. Brass Latch (30): eats one shot a
  round. Ember Heart (40): one heart more; the first hit on a player who stands takes it along.
- Step 3, Cosmic: ready one chapter after the hero joined (Dot and Gulp 20, Nap 30, Bite 40, Clunk 50), opened on the form
  screen for Light (300, +60 a chapter). Saves that had it keep it.
- Challenge links: relics are an optional last part ("rjlh"); older links read as before.

## Found on the way
- All three relics first helped a player who stands and taps (levels 41-49, up to 8 of 9 wins). Now they need movement.
- Level 47 (NEON ARCADE) is won by a hopper about 3 times in 5 without any relic: older than this work, still open.

## Checks
- Pictures looked at, 844x390: levels 11, 13, 21, 31, 41, card 30, hall, Workshop of chapters 1-4, relics page, all three
  relics' icons, form screen before / during / after GO COSMIC, results of 20 and 40.
- Page to try it: `page/` (`npx vite build -c harness/evidence/T-493/page/vite.page.config.js`, sends no play counts).
