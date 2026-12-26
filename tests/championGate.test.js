import { describe, expect, it } from "vitest";
import { SHORT_HEARTS, championNeed, championShort, gatedChampion, modelArm, modelSteps } from "../src/config/championGate.js";
import { CHAPTER, levelFor, levelForPlayer, levelSetup } from "../src/config/levels.js";
import { createProgress, islandCoins } from "../src/config/progress.js";
import { UPGRADES, priceAt } from "../src/config/powers.js";
import { decodeChallenge, encodeChallenge } from "../src/config/challenge.js";

const champion = (island) => levelFor(island * CHAPTER);
const hearts = (level) => level.rivals.map((r) => r.hp);

describe("the champion gate (T-399, A-372)", () => {
  // The coins of one island buy steps however far the player is (prices rise in a straight line, as the pay does).
  it("lets the coins of every island buy at least two steps, for islands 1 to 1000", () => {
    for (let island = 1; island <= 1000; island += 1) {
      const before = modelSteps(island, false);
      const after = modelSteps(island, true);
      const bought = UPGRADES.reduce((sum, u) => sum + after[u.id] - before[u.id], 0) + modelArm(island, true) - modelArm(island, false); // a level of the weapon is a step too (T-421)
      expect(bought, `island ${island}`).toBeGreaterThanOrEqual(2);
      const cheapest = Math.min(...UPGRADES.map((u) => priceAt(u.id, after[u.id]) ?? Infinity));
      expect(cheapest, `island ${island}`).toBeLessThan(islandCoins(island - 1));
    }
  });

  it("gives a champion met short more hearts, at least SHORT_HEARTS, and leaves it as it is otherwise", () => {
    for (const island of [1, 2, 5, 10, 50, 51, 333, 1000]) {
      const level = champion(island);
      const short = gatedChampion(level, true);
      const more = short.extra;
      expect(more, `island ${island}`).toBeGreaterThanOrEqual(SHORT_HEARTS[level.rivals.length - 1]);
      expect(hearts(short), `island ${island}`).toEqual(hearts(level).map((hp) => hp + more));
      expect(gatedChampion(level, false), `island ${island}`).toBe(level);
    }
    for (const n of [1, 9, 11, 99]) expect(gatedChampion(levelFor(n), true)).toBe(levelFor(n));
  });

  // Review round 1, M2: coins in hand count, whatever hero they were spent on.
  it("makes a champion wait while the player holds its island's coins, on any hero", () => {
    const save = (coins, hero = "dot") => ({ ...createProgress(), levels: "3".repeat(19), coins, equipped: { ...createProgress().equipped, hero } });
    const need = islandCoins(1);
    expect(championNeed(2)).toBe(need);
    expect(championShort(save(need), 20)).toBe(true);
    expect(championShort(save(need - 10), 20)).toBe(false);
    expect(championShort(save(99999), 19)).toBe(false); // not a champion
    const poor = hearts(levelForPlayer(save(40), 20));
    expect(hearts(levelForPlayer(save(need), 20)).every((h, i) => h > poor[i])).toBe(true);
    expect(levelSetup(levelForPlayer(save(need), 20))).toBe("UPGRADE");
    expect(hearts(levelForPlayer(save(40, "zip"), 20))).toEqual(poor); // another hero: the same champion
  });

  it("never makes the first champion wait (T-461)", () => {
    const save = { ...createProgress(), levels: "3".repeat(9), coins: 99999 };
    expect(championShort(save, 10)).toBe(false);
    expect(hearts(levelForPlayer(save, 10))).toEqual(hearts(levelForPlayer({ ...save, coins: 0 }, 10)));
  });

  it("carries a champion met short in a challenge link, so the friend meets the same one", () => {
    const base = { level: 10, ease: 0, botHeroes: ["clunk"], score: [3, 1], rounds: [true, false, true, true] };
    const link = encodeChallenge({ ...base, short: true });
    expect(link).toContain(".0s.");
    expect(decodeChallenge(link)).toMatchObject({ level: 10, short: true });
    expect(decodeChallenge(encodeChallenge(base)).short).toBeUndefined();
    expect(decodeChallenge(encodeChallenge({ ...base, level: 9, short: true }))).toBeNull(); // only a champion waits
  });
});
