// Android Back, desktop Escape and app pause. Back in a match pauses (a second Back resumes); on a menu page it goes
// one level up the menu tree (core/nav.js), as the BACK key of the page does: to the lobby, from the hero page to the
// hall, from the Lantern Book to where it came from; on the lobby it puts the app in the background. Leaving the app
// in a match pauses it. A scene can take Back first with an optional onBack(game) that returns true (a dialog or an
// open card closes).
import { Capacitor } from "@capacitor/core";
import { openGame } from "../config/introGate.js";
import { goUp } from "../core/nav.js";

// These scenes handle Escape themselves (TowerScene pause, GameOverScene MENU), so the router skips them.
const OWN_ESCAPE = new Set(["versus", "game_over"]);

let appPlugin = null;
let left = false; // the player closed the game: Back on the lobby. Android keeps it alive, but to the player it opens anew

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
  else if (action === "minimize") { // web: nothing
    left = Boolean(appPlugin);
    appPlugin?.minimizeApp();
  }
  // The page's own way back (the kit: goBack), with its travel; a scene without one goes up the tree, else Home.
  else if (typeof game.currentScene?.goBack === "function") game.currentScene.goBack(game);
  else if (!goUp(game)) game.switchScene("menu");
}

export async function bindAndroidBack(game) {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.currentSceneName === "versus") game.currentScene?.setPaused?.(true);
    if (!document.hidden && left) {
      left = false;
      if (game.currentSceneName === "menu") openGame(game); // the film again, as at every start
    }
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
