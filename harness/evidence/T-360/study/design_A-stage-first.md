## One-line idea
The lobby is the roof itself: the hero stands big and answers the finger, three light parts float around it (a top bar, a rail of four places, one PLAY), and every place opens out of the thing you touched and closes back into it.

## The menu map
```
LOBBY (depth 0; Back key leaves the app)
├ PLAY: match {level: next}, 1 tap
├ TODAY card: TODAY sheet = Daily Duel [PLAY DAILY, or result and SHARE], 3 goals with bars, next gift (to ROAD)
├ hero: a toy (poke). Name plate: HERO PAGE of the hero in use
├ stars with gift ring: ROAD. Coins: HERO PAGE, UPGRADES. Gear: SETTINGS
├ bubble (0 or 1): straight to the new thing
└ RAIL
  ├ DUELS (new), 3 picture cards: LEVELS (LEVEL MAP), DAILY DUEL (starts; played: result, SHARE),
  │   FREE DUEL (map page, plus rank ladder from botRank and bestRank, secrets per map from eggs)
  ├ HEROES: HALL, then HERO PAGE (today's workshop, 4 tabs, night lights; plus heroWins, card gold at 10, glow at 50)
  ├ ROAD (new): the 14 gifts of ROAD on a painted road, a small hero walking at p.stars;
  │   a gift opens a ticket: picture, "AT 30", SEE IN WORKSHOP or PLAY ON IT
  └ BOOK: STAR BOOK, plus RECORDS tab (new): dayCount, calendar from days, matches, wins, bestStreak,
      flawless, dailyWins, goalsDone, bestRank, heroWins, flames from levels, eggs, met
MATCH, RESULT (as today), then LOBBY, or MAP to LEVEL MAP
```
Depth: lobby, section, page, sheet, as deep as today. Taps from the lobby: next level 1, hall 1, workshop 1, goals 1, road 1, settings 1, coins 0, level map 2, free duel 2, Daily 2.

Fixed frame on every menu screen:
- Way back 48,20,112,56: BACK, to where you came from. On the lobby: the wordmark, 16 px.
- Home 170,20,56,56: a house key, at depth 2 only.
- Stars 520,20,164,56: ★ n; on the lobby also the bar and the next gift in a ring.
- Coins 694,20,80,56. Extra 784,20,56,56: the gear on the lobby, else the page's own.
- The primary ends at 840,384.

The workshop keeps its tabs in the band, with coins only. BACK pops a history stack (`src/core/nav.js`); a scene already in the stack is popped to; the Android key does the same.

Marks (`src/config/marks.js`, pure functions of the save; only `seen` grows, with card keys, owned cards seeded as seen): a leaf is an unlocked hero, toy, colour, design, map or card not in `seen`. A parent shows one mint dot while a child does: rail disc, tab, tile. A leaf clears when its own tile was on screen (per tab, not on scene exit); parents clear themselves. State marks without a dot: upgrade affordable (a coin on the name plate), Daily unplayed (accent edge on TODAY).

Shown by itself. Launch: brand, lobby, then at most one of the friend's challenge dialog (link) or the bubble. After a match: Result, lobby, rewards fly, at most one bubble. Bubble priority: new hero, new gift, upgrade affordable for the first time, a goal one step from done, Daily open. With nothing to say, only PLAY shines.

## What the first screen shows
- **World**, whole view, weight 4: two pictures, far and near (painters `back`, `front` exist); no right veil; roof edge across at y 352; big light at 404,168.
- **Hero**, weight 5: feet 350,352; rig up to 300; top of the look at y 18 or lower; empty hands, turned to the player. 1.39 times today's height.
- **PLAY** 624,288,216,96, weight 5: PLAY 32 px, LEVEL n.
- **TODAY card** 624,212,216,66, glass, weight 3: the Daily's map behind the words, DAILY #23, its twist, three goal checks.
- **Bubble** 478,104,136,56, glass, weight 3, then gone: two lines, such as NEW TOY, WINDMILL; tail to the hero.
- **Rail** x 48, y 96 + 74n, 64x64, weight 2: a 48 px disc, glyph and 12 px word: DUELS, HEROES, ROAD, BOOK.
- **Name plate** 126,328,160,56, unboxed, weight 2: DOT 24 px; SKY SHIELD and level 12 px.
- **Stars, coins, gear**: frame rects, unboxed, weights 2, 2, 1. **Wordmark** at 48,48, weight 1.

```
 BLIND-DUEL                        (gift)==*27  o240  (gear)
 (DUELS)            .---.  moon
 (HEROES)          / HERO  \    [NEW-TOY]
 (ROAD)            \       /           [DAILY-#23......voo]
 (BOOK)  DOT        \_____/            [####PLAY-LEVEL-5##]
 ======================================[##################]=
```
PLAY is 1.45 times the next box. Boxes cover about 14 % of the screen (38.5 % today); 17 strings; 10 controls, 11 with the bubble.

