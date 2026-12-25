import { describe, expect, it } from "vitest";
import { levelReport, reportText, worst } from "../scripts/play-report.mjs";

const many = (n, level, result, seconds = 60, version = "1.0.0 r3") => Array.from({ length: n }, () => ({ level, result, seconds, hero: "dot", version, platform: "app" }));

describe("the level report (T-403, A-403)", () => {
  it("adds up matches, wins, losses, quits and the median seconds of each level, in order", () => {
    const { levels } = levelReport([...many(1, "daily", "win"), ...many(2, 10, "loss", 90), ...many(1, 10, "quit", 10), ...many(3, 2, "win", 40), ...many(1, 2, "loss", 50)]);
    expect(levels.map((r) => r.level)).toEqual([2, 10, "daily"]);
    expect(levels[0]).toMatchObject({ matches: 4, win: 3, loss: 1, quit: 0, wins100: 75, seconds: 40 });
    expect(levels[1]).toMatchObject({ matches: 3, win: 0, loss: 2, quit: 1, wins100: 0, quits100: 33, seconds: 90 });
  });

  it("names the hardest level only when it has enough matches", () => {
    const { levels } = levelReport([...many(15, 1, "win"), ...many(5, 1, "loss"), ...many(8, 2, "win"), ...many(12, 2, "loss"), ...many(3, 3, "loss")]);
    expect(worst(levels).hardest.map((r) => r.level)).toEqual([2, 1]);
    expect(worst(levels).left).toEqual([]);
    expect(reportText({ levels, skipped: 0 })).toMatch(/3 +3 +0 +3 +0 +0% +60 +few matches/);
    expect(reportText(levelReport(many(2, 1, "win")))).toContain("none yet: no level has 20 matches");
  });

  it("keeps to one game version when asked, and skips lines that are no counts", () => {
    const all = [...many(2, 1, "win"), ...many(4, 1, "loss", 60, "1.0.0 r4"), null, { level: 1 }];
    expect(levelReport(all, { version: "1.0.0 r4" }).levels[0]).toMatchObject({ matches: 4, loss: 4 });
    expect(levelReport(all).skipped).toBe(2);
  });
});
