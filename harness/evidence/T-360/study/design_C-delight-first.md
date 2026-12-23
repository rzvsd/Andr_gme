## One-line idea
**The roof is a toy box that opens.** The hero lands, waves and answers a finger; one mint key names the next thing; a thought bubble shows the next gift as a picture; four sections with tabbed pages lie behind, and one mint spark leads down to each new thing.

## The menu map
```
ROOF (lobby; Back key leaves the app)
  PLAY key:       match {level: next}
  HEROES (rail):  HALL, then the hero page = WORKSHOP (UPGRADES, TOYS, COLOURS, DESIGNS)
  name tag:       the hero page of the hero in use
  MAP (rail):     tabs LEVELS (islands), FREE DUEL (3 maps, 6 robot ranks)
  TODAY (card):   tabs TODAY (3 goals with bars; Daily Duel: map, twist, rival, result, SHARE, PLAY),
                  STAR ROAD (14 gifts)
  BOOK (rail):    tabs HEROES, MOMENTS (a card opens large), RECORDS
  thought bubble: the STAR ROAD tab
  gear:           SETTINGS
  sheets:         friend's challenge, Daily result, reset, privacy, about
MATCH, RESULT (next action in the key corner, HOME top left), ROOF
```
Depth: roof 0; a section page and its tabs 1; hero page and large card 2; sheets above any. A section opens out of its door and closes into it.

**On every page** (band y 20..76):
- Way back, 48,20,112,56 (`BACK_RECT`): one level up a nav stack, as Android Back. On the roof the brand mark stands there, 16 px, no tap.
- Tabs from x 172: 96–120 × 56, gap 10, four at most. The lit tab is the title.
- Wallet: stars end at x 680, coins at 772, y 48; display only.
- Tool slot, 784,20,56,56: gear on the roof; on a page its one tool or empty.
- Key, corner at 840,384: PLAY wherever a match can start.
- Lead hero: one live rig; it hops from the roof to its pod, turntable or map stop.

**Today's features, taps from the roof:** PLAY 1; hall 1; workshop 1 (name tag); level map 1; goals 1; road 0 (the bubble), its page 1; settings 1; Star Book 1 (was 2); free duel 2 (MAP, tab); Daily Duel 2 (TODAY, PLAY). Coins: wallet. DAY n: RECORDS.

**New, with its data:**
- TODAY tab: `goals`, `STARS.goal`, `dailyFor(today)`, `daily`, `shareText`.
- STAR ROAD tab: `ROAD` against `stars`; when done, the next hero and its level.
- RECORDS tab: `matches, wins, bestStreak, flawless, dayCount, dailyPlays, dailyWins, goalsDone, botRank, bestRank, heroWins`, flames (`levels`), secrets (`eggs`).
- Family roof on the lobby: `isUnlocked(hero)`.

**Marks.** `src/config/marks.js` (pure): a leaf is a function of the save; a parent shows a spark when a child does; no counts. Leaf: path; cleared by.
- New hero: HEROES, pod; pod on screen 600 ms.
- New toy, colour, design: HEROES, UPGRADE, tab, tile; that tab shown (today leaving the workshop clears all unseen).
- Upgrade newly affordable: HEROES, UPGRADE, UPGRADES; tab shown.
- New map: MAP, FREE DUEL, chip; tab shown.
- New card: BOOK, tab, card; card shown (`card:` keys in `seen`; held cards migrate as seen).
- Daily unplayed: TODAY card, tab; playing it, or midnight.

