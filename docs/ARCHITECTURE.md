# 🏗️ Technical Architecture

## Overview

Bullet Dodge Arena uses a **custom HTML5 Canvas engine** with an Entity-Component-System (ECS) inspired architecture. The game is wrapped for Android using **Capacitor**.

---

## Tech Stack Decision Rationale

| Considered | Pros | Cons | Decision |
|---|---|---|---|
| Unity | Powerful, mature | Requires Unity Editor, C#, heavy | ❌ |
| Godot | Lightweight, 2D-first | Requires editor, GDScript | ❌ |
| LibGDX | Java/Android native | Complex setup, Java | ❌ |
| **HTML5 Canvas + Vite + Capacitor** | **Pure code, fast dev, wraps to Android** | **WebView perf (acceptable for 2D)** | ✅ |

**Why Canvas + Capacitor?**
- Entire game exists as code files — no binary editors needed
- Vite gives hot-reload during development
- Capacitor wraps the HTML5 game as a native Android app
- HTML5 Canvas is performant enough for a 2D game at 60fps
- One codebase, also playable in browser for testing

---

## The game build today (updated in T-366, 2026-12-24)

The game no longer follows the first ECS design (see the history part below). `src/main.js` registers eleven scenes on one
`Game` (fixed 60 Hz update, a draw between two ticks). Every fighter is a hero of the Dot family.

```
main.js -> core/Game.js (loop, scenes, input, camera, FPS overlay)
  |
  +-- scenes/MenuScene.js        Home, a lobby: the player's hero, a rail of four places, TODAY, PLAY = the next level (ui/lobbyParts.js, ui/menuWorld.js)
  +-- scenes/TowerScene.js       the match ("versus"): rules, HUD, input, pause
  |     +-- tower/towerWorld.js  arena, fighter state, weapons, bot, replay (WebGL, own canvas)
  |           +-- tower/fighterView.js   one hero rig per fighter (hero/dots)
  |           +-- tower/powerMoves.js    the superpower of each hero (numbers: config/powers.js)
  |           +-- tower/movement.js, lamps.js, lightPool.js, mapThemes.js, mapArms.js, mapEvents.js, eggs.js,
  |               towerMaps.js, mapMaker.js (maps from a number), levelArms.js, towerData.js, botRanks.js, towerReplay.js
  |           +-- tower/matchFx.js     dust, hits, bursts, the shake of the camera; scenes/versus/matchHud.js: hearts, bars, button pictures
  |           +-- worlds/*             the painted maps w1, w2 ...: plan.js (which world, shape and rule a number has), shapes.js,
  |                                    rules.js, build.js (recipe -> map), ways.js + nav.js (how a robot gets about), toys.js (lifts,
  |                                    lava, wind ...), stage.js + look/ (the painting and its light), check.js (fair? different?)
  +-- scenes/HallScene.js        the hero hall: eight pods, superpowers, what opens a hero (ui/hallWorld.js, ui/powerShow.js)
  +-- scenes/WorkshopScene.js    upgrades, toys, colours, designs, the night lights switch (ui/workshopWorld.js)
  +-- scenes/LevelsScene.js      the level map: one island per ten levels, the ticket of a level (ui/islandWorld.js)
  +-- scenes/DuelScene.js        the free duel: three maps and the six robots
  +-- scenes/EventScene.js       the island of the weekly event (config/weeklyEvent.js, config/eventDuel.js)
  +-- scenes/GameOverScene.js    Result, the page of the rewards: YOU GOT, the gift that opens or the next one, the card moment (ui/resultParts.js)
  +-- scenes/RoadScene.js        STAR ROAD and TODAY (ui/roadWorld.js)
  +-- scenes/LanternBookScene.js every card, on the shelves of a bookcase (ui/bookWorld.js), and RECORDS (ui/recordsPage.js)
  |
  +-- hero/dots/*         the Dot family: one file per hero (family/), rig (buildDot.js), motion, paint (one shader per hero),
  |                       the world a player builds (world.js, things.js), weapon models (arms.js), baked meshes (scripts/bake-dots.mjs)
  +-- hero/lantern/*      what all heroes share: cards, night lights (glowups.js), voices, the state of a rig (rigState.js), rules
  +-- hero/roster.js, hero/cosmetics.js   the cast with the old ids, and the old caps and paints for old saves
  +-- scenes/versus/versusHeroLayer.js    Three.js heroes on #hero-canvas for the 2D screens
  +-- core/nav.js (the menu tree), core/travel.js (how one place opens into another: Game.travel, the curtain)
  +-- ui/uiKit.js, ui/frame.js + ui/topBar.js (the bar of every page), ui/softScroll.js (the road, the shelves of the book),
  |   ui/placeCache.js (pictures and work ahead), ui/tileMarks.js (the mint dots), ui/mainKey.js (the green key), ui/sprites.js, ui/lanternCard.js, ui/itemNames.js, ui/VersusPauseOverlay.js
  +-- config/levels.js (level n from rules: map, arms, rivals, words; what PLAY starts), config/challenge.js (links)
  +-- config/gifts.js (what the levels give, putting a gift on), config/nextThing.js (the bubble), config/marks.js (what is new)
  +-- config/powers.js (powers, upgrades, prices), config/progress.js (save v2, coins), config/settings.js, theme/tokens.js, theme/fonts.js
  +-- audio/*, platform/back.js (Android back), platform/share.js
```

