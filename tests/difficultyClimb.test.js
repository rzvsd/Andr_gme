// T-420: the robots start gentle and grow as the ladder climbs; the hero grows with new heroes, designs and blasters.
import { describe, expect, it } from "vitest";
import { CHAMPION_CAP, CHAPTER, LEVEL_CAP, islandBase, levelFor, powerName } from "../src/config/levels.js";
import { POWER_MIN, powerParams } from "../src/tower/botRanks.js";
import { FAIR_SHARE, HEARTS_LIMIT, NO_STEPS, ownSteps, stepsOf } from "../src/config/powers.js";
import { bonusHearts, designHearts, designsWon, matchSteps, tierHearts } from "../src/config/heroStrength.js";
import { createProgress } from "../src/config/progress.js";
import { WEAPONS } from "../src/tower/towerData.js";

const top = (n) => Math.max(...levelFor(n).rivals.map((r) => r.power));
const levelsOf = (chapter) => Array.from({ length: CHAPTER - 1 }, (_, i) => levelFor(chapter * CHAPTER + i + 1));

describe("the difficulty climb", () => {
  it("starts with TRAINEE robots of 3 hearts that wait, miss and lose the player", () => {
    const first = levelFor(1).rivals[0];
    expect([first.power, first.hp, powerName(first.power)]).toEqual([POWER_MIN, 3, "TRAINEE"]);
    const trainee = powerParams(POWER_MIN), novice = powerParams(-1);
    expect(trainee.reaction).toBeGreaterThanOrEqual(1);
    expect(trainee.hesitate).toBeGreaterThan(novice.hesitate);
    expect(trainee.track).toBeGreaterThan(novice.track);
    expect(trainee.range).toBeLessThan(novice.range);
    // every level of island 1 is easier than the old level 1 (NOVICE, power -1)
    for (const l of levelsOf(0)) expect(Math.max(...l.rivals.map((r) => r.power))).toBeLessThan(-1);
  });

  it("climbs inside each island: level 1 is the dip, the champion the top", () => {
    for (const chapter of [0, 1, 2, 5, 12, 40]) {
      const base = chapter * CHAPTER;
      const ones = levelsOf(chapter).filter((l) => l.rivals.length === 1 && l.kind !== "champion");
      expect(Math.min(...ones.map((l) => l.rivals[0].power))).toBe(levelFor(base + 1).rivals[0].power);
      expect(top(base + 10)).toBeGreaterThanOrEqual(Math.max(...ones.map((l) => l.rivals[0].power)));
      // a new island never starts harder than the hardest level 1-9 of the island before
      if (chapter) expect(top(base + 1)).toBeLessThanOrEqual(Math.max(...levelsOf(chapter - 1).map((l) => l.rivals[0].power)));
    }
  });

  it("rises slowly from island to island and keeps reflexes in a cap", () => {
    for (let c = 1; c < 300; c += 1) expect(islandBase(c)).toBeGreaterThan(islandBase(c - 1));
    expect(powerName(top(51))).toBe("NOVICE"); // island 6 starts under ROOKIE
    for (const n of [99, 509, 2009, 99999]) expect(top(n)).toBeLessThanOrEqual(LEVEL_CAP);
    for (const n of [100, 500, 9990]) expect(top(n)).toBeLessThanOrEqual(CHAMPION_CAP);
    // past the cap they grow in hearts
    expect(levelFor(1001).rivals[0].hp).toBeGreaterThan(levelFor(201).rivals[0].hp);
  });

  it("gives the player its newest blaster from level 2, at its mark; robots keep the BLASTER", () => {
    expect(levelFor(1).hand).toBe(null);
    for (const n of [2, 3, 11, 25, 99, 1000]) {
      const l = levelFor(n);
      expect(WEAPONS[l.hand], `level ${n}`).toBeTruthy();
      expect(["flare", "trap", "plumb", "base"]).not.toContain(l.hand);
    }
    expect(levelFor(300).marks[levelFor(300).hand]).toBeGreaterThan(1);
  });
});

describe("hero strength", () => {
  const p = (extra) => ({ ...createProgress(), ...extra });

  it("starts a new hero fair: at 3 of 4 of the best hero's steps, never under its own", () => {
    const save = p({ upgrades: { dot: { power: 8, charge: 4, hearts: 3, speed: 0 }, zip: { power: 1, charge: 9, hearts: 0, speed: 0 } } });
    expect(stepsOf(save, "clunk")).toEqual({ power: Math.floor(8 * FAIR_SHARE), charge: Math.floor(9 * FAIR_SHARE), hearts: 2, speed: 0 });
    expect(stepsOf(save, "zip")).toEqual({ power: 6, charge: 9, hearts: 2, speed: 0 });
    expect(stepsOf(save, "dot")).toEqual({ power: 8, charge: 6, hearts: 3, speed: 0 });
    expect(ownSteps(save, "clunk")).toEqual(NO_STEPS);
    expect(stepsOf(save, "krag")).toEqual(stepsOf(save, "clunk")); // a beaten champion too
  });

  it("gives later heroes and champions hearts of their own", () => {
    expect(["dot", "clunk", "zip", "hoop"].map(tierHearts)).toEqual([0, 0, 0, 0]);
    const later = ["nova", "nap", "ray", "gulp"].map(tierHearts).sort();
    expect(later).toEqual([1, 1, 2, 2]);
    expect(tierHearts("krag")).toBeGreaterThanOrEqual(2);
    expect(tierHearts("zorg")).toBeGreaterThan(tierHearts("krag"));
  });

  it("gives one heart for every two designs the champions gave", () => {
    expect([0, 9, 10, 20, 30, 49, 50, 100, 999].map((n) => designsWon(p({ levels: "2".repeat(n) })))).toEqual([0, 0, 1, 2, 3, 3, 4, 6, 6]);
    expect(designHearts(p({ levels: "2".repeat(100) }))).toBe(3);
  });

  it("plays a match with those hearts in its HEARTS steps", () => {
    const save = p({ levels: "2".repeat(30), upgrades: { dot: { power: 0, charge: 0, hearts: 2, speed: 0 } } });
    expect(bonusHearts(save, "gulp")).toBe(tierHearts("gulp") + 1);
    expect(matchSteps(save, "gulp").hearts).toBe(1 + tierHearts("gulp") + 1); // fair start 1 + its own + designs
    expect(matchSteps(save, "dot").hearts).toBe(3);
    // never past what a challenge link can hold
    expect(matchSteps(p({ upgrades: { gulp: { hearts: HEARTS_LIMIT } } }), "gulp").hearts).toBe(HEARTS_LIMIT);
  });
});
