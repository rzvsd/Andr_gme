import { beforeEach, describe, expect, it, vi } from "vitest";

const STORAGE_KEY = "bullet-dodge-arena:settings";

function createStorageMock() {
  const store = new Map();

  return {
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    removeItem(key) {
      store.delete(String(key));
    },
  };
}

describe("settings hardening", () => {
  beforeEach(() => {
    vi.resetModules();
    globalThis.localStorage = createStorageMock();
  });

  it("coerces loaded settings to expected types and ranges", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        soundEnabled: "false",
        musicEnabled: 1,
        musicVolume: "1.5",
        sfxVolume: -3,
        controlScheme: "KEYBOARD",
        ignored: "value",
      })
    );

    const { loadSettings } = await import("../src/config/settings.js");
    const loaded = loadSettings({ systemReduce: false });

    expect(loaded).toEqual({
      soundEnabled: false,
      musicEnabled: true,
      musicVolume: 1,
      sfxVolume: 0,
      controlScheme: "keyboard",
      vibration: true,
      leftHanded: false,
      playCounts: true,
      reduceFlashing: false,
    });
    expect(loaded).not.toHaveProperty("ignored");
  });

  it("sanitizes partial saves and preserves previous valid values", async () => {
    const { loadSettings, saveSettings } = await import("../src/config/settings.js");

    const initial = loadSettings({ systemReduce: false });
    expect(initial.musicVolume).toBe(0.7);

    const updated = saveSettings({
      soundEnabled: "0",
      musicVolume: "not-a-number",
      controlScheme: "unknown",
    });

    expect(updated).toEqual({
      soundEnabled: false,
      musicEnabled: true,
      musicVolume: 0.7,
      sfxVolume: 0.8,
      controlScheme: "touch",
      vibration: true,
      leftHanded: false,
      playCounts: true,
      reduceFlashing: null,
    });

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(persisted).toEqual(updated);
  });

  it("keeps reduceFlashing (DDC 4.4): off by default, a saved ON loads ON, a later partial save keeps it", async () => {
    const { loadSettings, saveSettings } = await import("../src/config/settings.js");
    expect(loadSettings().reduceFlashing).toBe(false);
    expect(saveSettings({ reduceFlashing: true }).reduceFlashing).toBe(true);
    expect(loadSettings().reduceFlashing).toBe(true);
    expect(saveSettings({ musicVolume: 0.2 }).reduceFlashing).toBe(true);
    expect(saveSettings({ reduceFlashing: false }).reduceFlashing).toBe(false);
  });

  it("follows the system reduced-motion setting until the player chooses", async () => {
    const { loadSettings, getSettings } = await import("../src/config/settings.js");
    expect(loadSettings({ systemReduce: true }).reduceFlashing).toBe(true);
    expect(getSettings().reduceFlashing).toBe(true);

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ reduceFlashing: false }));
    expect(loadSettings({ systemReduce: true }).reduceFlashing).toBe(false);

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ reduceFlashing: "yes" }));
    expect(loadSettings({ systemReduce: true }).reduceFlashing).toBe(true);
  });

  it("upgrades an old 5-key save without writing on load", async () => {
    const old = JSON.stringify({ soundEnabled: false, musicEnabled: true, musicVolume: 0.5, sfxVolume: 0.8, controlScheme: "touch" });
    localStorage.setItem(STORAGE_KEY, old);
    const { loadSettings } = await import("../src/config/settings.js");

    expect(loadSettings({ systemReduce: false })).toMatchObject({
      soundEnabled: false,
      musicVolume: 0.5,
      vibration: true,
      leftHanded: false,
      reduceFlashing: false,
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBe(old);
  });

  it("keeps following the system after another toggle, and getSettings() is the frozen effective copy", async () => {
    const { loadSettings, saveSettings, getSettings } = await import("../src/config/settings.js");
    loadSettings({ systemReduce: true });
    saveSettings({ soundEnabled: false });

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).reduceFlashing).toBeNull();
    expect(getSettings()).toMatchObject({ soundEnabled: false, reduceFlashing: true });
    expect(Object.isFrozen(getSettings())).toBe(true);

    localStorage.setItem(STORAGE_KEY, "{}");
    expect(getSettings().soundEnabled).toBe(false);

    saveSettings({ reduceFlashing: false, vibration: false, leftHanded: true });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ reduceFlashing: false, vibration: false, leftHanded: true });
    expect(getSettings()).toMatchObject({ reduceFlashing: false, vibration: false, leftHanded: true });
  });

  it("vibrates on a hit and on a knockout, only on native and only with VIBRATION on", async () => {
    const calls = [];
    let native = true;
    vi.doMock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native } }));
    vi.doMock("@capacitor/haptics", () => ({
      Haptics: {
        impact: async (o) => calls.push(`impact:${o.style}`),
        notification: async (o) => calls.push(`notification:${o.type}`),
      },
      ImpactStyle: { Light: "LIGHT", Medium: "MEDIUM", Heavy: "HEAVY" },
      NotificationType: { Success: "SUCCESS" },
    }));
    const { EventBus } = await import("../src/core/EventBus.js");
    const { saveSettings } = await import("../src/config/settings.js");
    const haptics = await import("../src/platform/haptics.js");
    const bus = new EventBus();
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const off = haptics.subscribe(bus);

    bus.emit("versus:player_hit", { team: 0 });
    bus.emit("versus:player_hit", { team: 1 });
    bus.emit("versus:kill", { winner: 1, weapon: "base" });
    await haptics.win();
    await settle();
    expect(calls).toEqual(["impact:MEDIUM", "impact:LIGHT", "impact:HEAVY", "notification:SUCCESS"]); // hit, a hit of the player's own, knockout

    calls.length = 0;
    saveSettings({ vibration: false });
    bus.emit("versus:kill", { winner: 0 });
    await haptics.impactLight();
    saveSettings({ vibration: true });
    native = false;
    await haptics.impactLight();
    native = true;
    off();
    bus.emit("versus:kill", { winner: 0 });
    await settle();
    expect(calls).toEqual([]);

    vi.doUnmock("@capacitor/core");
    vi.doUnmock("@capacitor/haptics");
  });

  it("puts a change into the settings of the phone, so what another tab switched off stays off", async () => {
    const { loadSettings, saveSettings, getSettings, savedSetting } = await import("../src/config/settings.js");
    loadSettings();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ playCounts: false })); // the other tab
    saveSettings({ soundEnabled: false });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ playCounts: false, soundEnabled: false });
    expect([getSettings().playCounts, savedSetting("playCounts")]).toEqual([false, false]);
  });

  it("keeps the changes of this visit when the phone refuses to save them", async () => {
    const { loadSettings, saveSettings, getSettings } = await import("../src/config/settings.js");
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ soundEnabled: true, musicEnabled: true }));
    loadSettings();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { setItem } = localStorage;
    localStorage.setItem = () => { throw new Error("full"); };
    saveSettings({ soundEnabled: false });
    saveSettings({ musicEnabled: false });
    expect(getSettings()).toMatchObject({ soundEnabled: false, musicEnabled: false });
    expect(loadSettings()).toMatchObject({ soundEnabled: false, musicEnabled: false }); // the next match reads them again
    localStorage.setItem = setItem;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ playCounts: false })); // another tab, once the phone saves again
    saveSettings({ vibration: false });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ playCounts: false, soundEnabled: false, vibration: false });
  });
});

