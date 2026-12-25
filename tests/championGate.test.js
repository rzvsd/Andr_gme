import { describe, expect, it } from "vitest";
import { SHORT_HEARTS, championNeed, gatedChampion, modelSteps, spentOn } from "../src/config/championGate.js";
import { CHAPTER, levelFor, levelForPlayer, levelSetup } from "../src/config/levels.js";
import { createProgress, islandCoins } from "../src/config/progress.js";
import { UPGRADES, priceAt } from "../src/config/powers.js";

const champion = (island) => levelFor(island * CHAPTER);
const hearts = (level) => level.rivals.map((r) => r.hp);

describe("the champion gate (T-399, A-372)", () => {
  it("counts the coins spent on steps, the first steps at their prices", () => {
    expect(spentOn({})).toBe(0);
    expect(spentOn({ power: 3, charge: 0, hearts: 2, speed: 1 })).toBe(60 + 140 + 280 + 200 + 800 + 60);
  });

  // The coins of one island buy steps however far the player is (prices rise in a straight line, as the pay does).
  it("lets the coins of every island buy at least two steps, for islands 1 to 1000", () => {
    for (let island = 1; island <= 1000; island += 1) {
      const before = modelSteps(island, false);
      const after = modelSteps(island, true);
      const bought = UPGRADES.reduce((sum, u) => sum + after[u.id] - before[u.id], 0);
      expect(bought, `island ${island}`).toBeGreaterThanOrEqual(2);
      const cheapest = Math.min(...UPGRADES.map((u) => priceAt(u.id, after[u.id]) ?? Infinity));
      expect(cheapest, `island ${island}`).toBeLessThan(islandCoins(island - 1));
    }
  });

  it("meets a hero that has not spent the island's coins with more hearts, and one that has with the champion as it is", () => {
    for (const island of [1, 2, 5, 10, 50, 333, 1000]) {
      const level = champion(island);
      const more = SHORT_HEARTS[level.rivals.length - 1];
      const arrive = gatedChampion(level, modelSteps(island, false));
      const after = gatedChampion(level, modelSteps(island, true));
      expect(hearts(arrive), `island ${island}`).toEqual(hearts(level).map((hp) => hp + more));
      expect(arrive.short, `island ${island}`).toBeGreaterThan(0);
      expect(after, `island ${island}`).toBe(level);
      expect(spentOn(modelSteps(island, true))).toBeGreaterThanOrEqual(championNeed(island));
    }
  });

  it("leaves every other level as it is", () => {
    for (const n of [1, 9, 11, 99]) expect(gatedChampion(levelFor(n), {})).toBe(levelFor(n));
  });

  it("gives the player the champion of the hero in use, and the ticket says UPGRADE while it waits", () => {
    const fresh = { ...createProgress(), levels: "3".repeat(9) };
    expect(hearts(levelForPlayer(fresh, 10))).toEqual([6 + SHORT_HEARTS[0]]);
    expect(levelSetup(levelForPlayer(fresh, 10))).toBe("UPGRADE");
    const strong = { ...fresh, upgrades: { dot: { hearts: 1, power: 2 } } }; // 200 + 60 + 140 coins
    expect(hearts(levelForPlayer(strong, 10))).toEqual([6]);
    expect(levelSetup(levelForPlayer(strong, 10))).not.toBe("UPGRADE");
    const other = { ...strong, equipped: { ...strong.equipped, hero: "zip" } }; // another hero has its own upgrades
    expect(hearts(levelForPlayer(other, 10))).toEqual([6 + SHORT_HEARTS[0]]);
  });
});
