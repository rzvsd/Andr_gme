# T-360, package 3: travel without black between menu places. Plan.

Brief: `harness/design/lobby.md` section 5. This file is the plan only. No source file was changed to write it.
Line numbers are those of the files on 2026-12-23. `src/ui/uiKit.js` is being edited by others, so its lines may move.

What was read: `Game.js`, `nav.js`, `frame.js`, `back.js`, `uiKit.js`, `versusHeroLayer.js`, `index.html`, every menu
scene, `menuWorld.js`, `islandWorld.js`, `hallWorld.js`, `doors.js`, `lanternCard.js`, `itemPicture.js`, `motion.js`, the
`MOTION` and `EASE` tokens, `tests/gameCore.test.js`, `tests/helpers/menuScreens.js`, `tests/nav.test.js`, the scene tests.
What was computed: the byte sizes, and how far each curve is after 1, 2, 3, 4 frames.
What was NOT measured: the copy time and the paint time of each place. Other sessions held the browser the whole time
(rule: one browser at a time). Every such figure below is marked "est." or comes from the frame-cost run of the motion
audit (844x390, dpr 2, this PC; its summary is `study/audit-motion.md` line 49). Step S0 measures the rest before
any code is written.

## 1. The decisions

| # | Decision | Reason |
|---|---|---|
| D1 | `game.travel()` queues the move. The copy is taken at the end of `Game.render` of that frame, then the scene switches in the same task. | The hero canvas has no `preserveDrawingBuffer` (`versusHeroLayer.js:131`). Its pixels can be read only in the task that drew them. That frame has drawn both canvases already, so the copy costs two `drawImage` calls and no extra render. |
| D2 | The copy lies on a third canvas, the curtain, above the hero canvas. It is cut away in place. It is not drawn on the 2D canvas, and the hero canvas gets no `clip-path`. | See the point by point check, 2 and 3. One canvas over both layers hides the new heroes where the old picture still stands. No per-frame blit, no second buffer, no CSS feature newer than `opacity` and `transform`. |
| D3 | The first frame of the new scene is drawn under the full copy. The move starts on its second frame, one frame of progress in. | A slow first frame (12 to 37 ms today) is hidden and cannot eat the start of the move. With `EASE.decel` the first 17 ms are 47 % of the way, so a late start would skip half the move. |
| D4 | Step 1 builds open, close, slide, iris, fade and the calm cross-fade. Carry is step 2. Until then a carry runs as open (to the hero page) or close (from it). | Carry touches three scenes, the kit and the life of a rig. The brief lists "carry polish" in round 2. |
| D5 | The kit remembers the control that fired. Scenes do not pass rects. A close shrinks into the control the place was opened from, never into BACK. | `firePending` knows the control (`uiKit.js:193`). The call sites stay one line. The origin of a close is not at hand at the BACK line. |
| D6 | `go()` and `goBack()` are methods of `ScreenBase`. `nav.js` gets `goTo()` and `goUp()` for callers without a scene. | The fake game of the tests has no `currentScene`, so the scene must find its own origin. `back.js` must not import the kit (it pulls in Three.js). |
| D7 | `switchScene` stays as it is: synchronous, black fade. A match, Result, the boot and every fallback use it. `travel()` returns the same boolean. | `GameOverScene.js:222` and `:298` use the return value. The six "scene fade" tests stay true. |
| D8 | Input is dropped only in the queued frame (at most one frame) and during the iris. After the switch the new scene owns it. A travel that starts during a travel takes its copy under what is left of the curtain. No tap skips a travel. | Brief: "a fast BACK starts the next travel from the picture on screen". |
| D9 | The place pictures stop being repainted on entry. Big pictures move to `src/ui/placeCache.js` with a byte budget. The lobby paints one ahead per idle slot. | `enterBase` calls `onResize`, which clears the cache on every entry (`uiKit.js:146`, `:158`). |
| D10 | The readiness of rigs is not used in step 1. | The curtain needs no hero fade. Answer b says how to read it for carry. |
| D11 | The hall's spikes are traced before the hall is used as a travel target (S0). | The cause is not known. Three suspects, section 3 S0. |
| D12 | New files: `src/core/travel.js`, `tests/travel.test.js`. Add both to the owns line of T-360. `index.html` and `versusHeroLayer.js` are not touched. | The curtain is made by script, so `index.html` stays. |

### The approach, point by point

1. **Queue, copy at the end of render, switch with no fade.** Right. Two changes. The copy is taken straight onto the
   curtain (no offscreen picture). The clock does not start as `FADE_PENDING` does (D3).
2. **The copy on the 2D canvas, clipped by kind.** Works, but it is the harder way. It needs a full-screen clipped blit
   on every frame, and the hero canvas above shows the new heroes over the old picture unless it is clipped too.
   Simpler: the curtain. open = a circle cut out of it (`destination-out`). close = everything outside a shrinking
   circle cut out (same operator, `fill("evenodd")`). slide = CSS `transform` and `opacity` on the curtain. Nothing
   live is drawn through a scale. Iris stays on the 2D canvas, as proposed: the hero canvas above stays lit.
3. **`clip-path` on the hero canvas, or opacity 0 then a fade.** Not needed. The curtain covers the hero canvas, so the
   new heroes show only inside the circle on an open, and only outside it on a close. The proposed fallback (opacity)
   would hide the lobby hero until the close is over. The inverse clip a close needs (`path()`) is not in old WebViews.
4. **`go()` and `goBack()` in the kit.** Right, with D5 and D6. `Game` keeps `currentPayload`. One behaviour changes:
   BACK in the workshop follows `nav.js` to the hall, not Home (today `WorkshopScene.js:139` goes to "menu").
