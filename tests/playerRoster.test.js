import { beforeEach, describe, expect, it } from "vitest";
import {
  buildPlayerCharacterSheetDataUrl,
  getPlayerCharacterByKey,
  loadSelectedPlayer2CharacterKey,
  loadSelectedPlayerCharacterKey,
  pickRandomPlayerCharacterKey,
  PLAYER_CHARACTER_ROSTER,
  saveSelectedPlayer2CharacterKey,
  saveSelectedPlayerCharacterKey,
} from "../src/theme/playerRoster.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { ROSTER, STARTERS, creatureId, kindled, pickBotCreature } from "../src/hero/roster.js";
import { ROAD, createProgress } from "../src/config/progress.js";
import { EGGS } from "../src/tower/eggs.js";
import { save } from "../src/utils/storage.js";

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

describe("player roster", () => {
  beforeEach(() => {
    globalThis.localStorage = createStorageMock();
  });

  it("exposes the four hero-lab fighters", () => {
    expect(PLAYER_CHARACTER_ROSTER.map((character) => character.key)).toEqual(["pudd", "chonk", "ninja", "vector"]);
    expect(new Set(PLAYER_CHARACTER_ROSTER.map((character) => character.label)).size).toBe(4);
  });

  it("persists and restores the selected character key as a hero id", () => {
    expect(loadSelectedPlayerCharacterKey()).toBe("dot");
    expect(saveSelectedPlayerCharacterKey("chonk")).toBe("clunk");
    expect(loadSelectedPlayerCharacterKey()).toBe("clunk");
    expect(getPlayerCharacterByKey("chonk").name).toBe("Chonk");
  });

  it("maps a stored old key to its hero, for P1 and P2", () => {
    for (const [old, id] of [["pudd", "dot"], ["chonk", "clunk"], ["ninja", "zip"], ["vector", "hoop"], ["original", "dot"]]) {
      save("selected_character", old);
      save("selected_character_p2", old);
      expect(loadSelectedPlayerCharacterKey()).toBe(id);
      expect(loadSelectedPlayer2CharacterKey()).toBe(id);
      // Saving the loaded id and loading it again changes nothing.
      expect(saveSelectedPlayerCharacterKey(id)).toBe(id);
      expect(loadSelectedPlayerCharacterKey()).toBe(id);
    }
  });

  it("finds the old sheet of a starter until the old sheets go", () => {
    for (const [id, key] of [["dot", "pudd"], ["clunk", "chonk"], ["zip", "ninja"], ["hoop", "vector"]]) {
      expect(getPlayerCharacterByKey(id).key).toBe(key);
    }
  });

  it("gives P2 a different default fighter than P1 and persists P2's own pick separately", () => {
    expect(loadSelectedPlayer2CharacterKey("dot")).toBe("clunk");
    expect(loadSelectedPlayer2CharacterKey("hoop")).toBe("dot");
    expect(saveSelectedPlayer2CharacterKey("zip")).toBe("zip");
    expect(loadSelectedPlayer2CharacterKey("zip")).toBe("zip");
    expect(loadSelectedPlayerCharacterKey()).toBe("dot");
    expect(saveSelectedPlayer2CharacterKey("pear")).toBe("dot");
  });

  it("falls back to the default for a key from the retired fruit roster", () => {
    expect(getPlayerCharacterByKey("pear").key).toBe("pudd");
    save("selected_character", "pear");
    expect(loadSelectedPlayerCharacterKey()).toBe("dot");
  });

  it("builds a data URL sprite sheet for any roster entry", () => {
    const dataUrl = buildPlayerCharacterSheetDataUrl("chonk");
    expect(dataUrl.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(dataUrl)).toContain("#c9b6f5");
  });

  it("can pick a random roster entry that excludes the selected character", () => {
    expect(pickRandomPlayerCharacterKey("pudd", 0)).toBe("chonk");
    expect(pickRandomPlayerCharacterKey("pudd", 0.999)).toBe("vector");
    expect(pickRandomPlayerCharacterKey("chonk", 0.6)).not.toBe("chonk");
    for (const r of [0, 0.3, 0.6, 0.999]) expect(pickRandomPlayerCharacterKey("clunk", r)).not.toBe("chonk");
  });
});

