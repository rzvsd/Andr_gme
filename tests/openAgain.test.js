import { expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));
const app = vi.hoisted(() => ({ minimizeApp: vi.fn(), addListener: vi.fn() }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock("@capacitor/app", () => ({ App: app }));

import { bindAndroidBack, handleBack } from "../src/platform/back.js";

// Android keeps the game alive after Back on the lobby. To the player it was closed: opened again, it starts with the film.
it("plays the film when the player left with Back and opens the game again, and not after a short look at another app", async () => {
  const on = {};
  const page = { hidden: false, addEventListener: (name, f) => { on[name] = f; } };
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", { addEventListener: () => {} });
  const went = [];
  const game = { currentSceneName: "menu", currentScene: {}, switchScene: (name) => { went.push(name); return true; } };
  await bindAndroidBack(game);
  const awayAndBack = () => { for (const hidden of [true, false]) { page.hidden = hidden; on.visibilitychange(); } };
  awayAndBack();
  expect(went).toEqual([]);
  handleBack(game);
  expect(app.minimizeApp).toHaveBeenCalledTimes(1);
  awayAndBack();
  awayAndBack();
  expect(went).toEqual(["story_intro"]);
  vi.unstubAllGlobals();
});