Behind a tap, and why: the three doors (rail and plate lead there; PLAY plays the map); FREE DUEL (a side mode); the goal list and the Daily (one today object); the road words (the ring is the picture); the word SETTINGS. Gone: DAY n (in RECORDS), the second LEVEL n, hero copies in doors, the veil.

## Arrival
Clocks start at the first drawn frame. Cold start, once per app start, ms:
- 0–240: sky fades from black; far layer settles 10 px.
- 80–380: wordmark, 56 px, centre: two words close from 24 px apart, then hold.
- 420–640 (or when the rig is built): the hero falls in from above (inCubic), lands with a `poke()` squash, a thud, a light buzz.
- 640–980: rail discs pop 40 apart (0.6 to 1, `settle`, 220 each).
- 700–1000: wordmark shrinks into the way-back slot; stars, coins, gear fade in; name at 760; TODAY slides 16 px at 800.
- 860–1080: PLAY, 0.8 to 1 with `settle`, then one shine.

Any tap jumps every clock to its end and still counts; PLAY's rect is live from frame 1.

From a match: 0–280 an iris opens from the hero; parts stand in place; PLAY pops 220; after a win the hero's win hops start at 200; rewards from 380.

From a place: it closes into its control in 250; the control pops 1.06 to 1 in 180.

## At rest
- Hero: breath, blink, glance, a quirk every 5–9 s.
- World: specks, eyes, fan or clock as built; the far layer drifts 4 px over 24 s in whole device px; one shooting star every 20–30 s, 600 ms.
- PLAY: one shine, 900 ms every 6000, held back while a finger is down.
- Bubble: stays 6 s, then folds into its dot.
- Rail, top bar, TODAY, name: still.

## Touch
- Press: 70 ms ramp (outQuad) to height 0.94 and width 1.02, with the veil; the action still waits 90 ms.
- PLAY press: the face sinks 5 px into its 6 px base, no scale; glow to 70 %.
- Release: 260 ms `EASE.spring`: one overshoot to 1.025, no ring. A new press starts from the value shown.
- Locked: 4 px shake fading over 220 ms, lock sound, no action.
- Hero poke: finger down inside the body circle (radius 0.42 rig): `poke()`, the hero's voice, light buzz; one per 250 ms; five within 3 s play a quirk. It never navigates.

## Change
After the iris, in this order; any tap ends it with the final values.
- Stars: up to 6 glyphs leave the hero on curved paths to ★, 60 apart, 480 each. Each landing adds its share, bumps the count 1.18 to 1 in 180 and ticks a step higher; then the bar fills in 300.
- Gift reached: the ring pulses 1 to 1.25 to 1 in 400, two-note chime, medium buzz; the ring changes to the next gift by a 150 fade; bubble.
- Coins: 5–8 coins, 50 apart, 420 each; count and coin sound per landing.
- Goal done: its check draws in 200; +2 ★ rises 16 px and fades in 400.
- NEW: a mint dot, r 6, pops with `EASE.spring` in 260, then stands still.
- New hero: a dot on HEROES and the bubble with its face (`snapshot()`); a tap opens the hall at its pod, where it does its win hops.

## Travel
Forward, 320 ms, outQuint. In the frame the tap fires, after the scene has drawn, Game copies the 2D canvas and the hero canvas into one picture, then switches. The new scene draws live underneath; the picture lies over it with a hole that grows from the touched control's shape (disc or rounded box) to the whole view. The hero canvas gets the same hole as CSS `clip-path: inset(... round ...)`: new heroes show only inside it, the old hero leaves with its picture. No black, no see-through hero. The clock starts at the new scene's first drawn frame: a slow first frame shows the old picture.

BACK, 250 ms, the mirror: the child's picture shrinks into its control; the hero canvas is clipped to the outside (`polygon(evenodd, ...)`).

Hero carry (plate to hero page, hall to hero page): no hole, the picture is the 2D canvas only. The rig survives (one shared slot; `exitBase` keeps it), hops in 320 ms along a 14 px arc to its turntable and squashes on landing while the picture dissolves in 250.

Sheet (TODAY; 220 in, 120 out): an opaque panel, x 448 to 840, slides in from the right; the hero canvas steps 60 px left by CSS transform and stays alive.

PLAY into a match, "lights out": the key sinks, the hero takes its blaster, an iris closes on the hero in 240 (inCubic, `clip-path: circle()`), the switch in the dark, then the match's own 150 fade.

