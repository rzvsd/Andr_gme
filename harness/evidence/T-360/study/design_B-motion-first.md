## One-line idea
One house, one lens: the hero stands on the roof, the five sections are lit round windows under it, a top bar never moves, and every journey is one lens that opens from what you tapped and closes back into it, on one spring kit.

## The menu map
```
LOBBY (the roof)                                        taps
├ PLAY key: match, next level                            1
├ NOW card: the one next thing, e.g. start the Daily     1
├ hero: poke. Name sign: WORKSHOP of that hero           1
├ top bar: ★ to ROAD, coins to WORKSHOP, gear: SETTINGS  1
└ five windows = sections
   MAP     Level Map: island pages, level ticket         1
   DUELS   NEW hub: DAILY, FREE DUEL (map page),
           FRIEND'S CHALLENGE; six robot ranks           1, 2
   HEROES  Hall, then Workshop (4 tabs, night lights)    1, 2
   ROAD    NEW: Star Road, 14 gifts + TODAY, 3 goals     1
   BOOK    Star Book: HEROES, MOMENTS, RECORDS (NEW)     1, 2
```
Depth: lobby, section, page, sheet. Result stays as it is.

**On every menu screen, top bar y 20..76:** slot A `48,20,112,56` BACK (lobby: wordmark, no control); title at x 184, page tabs after it; ★ count `640,20,62,56`; coin count `712,20,62,56`; slot X `784,20,56,56`: gear on the lobby, HOME elsewhere. BACK returns the way the player came (a stack in Game), by the reversed move. Band changes: Hall drops the STAR BOOK pill; Workshop drops the HEROES pill, its tabs run 170..630; Levels moves TO LEVEL n into the ticket; Book tabs move to 330..630.

**New sections, true data:**
- DUELS: `dailyFor()` today and tomorrow, `daily.played/won/score`, `equipped.map`, `botRank`, `bestRank`, the `dailyChallenge()` link once the Daily is played. Locked until the first duel.
- ROAD: `ROAD`, `roadProgress(stars)`, `goals.ids/counts/done`. Gifts arrive at once, as today.
- RECORDS: matches, wins, bestStreak, flawless, dayCount (DAY n moves here), the last 28 `days`, `heroWins`, dailyWins, goalsDone, eggs, met.

**Marks** (`src/config/marks.js`, pure functions of the save). Leaves: unseen hero, toy, colour, design, map, card (new keys `map:id`, `card:id` in the existing `seen` list), Daily unplayed. A parent shows one mint dot when a child does: NEW tag on the thing, dot on its tab, dot on its window; the NOW card names the top one. A leaf clears only when it is shown itself. "Upgrade affordable" is no dot: a gold line under the coin count.