5. **Carry.** Large. Step 2. Section 3, S10 lists what it needs.
6. **Place pictures.** Right. The cheapest part comes first: do not clear the cache when the size did not change.
7. **REDUCE FLASHING.** Right: the curtain's CSS opacity goes 1 to 0 in 150 ms. Iris and fade stay today's cut.
8. **A fast BACK.** Right. With the curtain it is one more draw: the live canvases go under the remains
   (`destination-over`). During a slide or a calm fade the old run ends first (its copy is almost gone).

## 2. The answers

### a. When does an action fire, and is "copy at the end of the next render" safe?
| Input | Where it fires | Task |
|---|---|---|
| Touch control, finger up before 90 ms | `activate` keeps it (`uiKit.js:255`); `tickPress` fires it (`:190`) from `scene.update` | The rAF task: `Game.loop` runs `update` (`Game.js:222-231`) before `render` (`:238`). The capture happens in this same frame. |
| Touch control, held 90 ms or more | `activate` fires at once (`uiKit.js:256`) | The pointer-up event task (`Game.js:470-510`). The capture happens in the next frame. |
| Old `{ rect }` control (book cards, the Result card) | `handlePointerUp` (`uiKit.js:344-351`), no hold, no try/catch | The pointer-up task. |
| Enter or Space on a focused control | `pressFocused` (`:271-277`), then as a touch control | rAF task, 90 ms later. |
| Keys a scene handles itself (`GameOverScene.js:170`, Enter on the level map) | the scene's keydown listener | A keydown task. |
| Android Back, Escape | `handleBack` (`back.js:19-26`) | A keydown task or the Capacitor callback. |

Safe, if these hold:
1. While a travel is queued, `routePointerEvent` drops events and `travel()` ignores a second call. A `switchScene`
   call cancels the queued travel.
2. The capture and the switch run inside `Game.render`. A throw there reaches `handleLoopError` and stops the game
   (`Game.js:237-242`). Today `firePending` catches it (`uiKit.js:197-201`). So `beginTravel` wraps the switch in
   try/catch, hides the curtain and emits `scene:error`.
3. The copy is taken before the dev overlays (`Game.js:293-298`).
4. The copy is on screen before the switch, in the same task. `exitBase` calls `heroLayer.clear()` (`uiKit.js:165`),
   which empties the hero canvas in that task. Without the curtain the old heroes would be gone for one frame.
5. The old scene draws one more frame after its action ran. Every call site was read: none leaves a state its own
   `render` cannot draw (`HallScene.use()`, the saves before PLAY, `resetProgress()` in Settings).

### b. The WebGL context, and what the copy gives
- `new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (window.devicePixelRatio || 1) < 2 })`
  (`versusHeroLayer.js:131`). So: `premultipliedAlpha` true and `preserveDrawingBuffer` false (the defaults), clear
  colour 0,0,0,0 (`:137`), MSAA only below dpr 2 (not on the phone).
- `drawImage(heroCanvas)` at the end of the render task gives the pixels the player sees, with the right alpha: the
  2D canvas and the page compositor read the buffer the same way (premultiplied). The game does this today:
  `#still` copies from the same canvas in the task of its render (`:387-388`), and every hall still and door
  picture on the phone comes from that call.
- three.js needs nothing: no `preserveDrawingBuffer`, no `readPixels`, no render target. Only the order counts:
  after the last `renderer.render` of the frame (`#still` draws the live picture again at `:397`, so stills made in
  the frame do no harm), and before `heroLayer.clear()`.
- The copy must multiply by the hero canvas CSS opacity (`game.heroOpacity`, `Game.js:333-339`): `globalAlpha`.
- Copy the hero canvas 1:1 (`drawImage(hero, 0, 0)`). Its backing width is `floor(w * ratio)` (`:153-162`), the game
  canvas is `round(viewWidth * dpr)` (`Game.js:185-186`). They are equal at dpr 1 and 2 and can differ by one pixel
  at a dpr between them (a zoomed desktop). Do not stretch.
- Copy it only when the scene drew heroes in this frame (Settings never calls `renderHeroes`).
- A lost context gives an empty copy. That is harmless: the old heroes are missing for the length of the travel.
- **How the layer can tell that the rigs of a frame are ready.** `#updateActor` sets
  `place.visible = entry.visible !== false && this.#canDraw(actor.def)` (`:309`); `#canDraw` reads `isBuilt`
  (`:198-213`). Without touching the layer: the kit reads `heroLayer.kept.get(getHeroDef(a.heroId).id)?.ready` for
  each actor it asks for (both are public today). Cleaner, 4 lines in the layer: a counter `waiting`, reset in
  `render` (`:257`) and raised at `:309`. Step 1 does not need it. Step 2 (carry) does.

### c. What `switchScene` passes, and what travel must pass
- `transition = { from, to, payload }` goes to `onExit` and to `onEnter` (`Game.js:91-107`). `Game` does not keep the
  payload.
- Who reads it: `MenuScene` reads `from` (entrance and reveal only on a cold start and after a match, `:116-122`).
  `HallScene` `payload.hero` (`:95`). `WorkshopScene` `payload.tab` (`:119`). `LevelsScene` `payload.level` (`:94`).
  `LanternBookScene` `payload.card` and `payload.back` (`:97-104`). `GameOverScene` takes
  `transition?.payload ?? transition`. `DuelScene` and `SettingsScene` read nothing.
- Travel passes the same object plus two fields: `fromPayload` (what the old scene was opened with) and
  `travel: { kind, origin }` (undefined on a plain switch). `enterBase(game, transition)` keeps `this.payload` and
  `this.arrival = transition.travel ?? null`. `MenuScene` keeps its rule: coming from a place replays nothing.
