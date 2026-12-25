# T-399 tuning: champion strength and coin pay together (A-372)

Runner: `sim/` (copy of stream L's `harness/evidence/T-371/sim`; `kits.mjs` now reads the model player from the game,
`src/config/championGate.js` `modelSteps`, so the gate and the matches use the same kits; `champ.mjs` plays the champion
as the gate gives it to a hero with those steps). Player skill as stream L: the robot curve minus 1. Hero: Dot.

## What was wrong (before, join without tuning: `runs/base-*.log`)
| island | without the island's upgrades | with them |
|---|---|---|
| 1 | 5 / 100 | 49 / 100 |
| 2 | 5 / 100 | 72 / 100 |
| 5 | 75 / 100 | 80 / 100 |
| 10 | 22 / 100 | 18 / 100 |
| 50 | 75 / 100 | 97 / 100 |

Two causes:
1. From island 5 on, one island's coins bought one or two steps that change almost nothing, and on island 30 they bought
   nothing at all: prices rose with the square of the step (60 + 80s + 20s²) while island pay rises in a straight line.
2. Hearts decide a champion match almost alone, within a heart or two (`runs/s*.log`: island 50, two champions with 6
   hearts each won 40 / 40, with 8 each 1 / 40). So no number of champion hearts tells two kits that are nearly the same.

## What changed
- Prices after the first steps rise in a straight line: 120 + 60 x step (300, 360, 420 ...); hearts stay 800 x step.
  One island's coins now buy at least 2 steps on every island from 1 to 1000 (test `tests/championGate.test.js`).
- Champion hearts follow the hit points of the player the economy expects after the island's levels (`modelSteps`): one
  champion has those and one more every 5 islands (the first champion one more), two have 3 fewer each. The first
  champion fights at the robots' own power (0.5 more: 43 / 100 with upgrades; at the curve: 69 / 100).
- The gate (`src/config/championGate.js`): a hero that has spent less than half of what its island's coins buy meets
  its champion with 3 more hearts (one champion) or 2 more each (two). Coins spent are counted, not steps, so a hero that
  saved for HEARTS counts as much as one with many cheap steps. The ticket says UPGRADE in place of the map then. A
  challenge link meets the champion as the upgrades in the link do, so both players get the same match.
- LEVEL_RULES stays 3: rules 3 came with stream L (PR 18), which is not public, so no shared link changes.

## Result (`runs/a372-summary.txt`, 100 matches each, seeds 1 + 7919k)
| island | champions, hearts with / without | without the island's upgrades | with them | A-372 |
|---|---|---|---|---|
| 1 | 1, 6 / 9 | 0 / 100 | 65 / 100 (seeds from 5: 69 / 100) | pass |
| 2 | 2, 3+3 / 5+5 | 0 / 100 | 98 / 100 | pass |
| 5 | 1, 7 / 10 | 3 / 100 | 68 / 100 | pass |
| 10 | 2, 3+3 / 5+5 | 0 / 100 | 93 / 100 | pass |
| 50 | 2, 6+6 / 8+8 | 3 / 100 | 99 / 100 | pass |

The rest of the ladder with the island's upgrades (`runs/ladder-summary.txt`, `runs/extra-summary.txt`, 40 matches):
islands 3, 4, 6, 7, 8, 9, 11, 12, 13, 15, 17, 19, 21, 23, 25, 30, 40, 100 are won 17 to 40 times in 40 (island 9 the
hardest, 17 / 40; island 21, 20 / 40). Without the upgrades islands 3, 15, 30, 100: 0 / 40.

## Limits
- The automatic player is the robot's brain, not a child. Real win rates will spread more than these.
- Two champions are easier with upgrades (93-99%) than one (65-68%): with 2 fewer hearts each the pair on island 10 was won
  46 / 100, under the window.
- The model player buys the cheapest step first, so it has few hearts (1 until island 13). A player who buys hearts meets
  the same champion and wins more often.

## After review round 1 (`round-1-review.md`: M1, M2)
- The gate now looks at coins in hand: a player holding at least the coins of the island's levels 1-9 meets the champion
  with more hearts. Before, it counted only what the hero in use had ever spent, so a player who upgraded a second hero
  or played a beaten champion stayed held back for good. A challenge link carries the gate ("1s" for ease 1), so the
  friend meets the same champion. In the automatic matches "without the island's upgrades" means holding those coins.
- More hearts when held back: at least 3 (one champion) or 2 each (two), and 45% of its hearts far up the ladder
  (`SHORT_SHARE`): with 3 more, island 25 was still won 10 / 30 and island 75 13 / 30.
- A lone champion's hearts over the player's grow by one every 5 islands up to island 13, then one every 13 (before: one
  every 5 for ever, and island 51 was won 0 / 30 with the island's upgrades).
- Islands 1, 2, 5, 10 have the same champions as in the table above. Island 50 held back: 9+9 hearts, 0 / 100.

`runs/round1-fix-summary.txt` (30 matches; rows with 14, 18, 23, 29, 48 hearts held back are from the 30% share, replaced):
| island | with the island's upgrades | held back (45%) |
|---|---|---|
| 25 | 11 hearts, 30 / 30 | 16 hearts, 1 / 30 |
| 51 | 14 hearts, 25 / 30 | 20 hearts, 0 / 30 |
| 75 | 18 hearts, 30 / 30 | 26 hearts, 2 / 30 |
| 101 | 22 hearts, 30 / 30 | 32 hearts, 0 / 30 |
| 201 | 37 hearts, 19 / 30 | 54 hearts, 0 / 30 |