describe("hero roster", () => {
  const state = (over = {}) => ({ ...createProgress(), ...over });
  const earnedBy = (over) => kindled(state(over)).filter((id) => !["dot", "clunk"].includes(id));

  it("lists the four starters, then the other four, each once", () => {
    expect(ROSTER.map((c) => c.id)).toEqual(["dot", "clunk", "zip", "hoop", "nova", "nap", "ray", "gulp"]);
    expect(STARTERS).toEqual(["dot", "clunk", "zip", "hoop"]);
  });

  it("gives every entry one earn rule, the same as its definition", () => {
    for (const c of ROSTER) {
      expect(["free", "firstWin", "road", "variety", "daily", "secret"], c.id).toContain(c.earn.kind);
      if (!["free", "firstWin"].includes(c.earn.kind)) expect(c.earn.value, c.id).toBeTruthy();
    }
    for (const def of FAMILY) expect(ROSTER.find((c) => c.id === def.id)).toMatchObject({ name: def.name, kin: def.kin, earn: def.earn, ready: true });
    const road = ROSTER.filter((c) => c.earn.kind === "road").map((c) => ({ stars: c.earn.value, kind: "hero", id: c.id }));
    expect(ROAD.filter((u) => u.kind === "hero")).toEqual(road);
  });

  it("gives exactly one hero per rule, at the value and not before", () => {
    expect(kindled(state())).toEqual(["dot", "clunk"]);
    expect(earnedBy({ wins: 1 })).toEqual(["zip"]);
    expect(earnedBy({ stars: 39 })).toEqual([]);
    expect(earnedBy({ stars: 40 })).toEqual(["hoop"]);
    expect(earnedBy({ stars: 79 })).toEqual(["hoop"]);
    expect(earnedBy({ stars: 80 })).toEqual(["hoop", "nova"]);
    expect(earnedBy({ heroWins: { dot: 9, clunk: 1 } })).toEqual([]);
    expect(earnedBy({ heroWins: { dot: 1, clunk: 1, zip: 1 } })).toEqual(["ray"]);
    expect(earnedBy({ dailyWins: 2 })).toEqual([]);
    expect(earnedBy({ dailyWins: 3 })).toEqual(["gulp"]);
    expect(earnedBy({ eggs: ["tower.mug", "spire.clock"] })).toEqual([]);
    for (const egg of EGGS.warehouse) expect(earnedBy({ eggs: [egg.id] })).toEqual(["nap"]);
  });

  it("keeps an owned hero and does not change the state", () => {
    const s = Object.freeze(state({ unlocked: Object.freeze(["hero:gulp"]) }));
    expect(kindled(s)).toEqual(["dot", "clunk", "gulp"]);
    expect(kindled(s)).toEqual(kindled(s));
  });

  it("maps old hero ids once and leaves every other id alone", () => {
    expect(["pudd", "chonk", "ninja", "vector", "original"].map(creatureId)).toEqual(["dot", "clunk", "zip", "hoop", "dot"]);
    expect(["bonkle", "lug", "fizz", "taper", "dottle", "tuft", "glint", "poff"].map(creatureId)).toEqual(ROSTER.map((c) => c.id)); // the Lantern Folk
    for (const c of ROSTER) expect(creatureId(c.id)).toBe(c.id);
    expect(creatureId("constructor")).toBe("constructor");
  });

  it("picks the bot by rank: starters for the first two ranks, then any hero that can be drawn", () => {
    const all = (rank, player, roster) => [...new Set(Array.from({ length: 50 }, (_, i) => pickBotCreature(rank, player, () => i / 50, roster)))].sort();
    const eight = ROSTER.map((c) => ({ ...c, ready: true }));
    for (const rank of [0, 1]) expect(all(rank, "dot", eight)).toEqual(["clunk", "hoop", "zip"]);
    for (const rank of [2, 5]) expect(all(rank, "dot", eight)).toEqual(["clunk", "gulp", "hoop", "nap", "nova", "ray", "zip"]);
    expect(all(5, "gulp", eight)).not.toContain("gulp");
    expect(all(0, "pudd", eight)).not.toContain("dot");
    const ready = ROSTER.filter((c) => c.ready).map((c) => c.id);
    for (const id of all(5, null)) expect(ready).toContain(id);
    expect(pickBotCreature(5, "dot", () => 1)).toBeTruthy();
  });
});
