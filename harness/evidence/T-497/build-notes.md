# T-497: levels 101 to 110 and the true ending, build notes (the builder's own, not a verifier's report)

**Built**
- Ten memories (src/story/memories.js), each with its own rule: 101 star hunt in full light, 102 light four lamps, 103 outlast the
  lamps, 104 four knockouts against two, 105 one lamp that stays, 106 his reflection, 107 catch the smile, 108 one button SMILE (no
  match), 109 climb before the dark, 110 six lamps at once.
- The figures in them are faded heroes of long ago, never copies and never the heroes of today.
- After 110: the key turns the other way (three presses), the true ending film, card 110, Hush joins, Glim is back on Home.
- Hush: forms FREE and NOBODY'S LAMP, power LIGHTS OUT (only his smile stays; no shot finds him, rivals cannot shoot). Hidden
  everywhere until 110 is won; never a prize, never bought.
- LINK_RULES 13; a link sent before opens the level it was made for.

**Automatic matches** (`check-lessons.mjs`)
| Level | stands still | bouncer | moving child |
|---|---|---|---|
| 100 Hush, again | 0 of 6 | 0 of 6 | 3 of 6 |
| 101, 103, 105, 106, 109, 110 | 0 of 4 | 0 or 1 of 4 | 4 of 4 |
| 102 | 0 of 4 | 0 of 4 | 2 of 4 |
| 104 | 0 of 8 | 0 of 8 | 7 of 8 |
| 107 | 0 of 4 | 0 of 4 | 3 of 4 |

**Found on the way, fixed:** 104 was far too hard (the child won 1 of 14); Hush lost his line and tip at level 100 when he became a
hero; his power left him in plain sight; his light was too close to Gulp's.

**Not checked:** a real phone, the sound by ear, a person's play. The maps have no look of their own from before the blackout; only
101 is lit.
