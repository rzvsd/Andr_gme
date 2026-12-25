# T-361: what changed after round 1

| Finding | Change | Test |
|---|---|---|
| 1 double tap | `Game.isEcho`: for `ECHO_MS` (350) after a switch a touch within 56 design px of the tap that caused it is dropped; not on BACK, not in or out of a match | `gameCore`: "drops the second tap of a double tap"; filmed: name twice stays on DOT, HOME twice stays on Home |
| 2 "+10 FOR EACH NEW FLAME" | "+10 PER NEW FLAME" | `scripts/film/audit.cjs` reads every text of all 70 preview pages at three sizes and lists those that leave their box; state `levels/flames` |
| 3 LOCKED key | `locked` in place of `disabled`, drawn through `kitPress` | `levels`: "answers a tap on LOCKED" |
| 4 hero over the arrow | name and arrows moved up, arrows at y 130 | `levels`: "leaves the arrows clear of a hero" |
| 5 windows and castle | they pick their level (`LevelsScene.sights`, `controlAt`) | `levels`: "picks the level of a round window and of the castle" |
| 6 half island | the last island is whole | `levels`: the same and "sails to the next island" |
| 7 touches while it sails | stops take none until the island is near its place | `levels`: "no stop of an island that still sails" |
| 8 blaster over the plan | a narrower plan, two rivals closer | state `levels/two` |
| 9 REDUCE FLASHING, another island | the 150 ms cross-fade; the bar stands | `levels`: "with REDUCE FLASHING fades to another island" |
| 10 lit tab ahead of its page | no wait for a travel that has a `region` | |
| code 1, unused `backButton` | removed with `iconPill` and `BACK_RECT` | `kitTouch`: "writes on BACK where it leads" uses the bar |

PLAY on the map closes its circle on the key; the brief says so now.
