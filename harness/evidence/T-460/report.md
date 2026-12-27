# T-460: the first ten levels, rebuilt after the owner verdict

## Try 1

Owner verdict of 2026-12-26 (a fresh Fable 5.2 played the public game as a Google Play owner): "it looks like a 7 and
plays like a 3". Standing still and tapping SHOOT won levels 2 to 5; levels 1 to 5 were the same lit map; rounds of
5 to 10 s; a walkover, then a wall in the Daily Duel. Razvan chose "Yes, fix the start first".

### What changed
- **Robots play the clip** (`src/tower/towerWorld.js`, T-460 block at the top). While the rival has shots a robot keeps
  KEEP (6.5) units away, also in the dark when it only hunts; it jumps shots fired from far (FAR_SHOT, FAR_DODGE) and
  shots of a rival who has stood still for 0.9 s (STILL_DODGE); a still rival is locked on: no wait, no doubt; when the
  rival's clip is empty with 1.7 s of reload left it runs in to PRESS (2.2) and fires. The player's own auto brain
  (`autoInput`) does none of this. Behind a crate it still goes over (tests).
- **Island 1 is a tour** (`src/config/levels.js`, TOUR_KINDS, TOUR_MAPS): TOWER, TOWER, MOON HOP (w2) x2, NEON ARCADE
  (w10) x3, SPOOKY MANOR (w6) x2, champion on TOWER. Every map change is a NEW MAP level. Maps were chosen by automatic
  matches on all eleven (`sim/maps.mjs`): on ICE PEAK, SUNKEN SHIP and CAKE TOWN a still player still won.
- **Smoother climb on the tour**: robots 4 hearts from level 1 (one more than a still player's clip takes at once), climb
  at 0.38 of the usual step, STRONGER ROBOT half as much; two robots 3 + 2 hearts; MAP_HEARTS not on the tour; the
  champion has 6 hearts at power -2.8 and gives one heart back with its one ease. LEVEL_RULES 6 (old level links stop).
- **The dark is dark** (`src/worlds/stage.js` NIGHT_DIM 0.35): the night painting of every painted map is darker; the
  lips of the floors keep their glow. Stills: `stills/level-*.jpg`.
- **Teaching** (`TowerScene.js` LOST_TIPS): after a lost round, once each: keep moving / get close / run while empty.
- **Weapon under a button** shows through it as a ring in its colour (`drawHiddenPickups`).
- **Daily Duel**: its robot is at most 0.5 over the robot of the player's next level (`botPower`; map, hero, twist stay
  the day's, so two players' Dailies can differ in strength).

### Automatic matches (40 per level and style; `sim/scan.mjs`)
"still": never touches the stick, taps SHOOT 4 times a second. "mover": the robot brain at skill -2.5 with a 35% dodge,
no upgrades (a child who moves). Before = main_2 8e98295 (`before-tour.txt`), after = this branch (`after-tour.txt`).

| Level | Before: map | still | mover | round | After: map | still | mover | round |
|---|---|---|---|---|---|---|---|---|
| 1 | tower | 40/40 | 40/40 | 11 s | tower | 1/40 | 38/40 | 20 s |
| 2 | tower | 40/40 | 40/40 | 11 s | tower | 0/40 | 32/40 | 22 s |
| 3 | tower | 40/40 | 40/40 | 11 s | w2 | 0/40 | 38/40 | 35 s |
| 4 | tower | 40/40 | 40/40 | 15 s | w2 | 1/40 | 34/40 | 34 s |
| 5 | tower | 40/40 | 40/40 | 13 s | w10 | 0/40 | 37/40 | 20 s |
| 6 | tower | 40/40 | 38/40 | 17 s | w10 | 0/40 | 31/40 | 19 s |
| 7 | tower | 40/40 | 36/40 | 16 s | w10 | 2/40 | 36/40 | 18 s |
| 8 | tower | 40/40 | 33/40 | 14 s | w6 | 0/40 | 31/40 | 18 s |
| 9 | tower | 40/40 | 35/40 | 16 s | w6 | 0/40 | 29/40 | 17 s |
| 10 | tower | 36/40 | 12/40 | 20 s | tower | 0/40 | 11/40 | 25 s |
| 10 after one loss | | | | | tower | 0/40 | 27/40 | 23 s |

