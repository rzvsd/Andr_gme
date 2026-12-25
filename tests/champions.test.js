import { describe, expect, it } from "vitest";
import { CHAMPION_IDS, beatenChampions, championOf, championsOf, countOf, isChampion, lookIdOf, openLevelOf, titleOf } from "../src/hero/champions.js";
import { CHAMPION_LOOKS } from "../src/hero/dots/champions/index.js";
import { lookOfId, tierLook } from "../src/hero/dots/champions/tiers.js";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { partsOf } from "../src/hero/dots/body.js";

const HEX = /^#[0-9a-f]{6}$/;

describe("champions", () => {
  it("has the eight the owner kept, in island order", () => {
    expect(CHAMPION_IDS).toEqual(["krag", "bolt", "eclipse", "crater", "frost", "viper", "maw", "zorg"]);
    for (const id of CHAMPION_IDS) expect(FAMILY.some((d) => d.id === id)).toBe(false);
  });

  it("gives every island 1 to 1000 its champions, and two different ones where there are two", () => {
    for (let island = 0; island < 1000; island += 1) {
      const list = championsOf(island);
      expect(list.length).toBe(countOf(island));
      for (const c of list) {
        expect(CHAMPION_IDS).toContain(c.id);
        expect(c.tier).toBeGreaterThanOrEqual(1);
        expect(c.name.length).toBeGreaterThan(0);
        expect(getMember(c.look)).not.toBeNull();
      }
      if (list.length === 2) expect(list[0].id).not.toBe(list[1].id);
      if (island > 0) { // every island brings new champions: none of the island before comes back at the same tier
        const before = championsOf(island - 1).map((c) => c.look);
        for (const c of list) expect(before).not.toContain(c.look);
      }
      expect(championOf(island)).toEqual(list[0]);
    }
  });

  it("brings them back one tier stronger once all eight have come", () => {
    expect(championOf(0)).toMatchObject({ id: "krag", tier: 1, name: "KRAG", look: "krag" });
    expect(championsOf(5).map((c) => c.name)).toEqual(["ZORG", "MEGA KRAG"]);
    expect(championOf(6)).toMatchObject({ id: "bolt", tier: 2, name: "MEGA BOLT", look: "bolt-2" });
    expect(championOf(2).name).toBe("SIR CRATER");
    expect(titleOf("maw", 5)).toBe("TITAN MAW");
    expect(titleOf("maw", 9)).toBe("TITAN MAW 9");
    expect(lookIdOf("bolt", 1)).toBe("bolt");
  });

  it("follows the ladder's count when it gives one", () => {
    expect(championsOf(2, 2).length).toBe(2);
    const one = () => 1; // a ladder with one champion on every island
    expect([0, 1, 2, 8].map((i) => championOf(i, one).look)).toEqual(["krag", "bolt", "eclipse", "krag-2"]);
    expect(championsOf(1, 1).length).toBe(1);
  });

  it("makes a look for every tier with a full palette, sharing the mesh id", () => {
    for (const id of CHAMPION_IDS) {
      for (const tier of [1, 2, 3, 4, 7, 40]) {
        const look = tierLook(id, tier);
        expect(look.id).toBe(id);
        expect(look.pal.length).toBe(CHAMPION_LOOKS.find((d) => d.id === id).pal.length);
        for (const h of look.pal) expect(h).toMatch(HEX);
        expect(Number.isFinite(look.size)).toBe(true);
      }
      expect(lookOfId(`${id}-3`)).toBe(tierLook(id, 3));
    }
    expect(lookOfId("nobody")).toBeNull();
    expect(getMember("dot").id).toBe("dot");
  });

  it("has parts, eyes and a mouth that the shader can draw", () => {
    for (const def of CHAMPION_LOOKS) {
      const names = partsOf(def).map((p) => p.name);
      expect(names).toContain("body");
      expect(names).toContain("eyeL");
      for (const p of def.paint) for (const on of [].concat(p.on)) expect(names).toContain(on);
      expect(def.bio.length).toBe(3);
      expect(isChampion(def.id)).toBe(true);
    }
    expect(isChampion("dot")).toBe(false);
    expect(isChampion("krag-2")).toBe(true);
  });

  it("opens a champion for the player once its first champion level is won", () => {
    expect(openLevelOf("krag")).toBe(10);
    expect(openLevelOf("eclipse")).toBe(20); // it comes with Bolt on island 2
    expect(openLevelOf("crater")).toBe(30);
    expect(openLevelOf("zorg")).toBe(60);
    expect(beatenChampions({ levels: "1".repeat(9) })).toEqual([]);
    expect(beatenChampions({ levels: "1".repeat(10) })).toEqual(["krag"]);
    expect(beatenChampions({ levels: "1".repeat(20) })).toEqual(["krag", "bolt", "eclipse"]);
    expect(beatenChampions({ levels: "", unlocked: ["hero:maw"] })).toEqual(["maw"]);
    expect(beatenChampions(null)).toEqual([]);
  });
});

describe("tier looks in the renderer", () => {
  it("can hold the lists body.js keeps on a def", () => {
    const look = tierLook("krag", 2);
    expect(() => partsOf(look)).not.toThrow();
  });
});
