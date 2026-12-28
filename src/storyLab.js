import { Game } from "./core/Game.js";
import { loadSettings } from "./config/settings.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { HallScene } from "./scenes/HallScene.js";
import { StoryIntroScene } from "./scenes/StoryIntroScene.js";
import { StoryEndFilmScene } from "./scenes/StoryEndFilmScene.js";
import { StoryCardScene } from "./scenes/StoryCardScene.js";
import { FormScene } from "./scenes/FormScene.js";
import { AudioManager } from "./audio/AudioManager.js";
import { loadGameFonts } from "./theme/fonts.js";
import { bindAndroidBack } from "./platform/back.js";
import { ScreenBase, rect } from "./ui/uiKit.js";
import { drawStoryLine } from "./ui/storyParts.js";
import { afterWinLine } from "./ui/storyWords.js";

// The line after each win, as the result screen would show it (all twenty, one under another in two columns).
class LineLab extends ScreenBase {
  sceneName = "story_line";
  onEnter(game, t) { this.enterBase(game, t); this.at = performance.now(); }
  onExit() { this.exitBase(); }
  update() {}
  render(ctx, _a, game) {
    this.beginScreen(ctx);
    for (let i = 0; i < 20; i++) drawStoryLine(this, ctx, rect(48 + (i % 2) * 404, 24 + Math.floor(i / 2) * 37, 388, 32), `${i + 1}. ${afterWinLine(i + 1)}`, { ms: performance.now() - this.at, reduce: this.reduceFlashing });
    this.endBox(ctx);
    this.renderHeroes(game, 100, []);
  }
}

// Dev page for the LIGHTS OUT! story screens (T-486..T-488), before the joining step puts them in the game (T-489).
//   /story-lab.html?scene=intro            the intro (it ends on the lobby)
//   /story-lab.html?scene=intro&film=off   the drawn intro, which plays where the film cannot
//   /story-lab.html?scene=card&level=20    a memory card (10 or 20)
//   /story-lab.html?scene=form&hero=gulp&wins=5&champion=1&form=1
//   /story-lab.html?scene=line             the twenty lines after a win
// Not part of the build: vite builds index.html only.
const q = new URLSearchParams(window.location.search);
loadSettings(); // REDUCE FLASHING and the rest, as main.js reads them
const game = new Game(document.getElementById("game-canvas"));
game.audioManager = new AudioManager(game.eventBus, { enabled: true, volume: 0.6 });
game.audioManager.subscribe();
game.sceneData = {};
window.__game = game;
game.registerScene("menu", new MenuScene());
game.registerScene("hall", new HallScene());
game.registerScene("story_intro", new StoryIntroScene(q.get("film") === "off" ? { film: () => null } : undefined));
game.registerScene("story_card", new StoryCardScene());
game.registerScene("story_end_film", new StoryEndFilmScene());
game.registerScene("story_form", new FormScene());
game.registerScene("story_line", new LineLab());
bindAndroidBack(game);
const scene = q.get("scene") ?? "intro";
const payload = scene === "card"
  ? { level: Number(q.get("level") ?? 10) }
  : scene === "form"
    ? { hero: q.get("hero") ?? "gulp", state: { open: q.get("open") === "1", ready: q.get("ready") === "1", level: 20, price: 300, light: Number(q.get("light") ?? 450), form: Number(q.get("form") ?? 1) } }
    : {};
loadGameFonts(800).then(() => {
  game.switchScene(`story_${scene}`, payload);
  game.start();
});
