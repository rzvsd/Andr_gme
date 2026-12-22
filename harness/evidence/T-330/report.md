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

## Independent review, 2026-12-22
Four reviewers (rules, engine, saves, screens), and four more who checked their findings. 22 findings, all confirmed, no
blocker. The numbers in "Measured" above are from before these fixes, except where this part gives new ones.

| Finding | Now |
|---|---|
| Losing did not make levels 1, 4, 6, 9 and 12 easier: their rivals had no skill left to lose | They lose hits then: down to 3, or 1 each for two rivals |
| The second of two robots ran left and right for ever when the place beside the player was over a hole | It comes to the player: 264 runs with one robot out, all over in 22 s or less |
| From about level 92 one of two robots shot less and less, from level 207 never | Only a shot that leaves takes the turn: 24 and 24 shots in 30 s on levels 207 and 604 |
| BOUNCER, TWIN, PUNCH, LANCE, POPPER and FIREFLY went through a rival who stood inside the shooter | One hit at every distance from 0 to 1.5, with every weapon |
| POPPER came back from the top of a crate | It hops on: 28 of 28 landings |
| Three SNAREs on one place took 3 hits at once | They go off together and take 1 |
| A tap on LEVELS wrote an old copy of the save over the progress of another tab | Home reads the save again first |
| A player who came through a friend's link got a free duel from PLAY | Level 1 |
| NEXT LEVEL could go past the next level of the save | It never does, except on a phone that saves nothing |
| No level before 15 had a FLARE, but a goal of the day asks for one | FLARE comes with level 2 |
| "BACK TO ... · 6 WEAPONS" ran under the rival; the flames of level 3 lay under the new card | Both fit at 800x360 (`after-review-800.jpg`) |
| TO LEVEL n was missing after a drag; fast taps on > were lost; Enter on a turned-off button started a match; a drag during the glide jumped back | Fixed, the first two seen in the browser |
| Rival skill passed `POWER_MAX`, three MORE ARMS levels had no more arms, SHADOW as a map word hid the rival's name | Fixed |
| The guard number did not see rival skill or weapon marks | It holds both now |
| The privacy text did not name level links and results | It does |

Not changed: PLAY starts level 1 for every old save, also for a LEGEND player. It is the decision of the brief. A map chip
on Home brings the free duel back.

After the fixes: 886 tests pass, design lint 0, `build` and `build:site` pass. The robot beat a still player on 158 of 158
levels (1 to 110, and 48 up to 9990), at most 20 s. A player weaker than ROOKIE won 96% of the rounds of NEW MAP levels 1 to
12 after 3 losses, 21% without a loss.
