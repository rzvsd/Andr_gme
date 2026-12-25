// T-396: a beaten champion joins the hero hall. The roster helpers that know the champions the player owns, and the
// champions' wing of the hall: locked ones dark with the island that opens them, beaten ones lit with their power, and
// the way to put one in use (open once the save can hold a champion, T-399).
import { afterEach, describe, expect, it, vi } from "vitest";

// The save of today refuses a champion in use (config/progress.js equip and normalizeProgress know the eight heroes
// only). `wear.on` plays the save of T-399, which keeps a beaten champion in use, so the hall's path for it is tested now.
const wear = vi.hoisted(() => ({ on: false }));
vi.mock("../src/config/progress.js", async (load) => {
  const real = await load();
  const { ownedChampions } = await import("../src/hero/roster.js");
  const { load: stored } = await import("../src/utils/storage.js");
  const owns = (s, id) => wear.on && ownedChampions(s).includes(id);
  return {
    ...real,
    equip: (prev, kind, id) => (kind === "hero" && owns(prev, id) ? { ...prev, equipped: { ...prev.equipped, hero: id } } : real.equip(prev, kind, id)),
    normalizeProgress: (raw) => {
      const state = real.normalizeProgress(raw);
      const worn = raw?.equipped?.hero;
      return owns(state, worn) ? { ...state, equipped: { ...state.equipped, hero: worn } } : state;
    },
    loadProgress: () => {
      const raw = stored(real.PROGRESS_STORAGE_KEY, null);
      const state = real.loadProgress();
      return owns(state, raw?.equipped?.hero) ? { ...state, equipped: { ...state.equipped, hero: raw.equipped.hero } } : state;
    },
  };
});

const { HallScene, buildHallLayout } = await import("../src/scenes/HallScene.js");
const { createProgress, loadProgress } = await import("../src/config/progress.js");
const { CHAMPION_IDS, openLevelOf } = await import("../src/hero/champions.js");
const { CHAMPION_POWERS } = await import("../src/hero/championPowers.js");
const roster = await import("../src/hero/roster.js");
const { CHAMPION_ROSTER, ROSTER, championOrder, heroOrder, kindled, ownedChampions, ownsChampion, pickBotCreature } = roster;
const { checkTargets, openScreen, useBakedMeshes } = await import("./helpers/menuScreens.js");

useBakedMeshes();

const ORDER = ["krag", "bolt", "eclipse", "crater", "frost", "viper", "maw", "zorg"];
const won = (n, over = {}) => ({ levels: "2".repeat(n), tutorialDone: true, ...over });

describe("champion roster", () => {
  const state = (over = {}) => ({ ...createProgress(), ...over });

  it("lists the eight champions in the order the islands open them, each with its island and kind", () => {
    expect(championOrder()).toEqual(ORDER);
    expect([...CHAMPION_IDS].sort()).toEqual([...ORDER].sort());
    expect(CHAMPION_ROSTER.map((c) => [c.id, c.island])).toEqual(expect.arrayContaining([["krag", 1], ["bolt", 2], ["eclipse", 2], ["crater", 4], ["frost", 4], ["viper", 6], ["maw", 6], ["zorg", 8]]));
    for (const c of CHAMPION_ROSTER) {
      expect(c.earn.value, c.id).toBe(openLevelOf(c.id));
      expect(c.kind, c.id).toMatch(/^[A-Z ]+$/);
      expect(CHAMPION_POWERS[c.id], c.id).toBeTruthy();
    }
  });

  it("owns a champion once the level of its island is won, or when the save holds it, and never loses one", () => {
    expect(ownedChampions(state())).toEqual([]);
    expect(ownedChampions(state({ levels: "1".repeat(9) }))).toEqual([]);
    expect(ownedChampions(state({ levels: "1".repeat(10) }))).toEqual(["krag"]);
    expect(ownedChampions(state({ levels: "1".repeat(20) }))).toEqual(["krag", "bolt", "eclipse"]);
    expect(ownedChampions(state({ levels: "1".repeat(80) }))).toEqual(ORDER);
    expect(ownedChampions(state({ unlocked: ["hero:maw"] }))).toEqual(["maw"]);
    expect(ownsChampion(state({ levels: "1".repeat(10) }), "krag")).toBe(true);
    expect(ownsChampion(state({ levels: "1".repeat(10) }), "dot")).toBe(false);
  });

  it("reads an old or broken save without a throw", () => {
    for (const bad of [null, undefined, {}, { levels: 7 }, { unlocked: "x" }]) expect(() => ownedChampions(bad), JSON.stringify(bad)).not.toThrow();
    expect(ownedChampions(null)).toEqual([]);
  });

  it("leaves the eight heroes as they were: ROSTER, kindled, the order, the bots", () => {
    const all = state({ levels: "1".repeat(80), unlocked: CHAMPION_IDS.map((id) => `hero:${id}`) });
    expect(ROSTER.map((c) => c.id)).toEqual(["dot", "clunk", "zip", "hoop", "nova", "nap", "ray", "gulp"]);
    expect(heroOrder()).toEqual(["dot", "clunk", "zip", "hoop", "nap", "nova", "ray", "gulp"]);
    expect(kindled(all).some((id) => CHAMPION_IDS.includes(id))).toBe(false);
    for (let i = 0; i < 50; i += 1) expect(CHAMPION_IDS).not.toContain(pickBotCreature(5, "dot", () => i / 50));
  });
});

