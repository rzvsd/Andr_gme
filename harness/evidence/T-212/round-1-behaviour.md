# T-212 round 1, behaviour review

Result: pass. Score 4.8 / 5. 0 blockers, 0 majors, 3 minors.

`harness/research/` does not exist, so there is no audit list to walk. I walked the flows that read or write the save.

## Checks
| Check | Result |
|---|---|
| `npx vitest run tests/progress.test.js` | 110 of 110 pass |
| `npm test` | 23 files, 441 tests pass |
| `npm run build` | pass, chunk size warning only |
| Version 1 save (70 stars, 12 wins, rank index 3, one secret) opened in the browser | 14 cards, none new, no dates, backup written, Home draws |
| Secret found, then the match is left for Home | card and date are saved; the id waits in `newCards` |
| Next match, second secret, 3-0 win, Result screen | 5 ids once: both secrets, the full map card, flawless, rank 5; `newCards` is empty after it |
| Daily Duel lost | `daily.duels1` only; the match counts on the Daily map |
| Locker after it | opens, 20 cards, no repeats |
| Console | no errors |
| Failed save on a secret | no crash; the old save stays; finding it again gives the card |
| Failed backup of a version 1 save | the version 1 save stays; the next save works and gives the cards |
| Corrupt JSON, junk fields | new save with the two free cards |
| Equip, tip and open day between secret and result | `newCards` is kept |

The browser run used the real scenes. Secrets and the match end were triggered from the page, not played by hand.

## Findings
1. **minor**, `src/config/progress.js:218`. A version 2 save written by the T-207 build has `cards: []` and no `newCards`.
   It is not back-filled, so the next match result gives all its old cards as new, dated that day. Probe: 60 stars, 12 wins
   gave 12 ids after one match, although the rule was "back-fill is not new". Only test builds of this branch have such
   saves. Fix: back-fill the cards when `raw.newCards` is not an array, not only when the version is under 2.
2. **minor**, `src/config/progress.js:408`. `summary.cards` passes ids that are not in the card table. Probe: a save with
   `newCards: ["x.y"]` gave `x.y` in the summary. `cardDef` returns null for it, so T-214 could crash on a save from a
   newer build. Fix: `const cards = state.newCards.filter(cardDef);`. Keep unknown ids in `state.cards`.
3. **minor, handoff** (file not owned, older than this task), `src/scenes/TowerScene.js:331`. The result of `saveProgress`
   cannot show a failure, so after a failed save the Result screen still gets stars, unlocks and now card ids. The next
   match gives the same cards as new again. Fix, in a later WP that owns the files: let `saveProgress` report a failed
   write, and show "NOT SAVED" on the Result screen in `src/scenes/GameOverScene.js` (T-214).
