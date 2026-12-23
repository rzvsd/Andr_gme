Code under `D:\Games\Bullet-Dodge-Arena\.claude\worktrees\elated-aryabhata-0104be\src\`. Film sheets: `<scratch>\wf1\motion-audit\sheet-<label>.png`.

## What moves today

| Event | What happens | ms | Easing | Where |
|---|---|---|---|---|
| Press down | 4 % shrink, grey veil, in one frame; action waits 90 ms | 0 | step | ui/uiKit.js:241, 612, 633 |
| Release | eases back; unseen when the tap navigates | 180 | outQuad | ui/uiKit.js:634 |
| Scene switch | hard cut; black fades off the new scene, hero canvas opacity follows | 150 | outQuad | core/Game.js:104, 304-330 |
| Home entrance (cold, after match) | right column fades and rises 8 px as one block; hero opacity | 250; 300 | outQuart; outQuad | scenes/MenuScene.js:119, 310-314, 346 |
| After a match | star count, bar; goal check | 400; 150 | outQuart, inOutCubic; outQuad | scenes/MenuScene.js:360-363, 491 |
| Dialog | scrim; panel fade with 8 px rise; close fade | 150; 250; 150 | outQuad; outQuart | ui/uiKit.js:1030-1040 |
| Hero under a dialog | removed in one frame; back by opacity | 0; 150 | outQuad | scenes/MenuScene.js:336-347 |
| PLAY shine; stage aura | light band; alpha 0.6-1 | 900 every 5200; 5650 loop | inOutCubic; sine | ui/uiKit.js:746, 932 |
| Hero idle | breath 1.4 %, blink, glance, a quirk every 5-9 s | loop | springs | hero/dots/motion.js:204, 244-249, 278 |
| World | 26 specks, 5 blinking eye pairs, fan or clock | loop | linear | ui/menuWorld.js:184-231 |
| Sound | "confirm" on PLAY, else one "click" | 35-180 | none | audio/AudioManager.js:25-36 |

`hero/aliveLayer.js` drives only the old lab rig, not the menus.

## Stiff or missing, ranked

1. **Travel is a cut to black, the same both ways.** tolevels: Home at 64 ms, full black at 94, map complete at 244. tohall 160-340; toworkshop, hallback, levelsback 94-244. Dot stands on nearly the same spot on Home and in the workshop, yet vanishes and ghost-fades back (toworkshop 124-214).
2. **The hero pops.** Under a dialog it is gone in one frame (todayopen 64 to 94) and returns only afterwards, see-through (todayclose 274-364). Hall pods fill one per frame, no fade (tohall 280-430). Home without its hero at tohall 160 and playgo 160 is probably a film artefact (clock stopped between frames).
3. **Cold start has no arrival.** cold (dev server; only the jump counts): black at 3375, complete Home at 3559. Measured: scene entered at 518 ms, first frame took 92 ms under black, the second (680) showed the entrance 98 % done.
4. **The press is dead.** doordown, playdown: unpressed at 0, fully pressed at 20, identical to 140. No overshoot, the PLAY face does not sink, no vibration, BACK sounds like any click.
5. **Rewards end before the eye arrives.** aftermatch (simulated return): stars 27 to 33 done by 200 ms, 150 of it under the fade; coins jump 240 to 270 at 40; the prize label swaps at 240; no hero reaction; still from 280.
6. **Home at rest is a dashboard.** rest 900-3900: identical frames but one blink (2100). Tiles, road, coins, title never move; Dot ignores touches.
7. **Dialog is thin.** Panel see-through while fading (todayopen 124-154), no scale; Home whole 390 ms after CLOSE.

## In the engine, unused by the menus

- `poke()`: squash kick and ripple (hero/dots/motion.js:359); hall and workshop only (HallScene.js:132, WorkshopScene.js:313).
- Win: two hops, waving arms, 1.6 s (motion.js:262-271); result, star book and workshop only.
- Six quirks, on a timer only (motion.js:59, 278).
- `snapshot()`: a still of any hero, idle or win, for the 2D canvas (scenes/versus/versusHeroLayer.js:332).
- One place each: superpower demo (ui/powerShow.js:163, hall), walk-hop (scenes/LevelsScene.js:242, map).
- Sounds unheard in menus: coin (played nowhere), power_ready, pop, bell, eight power sounds, 28 voices (audio/synthAudio.js:412-457). "back" exists; id `back` is missing from its list (AudioManager.js:26).
- Vibration: light, medium, heavy, win (platform/haptics.js:33-36); menus: one Settings switch, a won result; no `ui_click` listener (haptics.js:40).
- Timing: `changeProgress` tween (uiKit.js:644), `pending` delayed action (uiKit.js:243), `scene:switch` and `transition.from` (Game.js:91, 118), world cross-fade (menuWorld.js:30).

## Engine limits

- The hero canvas is above all 2D and fades only whole (Game.js:333); a half-faded rig is see-through.
- `switchScene` is synchronous; `exitBase` clears every rig (uiKit.js:155). An exit move must run before the switch, or on a copy of the last frame.
- The overlay starts at alpha 1: one black frame is built in (Game.js:306-312).
- Entrance clocks start in `onEnter`, not at the first drawn frame (MenuScene.js:119).
- Each place is one cached picture, about 5 MB, painted on first use (uiKit.js:357-377; four worlds kept, menuWorld.js:32). It can slide or zoom whole; its parts cannot move.
- Frame cost, script time only, this PC under load: Home 2.7-3.8 ms median, p95 4-6 (CPU slowed 4x: p95 12-18); map 2-3; workshop 3; hall 5-6, p95 22-25, spikes 69-300 (cause not traced); first frame after a switch 12-37, cold Home 84-92.
- EASE has no overshoot or spring (theme/tokens.js:147-154); the lint wants token times; every move needs a calm() cut.

## Cheapest high-value changes

1. Start entrance clocks at the first drawn frame; stagger Home: title, hero drop with squash, doors, PLAY last.
2. Replace the black cut: hold the switch 150 ms via `pending`, slide or zoom the cached pictures, reversed for BACK.
3. Keep the hero across a switch (shared slot, no clear): Dot hops from Home into the workshop.
4. Springy press: 60 ms ramp, release with overshoot (new EASE token), PLAY face sinks into its 6 px base.
5. Sound and vibration family from existing voices: back, door, dialog, coin ticks; light buzz per press, medium on PLAY.
6. Hero reacts: poke on a stage tap, win hop after a win, glance at the pressed tile.
7. Pay rewards after the fade: count stars and coins late, pulse the prize ring on an unlock; opaque dialog panel that scales in.