describe("the champions' wing of the hall", () => {
  afterEach(() => {
    wear.on = false;
    vi.unstubAllGlobals();
  });

  it("opens from its tab with a slide, shows all eight dark with the island that opens each, and goes back", () => {
    const { s, texts, tap, pages } = openScreen(new HallScene(), { state: won(7) });
    tap("tab:champions");
    expect(pages.map((p) => p.payload)).toEqual([{ tab: "champions" }]);
    expect([s.wing, s.heroes]).toEqual(["champions", ORDER]);
    const all = texts();
    expect(all).toEqual(expect.arrayContaining(["0 / 8", "KRAG", "BOLT", "SIR CRATER", "FROSTBITE", "ISLAND 1", "ISLAND 2", "ISLAND 4", "ISLAND 6", "ISLAND 8"]));
    expect(all.join()).not.toMatch(/undefined|NaN/);
    tap("tab:heroes");
    expect([s.wing, s.heroes]).toEqual(["heroes", heroOrder()]);
  });

  it("keeps a champion not beaten out of the match: it says which island, and PLAY starts the next level with the hero in use", () => {
    const { s, texts, tap, went, sounds } = openScreen(new HallScene(), { state: won(7), payload: { tab: "champions" } });
    expect(s.hero).toBe("krag");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT ISLAND 1", "7 / 10", CHAMPION_POWERS.krag.name, CHAMPION_POWERS.krag.line]));
    tap("pod:zorg");
    expect(sounds).toEqual(["pod_locked"]);
    expect(texts()).toEqual(expect.arrayContaining(["BEAT ISLAND 8", "7 / 80"]));
    expect(s.controls.some((c) => c.id === "upgrade")).toBe(false);
    expect(s.heroSpot()).toBeNull();
    tap("play");
    expect([went, loadProgress().equipped.hero]).toEqual([[["versus", { level: 8 }]], "dot"]);
  });

  it("lights a beaten champion with its name, kind and power; while the save cannot hold it, PLAY goes on with the hero in use", () => {
    const { s, texts, tap, went, sounds } = openScreen(new HallScene(), { state: won(25), payload: { tab: "champions" } });
    expect(s.hero).toBe("eclipse"); // the last one beaten
    expect(texts()).toContain("3 / 8");
    tap("pod:bolt");
    expect(sounds).toEqual(["pod_open"]);
    const all = texts();
    expect(all).toEqual(expect.arrayContaining(["BOLT", CHAMPION_POWERS.bolt.name, CHAMPION_POWERS.bolt.line, "STORM CLOUD · BOLTS 6", "BEATEN", "READY SOON", "LEVEL 26 · AS DOT"]));
    expect(all).not.toContain("NOT SAVED ON THIS PHONE");
    expect(s.controls.some((c) => c.id === "upgrade")).toBe(false);
    tap("pod:bolt"); // the one in front again: no change, no throw
    expect(loadProgress().equipped.hero).toBe("dot");
    tap("play");
    expect(went).toEqual([["versus", { level: 26 }]]);
    expect(loadProgress().levels).toBe("2".repeat(25)); // the save is whole
  });

  it("puts a beaten champion in use like a hero once the save can hold it, with UPGRADE and PLAY as it", () => {
    wear.on = true;
    const { s, texts, tap, went, travels } = openScreen(new HallScene(), { state: won(25), payload: { tab: "champions" } });
    tap("pod:krag");
    expect(loadProgress().equipped.hero).toBe("krag");
    expect(texts()).toEqual(expect.arrayContaining(["UPGRADE", "PLAY", "LEVEL 26 · AS KRAG"]));
    expect(s.heroSpot()).toBeNull(); // the pod is still on its way
    tap("upgrade");
    tap("play");
    expect(went.map(([name]) => name)).toEqual(["workshop", "versus"]);
    expect(travels.at(-1)).toMatchObject({ name: "versus", payload: { level: 26 } });
  });

  it("opens at the champion it is asked for, and at the champion in use after the hero page", () => {
    wear.on = true;
    const a = openScreen(new HallScene(), { state: won(80), payload: { hero: "maw" } });
    expect([a.s.wing, a.s.hero]).toEqual(["champions", "maw"]);
    a.tap("pod:viper");
    a.s.onExit();
    a.s.onEnter(a.game, { from: "workshop" });
    expect([a.s.wing, a.s.hero]).toEqual(["champions", "viper"]);
    a.s.onExit();
    a.s.onEnter(a.game, { payload: { hero: "zip" } });
    expect([a.s.wing, a.s.hero]).toEqual(["heroes", "zip"]);
  });

  it.each([[844, 390], [800, 360], [891, 411]])("keeps the touch rules at %ix%i with a champion in front", (width, height) => {
    for (const levels of [0, 80]) {
      const { s, texts } = openScreen(new HallScene(), { state: won(levels), payload: { tab: "champions" }, width, height });
      texts();
      checkTargets(s.controls.map((c) => [c.id, c.touch]));
      const b = buildHallLayout(s.chosen, s.heroes.length);
      expect(b.pods).toHaveLength(8);
      vi.unstubAllGlobals();
    }
  });

  it("draws every champion pod, locked and beaten, in front and in the row, with no missing word", () => {
    for (const levels of [0, 80]) {
      const { s, texts, tap } = openScreen(new HallScene(), { state: won(levels), payload: { tab: "champions" } });
      for (const id of s.heroes) {
        tap(`pod:${id}`);
        const all = texts();
        expect(all, id).toContain(CHAMPION_POWERS[id].name);
        expect(all.join(), id).not.toMatch(/undefined|NaN|null/);
      }
      vi.unstubAllGlobals();
    }
  });
});
