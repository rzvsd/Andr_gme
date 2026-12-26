import { Game } from "./core/Game.js";
import { loadSettings } from "./config/settings.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { TowerScene } from "./scenes/TowerScene.js";
import { GameOverScene } from "./scenes/GameOverScene.js";
import { DuelScene } from "./scenes/DuelScene.js";
import { HallScene } from "./scenes/HallScene.js";
import { WorkshopScene } from "./scenes/WorkshopScene.js";
import { LanternBookScene } from "./scenes/LanternBookScene.js";
import { LevelsScene } from "./scenes/LevelsScene.js";
import { EventScene } from "./scenes/EventScene.js";
import { RoadScene } from "./scenes/RoadScene.js";
import { SettingsScene } from "./scenes/SettingsScene.js";
import { AudioManager } from "./audio/AudioManager.js";
import { MusicManager } from "./audio/MusicManager.js";
import { loadGameFonts } from "./theme/fonts.js";
import { bindAndroidBack } from "./platform/back.js";
import * as haptics from "./platform/haptics.js";
import { challengeFromHash } from "./config/challenge.js";

function boot() {
  const canvas = document.getElementById("game-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Expected a <canvas id="game-canvas"> element.');
  }

  const game = new Game(canvas);
  // Dev FPS overlay (A-08): http://localhost:5173/?fps=1, or triple-tap the top-left corner.
  game.fpsOverlayVisible = new URLSearchParams(window.location.search).has("fps");
  const settings = loadSettings();

  const audioManager = new AudioManager(game.eventBus, {
    enabled: settings.soundEnabled,
    volume: settings.sfxVolume,
  });
  audioManager.subscribe();

  const musicManager = new MusicManager(game.eventBus, {
    enabled: settings.musicEnabled,
    volume: settings.musicVolume,
  });
  musicManager.subscribe();
  haptics.subscribe(game.eventBus);

  game.audioManager = audioManager;
  game.musicManager = musicManager;
  game.sceneData = {};
  // A friend's challenge link ("#c=..."): Home offers it. The hash is cleared so a reload does not offer it again.
  const takeChallenge = () => {
    const challenge = challengeFromHash(window.location.hash);
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
    return challenge;
  };
  game.challenge = takeChallenge();
  window.addEventListener("hashchange", () => {
    game.challenge = takeChallenge();
    if (game.challenge && game.currentSceneName === "menu") game.currentScene?.offerChallenge?.(game);
  });
  // Dev handle for checks from the browser console.
  if (import.meta.env.DEV) window.__game = game;

  game.registerScene("menu", new MenuScene());
  game.registerScene("versus", new TowerScene());
  game.registerScene("game_over", new GameOverScene());
  game.registerScene("duel", new DuelScene());
  game.registerScene("hall", new HallScene());
  game.registerScene("workshop", new WorkshopScene());
  game.registerScene("book", new LanternBookScene());
  game.registerScene("levels", new LevelsScene());
  game.registerScene("event", new EventScene());
  game.registerScene("road", new RoadScene());
  game.registerScene("settings", new SettingsScene());
  bindAndroidBack(game);
  // Bounded wait for the bundled fonts so the first frame is not drawn in a fallback face.
  loadGameFonts(800).then(() => {
    game.switchScene("menu", { restart: true });
    game.start();
  });

  window.addEventListener(
    "beforeunload",
    () => {
      audioManager.dispose();
      musicManager.dispose();
    },
    { once: true }
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
