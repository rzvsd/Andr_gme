import { beforeEach, describe, expect, it } from "vitest";
import {
  getVersusMatchMode,
  loadSelectedVersusMatchModeKey,
  saveSelectedVersusMatchModeKey,
  VERSUS_MATCH_MODE_ROSTER,
} from "../src/config/versusMatchMode.js";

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

describe("versus match mode", () => {
  beforeEach(() => {
    globalThis.localStorage = createStorageMock();
  });

  it("offers VS BOT only, until online play exists", () => {
    expect(VERSUS_MATCH_MODE_ROSTER.map((mode) => mode.key)).toEqual(["human-vs-bot"]);
    expect(getVersusMatchMode("human-vs-bot").p2Label).toBe("BOT");
    // A VS FRIEND key saved by an older build falls back to VS BOT.
    expect(getVersusMatchMode("human-vs-human").key).toBe("human-vs-bot");
  });

  it("persists and restores the selected mode", () => {
    expect(loadSelectedVersusMatchModeKey()).toBe("human-vs-bot");
    expect(saveSelectedVersusMatchModeKey("human-vs-human")).toBe("human-vs-bot");
    expect(loadSelectedVersusMatchModeKey()).toBe("human-vs-bot");
  });
});
