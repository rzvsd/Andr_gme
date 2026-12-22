# T-212 builder notes, try 1

Baseline: red (`try-0-baseline.log`). After: 110 cases in `tests/progress.test.js` pass, full suite and build pass
(`try-1-progress-test.log`, `try-1-test.log`, `try-1-build.log`). The project has no lint script.

## What is there
- `src/hero/lantern/cards.js`: 48 cards (`try-1-cards.txt`), `cardsEarned`, `cardFinish`, `cardProgress`, `cardHints`, `cardDef`.
- `recordMatch(...).summary.cards`: new card ids from the result, the road and the secrets found in the match.
- `foundEgg(...)` still returns a state (TowerScene saves it). The new ids are in its `newCards`. The next match result
  shows them and empties the list, so a secret found in a match is on that match's Result screen.

## Decisions the direction doc leaves open
1. Full family card: only for a family with 2 or more creatures in the roster. With one creature, the first win would
   give Fizz, his card and a GLOW card at once. So the table has none today; the rule is tested with a changed roster.
2. Glow-up card: earned at 10 wins with that creature, when the glow-up opens. Not at the Locker switch.
3. Every cosmetic road step is in one card. Groups of two: CAP STAND, FRESH PAINT, FEZ NIGHT, FULL BUCKET, ROAD END.
4. Bonkle's and Lug's cards are there from the start and are never new.
5. A card of a creature without a def waits, like its unlock. `cardsEarned` still lists it, as `kindled` does.
6. Hints need matches per map. Version 2 had no such count, so `mapMatches` is new.
7. Titles are 14 characters or less, for an 88 px card.

## Browser check (port 5188, 844x390)
A v1 save with 70 stars loaded with 14 cards and its backup. A secret plus a flawless win gave three new ids once.
No console errors. The modules were called from the page; no full match was played.
