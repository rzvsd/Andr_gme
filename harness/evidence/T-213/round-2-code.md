# T-213 round 2, code review

Result: PASS. 0 blockers, 0 majors, 5 minors (1 is a handoff).

How it was checked: read `src/ui/lanternCard.js` and the diff of `tests/menuLayout.test.js` against DDC 7.7 and the WP row.
Own runs: the owned test file (41 of 41, 3.2 s, slowest case 0.54 s), the full suite (621 of 621), a production build
(passes; no scene imports the card yet, so it does not bundle it). Own Node script over the real rigs, kept in the
scratchpad. No own browser run in this round: the pixel results are in the rubric and behaviour files. Creature colours
were not judged.

## Round 1 findings
| Round 1 | Now |
|---|---|
| 1, major: Taper's live win leaves the opened card | Fixed. 900 ticks (the win, then idle), reduceFlashing off and on, 264 px: Taper stays 6 px inside the gold edge, the others 21 px or more |
| 2, major: Taper's flame over the edge on prop cards | Fixed. 4 creatures, 6 caps, 12 props, 5 card views: always inside, the closest is 0.9 px at 48 px |
| 3, minor: bio and tint of Bonkle on a card that is not ready | Fixed for the save state. One way is left, finding 1 |
| 4, minor: one spark of Fizz is cut | Not changed, as advised |
| 5, minor: no test for a card that is not ready | Fixed, a case was added. The two majors have tests over the real geometry |

## Findings
1. **minor.** `src/ui/lanternCard.js:291` (`cardRows`) with the `lit` option of `drawCard` at `:325`. `lit: true` on a card
   with `ready: false` still gives the bio of Bonkle. Proved: `cardsEarned` lists `creature.tuft` after one DEPOT secret,
   and `drawCard(..., { turn: 1, lit: true })` then prints TUFT, "LIKES: thunderstorms". The option is made for the card
   moment of T-214, which can land before T-210 adds the defs.
   Fix: `if (creature) { if (card.ready) groups.push(...); }`. Or T-214 skips cards with `ready: false`.
2. **minor.** `src/ui/lanternCard.js:311` and `:313` (`cardBox`). The room for the picture depends on the title rows and on
   the count, so the same picture is made in more than one size. By the script, the moment, road, daily and secret cards at
   88 px need 22 stills with a mid save and 20 with a fresh one; with one size they need 18 and 15. The limit is 24, so
   nothing is made again now, but it is close. Fix: the two fixes of rubric findings 1 and 2 also solve this.
3. **minor, handoff.** `src/ui/lanternCard.js:156` (`STILL_UNITS`). The 2.1 and 2.8 and the 0.1 at `:437` are copies of
   `STILL_BOX`, which is private in `src/scenes/versus/versusHeroLayer.js:42`. The test writes 2.8 and 0.1 a third time,
   so a change there would move the pictures and no test would fail.
   Exact edit for the owner of that file: `export const STILL_BOX = Object.freeze({ w: 2.1, h: 2.8, floor: 0.1 });`, then
   import it in the card and in the test.
4. **minor.** `tests/menuLayout.test.js`, the case "keeps the still of %s inside the gold edge". It uses only the default
   cap. All caps fit today (own script). A taller cap later would not be caught. Fix: add the tallest cap to the case.
5. **minor.** `harness/evidence/T-213/` has 17 pictures; the limit is about 15. Fix: remove the try 1 pictures that try 2
   shows again (`try-1-verify-extra-891-kinds-lit.png`, `try-1-verify-extra-891-kinds-unlit.png`).

## Checked and fine
- Owned files only: `src/ui/lanternCard.js`, `tests/menuLayout.test.js` and the evidence folder. No hot spot touched. The
  options of `drawCard` have defaults, except `px`, which every caller must give. The project has no lint script.
- Cache: LRU order, 24 stills and 24 MB, `close()` on evict and on `clear()`. A null is not kept. An error is logged once
  and stops new stills until `clear()`.
- The prop leaves the scene and is freed also when the still throws. `save` and `restore` are in pairs.
- `isCardLit` follows `kindled`; finish, progress and hints come from `cards.js`, with no second rule table.
- GLOW light: 4 s, alpha change 0.126 by the numbers, at rest with reduceFlashing, only on the opened card.
- Evidence text: no user name, home path or local network address found.

Note for T-214 and T-215: the detail side needs a second still at the middle of the turn. Its time on a phone is not
measured, so measure it there.
