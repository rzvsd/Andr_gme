// Android Back and app pause. Back in a match pauses (a second Back resumes); on Locker and Result it goes
// Home; in the Lantern Book it closes an open card or goes back to where the book came from; on Home it puts the app in the background. Leaving the app in a match pauses it.
import { Capacitor } from "@capacitor/core";

export function backAction(sceneName) {
  if (sceneName === "versus") return "pause";
  if (sceneName === "menu") return "minimize";
  if (sceneName === "book") return "book";
  return "menu";
}

export async function bindAndroidBack(game) {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.currentSceneName === "versus") game.currentScene?.setPaused?.(true);
  });
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { App } = await import("@capacitor/app");
    App.addListener("backButton", () => {
      const action = backAction(game.currentSceneName);
      if (action === "pause") game.currentScene?.setPaused?.(!game.currentScene.paused);
      else if (action === "minimize") App.minimizeApp();
      else if (action === "book") game.currentScene.goBack(game);
      else game.switchScene("menu");
    });
  } catch {
    // No plugin: Android keeps its default Back.
  }
}