### Scene flow
```
MENU --PLAY--> VERSUS (TowerScene) --match end--> GAME_OVER --REMATCH--> VERSUS
  |                 | pause overlay inside the scene       |--card--> BOOK
  +--LEVEL MAP--> LEVELS --PLAY--> VERSUS                  |--NEXT LEVEL--> VERSUS
  +--HERO HALL--> HALL --STAR BOOK--> BOOK                 |--MAP (after a level)--> LEVELS
  |                 +--UPGRADE--> WORKSHOP                 +--HOME--> MENU
  +--WORKSHOP--> WORKSHOP --HEROES--> HALL
  +--FREE DUEL--> DUEL --PLAY--> VERSUS
Android Back (platform/back.js): in a match it pauses, on Home it puts the app away, in the book it closes the
open card, anywhere else it goes one level up the menu tree (core/nav.js).
```

### Rules that hold the build together
- Scene contract: `onEnter`, `onExit`, `update(dt, game)`, `render(ctx, alpha, game)`, `onResize`.
- The world owns fighter state and rules. `fighterView.js` only draws: the world sets the `ev` bits of a fighter in a
  step and calls `endStep`; the view never writes back. Looks (toys, colours, designs, night lights) never change gameplay
  numbers; superpowers and upgrades do, through `kitOf` in `config/powers.js`. A seeded test in `tests/towerMaps.test.js` compares the states.
- The save is read by scenes, never in a game tick. TowerScene passes `glowUp` to `createTowerWorld` once.
- One light set per hero layer preset; the match has a fixed light pool (5 point lights).

### Outside the game build
- Dev pages: `hero-lab.html`, `hero-gallery.html`, `character-options.html`. They keep the old rig files
  (`hero/buildCharacter.js`, `aliveLayer.js`, `rigParts.js`, `vectorFighter.js`, `characterDef.js`, `hero/options/`).
  The game build imports none of them.
- Test-only: the old match scene (`scenes/VersusGameScene.js`, `scenes/versus/*` except the hero layer,
  `entities/`, `systems/`, `ai/`, `rendering/`, `ui/VersusHUD.js`, `theme/playerRoster.js`). T-42 removes them.
- Not used by anything: `scenes/scenePointerUtils.js`.

---

## History: the first design (2026-02)

The diagrams below describe the first single-player and versus build. They are kept for history only.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                    index.html                        │
│                    main.js                           │
└─────────────┬───────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────┐
│                   Game (core/Game.js)                │
│  ┌──────────┐ ┌───────────┐ ┌────────────────────┐  │
│  │ GameLoop │ │ SceneMgr  │ │ AssetLoader        │  │
│  │ (60fps)  │ │           │ │                    │  │
│  └────┬─────┘ └─────┬─────┘ └────────────────────┘  │
│       │             │                                │
│       ▼             ▼                                │
│  ┌──────────────────────────────────────────────┐    │
│  │              Active Scene                     │    │
│  │  ┌─────────┐ ┌──────────┐ ┌───────────────┐  │    │
│  │  │ Update  │ │ Render   │ │ Handle Input  │  │    │
│  │  │ Systems │ │ Pipeline │ │               │  │    │
│  │  └────┬────┘ └────┬─────┘ └───────────────┘  │    │
│  └───────┼───────────┼──────────────────────────┘    │
│          │           │                                │
│          ▼           ▼                                │
│  ┌───────────┐ ┌──────────┐                          │
│  │ Entities  │ │ Canvas   │                          │
│  │ Pool      │ │ Context  │                          │
│  └───────────┘ └──────────┘                          │
└─────────────────────────────────────────────────────┘
              │
              ▼ (Capacitor)