Round = median round length of the mover. The champion over 100 matches: 24/100 first try, 59/100 after a loss.

### Not as good
- **Later islands got harder** for the same automatic child with the model player's kit (`later-before.txt`,
  `later-after.txt`, 12 per level): 77 of 192 before, 61 now, mostly the champions of islands 6 to 10. Retune them before
  the 1000 maps.
- The mover is a robot brain, not a child. No phone, no sound, no real child played this.
- NEON ARCADE rounds stay short (about 10 s for a still player, 18 s for the mover).
- The lesson of level 1 (shoot the lamp) and the dark TOWER were checked in stills only.

## Try 2 (T-461, after the second owner verdict: still remove, 5/10)
The second fresh owner found that random tapping while moving won levels 3-9 3-0, fights happened face to face, the
champion looked like a wall, and level 5 (NEON) never ended after the lights came on.

### Why tapping won (reproduced, `sim/dbg2.mjs`, `sim/stats.mjs`)
- The robot shot 1-2 times a round: each jump of the player hid it and gave it a fresh reaction time.
- The TWIN, kept from level 3 on, shot both ways at once: a hero who never turned to the robot still hit it.
- The robot fired its clip into Dot's shield, then stood empty.

### What changed
- **The robot's glow** (`towerWorld.js` `charge`, `bot.aiming`, `bot.burst`): on the ground it stops, glows (a light, so
  it shows in the dark) and a "!" ring over its head fills (`TowerScene.drawGlowWarnings`), then it fires its clip one
  shot at a time (`BURST_GAP` 0.42 s). It waits for a jumping hero to land (`HOLD`), fires only at a hero in line, never
  into a shield. An aimed hit (not a spray, not from a hero who stands) breaks the glow. First glow shows the tip
  "ROBOT SHOWS ! : JUMP NOW, OR HIT IT FIRST".
- **Seeing**: a hero in a jump is still seen (`JUMP_SEEN`), a hero out of sight for a moment stays known (`SAW_FOR`).
- **Spray**: shots less than 0.45 s apart are jumped by robots at least 75% of the time (`SPRAY_DODGE`).
- **TWIN**: two shots ahead, 0.15 s apart (`levelArms.js`), not one each way. Tip and weekly event line changed with it.
- **Stalking**: a robot that has not seen a hero who also has not shot for 4 s creeps in (`keepFrom`); in the light and
  after 60 s of play it keeps no distance, so every round ends (`sim/stall.mjs`: all hiding spots on NEON found in ≤ 7 s).
- **Floaty maps**: on the moon a robot hops to meet a hero in the air.
- **Wrap maps**: a robot sees a shot coming across the seam (dodges used the long way round before).
- **First champion**: never waits for upgrades (`championShort` from island 2 on), power -3 with 6 hearts.

### Automatic matches (20 per level and style, `round2-scan.txt` before the last fixes; final 20-seed values below)

| Level | map | still | masher | mover | masher, no POWER |
|---|---|---|---|---|---|
| 1 | tower | 3/20 | 8/20 | 20/20 | |
| 2 | tower | 5/20 | 8/20 | 20/20 | |
| 3 | w2 moon | 5/20 | 12/20 | 20/20 | 10/20 |
| 4 | w2 moon | 5/20 | 11/20 | 20/20 | |
| 5 | w10 neon | 1/20 | 14/20 | 20/20 | 10/20 |
| 6 | w10 neon (two) | 3/20 | 13/20 | 17/20 | |
| 7 | w10 neon | 3/20 | 15/20 | 19/20 | 12/20 |
| 8 | w6 lava | 0/20 | 6/20 | 18/20 | |
| 9 | w6 lava | 0/20 | 4/20 | 20/20 | |
| 10 | tower champion | 0/20 | 6/20 | 12/20 | |

Before this try the masher won 20/20 on every level. "masher" = random stick, jumps 1.2/s, SHOOT 4/s, POWER when ready
(the owner reviewer's play). Its rounds on the moon last about 50 s (the mover's 17 s).

