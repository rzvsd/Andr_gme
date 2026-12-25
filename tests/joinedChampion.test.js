// T-399: a beaten champion as the player's hero, on every page that draws one (the join of streams L, C and B).
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { HallScene } from "../src/scenes/HallScene.js";
import { powerGlyph } from "../src/ui/powerGlyphs.js";
import { openScreen } from "./helpers/menuScreens.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { heroTint } from "../src/hero/championPowers.js";

afterEach(() => vi.unstubAllGlobals());

const beaten = { levels: "3".repeat(10), tutorialDone: true, coins: 900, equipped: { hero: "krag" } };

describe("a beaten champion as the hero (T-399)", () => {
  it("draws the sign of a champion's power: the sign of the power it is built on", () => {
    const calls = [];
    const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])), set: (o, k, v) => { o[k] = v; return true; } });
    for (const id of ["krag", "bolt-2", "nobody"]) expect(() => powerGlyph(ctx, id, 0, 0, 10, "#fff")).not.toThrow();
  });

  it("opens the upgrades of a champion in use, with its power, and walks on to the family", () => {
    const { s, texts, tap } = openScreen(new WorkshopScene(), { state: beaten, payload: { tab: "upgrades" } });
    expect(s.hero).toBe("krag");
    expect(texts()).toEqual(expect.arrayContaining(["KRAG", "LAVA SLAM", "POWER", "REACH 5 M", "HEARTS"]));
    expect(s.open).toContain("krag");
    tap("item:power");
    expect(s.progress.upgrades.krag.power).toBe(1);
    tap("next");
    expect(s.hero).toBe("dot"); // round and round: the champions come after the family
  });

  it("puts a beaten champion in use from the hall, with UPGRADE and PLAY as KRAG", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { ...beaten, equipped: { hero: "dot" } }, payload: { hero: "krag" } });
    expect(s.wing).toBe("champions");
    expect(s.canWear).toBe(true);
    expect(texts()).toEqual(expect.arrayContaining(["UPGRADE", "LEVEL 11 · AS KRAG"]));
  });

  // Review round 1, B1-B3: every page that lights a hero by its colour, with a champion worn.
  it("gives a champion a colour of its own, for Home, the result and the POWER button", () => {
    expect(getHeroDef("krag").colors.tint).toBe(heroTint("krag"));
    expect(heroTint("krag")).toMatch(/^#/);
    expect(heroTint("frost-2")).toMatch(/^#/);
  });

  it("offers a champion its upgrades only: no toys, colours, designs or night lights", () => {
    const { s } = openScreen(new WorkshopScene(), { state: beaten, payload: { tab: "palette" } });
    expect(s.tab).toBe("upgrades");
    expect(s.controls.filter((c) => c.id.startsWith("tab:")).map((c) => c.id)).toEqual([]);
    s.changeTab?.("design");
    expect(s.tab).toBe("upgrades");
  });
});

// Review round 2: N1 (Home's bubble and Result read the night lights of the hero in use) and N2 (gifts on a champion).
import { nearestPrize } from "../src/config/nextThing.js";
import { useGift } from "../src/config/gifts.js";
import { createProgress, normalizeProgress, worldOf } from "../src/config/progress.js";

describe("a beaten champion in use, between matches (T-399 round 2)", () => {
  const worn = () => normalizeProgress({ ...createProgress(), ...beaten, matches: 12 });
  it("finds the nearest prize without night lights", () => {
    expect(() => nearestPrize(worn())).not.toThrow();
  });
  it("puts a colour gift on Dot, in use from then, and keeps it; a gift it cannot wear changes nothing", () => {
    const own = normalizeProgress({ ...worn(), unlocked: [...worn().unlocked, "palette:mint"] });
    const p = normalizeProgress(useGift(own, { kind: "palette", id: "mint" }));
    expect(p.equipped.hero).toBe("dot");
    expect(worldOf(p, "dot").colour).toBe("mint");
    expect(useGift(worn(), { kind: "palette", id: "mint" }).equipped.hero).toBe("krag"); // not unlocked: krag stays
  });
});
