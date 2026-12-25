# Stream L (T-371..T-373): builder notes. One map per island, easier robots, champions at the top

Owner, 2026-12-25: "each map has up to 10 levels ... The ai fighter should be a bit just a bit easier. But last level the
strongest one (sometime one fighter sometimes two). In order to win that u need to keep improvize ur fighter".
Branch `claude/project-thread-krrxq8`, from the plan commit 0410391. `LEVEL_RULES` 2 → 3: level links sent before open
the new level of the same number (planned in the PRD). The verifier's verdict goes in `report.md`.

## What changed
| File | Change |
|---|---|
| `src/config/levels.js` | Island k (chapter k) is fought on map k: TOWER, DEPOT, SPIRE, then made maps m3, m4 ... Level 1 of an island is NEW MAP, level 10 the champion. Middle kinds: NEW BLASTERS once, STRONGER ROBOT 3 times, MORE BLASTERS and TWO ROBOTS twice each (no "back to an old map" any more). Robots on levels 1-9: 0.8 power under the curve (`EASIER`), STRONGER ROBOT +0.5 (was +0.8). Champion level: `champion: { island, count }` (PRD contract); one champion on odd islands, 6 hearts +1 every 4 islands; two on even islands, 4 + 3 hearts, growing in turns; power = curve + 0.5. A champion eases once after losses (power only, never hearts). |
| `src/tower/botRanks.js` | `POWER_MIN` -1 and a NOVICE row under ROOKIE: slower to shoot, misses more, loses the player for longer. |
| `src/ui/levelGlyphs.js` | The two "back" kinds are gone. |
| `tests/islands.test.js` (new), `tests/levels.test.js`, the level-ladder part of `tests/progress.test.js` | A-370 checks for islands 1 to 1000; champion texts; LEVEL_RULES 3 guard and link codes `2.3.`. |

The island map screen keeps its look: the ticket already names the island's map on every level. A map name as the island
title ran into the castle on long made names (MIDNIGHT WINDMILL), so it was not kept.

## How it was measured
`sim/` runs whole matches (first to 3) on the real world code without drawing: `match.mjs` (one match), `run.mjs`
(levels), `champ.mjs` (champions), `kits.mjs` (upgrades from today's coins and prices), `sum.py` / `csum.py`. The player
is the robot's own brain (`world.autoInput`) with a fixed skill: one rank under the T-330 curve (`curve(n) - 1`), a
player who keeps up with the ladder a bit behind it. It presses POWER when its ring is full and a robot is near.
Raw lines: `raw/` (local). Run: `npx vite-node sim/run.mjs -- '{"levels":[1,2],"seeds":6,"offset":-1}'`.
"Before" ran the same scripts in a worktree of 0410391.

## A-370 (tests)
`tests/islands.test.js`: islands 1 to 1000 each have one map (1000 different maps), NEW MAP first, champion last
(`champion` set, 1 on odd islands, 2 on even), every kind on every island, no kind twice in a row; the champion has more
power than every robot of its island and more hearts in all than the player.

## A-371 (automatic matches, `levels-1-9.txt`)
Levels 1-9 of islands 1, 2, 3, 5, 8, 10, 15, 20, 30, 50; 6 matches each, 540 matches before and after, same seeds:
first-try wins **66% → 78%** (+12 points). Island by island the noise is large (one map decides a lot): island 10 went
83% → 56%, island 15 41% → 83%.

## A-372 (`champions.txt`): island 1 meets it; islands 2, 5, 10, 50 wait for stream C's endless upgrades
30 matches each. "Arrive" = the upgrades bought before the island; "after" = plus the coins of its levels 1-9 (`kits.mjs`).

| Island | Champions | Arrive | After | Arrive, after 1 loss (ease) |
|---|---|---|---|---|
| 1 | 1, 6 hearts | 2 / 30 (7%) | 28 / 30 (93%) | |
| 2 | 2, 4 + 3 hearts | 4 / 30 (13%) | 10 / 30 (33%) | 4 / 30 (13%) |
| 5 | 1, 7 hearts | 16 / 30 | 16 / 30 | |
| 10 | 2, 5 + 4 hearts | 0 / 30 | 0 / 30 | |
| 50 | 2, 10 + 9 hearts | 0 / 30 | 0 / 30 | |

Hearts decide almost everything: on island 1 the one extra heart today's coins buy turns 7% into 93%. With today's tracks
island 2 adds only one SPEED, POWER and CHARGE step (13% → 33%), and from island 3 every track is full, so arrive and
after are the same kit. The champion curve grows without end on purpose; the endless tracks of stream C must give about
one heart's worth per island's coins (told to that thread). T-399 re-runs this table with C's real coins and tracks.
Two steps of ease let island 2 be won 18 / 30 without upgrades, so a champion eases once (`CHAMPION_EASE` 1).

## Checks run by the builder
- `npm test`: 44 files, 1797 tests pass. `npm run build` passes (after `npm ci`: the container's install had lost
  `@capacitor/app`). `npm run lint:design`: 0 findings.
- Browser, 844x390, `npm run dev`: LEVELS on islands 1, 2, 3, 5, 18 and level 10 / 20 matches from LEVELS, no page errors
  (`harness/evidence/T-373/levels-*-844.png`, `match-level-*-844.png`, local). Level 20 opens on DEPOT with
  "2 CHAMPIONS · 4 + 3 HEARTS" and two robots.

## Not checked
- A person's play and a phone. Numbers are automatic matches.
- Champion looks and entrance (stream B), coins and endless upgrades (stream C).
