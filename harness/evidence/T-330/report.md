# T-330 The level ladder

Owner, 2026-12-22: each level changes something (new map, better arms, stronger adversary, more arms, two adversaries, an
old map with more of them), up to 100, 500 or 10000, "in an automated way". Brief: `harness/design/level-ladder.md`.

## What was built
- `src/config/levels.js`: level n from rules. `src/tower/mapMaker.js`: a map from a number.
- Four weapons: TWIN, PUNCH, LANCE, FIREFLY (`src/tower/levelArms.js`), and marks II to V for every weapon.
- Matches against two robots, hearts per fighter, a weapon in hand at the start of BETTER ARMS levels.
- LEVELS screen, LEVELS chip on Home, NEXT LEVEL on the result, flames for the best result, level links (version 2).

## Found and fixed on the way
| Problem | Fix |
|---|---|
| A robot went round for ever on some made maps: it broke off a jump over a hole when it saw the player, or jumped over a crate into the hole | The jump is never broken off; a jump over a crate comes down before the hole |
| A head at the top of a jump caught on a crate of the floor above, by 0.004 units | 0.05 margin in `movement.js` |
| A robot with PLUMB beside the player on the same floor did nothing | It shoots PLUMB empty and goes on with the BLASTER |
| Two fighters in the pit between two crates could not hit each other: a shot started past the other body | The first step of a shot starts at the shooter's middle |
| Starts on small made maps were 18 apart | At least 24, as on the hand-made SPIRE |

## Measured
All matches below run the real world code without drawing. "Win" is one round won by an automatic player who fights like
the robot, with the skill of the level's curve and 5 hits. It does not hide or trick, so a person can do better or worse.

| Check | Result |
|---|---|
| Maps m3 to m10009 | 10,007 maps, 0 failures, 10,007 different names; 2,991 more up to m300000, 0 failures |
| The robot against a player who stands still, levels 1 to 150 and 186 levels up to 10000 | wins 336 of 336; middle 10 s, longest 20 s |
| Two rivals with 5 hits each, player as good or two ranks better | 0 of 40 rounds in each of 4 set-ups, so they have 2 or 3 hits each |
| Two rivals with 3 / 2 hits each, player as good | 13% / 68% |
| Champion with 7 hits around level 100, player as good | about 1 round in 10; after 2 losses on that level (5 hits left) 29 of 36 |
| Levels 1 to 30, no losses, 4 rounds a level | new map 56%, better arms 50%, stronger rival 17%, more arms 25 to 33%, two rivals 50 to 75% |
| Levels 91 to 110 after 4 losses, 4 rounds a level | 63 to 100% for every kind of level |

## Seen in the browser (headless Chromium, real taps)
- `screens-891.jpg`: Home, LEVELS first, 100, 10000 and locked, the start of level 100.
- `run-level-6-844.jpg`: level 6 with two robots from LEVELS to the result; NEXT LEVEL opened level 7; the save held it.
- `links-800.jpg`: a level link and a version 1 link; both opened their duel and did not touch the friend's ladder.
- The automatic player moved the fighter in these runs, and the robots had 1 hit left, to get to the result fast.

## Not checked
- A phone: touch feel, frame rate with two robots, heat.
- A person's play. The numbers above are automatic matches.