### Not as good
- Tapping still wins about half on the MOON and NEON maps (levels 3-7). It loses on the tower and lava maps.
- The robot's brain for the player (the "mover") was taught the glow rule: it shoots a glowing robot at once. A child
  must learn it from the "!" and the tip.
- Flanking (robots coming from the side) was left out.
- TWIN changed from "both ways" to "two in a row": the owner has not seen it. The weekly event "DOUBLE SHOTS" now says
  "TWO IN A ROW".

### Third fresh owner (Fable 5.2, Razvan's same request, played the plain build of commit 26226d5)
Remove, 6/10 (was 5, 5). Presentation 8, play 5. Liked: the home screen, the idea of the dark tower, the replays,
the mercy after losses, the rewards. Against: level 1 beat it 0-3 twice while it read the tutorial text (its browser
ran at about 15 frames a second and it acted once a second, so it could not answer the "!"), "shoot the lamp" moved on
when the shot missed, fights still end face to face, level 2 is the same tower, too dark on a phone, falls through floor
gaps. It would change its mind for: a gentle first match, a tutorial that waits, fights at a distance with dodging, a
different map by level 2. Screens: /mnt/project-files/owner-review-3/.

## Try 3 (T-462, after the third owner verdict: remove, 6/10)
- **Calm start**: on levels 1 and 2 a robot holds its fire until the hero has shot once, or 8 s (level 1) / 4 s
  (level 2) of the round have gone (`towerWorld.js` `CALM`).
- **New map almost every level**: tower, MANOR, GEAR, GEAR, LAVA, LAVA, MOON, BOUNCY, BOUNCY, tower (`TOUR_MAPS`).
  NEON, ICE and CAKE out of the tour: random tapping (NEON) or standing (ICE, CAKE) won there in the sims.
- **Distance**: a robot steps back from a hero closer than `MIN_GAP` 2.6; it runs in to `PRESS` 3.6 (was 2.2).
- **The BLASTER on island 1** unless the player chose another weapon (`armoury.js` `armInUse`): the TWIN in hand from
  level 3 made random tapping win. The levels still put their new weapons in hand.
- **Night** `NIGHT_DIM` 0.5 (was 0.35). Lost tip "GET CLOSE" now "TAP, WAIT, TAP: ROBOTS JUMP A SPRAY OF SHOTS".
- **Owner kit** (`ownerkit/play.mjs`): the owner's browser now runs the game on Playwright's clock, so game time moves
  only while it acts (the third owner ran at about 15 frames a second and acted once a second).

Sims, 12 per level (`round3-scan.txt`): still 0-5/12, masher 2-6/12, mover 12/12 on levels 1-8, 7/12 level 9, 6/12
champion. Stills of the ten maps: `stills3/`.

### Fourth fresh owner (on the T-462 build, with the clock kit): remove, 6.5/10
Liked the look, 5-15 s rounds, the level 1 win (3-2), lazy play punished, level 2's manor and doors. Against: rounds
become two blobs point-blank, one enemy type, a replay to skip after every point, three unlabelled buttons and small
tips, a jump at level 2 (4 hearts, TWIN ran dry), overlapping bars in a clinch, retention only cosmetic.
Screens: /mnt/project-files/owner-review-4/.

