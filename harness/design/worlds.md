# Design brief: worlds (very different maps) and match feel

Owner, 2026-12-26: "i want not all maps to be exactly the same. Or small changes. Big changes rather (!). Up to 1000 in a
professional and easy to do way." And the quality pass: make the matches of the first 10 levels feel as good as Brawl Stars
and Archero to a 10-year-old on a phone. Order agreed: about 10 very different maps on a private page first, then up to
1000 after the owner's yes. Tasks T-450..T-459, checks A-450..A-459.

## What was wrong (filmed 2026-12-26, main_2 fd94358)
- **One map in other colours.** Every made map is flat shelves 4.5 apart, ladders, a dark box around it, one of three wall
  pictures with a turned hue. The way to play never changes: walk, climb, shoot.
- **Black most of the time.** In play only thin grey lines show. A child cannot tell which map it is.
- **A hit is a white ball for 6 frames.** No freeze, no pieces, no number, no mark on the one that is hit. A knockout looks
  the same as a hit. The robot hangs in the air under a banner.
- **A shot is a small oval** with no trail and no light of its own. It leaves nothing where it lands.
- **Life and shots are in the corners**, far from the hero that the eyes follow.

## What the two games do (measured against)
| Moment | Brawl Stars, Archero | Ours before | Now |
|---|---|---|---|
| Life and shots | over the hero's head, always | corners only | hearts and three shot bars over the hero |
| A hit you land | flash, number, pieces, own sound, short stop | white ball | stop of 3 frames, pieces, heart that breaks off, own sound, tick |
| A knockout | big burst, everything stops, slow motion | same as a hit | long stop, slow motion, burst in the hero's colour |
| A shot | bright, big, with a tail | oval | tail, glow, light that flies along, marks where it lands |
| Places | each has its own look, cover and one toy (water, jump pads, portals, belts, ice) | none | world x shape x rule |
Sources: the Brawl Stars and Archero wikis and guides (terrain, modifiers, chapter hazards), Game Developer (Dead Cells:
hand-made pieces, joined by rules), several game-feel guides (stop of 40 to 100 ms, small fast shakes). No video could be
opened from the cloud; the look of both games is from what is known of them, not from new captures.

## The system: world x shape x rule
A map number gives a **recipe**; a recipe gives the map. Three parts, each in its own small file, none knows the others:
- **World** (`src/worlds/look/`): the painted place. Sky, far and near scenery, the skin of floors, cover, hiding place,
  lamp, ladder, the air (snow, bubbles, embers), the sound bed.
- **Shape** (`src/worlds/shapes.js`): where one can stand. Mountain, craters, trunk, open water, shafts, rooms, pillars,
  layers, islands, one screen. A shape is built from pieces by a dice, so one shape gives many maps.
- **Rule** (`src/worlds/rules.js`): what the place does. Ice, low gravity, bounce, swim, lifts and belts, doors, rising
  lava, walls that break, wind and falling round, edges that join.
Adding one world, one shape or one rule gives a map with each of the others. That is how ten become a thousand.

**Big changes, by rule:** a map and the one before it share no world, no shape and no rule (`src/worlds/plan.js`). Maps are
mixed ten at a time: each set has every world and every rule once, and in ten sets every rule meets every world once, so a
pair comes back a hundred maps later at the earliest, and then in another shape. `distance()` in `src/worlds/check.js`
measures how alike two maps are (world, shape, rule, size, floors); `node scripts/check-worlds.mjs` tries a thousand.

**Fair, by rule:** both halves mirror each other. Every place can be reached from every place with what the map offers: a
test fighter tries the jumps with the real movement (`ways.js`). Starts do not see each other. A map must do what its rule
says (`faultsOf()`); the maker takes the next seed until it does. A robot plays every map of the first ten to the end.

## The first ten
| No | Name | World | Shape | Rule | What a child says |
|---|---|---|---|---|---|
| 1 | ICE PEAK | snow | mountain | ice | "I slide!" |
| 2 | MOON HOP | moon | craters and floating rocks | low gravity, no ladders | "I fly!" |
| 3 | BOUNCY WOOD | mushroom wood | trunk and caps | mushrooms throw you up | "Boing!" |
| 4 | SUNKEN SHIP | sea | open water, a wreck | swim up and down | "I swim!" |
| 5 | GEAR WORKS | factory | shafts | lifts and belts | "Everything moves!" |
| 6 | SPOOKY MANOR | manor | closed rooms | doors lead to other doors | "Where did it go?" |
| 7 | LAVA TEMPLE | volcano | pillars and bridges | the lava rises | "Go up!" |
| 8 | CAKE TOWN | candy | a feast cake in tiers, full of cake | eat and shoot through walls | "I ate the wall!" |
| 9 | WINDY ISLES | sky | islands, no ground | wind; fall out below, drop in above | "I fell and came back!" |
| 10 | NEON ARCADE | neon | one screen | left edge joins right edge, floors light under feet | "It is behind me!" |

## Light
The dark stays the game: weapons aside, a rival is seen in the light of a shot, a lamp, a flare or a lit phase. New:
- **The place is never black.** It is a dim night painting; every world is set (`expose`) so that its night has about a
  quarter of the light on the screen, whatever its colours are. A shot lights the painting round it to full colour, falls
  back fast to a glow, and the glow stays about two seconds, so the picture does not pump.
- **Close by on the same floor a rival is seen** without a shot: dim up to about two bodies away, up to four as a dark shape
  with eyes. Robots do not use this; it is for the player's eyes only.
- **The hour turns while one climbs an island:** levels 1 to 3, 4 to 6 and 7 to 9 have another sky, the champion a red one.
- **Every level of the story has a map of its own (T-499, Razvan 2026-12-29: "A new map on every level").** A chapter keeps its
  world and its rival; each of its levels is another shape and trick from `src/worlds/chapters.js`, with its own colour on the
  lips of the floors (`lipOf` in stage.js), for in the dark that is what one sees of a map. Bosses keep the known map of the
  chapter. Six shapes were made for this: valley, towers, caves, net, bridges, field. They are not in FITS (plan.js), so the
  made maps of before stay as they are. The trick `calm` (ladders, nothing else) is for these maps only.
- Hazards cost light, not hearts: who touches lava glows and is seen.

## Look
Painted night places in layers: a sky with one big light, two layers of far shapes in mist, then the place itself. The
light side of every thing is up; every floor has a bright lip, so it reads on a phone in the sun. Nothing in the scenery
is as bright or as coloured as a hero. Kids of 8 to 12: friendly, never scary.
