# T-421: shot damage and kept weapons

## Try 1
- Every weapon the ladder has shown is kept. The one in use fills up with each clip (`armoury.js`, `towerWorld.js`); this
  replaces the level's `hand` of T-420. Map finds can still be picked up over it.
- Levels cost 200 x level coins and add 0.25 hearts to every hit of the player, the superpower's too. A robot's hit and the
  SNARE take 1. A new weapon starts at 3 / 4 of the best one's levels.
- UPGRADES has a weapon key beside PLAY that opens the nine weapons. The hint LEVELS GIVE MORE COINS made room for it.
- A challenge link ends with the weapon ("0000.twin3"); links without one read as before.
- The model player buys weapon levels too; robots' hearts grow by 0.6 of the gain.

### Automatic matches (fixed player, power -2, newest weapon at the model's level)
- `m2-a.txt`, `m2-b.txt` (20 each): levels 1-9 of islands 1-5 20 / 20. Two champions were a wall there: level 20 5 / 20, level 100 2 / 20.
- `pair-*.txt`, after PAIR_POWER 0.6: level 20 21 / 30, 40 30 / 30, 60 30 / 30, 80 30 / 30, 100 9 / 30, 160 11 / 20, 200 18 / 20.
- `noarm.txt`, before PAIR_POWER, weapon never upgraded: level 50 2 / 20 against 18 / 20 with it. The upgrade is felt.

### In the browser (`stills.mjs`, 844x390, no page errors)
Level 27 with TWIN level 3: one hit takes a robot from 5 to 3.5 hearts; the clip gives TWIN its 3 shots back.

### Limits
Level 100 stays hard for the weak player. Not played by hand or on a phone.