## Try 4 (T-463)
- **No clinch**: `BODY_GAP` 2, `SLIDE_APART` 9 (were 1.8 and 4.5).
- **Replays** only after the player's own point, at 0.85 speed (was every point at 0.7).
- **Level 2** robot 3 hearts.
- **Robot styles** (`STYLES` in towerWorld.js, `TOUR_STYLES` in levels.js): SNIPER (keeps 10 away even in the light,
  shoots 5 further, glows longer), RUSHER (keeps 3.8, glows short), HOPPER (hops 1.1 a second). Levels 3 SNIPER,
  4 RUSHER, 5 HOPPER, 6 SNIPER + RUSHER, 7 HOPPER, 8 SNIPER, 9 RUSHER. The score pill says its name; a tip says what
  it does the first time (after the map's own tip).
- **Words**: tips 17 px in yellow (were 14 px); JUMP, SHOOT and POWER labels on all of island 1.

Sims, 12 per level (`round4-scan.txt`): still 0-3/12, masher 1-6/12, mover 11-12/12 on every level.

### Fifth owner (round 4 build, 18dc792): remove, 6/10
Liked: home screen, one-tap start, rewards, island map, manor look. Against: level 1 won 3-2 by standing and mashing
("not earned"), level 2 a cliff (5 hearts gone in about a second), face-to-face trades, no aim help (fired the wrong
way after a pickup), dark and busy level 2, waits between rounds, depth unproven. Screens: /mnt/project-files/owner-review-5/.
Cause of the level 2 cliff: not found (see the correction below).

## Try 5 (T-464)
- **One press, one heart**: the player takes no other hit for `HURT_GRACE` 0.2 s (longer than the TWIN gap 0.15,
  shorter than any robot cool-down 0.25), so the TWIN no longer doubles a robot's burst.
- **Aim help**: a SHOOT press turns the player to a rival on its floor within 12, but only for one who has just
  stopped (stick still, stood < 1.5 s) and not in a spray. First try (help on every non-spray shot) let the masher win
  7-12 of 12; with these limits the scan equals round 4.
- **DODGED** word over a robot that jumps a spray, and once the tip "MASHED SHOTS GET JUMPED: TAP, WAIT, TAP".
- **Waits**: rounds 2 and 3 start after 1 s (round 1 keeps 1.6 s for its tips). KO time stays 1.7 s (the win pose needs it).

Sims, 12 per level (`round5-scan.txt`): same as round 4: still 0-3/12, masher 1-6/12, mover 11-12/12.

### Sixth owner (round 5 build, a3091c2): remove, 6/10
Liked: lobby, the dark-lamp idea, short rounds with "YOU SCORE!", standing still is punished, losing eases the robot,
level 2 really new. Against: point-blank hug and "shots did not land" (in the saved screens the clip was empty; not tested further), SHOOT grey most of the
time, dark, minimap seems to show the robot (it shows only its shots), crates stop you dead, floor gaps, ladders hard,
hero hidden under the joystick at the map side, tutorial rushes, one opponent doing the same chase. Screens:
/mnt/project-files/owner-review-6/.

## Try 6 (T-465)
- **Camera room** (`EDGE_ROOM` 0.14 of the view past a side): the hero no longer stands under the joystick.
- **Crate hop**: a player who pushes into a crate for `CRATE_HOP` 0.6 s hops onto it (0.35 s let the masher win level 2
  11 of 12).
- **RELOAD n** on the SHOOT button while the clip is empty, with the seconds left.
- Tried and dropped: hero reload 2 s (robots 3 s): the still player won 12 of 12 on levels 4 and 8.

Sims, 12 per level (`round6-scan.txt`): still 0-3/12, masher 2-8/12, mover 11-12/12.

## Correction (2026-12-27, after the sixth owner)
- **The owner kit did not freeze the game.** `clock.install()` alone runs in real time (5 s idle = 5 s of game). The
  fourth and fifth owners played against a game that went on while they looked; the sixth noticed, froze it and judged
  only the play after that. Fixed with `clock.pauseAt` (idle 5 s = 0 ms, two screenshots 6 s apart are identical).
- **The TWIN never took two hearts per press**: its two bullets share one `volley`. The "one press, one heart" change
  (`HURT_GRACE`) of Try 5 did nothing, also in the sims, and is removed. The cause of the level 2 cliff is not known.

### Seventh owner (T-465 build, 8e4d91b, first fully fair clock): remove, 6/10
Liked: art, readable HUD with the reload countdown, result screen, reasons to come back, idling is punished, level 2
new. Against: level 1 won 3-0 by only mashing SHOOT (its second match), point-blank trades, dead time (round intro,
replay after every point), one opponent and one verb, never got through a door, bars overlap close up.
Screens: /mnt/project-files/owner-review-7/.

## Try 7 (T-466)
- **Darker rooms** (Razvan, 2026-12-27: "make light even darker in the room, spooky"): `NIGHT_DIM` 0.14 (was 0.5),
  night light on props 0.07 (was 0.24). Lamps, shots, candles and weapons keep their light. Owners 3 and 6 called the
  earlier, lighter night too dark; Razvan's word wins.
- **Mash-only win found**: after one lost match the robot of level 1 had 2 hearts instead of 4 (the loss counted twice).
  Now one heart per loss on island 1, never under 2.
- **No trade with a stander**: a robot keeps 7 away from a hero who stands and shoots, sees it by its flashes, and jumps
  its shots with chance 0.97, also between the shots of its own burst.
- **Doors**: arrow over the nearest door, UP when in reach, ring round the door it leads to; reach 1.3 (was 0.95).
- **Sims corrected**: "still" and "masher" tapped on a fixed beat, and one tick of phase could turn 0 of 12 into 12 of 12
  rounds. They tap unevenly now, so still and masher numbers from before Try 7 are not reliable.

Sims, 12 per level (`round7-scan.txt`): still 0/12 everywhere, masher 2-8/12, mover 12/12 on most, 8/12 on level 9 and
the champion (11/12 before). After one loss (24 per level): still 2 on level 1, 0 on 2, 4 on 3, 0 on 5, 11 on 8.
Open: random running and tapping still wins about half on levels 1, 2 and 5, and most matches after a loss.

### Eighth owner (T-466 build, 9f8ee33): remove, 6.5/10
Liked: first impression, the original hook (lamps, glow), the teaching, real variety per level, rewards. Against:
standing on one spot and tapping SHOOT and JUMP won rounds on levels 1 to 3; "the enemy walks into your gun", so the
dark never matters; level 2 round 1 over in 5 s; waiting for the reload. "NOT SENT" on the win screen is the test
browser, which cannot share. Screens: /mnt/project-files/owner-review-8/.

## Try 8 (T-467)
- **The trick** (new sim style "bouncer"): won level 1 in 8 of 12. A jump counted as moving. Now whoever stays within
  `SPOT` 0.8 for `SPOT_AFTER` 2.5 s stands too, and its sprays are jumped: 0 of 12. Wider (1.6, 2 s) it also hit the
  moving child (8 of 12 on level 1).
- **Robot stuck in the forest** (world w3, levels 8 and 9): a mushroom threw it onto a branch and it came down on the
  near side again, for ever. The route now counts the walk from the landing to the goal (nav.js). Bouncer rounds on
  level 8: median 115 s to 25 s.
- Tried and dropped: 4 hearts for the robot of level 2 (moving child 9 of 12).

Sims, 12 per level (`round8-scan.txt`): still 0-1/12, bouncer 0-2/12 but 6/12 on level 7 (moon), mover 11-12/12, 7/12
at the champion. Open: level 7 on the spot, level 2 rounds are short, the dark still matters little.

### Ninth owner (T-467 build, 754d119): APPROVE with conditions, 7/10
The first approval. Liked: store-quality look, "a real idea", the coaching (the TAP, WAIT, TAP tip won it a round),
lazy play punished fairly, soft losses, rewards. Against: too dark, walked off edges it could not see; first match lost
0-3, 3 hearts gone in 2 s; stiff shooting; 10 to 25 s of waiting in the dark; "new map" on a replay; the tip behind
PAUSED. Screens: /mnt/project-files/owner-review-9/.

## Try 9 (T-468)
- **Any level for the owner** (Razvan's idea): the kit opens levels 1 to 110 with a save made by `make-saves.mjs` (the
  model player's hearts, upgrades and weapon). Only the kit has it; nothing of it is in the game.
- **Edges glow, rooms stay black** (Razvan wants them dark): floor lips brighter, a warm end where a floor stops over a
  hole, ladders shine.
- **Level 1**: 0.8 s between the robot's shots (0.42 elsewhere). 24 matches: still 0, bouncer 4, masher 12, mover 24.
  3 hearts there was dropped: the on-the-spot trick won 7 of 12 again.
- **Walls**: level 50 could not be won (0 of 8), level 90 seldom (2 of 8). Champions there have fewer hearts: 7 of 16 and
  14 of 16. 21 levels from 13 to 110 were sampled with the moving child; the others are won in at least half.
- Tips and door arrows are away in a pause.

### Tenth owner (T-468 build, 504fb5e, any level open to it): APPROVE with conditions, 7/10
Played levels 1 (lost 1-3), 23, 58 (won a round without losing a heart), 97 (ahead). Liked: look, the dark duel, the
coaching, the variety, rewards. Against: "difficulty runs backwards", hero behind the minimap on MOON and ISLES, long
reload, small hero and thin bullets in the dark, only one-robot duels. Screens: /mnt/project-files/owner-review-10/.

## Try 10 (T-469): the lessons on every level
Razvan, 2026-12-27: all requests of all owners must become rules for all maps. Rules: `harness/design/map-rules.md`.
- **Found**: the fixes of tries 1 to 9 were tuned on island 1. From level 35 on, a hero who stood and tapped won nearly
  every match (lava island apart). Causes, shown with `sim/why.mjs`: FIREFLY homed on its own, LANCE could not be jumped,
  robots did not dodge or glow in water, jumps under low roofs came too early, robots too weak for the hero's kit.
- **Changed**: FIREFLY flies only to a rival in the light and only after an aimed shot; LANCE loads 0.25 s; robots dive in
  water; a shot from one spot takes one heart whatever the weapon; steeper `islandBase`, `ARM_SHARE` 0.9, `MAP_HEARTS`.
- **No round without an end**: robots went in and out of a hiding place for ever, or hung on corners. `unstick`.
- **Start**: the first robot has two shots; its hearts drop from the second loss on (after one loss at 3 hearts the
  on-the-spot trick won 17 of 24).
- **Reload**: still 3 s; each aimed hit takes 0.6 s off.
- **Camera**: the hero stays under the score, minimap and clock (`underHud`), tested on 45 maps, 30 of them not in the game.
- Bullets are half as big again.

`scripts/check-lessons.mjs`, 3 matches or more per level and style (`lessons-levels.txt`, before the last heart changes
on islands 2 to 4): still 0-5%, bouncer 2-33%, moving child 94-96%. Before: still 100% on most levels from 35 on.
Open: the on-the-spot hop still wins often on level 16 (10 of 12); one round in the water map passed 150 s (level 41);
maps 13, 19 and 46, not in the game, have rounds without an end for a hero who stands.

### Eleventh owner (T-469 build, a326f5e): APPROVE with conditions, 6.5/10
Played level 1 (won 3-1), level 2 (lost 2-3), and short parts of 23, 64 and 101. Nobody called the difficulty backwards
this time and no hero was behind the HUD. Against: one loop only (always the same duel; level 64 is the manor of level 2),
too dark, SHOOT waits too often, labels and pickups under the buttons, first hints at high levels (the kit's saves have no
seen tips: likely the test setup), unclear words on Home, a glowing hero on the lost screen.
Darkness and the 3 s reload are Razvan's own choices. Screens: /mnt/project-files/owner-review-11/.

## Try 11 (T-470): three kinds of match besides the duel
Levels 2, 4, 6 and 8 of every island have a goal: STAR HUNT (first to 3 stars), LIGHT RACE (8 seconds alone in a light that
moves on), ROBOT RUSH (3 to 6 robots, two at a time, one life, a heart back for each). In the first two a knockout gives
points and who falls comes back. No replays in these rounds. Robots run for the star or the light, and near it they do not
stop to shoot.

check-lessons, levels 1-110 (4 ranges): still 0/1/0/0 %, bouncer 15/14/2/3 %, moving player 94/91/92/86 %. Two rounds of the
"still" player (level 28, a LIGHT RACE, and level 41, a duel) had no end within 150 s. Level 64 (rush in the manor) was won
6 of 16 with 4 robots, 15 of 16 with 3. Tests: 930 + 1214 passed. check-worlds good. New maps are checked with each kind in turn.

Also: names of weapons no longer stand under the buttons, darker button plates, "LIGHTS ON SOON" is "SHORT NIGHT", the next
gift does not shine after a loss, the owner kit's saves have seen the first hints from level 11 on.

From here on the owner's request has one more line, asked by Razvan (15:20): the darkness is a fixed choice, look at the
gameplay and at what brings customers back. So the scores from the twelfth owner on are not strictly the same exam as before.
