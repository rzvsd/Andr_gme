# T-207 builder notes, try 1 (2026-12-19)

The save is now version 2 with creature ids. The roster, the earn rules and the bot pick are in `src/hero/roster.js`.

## What changed
- `src/hero/roster.js` (new, pure): `ROSTER` (8 entries, one earn rule each), `kindled(state)`, `creatureId(id)` (old
  hero id to creature id), `pickBotCreature(rank, playerId, random)`. The starters come from `creatures.js`, so their earn
  rule has one source. Tuft, Dottle, Poff and Glint have a rule but no def yet (`ready: false`). They are never a bot and
  never shown as new until T-210 adds the def.
- `src/config/progress.js`: ids mapped on every load; `progress_v1_backup` written once before the first v2 write; the new
  fields; `FREE`, `ROAD` and `DAILY_HEROES` changed; `recordMatch` counts. Bad numbers and lists in a save become 0 or empty.
- `src/theme/playerRoster.js`: the two saved picks are mapped. The sheet keys stay the old ids, because
  `tests/versusHeroLayer.test.js` (T-202, then T-208) needs them.

## Choices
- Road: 22 is TOP HAT (was at 80), 65 is SKY (was at 96), 96 is CORAL (was at 40). All other slots and all items stay.
- A win counts for the equipped creature, so no scene change is needed for `heroWins`.
- `bestRank` is an index (0 to 5) like `botRank`. A v1 save starts with its present rank.
- "Ranks 1 and 2" of DDC 7.6 are ROOKIE and SCOUT (index 0 and 1).
- Any DEPOT secret kindles Tuft.
- `rounds` and `rank` rules are not written: no creature uses them, and `rounds` needs a counter that DDC 8.4 does not have.

## Checks
| Check | Result | Proof |
|---|---|---|
| Baseline | red: no `roster.js`; with only that file added, 30 of 58 cases fail on the old code | try-0-baseline.log |
| `npm test` | pass: 23 files, 310 tests | try-1-test.log |
| `npm run build` | pass | try-1-build.log |
| The v1 code and the v2 code take turns on one save | nothing lost; the backup is the v1 save byte for byte | try-1-old-and-new-build.log |
| Pace model | 12 stars at 10 minutes, 44 on day 1, 135 by day 7; new creatures on day 1, 1, 2, 3, 5, 7 | progress.test.js |
| Browser, a v1 save with Chonk | 0 page errors, with and without the handoff edits | try-1-run-*.log, sheet-plain-vs-handoff.png |
| Lint | this repo has no linter | package.json |

## Open: the handoff edits must land with this change
Without them every fighter is drawn and named PUDD, because `getHeroDef` does not know the new ids (left column of the
sheet). The edits are small and are in `handoff.vite.mjs`, which serves the game with them in memory (right column).