┌─────────────────────────────────────────────────────┐
│              Android WebView (APK)                   │
└─────────────────────────────────────────────────────┘
```

---

## Module Dependency Graph

```
config (constants, settings)
   │
   ├──► core/Game.js (imports config)
   │       ├──► core/Input.js
   │       ├──► core/Physics.js
   │       ├──► core/Camera.js
   │       └──► core/EventBus.js
   │
   ├──► entities/* (imports core, config)
   │       ├──► Entity.js (base class)
   │       ├──► Player.js
   │       ├──► Bullet.js
   │       └──► Platform.js
   │
   ├──► systems/* (imports entities, core)
   │       ├──► PhysicsSystem.js
   │       └──► VersusCollisionSystem.js
   │
   ├──► rendering/* (imports entities, core)
   │       ├──► SpriteSheet.js
   │       ├──► Animator.js
   │       └──► ParticleEmitter.js
   │
   ├──► ui/* (imports core, rendering)
   │       ├──► VersusHUD.js
   │       └──► VersusPauseOverlay.js
   │
   ├──► scenes/* (imports everything above)
   │       ├──► MenuScene.js
   │       ├──► VersusGameScene.js
   │       └──► GameOverScene.js
   │
   ├──► audio/* (imports core/EventBus)
   │       ├──► AudioManager.js
   │       └──► MusicManager.js
   │
   └──► utils/* (standalone helpers)
           ├──► math.js
           ├──► pool.js
           └──► storage.js
```

---

## Key Design Patterns

### 1. Game Loop (Fixed Timestep)
```javascript
// Pseudocode
const TICK_RATE = 1/60;  // 60 updates per second
let accumulator = 0;

function loop(timestamp) {
    const dt = timestamp - lastTime;
    accumulator += dt;
    
    while (accumulator >= TICK_RATE) {
        update(TICK_RATE);  // Physics & logic
        accumulator -= TICK_RATE;
    }
    
    render(accumulator / TICK_RATE);  // Interpolated render
    requestAnimationFrame(loop);
}
```

### 2. Object Pooling (Bullets)
Bullets are recycled, not garbage collected:
- Pre-allocate pool of 200 bullet objects
- `acquire()` grabs an inactive bullet
- `release()` returns it to the pool
- Zero GC pressure during gameplay

### 3. Event Bus (Decoupling)
Modules communicate through events, not direct references:
```
EventBus.emit('versus:kill', { killerIndex: 0, victimIndex: 1 })
EventBus.emit('versus:dodge', { dodgerIndex: 1 })
EventBus.emit('bullet_fired', { owner: 0, bullet })
```

### 4. Scene State Machine
```
MENU ──[play]──► VERSUS ──[first to 5]──► GAME_OVER
                   │                          │
                   │ [pause]              [rematch]──► VERSUS
                   ▼                      [menu]──► MENU
             PAUSE OVERLAY (inside VERSUS, not a scene)
               [resume]──► VERSUS
               [quit]──► MENU
```

### 5. Scene contract
Every scene is an object registered with `game.registerScene(name, scene)`. `Game` calls only these methods:

| Method | When |
|---|---|
| `onEnter(game, transition)` | The scene becomes current. `transition = { from, to, payload }` |
| `onExit(game, transition)` | Before the next scene enters. Remove listeners here |
| `update(dt, game)` | Each fixed step (`dt` in seconds) |
| `render(ctx, alpha, game)` | Each frame; `alpha` is the interpolation between steps |
| `onResize(width, height, game)` | The viewport changed |
| `onBack(game)` (optional) | Android back or desktop Escape (`src/platform/back.js` `handleBack`). Return `true` when the scene handled it (for example a dialog closed, or Result swallows Back during its 0.8 s input guard); otherwise the router runs `backAction()`: pause in the match, background on Home, one level up the menu tree everywhere else. Desktop Escape skips the router on the scenes in `OWN_ESCAPE` (`versus`, `game_over`); they handle Escape in their own keydown listener, so their `onBack` sees only Android back |
| `handlePointerDown/Move/Up/Cancel(pointer, game)` (optional) | Canvas pointer events; return `true` to take the event. `pointer.echo` marks the second tap of a double tap whose first one opened or closed something (`Game.isEcho`): it may drag, and must press nothing. `ScreenBase` sees to that for its controls and for `fingerDown`; a scene with a handler of its own looks at it |
| `heroFade` (optional property, 0..1) | The scene's own fighter fade. `Game.renderSceneFade` sets `#hero-canvas` opacity to (1 - fade overlay alpha) x `heroFade`, and writes no inline style when the result is 1. Home uses it for the fighter reveal and the come-back after a dialog |

`game.switchScene(name, payload)` is synchronous: `onExit` and `onEnter` run before it returns. `Game` then
fades the new scene in from black over `MOTION.fadeMs` (150 ms), counted from the new scene's first frame (its requestAnimationFrame time, not the clock after the scene drew), and
fades the fighter canvas (`#hero-canvas`) with it; with REDUCE FLASHING on it is a cut.

---

## Performance Strategy

| Technique | What It Does |
|---|---|
| Object pooling | Eliminates GC for bullets, particles |
| Spatial hashing | Fast collision queries (grid-based) |
| Dirty rectangles | Only redraw changed screen areas |
| Sprite batching | Minimize canvas state changes |
| Off-screen canvas | Pre-render static elements |
| requestAnimationFrame | Sync with display refresh |
| Fixed timestep | Consistent physics regardless of FPS |