- `Game.currentPayload` is set in the switch. `nav.backTarget` and `travelKind` need it.

### d. Every scene switch in the menu scenes and in `back.js`
Kind is `travelKind(from, to, payload, fromPayload)` of `nav.js:75-84`. "Rect" says whether a rect of the control is
in scope at that line. With D5 no call site passes one.

| File:line | From, to | Control or event | Kind | Rect at the line |
|---|---|---|---|---|
| `MenuScene.js:149` | menu, versus `{ challenge }` | dialog button `challenge:play` | iris; plan: fade (the dialog hides the hero) | not needed |
| `MenuScene.js:181` | menu, settings | `settings` | open | `box.settings.visual` |
| `MenuScene.js:182` | menu, hall `{ hero }` | `stage` | open | `box.plate` |
| `MenuScene.js:184` | menu, hall / workshop / levels | `door:<id>` | open / carry / open | `d.rect` |
| `MenuScene.js:185` | menu, duel | `duel` | open | `box.duel` |
| `MenuScene.js:277` | menu, versus `{ daily }` | `daily`, through `startMatch` | iris | no; the origin is the hero spot |
| `MenuScene.js:281` | menu, versus | `play`, Enter | iris | no; the hero spot |
| `HallScene.js:149` | hall, menu | `back` | close | no (the opener's control) |
| `HallScene.js:150` | hall, book `{ back }` | `book` | open | `box.book` |
| `HallScene.js:152` | hall, workshop `{ tab }` | `upgrade` | carry | `box.side` |
| `HallScene.js:154`, `:163` | hall, versus | `play`, `playNext` | fade | not needed |
| `WorkshopScene.js:139` | workshop, menu | `back` | carry; by `nav.js` BACK leads to the hall | no |
| `WorkshopScene.js:140` | workshop, hall | `heroes` | carry | no |
| `WorkshopScene.js:157` | workshop, versus | `play` | fade | not needed |
| `WorkshopScene.js:143` | same scene, new tab | `tab:<id>`, `setTab` | slide; not a switch today | page rect |
| `LevelsScene.js:137` | levels, versus `{ level }` | `play`, Enter | fade | not needed |
| `LevelsScene.js:143` | levels, menu | `back` | close | no |
| `DuelScene.js:49` | duel, menu | `back` | close | no |
| `DuelScene.js:70` | duel, versus | `play` | fade | not needed |
| `LanternBookScene.js:156` | book, its caller (hall, menu, game_over) | `back`, `goBack` | close; fade to game_over | no |
| `LanternBookScene.js:135` | same scene, new tab | `tab:<id>`, `setTab` | slide; not a switch today | page rect |
| `SettingsScene.js:113` | settings, menu | `back` | close | no |
| `SettingsScene.js:146` | settings, versus | REPLAY TUTORIAL | fade | not needed |
| `SettingsScene.js:160` | settings, menu | START OVER, confirmed | close | no |
| `GameOverScene.js:170` | game_over, menu | Escape | fade | not needed |
| `GameOverScene.js:222` | game_over, levels or menu | `menu`; the return value is used | fade | not needed |
| `GameOverScene.js:251`, `:255`, `:259` | game_over, versus | `rematch` | fade | not needed |
| `GameOverScene.js:298` | game_over, book `{ card, back }` | the card; the return value is used | fade | not needed |
| `back.js:24` | book, its caller | Android Back, Escape | as the book | none |
| `back.js:25` | any other place, "menu" | Android Back, Escape | close; with `nav.js` the workshop goes to the hall | none |

Not menu scenes, they keep `switchScene`: `main.js:72`, `TowerScene.js:314` and `:421`, `VersusGameScene.js:347`,
`versus/versusMatch.js:191`.

### e. What breaks in the tests, and the smallest change
- Nothing breaks in the `went` checks if the fallback keeps two things. Arity: `switchScene(name)` with one argument
  when there is no payload (`settings.test.js:367` and `:374`, `gameCore.test.js:415` use `toHaveBeenCalledWith`
  with one argument). The return value (D7).
- `tests/workshop.test.js:90` changes only if BACK follows `nav.js`: the last pair becomes `["hall", undefined]`.
- `tests/nav.test.js:204-213` reads the scene sources with `/switchScene\??\.?\(\s*"(\w+)"/g`. After the change it
  matches nothing and passes for no reason. New pattern: `/\bgo\(\s*\w+\s*,\s*"(\w+)"/g` for `this.go(g, "hall"`,
  plus a check that each menu scene file gives at least one match. `goBack` is covered by the `backTarget` tests.
- `tests/helpers/menuScreens.js:97`, three lines: `const travels = [];`, a fake
  `travel: (name, p, o) => { went.push([name, p]); travels.push({ name, payload: p, ...o }); return true; }`, and
  `travels` in the returned object. Every scene test then runs the real branch, and `went` reads as before. The
  fakes of `levels.test.js:20`, `result.test.js:54`, `starBook.test.js:27` and the settings test have only
  `switchScene`: they keep proving the fallback.
- `openScreen` calls `s.onEnter(game, { payload })` with no `to`. So a scene takes its name from a class field
  (`sceneName = "hall"`), not from the transition.
- `tests/gameCore.test.js`: the suite "scene fade" (`:146-317`) stays as it is. Its document has no
  `createElement`, so no curtain can be made; that is the fallback case. The new suite "travel" adds one helper: a
  document with `createElement` that gives a recording canvas (`style`, `width`, `height`, a context that records
  `drawImage`, `arc`, `rect`, `fill`, `clearRect` and the composite operation) and a hero element.
- `tests/progress.test.js:316-323` (`backAction`) stays: the function keeps its answers.

### f. Size and time
- One copy at 844x390, dpr 2: 1688 x 780 x 4 = 5,266,560 bytes (5.0 MiB). One curtain, reused, no second buffer.
  A phone of 914x411 CSS px at the capped dpr 2: 1829 x 822 x 4 = 6.0 MB.
- Copy time, est., not measured. 2D canvas to curtain: under 1 ms on this PC, 1 to 3 ms on a phone. Hero canvas to
  curtain: 1 to 3 ms on this PC, 2 to 6 ms on a phone; 8 to 25 ms if the WebView has to read pixels back. One
  bound from data: a hall frame that makes one still costs 7.0 to 12.5 ms in all (`study/audit-motion.md:49`), and
  it holds a rig build, two renders and one such copy.
- Frames over 16 ms are likely in three places:
  1. The capture frame: the old scene's render, two copies, `onExit` (a save in the hall and the workshop,
     `heroLayer.clear()`), `onEnter`. Est. 8 to 20 ms on a phone. The picture stands still in it.
  2. The first frame of the new scene: 12 to 37 ms today on this PC (hall 21.0, levels 22.8, workshop 11.6, back to
     Home 29.1; hall 37.5 with the CPU slowed 4 times). It is hidden under the full copy (D3). Its cost is felt as
     a hold, not as a jump.
  3. Hall frames during the open: p95 22 to 25 ms at rest, spikes 69 to 300 ms. The circle would stutter. S0.
