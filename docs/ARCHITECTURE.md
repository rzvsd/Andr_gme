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
| `onBack(game)` (optional) | Android back or desktop Escape (`src/platform/back.js` `handleBack`). Return `true` when the scene handled it (for example a dialog closed, or Result swallows Back during its 0.8 s input guard); otherwise the router runs `backAction()`: pause in the match, background on Home, Home everywhere else. Desktop Escape skips the router on the scenes in `OWN_ESCAPE` (`versus`, `game_over`); they handle Escape in their own keydown listener, so their `onBack` sees only Android back |
| `handlePointerDown/Move/Up/Cancel(pointer, game)` (optional) | Canvas pointer events; return `true` to take the event |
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