## Motion system for the kit
```js
MOTION: pressInMs 70, pressScale 0.94, pressWide 1.02, releaseMs 260, keySinkPx 5, travelMs 320,
  travelBackMs 250, irisMs 240, sheetInMs 220, sheetOutMs 120, staggerMs 40, popMs 220, dropMs 220,
  brandMs 1000, flyMs 480, flyGapMs 60, bumpMs 180, bumpScale 1.18, shineEveryMs 6000,
  driftMs 24000, driftPx 4, bubbleMs 6000
EASE: outQuint: t => 1 - (1 - t) ** 5
      inCubic:  t => t ** 3
      back: c => t => 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
      settle: back(1.70158)   // 10 % past: arrivals
      spring: back(4.3)   // 0.94, 1.025, 1
```
- `src/ui/motion.js` (new): `tween(startMs, ms, ease, now)`, `stagger(i)`, `arc(p0, p1, lift, t)`, `Flights`, `holeRect(from, view, t)`.
- `uiKit.js`: `kitPress` squash and release, `primary` sink, `appear(key, i)`, first-frame clock, `frame()`, `sheet()`; emits `ui_down`.
- `Game.js`: `travel(name, payload, { from, mode })`, copy after render, `renderTravel`, `setHeroClip`, `setHeroShift`.

Every move is a function of time.

## Sound and vibration
Every voice exists in `synthAudio.js`; only `pitch` is new.
- Finger down: a soft low pat; light buzz, medium on PLAY.
- Rail, plate, card: a door, rising sine with a ping (`pod_open`).
- BACK, home, sheet close: two falling notes (`back`).
- PLAY: two rising notes (`confirm`).
- Tab, chip: `click`. Locked: `pod_locked`. Poke: the hero's own voice; light buzz.
- Star lands: glass tink, a step higher each. Coin lands: `coin`; light buzz on the first and last.
- Gift, new hero: `power_ready`, chime; the `win` buzz. Hero lands: thud; light buzz.

The brand moment is silent: audio is locked until the first touch.

## REDUCE FLASHING behaviour
Press: veil only. Release: 150 fade. Travel, BACK, iris and carry: cuts. Sheet: 150 fade, the hero cut aside. Cold start: everything in place at frame 1, the wordmark in its slot. Rewards: final numbers at once; dot and bubble by a 150 fade. Drift, shooting star, shine: off. Hero: `motion.reduce`. Sound and vibration stay.

## Build plan
Folder: `D:\Games\Bullet-Dodge-Arena\.claude\worktrees\elated-aryabhata-0104be`; bare names are under its `src`.

1. **Tokens, helpers.** `tokens.js`, `src/ui/motion.js`, their tests. Check: `spring` peaks at 1.025 ± 0.003; lint.
2. **Touch, sound.** `uiKit.js`, `AudioManager.js`, `synthAudio.js`, `haptics.js`. Check: film `down=play` 8x10 shows a ramp and the face sinking; the release film has a frame above 1.
3. **Travel, back stack.** `Game.js`, `src/core/nav.js`, `back.js`. Check: film a door tap 14x30 and BACK: no frame darker than both ends; travel frames under 7 ms.
4. **Lobby.** `MenuScene.js`, `menuWorld.js`, `src/ui/railGlyphs.js`, `src/config/marks.js`, layout test. Check: three sizes; PLAY 1.3 rule; 25 strings; touch 56 and 10; hero silhouette 14 % or more; frame under 7 ms.
5. **Sections, frame.** New `DuelsScene.js`, `RoadScene.js`; `LanternBookScene.js`, `HallScene.js`, `WorkshopScene.js`, `LevelsScene.js`, `DuelScene.js`, `main.js`. Check: a test compares every shown number with the save; a two-tap test over the nav tree.
6. **Arrival, rewards.** `MenuScene.js` (after 4), `src/ui/flights.js`. Check: film `cold=40x30`; after a match the count changes only on a landing.
7. **Carry, sheet.** `versusHeroLayer.js`, `uiKit.js` (after 2). Check: film a plate tap: the hero is in every frame.

Each also: `npm test`, build, a calm film that is a cut. `DESIGN.md` and DESIGN-DIRECTION 5, 7, 12, 13 (four sizes, grid for every box, no loops, nothing 2D on the stage) need the owner's yes before package 4.

Risks:
1. A per-frame `clip-path` on the WebGL canvas and the two-canvas copy may stutter in the Android WebView. Fallback: hide the hero canvas during travel; the copied hero still leaves with the picture.
2. A place's first frame costs 12–37 ms (`enterBase` clears its picture; the hall spikes to 300). Keep pictures across visits and paint ahead, or travel starts with a hitch.
3. A hero this big with a toy on its head, the bubble and the name at 800x360; and two new scenes that must stay true, not thin.

## What you deliberately left out
- A rail on inner pages and swipes between sections: every place would need a new layout.
- Hiding sections on day one: goals and road must stay reachable; only marks are staged.
- A friend-challenge entry outside Result and the Daily SHARE: the last result is not in the save.
- "Collect" taps on gifts: new save state.
- Live blur, three drifting layers, a pulsing PLAY, a mode switch on PLAY, a brand sound, a player name.