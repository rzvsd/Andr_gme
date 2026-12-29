import { describe, expect, it } from "vitest";
import { FAMILIES, FAMILY_ORDER, championRole, familyOf, laterLine, laterTag } from "../src/story/families.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { CHAMPION_IDS } from "../src/hero/champions.js";

// LIGHTS OUT! The seven families of the story plan and where each hero and champion stands.
describe("the seven families", () => {
  it("place every hero of the Dot family in one family, and keep the seventh empty until the end", () => {
    expect(FAMILIES.map((f) => f.name)).toEqual(["SPROUTS", "VOIDS", "DREAMERS", "EMBERS", "BOLTS", "ROYALS", "THE FORGOTTEN"]);
    expect([...FAMILY_ORDER].sort()).toEqual([...FAMILY.map((d) => d.id), "bite", "mochi"].sort()); // Bite and Mochi are new in LIGHTS OUT!
    expect([familyOf("gulp").name, familyOf("nap").name, familyOf("dot").name]).toEqual(["VOIDS", "DREAMERS", "SPROUTS"]);
    expect(FAMILIES.at(-1).heroes).toEqual([]);
  });

  it("make Maw and Eclipse the bosses of chapters 3 and 7, and the other champions relic guardians", () => {
    expect(championRole("maw")).toEqual({ kind: "boss", chapter: 3 });
    expect(championRole("eclipse")).toEqual({ kind: "boss", chapter: 7 });
    for (const id of CHAMPION_IDS.filter((c) => c !== "maw" && c !== "eclipse")) expect(championRole(id).kind, id).toBe("guardian");
    expect(laterLine("maw", { champion: true })).toBe("THE BOSS OF CHAPTER 3");
    expect(laterTag("krag", { champion: true })).toBe("GUARDIAN");
  });

  it("say of a hero who comes later its family and the chapter it joins in", () => {
    expect(laterLine("clunk")).toBe("EMBERS · PASSION · JOINS IN CHAPTER 4");
    expect(laterTag("hoop")).toBe("ROYALS");
  });
});