**By itself:** after launch the brand moment, the arrival, then at most one sheet (a friend's challenge from a link). After a match, in this order: stars fly, coins fly, a reached gift pops in the ROAD window, a new hero appears in the HEROES window, the NOW card turns. Any tap ends the show.

**NOW card, the first that is true:** new hero to meet; Daily unplayed; a goal one step from done; an upgrade the coins can buy; next gift and the stars missing; Daily result, new tomorrow.

## What the first screen shows
| Element | x,y,w,h | Content | Weight |
|---|---|---|---|
| World | whole view | no right veil; light at 236,176; roof edge y 292 to x 556 | 3 |
| Hero | feet 236,292, rig 200 (about x 100..430, y 22..292) | head breaks the empty top band; about 10.5 % of the screen by my estimate (8.5 today) | 5 |
| Name sign | 384,232,160,56, no box | DOT 24 px, SKY SHIELD, level | 2 |
| Wordmark | 48,40, 16 px | BLIND DUEL | 1 |
| ★, coins, gear | top bar slots | 27, 240 | 2 |
| Five windows | Ø 56 at x 48, 114, 180, 246, 312, y 316; label 12 px at y 381 | MAP (island, boat), DUELS (map of the day), HEROES (pods), ROAD (next gift, progress as its ring), BOOK (card) | 3 |
| NOW card | 600,176,240,88, glass | picture 64, title 16 px, one line | 3 |
| PLAY | 568,280,272,104 | PLAY 32 px, LEVEL 5, UP TO +60 | 5 |

PLAY is 1.34 times the NOW card. Boxes cover 17 % (38.5 today); at most 17 strings; 11 targets plus the hero, each 56 or more, gaps 10 or more; at 800x360 a window is 49 real px.

Behind a tap, because no session needs them at once: TODAY and the road strip (ROAD; the next gift stays as that window's picture), FREE DUEL (DUELS), the Workshop door (sign, coins). Gone: the second LEVEL n, door footers, hero copies, the plate box.
```
 BLIND DUEL                                  ★27  ●240  (gear)
          .-'''-.
         (  HERO )  moon                open sky, eyes blink
          '-...-'     DOT                  [ NOW: DAILY DUEL #23 > ]
 ===== roof =====================
 (MAP)(DUELS)(HEROES)(ROAD)(BOOK)        [    PLAY   LEVEL 5     ]
```

## Arrival
Clocks start at the first drawn frame F. Input is live from F: a tap snaps everything to its end, a tap on PLAY plays.

| Cold start | ms from F |
|---|---|
| World fades from black, the light first | 0–240 |
| Mark BLIND DUEL, 56 px, centre: letters rise 14 px, 22 apart | 60–480 |
| Hero drops 140 px (CSS), lands with a squash | 520–900 |
| Mark shrinks along an arc into its top-bar place | 620–900 |
| PLAY grows 0.8 to 1, soft spring; one shine at 1300 | 640–1020 |
| Windows light left to right, 36 apart; NOW slides 24 px; counts fade | 820–1180 |

From a match: fade-through 150, all parts present, rewards from 300, win hop if won. From a place: the lens closes and the hero lands; no stagger. The mark never replays.

## At rest
- Hero: breath, blink, glance, a quirk every 5–9 s as today; new: it looks at the last touched control for 1.2 s; after 12 s untouched it looks at PLAY, then at the player.
- World: specks, far eyes, fan or clock as today; new: one of six far windows switches every 3–7 s; a shooting star every 25–40 s.
- Windows: inner light 0.85–1 on periods of 5–7 s; the boat bobs.
- PLAY: glow 0.85–1 over 4.2 s; shine every 7 s, never under a finger.

## Touch
- Down: critically damped spring: 56 % at 33 ms, 89 % at 66, 96 % at 90. Width −3 %, height −6 %, anchored at the bottom. PLAY's face sinks 4 px into its 6 px base. The action still waits 90 ms.
- Release: toy spring (ζ 0.32, period 180 ms): 102.1 % at 90 ms, 99.3 % at 180, still by 380. A new press in flight keeps its speed (stepped in `update`).
- Locked: shake 5·e^(−t/90)·sin(2πt/70) px for 280 ms, the lock hops 3 px.
- Hero poke (circle 236,170, r 100): the existing `poke()` squash and ripple, eyes on the finger 1.2 s, its voice. Third poke within 1.5 s: its quirk; fifth: the win hop.

## Change
- Stars, then coins: up to 6 glyphs leave the hero's chest, burst 24 px in 120 ms, fly 520 ms on a curve lifted 90 px, 55 apart. On each landing the number steps, the count bumps 1.18 to 1 (toy spring), `tick` sounds a semitone higher, the ROAD ring grows by that share.
- NEW dot: 0 to 1.3 to 1 in 300 ms, one ring 5 to 16 px fading over 400, then still. Seen: shrinks in 150.
- Gift reached: ROAD window 1 to 1.25 to 1, its picture cross-fades to the next gift in 200, a dot lands on HEROES, the NOW card flips in 220.
- New hero: in the HEROES window its still turns from dark shape to colour in 300; NOW says MEET ZIP; the lens lands on its pod, the glass lifts in 400, win hop, power demo.

## Travel between places and into a match
Grammar: **lens** between lobby and section, **slide** between pages of a section, **sheet** for details, **iris** into a match.

| Lens in | ms |
|---|---|
| Hero jumps into the tapped window: hero canvas by CSS to the window centre, scale 0.15, opacity 0 at the end | T to T+110 (T: the action fires) |
| Copy the 2D frame to `game.leaving`; `switchScene` | T+110 |
| Clock starts at the place's first drawn frame. A circle grows from r 28 at the window to the far corner, decelerating; the old frame stays outside it, pushed in 6 %; the window's small picture grows with it and dissolves by 45 %; the place settles 1.08 to 1 | 0–300 |
| Place parts rise 8 px, 30 apart; its heroes fade in over 140 | from 135 |

- BACK: place heroes fade in 90; copy and switch; the lobby is live underneath and the place shrinks inside the closing circle into its window (240); the hero jumps out on a soft spring (300) and lands with a squash. Input belongs to the new screen from the switch, so a fast BACK just reverses.
- Slide: the old frame moves 48 px and fades in 110; new parts come 24 px from the other side over 220; heroes fade through.
- Sheet: grows from the tapped control 0.86 to 1 (soft spring, 220), solid from its first frame; out in 120. Lobby sheets stand at x 392..840, so the hero stays and watches.
- PLAY: the face sinks, the hero squashes; a dark iris closes on the hero (the rig stays lit inside it) in 240, the hero canvas fades 60, switch at T+300; the match opens through the same lens. A second tap skips it.

## Motion system for the kit
`MOTION` adds `downMs 110, springMs 380, squashX 0.03, squashY 0.06, sinkPx 4, leaveMs 110, lensMs 300, lensBackMs 240, slideMs 220, sheetMs 220, sheetOutMs 120, irisMs 240, staggerMs 36, flyMs 520, flyGapMs 55, popMs 300, dropPx 140, shineEveryMs 7000, breatheMs 4200`.
`EASE` adds `out = bezier(0.05, 0.7, 0.1, 1)` for arriving, `in = bezier(0.3, 0, 0.8, 0.15)` for leaving, `std = bezier(0.2, 0, 0, 1)` for moving on screen, and
`spring(ms, ζ, period) = 1 − e^(−ζ·ω0·ms) · (cos(ωd·ms) + ζ/√(1−ζ²) · sin(ωd·ms))`, `ωd = 2π/period`, `ω0 = ωd/√(1−ζ²)`.
Presets: `toy (0.32, 180)` for small parts; `soft (0.6, 420)` for hero, PLAY and sheets (9.5 % over); full screens use `out`, no overshoot.
- New `src/ui/motion.js`: `Spring` (`step(dt)`), `springAt`, `bezier`, `Timeline` (named cues, `snap()`), `stagger`, `arc`, `lensPath`.
- `src/ui/uiKit.js`: spring `kitPress`, `arrive(ctx, cue, paint)`, `frame()` (top bar and its controls), `sheet()`, `fly()`, `mark()`.
- `src/core/Game.js`: `travel(name, payload, { kind, origin })`, `back()`, the stack, `renderTrip()` beside `renderSceneFade`, `setHeroTransform()`.

## Sound and vibration
All voices exist in `synthAudio.js`. Picture, sound and buzz start in the same frame.
- Finger down: no sound, light buzz.
- Window, NOW card: `pod_open`, two rising notes. BACK, HOME: `back`, falling. Tab: `tick`. Sheet in, out: `bloop`, `tap`.
- PLAY: `confirm` over a low `thud`, medium buzz.
- Locked: `pod_locked`, light buzz twice.
- Star lands: rising `tick`, the last `chime`. Coin lands: `coin`, light buzz on the last.
- NEW dot: `chirp`. Gift, new hero: `power_ready`, success buzz.
- Poke: the hero's voice, light buzz. Hero lands: `pat`, light buzz.

New: bus event `ui_down`, id `back` in the back list, a detune argument for the rising `tick`.

## REDUCE FLASHING behaviour
Lens, slide and iris become a 150 ms cross-fade from the copied frame. The hero canvas changes opacity only. Press: highlight only, as today. Arrival: all parts fade together in 150; the mark fades in, holds 400, cuts to its place. Counts change at once with a 150 ms colour fade; nothing flies, no ring. Rest loops stop; the hero keeps breath and blink. Sound and vibration stay.

## Build plan
1. **Motion core.** `src/theme/tokens.js`, new `src/ui/motion.js`, `tests/motion.test.js`. Check: spring peak 1.021 ± 0.003 at 90 ms, still by `springMs`; design lint passes.
2. **Touch.** `src/ui/uiKit.js`, `src/platform/haptics.js`, `src/audio/AudioManager.js`. Check: film `down=play` shows three different frames within 66 ms and one above 100 % after release.
3. **Travel.** `src/core/Game.js`, `src/platform/back.js`, `index.html`, kit enter and exit, a module cache for place pictures (three kept, no repaint on entry). Check: film of a window tap: no dark frame, the circle grows every frame, BACK mirrors it; p95 frame under 7 ms.
4. **Frame and marks.** Kit `frame()`, new `src/config/marks.js` with tests, the bands of Hall, Workshop, Levels, Duel, Book, Settings. Check: ★, coins and slot X on identical pixels in seven shots; clear-on-visit tests.
5. **Lobby.** `src/scenes/MenuScene.js`, `src/ui/menuWorld.js`, `src/ui/doors.js`, `DESIGN.md`, `harness/DESIGN-DIRECTION.md`. Check: layout test (56 and 10, PLAY at least 1.3 times, at most 25 strings), three sizes, cold and after-match films (a count changes only on a landing frame).
6. **New pages.** `src/scenes/DuelsScene.js`, `src/scenes/RoadScene.js`, RECORDS in `LanternBookScene.js`, `src/main.js`, `dev/screens.html`. Check: every number equals the save for seeds first, mid and rich; a test walks the controls: each of today's actions within two taps, PLAY in one.
7. **Phone run.** 20 journeys with the FPS overlay, worst 55 or more.

Risks:
1. The hero layer lies above everything and moves only whole. If the CSS jump stutters in the phone's WebView, the fallback is an 80 ms fade-through.
2. A place's first frame costs 12–37 ms and the hall spikes to 69–300 ms, cause unknown: find it first. The copied frame adds about 6 MB, the place cache about 15.
3. Today's rules forbid this lobby (12-column table, "nothing loops", nothing 2D over the stage, no 56 px mark). The owner has to agree before step 5.

## What you deliberately left out
Parallax world layers, a bouncing PLAY, numbers on lobby dots, a collect tap, streak or timer pressure, swiping between sections, a card that rotates by itself, one rig that walks between places (the jump is cheaper), anything with money, accounts or a server.