// Settings screen (harness/DESIGN-DIRECTION.md 5.2, 5.3): the layout table, the dialogs and what each control does.
describe("settings screen", () => {
  const R = (x, y, width, height) => ({ x, y, width, height });
  const near = (a, b) => Math.abs(a - b) <= 0.5;
  const sameRect = (a, b) => near(a.x, b.x) && near(a.y, b.y) && near(a.width, b.width) && near(a.height, b.height);
  const PROGRESS_KEY = "bullet-dodge-arena:progress_v1";

  function fakeGame() {
    return {
      viewWidth: 844,
      viewHeight: 390,
      switchScene: vi.fn(),
      audioManager: { setEnabled: vi.fn() },
      musicManager: { setEnabled: vi.fn() },
      eventBus: { emit: vi.fn() },
    };
  }

  async function enterSettings(progress) {
    if (progress) localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    const { loadSettings } = await import("../src/config/settings.js");
    loadSettings({ systemReduce: false });
    const { SettingsScene } = await import("../src/scenes/SettingsScene.js");
    const scene = new SettingsScene();
    const game = fakeGame();
    scene.onEnter(game);
    // Screen controls, or the open dialog's buttons and scrim (the kit's hit list).
    const control = (id) => scene.hitList().find((c) => c.id === id) ?? scene.controls.find((c) => c.id === id);
    return { scene, game, control };
  }

  beforeEach(() => {
    vi.resetModules();
    globalThis.localStorage = createStorageMock();
  });

  it("lays out every rect of direction 5.2 within 0.5 px", async () => {
    const { buildSettingsLayout } = await import("../src/scenes/SettingsScene.js");
    const L = buildSettingsLayout();
    const want = {
      sound: R(48, 96, 384, 56),
      music: R(48, 164, 384, 56),
      vibration: R(48, 232, 384, 56),
      reduce: R(456, 96, 384, 56),
      tutorial: R(456, 164, 384, 56),
      left: R(456, 232, 384, 56),
      reset: R(48, 328, 384, 56),
      privacy: R(456, 328, 180, 56),
      about: R(660, 328, 180, 56),
    };
    const got = { reset: L.reset, privacy: L.privacy, about: L.about };
    for (const r of L.rows) got[r.id] = r.touch;
    expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
    for (const [id, r] of Object.entries(want)) expect(sameRect(got[id], r), `${id} ${JSON.stringify(got[id])}`).toBe(true);
    expect(L.rows.map((r) => r.text)).toEqual(["SOUND EFFECTS", "MUSIC", "VIBRATION", "LESS FLASHING", "REPLAY TUTORIAL", "LEFT-HANDED"]);
  });

  it("keeps the touch, gap and grid rules (principles 6 and 7)", async () => {
    const { buildSettingsLayout } = await import("../src/scenes/SettingsScene.js");
    const { GRID, HIT, colX } = await import("../src/theme/tokens.js");
    const L = buildSettingsLayout();
    const rects = [...L.rows.map((r) => r.touch), L.reset, L.privacy, L.about];
    const starts = Array.from({ length: 12 }, (_, n) => colX(n));
    for (const r of rects) {
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width).toBeLessThanOrEqual(GRID.right);
      expect(starts).toContain(r.x);
      expect(starts.map((s) => s + GRID.col)).toContain(r.x + r.width);
      expect(r.y % 4).toBe(0);
      expect((r.y + r.height) % 4).toBe(0);
      expect(r.y >= GRID.top && r.y + r.height <= GRID.bottom).toBe(true); // nothing under the bar
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const gap = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
        expect(gap).toBeGreaterThanOrEqual(HIT.touchGap);
      }
    }
    // Stacked rows exactly GRID.row apart; the bottom line 40 under the rows (the one named exception).
    for (const x of [colX(0), colX(6)]) {
      const col = L.rows.map((r) => r.touch).filter((r) => r.x === x).sort((a, b) => a.y - b.y);
      col.slice(1).forEach((r, i) => expect(r.y - (col[i].y + col[i].height)).toBe(GRID.row));
      expect(L.reset.y - (col[col.length - 1].y + col[col.length - 1].height)).toBe(40);
    }
    expect(L.reset.y + L.reset.height).toBe(GRID.bottom);
  });

  it("says NOT SAVED after a switch the phone did not keep, and the switch still works", async () => {
    const { scene, game, control } = await enterSettings();
    const { getSettings } = await import("../src/config/settings.js");
    const said = [];
    scene.kitLabel = (_ctx, text) => { said.push(text); return 0; };
    scene.beginScreen = scene.endBox = scene.drawFrame = scene.row = scene.outline = scene.secondary = scene.dialog = () => {};
    const words = () => { said.length = 0; scene.render({}); return said; };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { setItem } = localStorage;
    expect(words()).toEqual([]);
    localStorage.setItem = () => { throw new Error("full"); };
    control("sound").onPress(game);
    expect([getSettings().soundEnabled, words()]).toEqual([false, ["NOT SAVED"]]);
    localStorage.setItem = setItem;
    control("sound").onPress(game);
    expect([getSettings().soundEnabled, words()]).toEqual([true, []]);
    warn.mockRestore();
  });

  it("places the reset, privacy and about dialogs as direction 5.2 and 5.3", async () => {
    const { dialogLayout } = await import("../src/ui/uiKit.js");
    const { resetDialogSpec, privacyDialogSpec, aboutDialogSpec } = await import("../src/scenes/SettingsScene.js");
    const spec = resetDialogSpec({ stars: 253, coins: 955, levels: "3".repeat(37) });
    const reset = dialogLayout(spec);
    expect(spec.title).toBe("START OVER?");
    expect(spec.lines.map((l) => l.text)).toEqual(["You lose 37 levels, 253 stars, 955 coins", "and all you unlocked.", "Settings stay. This cannot be undone."]);
    const most = resetDialogSpec({ stars: 99999, coins: 99999, levels: "3".repeat(10000) });
    for (const { text } of most.lines) expect(text.length).toBeLessThanOrEqual(50); // 53 letters fit the panel at 800 x 360
    expect(sameRect(reset.panel, R(184, 76, 520, 264))).toBe(true);
    expect(reset.title).toEqual({ x: 216, y: 124 });
    expect(reset.body).toEqual([{ x: 216, y: 164 }, { x: 216, y: 190 }, { x: 216, y: 216 }]);
    const [resetBtn, keepBtn] = reset.buttons;
    expect([resetBtn.text, resetBtn.kind, keepBtn.text, keepBtn.kind]).toEqual(["RESET", "outline", "KEEP PROGRESS", "primary"]);
    expect(sameRect(resetBtn.touch, R(216, 244, 128, 64)) && sameRect(keepBtn.touch, R(356, 244, 316, 64))).toBe(true);
    // Two taps on one spot of RESET PROGRESS, also with a thumb that slips: the second one never lands on RESET.
    const { buildSettingsLayout } = await import("../src/scenes/SettingsScene.js");
    const { gap } = await import("./helpers/menuScreens.js");
    expect(gap(resetBtn.touch, buildSettingsLayout().reset)).toBeGreaterThan(16);
    expect(spec.safeId).toBe(keepBtn.id);
    expect(resetDialogSpec({ stars: 1, coins: 0, levels: "" }).lines[0].text).toBe("You lose 1 star");
    expect(resetDialogSpec({ stars: 1, coins: 1, levels: "1" }).lines[0].text).toBe("You lose 1 level, 1 star, 1 coin");

    for (const [s, title] of [[privacyDialogSpec({ server: "" }), "PRIVACY"], [aboutDialogSpec("1.0.0"), "ABOUT"]]) {
      const d = dialogLayout(s);
      expect(s.title).toBe(title);
      expect(sameRect(d.panel, R(184, 76, 520, 308))).toBe(true);
      expect(d.buttons.map((b) => [b.text, b.kind])).toEqual([["CLOSE", "primary"]]);
      expect(sameRect(d.buttons[0].touch, R(492, 288, 180, 64))).toBe(true);
      expect(s.lines.length).toBeLessThanOrEqual(4);
      for (const l of s.lines) expect(l.text.length).toBeLessThanOrEqual(44);
    }
    expect(privacyDialogSpec({ server: "" }).lines.map((l) => l.text)).toEqual([
      "No ads, nothing to buy, no account.",
      "No data collected: all stays on this phone.",
      "Share and Challenge send the match, your",
      "score and a link to the game. No name.",
    ]);
    expect(aboutDialogSpec("1.0.0").lines[0].text).toBe("Blind Duel 1.0.0.");
  });

  it("applies and saves each toggle at once, with its side effect", async () => {
    const { scene, game, control } = await enterSettings();
    const { getSettings } = await import("../src/config/settings.js");
    const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY));

    control("sound").onPress(game);
    expect(game.audioManager.setEnabled).toHaveBeenLastCalledWith(false);
    control("music").onPress(game);
    expect(game.musicManager.setEnabled).toHaveBeenLastCalledWith(false);
    control("vibration").onPress(game);
    expect(stored()).toMatchObject({ soundEnabled: false, musicEnabled: false, vibration: false, reduceFlashing: null });
    control("reduce").onPress(game);
    expect(stored().reduceFlashing).toBe(true);
    expect(getSettings()).toMatchObject({ soundEnabled: false, musicEnabled: false, vibration: false, reduceFlashing: true });
    control("sound").onPress(game);
    expect(game.audioManager.setEnabled).toHaveBeenLastCalledWith(true);
    control("left").onPress(game);
    expect(stored().leftHanded).toBe(true);

    // A reload reads the same values (principle 14).
    vi.resetModules();
    const { loadSettings } = await import("../src/config/settings.js");
    expect(loadSettings({ systemReduce: false })).toMatchObject({ soundEnabled: true, musicEnabled: false, vibration: false, reduceFlashing: true });
  });

  it("disables RESET PROGRESS on a fresh save", async () => {
    const { control } = await enterSettings();
    expect(control("reset").disabled).toBe(true);
    const played = await enterSettings({ stars: 3, matches: 1, tutorialDone: true, unlocked: [] });
    expect(played.control("reset").disabled).toBe(false);
  });

  it("closes each dialog on back with the safe answer, and resets only on RESET", async () => {
    const save = { stars: 27, matches: 14, tutorialDone: true, unlocked: ["hat:beanie"], dayCount: 6 };
    const { scene, game, control } = await enterSettings(save);
    localStorage.setItem("bullet-dodge-arena:settings", JSON.stringify({ musicEnabled: false }));
    const before = localStorage.getItem(PROGRESS_KEY);

    expect(scene.onBack(game)).toBe(false); // no dialog: the router goes Home
    for (const id of ["privacy", "about", "reset"]) {
      control(id).onPress(game);
      expect(scene.dialogOpen).toBe(true);
      expect(scene.onBack(game)).toBe(true);
      expect(scene.dialogOpen).toBe(false);
      scene.resetKitState(); // skip the 150 ms close fade, which takes no taps
    }
    expect(localStorage.getItem(PROGRESS_KEY)).toBe(before);
    expect(game.switchScene).not.toHaveBeenCalled();

    // A scrim tap also keeps the progress.
    control("reset").onPress(game);
    control("dialog:scrim").onPress(game);
    expect(localStorage.getItem(PROGRESS_KEY)).toBe(before);

    scene.resetKitState();
    control("reset").onPress(game);
    control("reset:confirm").onPress(game);
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    expect(localStorage.getItem("bullet-dodge-arena:settings")).toBe(JSON.stringify({ musicEnabled: false }));
    expect(game.switchScene).toHaveBeenCalledWith("menu");
  });

  it("REPLAY TUTORIAL clears tutorialDone and starts a match", async () => {
    const { game, control } = await enterSettings({ stars: 27, matches: 14, tutorialDone: true });
    control("tutorial").onPress(game);
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY))).toMatchObject({ stars: 27, matches: 14, tutorialDone: false });
    expect(game.switchScene).toHaveBeenCalledWith("versus");
  });
});