**By itself.** Launch: brand moment, arrival, then one sheet at most (a friend's challenge link; LATER parks it in the TODAY card this session). First roof of a day: the TODAY card flips to the new Daily. After a match: Result as today, then on the roof stars, one gift or hero beat, coins, goal lights; 1.6 s in all, any tap ends it.

**The one next thing.** PLAY names it. Besides it one pointer, by priority: challenge, new hero, new gift, upgrade affordable, Daily unplayed. Only its spark breathes; the hero glances at it every 8–10 s.

## What the first screen shows
World edge to edge, no right-half veil. Ledge y 322, to x 520; moon at 392,176. Sized for 800x360 type (×1.142). Weight in brackets.
- **Hero (5):** rig 220 at x 300, feet 322; poke rect 206,96,188,216. Turned to the player, empty hands; 70 % of the height; silhouette 8.5 to about 12.5 %.
- **PLAY (5):** 576,284,264,100. "PLAY" 32 px; "LEVEL n · UP TO +60".
- **TODAY card (3), glass:** 576,200,264,72. Round window with the Daily's map; "DAILY DUEL"; twist, result or lock; three goal lights.
- **Thought bubble (3):** circle 548,128 r 34; touch 514,94,68,68. The next gift in a ring that fills.
- **Rail HEROES, MAP, BOOK (2):** 48,96; 48,170; 48,244; each 64×64. Painted icon on a 44 px glass disc, word under.
- **Name tag (2), no box:** 196,328,208,56. "DOT" 24 px; "SKY SHIELD ⚡1".
- **Family roof (2):** 30 px stills, x 430..570, feet 372; one friend per opened hero; no tap.
- **Wallet, gear, brand mark (1):** as above.

9 tappables, 14 strings, PLAY 1.39 × the next box, boxes 15 % of the screen (38.5 % today).
```
BLIND DUEL                                  ★27 ●240 (⚙)
(H) HEROES           ____
(M) MAP     .---.  /moon\  o(gift)
(B) BOOK   ( DOT ) \____/        [(map) DAILY DUEL ●○○]
        ════╧═╧══════════        [        PLAY        ]
         DOT·SKY SHIELD ..friends[ LEVEL 5, UP TO +60 ]
```
Behind a tap: free duel (side mode); starting the Daily (its page shows rival and twist first); the goal list; the whole road; DAY n. Gone: door pictures, plate box, second "LEVEL n".

## Arrival
Clocks start at the first drawn frame. Input is live from frame one: a tap skips to the end and still presses what it hit. Cold start, ms:
- 0–160: black; the mark, centred, fades in, 0.92 to 1; the world is painted meanwhile.
- 400–780: a round opening grows from the stage (`decel`); the mark flies to the top left, 32 to 16 px.
- 520–700: the hero drops 28 px, lands with squash and ripple, then waves (`hello`, 0.8 s).
- 640–1010: rail (30 ms apart), bubble, TODAY card, wallet rise 8 px and fade in; PLAY last, 0.9 to 1, spring 0.15.

From a match: 0–225 the roof fades through, the hero lands (win hop after a win); rewards from 300. From a place: the travel reversed, 250 ms. The brand moment is for cold starts only.

## At rest
- Hero: breath, blink, glance, a quirk every 5–9 s; `dayKey` picks the day's greeting.
- PLAY shine: 900 ms every 6.5 s, paused under a finger. The only attention loop.
- Active spark: alpha 0.7–1 over 2.4 s; other sparks stand still.
- World as today; eyes in the dark only for unopened heroes; a shooting star about every 40 s.
- Friends: 2 px bob, out of phase.

## Touch
- Press: spring `fast` to 0.95 high, 1.02 wide, 90 % in 64 ms; action no sooner than 90 ms.
- PLAY press: the face sinks 4 px into its 6 px base; the glow shrinks 20 %.
- Release: spring `key` with a kick: peak 1.023 at 100 ms, settled by 240 (simulated). A new press takes over mid-motion.
- Locked: shake 3 px, two swings, 150 ms; lock glyph 1.2 to 1 in 200 ms.
- Hero poke: squash and ripple (`poke()`), eyes on the finger 900 ms; three in 2 s play its quirk.
- The hero looks at a pressed control and hops when PLAY is released.

## Change
- Stars: up to 6 glyphs fly from the hero's chest to the wallet star on arcs lifted 60–90 px; 520 ms each, 70 ms apart, from 300 ms after arrival. The count rises at each landing and bumps to 1.18 (180 ms); the bubble's ring fills with it.
- Gift reached: ring flash 200 ms, bubble pops (240 ms), the gift flies 600 ms into its door, the door bumps to 1.15 and its spark is born there.
- Coins: count up in 600 ms, after the stars; one bump.
- Goal lights: ring to check, 0.6 to 1, spring 0.3, 220 ms, 150 ms apart.
- NEW spark: 0 to 1, spring 0.3, 300 ms, with one ring 6 to 18 px fading over 400 ms.
- New hero: its still drops onto the family roof (380 ms, squash); the lead hero turns and waves.

## Travel between places and into a match
`Game.travel(name, payload, {kind, origin})`; `switchScene` stays synchronous. Opening a section, ms:
- Press +70: the target place is painted, inside the held press, into a shared cache that `enterBase` no longer clears.
- 0: copy the 2D canvas (the old screen without the lead hero), switch, draw the new scene under the copy.
- 0–300: the new place shows through a circle growing from the tapped door (`decel`); the lead hero hops (18 px arc) and scales to its spot, by position and camera.

Other moves:
- BACK: the place closes into its door, 250 ms, `accel`; the hero hops home.
- Tab: the copy slides 60 px out and fades, the new page slides in, 250 ms; the hero canvas follows by CSS transform.
- Into a match: PLAY sinks, the hero hops, the circle closes on it in 260 ms to arena black (the match's own look), then the match fade as today.
- Hero canvas: the lead keeps its slot; `exitBase` skips `clear()` during travel. Other rigs are drawn into the 2D copy in their own frame (as `snapshot()` does) and hidden. Sheets use the same freeze: the hero stays, dimmed under the veil.
- Sheet: veil 150 in, 75 out; opaque panel 0.94 to 1 from the tapped control, 225 ms.

## Motion system for the kit
```js
MOTION += sinkMs 70, enterMs 225, travelMs 300, backMs 250, tabMs 250, quickMs 75, brandMs 400,
  staggerMs 30, flyMs 520, flyGapMs 70, bumpMs 180, sparkMs 300, shineEveryMs 6500,
  squash 1.02, keySinkPx 4, hopPx 18, dropPx 28, slidePx 60;  pressScale 0.96 becomes 0.95
EASE += decel = bezier(0.05, 0.7, 0.1, 1), accel = bezier(0.3, 0, 0.8, 0.15),
  spring(b)(t) = 1 − e^(−6.9t)·(cos(w·t) + (6.9/w)·sin(w·t)),  z = 1 − b,  w = (6.9/z)·√(1 − z²)
  // overshoot 0.6 % at b 0.15, 4.6 % at b 0.3
SPRING = { key: { k: 320, c: 22, kick: 1.8 }, fast: { k: 3200, c: 104 } }  // mass 1, seconds
```
- `src/ui/motion.js` (new, pure, tested): `bezier`, `springStep(state, target, dtMs, spring)` in 4 ms steps, `timeline`, `arc`.
- `uiKit.js`: `kitPress` on springs; `arrive`, `fly`, `bump`, `spark`, `frameBar`, `sheet`, `leadPose`.
- `Game.js`: `travel`, `setHeroTransform`, `freezeHero`. `src/ui/nav.js` (new): tree, stack, travel kind; `back.js` reads it.
- `hero/dots/motion.js`: act `hello`, `lookAt(x, y, seconds)`; hero-layer entry fields `hello`, `look`.

## Sound and vibration
Vibration on press, sound on release. `voice()` gets a pitch factor. Event: sound; vibration.
- Small control: soft falling triangle tap; light. Tab: short high tick; light.
- Open a section: rising bloop with a ping (`pod_open`); light.
- BACK, close: the falling `back`; light.
- PLAY: `confirm`; medium.
- Locked: low falling tone (`pod_locked`); none.
- Hero poke: squeak, pitch ±2 semitones; light.
- Star lands: tick, a semitone higher each, the last a tink; none. Coins: `coin`, once; none.
- Gift: three-part chime; medium.
- New hero: `pod_open`, then `power_ready`; success.
- Opening at start: two soft notes, if audio already runs; none.

## REDUCE FLASHING behaviour
- Brand, opening, drop, stagger: the mark, then the finished roof, fade 150 each.
- Travel, tab, into a match: cross-fade 150, no black; hero placed at once.
- Press spring, sink, squash, shake: veil or stroke only, as today.
- Pop-ins, sparks: fade 150; no ring, no breathing.
- Flying stars and gift: values change at once; the number is tinted 150 ms.
- Shine, shooting star, bob, wave, glance: off. Sheet: fade only.
- Sound and vibration stay.

## Build plan
Code paths are relative to `D:\Games\Bullet-Dodge-Arena\.claude\worktrees\elated-aryabhata-0104be\src\`. In order, one owner per file. Each: `npm test`, build, `lint:design`, films. 1–4 go to the phone for a verdict before 5–7.
1. **Motion core.** `tokens.js`, `ui/motion.js`, tests. Check: bezier ends at 0 and 1; release peak 1.02–1.03, settled by 300 ms.
2. **Touch.** `uiKit.js` (press, key, locked), `haptics.js`, `AudioManager.js`, `synthAudio.js`. Check: film `down=play` shows 3+ different frames in 80 ms, a release above 1.0.
3. **Travel, nav.** `Game.js`, `ui/nav.js`, `back.js`, `uiKit.js` (enter, exit, lead slot). Check: door films show no dark frame and the hero in every frame; every scene has a parent.
4. **Roof.** `MenuScene.js`, `menuWorld.js`, `ui/homeParts.js`, `hero/dots/motion.js`, `versusHeroLayer.js`, `menuLayout.test.js`, DESIGN.md, DESIGN-DIRECTION 5.1, 7, 12, 13. Check: three sizes; touch 56/10; PLAY 1.3 × or more; a tap in the brand moment starts the match; p95 under 7 ms.
5. **Page frame.** `uiKit.frameBar`; Hall, Workshop, Levels, Duel, Book, Settings, GameOver scenes. Check: BACK, wallet and tool on the same rects everywhere.
6. **Marks, rewards.** `config/marks.js`, `progress.js` (seen keys, migration), the after-match part of `MenuScene.js`, clearing in the pages. Check: a leaf clears alone; an old save shows no spark; the count changes only in a landing frame.
7. **New pages.** `TodayScene.js`, `ui/todayWorld.js`, RECORDS in the Book, `main.js`, `dev/screens.html`. Check: every number equals the save in three fixture saves; all features within 2 taps.

Risks:
1. The live rig kept across scenes and the WebGL copy into 2D on a real phone. Fallback behind a flag: the frozen hero in a cross-fade.
2. A place's first frame (12–37 ms; hall spikes of 69–300 ms, cause unknown) stutters where motion shows most. Trace the hall first; measure on the phone.
3. The roof breaks approved rules (grid, stage rect, "nothing loops") and their tests: the owner's yes first. Against noise: one loop, one pointer, 1.6 s of rewards.

## What I deliberately left out
- A dock on every page: in 411 px it costs every place a strip.
- Idle parallax, count badges, launch pop-ups, hiding sections from beginners.
- A "collect" tap for gifts and a send-a-challenge page: both need new save state.
- A tappable wallet, flying coins, streak pressure, timers.
- Shop, accounts, friends list, rankings: none exist.