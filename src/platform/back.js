// Android Back and app pause. Back in a match pauses (a second Back resumes); on Locker and Result it goes
// Home; on Home it puts the app in the background. Leaving the app in a match pauses it.
import { Capacitor } from "@capacitor/core";

export function backAction(sceneName) {
  if (sceneName === "versus") return "pause";
  if (sceneName === "menu") return "minimize";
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
      else game.switchScene("menu");
    });
  } catch {
    // No plugin: Android keeps its default Back.
  }
}