// Travel and the menu tree (harness/design/lobby.md 5): BACK closes to the place that opened Settings, else to the
// lobby; REPLAY TUTORIAL keeps the fade into the match.
describe("settings in the menu tree", () => {
  const PROGRESS_KEY = "bullet-dodge-arena:progress_v1";

  async function enterSettings(payload, progress) {
    if (progress) localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    const { loadSettings } = await import("../src/config/settings.js");
    loadSettings({ systemReduce: false });
    const { SettingsScene } = await import("../src/scenes/SettingsScene.js");
    const scene = new SettingsScene();
    const travels = [];
    const game = {
      viewWidth: 844, viewHeight: 390,
      switchScene: vi.fn(() => true),
      travel: (name, p, o) => { travels.push([name, p, o?.kind]); return true; },
      audioManager: { setEnabled: vi.fn() }, musicManager: { setEnabled: vi.fn() }, eventBus: { emit: vi.fn() },
    };
    scene.onEnter(game, { from: "menu", to: "settings", payload });
    return { scene, game, travels, control: (id) => scene.hitList().find((c) => c.id === id) ?? scene.controls.find((c) => c.id === id) };
  }

  beforeEach(() => {
    vi.resetModules();
    globalThis.localStorage = createStorageMock();
  });

  it("closes to the lobby with BACK, and to the place that opened it when it has one", async () => {
    const home = await enterSettings();
    home.control("back").onPress(home.game);
    expect(home.travels).toEqual([["menu", undefined, "close"]]);
    expect([home.scene.sceneName, home.game.switchScene.mock.calls.length]).toEqual(["settings", 0]);
    home.scene.onExit();
    const hall = await enterSettings({ back: { scene: "hall", payload: { hero: "zip" } } });
    hall.control("back").onPress(hall.game);
    expect(hall.travels).toEqual([["hall", { hero: "zip" }, "close"]]);
    hall.scene.onExit();
  });

  it("has the bar of every page, with the title and the counts of the save, at the three sizes", async () => {
    const { FRAME } = await import("../src/ui/frame.js");
    const { HIT } = await import("../src/theme/tokens.js");
    const { SettingsScene } = await import("../src/scenes/SettingsScene.js");
    const { gap, openScreen } = await import("./helpers/menuScreens.js");
    for (const [width, height] of [[844, 390], [800, 360], [891, 411]]) {
      const { s, texts, tap, travels, clicks } = openScreen(new SettingsScene(), { state: { stars: 27, coins: 240, matches: 3, tutorialDone: true }, payload: { back: { scene: "hall", payload: { hero: "zip" } } }, width, height });
      expect(texts()).toEqual(expect.arrayContaining(["HALL", "SETTINGS", "27", "240", "SOUND EFFECTS"]));
      const rects = s.controls.map((c) => [c.id, c.touch]);
      expect(rects.slice(0, 3)).toEqual([["back", FRAME.back], ["stars", FRAME.stars], ["coins", FRAME.coins]]);
      for (const [id, a] of rects) for (const [other, b] of rects) if (id !== other) expect(gap(a, b), `${id} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap);
      for (const id of ["stars", "coins", "back"]) tap(id);
      expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([["road", { tab: "road" }, "open"], ["workshop", { tab: "upgrades" }, "open"], ["hall", { hero: "zip" }, "close"]]);
      expect(clicks.at(-1)).toEqual({ source: "back", sound: "back" });
      vi.unstubAllGlobals();
      globalThis.localStorage = createStorageMock();
    }
  });

  it("keeps the fade for REPLAY TUTORIAL: Settings is no place a match is played from", async () => {
    const { scene, game, travels, control } = await enterSettings(undefined, { stars: 3, tutorialDone: true });
    control("tutorial").onPress(game);
    expect(travels).toEqual([["versus", undefined, "fade"]]);
    scene.onExit();
  });
});
