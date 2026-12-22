# Usage map (written by check.mjs)

The game build: 51 modules, reached from `src/main.js`. Each one is imported by the game build and each imported name is used.

- `src/audio/AudioManager.js`
- `src/audio/MusicManager.js`
- `src/audio/audioUtils.js`
- `src/audio/synthAudio.js`
- `src/config/constants.js`
- `src/config/progress.js`
- `src/config/settings.js`
- `src/core/Camera.js`
- `src/core/EventBus.js`
- `src/core/Game.js`
- `src/core/Input.js`
- `src/hero/cosmetics.js`
- `src/hero/lantern/buildLantern.js`
- `src/hero/lantern/cards.js`
- `src/hero/lantern/creatures.js`
- `src/hero/lantern/glowups.js`
- `src/hero/lantern/motion.js`
- `src/hero/lantern/rigState.js`
- `src/hero/lantern/rules.js`
- `src/hero/lantern/voices.js`
- `src/hero/roster.js`
- `src/main.js`
- `src/platform/back.js`
- `src/platform/share.js`
- `src/scenes/GameOverScene.js`
- `src/scenes/LanternBookScene.js`
- `src/scenes/LockerScene.js`
- `src/scenes/MenuScene.js`
- `src/scenes/TowerScene.js`
- `src/scenes/versus/versusHeroLayer.js`
- `src/theme/fonts.js`
- `src/theme/tokens.js`
- `src/tower/botRanks.js`
- `src/tower/eggs.js`
- `src/tower/fighterView.js`
- `src/tower/lamps.js`
- `src/tower/lightPool.js`
- `src/tower/mapArms.js`
- `src/tower/mapEvents.js`
- `src/tower/mapThemes.js`
- `src/tower/movement.js`
- `src/tower/towerData.js`
- `src/tower/towerMaps.js`
- `src/tower/towerReplay.js`
- `src/tower/towerWorld.js`
- `src/ui/VersusPauseOverlay.js`
- `src/ui/itemNames.js`
- `src/ui/lanternCard.js`
- `src/ui/uiKit.js`
- `src/ui/uiUtils.js`
- `src/utils/storage.js`

Not in the game build: 47 modules. "dev page" = reached from hero-lab.html, hero-gallery.html or character-options.html; "tests" = a test file imports it.

| Module | Used by |
|---|---|
| `src/ai/VersusBotController.js` | tests |
| `src/ai/versusBotCourse.js` | tests |
| `src/config/versusMatchMode.js` | tests |
| `src/core/Physics.js` | tests |
| `src/core/VersusInput.js` | tests |
| `src/entities/Bullet.js` | tests |
| `src/entities/Entity.js` | tests |
| `src/entities/Platform.js` | tests |
| `src/entities/Player.js` | tests |
| `src/hero/aliveLayer.js` | dev page |
| `src/hero/bible.js` | dev page |
| `src/hero/buildCharacter.js` | dev page |
| `src/hero/characterDef.js` | dev page |
| `src/hero/gallery.js` | dev page |
| `src/hero/heroLab.js` | dev page |
| `src/hero/options/buildOptionFighter.js` | dev page |
| `src/hero/options/directions.js` | dev page |
| `src/hero/options/lanternOption.js` | dev page |
| `src/hero/options/optionMotion.js` | dev page |
| `src/hero/options/page.js` | dev page |
| `src/hero/rigParts.js` | dev page |
| `src/hero/sounds.js` | dev page |
| `src/hero/tells.js` | dev page |
| `src/hero/vectorFighter.js` | dev page |
| `src/rendering/Animator.js` | tests |
| `src/rendering/ParticleEmitter.js` | tests |
| `src/rendering/SpriteSheet.js` | tests |
| `src/scenes/scenePointerUtils.js` | nothing |
| `src/scenes/versus/versusAssets.js` | tests |
| `src/scenes/versus/versusConfig.js` | tests |
| `src/scenes/versus/versusEffects.js` | tests |
| `src/scenes/versus/versusMatch.js` | tests |
| `src/scenes/versus/versusPlayers.js` | tests |
| `src/scenes/versus/versusProjectiles.js` | tests |
| `src/scenes/versus/versusRenderer.js` | tests |
| `src/scenes/versus/versusShots.js` | tests |
| `src/scenes/versusArena.js` | tests |
| `src/scenes/VersusGameScene.js` | tests |
| `src/scenes/VersusRoundManager.js` | tests |
| `src/systems/PhysicsSystem.js` | tests |
| `src/systems/systemUtils.js` | tests |
| `src/systems/VersusCollisionSystem.js` | tests |
| `src/systems/versusPlayerIndex.js` | tests |
| `src/theme/playerRoster.js` | tests |
| `src/ui/VersusHUD.js` | tests |
| `src/utils/math.js` | tests |
| `src/utils/pool.js` | tests |
