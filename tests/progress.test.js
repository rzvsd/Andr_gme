import { describe, expect, it } from "vitest";
import {
  BOT_RANKS, GOALS, ROAD, STARS, createProgress, dailyFor, dailyNumber, dayKey, equip, foundEgg, goalsFor, isUnlocked,
  normalizeProgress, openDay, recordMatch, roadProgress, seenTip, shareText,
} from "../src/config/progress.js";
import { EGGS, EGG_TOTAL, eggDef, secretCount } from "../src/tower/eggs.js";

const DAY = "2026-12-09";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
const loss = (extra = {}) => ({ won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false], ...extra });

describe("progress", () => {
  it("starts with two free heroes and the tower", () => {
    const s = createProgress();
    expect(isUnlocked(s, "hero", "pudd")).toBe(true);
    expect(isUnlocked(s, "hero", "chonk")).toBe(true);
    expect(isUnlocked(s, "hero", "ninja")).toBe(false);
    expect(isUnlocked(s, "map", "tower")).toBe(true);
    expect(isUnlocked(s, "map", "spire")).toBe(false);
  });

  it("gives stars for every match, more for a win and a flawless win", () => {
    const s0 = openDay(createProgress(), DAY);
    s0.goals.ids = []; // no goals, to count match stars only
    const a = recordMatch(s0, loss(), DAY).summary.earned;
    const b = recordMatch(s0, win(), DAY).summary.earned;
    const c = recordMatch(s0, win({ botScore: 0, rounds: [true, true, true] }), DAY).summary.earned;
    expect(a).toBe(STARS.loss);
    expect(b).toBe(STARS.win);
    expect(c).toBe(STARS.win + STARS.flawless);
  });

  it("moves the bot rank up on a win and down after two losses in a row", () => {
    let s = createProgress();
    s = recordMatch(s, win(), DAY).state;
    s = recordMatch(s, win(), DAY).state;
    expect(s.botRank).toBe(2);
    s = recordMatch(s, loss(), DAY).state;
    expect(s.botRank).toBe(2);
    s = recordMatch(s, loss(), DAY).state;
    expect(s.botRank).toBe(1);
    for (let i = 0; i < 20; i += 1) s = recordMatch(s, win(), DAY).state;
    expect(s.botRank).toBe(BOT_RANKS.length - 1);
    expect(s.bestStreak).toBe(20);
  });

  it("unlocks road steps in order and never twice", () => {
    let s = createProgress();
    const seen = [];
    for (let i = 0; i < 120; i += 1) {
      const r = recordMatch(s, win(), DAY);
      s = r.state;
      seen.push(...r.summary.unlocked.map((u) => `${u.kind}:${u.id}`));
    }
    expect(seen).toEqual(ROAD.map((u) => `${u.kind}:${u.id}`));
    expect(isUnlocked(s, "hero", "vector")).toBe(true);
  });

  it("reports road progress to the next step", () => {
    expect(roadProgress(0)).toMatchObject({ from: 0, to: ROAD[0].stars, fraction: 0 });
    expect(roadProgress(ROAD[0].stars).next).toBe(ROAD[1]);
    expect(roadProgress(10_000).done).toBe(true);
  });

  it("counts days played without ever resetting them", () => {
    let s = createProgress();
    s = recordMatch(s, loss(), "2026-12-01").state;
    s = recordMatch(s, loss(), "2026-12-01").state;
    s = recordMatch(s, loss(), "2026-12-20").state;
    expect(s.days).toEqual(["2026-12-01", "2026-12-20"]);
    expect(s.dayCount).toBe(2);
  });

  it("keeps counting days past the stored history", () => {
    let s = normalizeProgress({ days: Array.from({ length: 400 }, (_, i) => `d${i}`) });
    expect(s.dayCount).toBe(400);
    s = recordMatch(s, loss(), DAY).state;
    s = normalizeProgress(JSON.parse(JSON.stringify(s)));
    expect(s.dayCount).toBe(401);
    expect(s.days.length).toBe(400);
  });

  it("does not let yesterday's Daily Duel use up today's try", () => {
    const s = openDay(createProgress(), "2026-12-10");
    const r = recordMatch(s, win({ daily: true, dailyDay: "2026-12-09" }), "2026-12-10");
    expect(r.summary.dailyCounted).toBe(false);
    expect(r.state.daily.played).toBe(false);
  });

  it("picks three different goals per day, the same on every phone", () => {
    const g = goalsFor(DAY);
    expect(new Set(g).size).toBe(3);
    expect(goalsFor(DAY)).toEqual(g);
    g.forEach((id) => expect(GOALS[id]).toBeDefined());
  });

  it("completes a goal once and pays its stars", () => {
    let s = openDay(createProgress(), DAY);
    s.goals.ids = ["play3", "win2", "locker"];
    s = recordMatch(s, loss({ lockers: 1 }), DAY).state;
    expect(s.goals.done).toEqual(["locker"]);
    s = recordMatch(s, win(), DAY).state;
    const r = recordMatch(s, win(), DAY);
    expect(r.summary.goalsDone.sort()).toEqual(["play3", "win2"]);
    expect(r.summary.earned).toBe(STARS.win + 2 * STARS.goal);
    expect(recordMatch(r.state, win(), DAY).summary.goalsDone).toEqual([]);
  });

  it("gives a new set of goals the next day without any loss", () => {
    let s = openDay(createProgress(), DAY);
    s = recordMatch(s, win(), DAY).state;
    const stars = s.stars;
    s = openDay(s, "2026-12-10");
    expect(s.goals.day).toBe("2026-12-10");
    expect(s.stars).toBe(stars);
  });

  it("makes the same Daily Duel for a date and counts only the first try", () => {
    expect(dailyFor(DAY)).toEqual(dailyFor(DAY));
    expect(dailyNumber("2026-12-01")).toBe(1);
    expect(dailyNumber(DAY)).toBe(9);
    let s = openDay(createProgress(), DAY);
    const first = recordMatch(s, win({ daily: true }), DAY);
    expect(first.summary.dailyCounted).toBe(true);
    const second = recordMatch(first.state, loss({ daily: true }), DAY);
    expect(second.summary.dailyCounted).toBe(false);
    expect(second.state.daily.won).toBe(true);
    // A daily never moves the bot rank.
    expect(second.state.botRank).toBe(0);
  });

  it("writes a share card with no personal data", () => {
    const s = recordMatch(openDay(createProgress(), DAY), win({ daily: true }), DAY).state;
    const text = shareText(s);
    expect(text).toContain("Daily #9");
    expect(text).toContain("WON 3-1");
    expect(text.split("\n")[2]).toBe("🟥🟦🟥🟥");
  });

  it("equips only unlocked items", () => {
    const s = createProgress();
    expect(equip(s, "hero", "ninja").equipped.hero).toBe("pudd");
    expect(equip(s, "hero", "chonk").equipped.hero).toBe("chonk");
  });

  it("repairs a broken save", () => {
    expect(normalizeProgress("junk").stars).toBe(0);
    expect(normalizeProgress({ stars: 5, equipped: { hero: "chonk" } }).equipped.map).toBe("tower");
  });

  it("formats local day keys", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

import { backAction } from "../src/platform/back.js";
describe("android back", () => {
  it("pauses a match, leaves sub screens for Home, and minimizes on Home", () => {
    expect(backAction("versus")).toBe("pause");
    expect(backAction("locker")).toBe("menu");
    expect(backAction("game_over")).toBe("menu");
    expect(backAction("menu")).toBe("minimize");
  });
});

describe("secrets and tips in progress", () => {
  it("adds empty lists to an old save and repairs garbage", () => {
    expect(normalizeProgress({ stars: 3 }).eggs).toEqual([]);
    expect(normalizeProgress({ stars: 3 }).seenTips).toEqual([]);
    expect(normalizeProgress({ eggs: "tower.mug", seenTips: { a: 1 } })).toMatchObject({ eggs: [], seenTips: [] });
    expect(normalizeProgress({ eggs: [1, null, "tower.mug", "tower.mug", {}] }).eggs).toEqual(["tower.mug"]);
    expect(normalizeProgress({ eggs: ["tower.mug", "spire.clock"] }).eggs).toEqual(["tower.mug", "spire.clock"]);
  });

  it("saves a secret once: the second find gives the same state", () => {
    const s0 = createProgress();
    const s1 = foundEgg(s0, "depot.chicken");
    expect(s0.eggs).toEqual([]);
    expect(s1.eggs).toEqual(["depot.chicken"]);
    const s2 = foundEgg(s1, "depot.chicken");
    expect(s2).toBe(s1);
    expect(s2).toEqual(s1);
  });

  it("saves a tip once", () => {
    const s1 = seenTip(createProgress(), "tip.tower");
    expect(s1.seenTips).toEqual(["tip.tower"]);
    expect(seenTip(s1, "tip.tower")).toBe(s1);
  });

  it("has two secrets per map with the saved ids and short lines", () => {
    expect(Object.keys(EGGS).sort()).toEqual(["spire", "tower", "warehouse"]);
    const ids = Object.values(EGGS).flat().map((e) => e.id);
    expect(ids).toEqual(["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"]);
    for (const list of Object.values(EGGS)) expect(list).toHaveLength(EGG_TOTAL);
    for (const e of Object.values(EGGS).flat()) {
      expect(e.line).toBe(e.line.toUpperCase());
      expect(e.line.length).toBeLessThanOrEqual(22);
      expect(e.line).not.toMatch(/[!—]/);
      expect(eggDef(e.id)).toBe(e);
    }
    expect(eggDef("tower.plant")).toBeNull();
  });

  it("counts the saved secrets of one map for the SECRET n/2 line", () => {
    let s = createProgress();
    expect(secretCount(s.eggs, "warehouse")).toBe(0);
    s = foundEgg(s, "depot.chicken");
    s = foundEgg(s, "tower.mug");
    expect(secretCount(s.eggs, "warehouse")).toBe(1);
    expect(secretCount(s.eggs, "tower")).toBe(1);
    expect(secretCount(s.eggs, "spire")).toBe(0);
    s = foundEgg(foundEgg(s, "depot.chicken"), "depot.forklift");
    expect(secretCount(s.eggs, "warehouse")).toBe(2);
    expect(secretCount(normalizeProgress(JSON.parse(JSON.stringify(s))).eggs, "warehouse")).toBe(2);
    expect(secretCount(["depot.crane", "depot.forklift", "depot.forklift"], "warehouse")).toBe(1);
    expect(secretCount(undefined, "tower")).toBe(0);
    expect(secretCount(s.eggs, "moon")).toBe(0);
  });

  it("saves all six secrets and none twice, in any order", () => {
    const ids = Object.values(EGGS).flat().map((e) => e.id).reverse();
    let s = createProgress();
    for (const id of [...ids, ...ids]) s = foundEgg(s, id);
    expect(s.eggs).toHaveLength(6);
    expect(new Set(s.eggs).size).toBe(6);
    for (const map of Object.keys(EGGS)) expect(secretCount(s.eggs, map)).toBe(EGG_TOTAL);
  });

  it("keeps secrets and tips through a match result", () => {
    let s = foundEgg(createProgress(), "tower.mug");
    s = seenTip(s, "tip.tower");
    const r = recordMatch(s, win(), DAY);
    expect(r.state.eggs).toEqual(["tower.mug"]);
    expect(r.state.seenTips).toEqual(["tip.tower"]);
    expect(r.summary.earned).toBeGreaterThan(0);
  });
});
