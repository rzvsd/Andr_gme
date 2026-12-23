## One-line idea
One house with five rooms: a frame that never moves (a rail of five sections under the left thumb, a top bar with stars, coins and settings), a lobby where the hero stands in its world beside one big PLAY key, and one card that always names the one next thing.

## The menu map
**Frame, the same on every menu screen** (not in a match, not on Result). Left thumb moves, right thumb acts, as in a match.

| Part | Rect x,y,w,h | Holds |
|---|---|---|
| Rail | 48,20,72,364; keys 72x64 at y 20, 95, 170, 245, 320 | HOME · PLAY · HEROES · STARS · BOOK: glyph 26 px over a 12 px word; a soft mint pill marks the section; a dot means something new below |
| Back slot, title | 132,20,112,56; title from x 256, 24 px | Home: wordmark, 16 px. Elsewhere BACK, labelled with where it goes ("HOME", "HALL"), then "HEROES · DOT" |
| Stars | 548,20,104,56 | count; opens STARS |
| Coins | 662,20,104,56 | count; opens the upgrades of the hero in use |
| Gear | 784,20,56,56 | SETTINGS; BACK returns to the caller |

**Tree.** Depth 0 lobby, 1 section, 2 page; then a sheet (a card over the place, to read and close).

```
HOME 0
PLAY 1 (NEW: four picture cards)
 ├ LEVELS      → level map 2 (today's; BACK → PLAY)
 ├ DAILY DUEL  → match; once played: result sheet [SHARE]. Shows rival, rank, twist, tomorrow's map
 ├ FREE DUEL   → page 2: 3 maps, the 6 robot ranks (now, best), secrets found per map
 └ FRIEND      → sheet: a challenge from a link (kept for the session), or send today's Daily
HEROES 1 = the hall, 8 pods
 └ hero page 2 = today's workshop: tabs UPGRADES · TOYS · COLOURS · DESIGNS in a row at y 86,
   night lights on every tab, NEW record line: wins with this hero, gold card at 10, glow at 50
STARS 1 (NEW): left TODAY (three goals with bars, the Daily row); right STAR ROAD (all 14 gifts as stops)
 └ gift sheet: picture, "AT 30", USE IT → its tab or its map
BOOK 1: tabs HEROES · MOMENTS (today's Star Book) · RECORD (NEW)
 └ card large (today's)
SETTINGS (gear, from anywhere)
```

Data of the new parts: PLAY (`nextLevel`, `levelFor`, `dailyFor` today and tomorrow, `botRank`, `bestRank`, `eggs`); STARS (`ROAD`, `stars`, `goals`, `daily`); RECORD (`matches`, `wins`, `bestStreak`, `flawless`, `dayCount`, `days`, `dailyWins`, `goalsDone`, `heroWins`, `levels`, `met`).

