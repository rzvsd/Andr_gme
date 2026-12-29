// The owner's phone updates itself (docs/PHONE_UPDATES.md). The app looks for a new version when the game opens and when
// it comes back to the screen, fetches it quietly, and shows it at the next start. An app that stays open in the
// background shows it when the owner comes back after a while. Never in the middle of a match. Only in the owner's build:
// main.js asks OWNER_BUILD first, so a build for players does not hold this code.
import { Capacitor, registerPlugin } from "@capacitor/core";

export const BUILD = typeof __BUILD__ === "number" ? __BUILD__ : 0; // seconds: the time of the commit it was built from
const LOOK_EVERY = 10 * 60e3;
const AWAY = 5 * 60e3;

let state = "off"; // off, none, waiting, app (the update needs a new app, by USB)

// The line in Settings, ABOUT: at most 44 letters.
export function updateLine(build = BUILD, now = state) {
  if (now === "app") return "A new version needs an install from the PC.";
  if (!build) return "Owner's version, for this phone only.";
  const when = new Date(build * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return now === "waiting" ? "New version ready: close and open the game." : `Owner's version of ${when}.`;
}

export function watchUpdates(game, plugin = Capacitor.isPluginAvailable("Updates") ? registerPlugin("Updates") : null, clock = Date.now) {
  if (!plugin) return;
  let looked = -Infinity;
  let hiddenAt = null;
  const look = async () => {
    if (clock() - looked < LOOK_EVERY) return;
    looked = clock();
    try {
      ({ state } = await plugin.check({ build: BUILD }));
    } catch {
      looked = -Infinity; // no internet: look again when the game comes back
    }
  };
  plugin.ready().catch(() => {}); // this version runs; without it the app goes back to the one before
  look();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hiddenAt = clock();
      return;
    }
    const away = hiddenAt === null ? 0 : clock() - hiddenAt;
    if (state === "waiting" && away >= AWAY && game.currentSceneName !== "versus") plugin.restart().catch(() => {});
    else look();
  });
}
