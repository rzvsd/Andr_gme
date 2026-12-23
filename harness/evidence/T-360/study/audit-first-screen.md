Shots (screen name is `home`): <scratch>\wf1\critique

## Inventory
Design px, box 891x411. Weight 1-5.

|Element|Rect x,y,w,h|For|Needed|Now|Deserved|
|---|---|---|---|---|---|
|Wordmark, 32 px|~48,24,230,32|brand|never after arrival|4|2|
|DAY n|~48,60,50,12|days played|never|1|0|
|Coins|ends x 636, y 48|currency|glance|2|2|
|SETTINGS pill|660,24,180,48|settings|weekly|3|1|
|Hero (stage 48,96,316,288)|silhouette 8.5 % of screen|identity, opens hall|every session|4|5|
|Plate|102,328,208,56|name, power, level|glance|3|2|
|Star Road, prize ring|388,86,298,56|next unlock|after a match|3|2|
|TODAY|696,86,144,56|three goals|daily|2|2|
|HERO HALL door|388,152,144,134|place|weekly|4|3|
|WORKSHOP door|542,152,144,134|place|when coins allow|4|3|
|LEVEL MAP door|696,152,144,134|place|rarely, PLAY does it|4|1|
|DAILY DUEL|388,296,140,88|daily match|daily|3|3|
|FREE DUEL|538,296,116,88|side mode|sometimes|3|1|
|PLAY|664,296,176,88|next level|every session|4|5|

## Why it reads as a dashboard and not as a game lobby
- **Boxes.** Ten rounded rectangles, nine outlined, cover 38.5 % of the screen. The right block (388..840 x 86..384) is 90 % filled: the world shows only through 10 px gutters, under a 50 % dark veil that `menuWorld.js` paints from x 330 ("the right half is calmer: the words stand there").
- **Table.** Three rows (56, 134, 88 tall) share the edges 388 and 840; the doors are triplets, Daily and Free Duel twins. Nothing overlaps or breaks a frame.
- **PLAY is the fifth largest box:** 15,488 px² (4.2 % of the screen) against 19,296 per door and 16,688 for the road. It wins by colour only.
- **Type.** 28 strings: 23 at 12 px caps, two at 16, one at 24, two at 32. PLAY equals the wordmark; place names are 12 px; "LEVEL 1" appears twice.
- **Hero.** Silhouette 8.5 % (Hoop 7.5, Gulp 8.7). It aims at the panels, never at the player, and covers most of the moon, the one big light. Its plate hangs under the ledge like a form label. Dot's face shows three times (stage, two doors).
- **Dead areas.** Top band x 280..600, the corners beside the plate, the strip under the ledge, the margin 840..891.
- **Colour.** Mint on six things (PLAY, bar, star, checks, NEW, prize ring), plus blue, orange and teal door frames and gold.
- **Day 1 equals day 40.** The first day shows three zeros and a lock; the rich save shows the same picture with other numbers. Nothing earned stands in the world.
- **Against our own places.** In the hall the pods are the controls; on the map the stops are the buttons; panels take about a fifth of each. Only Home uses its place as wallpaper, and shows its richest art, the door pictures, as 144x94 stamps over a 40 px black footer.
- At 800x360 "27" sits 4 px from "TOY WINDMILL".

## What is already strong and must stay
- The hero rig: soft, readable, alive, with contact light on the ledge.
- Three painted worlds that follow the map; the real clock; eyes blinking in the dark.
- Doors that show the real places with the player's own hero.
- PLAY bottom right, mint, one tap, the level named on it.
- The next unlock as a picture; NEW and READY marks; facts-only copy; 12 px floor; 56 px touch.

## Hierarchy the screen should have
1. **The hero in its world.** World edge to edge, no veil; silhouette 15 to 20 %, turned to the player, its light visible around it.
2. **PLAY.** The only solid object, at least 1.3 times any other control, carrying the level and its reward.
3. **One "today" object:** Daily Duel, goals and next unlock together.

Then the places, as small landmarks in the world or an unboxed icon dock, marked when something waits.
- Shrink: SETTINGS to a 48 px gear; wordmark after the arrival; plate to an unboxed name at the feet; road to a thin bar; doors to about half.
- Merge: TODAY into Daily; the road prize into PLAY or the coin corner; LEVEL MAP into PLAY (a map chip on the key).
- Behind one tap: FREE DUEL, the goal list.
- Go: DAY n, the second LEVEL n, hero copies inside doors, door footers, the right-half veil.

## Rules that stand in the way, and rules that help
In the way:
- DESIGN.md: "the Star Road line and TODAY on top, three picture doors to the places, and the Daily Duel, the free duel and PLAY on the bottom line". The table is the rule.
- DESIGN-DIRECTION 7: "Every box and touch rect on Home and Settings starts on a column start and ends on a column end"; "stacked boxes are exactly `GRID.row` 12 apart".
- Part 13: "nothing 2D is drawn over the stage rect except the plate"; stage fixed to columns 0-4.
- 5: "Four sizes, two families, one weight per role." No logo size; place names stay 12 or 16.
- DESIGN.md: "Panels and buttons over it are dark glass".
- 12: "Nothing loops on Home or Settings except the fighter's idle."
- menu-world.md: "Do not draw it moved by part of a pixel".

Help:
- "Home is a stage, not a dashboard"; "PLAY first, fighter second, everything else quiet."
- "PLAY's area is at least 1.3 times the area of every other drawn box": broken today (0.80 of a door).
- "Home draws at most 25 strings in any state": broken today (28).
- DESIGN.md: "The menu is a place, not a black page"; "Every place has its own light, colours and way to move".
- "One tap to a duel"; the 56/10 touch rule; the 12 px floor.