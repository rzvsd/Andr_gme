// Stream L (T-371..T-373): one island is one map with ten levels, a champion at the top, and robots a bit easier below it.
import { describe, expect, it } from "vitest";
import { CHAMPION_EASE, CHAPTER, EASE_MAX, KINDS, WORLDS_IN_LADDER, championCount, easedLevel, islandMap, levelFor, levelRank, powerName } from "../src/config/levels.js";
import { BOT_RANKS } from "../src/config/progress.js";
import { POWER_MAX, POWER_MIN, botParams, powerParams } from "../src/tower/botRanks.js";
import { MAP_IDS, getMap } from "../src/tower/towerMaps.js";
import { FIGHTER } from "../src/tower/towerData.js";

const islandLevels = (chapter) => Array.from({ length: CHAPTER }, (_, i) => levelFor(chapter * CHAPTER + i + 1));

describe("islands", () => {
  it("makes every island one map, levels 1 to 10 on it, a new map on each island, for islands 1 to 1000", () => {
    const maps = new Set();
    for (let chapter = 1; chapter < 1000; chapter += 1) {
      const levels = islandLevels(chapter);
      const why = `island ${chapter + 1}`;
      expect(new Set(levels.map((l) => l.map)), why).toEqual(new Set([islandMap(chapter)]));
      expect(levels[0].kind, why).toBe("map");
      expect(levels.slice(1).map((l) => l.kind), why).not.toContain("map");
      maps.add(islandMap(chapter));
    }
    expect(maps.size).toBe(999);
    // TOWER, the painted worlds, then the maps of before.
    expect([0, 1, 2, WORLDS_IN_LADDER, WORLDS_IN_LADDER + 1, WORLDS_IN_LADDER + 2, WORLDS_IN_LADDER + 3].map(islandMap))
      .toEqual([MAP_IDS[0], "w1", "w2", `w${WORLDS_IN_LADDER}`, MAP_IDS[1], MAP_IDS[2], "m3"]);
    expect(getMap(islandMap(999)).id).toBe(`m${999 - WORLDS_IN_LADDER}`);
  });

  // T-460 (owner verdict 2026-12-26): the first island is a tour of maps, a new one every two or three levels, each
  // level that brings one is a NEW MAP level, and the champion waits on TOWER, the island's own map.
  it("makes island 1 a tour: a new map every two or three levels, the champion back on TOWER", () => {
    const levels = islandLevels(0);
    const maps = levels.map((l) => l.map);
    expect(maps).toEqual(["tower", "w6", "w5", "w5", "w7", "w7", "w2", "w3", "w3", "tower"]);
    // A NEW MAP level brings a map; a new map can also come with new blasters or more (T-462: level 2 is no tower).
    levels.forEach((l, i) => {
      const fresh = i < 9 && (i === 0 || maps[i] !== maps[i - 1]);
      if (l.kind === "map") expect(fresh, `level ${l.n}`).toBe(true);
      if (fresh) expect(["map", "arms", "more"], `level ${l.n}`).toContain(l.kind);
    });
    let run = 0;
    for (let i = 0; i < 9; i += 1) {
      run = i && maps[i] === maps[i - 1] ? run + 1 : 1;
      expect(run, `level ${i + 1}`).toBeLessThanOrEqual(3);
    }
    expect(islandMap(0)).toBe("tower");
  });

  it("ends every island with its champion: one on odd islands, two on even ones, for islands 1 to 1000", () => {
    for (let chapter = 0; chapter < 1000; chapter += 1) {
      const levels = islandLevels(chapter);
      const top = levels[CHAPTER - 1];
      const island = chapter + 1;
      const count = island % 2 === 1 ? 1 : 2;
      expect(championCount(chapter)).toBe(count);
      expect([top.kind, top.champion, top.rivals.length], `island ${island}`).toEqual(["champion", { island: chapter, count }, count]);
      for (const l of levels.slice(0, -1)) expect(l.champion, `level ${l.n}`).toBeNull();
      // The strongest of its island: more power than every robot before it, and more hearts in all than the player.
      // Two champions are measured with the other pairs (T-421): each may be under a single robot of the island.
      const most = Math.max(...levels.slice(0, -1).filter((l) => count === 1 || l.rivals.length === 2).map((l) => l.rivals[0].power));
      // The tour's champion (T-460) is the top by hearts, with the reflexes of its first robots.
      if (chapter === 0) for (const l of levels.slice(0, -1)) expect(top.rivals[0].hp, `level ${l.n}`).toBeGreaterThan(Math.max(...l.rivals.map((r) => r.hp)));
      else for (const r of top.rivals) expect(r.power, `island ${island}`).toBeGreaterThan(Math.min(POWER_MAX - 1e-9, most));
      expect(top.rivals.reduce((sum, r) => sum + r.hp, 0)).toBeGreaterThan(FIGHTER.hp);
      if (count === 1) expect(top.rivals[0].hp).toBeGreaterThan(FIGHTER.hp);
    }
  });

  it("grows the champions without end, and never past the robot's top power", () => {
    const hearts = (chapter) => levelFor((chapter + 1) * CHAPTER).rivals.reduce((sum, r) => sum + r.hp, 0);
    expect([0, 2, 4, 8, 48].map(hearts)).toEqual([6, 6, 11, 10, 43]); // one champion: islands 1, 3, 5 (two hearts more in the ship, where a hero swims away from it), 9, 49
    expect([1, 3, 5, 9, 49].map(hearts)).toEqual([6, 6, 6, 6, 36]); // two champions: islands 2, 4, 6, 10 (a heart less on the isles), 50
    expect(levelFor(20).rivals.map((r) => r.hp)).toEqual([3, 3]);
    // Their hearts follow the player the economy expects (T-399, config/championGate.js), and that player never stops.
    expect([100, 300, 1000].map((island) => hearts(island - 1))).toEqual([104, 618, 6126]);
    for (const n of [10, 1000, 99990, 999990]) for (const r of levelFor(n).rivals) expect(r.power).toBeLessThanOrEqual(POWER_MAX);
  });

  it("keeps every kind of change on every island, never the same twice in a row", () => {
    for (let chapter = 0; chapter < 200; chapter += 1) {
      const kinds = islandLevels(chapter).map((l) => l.kind);
      expect(new Set(kinds), `island ${chapter + 1}`).toEqual(new Set(Object.keys(KINDS)));
      kinds.forEach((kind, i) => i && expect(KINDS[kind]).not.toBe(KINDS[kinds[i - 1]]));
    }
  });

  it("makes robots on levels 1 to 9 a bit easier, and the first ones easier than ROOKIE", () => {
    expect(levelFor(1).rivals[0].power).toBeLessThan(0);
    expect(levelFor(1).rivals[0].power).toBeGreaterThanOrEqual(POWER_MIN);
    const rookie = botParams(0), novice = powerParams(POWER_MIN);
    expect(novice.reaction).toBeGreaterThan(rookie.reaction); // slower to shoot
    expect(novice.hesitate).toBeGreaterThan(rookie.hesitate);
    expect(novice.track).toBeGreaterThan(rookie.track);
    expect(powerParams(0)).toEqual(rookie);
    expect(powerParams(-0.5).reaction).toBeLessThan(novice.reaction);
    expect(powerParams(-0.5).reaction).toBeGreaterThan(rookie.reaction);
    expect([levelRank(levelFor(1)), powerName(-0.7), powerName(-2), powerName(0)]).toEqual([0, "NOVICE", "TRAINEE", BOT_RANKS[0]]);
  });

  it("eases a champion after losses only a little: some power, never hearts", () => {
    for (const n of [10, 20, 50, 100, 500]) {
      const [level, eased, most] = [levelFor(n), easedLevel(n, 1), easedLevel(n, EASE_MAX)];
      // The first champion is at the lowest power already (T-461): it eases in hearts only.
      if (n === 10) expect(eased.rivals[0].hp).toBeLessThan(level.rivals[0].hp);
      else expect(eased.rivals[0].power).toBeLessThan(level.rivals[0].power);
      expect(most).toEqual(easedLevel(n, CHAMPION_EASE));
      // The first champion of all gives one heart too (T-460).
      expect(most.rivals.map((r) => r.hp)).toEqual(level.rivals.map((r) => r.hp - (n === 10 ? CHAMPION_EASE : 0)));
      expect(most.champion).toEqual(level.champion);
    }
    // Other robots still ease all the way, also those under ROOKIE: they lose hearts.
    const one = easedLevel(1, EASE_MAX);
    expect(one.rivals[0].power).toBe(levelFor(1).rivals[0].power);
    expect(one.rivals[0].hp).toBeLessThan(levelFor(1).rivals[0].hp);
  });
});