- A hold longer than about 50 ms after the press reads as a late answer. The place cache (S8) is what shortens it.

What each place repaints on every entry today (bytes at 844x390, dpr 2; ms est. as "first frame minus a frame at
rest", from the figures above):

| Place | Repainted on entry | Bytes | ms, this PC |
|---|---|---|---|
| Hall | `place:hall`; up to 8 stills, one per frame (`HallScene.js:106` drops them) | 5.27 MB + stills | about 15, then 7 to 12 per still frame |
| Level map | `place:sea`; up to 3 islands (`LevelsScene.js:109` drops them), 1122x629 each; gift stills | 5.27 + 3 x 2.82 MB | about 19 |
| Workshop | `place:workshop`; tile stills | 5.27 MB + stills | about 8 |
| Home | glow sprites (shadow blur), 3 door pictures, map cards, stills. The world layers survive (`menuWorld.js`, 4 sets at most, about 5.3 MB each) | about 2 MB | about 26 |
| Free Duel | 3 map pictures | about 3 MB est. | not measured |
| Book | its stills (`cardStills.clear()` on exit) | up to 24 MB budget | not measured |
| Settings | nothing big | | |

### g. What can go wrong in the Android WebView
| # | What | Cheap fallback |
|---|---|---|
| 1 | The hero canvas copy is slow (pixel read-back). | `game.travelMode = "nohero"`: copy the 2D canvas only; the old heroes cut at the capture. Decide by `game.travelStats` on the phone. |
| 2 | The whole travel is too heavy on a weak phone. | `game.travelMode = "off"`: `travel()` calls `switchScene`. Today's fade. |
| 3 | The curtain cannot be made (no 2D context, memory). | `Curtain.ok` false: the same as 2, by itself. |
| 4 | Glow edges look one shade different in the copy (additive pixels through a software path). | Visible in the film as a step at the capture frame. If seen: "nohero" for that place, or accept. |
| 5 | Memory: curtain 6 MB + place cache + world layers + stills. | Byte budget in `placeCache` (32 MB), `curtain.release()` when a match starts and when the page is hidden. |
| 6 | The 2D context of the curtain is lost (the GPU process restarts). | It is redrawn at every capture. A lost curtain is an empty one: the travel is a cut once. |
| 7 | The page is hidden or the screen turns during a travel. | `handleResize` and a long gap both end the travel: `t >= 1` hides the curtain. |
| 8 | A 90 or 120 Hz screen. | The first step is the real frame gap, at most 16.7 ms (S2, `renderTravel`). |
| 9 | Sound unlock moves into the rAF task with `scene:switch`. | `ui_click` still goes out in the pointer task and unlocks (`MusicManager.js:77`). No change. |
| 10 | A third full-screen layer costs fill rate. | It exists for 300 ms at most; `display: none` at rest. |
| 11 | A tap in the queued frame is lost. | One frame at most. Accepted. |

No new web feature is used: `drawImage`, `destination-out`, `destination-over`, `fill("evenodd")`, CSS `opacity`,
`transform`, `overflow: hidden`. No `clip-path`, no filter, no `getImageData`.

## 3. The changes, file by file, in this order
Each step ends with `npm test` green and the game playable. One owner per file: take `uiKit.js` only after the
others have left it.

### S0. Measure first (no source change)
1. Copy cost. In the dev page, wrap `game.render`; right after it copy `#game-canvas` and `#hero-canvas` into one
   canvas of the same size, for 90 frames on Home. Read the median and p95 of both `drawImage` calls and the rAF
   gap. Repeat with the CPU slowed 4 times. Read one patch of the hero in the same task and in a later task: the
   later one must be empty (proof of D1).
2. Paint cost. Time `paintHall`, `paintWorkshop`, `paintSea`, `islandPicture` once each at 844x390.
3. Hall spikes. For 3 s in the hall at rest and for the first 20 frames after entry, time per frame:
   `heroLayer.snapshot`, `heroLayer.render`, `drawPod` + `drawGlass`, `powerShow`, and read
   `renderer.info.programs.length`. Suspects:
   - H1: stills. `snapshot` builds a whole rig and `#still` renders twice (`versusHeroLayer.js:335`, `:387`,
     `:397`). Fits the 7 to 12 ms frames after entry.
   - H2: a shader program linked in the frame (the program count rises in the spike frame). Fits 69 to 300 ms.
     `#canDraw` builds only the small match shader ahead (`:211-213`).
   - H3: gradients made per pod per frame in `drawPod` and `drawGlass`, and the garbage they leave. Fits the
     resting median of 5 to 6 ms against 2.7 on Home.
   Save the numbers in `harness/evidence/T-360/travel/measure.md`. Fix what the trace shows, in S8.
4. If the hero copy costs more than 8 ms at 4 times slowed CPU, start with `travelMode = "nohero"` and say so.

### S1. `src/core/travel.js` (new), `tests/travel.test.js` (new)
Pure part (imports `MOTION` and `EASE` only):
```js
export const FRAME_MS = 1000 / 60;
export const TRAVEL = { open: { ms: MOTION.travelMs, ease: EASE.decel }, close: { ms: MOTION.travelBackMs, ease: EASE.decel },
  slide: { ms: MOTION.slideMs, ease: EASE.outQuad }, iris: { ms: MOTION.irisMs, ease: EASE.inCubic }, calm: { ms: MOTION.fadeMs, ease: EASE.outQuad } };
export function resolveKind(kind, { calm, curtain, to, origin })  // "open" | "close" | "slide" | "iris" | "calm" | "fade"
export function reach(o, w, h)             // from o to the farthest corner, CSS px
export function circleAt(kind, t, o, w, h) // open: o.r up to reach; close: reach down to 0
export function slideAt(t, dir, dpr)       // { dx, alpha }; dx in whole device px
export function calmAt(t)                  // alpha 1 to 0
export function irisAt(t, o, w, h)         // { r: reach down to 0, hero: 1 until t 0.6, then down to 0 }
export function passMs(kind, o, p, w, h)   // ms after the start at which the edge passes the point p
export function originFrom(rect, transform) // design rect to { x, y, r } in CSS px
```
Rules of `resolveKind`: unknown or "fade" gives fade. iris: fade when calm. carry (until S10): open when
`to === "workshop"`, else close. open, close, slide: fade when there is no curtain; calm when REDUCE FLASHING is
on; an open or a close without an origin is calm. The radius must never turn back: no `back`, `settle` or `spring`
curve.

DOM part, same file, takes the document as an argument and touches nothing at import:
```js
export class Curtain {
  constructor(doc, gameCanvas, heroId) // div#travel-curtain (fixed, overflow hidden, pointer-events none, display none)
                                       // holding one canvas; inserted after the hero canvas. ok = false when it cannot.
  capture({ game, hero, heroAlpha, keep, region }) // backing and CSS size = those of the game canvas; keep: draw under the remains
  cut(kind, r, o, dpr)                 // destination-out: a circle (open), or the screen minus a circle (close)
  place({ dx = 0, alpha = 1 })         // CSS transform and opacity; writes a style only when the value changes
  hide()                               // display none, styles reset
  release()                            // canvas 1x1: gives the memory back
}
```
`capture` without `keep`: `clearRect`, `drawImage(game, 0, 0)`, then `globalAlpha = heroAlpha`,
`drawImage(hero, 0, 0)`. With `keep`: `globalCompositeOperation = "destination-over"`, hero first, then game.
With `region` (slide): the div takes the region rect, the canvas is shifted back by its corner.

### S2. `src/core/Game.js`
- Fields: `currentPayload`, `queued`, `run` (the travel on screen), `iris`, `curtain` (made at the first travel),
  `origins` (Map: place, the origin it was opened from), `heroDrawn`, `heroMul = 1`, `travelMode = "full"`,
  `travelStats`.
- `switchScene(name, payload)`: same contract. Its body moves to `#enter(name, payload, travel)`. Before it:
  `queued = null`, `endTravel()`, `iris = null`. In `#enter`: the transition gets `fromPayload` and `travel`;
  `currentPayload = payload`; `fadeStartMs = travel ? null : FADE_PENDING`; entering "versus" calls
  `curtain?.release()`.
- `travel(name, payload, { kind, origin, region, dir, change } = {})`:
  1. Unknown scene: return false. No current scene: `switchScene`.
  2. `kind ??= travelKind(currentSceneName, name, payload, currentPayload)`; then `resolveKind`.
  3. fade, or `travelMode === "off"`: `return this.switchScene(name, payload)`.
  4. A travel is queued already, or an iris runs: return true, keep the first.
  5. iris: `this.iris = { name, payload, origin, startMs: null }`; return true.
  6. Else `this.queued = { name, payload, kind, origin, region, dir, change }`; return true.
- `render(alpha, frameMs)`: `heroDrawn = false`; `stepIris(frameMs)`; background; scene; `renderSceneFade`;
  `renderIris()`; then `queued ? beginTravel(frameMs) : renderTravel(frameMs)`; then the dev overlays.
- `beginTravel(frameMs)`: take `queued`. If `run` is an open or a close, keep its remains, else `endTravel()`.
  `curtain.capture(...)` (hero only when `heroDrawn`, `heroOpacity` is not "0" and the mode is "full"). Show the
  curtain. Then in try/catch: with `change`, run it and set `currentPayload = payload`; else
  `#enter(name, payload, { kind, origin })`. A forward travel stores `origins.set(name, origin)`. A close takes
  `origins.get(from)`, else `originFrom(scene.originOf?.(from, fromPayload), scene.transform)` of the new scene,
  else it becomes calm.
  `run = { kind, origin, ms, seenMs: null, startMs: null }`.
- `renderTravel(frameMs)`: no `run`: return. `seenMs` null: `seenMs = frameMs`, return (first frame of the new
  scene, under the full copy). `startMs` null: `startMs = frameMs - Math.min(frameMs - seenMs, FRAME_MS)`.
  `t = (frameMs - startMs) / ms`. REDUCE FLASHING read here, as `sceneFadeAlpha` does: on, and the kind is not
  calm: end now. `t >= 1`: `endTravel()`. Else `curtain.cut` or `curtain.place`.
- `endTravel()`: `curtain?.hide()`, `run = null`.
- `stepIris(frameMs)`: starts its clock on its first frame. Sets `heroMul = irisAt(t).hero`. At `t >= 1`:
  `iris = null`, `heroMul = 1`, `switchScene(name, payload)` in try/catch. The match then fades in from black as
  today. `renderIris()`: `COLORS.bg` over the screen minus the circle (`fill("evenodd")`) on the game canvas.
- `renderSceneFade`: the opacity is also times `heroMul`.
- `routePointerEvent`: first line, `if (this.queued || this.iris) return;`.
- `handleResize`: `queued = null`, `endTravel()`, `origins.clear()`. `stop()`: `endTravel()`.
- `travelStats = { kind, copyMs, switchMs, firstFrameMs, worstMs }`, written per travel, for the film script and
  the phone run.
- `get travelling()` and the public `run` let a scene time its own part (the lobby hero that lands when the
  circle has passed: `passMs`). The lobby package uses them.

### S3. `src/core/nav.js`
```js
export function goTo(game, name, payload, opts)  // travel when the game has it, else switchScene with the same arity; a boolean
export function goUp(game, opts)                 // backTarget(game.currentSceneName, game.currentPayload), then goTo with the kind
```
Still no import and no DOM.

### S4. `src/ui/uiKit.js` (`ScreenBase`)
- `enterBase(game, transition)`: also `this.payload = transition?.payload`, `this.arrival = transition?.travel ?? null`.
- `pending` carries `rect: c.visual ?? c.touch` (`:255`). `firePending` sets `this.fired = p.rect` around the call
  and clears it after. The old rect path (`:348-351`) does the same with `c.rect`.
- `go(game, name, payload, opts = {})`: `kind = opts.kind ?? travelKind(this.sceneName, name, payload, this.payload)`.
  `origin = opts.origin ?? ((kind === "open" || kind === "carry") && this.fired ? originFrom(this.fired, this.transform) : undefined)`.
  `return goTo(game ?? this.game, name, payload, { ...opts, kind, origin })`.
- `goBack(game)`: `backTarget(this.sceneName, this.payload)`, then `this.go`. False on the lobby.
- `renderHeroes`: when it drew at least one actor, `game.heroDrawn = true`.
- A scene may give `originOf(from, fromPayload)`: the design rect of its control that leads to `from`, or null.

### S5. `tests/helpers/menuScreens.js`
The three lines of answer e.

### S6. The menu scenes, one at a time, each with its test
Each scene gets `sceneName` and passes `transition` to `enterBase`.
| File | Change |
|---|---|
| `MenuScene.js` | `:181-185` become `this.go(g, ...)`. `:149` `this.go(g, "versus", { challenge: c }, { kind: "fade" })`. `:277`, `:281` `this.go(game, "versus", payload, this.activeDialog() ? { kind: "fade" } : { origin: this.heroSpot() })` (the iris only while the hero is on screen, `:336-340`). New `heroSpot()` (the hero's chest in CSS px) and `originOf(from)`: hall, workshop, levels give their door rect; duel `box.duel`; settings `box.settings.visual`. The lobby package takes these three over. |
| `HallScene.js` | `:149` `this.goBack(g)`. `:150`, `:152`, `:154`, `:163` `this.go(...)`. `originOf`: workshop gives `box.side`, book `box.book`. |
| `WorkshopScene.js` | `:139` `this.goBack(g)` (to the hall, see the doubt in section 6). `:140`, `:157` `this.go(...)`. |
| `LevelsScene.js` | `:137` `this.go(...)`. `:143` `this.goBack(g)`. |
| `DuelScene.js` | `:49` `this.goBack(g)`. `:70` `this.go(...)`. |
| `LanternBookScene.js` | `goBack(game)`: close an open card, else `super.goBack(game)`. |
| `SettingsScene.js` | `:113` `this.goBack(g)`. `:146` `this.go(game, "versus")`. `:160` `this.go(game, "menu")`. |
| `GameOverScene.js` | `:170`, `:222`, `:251-259`, `:298` `this.go(...)`. All are fade: synchronous, same return value. |
The tab changes inside the workshop and the book keep their cut in this step. They take the slide through the
`change` hook (`this.go(g, this.sceneName, { tab }, { kind: "slide", region, dir, change: () => this.setTab(id) })`)
when the first film of a slide is approved. `RoadScene` (package 5) uses the hook from the start.

### S7. `src/platform/back.js`
`handleBack`, lines 24 and 25 (the actions "book" and "menu"): when the scene has `goBack`, call it (the book
closes its card first); else `goUp(game)`. Pause and minimize stay. `backAction` keeps its answers. Import `goUp`
from `core/nav.js` only.

### S8. The place cache and the hall
1. `ScreenBase.onResize`: clear `this.cache` only when width, height or dpr changed. Cap it at 64 entries, oldest
   out. Every key is made of sizes or ids, none of progress (`map:`, `daily:`, `door:`, `place:`, `face:`, `aura:`,
   the glow sprites), so a kept entry is never stale.
2. `src/ui/placeCache.js` (new, in the owns line): `take(key, build)`, `has(key)`, `clear()`, `bytes`, a budget of
   32 MB, least recently used out, never the one in use. Key: `name|WxH@px`. `want(key, build)` lists a picture
   to paint ahead; `warmOne(now)` paints one when nothing was painted for 700 ms and returns true.
   `beginPlace` (`uiKit.js:392-412`) takes its picture from it. `LevelsScene` keeps its islands in it and stops
   clearing them in `onResize` (`:107-110`).
3. Warm: `MenuScene.render` calls `placeCache.warmOne(now)` when no control is pressed, no dialog is up and
   `!game.travelling`. Order: hall, sea and the island of the next level, workshop. One paint blocks one frame
   (est. 8 to 19 ms here, more on a phone), as `menuWorld` does today with its maps (`AHEAD_MS`).
4. Stills: one `StillCache` for the menu (made in `placeCache.js`, the class stays in `lanternCard.js`), not
   cleared in `onExit`; cleared when a match starts and on a resize. No still is made while `game.travelling`.
5. The hall fix that S0 points to. H1: point 4 removes the remake. H2: build the program before the rig is shown
   (the still stands until then). H3: keep the pod gradients in the scene cache.

### S9. Films, measures, evidence
Section 5. Save under `harness/evidence/T-360/travel/`.

### S10. Second step: carry
What it needs, all of it:
1. One slot name and the same look id for the lead hero in `MenuScene` ("home-p1"), `HallScene` ("hall") and
   `WorkshopScene` ("workshop"). Else `getActor` builds a new rig (`versusHeroLayer.js:171-193`).
2. The same hands: Home draws the blaster, the hall and the workshop pass `arm: null`.
3. `exitBase(transition)` must not call `heroLayer.clear()` on a carry. The new scene must name the slot in its
   first frame, or `render` removes the rig (`:267-271`). On any other move it must still clear: Settings never
   draws heroes and would show a stale rig.
4. `renderHeroes` has one `unitPx` for the whole frame (`uiKit.js:493`). The three rigs have three heights. The
   new scene must move `x`, `feetY` and the rig height from the old values to its own over `carryMs`, so the kit
   must record the lead's last spot and height, and `Game` must pass them in `transition.travel`.
5. The copy without the hero canvas, and the curtain under the hero canvas for this kind (z-index on both), with
   the calm cross-fade as its 2D part.
6. The hall has a live rig only when the pod in front is open and has grown (`HallScene.js:246-248`). Else: close.
About a day of work and three scenes at risk. Until it is filmed and approved, carry stays open and close.

## 4. The tests to write

**`tests/travel.test.js` (pure math)**
- `reach`: a corner gives the diagonal; the centre half of it.
- open: `circleAt` is `o.r` at 0, covers all four corners at 1, never shrinks over 61 samples.
- close: covers all four corners at 0, is 0 at 1, never grows.
- slide: `dx` is 0 at 0 and `slidePx` at 1 with the sign of `dir`; `dx * dpr` is whole at dpr 1, 2 and 2.625;
  alpha falls from 1 to 0.
- calm: alpha 1 at 0, 0 at 1, the same for every kind.
- iris: the radius falls from `reach` to 0; `hero` is 1 up to 0.6 and 0 at 1.
- `originFrom` at 844x390, 800x360 (offset 9.78 px) and 891x411.
- `passMs`: `circleAt(kind, passMs / ms)` equals the distance to the point within half a pixel; a point inside
  `o.r` gives 0.
- `resolveKind`: each rule of S1, one case each. Every duration is a `MOTION` token.
- `Curtain` with a fake document: sizes, the order of the two `drawImage` calls, `destination-over` with `keep`,
  `destination-out` in `cut`, styles written only on change, `ok` false without `createElement`.

**`tests/gameCore.test.js`, new suite "travel" (the `Game` with a fake document)**
1. An unknown scene returns false and queues nothing.
2. `travel()` returns true and does not switch at once. After one `render` the scene has changed. `onExit` and
   `onEnter` ran once, with `{ from, to, payload, fromPayload, travel: { kind, origin } }`.
3. The order in the capture frame: old `render`, `drawImage(game)`, `drawImage(hero)`, curtain shown, `onExit`,
   `onEnter`.
4. No black: no `COLORS.bg` overlay in the next frames, and the hero opacity is never "0".
5. The hero canvas is copied only when the scene drew heroes, with `globalAlpha` equal to its opacity.
6. The clock: the first frame of the new scene cuts nothing. The second cuts with one frame of progress. A first
   frame of 80 ms gives the same second frame.
7. At the end the curtain is hidden and later frames write no style.
8. REDUCE FLASHING: an open is a fall of opacity over 150 ms with no `arc`. Switched on mid-travel: the travel
   ends in that frame.
9. Kind fade: `travel()` is `switchScene`, synchronous, with the black fade (the old suite's first test, through
   `travel`).
10. Iris: no switch for 240 ms; a dark fill each frame; the hero opacity falls in the last 40 %; then the switch
    and today's fade; pointer events are dropped meanwhile.
11. A second `travel()` in the queued frame is ignored. A `switchScene` in it cancels the travel.
12. A travel during an open copies with `destination-over`. During a calm fade the old run ends first.
13. No curtain (a document without `createElement`): `travel()` behaves as `switchScene`.
14. A throwing `onEnter` in the capture: the loop goes on, `scene:error` goes out, the curtain is hidden.
15. Pointer events in the queued frame are dropped; after the switch the new scene gets them.
16. `currentPayload` is kept by both calls. `handleResize` ends a travel and forgets the origins.
17. A close uses the origin of the open that led there; without one it asks `originOf`; without both it is calm.
18. The `change` hook: `change` runs, `onExit` and `onEnter` do not, `currentPayload` is the new one.
19. `travelMode`: "off" is `switchScene`; "nohero" never copies the hero canvas.

**The scenes, through the fake game (`openScreen`)**
- Per scene file: each control of table d gives its place, payload and kind in `travels`. For an open, `origin` is
  the centre of the control's visual rect in CSS px at 891x411 and at 800x360. For a close, `origin` is undefined.
- `home`: PLAY gives iris with the hero spot; the challenge dialog gives fade. `originOf` for each place.
- `workshop`: BACK gives the hall (line 90 changes). `starBook`: BACK closes the card first, then goes to its
  caller with kind close (hall, menu) or fade (Result).
- `result` and the settings tests stay on a game with `switchScene` only: the fallback, its arity and its return
  value.
- `tests/kitTouch.test.js`: `fired` is set only while an action runs; an action that throws clears it.
- `tests/nav.test.js`: the new pattern of answer e; `goTo` (travel, fallback, arity, boolean); `goUp` from each
  place.
- `handleBack` with a fake game: hall, levels, duel, settings go up through `goBack`; the workshop goes to the
  hall; the book closes its card first; Home minimizes; a match pauses.
- `placeCache`: the budget, the order of eviction, `warmOne` paints one picture per call and none before 700 ms.
- `ScreenBase.onResize`: the same size keeps the cache, a new size clears it.

## 5. The films that prove it
The film script steps the page clock, 16 ms a frame, at 844x390, seed "mid". The steps below are its grammar. A
press takes 6 frames (90 ms), the capture 1, the hidden first frame 1.

| Film | Steps | Frames | It must show |
|---|---|---|---|
| open, hall | `tap=door:hall film=32x16` | 32 | The circle grows from the door. The old hero stands until the edge passes it. The pods' heroes show only inside. |
| open, map / settings / duel | `tap=door:levels`, `tap=settings`, `tap=duel`, each `film=32x16` | 32 each | The same, from that control. |
| open, book from the hall | `scene=hall tap=book film=32x16` | 32 | From the STAR BOOK pill. |
| close, each place | `tap=door:hall wait=600 tap=back film=28x16`; the same for levels, settings, duel | 28 each | The place closes into the control it came from. The Home hero shows outside the circle at once. |
| close with no opener | `scene=levels tap=back film=28x16` | 28 | The circle closes into the map door (`originOf`). |
| iris | `tap=play film=40x16` | 40 | The dark circle closes on the hero, the hero stays lit and then fades, the match fades in. |
| fade | `scene=hall tap=play film=20x16` | 20 | Today's fade from black. Unchanged. |
| calm | REDUCE FLASHING on: `tap=door:hall film=22x16`, `tap=play film=12x16` | 22, 12 | A 150 ms cross-fade, no circle. PLAY is a cut. |
| fast back | `tap=door:hall film=10x16 tap=back film=30x16` | 40 | The close starts from the half-open picture. No jump, no black. |
| carry, step 1 | `tap=door:workshop film=32x16`; `tap=heroes film=28x16` | 32, 28 | An open and a close. |
| slide (when a tab uses it) | `scene=workshop tap=tab:thing film=26x16` | 26 | The page moves 24 px and fades. The band and the hero stand. |
| sizes | frame 4 of "open, hall" at 800x360 and 891x411 | 2 stills | The circle's centre is on the door (800x360 has a side offset). |
| slow | "open, hall" and its close with the CPU slowed 4 times, with `travelStats` | 2 runs | The hold after the press, the worst frame in the move. |

Pass rules for every film but the iris and the fade: no frame is darker than both its neighbours. The capture
frame equals the frame before it. The next frame equals it too. The last frame equals a still of the place at
rest. The player's hero is never missing for a frame.
Then the phone: 20 journeys, `game.travelStats` read through the remote console, the worst frame per kind.

## 6. The risks, worst first
1. **The hero canvas copy on the phone is not measured.** If it costs a frame or more, every travel starts with
   a hitch. Fallback: `travelMode = "nohero"`, then "off". S0 and the phone run decide.
2. **The hall stutters during its own open** (p95 22 to 25 ms, spikes to 300 ms, cause unknown). The circle would
   show it. Fallback: until S8.5 is done, the hall opens with the calm cross-fade (one line in `resolveKind`).
3. **`EASE.decel` is very steep.** One frame in, the circle is at 47 % of its way; after four frames at 81 %.
   The growth may read as a flash and then a slow creep in the corners. Film the open with `EASE.decel` and with
   `EASE.inOutCubic` and let the film decide. It is one name in `TRAVEL`.
4. **The hold after the press**: capture frame plus the hidden first frame, 33 ms when both are fast, more on a
   first visit. Fallback: the place cache and the warm-up (S8). If it still reads late, draw the first cut in the
   first frame of the new scene (one line; it gives up hiding that frame).
5. **Memory on a small phone.** Fallback: lower the `placeCache` budget; `curtain.release()` after each travel.
6. **BACK in the workshop now leads to the hall.** This is what `nav.js` and the brief say, but it is a change
   the owner will feel: Home is two steps away. Fallback: keep `this.go(g, "menu")` on that button until the
   frame with its HOME control lands in round 2.
7. **A throw in `onEnter` now happens inside `render`.** Covered by the try/catch of `beginTravel`; test 14.
8. **The key springs back while the iris closes.** The kit releases the press when the action fires. If the film
   shows it, hold the press of the fired control until the switch (in `go()`, kind iris).
9. **The warm-up blocks a frame of the lobby at rest.** As the map paint-ahead does today. Fallback: warm only in
   the brand moment of the cold start and right after a travel ends.
10. **`uiKit.js` has other writers now.** S4 and S8.1 wait until they are done.
11. **Files outside the owns line**: `src/core/travel.js` and `tests/travel.test.js` must be added to it.
    `versusHeroLayer.js` is needed only if the `waiting` counter is wanted for carry.
