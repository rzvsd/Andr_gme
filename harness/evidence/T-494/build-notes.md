# T-494: chapters 5 and 6, build notes (the builder's own, not a verifier's report)

**Built**
- Chapter 5, Thunder Arcade (41-50): Zip is the rival, Crash the boss. Crash warns 0.9 s, then flips in turn the light, the
  bridges, and how shots fly (`src/tower/bossTricks.js`, numbers in TRICKS, `towerWorld.js`). Zip joins at 50.
- Chapter 6, Upside-Down Garden (51-60): Mochi is the rival, Thorn the boss. Flower eyes stare, then shoot a seed; a flash or a
  shot shuts them. Mochi joins at 60 as a new hero with a power of her own, SPORE CAPS.
- After the first win of 59: Dot and Mochi talk (`StoryTalkScene.js`), Glim hides and is blue for one second.
- Memory cards 50 and 60, a line after each level, Glim's clues, films 5 and 6 (Blender, 6 s), story page with three pages.
- Links: LINK_RULES 10. Links of rules 9 and 8 keep the rival and the map they had.

**Automatic matches** (`check-lessons.mjs`, before the join with the team branch; the join changes no strength)
| Levels | stands still | bouncer | moving child |
|---|---|---|---|
| 41-49 | never above the limit of 50% | within limits | 75-100% |
| 51-59 | never above the limit of 50% | within limits | 100% |
| 50 Crash | 0 of 12 | 0 of 12 | 7 of 12 |
| 60 Thorn | 0 of 12 | 0 of 12 | 7 of 12 |

**With the relics a player wears by then** (3 seeds): 41-49 child 100%, 51-59 child 100%, Crash 2 of 3, Thorn 2 of 3; standing still wins only 1 of 3 on 43.

**Relics 5 and 6:** Power Cartridge (POWER fills 35% faster on the move), Root Seed (a lost heart grows back once a round after 9 s on the move without a hit).

**Found on the way:** Mochi's power did nothing in a match (it looked for a floor at the wrong height); film 5 was rendered with a frozen screen. Both fixed.

**Not checked:** a real phone, the sound by ear, a person's play. Levels 51-59 may be easy: the automatic child wins them all.