**Taps from Home:** PLAY next level 1; hall 1 (rail); workshop 1 (the hero's name); level map 1 (strip over PLAY); Daily 1 as the NEXT card, else 2; free duel 2; goals 1; road 0 (NEXT) or 1; settings 1; coins 0. "DAY n" moves to RECORD.

**Moving.** The rail jumps to a section from anywhere. BACK and Android Back go one level up the tree, never "where I was" (only Settings and a large card return to their caller). Home is at most two BACKs away.

**Marks.** New `config/marks.js`, pure functions of the save. A leaf is an owned hero, toy, colour, design, map or card not in `seen` (cards as `card:<id>` in the same list). It lives where the thing is used; each parent shows a dot while a leaf below shows: rail HEROES → pod → tab TOYS → tile NEW. On screen for 400 ms means seen; the parents recount. Seen is per tab (today, leaving a place clears marks never looked at). Things to do make no dots; they go to the NEXT card.

**The one next thing.** `nextThing(progress, today)`, first hit: a friend's challenge · new hero · new gift · an upgrade the coins can pay (hero in use) · Daily unplayed · a goal one step from done · new card · else the road ("3 TO GO · TOY WINDMILL" with its bar). A tap goes to the thing itself.

**By itself.** Launch: brand moment, lobby, then at most one sheet (a friend's challenge from a link). After a match: Result as today; then the hero reacts, stars and coins fly in, dots pop on the rail, NEXT turns. No other popup.

## What the first screen shows
The frame as above (HOME lit; wordmark 16 px after arrival; counters without boxes), and:

| Element | x,y,w,h | Content | Weight |
|---|---|---|---|
| Hero | feet 318,322; rig 204 (272 tall, 66 % of the height; silhouette about 11 %, today 8.5); touch 196,86,244,232 | hero in use, empty hands (`arm: null`), turned to the player; a tap pokes it | 5 |
| Ledge, big light | ledge y 322 to x 500; light 318,186 | in the world picture (`stage`, `light` are parameters already); the right-half veil goes | – |
| Name | touch 196,328,244,56 | "DOT ›" 24 px, "SKY SHIELD · ⚡1" 12 px, no box; opens the hero page | 2 |
| NEXT | 572,96,268,88 | 64 px picture of the real thing, kicker, title 16 px, one line or the road bar | 3 |
| Road ahead | 572,202,268,56 | island strip: the next three stops, the hero's marker, "LEVEL 5 · MORE ARMS"; opens the level map | 2 |
| PLAY | 572,268,268,116 | "PLAY" 32 px, "LEVEL 5 · UP TO +60" | 5 |

PLAY is 31,088 px²: twice today's, 1.32 times NEXT. Boxes cover 26 % (today 38.5); 16 strings (today 28).

Behind a tap: the three doors (rail and hero's name do their work; the places were stamps here); FREE DUEL and a played Daily (side modes, in PLAY); TODAY and the road line (in STARS; NEXT shows the nearest); the SETTINGS pill (a gear).

```
┌────┬─────────────────────────────────────────────────────┐
│HOME│ BLIND DUEL                       ★27    ●240    ⚙   │
│PLAY│            ( moon )           ┌ NEXT ─────────────┐ │
│HERO│          ╭─────────╮          │▣ NEW TOY·WINDMILL │ │
│ ES•│          │  HERO   │          └───────────────────┘ │
│STAR│          │         │          ┌ LEVEL 5·MORE ARMS ┐ │
│ S  │          ╰─────────╯          ┏━━━━━━━━━━━━━━━━━━━┓ │
│BOOK│ ═════════ ledge ═════════     ┃       PLAY        ┃ │
│    │       DOT ›  SKY SHIELD       ┃ LEVEL 5 · UP TO +60┃ │
└────┴───────────────────────────────┗━━━━━━━━━━━━━━━━━━━┛─┘
```

## Arrival
Clocks start at the first drawn frame, not in `onEnter`.

**Cold start** (`transition.from` empty). The game is fought in the dark, so the brand is eyes in the dark.

| ms | What |
|---|---|
| 0 | black; the hero's two eyes open at 318,178 (2D, in its tint). PLAY's rect takes taps from this frame |
| 160 | wordmark 56 px rises 8 px under the eyes, fades in over 240; one blink at 440 |
| 520 | lights on: the world fades in, 300, `EASE.enter` |
| 560 | the hero drops 40 px (`SPRING.drop`); the eyes become the rig by 700; it lands at 760 with a squash |
| 700 | wordmark shrinks into its bar slot, 200 |
| 760 | rail keys from the left, 24 px, 30 apart; counters |
| 880 | NEXT, then the road strip: rise 12 px, 40 apart |
| 960 | PLAY last: scale 0.9 → 1, `outBack`, 300; one shine at 1260 |

A tap before 520 jumps to 520. The dark also covers the 84–92 ms first frame and the shader build.

**From a match.** 0: Result dissolves, 150; the frame is there already. 150: win hop after a win, a nod after a loss. 300: stars fly from the hero to their counter; coins follow 80 ms after the last star. Then dots pop, 120 apart, and NEXT turns. PLAY works throughout.

**From a place.** The 200 ms mirror of going there; nothing counts.

## At rest
Always: breath, blink, glance (the rig's own), 26 specks, eyes in the dark, fan or clock, the aura (5.6 s). An idle director gives one 2D actor a turn every 4 s in a 12 s round: PLAY shine (900 ms); the marker on the road strip hops (300 ms); the hero looks at PLAY or NEXT, with a quirk every third round. A NEW dot on NEXT pulses once every 8 s. A touch pauses the round; after 60 s without one, only breath, blink and the world go on.

## Touch
- **Down**, in the same frame as sound and vibration: spring to scaleY 0.94, scaleX 1.02 (`SPRING.press`, 9 Hz, damping 1: 90 % in 70 ms); veil 10 %; PLAY's face sinks 4 of its 6 px base.
- **Release**: `SPRING.release`, 5.5 Hz, damping 0.35: peak 1.019 at 97 ms, still by 280 ms. One integrator per control in `tickPress`, so a second tap continues from the current value and speed.
- **Locked**: today's shake (3 px, 150 ms), the lock hops 4 px, the reason shows for 2 s ("AFTER 1 DUEL").
- **Hero poke**: `motion.poke()` (squash, ripple), eyes turn to the finger for 1.2 s (a new `look` entry feeding `lookTo`), its own voice. The third poke inside 2 s plays a quirk.

## Change
- **Stars, coins**: min(6, gain) glyphs on curves lifted 60–90 px, ±20 px scatter, 420 ms each, 55 apart. Each landing adds its share and bumps the counter to 1.18 (`SPRING.bump`); the last sets the exact number. Spending runs the other way, counter to card.
- **NEW dot**: r 5, mint, 2 px dark ring; pops with `outBack(3.4)` (30 % over) in 220; leaves in 120.
- **NEXT turns**: scaleY 1 → 0 (110), swap, 0 → 1 (110).
- **A newly opened hero**: Result shows its card (today). Lobby: NEXT says "NEW HERO · ZIP" with its still; HEROES gets its dot. The tap lands the camera on its pod: glass lifts in 400, win hop 1600, the power demo plays. Once.

## Travel between places and into a match
One mechanism, `Game.startTravel({ to, payload, kind, focus })`:
1. **Out, 110 ms** from the release, the old scene still live: the key springs; heroes the next screen does not show are swapped for their cached 2D stills (`StillCache`), or fade.
2. **Switch**, synchronous as today; the 2D canvas is copied once into a kept canvas (the shot).
3. **In**: the new scene draws through a camera (a 2D transform, and the same matrix as a CSS transform on `#hero-canvas`); the shot dissolves over it in 140 ms; rail and bar are drawn last (optional `scene.renderFrame`), so the frame never moves or blinks. No black frame is left.

| Kind | When | What moves | ms |
|---|---|---|---|
| section | rail | new content comes 24 px along the rail's direction | 240 |
| down | pod, card, strip, hero's name | the camera starts on `focus` (the tapped rect, or the hero) and opens to the whole place | 260 |
| up | BACK | the shot shrinks into the rect it came from and fades; the parent settles 1.03 → 1 | 200 |
| sheet | read and close | veil 150; an opaque panel grows 0.9 → 1 from the tapped control; out 120 | 220 |
| match | PLAY | rail leaves left, bar up, column fades (160); the camera pushes 1.12 on the hero; the match's first frame dissolves in (200) | 360 |

Tap to rest 370 ms; input is live from the switch.

Hero canvas: the hero in use is slot `lead`, never destroyed between menu scenes, so Home → hero page → hall is one rig carried by the camera; the CSS matrix bridges the rig sizes. Under a sheet the rig is swapped for its still. In waits for `isBuilt` of its heroes, at most 120 ms. Place pictures are painted ahead while Home idles and survive `enterBase`.

## Motion system for the kit
`theme/tokens.js`:
- `MOTION`: outMs 110, inMs 260, sectionMs 240, backMs 200, sheetInMs 220, sheetOutMs 120, dissolveMs 140, staggerMs 30, flyMs 420, flyGapMs 55, dotMs 220, turnMs 110, shiftPx 24, dropPx 40, pressScale 0.94, pressWide 1.02, keySinkPx 4, idleRoundMs 12000.
- `EASE.enter` = bezier(0.05, 0.7, 0.1, 1); `EASE.exit` = bezier(0.3, 0, 0.8, 0.15); `EASE.outBack(t, c)` = 1 + (c+1)(t−1)³ + c(t−1)²: c 1 overshoots 3.7 %, 1.7 10 %, 3.4 30 %.
- `SPRING` (Hz, damping z): press 9, 1; release 5.5, 0.35; bump 7, 0.5; pill 6, 0.7; drop 3.2, 0.45. `springAt(t, f, z)` = 1 − e^(−zωt)(cos ω_d t + z/√(1−z²) · sin ω_d t), ω = 2πf, ω_d = ω√(1−z²).

New `ui/motion.js`: `Spring`, `stagger`, `Flight`, `IdleDirector`, `move(full, calm)`. New `ui/nav.js`: the tree, `go`, `back`. New `ui/frame.js`: rail and bar as controls and one cached picture. `uiKit.js`: `kitPress` on springs, `counter`, `sheet`, `mark`. `Game.js`: `startTravel`, `renderTravel` (replaces `renderSceneFade`), `setHeroTransform`.

## Sound and vibration
Fired on press down, through bus events (`ui_press`, `ui_go`, `ui_back`, `ui_locked`, `ui_reward`) that `AudioManager` and `haptics.subscribe` both hear. All voices exist in `synthAudio.js`.

| Event | Sound | Vibration |
|---|---|---|
| any key | `tick`, short and high; rail keys `tap`, lower, woody | light |
| PLAY | `confirm`, then the two rising notes of `power_ready` | medium |
| into a page | `bloop`, a rising blip | – |
| BACK | `back` (id `back` joins its list) | light |
| sheet in, out | `pfft`, `pat` | – |
| locked | `pod_locked`, a falling note | light |
| poke | the hero's voice | light |
| star, coin lands | `tink`, `tick`, a semitone up each; `coin` last | light, last only |
| NEW dot | `pop` | – |
| pod opens | `pod_open`, `chime` | success |
| lights on, landing | `power_ray` chord, quiet; `thud` | – |

## REDUCE FLASHING behaviour
`move(full, calm)` is the one switch. Travel of every kind: the shot cross-fades in 150 ms, no camera. Cold start: wordmark and world fade in together, 150 ms, everything in place. Press: veil only, as today. Springs, pill, NEXT turn, dot pop: cuts. Flying stars and coins: the number fades to its new value in 150 ms. Hero drop and win hop: a fade, still pose. Idle: only the rig's reduced breath. Sound and vibration stay.

## Build plan
| # | Package | Owns | Check |
|---|---|---|---|
| 0 | Rules: Home grid, loops, stage, frame | `DESIGN.md`, `harness/DESIGN-DIRECTION.md` | the owner's yes |
| 1 | Tokens, motion | `theme/tokens.js`, `ui/motion.js` | `springAt` peak 1.019 at 97 ms; lint |
| 2 | Marks, next thing | `config/marks.js` | each fixture gives one next thing; parents follow leaves |
| 3 | Nav, Back, scene list | `ui/nav.js`, `platform/back.js`, `main.js` | every route is two BACKs from Home |
| 4 | Travel | `core/Game.js`, `versusHeroLayer.js`, `index.html` | film of a tap: no black frame; frames under 7 ms |
| 5 | Kit, frame | `ui/uiKit.js`, `ui/frame.js`, `AudioManager.js`, `haptics.js` | film `down=play`: frames at 20, 40, 60 ms differ; same frame rects in every hit list |
| 6 | Lobby, arrival, idle | `MenuScene.js`, `ui/menuWorld.js`, `dev/screens.html` | layout test (PLAY 1.3 times, 25 strings, 48 px, three sizes); a tap 100 ms into a cold start starts the match |
| 7 | PLAY | new `PlayScene.js`, `DuelScene.js`, `LevelsScene.js`, `ui/islandWorld.js` | card texts equal the save |
| 8 | HEROES | `HallScene.js`, `WorkshopScene.js` | mark path test; shots at three sizes |
| 9 | STARS, BOOK, RECORD, Settings | new `StarsScene.js`, `LanternBookScene.js`, `SettingsScene.js` | 14 stops equal `ROAD`; numbers equal the save |

0 to 5 in order, each with unit tests; 6 to 9 side by side.

Risks:
1. The rail takes 72 px from every place: hall, hero page and island must be laid out again and still read at 800x360. Fallback: a 56 px rail without words inside pages.
2. Travel: the shot copy and a place's first frame (12–37 ms today) fall together, and the CSS matrix must match the 2D camera frame for frame. Without ahead-painting it stutters on a phone.
3. Old saves: every card and item would count as new on the first run; `seen` needs a one-time seeding. RECORD and STARS must not be padded to look rich.

## What you deliberately left out
- Hiding sections on day one: it breaks the two-tap rule; a locked thing should be shown.
- A mode switch on PLAY: PLAY is always the next level.
- "Collect" taps on the Star Road: gifts stay automatic, no new save state.
- Parallax layers, live blur, swiping between sections (it fights the Android back gesture).
- Sharing a hero by code: no receiving side yet.
- Shop, pass, timers, streak pressure, accounts, anything online.