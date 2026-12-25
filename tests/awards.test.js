// A-382: medals for deeds, each paid once, shown on the Result and kept in the save; an old save gets the ones it earned.
import { describe, expect, it } from "vitest";
import { MEDALS, MEDAL_IDS, grantMedals, medalOf, medalProgress, medalsDue } from "../src/config/awards.js";
import { createProgress, normalizeProgress, recordMatch } from "../src/config/progress.js";
import { gotRows } from "../src/ui/resultParts.js";
import { MEDAL_LOOK, medalShelfLayout } from "../src/ui/medalShelf.js";

const DAY = "2026-12-25";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "clunk", map: "tower", ...extra });
const loss = (extra = {}) => ({ won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], botHero: "clunk", map: "tower", ...extra });
const copy = (o) => JSON.parse(JSON.stringify(o));

describe("medals", () => {
  it("has at least 8 medals, each with a name a child reads, a goal and coins", () => {
    expect(MEDALS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(MEDAL_IDS).size).toBe(MEDALS.length);
    for (const m of MEDALS) {
      expect(m.name, m.id).toMatch(/^[A-Z0-9 ]{4,16}$/);
      expect(m.line, m.id).toMatch(/^[A-Z0-9 -]{6,34}$/);
      expect(m.goal, m.id).toBeGreaterThan(0);
      expect(m.coins, m.id).toBeGreaterThan(0);
      expect(MEDAL_LOOK.tints, m.id).toHaveProperty(m.tint);
    }
    expect(medalsDue(createProgress())).toEqual([]); // a new player has none
  });

  it("gives a medal once, with its coins, in the match that earns it, and names it on the Result", () => {
    const first = recordMatch(createProgress(), win(), DAY);
    expect(first.state.medals).toEqual(["firstWin"]);
    expect(first.summary.medals).toEqual([{ id: "firstWin", name: "FIRST WIN", coins: medalOf("firstWin").coins }]);
    const rows = gotRows(first.summary);
    expect(rows.find((r) => r.medal)).toEqual({ label: "MEDAL · FIRST WIN", coins: medalOf("firstWin").coins, medal: true });
    expect(rows.find((r) => r.label === "WIN COINS").coins).toBe(first.summary.coins.to - first.summary.coins.from - medalOf("firstWin").coins);
    const second = recordMatch(first.state, win(), DAY);
    expect([second.state.medals, second.summary.medals]).toEqual([["firstWin"], []]); // paid once
    expect(gotRows(second.summary).some((r) => r.medal)).toBe(false);
  });

  it("puts several new medals into one row, and the stars still fit", () => {
    const s = { breakdown: [{ label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, { label: "PLAY 3 MATCHES", stars: 2, goal: true }, { label: "WIN 2 MATCHES", stars: 2, goal: true }], coins: { from: 0, to: 200, lines: [{ label: "LEVEL 10", coins: 60 }] }, medals: [{ id: "champion", name: "CHAMPION DOWN", coins: 100 }, { id: "perfect", name: "PERFECT", coins: 40 }], grows: 1, won: true };
    const fewer = { ...s, breakdown: [s.breakdown[0], s.breakdown[2]] };
    const rows = gotRows(fewer);
    expect(rows.map((r) => r.label)).toEqual(["WIN", "PLAY 3 MATCHES", "LEVEL 10 COINS", "2 MEDALS", "MAKE A TOY BIGGER"]);
    expect(rows.find((r) => r.medal).coins).toBe(140);
    expect(rows.find((r) => r.label === "LEVEL 10 COINS").coins).toBe(60);
    expect(rows.at(-1).label).toBe("MAKE A TOY BIGGER");
    // no room beside many stars: the medal coins join the coins row, the toys keep the last row, all coins are there
    const full = gotRows(s);
    expect(full.some((r) => r.medal)).toBe(false);
    expect(full.find((r) => r.label === "COINS").coins).toBe(200); // with the medal's coins in it, no reason is named
    expect(full.at(-1).label).toBe("MAKE A TOY BIGGER");
    expect(gotRows(s, { kept: false }).some((r) => r.medal || r.coins)).toBe(false); // not saved: only the stars
  });

  it("pays a stuck player too: ten losses earn NEVER GIVE UP", () => {
    let s = createProgress();
    for (let i = 0; i < 10; i += 1) s = recordMatch(s, loss({ level: { n: 1, rank: 0 } }), DAY).state;
    expect(s.medals).toContain("neverGiveUp");
    expect(medalProgress(s, "neverGiveUp")).toEqual({ count: 10, goal: 10, fraction: 1, won: true });
    expect(medalProgress(s, "hundred")).toMatchObject({ count: 10, goal: 100, won: false });
  });

  it("gives a save from before the medals the ones its deeds earned, and their coins, once, without a row", () => {
    const old = { version: 2, newCards: [], coins: 100, matches: 120, wins: 70, flawless: 4, levels: "3".repeat(55), eggs: ["tower.mug", "depot.a", "spire.b"], upgrades: { dot: { power: 3, charge: 3, hearts: 1, speed: 3 } } };
    const s = normalizeProgress(copy(old));
    const due = ["firstWin", "neverGiveUp", "perfect", "champion", "stronger", "secrets", "fiveChampions", "level50", "hundred"];
    expect(s.medals).toEqual(due);
    expect(s.coins).toBe(100 + due.reduce((sum, id) => sum + medalOf(id).coins, 0));
    expect(normalizeProgress(copy(s))).toEqual(s); // once
    expect(normalizeProgress({ ...copy(s), medals: ["firstWin", "nope", 3] }).medals).toEqual(["firstWin"]); // a broken list is cleaned, never paid again
    expect(normalizeProgress({ ...copy(s), medals: "junk" })).toMatchObject({ medals: [], coins: s.coins });
    expect(recordMatch(s, win({ level: { n: 56, rank: 0 } }), DAY).summary.medals).toEqual([]);
  });

  it("names medals earned between matches (steps bought, a secret found) on the next Result", () => {
    const s = { ...createProgress(), wins: 1, medals: ["firstWin"], eggs: ["tower.mug", "depot.a", "spire.b"], upgrades: { dot: { power: 4, charge: 3, hearts: 1, speed: 2 } } };
    const { state, summary } = recordMatch(s, loss(), DAY);
    expect(state.medals).toEqual(["firstWin", "stronger", "secrets"]);
    expect(summary.medals.map((m) => m.id)).toEqual(["stronger", "secrets"]);
    expect(summary.coins.to - summary.coins.from).toBe(summary.coins.lines[0].coins + medalOf("stronger").coins + medalOf("secrets").coins);
    expect(gotRows(summary).find((r) => r.medal)).toEqual({ label: "2 MEDALS", coins: medalOf("stronger").coins + medalOf("secrets").coins, medal: true });
  });

  it("never changes the save it is given", () => {
    const s = { ...createProgress(), wins: 1 };
    const before = copy(s);
    const next = copy(s);
    expect(grantMedals(next).map((m) => m.id)).toEqual(["firstWin"]);
    expect(s).toEqual(before);
  });

  it("lays out every medal on the shelf, inside it, in rows that do not overlap", () => {
    const box = { x: 100, y: 80, width: 600, height: 260 };
    const { slots } = medalShelfLayout(box, MEDALS.length);
    expect(slots).toHaveLength(MEDALS.length);
    for (const r of slots) {
      expect(r.x).toBeGreaterThanOrEqual(box.x);
      expect(r.y).toBeGreaterThanOrEqual(box.y);
      expect(r.x + r.width).toBeLessThanOrEqual(box.x + box.width + 1e-9);
      expect(r.y + r.height).toBeLessThanOrEqual(box.y + box.height + 1e-9);
    }
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        const [a, b] = [slots[i], slots[j]];
        expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${i} ${j}`).toBe(true);
      }
    }
  });
});
