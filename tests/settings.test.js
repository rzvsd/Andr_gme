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
      reduceFlashing: null,
    });

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(persisted).toEqual(updated);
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

  it("vibrates on the player's hit and on a knockout, only on native and only with VIBRATION on", async () => {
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
    expect(calls).toEqual(["impact:MEDIUM", "impact:HEAVY", "notification:SUCCESS"]);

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
});
