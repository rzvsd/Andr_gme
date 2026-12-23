// Android Back, desktop Escape and app pause. Back in a match pauses (a second Back resumes); in the hall, the workshop, the maps,
// Settings and Result it goes Home; the Lantern Book goes back to where it came from; on Home it puts the app in
// the background. Leaving the app in a match pauses it. A scene can take Back first with an optional onBack(game)
// that returns true (a dialog or an open card closes).
import { Capacitor } from "@capacitor/core";

// These scenes handle Escape themselves (TowerScene pause, GameOverScene MENU), so the router skips them.
const OWN_ESCAPE = new Set(["versus", "game_over"]);

let appPlugin = null;

export function backAction(sceneName) {
  if (sceneName === "versus") return "pause";
  if (sceneName === "menu") return "minimize";
  if (sceneName === "book") return "book";
  return "menu";
}

export function handleBack(game) {
  if (game.currentScene?.onBack?.(game) === true) return;
  const action = backAction(game.currentSceneName);
  if (action === "pause") game.currentScene?.setPaused?.(!game.currentScene.paused);
  else if (action === "minimize") appPlugin?.minimizeApp(); // web: nothing
  else if (action === "book") game.currentScene.goBack(game);
  else game.switchScene("menu");
}

export async function bindAndroidBack(game) {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.currentSceneName === "versus") game.currentScene?.setPaused?.(true);
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.code !== "Escape" || OWN_ESCAPE.has(game.currentSceneName)) return;
    event.preventDefault();
    handleBack(game);
  });
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { App } = await import("@capacitor/app");
    appPlugin = App;
    App.addListener("backButton", () => handleBack(game));
  } catch {
    // No plugin: Android keeps its default Back.
  }
}
